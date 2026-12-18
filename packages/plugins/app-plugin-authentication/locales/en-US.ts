import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  audit: {
    operations: {
      signIn: 'Sign in',
      signInWithEmail: 'Sign in with email',
      signInWithUsername: 'Sign in with a username',
      signUp: 'Sign up',
      signOut: 'Sign out',
      changePassword: 'Change password',
      resetPassword: 'Reset password',
      updateProfile: 'Update profile',
      createApiKey: 'Create an API key',
      revokeApiKey: 'Revoke an API key',
      signInWithProvider: 'Sign in with a provider',
      requestPasswordReset: 'Request a password reset',
      changeEmail: 'Change email',
      deleteAccount: 'Delete account',
      revokeSessions: 'Revoke sessions',
      linkAccount: 'Link an account',
      unlinkAccount: 'Unlink an account',
      deviceAuthorization: 'Authorize a device',
      twoFactor: 'Two-factor authentication',
      passkey: 'Passkey',
    },
  },
};

export type AuditLocaleResource = LocaleResource<typeof enUS>;
export default enUS;
