/**
 * Where an effective setting comes from. `store` is a value saved from the settings page; `default` is Better Auth's or
 * the plugin's own default.
 */
export type ConfigSource = 'env' | 'store' | 'file' | 'code' | 'default';

/** The origin of one setting: its configuration path, where its value comes from and, for `env`, the variable. */
export interface ConfigOrigin {
  readonly path: string;
  readonly source: ConfigSource;
  readonly env?: string;
}

/** A translatable text: a key in a client namespace, with the English text to show when no translation is loaded. */
export interface SignInMethodText {
  readonly key: string;
  readonly ns: string;
  readonly defaultValue: string;
}

/**
 * The name the application configured for a method's entry on the sign-in page, such as LDAP's `ldap.label` and
 * `ldap.labels`: one name for everybody, names by locale, or both. The settings page shows the name for the reader's
 * locale, else one for the same language in another region (not between Simplified and Traditional Chinese), else
 * `label`, else the `en-US` name, else the method's title.
 */
export interface SignInEntryLabel {
  readonly label?: string;
  readonly labels?: Readonly<Record<string, string>>;
}

/** An effective value and where it comes from. */
export interface SettingValue<TValue> {
  readonly value: TValue;
  readonly origin: ConfigOrigin;
  /**
   * For a setting the settings page edits: whether a value saved there is the one in use. `false` while an environment
   * variable or code fixes it, or the application cannot save settings at runtime.
   */
  readonly editable?: boolean;
}

/** How the settings can be changed from the settings page; absent when the application cannot save them at runtime. */
export interface AuthenticationSettingsConfiguration {
  /** The revision a change is saved over; a change saved over an older one is refused. */
  readonly revision: string;
  /** Whether the application keeps a configuration store to save settings in. */
  readonly storeEnabled: boolean;
  /** Whether the reader may change the settings (the `configure` action of `authentication.settings`). */
  readonly canConfigure: boolean;
}

/** An application mailer password reset can send through, by name only. */
export interface AuthenticationMailerOption {
  readonly name: string;
  /** `smtp` or `resend`. */
  readonly provider: string;
  /** Whether it is `mailers.default`. */
  readonly isDefault: boolean;
}

/** Something an administrator should fix, named by a stable code the page translates. */
export interface AuthenticationSettingsIssue {
  readonly code:
    'passwordResetUnavailable' | 'publicOriginMissing' | 'registrationFeedback';
  /** The configuration path to change. */
  readonly path: string;
}

export interface AuthenticationSignInMethod {
  readonly id: string;
  readonly title: SignInMethodText;
  readonly description?: SignInMethodText;
  readonly config?: string;
  /** A step the method needs besides `config`, such as a database migration, in the reader's language. */
  readonly configNote?: SignInMethodText;
  /**
   * `incomplete`: single sign-on or social providers are configured, but each lacks a required setting, such as its
   * client secret, so none can sign anybody in. `disabled`: turned off in the configuration. `error`: an authenticator
   * is configured for it, but the application had to leave it out (`failedAuthenticators`).
   */
  readonly status:
    'enabled' | 'incomplete' | 'disabled' | 'error' | 'notConfigured';
  readonly origin?: ConfigOrigin;
  readonly signInEntry: boolean;
  /** For a method with a sign-in entry: the name the application configured for that entry. */
  readonly entryLabel?: SignInEntryLabel;
  /** For a method with a sign-in entry: the entry's name while the application configures none. */
  readonly entryTitle?: SignInMethodText;
  readonly detailsPath?: string;
  /** For single sign-on and social sign-in: the configured provider ids. */
  readonly providers: readonly string[];
  /** For single sign-on and social sign-in: the configured providers that lack required settings, by setting name. */
  readonly incompleteProviders?: readonly {
    readonly id: string;
    readonly missing: readonly string[];
  }[];
  /** For single sign-on and social sign-in: the providers the application's code configures, not an authenticator. */
  readonly codeProviders?: readonly {
    readonly id: string;
    readonly name: string;
  }[];
  /** The entry of `auth.authenticators` edited from the method's row, by name. */
  readonly authenticator?: string;
  /** The method's authenticators the application leaves out, each with the reason, without any secret. */
  readonly failedAuthenticators?: readonly {
    readonly name: string;
    readonly message: string;
  }[];
  /** For a built-in method that is not configured: the guide that explains how to turn it on. */
  readonly guide?: 'sso' | 'social' | 'twoFactor' | 'passkey';
}

/** Which mail sender password reset uses, by name only. */
export interface PasswordResetSenderDescription {
  readonly kind: 'mailer' | 'inline' | 'legacyChannel' | 'custom' | 'none';
  /** The named application mailer, for `mailer`. */
  readonly mailer?: string;
  /** `smtp` or `resend`, for `inline`. */
  readonly provider?: string;
}

/** What sends invitation emails: a mailer (named, or the default it follows), a legacy channel, or nothing. */
export type InvitationSenderDescription =
  | {
      readonly kind: 'mailer';
      readonly mailer: string;
      /** It is the default mailer, which invitations follow because they name none. */
      readonly followsDefault: boolean;
    }
  | { readonly kind: 'legacyChannel' | 'none' };

export interface AuthenticationSettings {
  readonly configuration?: AuthenticationSettingsConfiguration;
  readonly issues: readonly AuthenticationSettingsIssue[];
  readonly app: {
    readonly publicOrigin: SettingValue<string | null>;
    /** Better Auth's public path, such as `/api/auth` or `/main/api/auth`. */
    readonly authBasePath: string;
    /** `publicOrigin` + `authBasePath`, or `null` without a public origin. */
    readonly authBaseUrl: string | null;
  };
  readonly methods: readonly AuthenticationSignInMethod[];
  readonly signInPage: {
    readonly password: boolean;
    readonly signUp: boolean;
    readonly forgotPassword: boolean;
  };
  readonly registration: {
    readonly selfSignUp: SettingValue<boolean>;
    readonly autoSignIn: SettingValue<boolean>;
    readonly requireEmailVerification: SettingValue<boolean>;
    /** Whether the application can send verification emails, which email verification needs. */
    readonly verificationSender: boolean;
    /** Invitation emails; `null` when the application has no user invitations. */
    readonly invitations: {
      /** `users.invitations.mailer`: the mailer chosen for invitation emails, or `null` for the selection below it. */
      readonly mailer: SettingValue<string | null>;
      /** What sends them now. */
      readonly sender: InvitationSenderDescription;
      /** What sends them while `mailer` is not set, such as the default mailer. */
      readonly fallback: InvitationSenderDescription;
    } | null;
  };
  readonly password: {
    /** Whether people sign in with a password, by email address or username. */
    readonly enabled: SettingValue<boolean>;
    readonly minLength: SettingValue<number>;
    readonly maxLength: SettingValue<number>;
    readonly username: {
      readonly minLength: number;
      readonly maxLength: number;
      readonly origin: ConfigOrigin;
    } | null;
  };
  readonly passwordReset: {
    readonly available: boolean;
    readonly passwordSignIn: boolean;
    readonly enabled: SettingValue<boolean | null>;
    /** `auth.passwordReset.mailer`: the mailer chosen for reset emails, or `null` for the selection below it. */
    readonly mailer: SettingValue<string | null>;
    /** The application's mailers `mailer` may name. */
    readonly mailers: readonly AuthenticationMailerOption[];
    /** What sends reset and verification emails while `mailer` is not set, such as the default mailer. */
    readonly fallback: PasswordResetSenderDescription;
    readonly customSender: boolean;
    readonly sender: {
      readonly configured: boolean;
      readonly origin: ConfigOrigin;
    } & PasswordResetSenderDescription;
    readonly publicOrigin: boolean;
  };
  readonly session: {
    readonly expiresIn: SettingValue<number>;
    readonly updateAge: SettingValue<number>;
    readonly storage: SettingValue<'database' | 'cache'>;
    readonly cookieCache: SettingValue<boolean>;
    readonly cookie: {
      readonly secure: boolean;
      readonly sameSite: string;
      readonly httpOnly: boolean;
      readonly origin: ConfigOrigin;
    };
  };
  readonly security: {
    readonly signingKeys: {
      readonly kind: 'authSecrets' | 'secretsKeys' | 'authSecret';
      readonly origin: ConfigOrigin;
      readonly versions: readonly number[];
      readonly currentVersion: number | null;
      readonly legacySecret: boolean;
    };
    readonly encryptOAuthTokens: SettingValue<boolean>;
    readonly rateLimit: {
      readonly enabled: SettingValue<boolean>;
      /** Seconds over which requests are counted. */
      readonly window: SettingValue<number>;
      /** Requests allowed within `window`. */
      readonly max: SettingValue<number>;
    };
    /**
     * Accounts that cannot sign in, counted: people whose account is disabled, and service accounts, which only act
     * through API keys. Deleted accounts are not counted. `null` when the application could not count them.
     */
    readonly blockedAccounts: {
      readonly disabledUsers: number;
      readonly serviceAccounts: number;
    } | null;
  };
}

/** A single sign-on or social provider a person can link to their account. */
export interface AuthenticationProviderSummary {
  readonly type: 'oidc' | 'social';
  readonly id: string;
  /** The name the provider is configured with, the same in every language. */
  readonly name: string;
  /**
   * The name the sign-in page shows, in the request's language. Only for a provider an authenticator with an entry on
   * the sign-in page configures; `name` applies otherwise.
   */
  readonly label?: string;
  /** The type of the authenticator that configures the provider; absent for one the application's code configures. */
  readonly authenticatorType?: string;
}

/** What `PATCH /api/authentication/settings` changes; a field left out stays as it is. */
export interface AuthenticationSettingsUpdate {
  /** `configuration.revision` as it was read. */
  readonly revision: string;
  /** `false` closes password sign-in, by email address and by username; refused while it is the last way to sign in. */
  readonly passwordSignIn?: boolean;
  readonly selfSignUp?: boolean;
  readonly autoSignIn?: boolean;
  readonly requireEmailVerification?: boolean;
  readonly minPasswordLength?: number;
  readonly maxPasswordLength?: number;
  readonly passwordResetEnabled?: boolean;
  /** `null` returns to the mailer the deployment or the defaults select. */
  readonly passwordResetMailer?: string | null;
  /** `users.invitations.mailer`; `null` returns to the one the deployment or the defaults select. */
  readonly invitationMailer?: string | null;
  /** Seconds. */
  readonly sessionExpiresIn?: number;
  /** Seconds. */
  readonly sessionUpdateAge?: number;
  readonly storeSessionInDatabase?: boolean;
  readonly cookieCache?: boolean;
  readonly rateLimitEnabled?: boolean;
  /** Seconds. */
  readonly rateLimitWindow?: number;
  readonly rateLimitMax?: number;
}

/** What saving changed. */
export interface AuthenticationSettingsChange {
  /** `now`, or `shadowed` while an environment variable keeps the value in use. */
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
  readonly hint: string;
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
}

/** The settings after a save, and what the save changed. */
export interface AuthenticationSettingsSaved {
  readonly settings: AuthenticationSettings;
  readonly change: AuthenticationSettingsChange;
}
