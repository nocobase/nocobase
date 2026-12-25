import type { MailersConfig } from '@nocobase/app-server/mailers/config';
import {
  AppConfigInvalidError,
  commitNamedEntryChanges,
  planLeafPatch,
  type AppConfigAccessor,
} from '@nocobase/app-server/config';
import { ApiError } from '@nocobase/app-server/router';

import type {
  AuthenticationSettingsChange,
  AuthenticationSettingsUpdate,
} from '../shared/settings.js';
import { hasMailSender, type AuthConfig } from './config.js';
import { lastSignInMethodError, type RequestText } from './request-text.js';

/**
 * Saves the settings the settings page changed, as values in the configuration store over what the deployment and the
 * code give. Only the given fields are written; `passwordResetMailer: null` removes the saved mailer. Each setting is
 * declared `live`, so the provider applies it to the running application before this returns.
 *
 * Password sign-in is only turned off while `signIn` says that somebody can still sign in another way; without `signIn`
 * nothing can tell, so it stays on.
 */
export async function updateAuthenticationSettings(
  config: AppConfigAccessor,
  { revision, ...input }: AuthenticationSettingsUpdate,
  actor: string,
  signIn?: {
    readonly text: RequestText;
    readonly hasOtherSignInMethod: () => Promise<boolean>;
  },
): Promise<AuthenticationSettingsChange> {
  if (!config.update || !config.layers || !config.isStored)
    throw new ApiError({
      status: 'FAILED_PRECONDITION',
      reason: 'AUTHENTICATION_SETTINGS_READ_ONLY',
      domain: 'authentication',
      message: 'This application cannot change its configuration at runtime.',
    });
  if (
    input.passwordSignIn === false &&
    config.get<AuthConfig>('auth')?.emailAndPassword?.enabled !== false &&
    !(await signIn?.hasOtherSignInMethod())
  )
    throw lastSignInMethodError(signIn?.text);
  if (input.passwordResetEnabled === true) {
    // Turning recovery on is refused while nothing can send the reset email, as email verification is.
    const auth = config.get<AuthConfig>('auth') ?? {};
    const mailer =
      input.passwordResetMailer === undefined
        ? auth.passwordReset?.mailer
        : (input.passwordResetMailer ?? undefined);
    if (
      typeof auth.emailAndPassword?.sendResetPassword !== 'function' &&
      !hasMailSender(
        {
          email: auth.email,
          passwordReset: {
            ...auth.passwordReset,
            ...(mailer === undefined ? { mailer: undefined } : { mailer }),
          },
        },
        {
          mailers: config.get<MailersConfig>('mailers'),
          channels: config.get<{
            channels?: Readonly<Record<string, unknown>>;
          }>('notification')?.channels,
        },
      )
    )
      throw new AppConfigInvalidError([
        {
          level: 'error',
          path: 'auth.passwordReset.enabled',
          message:
            'needs a mail sender: add an email channel on System settings › Notifications.',
        },
      ]);
  }
  const plan = planLeafPatch(config, 'auth', {
    emailAndPassword: {
      enabled: input.passwordSignIn,
      disableSignUp:
        input.selfSignUp === undefined ? undefined : !input.selfSignUp,
      autoSignIn: input.autoSignIn,
      requireEmailVerification: input.requireEmailVerification,
      minPasswordLength: input.minPasswordLength,
      maxPasswordLength: input.maxPasswordLength,
    },
    passwordReset: {
      enabled: input.passwordResetEnabled,
      mailer: input.passwordResetMailer,
    },
    session: {
      expiresIn: input.sessionExpiresIn,
      updateAge: input.sessionUpdateAge,
      storeSessionInDatabase: input.storeSessionInDatabase,
      cookieCache: { enabled: input.cookieCache },
    },
    rateLimit: {
      enabled: input.rateLimitEnabled,
      window: input.rateLimitWindow,
      max: input.rateLimitMax,
    },
  });
  // The invitation mailer belongs to the users section; it is saved in the same update, under the same revision.
  const invitations =
    input.invitationMailer === undefined
      ? undefined
      : planLeafPatch(config, 'users', {
          invitations: { mailer: input.invitationMailer },
        });
  const { takesEffect, hint, shadowed } = await commitNamedEntryChanges(
    config,
    invitations
      ? {
          ...plan,
          changes: [...plan.changes, ...invitations.changes],
          shadowed: [...plan.shadowed, ...invitations.shadowed],
        }
      : plan,
    { expectedRevision: revision, actor },
  );
  return { takesEffect, hint, shadowed };
}
