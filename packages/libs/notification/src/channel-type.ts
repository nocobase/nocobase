import type { ServiceContainer } from '@nocobase/service-provider';
import type { NotificationSettingInput } from './settings.js';
import type { NotificationTemplateContent } from './shared-templates.js';
import type { NotificationTarget } from './shared-target.js';
import type {
  NotificationI18nText,
  NotificationProviderCapabilities,
  NotificationProviderErrorCategory,
  NotificationProviderSendInput,
  ProviderSendResult,
} from './types.js';
import type { NotificationSource } from './source.js';

export interface ChannelConfig {
  readonly type: string;
  readonly enabled?: boolean;
}

export interface ChannelContext {
  readonly channelName: string;
  /** Configured application address for channels that link to internal routes. */
  readonly publicOrigin?: string;
  readonly publicBasePath?: string;
  readonly container: ServiceContainer;
}

export interface ValidatedChannelMessage<
  TMessage = object,
  TRecipient = object,
> {
  readonly message: TMessage;
  readonly recipients: readonly TRecipient[];
}

export interface ChannelPreparationInput<
  TMessage = object,
  TRecipient = object,
> {
  readonly notificationId: string;
  readonly deliveryId: string;
  readonly message: TMessage;
  readonly recipient: TRecipient;
  readonly signal: AbortSignal;
}

export type ChannelSendInput<TPrepared = object> =
  NotificationProviderSendInput<TPrepared>;
export type ChannelSendResult = ProviderSendResult;
export type ChannelCapabilities = NotificationProviderCapabilities;

/**
 * What `notify()` asks a channel to deliver: one notification of a kind, already rendered, before the channel turns it
 * into its own message with `compose()`.
 */
export interface NotificationContent extends NotificationTemplateContent {
  /** The notification kind, such as `approval.requested`. */
  readonly kind: string;
  /** The kind's category key, such as `approval`; absent for a channel test send. */
  readonly category?: string;
  /** Where opening the notification leads. */
  readonly target?: NotificationTarget;
  /** The record the notification is about. */
  readonly source?: NotificationSource;
  /** The logical send's idempotency key, for a channel that deduplicates on its own (a push `dedupeKey`). */
  readonly key: string;
}

export interface ChannelInstance<
  TMessage = object,
  TRecipient = object,
  TPrepared = object,
> {
  readonly capabilities?: ChannelCapabilities;
  initialize?(): Promise<void>;
  /**
   * This channel's recipients for application users, for `notify()`: an in-app inbox is the user, email the account
   * address, push the user's enabled devices. One call for every user of a send; a user with no recipient (no address,
   * no device) is left out of the map or maps to an empty list, and is skipped on this channel. A channel without it,
   * such as a group webhook, takes no part in `notify()`. Define it and `compose()` as methods of the class, not as
   * instance properties: whether a type reaches users is read from the class before a channel starts.
   */
  resolveExternalRecipients?(
    addresses: readonly string[],
  ): readonly TRecipient[] | Promise<readonly TRecipient[]>;
  resolveUsers?(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, readonly TRecipient[]>>;
  /**
   * This channel's message carrying `content` to `recipients`, as `send()` takes it. `recipients` is empty for a test
   * send on a channel without `resolveUsers()`, which composes a message to its fixed audience (a group).
   */
  compose?(
    content: NotificationContent,
    recipients: readonly TRecipient[],
  ): TMessage;
  /**
   * The text the delivery log files `recipient` under, which administrators filter deliveries by: the address or id a
   * person would search for, such as a push device's id. Without it the log takes the recipient's `userId`, `address`,
   * `email` or `id`, in that order.
   */
  recipientKey?(recipient: TRecipient): string;
  /**
   * What an administrator should fix in this channel's configuration, shown on the settings page beside the channel,
   * such as a missing signing secret. A problem with `blocksTest` also turns the channel's test off, with the problem as
   * the reason. Cheap and side-effect free: called whenever the settings page lists channels, never to send.
   */
  diagnose?(): readonly ChannelIssue[];
  validateMessage(
    input: unknown,
  ): ValidatedChannelMessage<TMessage, TRecipient>;
  prepare(
    input: ChannelPreparationInput<TMessage, TRecipient>,
  ): Promise<TPrepared>;
  send(input: ChannelSendInput<TPrepared>): Promise<ChannelSendResult>;
  close?(): Promise<void>;
}

/** One line of a channel's configuration summary: a label and a value safe to show. */
export interface ChannelConfigSummaryItem {
  readonly label: string | NotificationI18nText;
  readonly value: string;
  /**
   * Whether the setting has a value, for a credential or an optional setting. When given, the settings page shows
   * "Set" or "Not set" instead of `value`, and a credential's `value` stays a mask.
   */
  readonly status?: 'set' | 'unset';
}

/** A problem in one channel's configuration, as `diagnose()` reports it. */
export interface ChannelIssue {
  /** What is wrong and how to fix it, in a sentence. `{{link}}` marks where `link` appears in it. */
  readonly message: string | NotificationI18nText;
  /** The channel cannot send a test until it is fixed. */
  readonly blocksTest?: boolean;
  /** The place that fixes it, linked in the message. */
  readonly link?: NotificationSettingsLink | NotificationAppLink;
}

/** A place on the notification settings page: a tab, and the setting to focus there. */
export interface NotificationSettingsLink {
  /** The link's text. */
  readonly text: string | NotificationI18nText;
  readonly tab: 'channels' | 'kinds' | 'deliveries' | 'runtime';
  /** The key of the setting to scroll to and focus, such as `push.contact`. */
  readonly field?: string;
}

/** Another page of the application. */
export interface NotificationAppLink {
  /** The link's text. */
  readonly text: string | NotificationI18nText;
  /** A path without the deployment prefix, such as `/settings/authentication`. Another site is not linked. */
  readonly path: string;
}

/**
 * One setting the settings page edits, as a channel type declares it. Its texts are plain strings or translation keys
 * of the declaring plugin's server locales, resolved in the request's language.
 */
export interface NotificationSettingField {
  /**
   * A channel field's path below the channel's entry in `notification.channels`, such as `auth.pass`; a runtime
   * setting's full configuration path, such as `push.contact`. The configuration must declare the path writable for
   * it to be changed, and treats it as a secret by its own rules whatever `input` says.
   */
  readonly key: string;
  readonly label: string | NotificationI18nText;
  readonly input: NotificationSettingInput;
  /** A channel cannot be added without it. A secret is only required when the channel is added. */
  readonly required?: boolean;
  readonly description?: string | NotificationI18nText;
  readonly placeholder?: string;
  readonly options?: readonly {
    readonly value: string;
    readonly label: string | NotificationI18nText;
  }[];
  /** The options are the entry names under this configuration path, such as `mailers` or `jobs.backends`. */
  readonly optionsFrom?: string;
  /**
   * Keeps only the entries of `optionsFrom` whose `field` is `equals`, such as the authenticators of one type:
   * `{ field: 'type', equals: 'feishu' }`.
   */
  readonly optionsWhere?: { readonly field: string; readonly equals: string };
  /** Shown under the form's Advanced section. */
  readonly advanced?: boolean;
  /** Shown only while the form's `field` has this value. */
  readonly when?: { readonly field: string; readonly equals: string };
  readonly min?: number;
  readonly max?: number;
  /** How many configuration units one shown unit is: `1000` shows milliseconds as seconds. */
  readonly scale?: number;
  readonly unit?: string | NotificationI18nText;
  /** A button fills the field with a new value: `p256PrivateKey` makes a VAPID private key. */
  readonly generate?: 'p256PrivateKey';
  /** A switch shown on the row of this other field, to the right of its input, such as TLS beside the port. */
  readonly beside?: string;
}

/** Application-wide settings a channel type uses, shown as one group under Runtime settings. */
export interface NotificationSettingsGroup {
  readonly key: string;
  readonly title: string | NotificationI18nText;
  readonly description?: string | NotificationI18nText;
  /** Each `key` is a full configuration path, such as `push.privateKey`. */
  readonly fields: readonly NotificationSettingField[];
}

/**
 * A channel type whose settings live in a named entry of another configuration section, such as `mailers.<name>`, which
 * other parts of the application may use too. The channel saves only its type and the entry's name under
 * `reference`. Adding one on the settings page creates the entry under the channel's name in the same save; changing
 * it changes the entry; deleting it removes the entry too, and is refused while anything else still uses the entry.
 */
export interface ChannelSettingsEntry {
  /** The section holding the entries, such as `mailers`. */
  readonly section: string;
  /** The channel field naming its entry, such as `mailer`. Unset, the channel uses the section's default entry. */
  readonly reference: string;
  /** The key in the section naming the default entry, such as `default`. The first entry added becomes the default. */
  readonly defaultKey?: string;
  /** The switch field of the form that makes the entry the default; it is saved as the section's default. */
  readonly defaultField?: string;
  /**
   * What else uses entry `name`, one name each, such as "Password reset"; channels are counted by the settings page
   * itself. `isDefault` tells whether the entry is the section's default.
   */
  usedBy?(
    config: { get<TValue = unknown>(path: string): TValue | undefined },
    name: string,
    isDefault: boolean,
  ): readonly (string | NotificationI18nText)[];
}

/** What the delivery log keeps of a failure, and all `describeError()` is given: never the provider's own text. */
export interface ChannelErrorInput {
  /** The stable code the channel's `send()` returned, such as `SMS_SIGNATURE_INVALID` or `19021`. */
  readonly code?: string;
  readonly category?: NotificationProviderErrorCategory;
}

/** Why a delivery failed and what an administrator does about it. */
export interface ChannelErrorGuidance {
  /** The precise cause, in one short sentence without a final period. */
  readonly summary: string | NotificationI18nText;
  /** The steps that fix it. */
  readonly action?: string | NotificationI18nText;
  /** The page of this application where it is fixed. */
  readonly link?: NotificationAppLink;
}

/** The constructor and static contract checked by registerChannelType(). */
export interface ChannelTypeClass<
  TConfig extends ChannelConfig = ChannelConfig,
  TMessage extends object = object,
  TRecipient extends object = object,
  TPrepared extends object = object,
> {
  readonly type: TConfig['type'];
  readonly messageType?: import('./contracts.js').NotificationChannelFamily;
  readonly label?: string | NotificationI18nText;
  /** The package that registers the type, shown beside each channel of it. */
  readonly contributor?: string;
  /**
   * A short, safe description of one channel's configuration for administrators, such as its mailer or webhook host.
   * Never return a credential, a token or a full webhook URL: the result is shown to everyone who may view the
   * notification settings. Without it the settings page shows only the type.
   */
  summarize?(config: TConfig): readonly ChannelConfigSummaryItem[];
  /**
   * What an administrator fills in to add or change a channel of this type on the settings page, besides its name and
   * whether it is enabled. Without it, channels of the type are shown but not added or changed there.
   */
  readonly fields?: readonly NotificationSettingField[];
  /**
   * Where `fields` are saved when they belong to an entry of another configuration section that the channel names,
   * such as an email channel's mailer under `mailers`.
   */
  readonly settingsEntry?: ChannelSettingsEntry;
  /** Shown and changed on the settings page, but no longer offered for a new channel. */
  readonly legacy?: boolean;
  /** Application-wide settings the type uses, changed under the settings page's Runtime settings. */
  readonly settings?: NotificationSettingsGroup;
  validateConfig?(config: TConfig): void;
  /**
   * The cause and the fix of a failed delivery of this type, by its stable code first and its category otherwise. Read
   * whenever a delivery is shown, in the reader's language, and never stored. `undefined` falls back to the general text
   * of the category. Codes the notification service sets itself, such as `PROVIDER_TIMEOUT`, are not passed.
   */
  describeError?(error: ChannelErrorInput): ChannelErrorGuidance | undefined;
  new (
    context: ChannelContext,
    config: TConfig,
  ): ChannelInstance<TMessage, TRecipient, TPrepared>;
}
