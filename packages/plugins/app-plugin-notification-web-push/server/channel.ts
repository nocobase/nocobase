import type {
  ChannelConfigSummaryItem,
  ChannelContext,
  ChannelInstance,
  ChannelIssue,
  ChannelPreparationInput,
  ChannelSendInput,
  ChannelSendResult,
  NotificationContent,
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
  type WebPushService,
} from './service.js';

// Retain the legacy module exports for existing callers.
export {
  createWebPushChannelDefinition,
  registerWebPushChannel,
} from './compatibility.js';

export class WebPushChannel implements ChannelInstance<
  WebPushMessage,
  PreparedPush['device'],
  PreparedPush
> {
  static readonly type = 'web-push';
  static readonly contributor: string =
    '@nocobase/app-plugin-notification-web-push';
  /** Push needs no per-channel settings: its keys live in the plugin's secrets. */
  static summarize(): readonly ChannelConfigSummaryItem[] {
    return [];
  }
  private readonly service: WebPushService;
  constructor(context: ChannelContext) {
    this.service = context.container.resolve(webPushServiceToken);
  }
  /** A missing VAPID key turns the test off; a placeholder contact only warns. */
  diagnose(): readonly ChannelIssue[] {
    const { configured, placeholderContact } = this.service.readiness();
    const text = (key: string, defaultValue: string) => ({
      ns: WebPushChannel.contributor,
      key,
      defaultValue,
    });
    if (!configured)
      return [
        {
          message: text(
            'issues.unconfigured',
            'No VAPID private key is set, so nothing is pushed. Set WEB_PUSH_PRIVATE_KEY (push.privateKey) to a persistent key and restart.',
          ),
          blocksTest: true,
        },
      ];
    return placeholderContact
      ? [
          {
            message: text(
              'issues.placeholderContact',
              'The push contact still names example.com. Set WEB_PUSH_CONTACT (push.contact) to a mailto: address or https:// URL you monitor.',
            ),
          },
        ]
      : [];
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
