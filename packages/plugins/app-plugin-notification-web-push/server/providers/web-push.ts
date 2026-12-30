import { notificationExtensionRegistryToken } from '@nocobase/app-plugin-notification/server';
import { concurrencyServiceToken } from '@nocobase/app-plugin-concurrency/server';
import { i18nToken } from '@nocobase/app-server/i18n';
import { cachingToken } from '@nocobase/app-server/caching';
import { loggingToken } from '@nocobase/app-server/logging';
import { ServiceProvider } from '@nocobase/service-provider';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import {
  createSecretsTableStore,
  secretsServiceToken,
} from '@nocobase/app-server/secrets';
import { notificationServiceToken } from '@nocobase/notification';
import {
  createSubscriptions,
  DEFAULT_MAX_PUSH_DEVICES,
  memoryExclusive,
  PUSH_SECRET_PURPOSE,
  type PerUserExclusive,
} from '../subscriptions.js';
import {
  createWebPushService,
  PUSH_TEST_COOLDOWN_MS,
  type PushReadiness,
  type PushTestLimiter,
} from '../service.js';
import { webPushServiceToken } from '../tokens.js';
import { WebPushChannel } from '../channel.js';
import { installLegacyMessageHandler } from '../compatibility.js';
import { createPushTransport, type PushTransport } from '../transport.js';
import { vapidKeys } from '../keys.js';
import { PushError } from '../subscriptions.js';
import {
  isPlaceholderContact,
  maskContact,
  parsePushProxy,
  type PushConfig,
} from '../config.js';

const NAME = '@nocobase/app-plugin-notification-web-push';

export default class WebPushProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = NAME;
  private transport: PushTransport | undefined;

  private logger() {
    return this.app.container.has(loggingToken)
      ? this.app.container.resolve(loggingToken).getLogger('web-push')
      : undefined;
  }

  /** `push.channel`, else the first configured `web-push` channel, else `webPush`. */
  private channel(): string {
    const chosen = this.app.config.get<string>('push.channel');
    if (chosen) return chosen;
    const channels =
      this.app.config.get<
        Record<string, { type?: string; provider?: string; enabled?: boolean }>
      >('notification.channels') ?? {};
    return (
      Object.entries(channels).find(
        ([, channel]) =>
          channel.enabled !== false &&
          (channel.type ?? channel.provider) === 'web-push',
      )?.[0] ?? 'webPush'
    );
  }

  /**
   * The application's lock service makes the device-limit check atomic per person across instances when it is shared
   * (such as Redis); without the concurrency plugin the lock holds within this process.
   */
  private exclusive(): PerUserExclusive {
    const local = memoryExclusive();
    return async (userId, run) => {
      if (!this.app.container.has(concurrencyServiceToken))
        return local(userId, run);
      const manager = await this.app.container
        .resolve(concurrencyServiceToken)
        .getManager();
      const synchronous = await manager.createSynchronous(
        `web-push:devices:${userId}`,
      );
      return synchronous.run(run);
    };
  }

  /** The application cache shares the cooldown between instances; without one it stays in this process. */
  private testLimiter(): PushTestLimiter | undefined {
    if (!this.app.container.has(cachingToken)) return undefined;
    const counter = this.app.container
      .resolve(cachingToken)
      .getCounter({ namespace: 'web-push-test' });
    return {
      take: async (userId) =>
        (await counter.increment(userId, 1, PUSH_TEST_COOLDOWN_MS)) === 1,
      release: (userId) => counter.reset(userId),
    };
  }

  /** The VAPID public key of the private key configured now; a key the configuration has not validated yet gives none. */
  private serverKey(): string | undefined {
    const privateKey = this.app.config.get<string>('push.privateKey');
    if (!privateKey) return undefined;
    try {
      return vapidKeys(privateKey).publicKey;
    } catch {
      return undefined;
    }
  }

  /** What the push setup has and lacks, for the channel's summary and diagnosis; secrets stay out. */
  private readiness(): PushReadiness {
    const config = this.app.config.get<PushConfig>('push');
    const { container } = this.app;
    let proxy: string | undefined;
    if (config?.proxyUrl)
      try {
        const url = parsePushProxy(config.proxyUrl);
        proxy = `${url.protocol}//${url.host}`;
      } catch {
        proxy = undefined;
      }
    return {
      privateKey: !!config?.privateKey,
      keyStore:
        container.has(secretsServiceToken) &&
        container.resolve(secretsServiceToken).ready,
      placeholderContact:
        !!config?.contact && isPlaceholderContact(config.contact),
      ...(config?.contact ? { contact: maskContact(config.contact) } : {}),
      ...(proxy ? { proxy } : {}),
    };
  }

  public override register(): void {
    const { container } = this.app;
    container.singleton(webPushServiceToken, (resolver) => {
      this.transport = createPushTransport(this.logger());
      const transport = this.transport;
      return createWebPushService({
        i18n: resolver.resolve(i18nToken),
        subscriptions: createSubscriptions(
          () => resolver.resolve(databaseManagerToken).connection(),
          resolver.resolve(secretsServiceToken),
          () =>
            this.app.config.get<number>('push.maxDevices') ??
            DEFAULT_MAX_PUSH_DEVICES,
          this.exclusive(),
          () => this.serverKey(),
        ),
        notifications: () => resolver.resolve(notificationServiceToken),
        base: this.app.config.get<string>('app.publicBasePath') ?? '/',
        channel: () => this.channel(),
        testLimiter: this.testLimiter(),
        readiness: () => this.readiness(),
        transport: (subscription, payload, signal, options) => {
          const config = this.app.config.get<PushConfig>('push');
          if (!config?.privateKey) throw new PushError('unavailable');
          return transport.send(subscription, payload, config, signal, options);
        },
      });
    });
    container.resolve(secretsServiceToken).registerStore(
      createSecretsTableStore({
        name: 'web-push/subscriptions',
        table: 'webPushSubscriptions',
        columns: [
          {
            column: 'subscriptionSealed',
            purpose: PUSH_SECRET_PURPOSE,
            aad: (row) => [String(row.id), String(row.userId)],
          },
        ],
        connection: () => container.resolve(databaseManagerToken).connection(),
      }),
    );
    if (container.has(notificationExtensionRegistryToken))
      installLegacyMessageHandler(
        container.resolve(notificationExtensionRegistryToken),
        () => container.resolve(webPushServiceToken),
      );
  }

  public override async boot(): Promise<void> {
    this.app.container
      .resolve(notificationServiceToken)
      .channels.registerChannelType(
        WebPushChannel.forApplication(() => this.readiness()),
      );
    const config = this.app.config.get<PushConfig>('push');
    // Push services contact this address about abuse or outages; the template default reaches nobody.
    if (config?.privateKey && isPlaceholderContact(config.contact))
      this.logger()?.warn(
        { event: 'web_push.placeholder_contact' },
        'Web Push contact still uses example.com; set WEB_PUSH_CONTACT to a mailto: address or https:// URL you monitor.',
      );
  }

  public override async shutdown(): Promise<void> {
    await this.transport?.close();
  }
}
