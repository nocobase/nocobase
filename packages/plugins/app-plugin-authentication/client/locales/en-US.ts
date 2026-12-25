import auditLabels from '../../locales/en-US.js';
import type { LocaleResource } from '@nocobase/i18n';
import errorMessages from '../actions/error-messages.js';

const messages = {
  settings: {
    title: 'Authentication',
    navigationDescription:
      'How people sign in, register, recover passwords and stay signed in.',
    description:
      'How people sign in, register, recover passwords and stay signed in.',
    loadFailed: 'Could not load the authentication settings.',
    retry: 'Retry',
    yes: 'Yes',
    no: 'No',
    source: {
      env: 'Environment variable',
      file: 'config.yml',
      code: 'Code',
      default: 'Default',
      store: 'Saved here',
    },
    columns: {
      source: 'Source',
    },
    duration: {
      days_one: '{{count}} day',
      days_other: '{{count}} days',
      hours_one: '{{count}} hour',
      hours_other: '{{count}} hours',
      minutes_one: '{{count}} minute',
      minutes_other: '{{count}} minutes',
      seconds_one: '{{count}} second',
      seconds_other: '{{count}} seconds',
    },
    tabs: {
      authenticators: 'Authenticators',
      session: 'Sessions & security',
    },
    issues: {
      title_one: '{{count}} item needs attention',
      title_other: '{{count}} items need attention',
      passwordResetUnavailable:
        'Password recovery is off: people who forget their password must ask an administrator to reset it.',
      publicOriginMissing:
        'app.publicOrigin is not set: links in emails and third-party sign-in callback URLs cannot be built.',
      registrationFeedback:
        'Registering with an email that already has an account gives the person no guidance. Turn on sign-in after registration, email verification or an existing-user notice.',
      view: 'View',
    },
    status: {
      enabled: 'On',
      incomplete: 'Incomplete',
      disabled: 'Off',
      error: 'Not in use',
      notConfigured: 'Not configured',
    },
    methods: {
      missingSettings: '{{provider}} is missing {{settings}}',
      migration: 'Database migration',
      password: {
        title: 'Password',
        descriptionEmail: 'Email and a password',
        description: 'Email or username and a password',
      },
      device: {
        title: 'Command line sign-in',
        description:
          'Approve a command-line tool’s sign-in in the browser (/device)',
      },
      apiKey: {
        title: 'API keys',
        description: 'Programs call the API without the sign-in page',
      },
      sso: {
        title: 'Single sign-on (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID and more',
      },
      social: {
        title: 'Social accounts',
        description: 'Google, GitHub, Microsoft and more',
      },
      twoFactor: {
        title: 'Two-factor authentication',
        description: 'Enter a one-time code after the password',
      },
      passkey: {
        title: 'Passkeys',
        description: 'Sign in with a fingerprint, face or security key',
      },
    },
    registration: {
      title: 'Self-registration',
      selfSignUp: 'People can register themselves',
      allowed: 'Allowed',
      notAllowed: 'Not allowed',
      autoSignIn: 'Signed in right after registering',
      requireEmailVerification: 'Email verification',
      required: 'Required',
      notRequired: 'Not required',
      invite: 'Invitations',
      inviteAction: 'Invite in Users',
      inviteLabel: 'Invitation links',
      inviteValue: 'Sent from Users',
      inviteEmail: 'Invitation emails',
    },
    password: {
      username: 'Username',
      usernameValue:
        '{{min}}–{{max}} letters, digits, underscores or dots, case-insensitive',
      minLength: 'Minimum length',
      maxLength: 'Maximum length',
      characters: 'characters',
    },
    reset: {
      title: 'Forgot password (recovery by email)',
      off: 'Off',
      enabled: 'Recover by email',
      senderMailer: 'Uses the mailer {{name}}',
      senderInline: 'Uses auth.email ({{provider}})',
      sender_legacyChannel: 'Uses a legacy notification channel',
      sender_custom: 'The application’s own callback',
      sender_none: 'No mail sender is configured',
      publicOrigin: 'Public address of the application',
      publicOriginMissing: 'not set, so reset links cannot be built',
      customLabel: 'Reset emails',
      mailer: 'Mailer',
      mailerDefault: 'Default mailer ({{name}})',
      mailerDefaultNone: 'Default mailer',
      addMailChannel: 'Add an email channel in Notifications',
    },
    session: {
      title: 'Sessions',
      expiresIn: 'Stay signed in for',
      updateAge: 'Refresh interval',
      updateAgeValue: 'At most once every {{duration}}',
      storage: 'Stored in',
      storage_database: 'Database',
      storage_cache: 'Cache only',
      cookieCache: 'Cookie cache',
      cookie: 'Cookie',
      httpsOnly: 'HTTPS only',
      httpAndHttps: 'HTTP and HTTPS',
    },
    security: {
      title: 'Keys and cookies',
      signingKeys: 'Signing keys',
      keys_authSecret: 'A single auth.secret, without versions',
      keys_authSecrets_one:
        'Set in auth.secrets, current v{{version}}, {{count}} older version kept',
      keys_authSecrets_other:
        'Set in auth.secrets, current v{{version}}, {{count}} older versions kept',
      keys_secretsKeys_one:
        'Derived from secrets.keys, current v{{version}}, {{count}} older version kept',
      keys_secretsKeys_other:
        'Derived from secrets.keys, current v{{version}}, {{count}} older versions kept',
      oauthTokens: 'Third-party tokens',
      encrypted: 'Stored encrypted',
      notEncrypted: 'Stored unencrypted',
      rateLimit: 'Sign-in rate limit',
      rateLimitEnabled: 'Limit requests',
      rateLimitWindow: 'Time window',
      rateLimitMax: 'Requests per window',
      requests: 'requests',
    },
    blocked: {
      title: 'Accounts that cannot sign in',
      disabled: 'Disabled users',
      service: 'Service accounts',
      none: 'None',
      count_one: '{{count}} account',
      count_other: '{{count}} accounts',
    },
    off: 'Off',
    form: {
      unsaved: 'Unsaved changes',
      discard: 'Discard changes',
      save: 'Save',
      saved: 'Settings saved',
      savedNow: 'New sign-ins and requests use them now.',
      shadowed:
        'Not in use yet: the environment variable {{name}} still sets it.',
      overridden: 'Not in use yet: the deployment still sets it.',
      discardTitle: 'Discard unsaved changes?',
      discardDescription:
        'Your changes have not been saved. If you continue, they are lost.',
      keepEditing: 'Keep editing',
      readOnlyFrom: 'Can’t be changed here, set by',
      unit: 'Unit',
      units: {
        seconds: 'seconds',
        minutes: 'minutes',
        hours: 'hours',
        days: 'days',
      },
      viewOnly:
        'You can view these settings but not change them: that needs the Configure permission of Authentication.',
      storeDisabled:
        'These settings can’t be saved here because the application keeps no configuration store. Change them in config.yml and restart.',
      noStore:
        'These settings can’t be changed while the application runs. Change them in config.yml and restart.',
      errors: {
        range: 'Enter a whole number from {{min}} to {{max}}.',
        durationRange: 'Enter a length of time from {{min}} to {{max}}.',
        minAboveMax:
          'The minimum length can’t be greater than the maximum length.',
        updateAgeAboveExpiry:
          'Can’t be longer than how long people stay signed in.',
        noVerificationSender:
          'No mailer can send verification emails yet. Add an email channel first.',
        noResetSender:
          'No mailer can send reset emails yet. Add an email channel first.',
        invalid: 'This value was not accepted.',
        conflict:
          'Someone else changed these settings first. Their values are loaded and your changes are kept; check them and save again.',
        readOnly: 'These settings can’t be saved here.',
        locked:
          'A setting you changed is fixed by the deployment and can’t be changed here.',
        forbidden: 'You don’t have permission to change these settings.',
        failed: 'Could not save the settings. Try again.',
      },
    },
  },
  guide: {
    handOver: 'Hand over to an agent',
    promptHint:
      'Filled in from this application’s configuration; edit it before copying if needed.',
    publicOriginMissing:
      'app.publicOrigin is not set, so the prompt uses the address you are browsing ({{origin}}). Confirm it is the public address.',
    notes: 'Notes',
    after: 'After deploying',
    twoFactor: {
      title: 'Turn on two-factor authentication',
      description:
        'Once it is on, people set up an authenticator app in Account and security, and after their password they enter a 6-digit code. It takes a code change, a database migration and a redeployment: give the prompt below to your development agent (Claude Code, Codex and the like, in the application’s repository). This page saves nothing.',
      note1:
        'Nobody is forced to use it: each person sets it up for themselves in Account and security.',
      after: 'Account and security shows a Two-factor authentication section.',
    },
    passkey: {
      title: 'Turn on passkeys',
      description:
        'Once it is on, people add a passkey (fingerprint, face or security key) in Account and security, and the sign-in page offers “Sign in with a passkey”. It takes a code change, a database migration and a redeployment: give the prompt below to your development agent (Claude Code, Codex and the like, in the application’s repository). This page saves nothing.',
      note1:
        'Passkeys only work over HTTPS (localhost excepted); otherwise the browser refuses them.',
      note2:
        'Changing the domain after deployment invalidates every passkey already added.',
      after:
        'The sign-in page offers “Sign in with a passkey”, and Account and security shows a Passkeys section.',
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Copy prompt',
    label: 'Prompt for your development agent',
    followSignIn:
      'Follow the “Adding sign-in methods” reference of the nocobase-app-plugin-authentication Skill:',
    followPlugin:
      'Follow the “Enabling an official Better Auth plugin” reference of the nocobase-app-plugin-authentication Skill:',
    discoveryUnknown:
      '(the OIDC discovery URL {{name}} publishes, ending in /.well-known/openid-configuration)',
    sso: {
      intro:
        'Turn on single sign-on with {{name}} in this NocoBase application (auth.authenticators, type: oidc).',
      add: 'In server/config/auth.ts, add {{id}} with type: oidc and discoveryUrl {{discovery}} to authenticators, keeping the entries already there.',
    },
    application: 'The application is {{appName}}, reached at {{origin}}.',
    oauth: {
      intro:
        'Turn on sign-in with {{name}} in this NocoBase application. type: social does not cover {{name}}, so connect it under auth.authenticators with type: oidc, which also takes the endpoints of an OAuth 2.0 provider.',
      add: 'In server/config/auth.ts, add {{id}} with type: oidc to authenticators, keeping the entries already there. If {{name}} publishes OIDC discovery, set its discoveryUrl. Otherwise set authorizationUrl, tokenUrl and userInfoUrl from {{name}}’s documentation; the user info then has to return the account id as sub or id, and an email. If {{name}} works differently, register an authenticator type for it as “Provide a type from the application” in the Skill’s authenticators reference describes.',
    },
    social: {
      intro:
        'Turn on sign-in with {{name}} in this NocoBase application (auth.authenticators, type: social).',
      add: 'In server/config/auth.ts, add {{id}} with type: social and provider: {{id}} to authenticators, keeping the entries already there.',
    },
    custom: {
      intro:
        'Turn on single sign-on with {{name}} in this NocoBase application. The sign-in of {{name}} does not follow the OIDC standard, so type: oidc cannot connect it: register an authenticator type for it and configure it under auth.authenticators.',
      add: 'As “Provide a type from the application” in the Skill’s authenticators reference describes, register the type {{type}} through authenticatorTypesToken in server/providers/{{id}}-sign-in.ts and add that provider to server/providers/index.ts. Then add {{id}} with this type to authenticators in server/config/auth.ts, keeping the entries already there.',
      feishu:
        'The client ID is the App ID and the client secret the App Secret; accounts are identified by union_id. To receive email addresses, enable the permission contact:user.email:readonly in the Feishu app and request it in scopes.',
      dingtalk:
        'The client ID and client secret are those of the DingTalk app, which needs the permission Contact.User.Read; accounts are identified by unionId. To admit only your own organization, request the scopes openid and corpid and refuse a token with another corpId.',
      wecom:
        'The client ID is the corporation’s CorpID, the client secret the app’s Secret, and agentId the app’s AgentId; accounts are identified by userid. In the WeCom admin console, set the domain of {{origin}} as the app’s callback domain for web sign-in and add the server’s outbound IP address to the trusted IPs.',
    },
    credentials:
      'Map clientId and clientSecret in env from the environment variables {{prefix}}_CLIENT_ID and {{prefix}}_CLIENT_SECRET; never write them into code.',
    firstSignIn: {
      create:
        'First sign-in: create an account automatically, with the same roles as self-registration (signUp: create).',
      existing:
        'First sign-in: existing accounts only (signUp: existing). People are invited in Users first and link {{name}} in Account and security before signing in with it.',
    },
    matching:
      'Authenticators match accounts by the provider’s identity and never merge them into an existing user by email, so leave account.accountLinking as it is.',
    callback:
      'The callback URL is {{callback}}. Make sure app.publicOrigin is {{origin}}.',
    checkProvider:
      'Check that the sign-in page shows “Sign in with {{name}}” and that Account and security can link and unlink {{name}}. Both list authenticators by themselves, so client/plugins.ts stays as it is; only a sign-in page that does not call useAuthenticatorSignInButtons() yet has to add it.',
    testsProvider:
      'Add a sign-in flow test and run lint, typecheck, test and build. No database migration is needed.',
    configIntro: 'Configuration to start from:',
    config: {
      merge:
        'merge into the existing defineAuthConfig() and keep the entries already there',
      discovery: 'A. The provider publishes OIDC discovery.',
      endpoints:
        'B. Plain OAuth 2.0: use this entry instead. The user info has to return sub or id, and email.',
      placeholderEmail:
        'Better Auth requires an email address; one ending in .invalid never receives mail.',
      authCode:
        'DingTalk sends the code back as authCode; Better Auth reads code.',
      corpToken:
        'Never return the corporation’s access token: Better Auth would store it as this person’s own.',
    },
    doneProvider:
      'When you are done, tell me which files you changed and which environment variables the deployment must set.',
    twoFactor: {
      intro:
        'Turn on two-factor authentication in this NocoBase application (the official Better Auth plugin twoFactor).',
      add: 'In server/config/auth.ts, add twoFactor({ issuer: {{appName}} }) from better-auth/plugins to the plugins, and in client/config/auth.ts add twoFactorClient() from better-auth/client/plugins, keeping the plugins already there.',
      migration:
        'Add a migration in database/main/migrations/ that follows the twoFactor schema of the installed better-auth version (the Skill has the one for 1.7.21): create the twoFactor table and add twoFactorEnabled to user, with a down. Do not run better-auth’s own migrate or schema generation.',
      account:
        'Add a Two-factor authentication section to Account and security (extend the page or replace it with authentication({ accountSecurityComponentLoader })): people turn it on with their password, scan the code with an authenticator app, verify it, keep their backup codes and turn it off again. It stays optional for everyone.',
      signIn:
        'On the sign-in page, when sign-in answers twoFactorRedirect, ask for the code and finish with twoFactor.verifyTotp, or twoFactor.verifyBackupCode for a backup code.',
      tests:
        'Confirm Account and security shows the Two-factor authentication section. Add a migration test and a sign-in flow test, and run lint, typecheck, test and build.',
    },
    passkey: {
      intro:
        'Turn on passkeys in this NocoBase application (the official Better Auth plugin passkey, from the @better-auth/passkey package).',
      add: "Install @better-auth/passkey at the same version as better-auth. In server/config/auth.ts, add passkey from @better-auth/passkey to the plugins with rpName {{appName}}, reading rpID (the host name) and origin from app.publicOrigin instead of hard-coding them; the public address is {{origin}}, so set app.publicOrigin to it. Pass schema: { passkey: { fields: { credentialID: 'credentialId' } } }, because snake_case column names cannot spell credentialID back. In client/config/auth.ts, add passkeyClient from @better-auth/passkey/client, keeping the plugins already there.",
      migration:
        'Add a migration in database/main/migrations/ that follows the passkey schema of the installed version (the Skill has the one for 1.7.21), storing credentialID as credentialId: create the passkey table, with a down. Do not run better-auth’s own migrate or schema generation.',
      account:
        'Add a Passkeys section to Account and security (extend the page or replace it with authentication({ accountSecurityComponentLoader })) where people add, rename and delete their passkeys.',
      signIn:
        'Add “Sign in with a passkey” to the sign-in page (signIn.passkey).',
      tests:
        'Confirm Account and security shows the Passkeys section and the sign-in page shows the passkey button. Add a migration test and run lint, typecheck, test and build.',
    },
    doneMethod:
      'When you are done, tell me which files you changed and what to watch for when deploying.',
  },
  sso: {
    breadcrumb: 'Turn on single sign-on or social sign-in',
    title: 'Turn on single sign-on (OIDC)',
    socialTitle: 'Turn on social sign-in',
    description:
      'Create an application with the identity provider, then give the prompt below to your development agent (Claude Code, Codex and the like, in the application’s repository). The client secret stays in the deployment’s environment variables and is never entered here. This page saves nothing.',
    provider: 'Identity provider',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Other',
    id: 'Identifier',
    idLocked:
      'The id of {{name}}, which is part of the callback URL. For another provider, choose Other.',
    idHint:
      'Part of the callback URL. Do not change it after deployment, or linked accounts stop working.',
    createApp: '1. Create the application in {{name}}',
    copy: 'Copy',
    copied: 'Copied',
    callbackHint:
      'Enter this callback URL as the redirect URL in {{name}}’s developer console, and note the client ID and client secret.',
    publicOriginMissing:
      'app.publicOrigin is not set, so the callback URL uses the address you are browsing. Confirm it is the public address.',
    firstSignIn: '2. First sign-in',
    create: 'Create an account automatically',
    createHint:
      'The first sign-in with {{name}} creates a new user, with the same roles as self-registration.',
    existing: 'Existing accounts only',
    existingHint:
      'Invite people in Users first; they link {{name}} in Account and security before signing in with it.',
    handOver: '3. Hand over to an agent',
    promptHint:
      'Updates with the choices above; edit it before copying if needed.',
    deploy: '4. Deploy',
    deployDescription:
      'Set {{prefix}}_CLIENT_ID and {{prefix}}_CLIENT_SECRET in the deployment and redeploy. Under Authenticators it is on, and the sign-in page shows “Sign in with {{name}}”.',
    back: 'Back',
  },

  authenticatorUi: {
    listFailed: 'Could not load the authenticators.',
    loadFailed: 'This part of the page could not be loaded.',
    copy: 'Copy {{name}}',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the text and copy it yourself.',
    columns: {
      name: 'Name',
      type: 'Type',
      config: 'Configured in {{path}}',
    },
    signIn: {
      failed: 'Could not sign in. Please try again.',
      notLinked:
        'This account is not linked to a user yet. Sign in another way, then link it in Account & security.',
      signUpDisabled:
        'No user belongs to this account. Ask an administrator for access.',
      cancelled: 'The sign-in was cancelled.',
    },
    form: {
      addTitle: 'Add an authenticator',
      addDescription: 'It is used as soon as it is saved, without a restart.',
      nameHint:
        'Lowercase letters, digits and hyphens, starting with a letter. It cannot be changed later.',
      callbackUrl: 'Callback URL',
      callbackHint: 'Register this address with the identity provider.',
      locked: 'The deployment sets this, so it cannot be changed here.',
      onePerLine: 'Enter one per line.',
      choose: 'Choose',
      keepSecret: 'Saved. Leave empty to keep it.',
      test: 'Test connection',
      testPassed: 'The connection works.',
      testFailed: 'The connection could not be tested. Please try again.',
      saved: '{{name}} was saved',
      saveFailed: 'Could not save the authenticator. Please try again.',
      errors: {
        required: 'Fill in this field.',
        name: 'Use up to 32 lowercase letters, digits and hyphens, starting with a letter.',
        nameTaken: 'This name is taken.',
      },
      added: '{{name}} was added',
      create: 'Add and turn on',
      advanced: 'Advanced settings',
    },
    restore: {
      title: 'Restore {{name}}?',
      description:
        'The settings saved here are removed, and those of the deployment are used again.',
      action: 'Restore the deployed settings',
      done: '{{name}} was restored',
    },
    identityChange: {
      title: 'Change how accounts are recognized?',
      description:
        'Accounts linked to {{name}}: {{total}}. After this change the provider may identify these people differently, and they may no longer be able to sign in.',
      action: 'Change anyway',
    },
    actionsFor: 'Actions for {{name}}',
    use: 'Use {{name}}',
    turnOn: 'Turn on',
    turnOff: 'Turn off',
    turnedOn: '{{name}} is on',
    turnedOff: '{{name}} is off',
    toggleFailed: 'Could not change {{name}}. Please try again.',
    linkedAccounts: 'Linked accounts',
    usedByLabel: 'Used by',
    usedBy: 'Used by {{names}}',
    inCode:
      'The application’s code configures this in {{path}}, so it is only shown here.',
    notOnPage: 'This is on, but your sign-in page doesn’t show it.',
    openSettings: 'Open settings',
    password: {
      title: 'Email & password',
      rules: 'Sign-in & password',
      registration: 'Registration & invitations',
      recovery: 'Password recovery',
      off: 'Nobody can sign in, register or recover an account with a password. Passwords, usernames and these settings are kept.',
      username: 'Sign-in with a username',
      usernameHint:
        'When off, people can only sign in with their email and password.',
    },
    commandLine: {
      bearer: 'Bearer token access',
      bearerHint:
        'Command-line tools call the API with this token after signing in. Applies at once.',
    },
    apiKeys: {
      description:
        'Keys are created and revoked on the API keys page. While this is off, existing keys are kept but not accepted.',
      manage: 'Manage API keys',
    },
    activation: {
      title: 'Activate {{name}}',
      hint: 'Give this line to your development agent. Once the application is redeployed, this type can be added here.',
    },
    remove: {
      title: 'Delete {{name}}?',
      description:
        'People can no longer sign in with it from now on, and its settings are deleted.',
      linked:
        'People can no longer sign in with it from now on, and its settings are deleted. Linked accounts: {{total}}.',
      action: 'Delete',
      done: '{{name}} was deleted',
      failed: 'Could not delete {{name}}. Please try again.',
    },
  },
  account: {
    title: 'Account & security',
    navigationDescription: 'Your sign-in details, password and devices.',
    description:
      'Your sign-in details, password and the devices you are signed in on. Changes here affect only you.',
    cancel: 'Cancel',
    save: 'Save',
    failed: 'Something went wrong. Please try again.',
    loadFailed: 'Could not load your sign-in accounts.',
    profile: {
      title: 'Profile',
      name: 'Display name',
      change: 'Change display name',
      changed: 'Display name changed',
    },
    signIn: {
      title: 'Sign-in details',
      username: 'Username',
      email: 'Email',
      contactAdmin: 'Ask an administrator to change your username or email.',
    },
    password: {
      title: 'Password',
      changedAt: 'Last changed {{date}}',
      change: 'Change password',
      none: 'You sign in without a password, through a linked account.',
      mismatch: 'The new passwords do not match.',
      changed: 'Password changed',
      current: 'Current password',
      new: 'New password',
      confirm: 'Confirm new password',
      revokeOthers: 'Sign out of other devices',
      revokeOthersCount_one: 'Sign out of other devices ({{count}})',
      revokeOthersCount_other: 'Sign out of other devices ({{count}})',
    },
    devices: {
      title: 'Signed-in devices',
      count_one: '{{count}} device',
      count_other: '{{count}} devices',
      signOutOthers: 'Sign out of all other devices',
      signedOutOthers: 'Signed out of all other devices',
      signOutOthersTitle: 'Sign out of all other devices?',
      signOutOthersDescription_one:
        'The {{count}} other device will need to sign in again. This device stays signed in.',
      signOutOthersDescription_other:
        'The {{count}} other devices will need to sign in again. This device stays signed in.',
      loadFailed: 'Could not load your devices.',
      commandLine: '{{client}} · command line',
      unknown: 'Unknown device',
      noAddress: 'Address unknown',
      current: 'This device',
      lastUsed: 'Last used {{date}}',
      signOut: 'Sign out',
      signedOut: 'Device signed out',
      note: 'Command-line tools approved through /device appear here too; signing one out revokes its sign-in. API keys are not listed here.',
    },
    linked: {
      title: 'Linked accounts',
      description: 'Single sign-on and social accounts you can sign in with',
      linkedAs: 'Linked · {{id}}',
      notLinked: 'Not linked',
      link: 'Link',
      unlink: 'Unlink',
      unlinked: 'Account unlinked',
      unlinkTitle: 'Unlink {{name}}?',
      unlinkDescription:
        'You can no longer sign in with {{name}} until you link it again.',
      loadFailed: 'Could not load your linked accounts.',
      lastMethod: 'You cannot unlink your only way to sign in.',
    },
  },
};

const enUS: { readonly errors: typeof errorMessages } & typeof messages &
  typeof auditLabels = {
  // The messages for the errors the authentication actions report live in `actions/error-messages.ts`.
  errors: errorMessages,
  ...messages,
  ...auditLabels,
};

export type AuthenticationResource = LocaleResource<typeof enUS>;

export default enUS;
