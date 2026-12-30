import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type {
  NotificationChannelPolicy,
  NotificationKindChannelPolicy,
  NotificationTemplateContent,
  NotificationTemplateEdition,
  NotificationTemplatePreview,
  NotificationTemplateSummary,
  NotificationTemplateText,
  NotificationTemplateView,
} from '../shared/templates.js';
import { notificationTemplateDefaultText } from '../shared/templates.js';
import type { NotificationConfigInput } from './types.js';

export type * from '../shared/templates.js';
export { notificationTemplateDefaultText } from '../shared/templates.js';

/** Who changed a kind's application defaults. */
export interface NotificationTemplateActor {
  /** The signed-in user's id. */
  readonly userId: string;
}

/** The data a kind's message is rendered from: the values `notify()` was given. */
export type NotificationKindData = Readonly<Record<string, unknown>>;

export interface NotificationTemplateDefinition extends Omit<
  NotificationTemplateView,
  | 'channels'
  | 'localeMode'
  | 'categoryKey'
  | 'policies'
  | 'templateByChannel'
  | 'channelOverrides'
  | 'templateSummary'
> {
  /** Opt-in application defaults. The contributor owns persistence, validation and use at delivery time. */
  readonly applicationTemplate?: {
    /** Keep a separate edition per declared channel type and locale. Defaults to the first declared type. */
    readonly byChannel?: boolean;
    /** Keep one shared default edition per language, plus optional overrides per declared channel type. */
    readonly channelOverrides?: boolean;
    read(
      locale: string,
      channelType?: string,
    ): Promise<NotificationTemplateEdition>;
    /** `actor` names who saved, for the contributor to record with the change. */
    save(
      locale: string,
      overrides: NotificationTemplateEdition['overrides'],
      revision: number,
      actor?: NotificationTemplateActor,
      channelType?: string,
    ): Promise<'saved' | 'invalid' | 'conflict'>;
    sample(
      locale: string,
      source: NotificationTemplateContent,
      channelType?: string,
      options?: { readonly sharedDefault?: boolean },
    ): NotificationTemplateContent;
    /** Report whether this kind has any saved overrides and which channels have overrides. */
    summary?(): Promise<NotificationTemplateSummary>;
    /** List channel types that currently have channel-specific overrides for `locale`. */
    customizedChannels?(locale: string): Promise<readonly string[]>;
  };
  readonly channelSelection?: 'recipient';
  /** Defaults to `separate`. Declare `combined` when one message carries every declared locale. */
  readonly localeMode?: NotificationTemplateView['localeMode'];
  /**
   * The category's stable key, which the inbox filters by and stores on each message. Defaults to the category's
   * default text in lower case with spaces as dashes (`Tasks` → `tasks`); declare it when that text may change.
   */
  readonly categoryKey?: string;
  /**
   * A kind sent with `notify()` declares its policy per channel type: `{ 'in-app': 'required', 'web-push': 'on', email:
   * 'off' }`. The settings page lists the configured channels of those types. A template its owner sends itself with
   * `send()` declares instead a safe projection of the channels it uses, read from current configuration only (no
   * transport creation or probes); it is listed for reference and has no personal preference.
   */
  readonly channels:
    | Readonly<Record<string, NotificationChannelPolicy>>
    | (() => NotificationTemplateView['channels']);
  /**
   * The message of one send, for `notify()`: required with channel policies. Pure: no I/O or business record lookup,
   * use the supplied data and rendering context. `locale` is the application's default language when the kind declares it,
   * otherwise the kind's first locale.
   */
  readonly content?: (input: {
    readonly locale: string;
    readonly data: NotificationKindData;
    readonly channelType?: string;
    /** Validated public destination, when available. Include it explicitly in text or HTML where appropriate. */
    readonly targetUrl?: string;
  }) => NotificationTemplateContent | Promise<NotificationTemplateContent>;
  /**
   * Synthetic data for the preview, rendered with `content`. The definition view then renders `content` with each
   * variable as `{{name}}`. Give either `sample` or `render`.
   */
  readonly sample?: NotificationKindData;
  /** Both callbacks must use the real sender's pure renderer, without I/O or business record lookup. */
  readonly render?: (
    locale: string,
    example: 'definition' | 'sample',
    channelType?: string,
  ) => NotificationTemplateContent | Promise<NotificationTemplateContent>;
}

/** A notification kind: a template directory entry with channel policies, which `notify()` sends. */
export type NotificationKindDefinition =
  | NotificationTemplateDefinition
  | (Omit<NotificationTemplateDefinition, 'channels' | 'channelSelection'> & {
      /** The caller chooses from these channel types on every notify() call. */
      readonly channelSelection: 'sender';
      readonly channels: readonly string[];
    });

/** What `notify()` reads of a kind. */
export interface NotificationKindRuntime {
  readonly channelSelection: 'recipient' | 'sender';
  readonly view: NotificationTemplateView;
  readonly policies: readonly NotificationKindChannelPolicy[];
  render(
    locale: string,
    data: NotificationKindData,
    options?: { readonly channelType?: string; readonly targetUrl?: string },
  ): Promise<NotificationTemplateContent>;
}

export interface NotificationTemplateRegistryOptions {
  /**
   * The configured channels of the given channel types, for a kind that declares channel policies. The notification
   * plugin reads them from `notification.channels`; without it such a kind lists none.
   */
  readonly channelsOfTypes?: (
    types: readonly string[],
  ) => NotificationTemplateView['channels'];
}

const CHANNEL_POLICIES: readonly NotificationChannelPolicy[] = [
  'required',
  'on',
  'off',
];
/** Members cannot unsubscribe from the inbox of a kind with personal preferences. */
const ALWAYS_REQUIRED_CHANNEL_TYPES: ReadonlySet<string> = new Set(['in-app']);

/** Application-local, source-owned directory. Registration is independent of notification delivery. */
export class NotificationTemplateRegistry {
  private readonly definitions = new Map<string, NotificationKindDefinition>();

  constructor(
    private readonly options: NotificationTemplateRegistryOptions = {},
  ) {}

  public register(definition: NotificationKindDefinition): () => void {
    if (
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/u.test(definition.id) ||
      !definition.locales.length
    )
      throw new Error(
        'Notification templates require a stable id and at least one locale.',
      );
    if (
      definition.localeMode !== undefined &&
      definition.localeMode !== 'separate' &&
      definition.localeMode !== 'combined'
    )
      throw new Error(
        `Notification template "${definition.id}" has an unknown locale mode.`,
      );
    if (this.definitions.has(definition.id))
      throw new Error(
        `Notification template "${definition.id}" is already registered.`,
      );
    validateKindShape(definition);
    this.definitions.set(definition.id, definition);
    return () => {
      if (this.definitions.get(definition.id) === definition)
        this.definitions.delete(definition.id);
    };
  }

  public list(): readonly NotificationTemplateView[] {
    return [...this.definitions.values()].map((definition) =>
      this.view(definition),
    );
  }

  public get(
    id: string,
    channelType?: string,
  ): NotificationTemplateView | undefined {
    const definition = this.definitions.get(id);
    if (!definition) return undefined;
    return this.view(definition, channelType);
  }

  /** The kind `notify()` sends, or `undefined` when no kind with channel policies has this id. */
  public kind(id: string): NotificationKindRuntime | undefined {
    const definition = this.definitions.get(id);
    if (!definition || typeof definition.channels === 'function')
      return undefined;
    const view = this.view(definition);
    return {
      view,
      channelSelection: definition.channelSelection ?? 'recipient',
      policies: view.policies ?? [],
      render: async (locale, data, { channelType, targetUrl } = {}) =>
        projectContent(
          await definition.content!({
            locale: definition.locales.includes(locale)
              ? locale
              : definition.locales[0],
            data,
            ...(channelType !== undefined && { channelType }),
            ...(targetUrl !== undefined && { targetUrl }),
          }),
        ),
    };
  }

  public async templateSummary(
    id: string,
  ): Promise<NotificationTemplateSummary | undefined> {
    const definition = this.definitions.get(id);
    if (!definition?.applicationTemplate?.summary) return undefined;
    return definition.applicationTemplate.summary();
  }

  /**
   * The kind rendered with its sample data. `draft` previews unsaved application defaults of a kind with
   * `applicationTemplate`: an empty or absent part uses the built-in text. Throws `NotificationTemplateInvalidError` when
   * the draft does not render.
   */
  public async preview(
    id: string,
    locale: string,
    draft?: NotificationTemplateEdition['overrides'],
    channelType?: string,
    previewChannelType?: string,
  ): Promise<NotificationTemplatePreview | undefined> {
    const definition = this.definitions.get(id);
    if (!definition) return undefined;
    const selected = templateChannel(definition, channelType);
    const previewSelected =
      previewChannelType !== undefined
        ? validateDeclaredChannel(definition, previewChannelType)
        : undefined;
    // Preserve the original argument lists for legacy contributors.
    const channelArgs: [] | [string] = selected === undefined ? [] : [selected];
    const sampleChannel = selected ?? previewSelected;
    const sampleChannelArgs: [] | [string] =
      sampleChannel === undefined ? [] : [sampleChannel];
    const channel =
      sampleChannel === undefined ? {} : { channelType: sampleChannel };
    const effectiveLocale = definition.locales.includes(locale)
      ? locale
      : definition.locales[0];
    if (definition.applicationTemplate) {
      const [{ revision, defaults, overrides }, customizedChannels] =
        await Promise.all([
          definition.applicationTemplate.read(effectiveLocale, ...channelArgs),
          definition.applicationTemplate.customizedChannels?.(effectiveLocale),
        ]);
      const edition: NotificationTemplateEdition = {
        revision,
        defaults: { title: defaults.title, body: defaults.body },
        overrides: {
          ...(overrides.title !== undefined && { title: overrides.title }),
          ...(overrides.body !== undefined && { body: overrides.body }),
        },
        ...(customizedChannels !== undefined && { customizedChannels }),
      };
      const source = draft
        ? {
            ...edition.defaults,
            ...(draft.title?.trim() ? { title: draft.title } : {}),
            ...(draft.body?.trim() ? { body: draft.body } : {}),
          }
        : { ...edition.defaults, ...edition.overrides };
      let sample: NotificationTemplateContent;
      try {
        sample =
          selected === undefined && previewSelected !== undefined
            ? definition.applicationTemplate.sample(
                effectiveLocale,
                source,
                previewSelected,
                { sharedDefault: true },
              )
            : definition.applicationTemplate.sample(
                effectiveLocale,
                source,
                ...sampleChannelArgs,
              );
      } catch (error) {
        if (!draft) throw error;
        throw new NotificationTemplateInvalidError({ cause: error });
      }
      return {
        synthetic: true,
        requestedLocale: locale,
        effectiveLocale,
        ...channel,
        edition,
        definition: source,
        content: projectContent(sample),
      };
    }
    const content = await (definition.render
      ? definition.render(effectiveLocale, 'sample', ...channelArgs)
      : definition.content!({
          locale: effectiveLocale,
          data: definition.sample!,
          ...channel,
        }));
    const source = definition.render
      ? await definition.render(effectiveLocale, 'definition', ...channelArgs)
      : await definitionContent(definition, effectiveLocale, content, selected);
    return {
      synthetic: true,
      requestedLocale: locale,
      effectiveLocale,
      ...channel,
      content: projectContent(content),
      definition: projectContent(source),
    };
  }

  public async saveTemplate(
    id: string,
    locale: string,
    overrides: NotificationTemplateEdition['overrides'],
    revision: number,
    actor?: NotificationTemplateActor,
    channelType?: string,
  ): Promise<'saved' | 'invalid' | 'conflict' | 'unavailable'> {
    const definition = this.definitions.get(id);
    if (!definition) return 'unavailable';
    const selected = templateChannel(definition, channelType);
    if (!definition.applicationTemplate) return 'unavailable';
    if (!definition.locales.includes(locale)) return 'invalid';
    if (selected !== undefined)
      return definition.applicationTemplate.save(
        locale,
        overrides,
        revision,
        actor,
        selected,
      );
    return actor
      ? definition.applicationTemplate.save(locale, overrides, revision, actor)
      : definition.applicationTemplate.save(locale, overrides, revision);
  }

  private view(
    definition: NotificationKindDefinition,
    channelType?: string,
  ): NotificationTemplateView {
    const policies: readonly NotificationKindChannelPolicy[] | undefined =
      definition.channelSelection === 'sender'
        ? definition.channels.map((type) => ({
            type,
            policy: 'sender',
            adjustable: false,
          }))
        : typeof definition.channels === 'function'
          ? undefined
          : Object.entries(definition.channels).map(([type, declared]) => {
              const policy = ALWAYS_REQUIRED_CHANNEL_TYPES.has(type)
                ? 'required'
                : declared;
              return { type, policy, adjustable: policy !== 'required' };
            });
    const selectedPolicies =
      channelType === undefined
        ? policies
        : policies?.filter(({ type }) => type === channelType);
    const channels =
      typeof definition.channels === 'function'
        ? definition
            .channels()
            .filter(
              ({ type }) => channelType === undefined || type === channelType,
            )
        : (this.options.channelsOfTypes?.(
            selectedPolicies!.map(({ type }) => type),
          ) ?? []);
    if (channelType !== undefined && !(selectedPolicies ?? channels).length)
      throw new NotificationTemplateChannelError();
    return {
      id: definition.id,
      contributor: definition.contributor,
      ...optionalText('contributorLabel', definition.contributorLabel),
      category: text(definition.category),
      categoryKey: definition.categoryKey ?? categoryKeyOf(definition.category),
      name: text(definition.name),
      trigger: text(definition.trigger),
      recipients: text(definition.recipients),
      businessRule: text(definition.businessRule),
      locales: [...definition.locales],
      localeMode: definition.localeMode ?? 'separate',
      languagePolicy: text(definition.languagePolicy),
      variables: definition.variables.map(
        ({ name, description, group, appendedTo }) => ({
          name,
          description: text(description),
          ...optionalText('group', group),
          ...(appendedTo ? { appendedTo: [...appendedTo] } : {}),
        }),
      ),
      channels: channels.map(
        ({ name, type, label, typeLabel, configured, enabled }) => ({
          name,
          type,
          ...optionalText('label', label),
          ...optionalText('typeLabel', typeLabel),
          configured,
          enabled,
        }),
      ),
      ...(selectedPolicies ? { policies: selectedPolicies } : {}),
      ...(definition.applicationTemplate?.byChannel && {
        templateByChannel: true,
      }),
      ...(definition.applicationTemplate?.channelOverrides && {
        channelOverrides: true,
      }),
    };
  }
}

/**
 * The kind's message with its variables as `{{name}}`. `content()` may expect a number, a date or an object where a
 * placeholder is a string: it is then given the sample value of each variable that is not a string, and when it still
 * fails, the definition shows the sample message instead of failing the preview.
 */
async function definitionContent(
  definition: NotificationKindDefinition,
  locale: string,
  sampleContent: NotificationTemplateContent,
  channelType?: string,
): Promise<NotificationTemplateContent> {
  const sample = definition.sample ?? {};
  const placeholders = Object.fromEntries(
    definition.variables.map(({ name }) => [name, `{{${name}}}`]),
  );
  const typed = Object.fromEntries(
    definition.variables.map(({ name }) => {
      const value = sample[name];
      return [
        name,
        value !== undefined && value !== null && typeof value !== 'string'
          ? value
          : `{{${name}}}`,
      ];
    }),
  );
  for (const data of [placeholders, typed])
    try {
      return await definition.content!({
        locale,
        data,
        ...(channelType !== undefined && { channelType }),
      });
    } catch {
      // Try with fewer placeholders, then fall back to the sample message.
    }
  return sampleContent;
}

export class NotificationTemplateChannelError extends Error {
  constructor() {
    super('The notification kind does not declare this channel type.');
    this.name = 'NotificationTemplateChannelError';
  }
}

function declaredChannelTypes(
  definition: NotificationKindDefinition,
): readonly string[] {
  return definition.channelSelection === 'sender'
    ? definition.channels
    : typeof definition.channels === 'function'
      ? definition.channels().map(({ type }) => type)
      : Object.keys(definition.channels);
}

function validateDeclaredChannel(
  definition: NotificationKindDefinition,
  requested: string,
): string {
  const types = declaredChannelTypes(definition);
  if (!types.includes(requested)) throw new NotificationTemplateChannelError();
  return requested;
}

/** Validate against the kind, never the enabled transports. Legacy application templates share one edition. */
function templateChannel(
  definition: NotificationKindDefinition,
  requested?: string,
): string | undefined {
  if (requested === undefined && !definition.applicationTemplate?.byChannel)
    return undefined;
  const types = declaredChannelTypes(definition);
  if (requested !== undefined && !types.includes(requested))
    throw new NotificationTemplateChannelError();
  if (!definition.applicationTemplate) return requested;
  if (definition.applicationTemplate.channelOverrides) return requested;
  return definition.applicationTemplate.byChannel
    ? (requested ?? types[0])
    : undefined;
}

/** A draft of application defaults that does not render, such as one naming a variable the kind does not have. */
export class NotificationTemplateInvalidError extends Error {
  constructor(options?: ErrorOptions) {
    super('The notification template does not render.', options);
    this.name = 'NotificationTemplateInvalidError';
  }
}

/** Explicit allowlist, including callback results: transport-specific fields must not escape. */
function projectContent(
  value: NotificationTemplateContent,
): NotificationTemplateContent {
  return {
    title: value.title,
    body: value.body,
    ...(value.html === undefined ? {} : { html: value.html }),
  };
}

function categoryKeyOf(category: NotificationTemplateText): string {
  return (
    notificationTemplateDefaultText(category)
      .trim()
      .toLowerCase()
      .replace(/\s+/gu, '-')
      .slice(0, 100) || 'general'
  );
}

function validateKindShape(definition: NotificationKindDefinition): void {
  const { id, channels, channelSelection } = definition;
  if (
    definition.categoryKey !== undefined &&
    !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/u.test(definition.categoryKey)
  )
    throw new Error(
      `Notification kind "${id}" has an invalid category key; use letters, digits, ".", "_" or "-".`,
    );
  if (channelSelection === 'sender') {
    if (
      !Array.isArray(channels) ||
      !channels.length ||
      !Array.from<unknown>(channels).every(
        (type) => typeof type === 'string' && type.trim() && type.length <= 64,
      ) ||
      new Set(channels).size !== channels.length
    )
      throw new Error(
        `Notification kind "${id}" must declare a nonempty list of distinct channel types for sender selection.`,
      );
  } else {
    if (channelSelection !== undefined && channelSelection !== 'recipient')
      throw new Error(
        `Notification kind "${id}" has an unknown channel selection mode.`,
      );
    if (typeof channels === 'function') {
      if (
        definition.applicationTemplate?.byChannel ||
        definition.applicationTemplate?.channelOverrides
      )
        throw new Error(
          'Channel-specific application templates require declared channel policies or a sender allowlist.',
        );
      if (!definition.render)
        throw new Error(`Notification template "${id}" requires render().`);
      return;
    }
    if (!channels || typeof channels !== 'object' || Array.isArray(channels))
      throw new Error(
        `Notification kind "${id}" channels must map channel types to policies.`,
      );
    const entries = Object.entries(channels);
    if (!entries.length)
      throw new Error(`Notification kind "${id}" declares no channel type.`);
    for (const [type, policy] of entries)
      if (
        !type.trim() ||
        type.length > 64 ||
        !CHANNEL_POLICIES.includes(policy)
      )
        throw new Error(
          `Notification kind "${id}" has an invalid policy for channel type "${type}"; use required, on or off.`,
        );
  }
  if (typeof definition.content !== 'function')
    throw new Error(`Notification kind "${id}" requires content().`);
  if (
    !definition.render &&
    !definition.sample &&
    !definition.applicationTemplate
  )
    throw new Error(
      `Notification kind "${id}" requires sample data or render() for its preview.`,
    );
}

/** Explicit allowlist: a translation reference keeps only its namespace, key and default text. */
function text(value: NotificationTemplateText): NotificationTemplateText {
  return typeof value === 'string'
    ? value
    : { ns: value.ns, key: value.key, defaultValue: value.defaultValue };
}

function optionalText<TKey extends string>(
  key: TKey,
  value: NotificationTemplateText | undefined,
): Partial<Record<TKey, NotificationTemplateText>> {
  return value === undefined
    ? {}
    : ({ [key]: text(value) } as Record<TKey, NotificationTemplateText>);
}

export const notificationTemplateRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  createServiceToken<NotificationTemplateRegistry>(
    '@nocobase/app-plugin-notification/templates',
  );

/** The same registry under its newer name: register notification kinds here. */
export const notificationKindRegistryToken: ServiceToken<NotificationTemplateRegistry> =
  notificationTemplateRegistryToken;

/** `display` carries the registrant's translatable channel and channel type names. */
export function describeNotificationTemplateChannel(
  config: NotificationConfigInput | undefined,
  name: string,
  display: {
    readonly label?: NotificationTemplateText;
    readonly typeLabel?: NotificationTemplateText;
  } = {},
): NotificationTemplateView['channels'][number] {
  const channel = config?.channels?.[name];
  return {
    name,
    ...optionalText('label', display.label),
    ...optionalText('typeLabel', display.typeLabel),
    type: channel
      ? 'type' in channel
        ? channel.type
        : channel.provider
      : 'unknown',
    configured: channel !== undefined,
    enabled: channel ? channel.enabled !== false : null,
  };
}
