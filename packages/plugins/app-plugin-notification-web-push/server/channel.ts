import type {
  ChannelConfigSummaryItem,
  ChannelContext,
  ChannelInstance,
  ChannelIssue,
  ChannelPreparationInput,
  ChannelSendInput,
  ChannelSendResult,
  NotificationContent,
  NotificationI18nText,
  ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import { webPushServiceToken } from './tokens.js';
import type { WebPushMessage } from './service.js';
import {
  appPath,
  fitPushText,
  PushMessage,
  pushTarget,
  type PreparedPush,
  type PushReadiness,
  type WebPushService,
} from './service.js';

// Retain the legacy module exports for existing callers.
export {
  createWebPushChannelDefinition,
  registerWebPushChannel,
} from './compatibility.js';

const NAMESPACE = '@nocobase/app-plugin-notification-web-push';
const text = (key: string, defaultValue: string): NotificationI18nText => ({
  ns: NAMESPACE,
  key,
  defaultValue,
});

/** The settings page's lines for one application's push setup: what is set, never a key or a proxy credential. */
export function pushSummary(
  readiness: PushReadiness,
): readonly ChannelConfigSummaryItem[] {
  return [
    {
      label: text('summary.privateKey', 'VAPID private key'),
      value: '••••••',
      status: readiness.privateKey ? 'set' : 'unset',
    },
    {
      label: text('summary.keyStore', 'Subscription encryption'),
      value: '••••••',
      status: readiness.keyStore ? 'set' : 'unset',
    },
    {
      label: text('summary.contact', 'Contact'),
      value: readiness.contact ?? '',
      ...(readiness.contact ? {} : { status: 'unset' as const }),
    },
    {
      label: text('summary.proxy', 'Proxy'),
      value: readiness.proxy ?? '',
      ...(readiness.proxy ? {} : { status: 'unset' as const }),
    },
  ];
}

export class WebPushChannel implements ChannelInstance<
  WebPushMessage,
  PreparedPush['device'],
  PreparedPush
> {
  static readonly type = 'web-push';
  static readonly contributor: string = NAMESPACE;
  /** Without an application to read, there is nothing to summarize; `forApplication()` binds one. */
  static summarize(): readonly ChannelConfigSummaryItem[] {
    return [];
  }
  /** This channel type with a summary of one application's push setup, which the plugin registers. */
  static forApplication(readiness: () => PushReadiness): typeof WebPushChannel {
    return class ApplicationWebPushChannel extends WebPushChannel {
      static override summarize(): readonly ChannelConfigSummaryItem[] {
        return pushSummary(readiness());
      }
    };
  }
  private readonly service: WebPushService;
  constructor(context: ChannelContext) {
    this.service = context.container.resolve(webPushServiceToken);
  }
  /**
   * A missing VAPID key or an unready secrets store turns the test off, each with its own fix; a placeholder contact
   * only warns.
   */
  diagnose(): readonly ChannelIssue[] {
    const readiness = this.service.readiness();
    const issues: ChannelIssue[] = [];
    if (!readiness.privateKey)
      issues.push({
        message: text(
          'issues.unconfigured',
          'No VAPID private key is set, so nothing is pushed. Set WEB_PUSH_PRIVATE_KEY (push.privateKey) to a persistent key and restart.',
        ),
        blocksTest: true,
      });
    if (!readiness.keyStore)
      issues.push({
        message: text(
          'issues.keyStore',
          'The secrets store is not ready, so browser subscriptions cannot be saved or read. Set SECRETS_KEYS (secrets.keys) and restart.',
        ),
        blocksTest: true,
      });
    if (readiness.placeholderContact)
      issues.push({
        message: text(
          'issues.placeholderContact',
          'The push contact still names example.com. Set WEB_PUSH_CONTACT (push.contact) to a mailto: address or https:// URL you monitor.',
        ),
      });
    return issues;
  }
  /** Each user's enabled devices; a user without one is skipped. */
  async resolveUsers(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly PreparedPush['device'][]>> {
    const found = new Map<string, PreparedPush['device'][]>();
    if (!this.service.subscriptions.ready) return found;
    for (const row of await this.service.subscriptions.forUsers(userIds)) {
      const devices = found.get(row.userId) ?? [];
      devices.push({ id: row.id, userId: row.userId });
      found.set(row.userId, devices);
    }
    return found;
  }
  /** The delivery log files each push under its device, so a filter by device id finds every one of them. */
  recipientKey(recipient: PreparedPush['device']): string {
    return recipient.id;
  }
  /**
   * Opens the notification's route inside the application's base path, or the application home for an external link
   * the worker would refuse. Long titles and bodies are shortened to fit the push payload.
   */
  compose(
    content: NotificationContent,
    recipients: readonly PreparedPush['device'][],
  ): WebPushMessage {
    const { base } = this.service;
    const home = appPath(base);
    let url = home;
    if (content.target?.type === 'route')
      try {
        url = pushTarget(appPath(base, content.target.path), base);
      } catch {
        // A route the worker would refuse opens the application home instead of failing the notification.
      }
    return {
      to: [...recipients],
      ...fitPushText(
        {
          title: content.title,
          ...(content.body ? { body: content.body } : {}),
          url,
          dedupeKey: `${content.kind}:${content.key}`.slice(0, 512),
        },
        base,
      ),
    };
  }
  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<WebPushMessage, PreparedPush['device']> {
    const message = this.service.validateMessage(input);
    return { message, recipients: message.to };
  }
  async prepare({
    recipient,
    message,
  }: ChannelPreparationInput<
    WebPushMessage,
    PreparedPush['device']
  >): Promise<PreparedPush> {
    const { to: _to, ...data } = PushMessage.parse(message);
    return { device: recipient, message: data };
  }
  send({
    message,
    signal,
  }: ChannelSendInput<PreparedPush>): Promise<ChannelSendResult> {
    return this.service.deliver(message, signal);
  }
}
