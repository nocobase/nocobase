import {
  defaultBody,
  hasDocumentLink,
  titlesV1,
  withDocumentLink,
} from './defaults-v1.js';

export const NOTIFICATIONS_FILE = 'notifications.json';
/** Reserved channel key for a shared template that all channels without an explicit override inherit. */
export const DEFAULT_TEMPLATE_CHANNEL = 'default';
export const noticeEvents = [
  'todo',
  'unassigned',
  'cc',
  'approved',
  'rejected',
  'returned',
  'terminated',
] as const;
export type NoticeEvent = (typeof noticeEvents)[number];
export interface ChannelOptions extends TemplateParts {
  enabled?: boolean;
  /** Runtime marker set when `body` was inherited from the shared `default` template slot. */
  sharedBody?: boolean;
}
export type ChannelRule = boolean | ChannelOptions;
/** Reserved key in an override. `false` stops the event on every channel, present and future, while keeping its copy. */
export const EVENT_ENABLED_KEY = 'enabled';
export type NoticeOverride = false | Record<string, ChannelRule>;
export interface NoticeRule {
  channels: string[];
  byChannel: Record<string, ChannelOptions>;
}

export function channelOptions(
  rule: NoticeOverride | undefined,
  type: string,
): ChannelOptions {
  if (rule === false) return { enabled: false };
  const value = rule && Object.hasOwn(rule, type) ? rule[type] : undefined;
  const options =
    typeof value === 'boolean' ? { enabled: value } : (value ?? {});
  return rule?.[EVENT_ENABLED_KEY] === false &&
    type !== DEFAULT_TEMPLATE_CHANNEL
    ? { ...options, enabled: false }
    : options;
}

/** The channel types an override names, without the reserved keys. */
export function overrideChannels(rule: NoticeOverride | undefined): string[] {
  return Object.keys(rule || {}).filter(
    (key) => key !== DEFAULT_TEMPLATE_CHANNEL && key !== EVENT_ENABLED_KEY,
  );
}
export type EventOverrides<E extends string = string> = Partial<
  Record<E, NoticeOverride>
>;
export interface NoticeConfig {
  /** When `false`, silences all notifications for this approval while keeping saved `channels` and `events`. */
  enabled?: boolean;
  /** Custom default channel types for this approval; replaces application defaults for all events unless overridden. */
  channels?: string[];
  events?: EventOverrides;
  $schema?: string;
}
export type TemplateParts = Partial<Record<'title' | 'body', string>>;
export type ApplicationNoticeTemplates = Partial<
  Record<string, Record<string, Record<string, TemplateParts>>>
>;
/** A built-in event's default texts by locale, supplied by the package that produces the event. */
export type BuiltinNoticeDefaults = Readonly<
  Record<string, Readonly<Required<TemplateParts>>>
>;
/** The registered defaults of the built-in events this package has no texts for. */
export type RegisteredNoticeDefaults = Readonly<
  Partial<Record<NoticeEvent, BuiltinNoticeDefaults>>
>;
export type NoticeLabel =
  | string
  | {
      readonly ns: string;
      readonly key: string;
      readonly defaultValue: string;
    };
export interface NoticeExtension {
  readonly event: string;
  /** Built-in recipient context used for node applicability and visible fields. */
  readonly context: NoticeEvent;
  readonly name: NoticeLabel;
  readonly trigger: NoticeLabel;
  readonly recipients: NoticeLabel;
  readonly variables: readonly {
    readonly name: string;
    readonly description: NoticeLabel;
  }[];
  readonly defaults: Readonly<Record<string, Required<TemplateParts>>>;
  readonly channelDefaults?: Readonly<
    Record<string, NoticeExtension['defaults']>
  >;
  readonly samples: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

export function availableEvents(
  extensions: readonly NoticeExtension[],
  nodeType?: string,
): readonly string[] {
  const builtins =
    nodeType === undefined
      ? noticeEvents
      : nodeType === 'start'
        ? noticeEvents.filter((event) => !isNodeEvent(event))
        : nodeEvents(nodeType);
  return [
    ...builtins,
    ...extensions
      .filter((e) => builtins.includes(e.context))
      .map((e) => e.event),
  ];
}

export function eventContext(
  event: string,
  extensions: readonly NoticeExtension[],
): NoticeEvent {
  const context =
    noticeEvents.find((builtin) => builtin === event) ??
    extensions.find((e) => e.event === event)?.context;
  if (!context)
    throw new Error('Unknown approval notification event: ' + event);
  return context;
}

export const noticeLocales: readonly string[] = Object.keys(titlesV1);

/** Whether this package ships the event's default texts; the others are registered by the package producing them. */
export function ownsNoticeDefaults(event: NoticeEvent): boolean {
  return Object.hasOwn(titlesV1['en-US'], event);
}

/** Whether the event has default texts: its own, or registered. A built-in event without them is not sent. */
export function hasBuiltinDefaults(
  event: NoticeEvent,
  registered: RegisteredNoticeDefaults | undefined,
): boolean {
  return ownsNoticeDefaults(event) || registered?.[event] !== undefined;
}

/** The locales the event's default texts are written in. */
export function builtinLocales(
  event: NoticeEvent,
  registered: RegisteredNoticeDefaults | undefined,
): readonly string[] {
  const texts = ownsNoticeDefaults(event) ? undefined : registered?.[event];
  return texts ? Object.keys(texts) : noticeLocales;
}
export function isNodeEvent(
  event: string,
): event is 'todo' | 'unassigned' | 'cc' {
  return event === 'todo' || event === 'unassigned' || event === 'cc';
}

export const nodeEvents = (type: string): readonly NoticeEvent[] =>
  type === 'cc'
    ? ['cc']
    : type === 'approve' || type === 'handle'
      ? ['todo', 'unassigned']
      : [];

/** Preferred display and storage order for common channel types; others sort alphabetically after them. */
export const NOTICE_CHANNEL_ORDER: readonly string[] = [
  'in-app',
  'email',
  'web-push',
];

/**
 * Default delivery channels when an approval does not set `channels`:
 * follows the system's enabled channels (`available`) when provided; falls back to
 * `['in-app']` only when no runtime channel catalog is supplied (e.g. offline static checks).
 */
export function defaultNoticeChannels(available?: readonly string[]): string[] {
  if (available !== undefined) {
    return sortNoticeChannels(
      available.filter(
        (type) =>
          type !== DEFAULT_TEMPLATE_CHANNEL && type !== EVENT_ENABLED_KEY,
      ),
    );
  }
  return ['in-app'];
}

/** Removes duplicates and sorts known channel types first, then the others alphabetically, so files diff stably. */
export function sortNoticeChannels(channels: Iterable<string>): string[] {
  const rank = (type: string) => {
    const index = NOTICE_CHANNEL_ORDER.indexOf(type);
    return index < 0 ? NOTICE_CHANNEL_ORDER.length : index;
  };
  return [...new Set(channels)].sort(
    (a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0),
  );
}

export type NoticeResolver = (
  config: NoticeConfig,
  event: string,
  overrides?: EventOverrides,
  context?: string,
  availableChannels?: readonly string[],
) => NoticeRule;

export function defaultNoticeRule(
  _context?: string,
  availableChannels?: readonly string[],
): NoticeRule {
  const channels = defaultNoticeChannels(availableChannels);
  return {
    channels,
    byChannel: Object.fromEntries(
      channels.map((type) => [type, { enabled: true }]),
    ),
  };
}

/** The rule's channels the application can deliver, in the application's order. Unknown types are skipped. */
export function deliveryChannels(
  rule: NoticeRule,
  available: readonly string[] = rule.channels,
): string[] {
  return available.filter((type) => rule.channels.includes(type));
}

/** Recipient scopes that actually inherit this property; a result has only its applicant scope. */
export function noticeScopes(
  config: NoticeConfig,
  event: string,
  part: 'title' | 'body',
  channel: string,
  owner: { key: string; notifications?: EventOverrides } | undefined,
  nodes: readonly {
    key: string;
    type: string;
    notifications?: EventOverrides;
  }[],
  context: string,
  resolve?: NoticeResolver,
  availableChannels?: readonly string[],
): (string | undefined)[] {
  const delivers = (overrides?: EventOverrides) =>
    (
      resolve?.(config, event, overrides, context, availableChannels) ??
      defaultNoticeRule(context, availableChannels)
    ).channels.includes(channel);
  if (owner) return delivers(owner.notifications) ? [owner.key] : [];
  if (!isNodeEvent(context)) return delivers() ? [undefined] : [];
  return nodes
    .filter(
      (n) =>
        nodeEvents(n.type).some((e) => e === context) &&
        delivers(n.notifications) &&
        channelOptions(n.notifications?.[event], channel)[part] === undefined &&
        channelOptions(n.notifications?.[event], DEFAULT_TEMPLATE_CHANNEL)[
          part
        ] === undefined,
    )
    .map((n) => n.key);
}

export type Messages = ReadonlyMap<string, Readonly<Record<string, string>>>;

export function translation(
  messages: Messages,
  key: string,
  locale: string,
  fallback: string,
): string | undefined {
  const lookup = (language: string) => {
    const value = messages.get(language)?.[key];
    return typeof value === 'string' && value.trim() ? value : undefined;
  };
  const preferred = lookup(locale) ?? lookup(fallback);
  if (preferred) return preferred;
  for (const language of [...messages.keys()].sort()) {
    const value = lookup(language);
    if (value) return value;
  }
  return undefined;
}

export function noticeLocale(
  supported: readonly string[],
  locale: string,
  fallback: string,
): string {
  return supported.includes(locale)
    ? locale
    : supported.includes(fallback)
      ? fallback
      : supported[0];
}

export function noticeTemplate(
  event: NoticeEvent,
  part: 'title' | 'body',
  key: string | undefined,
  messages: Messages,
  locale: string,
  fallback: string,
  defaults?: ApplicationNoticeTemplates,
  extension?: NoticeExtension,
  channel = 'in-app',
  builtins?: RegisteredNoticeDefaults,
): string {
  if (key) {
    const value = translation(messages, key, locale, fallback);
    if (value) return value;
  }
  const keyOfEvent = extension?.event ?? event;
  const supported = extension
    ? Object.keys(extension.defaults)
    : builtinLocales(event, builtins);
  const language = noticeLocale(supported, locale, fallback);
  const localized = defaults?.[keyOfEvent]?.[channel]?.[language];
  if (localized?.[part] !== undefined) return localized[part];
  const shared = defaults?.[keyOfEvent]?.[DEFAULT_TEMPLATE_CHANNEL]?.[language];
  if (shared?.[part] !== undefined) {
    const value = shared[part];
    return part === 'body' && channel === 'email' && !hasDocumentLink(value)
      ? withDocumentLink(value, 'email')
      : value;
  }
  return (
    extension?.channelDefaults?.[channel]?.[language]?.[part] ??
    extension?.defaults[language]?.[part] ??
    builtinTemplate(event, part, locale, fallback, channel, builtins)
  );
}

export function builtinTemplate(
  event: NoticeEvent,
  part: 'title' | 'body',
  locale: string,
  fallback: string,
  channel?: string,
  builtins?: RegisteredNoticeDefaults,
): string {
  const supported = builtinLocales(event, builtins);
  const language = noticeLocale(
    supported,
    locale,
    supported.includes(fallback) ? fallback : 'en-US',
  );
  if (!ownsNoticeDefaults(event)) {
    // Without the producing package the event has no texts and is not sent.
    const text = builtins?.[event]?.[language]?.[part] ?? '';
    return part === 'body' && text ? withDocumentLink(text, channel) : text;
  }
  const own = event as keyof (typeof titlesV1)['en-US'];
  return part === 'body'
    ? defaultBody(language as keyof typeof titlesV1, own, channel)
    : titlesV1[language as keyof typeof titlesV1][own];
}

export const noticeVariableGroups: readonly {
  readonly key: 'document' | 'approval' | 'people';
  readonly items: readonly string[];
}[] = [
  {
    key: 'document',
    items: [
      'document.title',
      'document.documentNo',
      'document.refKey',
      'document.status',
      'document.id',
      'document.url',
    ],
  },
  {
    key: 'approval',
    items: ['approval.name', 'approval.key', 'node.name', 'node.key'],
  },
  {
    key: 'people',
    items: [
      'applicant.nickname',
      'applicant.username',
      'applicant.email',
      'actor.nickname',
      'actor.username',
      'action.comment',
      'action.type',
    ],
  },
];

/** One representative triggering action for each built-in event's previews. */
export const sampleNoticeAction: Record<NoticeEvent, string> = {
  todo: 'submit',
  unassigned: 'submit',
  cc: 'approve',
  approved: 'approve',
  rejected: 'reject',
  returned: 'return',
  terminated: 'terminate',
};

export function noticeVariables(
  event: NoticeEvent,
  fields: readonly string[],
): string[] {
  return [
    ...noticeVariableGroups.flatMap(({ items }) =>
      items.filter((name) => isNodeEvent(event) || !name.startsWith('node.')),
    ),
    ...fields.map((field) => 'values.' + field),
  ];
}

/**
 * Parse the same tokens for diagnostics and rendering. Inserted text is never parsed again. Spaces inside the braces are
 * allowed, as in every notification template; `token` is the placeholder as written.
 */
export function renderNotice(
  template: string,
  value: (variable: string, token: string) => string,
  invalid?: (syntax: string) => void,
): string {
  return template.replace(
    /\{\{([^{}]*?)\}\}|\{\{|\}\}/g,
    (token: string, inner: unknown) => {
      const variable = typeof inner === 'string' ? inner.trim() : '';
      if (!/^[a-zA-Z_][\w-]*\.[a-zA-Z_][\w-]*$/.test(variable)) {
        invalid?.(token);
        return '';
      }
      return value(variable, token);
    },
  );
}

/** Columns the recipient reads in this event's capacity. Administrators see the union of all columns. */
export function noticeColumns(
  event: NoticeEvent,
  node: string | undefined,
  nodes: readonly { key: string; type: string }[],
): string[] {
  if (event === 'unassigned')
    return [
      'start',
      'resubmit',
      ...nodes.filter((n) => n.type !== 'branch').map((n) => n.key),
    ];
  if (isNodeEvent(event)) return node ? [node] : [];
  if (event === 'returned') return ['resubmit'];
  return ['start', ...nodes.filter((n) => n.type === 'cc').map((n) => n.key)];
}

export function approvalNoticeKind(event: string): string {
  return 'approvalFlows.' + event;
}
