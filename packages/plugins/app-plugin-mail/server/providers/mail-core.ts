import { withProviderLock } from '../provider-lock.js';
import {
  ServiceProvider,
  type ServiceResolver,
} from '@nocobase/service-provider';
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken } from '@nocobase/db';
import { loggingToken } from '@nocobase/app-server/logging';
import { secretsServiceToken } from '@nocobase/app-server/secrets';
import {
  jobExecutorServiceToken,
  type AppJobsConfig,
} from '@nocobase/app-server/jobs';
import type { JobExecutor } from '@nocobase/jobs';
import {
  driveManagerToken,
  type AppDriveConfig,
} from '@nocobase/app-server/drive';
import {
  realtimeServiceToken,
  type RealtimeUserTopic,
} from '@nocobase/app-server/realtime';

import { createMailProviderAdapterResolver } from '../adapter-resolver.js';
import {
  activeMailPush,
  resolveMailOAuthReturnUrl,
  resolveMailAutomaticSyncIntervalFromMs,
  resolveMailConfig,
  type MailConfig,
} from '../config.js';
import {
  createDatabaseMailCredentialVault,
  createMailCredentialsSecretsStore,
} from '../credentials.js';
import { createMailProviderRegistry } from '../registry.js';
import { createMailRuntime } from '../runtime.js';
import { DefaultMailService } from '../service.js';
import { DriveMailOutboundAttachmentStorage } from '../outbound-attachments.js';
import {
  MAIL_REALTIME_TOPIC,
  type MailMessageChangeNotifier,
  type MailRealtimeEvent,
} from '../realtime.js';
import { createDatabaseMailStore } from '../store.js';
import {
  mailAssemblyInfoToken,
  mailProviderAdapterResolverToken,
  mailCredentialVaultToken,
  mailProviderRegistryToken,
  mailRuntimeToken,
  mailServiceToken,
  mailOutboundAttachmentStorageToken,
  mailStoreToken,
} from '../tokens.js';
import type { ImapSmtpMailProviderConfig } from '../adapters/imap-smtp/config.js';
import { mailFailedPrecondition } from '../services/errors.js';

// Keep this historical destination fixed: the current default no longer names a Dev page.
const LEGACY_DEVELOPMENT_MAIL_OAUTH_RETURN_PATH = '/dev/mail/accounts';

export type MailCoreProviderApplication = AppPluginApplication;

export class MailCoreProvider extends ServiceProvider<MailCoreProviderApplication> {
  public readonly name: string = '@nocobase/app-plugin-mail';
  private realtimeTopic?: RealtimeUserTopic<MailRealtimeEvent>;
  private missingMailConfigWarningLogged = false;
  private productionOAuthReturnWarningLogged = false;
  private readonly messageChangeNotifier: MailMessageChangeNotifier = {
    notify: async (userId) => {
      await this.realtimeTopic?.publishFor(userId, { kind: 'mail.changed' });
    },
  };

  public override register(): void {
    const registry = createMailProviderRegistry();
    this.app.container.instance(mailProviderRegistryToken, registry);
    this.app.container.singleton(mailStoreToken, (container) =>
      createDatabaseMailStore(container.resolve(databaseManagerToken)),
    );
    this.app.container.instance(mailAssemblyInfoToken, {
      credentialVault: this.app.container.has(mailCredentialVaultToken)
        ? 'application'
        : 'builtin',
    });
    if (!this.app.container.has(mailCredentialVaultToken)) {
      // The built-in vault seals credentials with the application's secrets keys; an application vault keeps them
      // wherever it chooses, so only the built-in one is listed for `nocobase secrets rotate`.
      this.app.container.singleton(mailCredentialVaultToken, (container) =>
        createDatabaseMailCredentialVault(
          container.resolve(databaseManagerToken),
          {
            secrets: container.has(secretsServiceToken)
              ? container.resolve(secretsServiceToken)
              : undefined,
            warn: (message) => this.warn(message),
          },
        ),
      );
      if (this.app.container.has(secretsServiceToken)) {
        this.app.container
          .resolve(secretsServiceToken)
          .registerStore(
            createMailCredentialsSecretsStore(() =>
              this.app.container.resolve(databaseManagerToken).connection(),
            ),
          );
      }
    }
    this.app.container.singleton(
      mailProviderAdapterResolverToken,
      (container) =>
        createMailProviderAdapterResolver({
          registry,
          context: {
            publicBasePath: this.app.publicBasePath,
            logger: container.has(loggingToken)
              ? container
                  .resolve(loggingToken)
                  .getLogger()
                  .child({ module: 'mail' })
              : undefined,
            credentials: container.resolve(mailCredentialVaultToken),
          },
          resolveConfig: (account) =>
            this.resolveProviderConfig(account.provider),
        }),
    );
    this.app.container.singleton(mailRuntimeToken, (container) =>
      createMailRuntime({
        store: container.resolve(mailStoreToken),
        adapters: container.resolve(mailProviderAdapterResolverToken),
        executor: this.resolveJobExecutor(container),
        automaticSyncIntervalMs: () =>
          this.getMailConfig().automaticSyncIntervalMs,
        syncBatchSize: () => this.getMailConfig().syncBatchSize,
        pushWebhookUrl: () => activeMailPush(this.getMailConfig())?.url,
        pushWebhookSecret: () => activeMailPush(this.getMailConfig())?.secret,
        logRetentionDays: () => this.getMailConfig().logRetentionDays,
        isProviderAvailable: (provider) =>
          this.findProviderConfig(provider) !== undefined,
        outboundAttachments: container.resolve(
          mailOutboundAttachmentStorageToken,
        ),
        credentials: container.resolve(mailCredentialVaultToken),
        resolveImapConfig: (account) =>
          this.resolveProviderConfig(
            account.provider,
          ) as ImapSmtpMailProviderConfig,
        logger: container
          .resolve(loggingToken)
          .getLogger()
          .child({ module: 'mail' }),
        messageChangeNotifier: this.messageChangeNotifier,
      }),
    );
    this.app.container.singleton(
      mailOutboundAttachmentStorageToken,
      (container) =>
        new DriveMailOutboundAttachmentStorage(
          container.resolve(mailStoreToken),
          // Asked on each use, so the application still starts while its default disk is unusable, such as an S3 disk
          // without a bucket, and a new default disk applies to the next attachment.
          {
            use: (disk) => container.resolve(driveManagerToken).use(disk),
            useRecorded: (disk) =>
              container.resolve(driveManagerToken).useRecorded(disk),
          },
          () => this.app.config.get<AppDriveConfig>('drive')!.default,
        ),
    );
    this.app.container.singleton(
      mailServiceToken,
      (container) =>
        new DefaultMailService({
          logger: container
            .resolve(loggingToken)
            .getLogger()
            .child({ module: 'mail' }),
          users: container.resolve(userAdministrationServiceToken),
          store: container.resolve(mailStoreToken),
          adapters: container.resolve(mailProviderAdapterResolverToken),
          outbox: container.resolve(mailRuntimeToken),
          syncBatchSize: () => this.getMailConfig().syncBatchSize,
          defaultAutomaticSyncIntervalMinutes: () =>
            resolveMailAutomaticSyncIntervalFromMs(
              this.getMailConfig().automaticSyncIntervalMs,
            ),
          registry,
          providerContext: {
            publicBasePath: this.app.publicBasePath,
            logger: container.has(loggingToken)
              ? container
                  .resolve(loggingToken)
                  .getLogger()
                  .child({ module: 'mail' })
              : undefined,
            credentials: container.resolve(mailCredentialVaultToken),
          },
          credentials: container.resolve(mailCredentialVaultToken),
          withProviderLock: (name, save) =>
            withProviderLock(this.app, name, async () => {
              // A shared lock may have been held by another instance which changed the store.
              if (this.app.config.status?.().store.shared)
                await this.app.config.reload();
              await save();
            }),
          resolveProviderConfig: (provider) =>
            this.resolveProviderConfig(provider),
          listProviderConfigs: () => this.listProviderConfigs(),
          outboundAttachments: container.resolve(
            mailOutboundAttachmentStorageToken,
          ),
          messageChangeNotifier: this.messageChangeNotifier,
        }),
    );
  }

  private resolveJobExecutor(container: ServiceResolver): JobExecutor {
    if (!container.has(jobExecutorServiceToken)) {
      throw new Error(
        'Mail runs synchronization and scheduled sending on the application jobs service. Add JobExecutorServiceProvider from @nocobase/app-server/jobs to server/app.ts.',
      );
    }
    return container
      .resolve(jobExecutorServiceToken)
      .getJobExecutor(this.name, this.jobsConfiguration());
  }

  /**
   * The `jobs` configuration `mail.jobs` names. The jobs service would fall back to `jobs.default` for a name it does
   * not know, which would put Mail's tasks on another backend without a word, so an unknown name refuses to start.
   */
  private jobsConfiguration(): string | undefined {
    const name = this.getMailConfig().jobs;
    if (name === undefined) return undefined;
    const jobs = this.app.config.get<AppJobsConfig>('jobs');
    // `jobs.default` holds a key, not a configuration, so it is rejected too.
    const selected =
      name !== 'default' && jobs?.backends && Object.hasOwn(jobs.backends, name)
        ? jobs.backends[name]
        : undefined;
    if (!selected || typeof selected !== 'object') {
      throw new Error(
        `mail.jobs names "${name}", which is not a jobs configuration.`,
      );
    }
    return name;
  }

  public override boot(): Promise<void> {
    // Listed on the file storage settings page, with the disk its files go to and how many it holds.
    if (this.app.container.has(serverFileRepositoryManagerToken))
      this.app.container
        .resolve(serverFileRepositoryManagerToken)
        .registerUsage({
          id: 'mail.outboundAttachments',
          title: {
            key: 'fileUsage',
            ns: '@nocobase/app-plugin-mail',
            defaultValue: 'Mail attachments',
          },
          plugin: '@nocobase/app-plugin-mail',
          collection: 'mailOutboundAttachments',
          disk: { default: true },
          download: 'authenticated',
        });
    this.warnAboutDevelopmentOAuthReturn();
    if (this.app.container.has(realtimeServiceToken)) {
      this.realtimeTopic = this.app.container
        .resolve(realtimeServiceToken)
        .defineTopic<MailRealtimeEvent, 'user'>(MAIL_REALTIME_TOPIC, {
          audience: 'user',
        });
    }
    return Promise.resolve();
  }

  private warnAboutDevelopmentOAuthReturn(): void {
    if (
      this.app.nodeEnv !== 'production' ||
      this.productionOAuthReturnWarningLogged
    )
      return;
    const config = this.getMailConfig();
    const origin = 'https://mail-return.invalid';
    let developmentReturn: boolean;
    try {
      const mountedDevelopmentPath = new URL(
        resolveMailOAuthReturnUrl(
          LEGACY_DEVELOPMENT_MAIL_OAUTH_RETURN_PATH,
          origin,
          this.app.publicBasePath,
          'success',
        ),
        origin,
      ).pathname.replace(/\/+$/u, '');
      // Also recognize an explicitly prefixed path, even if the application added its prefix twice.
      developmentReturn = [this.app.publicBasePath, ''].some((basePath) => {
        const path = new URL(
          resolveMailOAuthReturnUrl(
            config.oauthReturnUrl,
            origin,
            basePath,
            'success',
          ),
          origin,
        ).pathname.replace(/\/+$/u, '');
        return (
          path === LEGACY_DEVELOPMENT_MAIL_OAUTH_RETURN_PATH ||
          path === mountedDevelopmentPath
        );
      });
    } catch {
      // This observability check must not introduce new URL validation failures at startup.
      return;
    }
    if (!developmentReturn) return;
    this.warn(
      'Mail OAuth return URL points to a development-only page that is excluded from production builds. Configure mail.oauthReturnUrl to an application-owned production account page.',
    );
    this.productionOAuthReturnWarningLogged = true;
  }

  private warn(message: string): void {
    if (this.app.container.has(loggingToken)) {
      this.app.container
        .resolve(loggingToken)
        .getLogger()
        .warn({ namespace: 'mail' }, message);
    } else {
      console.warn(message);
    }
  }

  private listProviderConfigs(): readonly import('../../shared/mail.js').MailProviderConfig[] {
    return Object.entries(this.getMailConfig().providers).map(
      ([name, config]) => ({ ...config, name }),
    );
  }

  private resolveProviderConfig(
    provider: import('../../shared/mail.js').MailProviderIdentity,
  ): import('../../shared/mail.js').MailProviderConfig {
    const config = this.findProviderConfig(provider);
    if (!config) {
      throw mailFailedPrecondition(
        'MAIL_PROVIDER_UNAVAILABLE',
        `Mail Provider configuration "${provider.name}" is unavailable.`,
      );
    }
    if (config.type !== 'imap-smtp') return { ...config, name: provider.name };
    // The deployment's connection policy replaces anything the runtime-writable entry carries.
    const { allowPlaintext, allowedPrivateHosts } =
      this.getMailConfig().imapSmtp ?? {};
    const policy = { allowPlaintext, allowedPrivateHosts };
    const endpoint = (value: unknown) => ({
      ...(value as ImapSmtpMailProviderConfig['imap']),
      policy,
    });
    const resolved: ImapSmtpMailProviderConfig = {
      ...(config as unknown as ImapSmtpMailProviderConfig),
      name: provider.name,
      imap: endpoint(config.imap),
      smtp: endpoint(config.smtp),
    };
    return resolved;
  }

  /** The enabled configuration an account's Provider names, if there is one. */
  private findProviderConfig(
    provider: import('../../shared/mail.js').MailProviderIdentity,
  ): MailConfig['providers'][string] | undefined {
    const config = this.getMailConfig().providers[provider.name];
    return config?.type === provider.type && config.enabled !== false
      ? config
      : undefined;
  }

  private getMailConfig(): MailConfig {
    const raw = this.app.config.get<unknown>('mail');
    const resolved = resolveMailConfig(raw);
    if (
      raw === undefined &&
      !this.missingMailConfigWarningLogged &&
      this.app.container.has(loggingToken)
    ) {
      this.app.container
        .resolve(loggingToken)
        .getLogger()
        .warn(
          { namespace: 'mail' },
          'Mail configuration is not registered; using built-in defaults. Add mailConfig to server/config/index.ts to configure providers.',
        );
      this.missingMailConfigWarningLogged = true;
    }
    return resolved;
  }

  public override async start(): Promise<void> {
    await this.app.container.resolve(mailRuntimeToken).start();
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolveIfCreated(mailRuntimeToken)?.close();
    this.realtimeTopic?.close();
    this.realtimeTopic = undefined;
  }
}
