import type { NotificationSettingField } from '@nocobase/app-plugin-notification';
import { EMAIL_CHANNEL_FIELDS } from '../fields.js';
import {
  validateEmailChannelReference,
  type EmailChannelReferenceConfig,
} from './reference-config.js';
export type { EmailChannelReferenceConfig } from './reference-config.js';
import { resolveMailSenderFactory } from '@nocobase/app-server/mailers';
import type { ChannelContext } from '@nocobase/app-plugin-notification';
import type {
  ChannelConfigSummaryItem,
  NotificationI18nText,
} from '@nocobase/app-plugin-notification';
import { notificationProviderText } from '../i18n.js';
import { PROVIDERS_CONTRIBUTOR, settingItem } from '../summary.js';
import { MailSenderChannel, RESEND_CAPABILITIES } from './sender-channel.js';

/** A notification channel that sends through a named application mailer, or `mailers.default`. */
export class EmailChannel extends MailSenderChannel {
  static readonly type = 'email';
  static readonly fields: readonly NotificationSettingField[] =
    EMAIL_CHANNEL_FIELDS;
  static readonly contributor: string = PROVIDERS_CONTRIBUTOR;
  static readonly label: NotificationI18nText = notificationProviderText(
    'providers.email',
    'Email',
  );
  /** The mailer it sends through; the mailer's own settings live under `mailers`. */
  static summarize(
    config: EmailChannelReferenceConfig,
  ): readonly ChannelConfigSummaryItem[] {
    return [settingItem('mailer', config.mailer ?? 'mailers.default')];
  }
  static validateConfig(config: EmailChannelReferenceConfig): void {
    validateEmailChannelReference(config);
  }
  constructor(context: ChannelContext, config: EmailChannelReferenceConfig) {
    EmailChannel.validateConfig(config);
    const factory = resolveMailSenderFactory(context.container);
    const name = config.mailer ?? factory.defaultMailer;
    super(
      factory.create(
        name,
        `notification.channels.${context.channelName}.mailer`,
      ),
      factory.provider(name) === 'resend' ? RESEND_CAPABILITIES : undefined,
      context,
    );
  }
}
