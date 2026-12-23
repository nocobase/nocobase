/**
 * What System settings › Notifications reads and writes to change channels and runtime settings in place. Everything is
 * built field by field from declarations and the configuration: a secret's value never reaches these views, only
 * whether it is set.
 */

export const SMTP_DESTINATION_FIELDS = ['host', 'port', 'secure'] as const;

/** The kinds of input a setting is edited with. */
export type NotificationSettingInput =
  /** One line of text. */
  | 'text'
  /** A credential: never shown, left empty to keep the saved one. */
  | 'secret'
  /** A whole number, shown divided by `scale` when there is one. */
  | 'number'
  | 'switch'
  /** One of `options`. */
  | 'select'
  /** How many requests one person may make in a window, saved as `{ max, windowMs }`. */
  | 'rateLimit'
  /** Shown as text and never changed here, such as the job queue the deployment chooses. */
  | 'readonly';

/** One setting as the page shows it, its texts in the request's language. */
export interface NotificationSettingFieldView {
  /** Relative to a channel's entry for a channel field, such as `auth.pass`; a full path for a runtime setting. */
  readonly key: string;
  readonly label: string;
  readonly input: NotificationSettingInput;
  readonly required?: boolean;
  readonly description?: string;
  readonly placeholder?: string;
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
  readonly advanced?: boolean;
  /** Shown only while another field of the same form has this value, such as an SMS service's own keys. */
  readonly when?: { readonly field: string; readonly equals: string };
  /** The smallest value, in the shown unit. */
  readonly min?: number;
  /** The largest value, in the shown unit. */
  readonly max?: number;
  /** How many configuration units one shown unit is: `1000` shows milliseconds as seconds. */
  readonly scale?: number;
  readonly unit?: string;
  /** A button fills the field with a new value: `p256PrivateKey` makes a VAPID private key. */
  readonly generate?: 'p256PrivateKey';
  /** A switch shown on the row of this other field, to the right of its input, such as TLS beside the port. */
  readonly beside?: string;
}

/** Where a setting's value comes from. */
export type NotificationSettingSource =
  'default' | 'config' | 'store' | 'environment' | 'code';

/** Whether channels and runtime settings can be changed here, and what saving goes over. */
export interface NotificationSettingsConfiguration {
  /** The configuration store's revision a save is made over; a save over another one is refused as a conflict. */
  readonly revision: string;
  /** Whether the application has a configuration store to save to. */
  readonly storeEnabled: boolean;
  /** Whether the viewer holds the `configure` action of the `notification` settings item. */
  readonly canConfigure: boolean;
  /** Whether channels can be added: the deployment may lock `notification.channels`. */
  readonly channelsWritable: boolean;
}

/** How a configured channel can be changed here, and what it is set to. Absent when the application cannot tell. */
export interface NotificationChannelConfigView {
  /** The values of the type's fields that are not secrets, including the ones a restart has yet to apply. */
  readonly values: Readonly<Record<string, string | number | boolean>>;
  /** Whether each of the type's secret fields is set. */
  readonly secrets: Readonly<Record<string, boolean>>;
  readonly editable: boolean;
  /** Only a channel added here can be deleted; one from config.yml or the code would come back. */
  readonly deletable: boolean;
  /** Fields that keep their value whatever is saved, such as one an environment variable sets. */
  readonly readonlyFields: readonly string[];
  /** The environment variable behind each field it sets. */
  readonly environment: Readonly<Record<string, string>>;
  /** Why nothing can be changed here, when that is so. */
  readonly readonlyReason?: 'storeDisabled' | 'locked' | 'notWritable';
  /**
   * Where it is defined: config.yml (`config`), an environment variable (`environment`), here (`store`) or the
   * application's code (`code`). For a channel whose settings live in another entry, such as an email channel's mailer,
   * where that entry is defined.
   */
  readonly source: 'config' | 'environment' | 'store' | 'code';
  /** Saved changes the application uses only after it restarts. */
  readonly pendingRestart: boolean;
  /** Deleted here; it goes away when the application restarts. */
  readonly pendingRemoval: boolean;
  /** The entry its settings live in, such as the mailer an email channel sends through. */
  readonly entry?: string;
  /** Whether that entry is its section's default, such as the default mailer. */
  readonly isDefault?: boolean;
  /** What else uses that entry, such as password reset or another channel; deleting the channel waits for none. */
  readonly usedBy?: readonly string[];
  /** Only the entry exists, such as a mailer from config.yml that no channel uses; saving it here adds its channel. */
  readonly entryOnly?: boolean;
  /** Values saved here override config.yml; restoring removes them. */
  readonly overridden?: boolean;
}

/** One runtime setting with its value. A secret's value is only whether it is set. */
export interface NotificationRuntimeSettingView extends NotificationSettingFieldView {
  readonly value:
    | string
    | number
    | boolean
    | { readonly max: number; readonly windowMs: number }
    | null;
  readonly source: NotificationSettingSource;
  /** The environment variable that sets it, when one does. */
  readonly variable?: string;
  readonly editable: boolean;
}

export interface NotificationRuntimeSettingsGroupView {
  readonly key: string;
  readonly title: string;
  readonly description?: string;
  readonly settings: readonly NotificationRuntimeSettingView[];
}

export interface NotificationRuntimeSettingsView {
  readonly configuration?: NotificationSettingsConfiguration;
  readonly groups: readonly NotificationRuntimeSettingsGroupView[];
}

/** What a save did, as the configuration service answers it. */
export interface NotificationSettingsChange {
  /** `now`, after a restart (`restart`, `restartAll`), or not while a higher layer still sets it (`shadowed`). */
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
  readonly hint?: string;
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
}

/** A value a channel field or a runtime setting is saved as; `null` removes the saved one. */
export type NotificationSettingValue =
  | string
  | number
  | boolean
  | { readonly max: number; readonly windowMs: number }
  | null;

/** The body of `POST /notifications/channels`. */
export interface NotificationCreateChannelInput {
  readonly name: string;
  readonly type: string;
  readonly enabled?: boolean;
  readonly values: Readonly<Record<string, string | number | boolean>>;
}

/** The body of `PATCH /notifications/channels/:name`: only what changed. A secret left out is kept. */
export interface NotificationUpdateChannelInput {
  readonly revision: string;
  readonly enabled?: boolean;
  readonly values?: Readonly<Record<string, string | number | boolean | null>>;
  /** Remove what was saved here over config.yml, so the channel uses config.yml's values again; nothing else changes. */
  readonly restore?: boolean;
}

/** The body of `PATCH /notifications/runtimeSettings`: only what changed, by the setting's key. */
export interface NotificationUpdateRuntimeSettingsInput {
  readonly revision: string;
  readonly values: Readonly<Record<string, NotificationSettingValue>>;
}

/** The pattern a channel's name follows, as `notification.channels` declares it. */
export const NOTIFICATION_CHANNEL_NAME_PATTERN: RegExp =
  /^[A-Za-z][A-Za-z0-9_-]*$/u;
