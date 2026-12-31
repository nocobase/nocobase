import auditLabels from '../../locales/en-US.js';
import type { LocaleResource } from '@nocobase/i18n';
import errorMessages from '../actions/error-messages.js';

const messages = {
  accountMail: {
    category: 'Accounts',
    reset: 'Password reset',
    verify: 'Email verification',
    request: 'A user requests a password reset.',
    signup: 'A user signs up or requests a verification link.',
    recipient: 'Account email address',
    rule: 'Sent directly when the built-in sender is enabled.',
    language: 'Request language, with English as the fallback.',
    app: 'Application name',
    url: 'One-time link',
  },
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
    status: {
      enabled: 'On',
      incomplete: 'Incomplete',
      disabled: 'Off',
      error: 'Not in use',
      notConfigured: 'Not configured',
    },
    methods: {
      missingSettings: '{{provider}} is missing {{settings}}',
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
      minLength: 'Minimum length',
      maxLength: 'Maximum length',
      characters: 'characters',
    },
    reset: {
      enabled: 'Recover by email',
      senderMailer: 'Uses the mailer {{name}}',
      senderInline: 'Uses auth.email ({{provider}})',
      sender_legacyChannel: 'Uses a legacy notification channel',
      sender_custom: 'The application’s own callback',
      sender_none: 'No mail sender is configured',
      publicOrigin: 'Public address of the application',
      publicOriginMissing: 'Not set, so reset links cannot be built',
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
        partial: 'Only some of the changes were saved.',
      },
    },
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
      verificationLink:
        'This verification link is invalid or has expired. Sign in with your password to get a new one.',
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
    identityChange: {
      title: 'Change how accounts are recognized?',
      description:
        'Accounts linked to {{name}}: {{total}}. After this change the provider may identify these people differently, and they may no longer be able to sign in.',
      usedBySync:
        'This authenticator is used by "{{names}}". After this change, sync sources that have written data can no longer sync until you restore the value or add a source with a new authenticator.',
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
        'Command-line tools call the API with this token after signing in.',
    },
    apiKeys: {
      description:
        'Keys are created and revoked on the API keys page. While this is off, existing keys are kept but not accepted.',
      manage: 'Manage API keys',
    },
    twoFactor: {
      description:
        'Asks for a one-time code after the password. Nobody has to use it: people set it up for themselves in {{link}}.',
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
  placeholders: {
    passkey: {
      title: 'Passkey',
      prompt:
        'Run pnpm nocobase plugin register auth-passkey to enable the passkey plugin.',
    },
  },
  twoFactorSignIn: {
    title: 'Two-factor authentication',
    description: 'Enter the six-digit code from your authenticator app.',
    code: 'Verification code',
    backupDescription:
      'Enter one of the backup codes you saved. Each works once.',
    backupCode: 'Backup code',
    trust: 'Trust this device for {{duration}}',
    submit: 'Verify',
    useBackup: 'Use a backup code',
    useApp: 'Use the authenticator app',
    back: 'Back to sign-in',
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
    twoFactor: {
      title: 'Two-factor authentication',
      descriptionOn:
        'After your password, signing in asks for a code from your authenticator app.',
      descriptionOff:
        'Asks for a code from an authenticator app after your password, so nobody can sign in with your password alone.',
      noPassword:
        'Your account has no password, so there is nothing to protect with a second step.',
      setUp: 'Set up',
      newCodes: 'New backup codes',
      turnOff: 'Turn off',
      setUpTitle: 'Set up two-factor authentication',
      setUpDescription:
        'You need an authenticator app on your phone, such as Google Authenticator, Microsoft Authenticator or 1Password. Enter your password to start.',
      continue: 'Continue',
      scan: 'Scan the QR code with your authenticator app, then enter the code it shows.',
      qrCode: 'QR code for your authenticator app',
      keyHint: 'Can’t scan it? Enter this key in the app instead:',
      key: 'Setup key',
      code: 'Six-digit code',
      verify: 'Verify and turn on',
      codesTitle: 'Save your backup codes',
      codesDescription:
        'Without your phone, each code signs you in once. They are shown only now, so keep them somewhere safe.',
      copyCodes: 'Copy codes',
      done: 'I have saved them',
      newCodesTitle: 'Create new backup codes?',
      newCodesDescription:
        'Your current backup codes stop working. Enter your password to continue.',
      createCodes: 'Create new codes',
      turnOffTitle: 'Turn off two-factor authentication?',
      turnOffDescription:
        'Signing in will ask for your password alone, and your backup codes stop working. Enter your password to continue.',
      turnedOn: 'Two-factor authentication is on',
      turnedOff: 'Two-factor authentication is off',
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
