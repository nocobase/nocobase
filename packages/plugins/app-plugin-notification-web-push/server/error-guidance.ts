import type {
  ChannelErrorGuidance,
  ChannelErrorInput,
  NotificationI18nText,
} from '@nocobase/app-plugin-notification/server';

import enUS from './locales/en-US.js';
import type { PushErrorCode } from './service.js';

type GuidanceName = keyof typeof enUS extends infer TKey
  ? TKey extends `errors.${infer TName}.summary`
    ? TName
    : never
  : never;

/** A cancelled send and a missing authorization hook, a defect in code, are nothing an administrator can fix. */
const byCode: Readonly<Record<PushErrorCode, GuidanceName | undefined>> = {
  PUSH_ABORTED: undefined,
  PUSH_HOOK_UNAVAILABLE: undefined,
  PUSH_AUTH_REJECTED: 'authRejected',
  PUSH_DEVICE_UNAVAILABLE: 'deviceOff',
  PUSH_KEY_CHANGED: 'keyChanged',
  PUSH_NOT_CONFIGURED: 'notConfigured',
  PUSH_PAYLOAD_INVALID: 'contentInvalid',
  PUSH_RATE_LIMITED: 'rateLimited',
  PUSH_REJECTED: 'rejected',
  PUSH_SERVICE_UNAVAILABLE: 'rejected',
  PUSH_SUBSCRIPTION_EXPIRED: 'expired',
  PUSH_UNCONFIRMED: 'unreachable',
  PUSH_UNREACHABLE: 'unreachable',
};

/** For the failures logged before pushes had codes, where the category alone is certain. */
const byCategory: Readonly<
  Partial<Record<NonNullable<ChannelErrorInput['category']>, GuidanceName>>
> = {
  authentication: 'authRejected',
  configuration: 'notConfigured',
  network: 'unreachable',
  rate_limit: 'rateLimited',
};

/** The runtime setting that fixes it. */
const fields: Readonly<Partial<Record<GuidanceName, string>>> = {
  authRejected: 'push.contact',
  notConfigured: 'push.privateKey',
};

/** The cause and the fix of a failed push, linked to Runtime settings › Browser push when it is fixed there. */
export function describePushError(
  error: ChannelErrorInput,
  text: (key: string, defaultValue: string) => NotificationI18nText,
): ChannelErrorGuidance | undefined {
  const name =
    error.code === undefined
      ? error.category && byCategory[error.category]
      : Object.hasOwn(byCode, error.code)
        ? byCode[error.code as PushErrorCode]
        : undefined;
  if (!name) return undefined;
  const field = fields[name];
  return {
    summary: text(`errors.${name}.summary`, enUS[`errors.${name}.summary`]),
    action: text(`errors.${name}.action`, enUS[`errors.${name}.action`]),
    ...(field
      ? {
          link: {
            text: text('issues.runtimeLink', enUS['issues.runtimeLink']),
            path: `/settings/notifications?tab=runtime&field=${field}`,
          },
        }
      : {}),
  };
}
