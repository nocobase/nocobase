import type { NotificationSettingField } from '@nocobase/app-plugin-notification';
import { SMS_CHANNEL_FIELDS } from '../fields.js';
import type {
  ChannelCapabilities,
  ChannelConfigSummaryItem,
  ChannelErrorGuidance,
  ChannelErrorInput,
  ChannelIssue,
  ChannelContext,
  ChannelInstance,
  ChannelPreparationInput,
  ChannelSendInput,
  NotificationContent,
  NotificationI18nText,
  ProviderSendResult,
  ValidatedChannelMessage,
} from '@nocobase/app-plugin-notification';

import { notificationProviderText } from '../i18n.js';
import { PROVIDERS_CONTRIBUTOR, settingItem } from '../summary.js';
import {
  createSmsProviderRegistry,
  validateSmsChannelConfig,
} from './config.js';
import {
  SmsProviderError,
  smsErrorResult,
  smsFailureResult,
} from './errors.js';
import { describeSmsError } from './guidance.js';
import {
  SmsProviderRegistry,
  smsProviderRegistryToken,
  userPhoneDirectoryToken,
  type SmsProvider,
} from './provider.js';
import {
  SMS_NOTIFICATION_TEMPLATE,
  type PreparedSmsMessage,
  type SmsChannelConfig,
  type SmsMessage,
  type SmsRecipient,
} from './types.js';

/** E.164: a plus sign, a country code that does not start with 0, at most 15 digits. */
const E164 = /^\+[1-9]\d{6,14}$/;
const MAX_RECIPIENTS = 100;
const MAX_PARAM_LENGTH = 500;
const NOTIFICATION_TITLE_LENGTH = 60;
const NOTIFICATION_BODY_LENGTH = 200;

export function isE164(value: unknown): value is string {
  return typeof value === 'string' && E164.test(value);
}

function clip(value: string, length: number): string {
  return value.length <= length ? value : `${value.slice(0, length - 1)}…`;
}

/** A channel's templates are its own: the message and the preparation both check against them. */
function templateOf(config: SmsChannelConfig, name: string) {
  const template = Object.hasOwn(config.templates, name)
    ? config.templates[name]
    : undefined;
  if (!template) throw new Error(`SMS template "${name}" is not configured.`);
  return template;
}

export class SmsChannel implements ChannelInstance<
  SmsMessage,
  SmsRecipient,
  PreparedSmsMessage
> {
  static readonly type = 'sms';
  static readonly fields: readonly NotificationSettingField[] =
    SMS_CHANNEL_FIELDS;
  static readonly contributor: string = PROVIDERS_CONTRIBUTOR;
  static readonly label: NotificationI18nText = notificationProviderText(
    'providers.sms',
    'SMS',
  );

  /**
   * The service and signature, and each secret as set or not set. No part of a secret is shown. A service another
   * package registered is summarized when `services` is the application's registry, as `forServices()` binds it.
   */
  static summarize(
    config: SmsChannelConfig,
    services: SmsProviderRegistry = createSmsProviderRegistry(),
  ): readonly ChannelConfigSummaryItem[] {
    const service = services.get(config.service);
    const settings = config[config.service];
    return [
      settingItem('service', config.service),
      settingItem('signName', config.signName),
      ...(service
        ? service.summarize(
            settings && typeof settings === 'object' ? settings : {},
          )
        : []),
      settingItem('templates', Object.keys(config.templates ?? {}).join(', ')),
    ];
  }

  static describeError(
    error: ChannelErrorInput,
  ): ChannelErrorGuidance | undefined {
    return describeSmsError(error);
  }

  static validateConfig(config: SmsChannelConfig): void {
    validateSmsChannelConfig(config);
  }

  /** The channel type summarizing with the application's service registry, the one its constructor sends through. */
  static forServices(services: SmsProviderRegistry): typeof SmsChannel {
    return class extends SmsChannel {
      static override summarize(
        config: SmsChannelConfig,
      ): readonly ChannelConfigSummaryItem[] {
        return SmsChannel.summarize(config, services);
      }
    };
  }

  public readonly capabilities?: ChannelCapabilities;
  private readonly provider: SmsProvider;

  constructor(
    private readonly context: ChannelContext,
    private readonly config: SmsChannelConfig,
  ) {
    const registry: SmsProviderRegistry = context.container.has(
      smsProviderRegistryToken,
    )
      ? context.container.resolve(smsProviderRegistryToken)
      : createSmsProviderRegistry();
    validateSmsChannelConfig(config, registry, { requireRegistered: true });
    const settings = config[config.service];
    this.provider = registry
      .get(config.service)!
      .create(
        (settings && typeof settings === 'object' ? settings : {}) as Record<
          string,
          unknown
        >,
      );
  }

  /** Why `notify()` and a test cannot reach users yet: no phone number directory, or no `notification` template. */
  diagnose(): readonly ChannelIssue[] {
    if (!this.context.container.has(userPhoneDirectoryToken))
      return [
        {
          message: notificationProviderText(
            'issues.smsNoPhoneDirectory',
            "No source of user phone numbers: enable the Verification plugin, which keeps users' verified numbers. Until then this channel only sends to numbers a message names, and cannot send a test.",
          ),
          blocksTest: true,
        },
      ];
    if (!Object.hasOwn(this.config.templates, SMS_NOTIFICATION_TEMPLATE))
      return [
        {
          message: notificationProviderText(
            'issues.smsNoNotificationTemplate',
            'No template is named notification. Add one with title and body variables under templates to send notifications to users and to test this channel.',
          ),
          blocksTest: true,
        },
      ];
    return [];
  }

  /** Each user's verified phone number, when the verification plugin provides the directory and `notification` is configured. */
  resolveExternalRecipients(
    phones: readonly string[],
  ): readonly SmsRecipient[] {
    return phones.map((phone) => {
      if (!isE164(phone)) throw new Error('Invalid E.164 phone number.');
      return { phone };
    });
  }
  async resolveUsers(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly SmsRecipient[]>> {
    const found = new Map<string, readonly SmsRecipient[]>();
    if (
      !this.context.container.has(userPhoneDirectoryToken) ||
      !Object.hasOwn(this.config.templates, SMS_NOTIFICATION_TEMPLATE)
    )
      return found;
    const phones = await this.context.container
      .resolve(userPhoneDirectoryToken)
      .find(userIds);
    for (const [userId, phone] of phones)
      if (isE164(phone)) found.set(userId, [{ phone }]);
    return found;
  }

  /** A notification as the channel's `notification` template: its `title` and `body` variables, shortened for SMS. */
  compose(
    content: NotificationContent,
    recipients: readonly SmsRecipient[],
  ): SmsMessage {
    const [first, ...rest] = recipients.map(({ phone }) => phone);
    if (first === undefined)
      throw new Error('An SMS notification needs a recipient.');
    return {
      to: [first, ...rest],
      template: SMS_NOTIFICATION_TEMPLATE,
      params: {
        title: clip(content.title, NOTIFICATION_TITLE_LENGTH),
        body: clip(
          content.body.trim() ? content.body : content.title,
          NOTIFICATION_BODY_LENGTH,
        ),
      },
    };
  }

  recipientKey(recipient: SmsRecipient): string {
    return recipient.phone;
  }

  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<SmsMessage, SmsRecipient> {
    if (!input || typeof input !== 'object' || Array.isArray(input))
      throw new Error('SMS message is required.');
    for (const key of Object.keys(input))
      if (!['to', 'template', 'params', 'actionUrl'].includes(key))
        throw new Error(`Unsupported SMS message field "${key}".`);
    const message = input as SmsMessage;
    const phones = typeof message.to === 'string' ? [message.to] : message.to;
    if (
      !Array.isArray(phones) ||
      !phones.length ||
      phones.length > MAX_RECIPIENTS ||
      phones.some((phone: unknown) => !isE164(phone))
    )
      throw new Error(
        `SMS to must contain 1 to ${MAX_RECIPIENTS} phone numbers in E.164 form, such as +8613800138000.`,
      );
    if (typeof message.template !== 'string')
      throw new Error('SMS template is required.');
    const template = templateOf(this.config, message.template);
    const params = message.params ?? {};
    if (!params || typeof params !== 'object' || Array.isArray(params))
      throw new Error('SMS params must be an object.');
    for (const [name, value] of Object.entries(params))
      if (typeof value !== 'string' || value.length > MAX_PARAM_LENGTH)
        throw new Error(
          `SMS param "${name}" must be a string of at most ${MAX_PARAM_LENGTH} characters.`,
        );
    // Refuse a message the provider would refuse, before a delivery is queued for it.
    for (const name of Object.values(template.params ?? {}))
      if (!Object.hasOwn(params, name))
        throw new Error(
          `SMS template "${message.template}" needs the param "${name}".`,
        );
    return {
      message: { to: message.to, template: message.template, params },
      recipients: [...new Set(phones)].map((phone) => ({ phone })),
    };
  }

  async prepare(
    input: ChannelPreparationInput<SmsMessage, SmsRecipient>,
  ): Promise<PreparedSmsMessage> {
    templateOf(this.config, input.message.template);
    return {
      phone: input.recipient.phone,
      template: input.message.template,
      params: input.message.params ?? {},
    };
  }

  async send({
    message,
    signal,
  }: ChannelSendInput<PreparedSmsMessage>): Promise<ProviderSendResult> {
    try {
      const template = templateOf(this.config, message.template);
      const params: Record<string, string> = {};
      if (template.params) {
        for (const [providerName, messageName] of Object.entries(
          template.params,
        )) {
          const value = Object.hasOwn(message.params, messageName)
            ? message.params[messageName]
            : undefined;
          if (value === undefined)
            return smsErrorResult(
              new SmsProviderError('SMS_PARAMS_INVALID', {
                variable: messageName,
              }),
            );
          params[providerName] = value;
        }
      } else Object.assign(params, message.params);
      const receipt = await this.provider.send({
        phone: message.phone,
        templateId: template.templateId,
        params,
        signName: this.config.signName,
        signal,
      });
      return receipt.messageId
        ? { status: 'accepted', providerMessageId: receipt.messageId }
        : { status: 'accepted' };
    } catch (error) {
      return smsFailureResult(error, signal);
    }
  }
}

declare module '@nocobase/app-plugin-notification' {
  interface NotificationChannelSchemas {
    sms: { readonly recipient: SmsRecipient; readonly message: SmsMessage };
  }
}
