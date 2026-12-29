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
      testAuthenticator: 'Test an authenticator',
    },
  },
  authenticators: {
    types: {
      username: 'Username sign-in',
      deviceAuthorization: 'Command line sign-in',
      bearer: 'Bearer token',
      twoFactor: 'Two-factor authentication',
      social: 'Social sign-in',
      oidc: 'Single sign-on (OIDC)',
    },
    fields: {
      verificationUri: 'Approval page',
      verificationUriHint: 'Where people approve a sign-in, such as /device.',
      expiresIn: 'Code lifetime',
      expiresInHint: 'How long a code can be approved, such as 10m.',
      interval: 'Polling interval',
      intervalHint:
        'How often the command line asks for the result, such as 5s.',
      clientIds: 'Allowed clients',
      clientIdsHint:
        'The command-line clients that may ask for a sign-in. nocobase-cli when empty.',
      provider: 'Provider',
      clientId: 'Client ID',
      clientSecret: 'Client secret',
      tenantId: 'Tenant ID',
      tenantIdHint:
        'Only for Microsoft: the Entra ID tenant whose accounts may sign in.',
      signUp: 'Unknown accounts',
      signUpHint:
        'Whether signing in with an account nobody here has linked creates a user, or only existing users may sign in.',
      label: 'Name on the sign-in page',
      labelHint:
        "What the sign-in button says. The authenticator's name when empty.",
      socialLabelHint:
        "What the sign-in button says. The provider's name, such as GitHub, when empty.",
      discoveryUrl: 'Discovery URL',
      discoveryUrlHint:
        "The provider's OpenID Connect configuration address. The other addresses are then found by themselves.",
      authorizationUrl: 'Authorization URL',
      authorizationUrlHint:
        'Only for a provider without a discovery URL, together with the token URL.',
      tokenUrl: 'Token URL',
      userInfoUrl: 'User info URL',
      scopes: 'Scopes',
      scopesHint:
        'What the application asks the provider for. openid, profile and email when empty.',
      pkce: 'PKCE',
      pkceHint:
        'Protects the sign-in code from being used by someone else. Turn it off only for a provider that does not support it.',
      issuer: 'Name in the authenticator app',
      issuerHint:
        'What people see beside their code in Google Authenticator, 1Password and other apps. NocoBase when empty.',
      trustDeviceDays: 'Trust devices for (days)',
      trustDeviceDaysHint:
        'From 0 to 365. A trusted device does not ask for a code during this time; 0 asks at every sign-in.',
    },
    signUp: {
      create: 'Create a user',
      existing: 'Only existing users may sign in',
    },
    hints: {
      callbackUrl: 'Callback URL',
      savedNotInUse: 'Saved, but not in use: {{message}}',
      shadowed:
        'An environment variable keeps the value in use: {{paths}}. Remove it to change the value here.',
    },
    usedBy: {
      notificationChannel: 'Notification channel: {{name}}',
      userSync: 'User sync: {{name}}',
    },
    test: {
      connected: 'The connection works.',
      failed: 'The connection failed.',
      unreachable:
        'The provider could not be reached. Check the address and the network.',
      discoveryInvalid:
        'The address returned no valid OpenID Connect configuration. Check the discovery URL.',
      credentialsRejected:
        'The provider refused the client ID or client secret.',
      tokenEndpointFailed:
        "The provider's token address did not answer as expected. Check the token URL.",
    },
    problems: {
      duration: '{{label}} must be a length of time, such as 30s, 10m or 1h.',
      trustDeviceDays: '{{label}} must be a whole number from 0 to 365.',
    },
    errors: {
      readOnly: 'This application cannot change its configuration at runtime.',
      notFound: 'There is no authenticator named {{name}}.',
      nameTaken: 'The name {{name}} is taken. Choose another one.',
      typeUnknown:
        'No plugin of this application provides the authenticator type {{type}}.',
      singletonExists:
        'Only one authenticator of this type is allowed, and {{name}} already is one.',
      notRestorable:
        '{{name}} was added here, so there is no deployed definition to restore.',
      notDeletable:
        '{{name}} cannot be deleted because the deployment defines it. Turn it off instead.',
      inUse:
        '{{name}} is in use: {{labels}}. Choose another authenticator there first.',
      identityChange:
        'This change can keep {{total}} linked accounts from signing in. Confirm it to continue.',
      identityChangeUsedBy:
        'This change can keep the sync sources that use this authenticator from syncing: {{names}}. Confirm it to continue.',
      identityChangeLinkedAndUsedBy:
        'This change can keep {{total}} linked accounts from signing in and the sync sources that use this authenticator from syncing: {{names}}. Confirm it to continue.',
      lastSignInMethod:
        'This is the last way to sign in. Turn on another sign-in method first.',
      secretRequired:
        'The address is on another server, so the secret has to be entered again. If the deployment sets the secret, change the address there.',
      testLimited: 'Too many connection tests. Try again in a minute.',
      testUnsupported:
        'Authenticators of type {{type}} have no connection test.',
      invalid: '{{name}} cannot be used with these settings: {{message}}',
    },
  },
};

export type AuditLocaleResource = LocaleResource<typeof enUS>;
export default enUS;
