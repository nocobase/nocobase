import type {
  ChannelConfigSummaryItem,
  ChannelContext,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelInstance,
  ChannelIssue,
  NotificationSettingsLink,
  ChannelPreparationInput,
  ChannelSendInput,
  ChannelSendResult,
  NotificationContent,
  NotificationI18nText,
  NotificationSettingField,
  NotificationSettingsGroup,
  ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification/server';
import { describePushError } from './error-guidance.js';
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

/** Settings › Notifications › Runtime settings edits the VAPID key and the contact every push channel uses. */
export const PUSH_SETTINGS: NotificationSettingsGroup = {
  key: 'push',
  title: text('settings.title', 'Browser push'),
  fields: [
    {
      key: 'push.privateKey',
      label: text('summary.privateKey', 'VAPID private key'),
      input: 'secret',
      generate: 'p256PrivateKey',
    },
    {
      key: 'push.contact',
      label: text('summary.contact', 'Contact'),
      input: 'text',
      placeholder: 'mailto:ops@example.org',
    },
  ],
};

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
  /** A browser push channel is only turned on or off; its keys are application-wide. */
  static readonly fields: readonly NotificationSettingField[] = [];
  static readonly settings: NotificationSettingsGroup = PUSH_SETTINGS;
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
  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describePushError(error, text);
  }
  private readonly service: WebPushService;
  constructor(context: ChannelContext) {
    this.service = context.container.resolve(webPushServiceToken);
  }
  /** A missing VAPID key turns the test off; a placeholder contact only warns. */
  diagnose(): readonly ChannelIssue[] {
    const readiness = this.service.readiness();
    const issues: ChannelIssue[] = [];
    if (!readiness.privateKey)
      issues.push({
        message: text(
          'issues.unconfigured',
          'No VAPID private key is set, so nothing is pushed. Generate one under {{link}}, or set WEB_PUSH_PRIVATE_KEY and restart.',
        ),
        blocksTest: true,
        link: runtimeLink('push.privateKey'),
      });
    if (readiness.placeholderContact)
      issues.push({
        message: text(
          'issues.placeholderContact',
          'The push contact still names example.com. Under {{link}}, set a mailto: address or https:// URL you monitor.',
        ),
        link: runtimeLink('push.contact'),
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

/** Where Runtime settings › Browser push fixes it, focused on `field`. */
function runtimeLink(field: string): NotificationSettingsLink {
  return {
    text: text('issues.runtimeLink', 'Runtime settings › Browser push'),
    tab: 'runtime',
    field,
  };
}
