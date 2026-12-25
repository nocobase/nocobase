import type { BetterAuthPlugin } from 'better-auth';
import { createAuthMiddleware } from 'better-auth/api';
import { twoFactor } from 'better-auth/plugins';

const DAY = 24 * 60 * 60;

/** The issuer authenticator apps show while the setting is empty. */
export const DEFAULT_TWO_FACTOR_ISSUER = 'NocoBase';
/** How many days a trusted device skips the code; `max` keeps the cookie below the 400 days browsers allow. */
export const TRUST_DEVICE_DAYS = { default: 30, min: 0, max: 365 } as const;

export function isTrustDeviceDays(value: unknown): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= TRUST_DEVICE_DAYS.min &&
    (value as number) <= TRUST_DEVICE_DAYS.max
  );
}

/**
 * Asks for the code at every sign-in, on devices trusted under an earlier setting too: Better Auth accepts a trust
 * cookie until it expires, whatever the lifetime is now, so the sign-in does not get to see it.
 */
const forgetTrustedDevices = (): BetterAuthPlugin => ({
  id: 'nocobase-forget-trusted-devices',
  hooks: {
    before: [
      {
        matcher: ({ path }) => path?.startsWith('/sign-in/') === true,
        handler: createAuthMiddleware((context) => {
          const headers = new Headers(context.headers);
          const { name } = context.context.createAuthCookie('trust_device');
          const kept = (headers.get('cookie') ?? '')
            .split(';')
            .filter((cookie) => cookie.split('=', 1)[0].trim() !== name);
          headers.set('cookie', kept.join(';'));
          return Promise.resolve({ context: { headers } });
        }),
      },
    ],
  },
});

/** Better Auth's two-factor plugin with the settings of the `two-factor` authenticator. */
export function twoFactorPlugins(settings: {
  readonly issuer?: string;
  readonly trustDeviceDays?: number;
}): readonly BetterAuthPlugin[] {
  const days = settings.trustDeviceDays ?? TRUST_DEVICE_DAYS.default;
  return [
    twoFactor({
      issuer: settings.issuer?.trim() || DEFAULT_TWO_FACTOR_ISSUER,
      trustDeviceMaxAge: days * DAY,
    }),
    ...(days === 0 ? [forgetTrustedDevices()] : []),
  ];
}

/** For how many days the running `two-factor` plugin lets a person trust a device; `0` without one. */
export function trustDeviceDaysOf(
  plugin: BetterAuthPlugin | undefined,
): number {
  if (!plugin) return 0;
  const options = plugin.options as
    { readonly trustDeviceMaxAge?: number } | undefined;
  const seconds = options?.trustDeviceMaxAge ?? TRUST_DEVICE_DAYS.default * DAY;
  return seconds > 0 ? Math.max(1, Math.round(seconds / DAY)) : 0;
}
