import {
  renderTemplateText,
  findUnknownPlaceholders,
  hasPlaceholder,
} from './renderer.js';
import {
  DEFAULT_TEMPLATE_CHANNEL,
  type NotificationTemplateStore,
  type NotificationTemplateKey,
  type NotificationTemplateOverride,
} from './template-store.js';
import { NotificationError } from './error.js';
interface TemplateRequest {
  template: string;
  locale: string;
  channelType?: string;
}
type TemplateSaveResult =
  { status: 'saved'; revision: number } | { status: 'conflict' };
import type {
  NotificationChannelPolicy,
  NotificationKindChannelPolicy,
  NotificationTemplateContent,
  NotificationTemplateEdition,
  NotificationTemplatePreview,
  NotificationTemplateSummary,
  NotificationTemplateText,
  NotificationTemplateView,
} from './shared-templates.js';
import { notificationTemplateDefaultText } from './shared-templates.js';
import type { NotificationConfigInput } from './types.js';

export type * from './shared-templates.js';
export { notificationTemplateDefaultText } from './shared-templates.js';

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
  | 'templateSummary'
> {
  /** Overrides the runtime's default store for this template only. */
  readonly store?: NotificationTemplateStore;
  readonly byChannel?: boolean;
  readonly editable?: boolean;
  readonly deliveryMode?: 'direct-only' | 'reliable';
  readonly defaults?:
    | Readonly<Record<string, NotificationTemplateContent>>
    | ((locale: string, channelType?: string) => NotificationTemplateContent);
  readonly sampleText?: (
    locale: string,
    source: NotificationTemplateContent,
    channelType?: string,
    /** `sharedDefault` marks a shared default previewed as `channelType` would receive it. */
    options?: { readonly sharedDefault?: boolean },
  ) => NotificationTemplateContent;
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
    readonly template?: NotificationTemplateContent;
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
/** Application-local, source-owned directory. Registration is independent of notification delivery. */
export class NotificationTemplateRegistry {
  private readonly definitions = new Map<string, NotificationKindDefinition>();

  constructor(
    private readonly options: NotificationTemplateRegistryOptions = {},
    private readonly globalStore?: () => NotificationTemplateStore,
  ) {}

  public editable(id: string): boolean {
    const d = this.definitions.get(id);
    return !!d && d.editable !== false && !!(d.defaults || d.store);
  }
  public register(
    input:
      | NotificationKindDefinition
      | (Omit<NotificationTemplateDefinition, 'locales' | 'defaults'> & {
          defaults: Readonly<Record<string, NotificationTemplateContent>>;
          locales?: never;
        }),
  ): () => void {
    const definition: NotificationKindDefinition = input.locales
      ? input
      : { ...input, locales: Object.keys(input.defaults) };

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
    if (definition.channelOverrides) this.enumerableStore(definition);
    if (definition.defaults && typeof definition.defaults !== 'function') {
      for (const value of Object.values(definition.defaults))
        this.check(definition, value);
    }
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
      render: async (locale, data, context) =>
        this.render({ template: id, locale, data, ...context }),
    };
  }
  private key(
    d: NotificationKindDefinition,
    input: TemplateRequest,
  ): NotificationTemplateKey {
    const channelType =
      d.byChannel ||
      d.channelOverrides ||
      (!d.store && input.channelType !== undefined)
        ? templateChannel(d, input.channelType)
        : undefined;
    return {
      templateId: d.id,
      locale: d.locales.includes(input.locale) ? input.locale : d.locales[0],
      channelType: channelType ?? '*',
    };
  }
  private check(
    d: NotificationKindDefinition,
    text: NotificationTemplateEdition['overrides'],
  ) {
    const allowed = d.variables.map((v) => v.name);
    for (const value of [text.title, text.body])
      if (
        value &&
        (!value.trim() || findUnknownPlaceholders(value, allowed).length)
      )
        throw new NotificationTemplateInvalidError();
  }
  /** `editing` always loads what a channel override inherits; delivery needs it only for a missing part. */
  private async edition(
    d: NotificationKindDefinition,
    input: TemplateRequest,
    editing = false,
  ) {
    const key = this.key(d, input);
    const store = d.store ?? this.globalStore?.();
    const row = d.editable === false ? undefined : await store?.get(key);
    const fallback =
      !d.store &&
      d.editable !== false &&
      key.channelType !== '*' &&
      ((editing && d.channelOverrides) ||
        row?.title == null ||
        row?.body == null)
        ? await store?.get({ ...key, channelType: '*' })
        : undefined;
    const defaults =
      row?.defaults ??
      (typeof d.defaults === 'function'
        ? d.defaults(key.locale, input.channelType)
        : d.defaults?.[key.locale]);
    if (!defaults) throw new NotificationTemplateInvalidError();
    let body = fallback?.body;
    if (body != null && key.channelType !== '*') {
      for (const { name, appendedTo } of d.variables) {
        if (
          appendedTo?.includes(key.channelType) &&
          !hasPlaceholder(body, name)
        )
          body += '\n\n{{' + name + '}}';
      }
    }
    return {
      ...((row?.title != null || row?.body != null) && {
        ...(row.updatedById !== undefined && { updatedById: row.updatedById }),
        ...(row.updatedAt && { updatedAt: row.updatedAt }),
      }),
      defaults: {
        ...defaults,
        ...(fallback?.title != null && { title: fallback.title }),
        ...(body != null && { body }),
      },
      revision: row?.revision ?? 0,
      overrides: {
        ...(row?.title != null && { title: row.title }),
        ...(row?.body != null && { body: row.body }),
      },
    };
  }
  private async compose(
    d: NotificationKindDefinition,
    input: TemplateRequest & {
      data?: NotificationKindData;
      targetUrl?: string;
    },
    source?: NotificationTemplateContent,
  ) {
    const { channelType, targetUrl } = input;
    const locale = d.locales.includes(input.locale)
      ? input.locale
      : d.locales[0];
    const data = input.data ?? {};
    let template: NotificationTemplateContent | undefined;
    if (source) {
      const values = { ...data, targetUrl };
      template = {
        title: renderTemplateText(source.title, values),
        body: renderTemplateText(source.body, values),
      };
    }
    if (d.content)
      return projectContent(
        await d.content({
          locale,
          data,
          ...(channelType !== undefined && { channelType }),
          ...(targetUrl !== undefined && { targetUrl }),
          ...(template && { template }),
        }),
      );
    if (!template) throw new NotificationTemplateInvalidError();
    return template;
  }
  public async render(
    input: TemplateRequest & {
      data?: NotificationKindData;
      targetUrl?: string;
    },
  ): Promise<NotificationTemplateContent> {
    const d = this.requireTemplate(input.template);
    if (d.sampleText && d.content) return this.compose(d, input);
    const edition = d.defaults ? await this.edition(d, input) : undefined;
    return this.compose(
      d,
      input,
      edition ? { ...edition.defaults, ...edition.overrides } : undefined,
    );
  }
  private requireTemplate(id: string) {
    const definition = this.definitions.get(id);
    if (!definition) {
      const candidates = [...this.definitions.keys()];
      throw new NotificationError(
        'NOTIFICATION_TEMPLATE_NOT_FOUND',
        'Register the template in ServiceProvider.boot(). Available templates: ' +
          (candidates.join(', ') || 'none'),
        candidates,
      );
    }
    return definition;
  }
  public assertReliable(id: string): void {
    if (this.requireTemplate(id).deliveryMode === 'direct-only')
      throw new NotificationError(
        'NOTIFICATION_TEMPLATE_DIRECT_ONLY',
        'Use sendDirect() for this sensitive template.',
      );
  }
  public async save(
    input: TemplateRequest & {
      title?: string | null;
      body?: string | null;
      expectedRevision: number;
      updatedBy?: string;
    },
  ): Promise<TemplateSaveResult> {
    const d = this.definitions.get(input.template);
    if (
      !d ||
      !d.locales.includes(input.locale) ||
      d.editable === false ||
      (!d.defaults && !d.store)
    )
      throw new NotificationTemplateInvalidError();
    if (
      !Number.isSafeInteger(input.expectedRevision) ||
      input.expectedRevision < 0
    )
      throw new NotificationTemplateInvalidError();
    if (!d.byChannel) templateChannel(d, input.channelType);
    const key = this.key(d, input);
    const store = d.store ?? this.globalStore?.();
    if (!store) throw new NotificationTemplateInvalidError();
    const previous =
      input.title === undefined || input.body === undefined
        ? await store.get(key)
        : undefined;
    const title =
      input.title === undefined
        ? (previous?.title ?? null)
        : input.title || null;
    const body =
      input.body === undefined ? (previous?.body ?? null) : input.body || null;
    if (!d.store) this.check(d, { title: title ?? '', body: body ?? '' });
    const status = await store.save(key, {
      title,
      body,
      expectedRevision: input.expectedRevision,
      ...(input.updatedBy && { updatedById: input.updatedBy }),
    });
    return status === 'saved'
      ? { status, revision: input.expectedRevision + 1 }
      : { status };
  }
  public reset(
    input: TemplateRequest & { expectedRevision: number; updatedBy?: string },
  ): Promise<TemplateSaveResult> {
    return this.save({ ...input, title: null, body: null });
  }
  /** Fails when a registered kind with `channelOverrides` cannot use its store, such as after replacing the default. */
  public assertStores(): void {
    for (const definition of this.definitions.values())
      if (definition.channelOverrides) this.enumerableStore(definition);
  }
  private enumerableStore(d: NotificationKindDefinition) {
    const store = d.store ?? this.globalStore?.();
    if (d.channelOverrides && !store?.list)
      throw new Error(
        `Notification kind "${d.id}" requires a store with list() for channel overrides.`,
      );
    return store?.list || store?.listMany ? store : undefined;
  }
  private async savedEditions(ids: readonly string[]) {
    const groups = new Map<NotificationTemplateStore, string[]>();
    const editions = new Map<
      string,
      (NotificationTemplateKey & NotificationTemplateOverride)[]
    >();
    for (const id of new Set(ids)) {
      const d = this.definitions.get(id);
      if (!d || !this.editable(id)) continue;
      const store = this.enumerableStore(d);
      if (!store) continue;
      const group = groups.get(store) ?? [];
      group.push(id);
      groups.set(store, group);
      editions.set(id, []);
    }
    await Promise.all(
      [...groups].map(async ([store, keys]) => {
        const rows = store.listMany
          ? await store.listMany(keys)
          : (await Promise.all(keys.map((id) => store.list!(id)))).flat();
        const requested = new Set(keys);
        for (const row of rows)
          if (
            requested.has(row.templateId) &&
            (row.title?.trim() || row.body?.trim())
          )
            editions.get(row.templateId)!.push(row);
      }),
    );
    return editions;
  }

  /** Active overrides only. Reset rows remain in storage for revision checks. */
  public async listOverrides(
    ids: readonly string[],
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  > {
    return [...(await this.savedEditions(ids)).values()].flat();
  }

  public async templateSummaries(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, NotificationTemplateSummary>> {
    const result = new Map<string, NotificationTemplateSummary>();
    for (const [id, rows] of await this.savedEditions(ids)) {
      result.set(id, {
        customized: rows.length > 0,
        channels: overriddenChannels(rows),
        customizedLocales: customizedLocales(rows),
      });
    }
    return result;
  }

  public async templateSummary(
    id: string,
  ): Promise<NotificationTemplateSummary | undefined> {
    return (await this.templateSummaries([id])).get(id);
  }
  public async preview(
    input: TemplateRequest & {
      /** Renders the shared default of a kind with `channelOverrides` as this channel type receives it. */
      previewChannelType?: string;
      draft?: NotificationTemplateEdition['overrides'];
    },
  ): Promise<NotificationTemplatePreview | undefined> {
    const { template: id, locale, draft, channelType } = input;
    const definition = this.definitions.get(id);
    if (!definition) return undefined;
    const effectiveLocale = definition.locales.includes(locale)
      ? locale
      : definition.locales[0];
    const selected = templateChannel(definition, channelType);
    const previewed =
      input.previewChannelType === undefined
        ? undefined
        : declaredChannel(definition, input.previewChannelType);
    const shown = selected ?? previewed;
    const channelArgs: [] | [string] = shown === undefined ? [] : [shown];
    const channel = shown === undefined ? {} : { channelType: shown };
    if (definition.defaults || definition.sampleText) {
      const [saved, rows] = await Promise.all([
        this.edition(
          definition,
          {
            ...input,
            ...(selected !== undefined && { channelType: selected }),
          },
          true,
        ),
        this.savedEditions([id]).then((editions) => editions.get(id)),
      ]);
      const edition: NotificationTemplateEdition = {
        ...saved,
        ...(rows && {
          customizedLocales: customizedLocales(rows),
          ...(definition.channelOverrides && {
            customizedChannels: overriddenChannels(
              rows.filter((row) => row.locale === effectiveLocale),
            ),
          }),
        }),
      };
      if (draft && !definition.store) this.check(definition, draft);
      const source = draft
        ? {
            ...edition.defaults,
            ...(draft.title?.trim() && { title: draft.title }),
            ...(draft.body?.trim() && { body: draft.body }),
          }
        : { ...edition.defaults, ...edition.overrides };
      try {
        const sample = definition.sampleText
          ? selected === undefined && previewed !== undefined
            ? definition.sampleText(effectiveLocale, source, previewed, {
                sharedDefault: true,
              })
            : definition.sampleText(effectiveLocale, source, ...channelArgs)
          : await this.compose(
              definition,
              { ...input, ...channel, data: definition.sample ?? {} },
              source,
            );
        return {
          synthetic: true,
          requestedLocale: locale,
          effectiveLocale,
          ...channel,
          edition,
          definition: source,
          content: projectContent(sample),
        };
      } catch (error) {
        if (!draft) throw error;
        throw new NotificationTemplateInvalidError({ cause: error });
      }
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
      : await definitionContent(definition, effectiveLocale, content, shown);
    return {
      synthetic: true,
      requestedLocale: locale,
      effectiveLocale,
      ...channel,
      content: projectContent(content),
      definition: projectContent(source),
    };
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
              const policy = declared;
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
      ...(definition.deliveryMode && { deliveryMode: definition.deliveryMode }),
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
          ...(appendedTo && { appendedTo: [...appendedTo] }),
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
      ...(definition.byChannel && {
        templateByChannel: true,
      }),
      ...(definition.channelOverrides && { channelOverrides: true }),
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

function customizedLocales(
  rows: readonly NotificationTemplateKey[],
): readonly string[] {
  return [...new Set(rows.map((row) => row.locale))].sort();
}
function overriddenChannels(
  rows: readonly NotificationTemplateKey[],
): readonly string[] {
  return [
    ...new Set(
      rows
        .map(({ channelType }) => channelType)
        .filter((type) => type !== DEFAULT_TEMPLATE_CHANNEL),
    ),
  ];
}

function declaredTypes(
  definition: NotificationKindDefinition,
): readonly string[] {
  return definition.channelSelection === 'sender'
    ? definition.channels
    : typeof definition.channels === 'function'
      ? definition.channels().map(({ type }) => type)
      : Object.keys(definition.channels);
}

function declaredChannel(
  definition: NotificationKindDefinition,
  requested: string,
): string {
  if (!declaredTypes(definition).includes(requested))
    throw new NotificationTemplateChannelError();
  return requested;
}

/** Validate against the kind, never the enabled transports. Legacy application templates share one edition. */
function templateChannel(
  definition: NotificationKindDefinition,
  requested?: string,
): string | undefined {
  if (requested === undefined && !definition.byChannel) return undefined;
  if (requested !== undefined) declaredChannel(definition, requested);
  if (
    definition.channelOverrides ||
    (!definition.sampleText && !definition.byChannel)
  )
    return requested;
  return definition.byChannel
    ? (requested ?? declaredTypes(definition)[0])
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
      if (definition.byChannel || definition.channelOverrides)
        throw new Error(
          'Channel-specific application templates require declared channel policies or a sender allowlist.',
        );
      if (!definition.render && !definition.defaults)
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
  if (!definition.defaults && typeof definition.content !== 'function')
    throw new Error(`Notification kind "${id}" requires content().`);
  if (!definition.render && !definition.sample && !definition.sampleText)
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
