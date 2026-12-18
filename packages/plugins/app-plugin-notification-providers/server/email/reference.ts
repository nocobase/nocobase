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
  ChannelSettingsEntry,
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
  /** Its settings are those of its mailer, which password reset and invitations may use as well. */
  static readonly settingsEntry: ChannelSettingsEntry = {
    section: 'mailers',
    reference: 'mailer',
    defaultKey: 'default',
    defaultField: 'default',
    usedBy: mailerUsers,
  };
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
      // Without a mailer of its own it follows `mailers.default` as it is at each send.
      factory.create(
        config.mailer,
        `notification.channels.${context.channelName}.mailer`,
      ),
      factory.provider(name) === 'resend' ? RESEND_CAPABILITIES : undefined,
      context,
    );
  }
}

interface MailerUserConfig {
  readonly auth?: {
    readonly email?: unknown;
    readonly emailAndPassword?: { readonly requireEmailVerification?: boolean };
    readonly emailVerification?: { readonly sendVerificationEmail?: unknown };
    readonly passwordReset?: {
      readonly enabled?: boolean;
      readonly mailer?: string;
      readonly emailChannel?: string;
    };
  };
  readonly users?: {
    readonly invitations?: {
      readonly mailer?: string;
      readonly emailChannel?: string;
    };
  };
}

/**
 * What sends through mailer `name` besides notification channels, in the precedence each applies: password reset names
 * it, or uses the default while it is turned on with no inline sender or legacy channel; email verification, while it
 * is required and the code sends no verification email itself, sends through the same mailer as password reset;
 * invitations name it, or use the default without a legacy channel.
 */
function mailerUsers(
  config: { get<TValue = unknown>(path: string): TValue | undefined },
  name: string,
  isDefault: boolean,
): readonly NotificationI18nText[] {
  const reset = config.get<MailerUserConfig['auth']>('auth');
  const invitations =
    config.get<MailerUserConfig['users']>('users')?.invitations;
  const users: NotificationI18nText[] = [];
  const passwordReset = reset?.passwordReset;
  const resetSender =
    passwordReset?.mailer === name ||
    (passwordReset?.mailer === undefined &&
      isDefault &&
      reset?.email === undefined &&
      passwordReset?.emailChannel === undefined);
  if (
    passwordReset?.mailer === name ||
    (passwordReset?.mailer === undefined &&
      isDefault &&
      passwordReset?.enabled === true &&
      reset?.email === undefined &&
      passwordReset.emailChannel === undefined)
  )
    users.push(
      notificationProviderText('usedBy.passwordReset', 'Password reset'),
    );
  if (
    resetSender &&
    reset?.emailAndPassword?.requireEmailVerification === true &&
    typeof reset.emailVerification?.sendVerificationEmail !== 'function'
  )
    users.push(
      notificationProviderText(
        'usedBy.emailVerification',
        'Email verification',
      ),
    );
  if (
    config.get('users') !== undefined &&
    (invitations?.mailer === name ||
      (invitations?.mailer === undefined &&
        invitations?.emailChannel === undefined &&
        isDefault))
  )
    users.push(
      notificationProviderText('usedBy.invitations', 'User invitations'),
    );
  return users;
}
