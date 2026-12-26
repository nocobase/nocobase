import type {
  ChannelErrorGuidance,
  NotificationProviderErrorCategory,
} from '@nocobase/app-plugin-notification';

import { notificationProviderText } from './i18n.js';
import enUS from './locales/en-US.js';

type Texts = Omit<(typeof enUS)['errors'], 'channelsLink'>;
/** One failure this package explains, such as `sms.signatureInvalid`: the path of its texts under `errors`. */
export type ErrorGuidanceKey = {
  [TGroup in keyof Texts]: `${TGroup}.${keyof Texts[TGroup] & string}`;
}[keyof Texts];

/** Failures whose fix is a setting of the channel, linked to the notification settings page. */
const FIXED_IN_CHANNEL: ReadonlySet<ErrorGuidanceKey> = new Set([
  'sms.signatureInvalid',
  'sms.templateInvalid',
  'sms.paramsInvalid',
  'sms.authFailed',
  'sms.endpointInvalid',
  'webhook.signatureInvalid',
  'webhook.webhookInvalid',
  'webhook.refused',
  'email.authFailed',
  'email.connectionFailed',
  'email.timeout',
  'email.tlsFailed',
  'email.hostNotFound',
  'email.resendKeyInvalid',
  'email.resendDomain',
]);

/** Which guidance a channel type gives for each stable code, and for the category of any other code. */
export interface ErrorGuidanceMap {
  readonly codes: Readonly<Record<string, ErrorGuidanceKey>>;
  readonly categories?: Readonly<
    Partial<Record<NotificationProviderErrorCategory, ErrorGuidanceKey>>
  >;
}

export function errorGuidanceKey(
  error: {
    readonly code?: string;
    readonly category?: NotificationProviderErrorCategory;
  },
  { codes, categories }: ErrorGuidanceMap,
): ErrorGuidanceKey | undefined {
  if (error.code !== undefined && Object.hasOwn(codes, error.code))
    return codes[error.code];
  return error.category && categories?.[error.category];
}

/** The localized cause and fix, with the English catalogue's own text as the default. */
export function errorGuidance(
  key: ErrorGuidanceKey | undefined,
): ChannelErrorGuidance | undefined {
  if (!key) return undefined;
  const [group, name] = key.split('.') as [keyof Texts, string];
  const texts = (
    enUS.errors[group] as Readonly<
      Record<string, { readonly summary: string; readonly action: string }>
    >
  )[name]!;
  return {
    summary: notificationProviderText(`errors.${key}.summary`, texts.summary),
    action: notificationProviderText(`errors.${key}.action`, texts.action),
    ...(FIXED_IN_CHANNEL.has(key)
      ? {
          link: {
            text: notificationProviderText(
              'errors.channelsLink',
              enUS.errors.channelsLink,
            ),
            path: '/settings/notifications',
          },
        }
      : {}),
  };
}
