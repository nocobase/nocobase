/** Safe public views: never include recipients, credentials, or raw transport configuration. */
export interface NotificationTemplateContent {
  readonly title: string;
  readonly body: string;
  readonly html?: string;
}

/**
 * Administrator-facing text. A plain string is shown as authored in every interface language. A translation key is
 * resolved by the browser in the interface language, from the client locale resources of `ns`, falling back to
 * `defaultValue` when that namespace is not loaded or lacks the key. Same shape as `NotificationI18nText`.
 */
export type NotificationTemplateText =
  | string
  | {
      readonly ns: string;
      readonly key: string;
      readonly defaultValue: string;
    };

/**
 * How the message handles languages. `separate`: one message per language, chosen per send. `combined`: a single
 * message containing every declared language, so every recipient receives the same content.
 */
export type NotificationTemplateLocaleMode = 'separate' | 'combined';

export interface NotificationTemplateChannel {
  /** Configured channel name; a technical identifier shown only as secondary information. */
  readonly name: string;
  readonly type: string;
  /** Display name of this channel, for example "Inbox". */
  readonly label?: NotificationTemplateText;
  /** Display name of the channel type, for example "In-app message" or "Email". */
  readonly typeLabel?: NotificationTemplateText;
  /** Configuration exists; this does not assert remote connectivity. */
  readonly configured: boolean;
  readonly enabled: boolean | null;
}

/**
 * How a notification kind uses a channel type: `required` always sends and a person cannot turn it off, `on` sends
 * unless the person turned it off, `off` sends only when the person turned it on.
 */
export type NotificationChannelPolicy = 'required' | 'on' | 'off';

/** A kind's policy for one channel type, such as `email`. */
export interface NotificationKindChannelPolicy {
  /** The channel type (message family): `in-app`, `email`, `web-push`. */
  readonly type: string;
  /** `sender` means the caller selects this type per event. */
  readonly policy: NotificationChannelPolicy | 'sender';
  /** Whether a person may change it in their preferences. */
  readonly adjustable: boolean;
}

export interface NotificationTemplateSummary {
  readonly customized: boolean;
  readonly customizedLocales: readonly string[];
  readonly channels: readonly string[];
}

export interface NotificationTemplateView {
  readonly deliveryMode?: 'direct-only' | 'reliable';
  readonly id: string;
  /** Package that registered the template; a technical identifier. */
  readonly contributor: string;
  /** Display name of the registering module, for example "Users". */
  readonly contributorLabel?: NotificationTemplateText;
  readonly category: NotificationTemplateText;
  /** The category's stable key, which the inbox filters by, such as `approval`. */
  readonly categoryKey: string;
  readonly name: NotificationTemplateText;
  readonly trigger: NotificationTemplateText;
  readonly recipients: NotificationTemplateText;
  readonly businessRule: NotificationTemplateText;
  readonly locales: readonly string[];
  readonly localeMode: NotificationTemplateLocaleMode;
  readonly languagePolicy: NotificationTemplateText;
  readonly variables: readonly {
    readonly name: string;
    readonly description: NotificationTemplateText;
    /** Optional submenu title in the template editor. Ungrouped variables remain directly selectable. */
    readonly group?: NotificationTemplateText;
    /** Channel types whose message gets this variable added at the end when the shared body leaves it out. */
    readonly appendedTo?: readonly string[];
  }[];
  readonly channels: readonly NotificationTemplateChannel[];
  /** Each declared channel type has its own defaults and revisions. */
  readonly templateByChannel?: boolean;
  /**
   * One shared default edition per language with optional per-channel overrides. When `channelType` is omitted, the
   * shared default is read or saved; naming a declared channel type reads or saves that channel's override.
   */
  readonly channelOverrides?: boolean;
  /** Whether the kind has application overrides, and which channel types have channel-specific overrides. */
  readonly templateSummary?: NotificationTemplateSummary;
  /**
   * The kind's channel policies, when it is sent with `notify()`. Absent for a template its owner sends itself (an
   * invitation to an email address), which is listed for reference only and has no personal preference.
   */
  readonly policies?: readonly NotificationKindChannelPolicy[];
}

/** A notification kind is the template directory entry `notify()` sends; the two names describe one view. */
export type NotificationKindView = NotificationTemplateView;

/** Optional application overrides for one registered kind and language. Missing parts use the source defaults. */
export interface NotificationTemplateEdition {
  readonly revision: number;
  readonly defaults: Pick<NotificationTemplateContent, 'title' | 'body'>;
  readonly overrides: Partial<
    Pick<NotificationTemplateContent, 'title' | 'body'>
  >;
  readonly customizedLocales?: readonly string[];
  readonly updatedById?: string | null;
  /** The display name of `updatedById`, when the host can resolve it. */
  readonly updatedByName?: string;
  /** ISO time of the last change. */
  readonly updatedAt?: string;
  /** Channel types that currently have channel-specific overrides for this language. */
  readonly customizedChannels?: readonly string[];
}

export interface NotificationTemplatePreview {
  readonly channelType?: string;
  readonly edition?: NotificationTemplateEdition;
  readonly synthetic: true;
  readonly requestedLocale: string;
  readonly effectiveLocale: string;
  readonly content: NotificationTemplateContent;
  readonly definition: NotificationTemplateContent;
}

/** The text in the template's authored default language, for server-side search and logs. */
export function notificationTemplateDefaultText(
  text: NotificationTemplateText,
): string {
  return typeof text === 'string' ? text : text.defaultValue;
}
