import type {
  AuthenticationSettings,
  AuthenticationSettingsUpdate,
  SettingValue,
} from '../settings/data.js';

/** The units a duration is entered in, by their size in seconds. */
export const DURATION_UNITS = {
  seconds: 1,
  minutes: 60,
  hours: 3_600,
  days: 86_400,
} as const;
export type DurationUnit = keyof typeof DURATION_UNITS;

export interface Duration {
  readonly amount: string;
  readonly unit: DurationUnit;
}

/** The limits the server holds each number to (`AUTH_NUMBER_LIMITS`), in seconds for durations. */
export const LIMITS = {
  passwordLength: { min: 1, max: 256 },
  sessionExpiresIn: { min: 300, max: 31_536_000 },
  sessionUpdateAge: { min: 0, max: 31_536_000 },
  rateLimitWindow: { min: 1, max: 86_400 },
  rateLimitMax: { min: 1, max: 100_000 },
} as const;

/** Every setting the page edits, as its inputs hold it. */
export interface SettingsValues {
  readonly selfSignUp: boolean;
  readonly autoSignIn: boolean;
  readonly requireEmailVerification: boolean;
  readonly minPasswordLength: string;
  readonly maxPasswordLength: string;
  readonly passwordResetEnabled: boolean;
  /** A mailer's name, or empty for the one the deployment or the defaults select. */
  readonly passwordResetMailer: string;
  /** The same for invitation emails (`users.invitations.mailer`). */
  readonly invitationMailer: string;
  readonly sessionExpiresIn: Duration;
  readonly sessionUpdateAge: Duration;
  readonly storeSessionInDatabase: boolean;
  readonly cookieCache: boolean;
  readonly rateLimitEnabled: boolean;
  readonly rateLimitWindow: string;
  readonly rateLimitMax: string;
}
export type SettingKey = keyof SettingsValues;

/** What somebody changed and has not saved; every other setting shows what the server has. */
export type SettingsDraft = Partial<SettingsValues>;

/** The parts of the password settings, each shown on a tab of its own; they are changed and saved together. */
export const PASSWORD_SECTIONS = ['rules', 'registration', 'recovery'] as const;
export type PasswordSection = (typeof PASSWORD_SECTIONS)[number];
const PASSWORD_SETTINGS: Readonly<
  Record<PasswordSection, readonly SettingKey[]>
> = {
  rules: ['minPasswordLength', 'maxPasswordLength'],
  registration: [
    'selfSignUp',
    'autoSignIn',
    'requireEmailVerification',
    'invitationMailer',
  ],
  recovery: ['passwordResetEnabled', 'passwordResetMailer'],
};

/** Where a password setting is shown. */
export function sectionOf(key: SettingKey): PasswordSection | undefined {
  return PASSWORD_SECTIONS.find((section) =>
    PASSWORD_SETTINGS[section].includes(key),
  );
}

/** The settings each form edits, in the order it shows them, which is also the order errors are visited in. */
export type EditableTab = 'password' | 'session';
export const TAB_SETTINGS: Readonly<
  Record<EditableTab, readonly SettingKey[]>
> = {
  password: PASSWORD_SECTIONS.flatMap((section) => PASSWORD_SETTINGS[section]),
  session: [
    'sessionExpiresIn',
    'sessionUpdateAge',
    'storeSessionInDatabase',
    'cookieCache',
    'rateLimitEnabled',
    'rateLimitWindow',
    'rateLimitMax',
  ],
};

/** Why an input is not accepted, as a key under `settings.form.errors`. */
export type SettingError =
  | 'invalid'
  | 'range'
  | 'minAboveMax'
  | 'updateAgeAboveExpiry'
  | 'noVerificationSender'
  | 'noResetSender';

/**
 * Whether the application has nothing at all to send its emails through: no mailer, and no other sender, such as
 * `auth.email` or a legacy channel, that the configuration would use instead.
 */
export function hasNoMailSender(settings: AuthenticationSettings): boolean {
  return (
    settings.passwordReset.mailers.length === 0 &&
    settings.passwordReset.fallback.kind === 'none'
  );
}

/** The setting behind each input, to tell where its value comes from and whether a saved one would apply. */
export function settingOf(
  settings: AuthenticationSettings,
  key: SettingKey,
): SettingValue<unknown> {
  const { registration, password, passwordReset, session, security } = settings;
  switch (key) {
    case 'selfSignUp':
      return registration.selfSignUp;
    case 'autoSignIn':
      return registration.autoSignIn;
    case 'requireEmailVerification':
      return registration.requireEmailVerification;
    case 'minPasswordLength':
      return password.minLength;
    case 'maxPasswordLength':
      return password.maxLength;
    case 'passwordResetEnabled':
      return passwordReset.enabled;
    case 'passwordResetMailer':
      return passwordReset.mailer;
    case 'invitationMailer':
      // Without invitations there is nothing to choose; the row is not shown.
      return (
        registration.invitations?.mailer ?? {
          value: null,
          origin: { path: 'users.invitations.mailer', source: 'default' },
        }
      );
    case 'sessionExpiresIn':
      return session.expiresIn;
    case 'sessionUpdateAge':
      return session.updateAge;
    case 'storeSessionInDatabase':
      return session.storage;
    case 'cookieCache':
      return session.cookieCache;
    case 'rateLimitEnabled':
      return security.rateLimit.enabled;
    case 'rateLimitWindow':
      return security.rateLimit.window;
    case 'rateLimitMax':
      return security.rateLimit.max;
  }
}

/** Whether the reader may change settings here at all. */
export function canEditSettings(settings: AuthenticationSettings): boolean {
  const configuration = settings.configuration;
  return Boolean(configuration?.canConfigure && configuration.storeEnabled);
}

/** Seconds in the largest unit that holds them whole. */
export function toDuration(seconds: number): Duration {
  for (const unit of ['days', 'hours', 'minutes'] as const)
    if (seconds >= DURATION_UNITS[unit] && seconds % DURATION_UNITS[unit] === 0)
      return { amount: String(seconds / DURATION_UNITS[unit]), unit };
  return { amount: String(seconds), unit: 'seconds' };
}

/** A whole number typed into an input, or `undefined` when it is not one. */
export function wholeNumber(value: string): number | undefined {
  const text = value.trim();
  return /^\d+$/u.test(text) ? Number(text) : undefined;
}

/** The seconds a duration input holds, or `undefined` when its amount is not a whole number. */
export function durationSeconds(duration: Duration): number | undefined {
  const amount = wholeNumber(duration.amount);
  return amount === undefined
    ? undefined
    : amount * DURATION_UNITS[duration.unit];
}

/** The settings as the inputs show them before anybody changes one. */
export function savedValues(settings: AuthenticationSettings): SettingsValues {
  const { registration, password, passwordReset, session, security } = settings;
  return {
    selfSignUp: registration.selfSignUp.value,
    autoSignIn: registration.autoSignIn.value,
    requireEmailVerification: registration.requireEmailVerification.value,
    minPasswordLength: String(password.minLength.value),
    maxPasswordLength: String(password.maxLength.value),
    passwordResetEnabled: passwordReset.enabled.value === true,
    passwordResetMailer: passwordReset.mailer.value ?? '',
    invitationMailer: registration.invitations?.mailer.value ?? '',
    sessionExpiresIn: toDuration(session.expiresIn.value),
    sessionUpdateAge: toDuration(session.updateAge.value),
    storeSessionInDatabase: session.storage.value === 'database',
    cookieCache: session.cookieCache.value,
    rateLimitEnabled: security.rateLimit.enabled.value,
    rateLimitWindow: String(security.rateLimit.window.value),
    rateLimitMax: String(security.rateLimit.max.value),
  };
}

/** Whether two values of a setting are the same: a duration by its seconds, whichever unit it is typed in. */
export function sameValue(
  left: SettingsValues[SettingKey],
  right: SettingsValues[SettingKey],
): boolean {
  if (typeof left === 'object' && typeof right === 'object') {
    const seconds = durationSeconds(left);
    return seconds !== undefined
      ? seconds === durationSeconds(right)
      : left.amount === right.amount && left.unit === right.unit;
  }
  return left === right;
}

/** What a tab shows for the draft over the saved settings, and what saving it sends. */
export interface SettingsForm {
  readonly values: SettingsValues;
  readonly dirty: boolean;
  /** Each input that is not accepted, and why. */
  readonly errors: ReadonlyMap<SettingKey, SettingError>;
  /** Only what changed. */
  readonly changes: Omit<AuthenticationSettingsUpdate, 'revision'>;
}

export function settingsForm(
  settings: AuthenticationSettings,
  draft: SettingsDraft,
  keys: readonly SettingKey[],
): SettingsForm {
  const saved = savedValues(settings);
  const values: SettingsValues = { ...saved, ...draft };
  const changed = (key: SettingKey) =>
    keys.includes(key) && !sameValue(values[key], saved[key]);
  const errors = new Map<SettingKey, SettingError>();
  const changes: {
    -readonly [K in keyof SettingsForm['changes']]: SettingsForm['changes'][K];
  } = {};

  for (const key of ['selfSignUp', 'autoSignIn'] as const)
    if (changed(key)) changes[key] = values[key];
  if (changed('passwordResetEnabled')) {
    // Recovery turned on with nothing to send its email is refused, as email verification is.
    if (
      values.passwordResetEnabled &&
      !settings.passwordReset.customSender &&
      hasNoMailSender(settings)
    )
      errors.set('passwordResetEnabled', 'noResetSender');
    else changes.passwordResetEnabled = values.passwordResetEnabled;
  }
  for (const key of [
    'storeSessionInDatabase',
    'cookieCache',
    'rateLimitEnabled',
  ] as const)
    if (changed(key)) changes[key] = values[key];

  if (changed('requireEmailVerification')) {
    if (
      values.requireEmailVerification &&
      !settings.registration.verificationSender
    )
      errors.set('requireEmailVerification', 'noVerificationSender');
    else changes.requireEmailVerification = values.requireEmailVerification;
  }

  const number = (
    key:
      | 'minPasswordLength'
      | 'maxPasswordLength'
      | 'rateLimitWindow'
      | 'rateLimitMax',
    { min, max }: { readonly min: number; readonly max: number },
  ): number | undefined => {
    const value = wholeNumber(values[key]);
    if (value === undefined || value < min || value > max) {
      errors.set(key, 'range');
      return undefined;
    }
    return value;
  };
  if (changed('minPasswordLength') || changed('maxPasswordLength')) {
    const min = number('minPasswordLength', LIMITS.passwordLength);
    const max = number('maxPasswordLength', LIMITS.passwordLength);
    if (min !== undefined && max !== undefined) {
      if (min > max) errors.set('minPasswordLength', 'minAboveMax');
      else {
        if (changed('minPasswordLength')) changes.minPasswordLength = min;
        if (changed('maxPasswordLength')) changes.maxPasswordLength = max;
      }
    }
  }
  if (changed('rateLimitWindow')) {
    const value = number('rateLimitWindow', LIMITS.rateLimitWindow);
    if (value !== undefined) changes.rateLimitWindow = value;
  }
  if (changed('rateLimitMax')) {
    const value = number('rateLimitMax', LIMITS.rateLimitMax);
    if (value !== undefined) changes.rateLimitMax = value;
  }

  if (changed('sessionExpiresIn') || changed('sessionUpdateAge')) {
    const inRange = (
      key: 'sessionExpiresIn' | 'sessionUpdateAge',
      { min, max }: { readonly min: number; readonly max: number },
    ): number | undefined => {
      const seconds = durationSeconds(values[key]);
      if (seconds === undefined || seconds < min || seconds > max) {
        errors.set(key, 'range');
        return undefined;
      }
      return seconds;
    };
    const expiresIn = inRange('sessionExpiresIn', LIMITS.sessionExpiresIn);
    const updateAge = inRange('sessionUpdateAge', LIMITS.sessionUpdateAge);
    if (expiresIn !== undefined && updateAge !== undefined) {
      if (updateAge > expiresIn)
        errors.set('sessionUpdateAge', 'updateAgeAboveExpiry');
      else {
        if (changed('sessionExpiresIn')) changes.sessionExpiresIn = expiresIn;
        if (changed('sessionUpdateAge')) changes.sessionUpdateAge = updateAge;
      }
    }
  }

  if (changed('passwordResetMailer'))
    changes.passwordResetMailer = values.passwordResetMailer || null;
  if (changed('invitationMailer'))
    changes.invitationMailer = values.invitationMailer || null;

  return {
    values,
    dirty: errors.size > 0 || Object.keys(changes).length > 0,
    errors,
    changes,
  };
}

/** The draft without what it holds just as `values` does. */
export function withoutSaved(
  draft: SettingsDraft,
  values: SettingsValues,
): SettingsDraft {
  return Object.fromEntries(
    Object.entries(draft).filter(
      ([key, value]) => !sameValue(value, values[key as SettingKey]),
    ),
  );
}
