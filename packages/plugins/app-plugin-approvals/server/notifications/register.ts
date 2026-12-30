import {
  sendExtensionNotice,
  type ApprovalNotificationFact,
} from './extension-send.js';
import {
  createApprovalNotifier,
  documentUrl,
  registeredDefaults,
} from './index.js';
import { extensionValues } from './extensions.js';
import { resolveChannelType } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type {
  NotificationConfigInput,
  NotificationI18nText,
  NotificationTemplateRegistry,
  NotificationTemplateText,
  NotificationTemplateContent,
  NotificationTemplateDefinition,
} from '@nocobase/app-plugin-notification/server';
import type { NoticeChannelDisplay } from '../../shared/management-views.js';
import { databaseManagerToken } from '@nocobase/db';
import {
  approvalExtensionsToken,
  approvalNoticeExtensionsToken,
} from '../tokens.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import {
  DEFAULT_TEMPLATE_CHANNEL,
  NOTICE_CHANNEL_ORDER,
  approvalNoticeKind,
  noticeEvents,
  builtinLocales,
  builtinTemplate,
  hasBuiltinDefaults,
  noticeVariables,
  noticeVariableGroups,
  sampleNoticeAction,
  renderNotice,
  isNodeEvent,
  type NoticeEvent,
  type NoticeExtension,
  type RegisteredNoticeDefaults,
} from '../../shared/notifications/templates.js';
import { withDocumentLink } from '../../shared/notifications/defaults-v1.js';
import { createMessageRenderer } from '../../shared/notifications/render.js';
import { noticeSample } from '../../shared/notifications/samples.js';
import {
  customizedTemplateChannels,
  saveTemplate,
  templateEdition,
  templateSummary,
} from './application-templates.js';

export interface ApprovalNotificationEventDefinition {
  /** Unique event key. Extensions should use a package-specific namespace. */
  readonly event: string;
  /** Reuse this event's node eligibility, recipient field permissions and standard placeholders. */
  readonly context: NoticeEvent;
  readonly sampleValues?: (locale: string) => Readonly<Record<string, string>>;
  readonly contributor: string;
  readonly contributorLabel: NotificationTemplateText;
  readonly name: NotificationTemplateText;
  readonly trigger: NotificationTemplateText;
  readonly recipients: NotificationTemplateText;
  readonly locales: readonly string[];
  /** Additional plain-text placeholders. Standard placeholders are supplied by the recipient context. */
  readonly variables: NotificationTemplateDefinition['variables'];
  defaults(
    locale: string,
    channelType?: string,
  ): { title: string; body: string };
}

const eventNames: Record<NoticeEvent, string> = {
  todo: 'New task',
  unassigned: 'Missing assignee',
  cc: 'Copy',
  approved: 'Approved',
  rejected: 'Rejected',
  returned: 'Returned for changes',
  terminated: 'Terminated',
};

function label(key: string, defaultValue: string): NotificationI18nText {
  return { ns: PACKAGE_NAME, key, defaultValue };
}

function invalidPlaceholder(
  source: string,
  allowed: ReadonlySet<string>,
): string | undefined {
  let invalid: string | undefined;
  renderNotice(
    source,
    (name) => {
      if (!allowed.has(name)) invalid ??= '{{' + name + '}}';
      return '';
    },
    (token) => {
      invalid ??= token;
    },
  );
  return invalid;
}

export interface RegisteredApprovalNotificationEvent {
  readonly kind: string;
  notify(fact: ApprovalNotificationFact): Promise<void>;
  readonly unregister: () => void;
}

/** Register a contributor's event from its server provider. */
export async function registerApprovalNoticeEvent(
  app: AppPluginApplication,
  definition: ApprovalNotificationEventDefinition,
): Promise<RegisteredApprovalNotificationEvent> {
  if (!/^[a-zA-Z][\w-]*(\.[a-zA-Z][\w-]*)+$/.test(definition.event))
    throw new Error('Extension approval events require a namespaced key.');
  const platform = await loadNotificationPlatform();
  const registry =
    platform && app.container.has(platform.notificationTemplateRegistryToken)
      ? app.container.resolve(platform.notificationTemplateRegistryToken)
      : undefined;
  const channels = () =>
    platform ? [...configuredNoticeChannels(app, platform).keys()] : [];
  const notifier = platform && createApprovalNotifier(app, platform, channels);
  if (!definition.locales.length || !noticeEvents.includes(definition.context))
    throw new Error(
      'Approval events require a supported recipient context and at least one locale.',
    );
  const standard = new Set(noticeVariables(definition.context, []));
  const allowed = new Set(standard);
  for (const { name } of definition.variables) {
    if (
      !/^[a-zA-Z_][\w-]*\.[a-zA-Z_][\w-]*$/.test(name) ||
      (/^(values|document|applicant|actor|node|approval|action)\./.test(name) &&
        !standard.has(name))
    ) {
      throw new Error('Invalid approval notification variable: ' + name);
    }
    allowed.add(name);
  }
  const variables = definition.variables.filter(
    ({ name }) => !standard.has(name),
  );
  function localizedDefaults(channel?: string): NoticeExtension['defaults'] {
    return Object.fromEntries(
      definition.locales.map((locale) => {
        const parts = definition.defaults(locale, channel);
        for (const part of ['title', 'body'] as const) {
          const token = invalidPlaceholder(parts[part], allowed);
          if (token !== undefined)
            throw new Error(
              'Invalid placeholder ' +
                token +
                ' in ' +
                definition.event +
                ' ' +
                locale +
                ' ' +
                part +
                '.',
            );
        }
        return [locale, parts];
      }),
    );
  }
  const extension: NoticeExtension = {
    event: definition.event,
    context: definition.context,
    name: definition.name,
    trigger: definition.trigger,
    recipients: definition.recipients,
    variables,
    defaults: localizedDefaults(),
    channelDefaults: Object.fromEntries(
      (registry ? channels() : NOTICE_CHANNEL_ORDER).map((channel) => [
        channel,
        localizedDefaults(channel),
      ]),
    ),
    samples: Object.fromEntries(
      definition.locales.map((locale) => [
        locale,
        extensionValues(variables, definition.sampleValues?.(locale)),
      ]),
    ),
  };
  const release = app.container
    .resolve(approvalNoticeExtensionsToken)
    .add(extension);
  try {
    let active = true;
    const unregister =
      registry &&
      registerEvent(
        app,
        registry,
        definition,
        channels,
        platform &&
          documentUrl(app, platform.resolveNotificationTargetUrl, '123'),
        extension,
      );
    return {
      kind: approvalNoticeKind(definition.event),
      async notify(input) {
        if (!active)
          throw new Error(
            'The approval notification event has been unregistered.',
          );
        await sendExtensionNotice(app, extension, notifier, input);
      },
      unregister() {
        active = false;
        unregister?.();
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}

/** Adapt approval-owned event templates to the platform directory and its authorized settings editor. */
function registerEvent(
  app: AppPluginApplication,
  registry: NotificationTemplateRegistry,
  definition: ApprovalNotificationEventDefinition,
  channels: () => readonly string[],
  url: string | undefined,
  extension?: NoticeExtension,
  builtins?: RegisteredNoticeDefaults,
): () => void {
  const { event } = definition;
  const groupNames = {
    document: 'Approval',
    approval: 'Approval & node',
    people: 'People & action',
  };
  const variables = new Map<string, NoticeExtension['variables'][number]>();
  const extra = app.container.has(approvalExtensionsToken)
    ? (app.container
        .resolve(approvalExtensionsToken)
        .noticeFields?.(definition.event) ?? [])
    : [];
  const available = new Set([
    ...noticeVariables(definition.context, []),
    ...extra,
  ]);
  for (const { key, items } of noticeVariableGroups) {
    const group = label('admin.notice.variableGroups.' + key, groupNames[key]);
    for (const name of key === 'people' ? [...items, ...extra] : items) {
      if (!available.has(name)) continue;
      const variable = {
        name,
        group,
        description: label('admin.notice.variables.' + name, name),
        ...(name === 'document.url' ? { appendedTo: ['email'] } : {}),
      };
      variables.set(name, variable);
    }
  }
  for (const variable of definition.variables)
    variables.set(variable.name, variable);
  const allowed = new Set(variables.keys());
  const defaults = (locale: string, channel?: string) =>
    definition.defaults(locale, channel);
  const preview = (
    locale: string,
    source: NotificationTemplateContent,
    channel = 'in-app',
    options?: { readonly sharedDefault?: boolean },
  ) =>
    previewMessage(
      definition.context,
      locale,
      source,
      channel,
      url ?? 'https://app.example.test/approvals/123',
      extension,
      builtins,
      options?.sharedDefault,
    );
  const database = () =>
    app.container.resolve(databaseManagerToken).connection();
  const kind = approvalNoticeKind(event);
  const read = async (locale: string, channel?: string) => {
    const db = database();
    if (!channel) {
      return {
        ...(await templateEdition(db, event, DEFAULT_TEMPLATE_CHANNEL, locale)),
        defaults: defaults(locale, undefined),
      };
    }
    const [edition, shared] = await Promise.all([
      templateEdition(db, event, channel, locale),
      templateEdition(db, event, DEFAULT_TEMPLATE_CHANNEL, locale),
    ]);
    const builtin = defaults(locale, channel);
    const sharedBody = shared.overrides.body;
    const inheritedBody = sharedBody
      ? channel === 'email' && !sharedBody.includes('{{document.url}}')
        ? withDocumentLink(sharedBody, 'email')
        : sharedBody
      : builtin.body;
    return {
      ...edition,
      defaults: {
        title: shared.overrides.title ?? builtin.title,
        body: inheritedBody,
      },
    };
  };
  const template: Omit<
    NotificationTemplateDefinition,
    'channels' | 'channelSelection'
  > = {
    id: kind,
    contributor: definition.contributor,
    contributorLabel: definition.contributorLabel,
    category: label('noticeKinds.category', 'Approvals'),
    categoryKey: 'approvalFlows',
    name: definition.name,
    trigger: definition.trigger,
    recipients: definition.recipients,
    businessRule: label(
      'noticeKinds.businessRule',
      'Sent through the channels selected by the approval administrator.',
    ),
    languagePolicy: label(
      'noticeKinds.languagePolicy',
      'Each recipient receives the notification in their preferred language.',
    ),
    locales: [...definition.locales],
    variables: [...variables.values()],
    content: ({ data, channelType }) => {
      const message =
        channelType && Object.hasOwn(data, channelType)
          ? data[channelType]
          : undefined;
      if (
        !message ||
        typeof message !== 'object' ||
        !('title' in message) ||
        typeof message.title !== 'string' ||
        !('body' in message) ||
        typeof message.body !== 'string'
      )
        throw new Error('Missing approval notification content.');
      return { title: message.title, body: message.body };
    },
    render(locale, example, channel) {
      const source = defaults(locale, channel);
      return example === 'definition'
        ? source
        : preview(locale, source, channel);
    },
    applicationTemplate: {
      channelOverrides: channels().length > 0,
      read,
      async save(
        locale,
        parts,
        revision,
        _actor,
        channel = DEFAULT_TEMPLATE_CHANNEL,
      ) {
        for (const source of Object.values(parts)) {
          if (
            !source.trim() ||
            invalidPlaceholder(source, allowed) !== undefined
          )
            return 'invalid';
        }
        return saveTemplate(
          database(),
          event,
          channel,
          locale,
          parts,
          revision,
        );
      },
      sample: preview,
      summary: () => templateSummary(database(), event),
      customizedChannels: (locale) =>
        customizedTemplateChannels(database(), event, locale),
    },
  };

  // Contributors may register events before the notification channel providers finish booting.
  return channels().length
    ? registry.register({
        ...template,
        channelSelection: 'sender',
        get channels() {
          return channels();
        },
      })
    : registry.register({ ...template, channels: () => [] });
}

function previewMessage(
  event: NoticeEvent,
  locale: string,
  source: NotificationTemplateContent,
  channel: string,
  url: string,
  extension?: NoticeExtension,
  builtins?: RegisteredNoticeDefaults,
  sharedDefault = false,
): NotificationTemplateContent {
  const sample = noticeSample(locale);
  const templateSlot = sharedDefault ? DEFAULT_TEMPLATE_CHANNEL : channel;
  return createMessageRenderer(
    event,
    {
      approval: { key: 'leave', name: sample.approval },
      document: {
        id: '123',
        url,
        title: sample.title,
        refKey: 'L-123',
        documentNo: 'LV-0001',
        status: isNodeEvent(event) ? 'running' : event,
      },
      node: { key: 'review', name: sample.node },
      applicant: {
        nickname: 'Alex',
        username: 'alex',
        email: 'alex@example.test',
      },
      actor: { nickname: 'Sam', username: 'sam' },
      action: {
        type: extension?.event ?? sampleNoticeAction[event],
        comment: sample.comment,
      },
      values: {},
    },
    { type: 'object', properties: {} },
    () => false,
    new Map(),
    locale,
    locale,
    { [extension?.event ?? event]: { [templateSlot]: { [locale]: source } } },
    extension,
    extension?.samples[locale],
    undefined,
    builtins,
  )({}, channel);
}

function builtinEvent(
  event: NoticeEvent,
  builtins: RegisteredNoticeDefaults,
): ApprovalNotificationEventDefinition {
  return {
    event,
    context: event,
    contributor: PACKAGE_NAME,
    contributorLabel: label('noticeKinds.contributor', 'Approvals'),
    name: label('admin.notice.events.' + event, eventNames[event]),
    trigger: label('admin.notice.triggers.' + event, eventNames[event]),
    recipients: label(
      'admin.notice.recipients.' + event,
      isNodeEvent(event) ? 'Event recipients' : 'Applicant',
    ),
    locales: builtinLocales(event, builtins),
    variables: [],
    defaults: (locale, channel) => ({
      title: builtinTemplate(event, 'title', locale, locale, channel, builtins),
      body: builtinTemplate(event, 'body', locale, locale, channel, builtins),
    }),
  };
}

/** notify() selects configured message families, which may differ from provider names (e.g. SMTP). */
export function configuredNoticeChannels(
  app: AppPluginApplication,
  platform: typeof import('@nocobase/app-plugin-notification/server'),
): Map<string, NoticeChannelDisplay> {
  const registry = app.container.has(
    platform.notificationExtensionRegistryToken,
  )
    ? app.container.resolve(platform.notificationExtensionRegistryToken)
    : undefined;
  const channels =
    app.config.get<NotificationConfigInput>('notification')?.channels ?? {};
  const displays = new Map<string, NoticeChannelDisplay>();
  for (const channel of Object.values(channels)) {
    if (channel.enabled === false) continue;
    const type = resolveChannelType(channel);
    const provider =
      registry instanceof platform.NotificationRegistry
        ? (registry.channelType(type) ?? registry.provider(type))
        : undefined;
    const family = provider?.messageType ?? type;
    if (!displays.has(family))
      displays.set(family, { type, label: provider?.label });
  }
  return displays;
}

export function registerApprovalNoticeKinds(
  app: AppPluginApplication,
  registry: NotificationTemplateRegistry,
  channels: () => readonly string[],
  url: string | undefined,
): () => void {
  const releases: (() => void)[] = [];
  const builtins = registeredDefaults(app);
  try {
    const extensions = app.container.has(approvalExtensionsToken)
      ? app.container.resolve(approvalExtensionsToken).notices
      : [];
    for (const extension of extensions) {
      const {
        event,
        context,
        name,
        trigger,
        recipients,
        defaults,
        channelDefaults,
      } = extension;
      releases.push(
        registerEvent(
          app,
          registry,
          {
            ...builtinEvent(context, builtins),
            variables: extension.variables,
            event,
            name,
            trigger,
            recipients,
            locales: Object.keys(defaults),
            defaults: (locale, channel) =>
              (channel && channelDefaults?.[channel]?.[locale]) ||
              defaults[locale],
          },
          channels,
          url,
          extension,
          builtins,
        ),
      );
    }
    // An event without default texts (Pro's vacant steps without Pro) is not offered.
    for (const event of noticeEvents)
      if (hasBuiltinDefaults(event, builtins))
        releases.push(
          registerEvent(
            app,
            registry,
            builtinEvent(event, builtins),
            channels,
            url,
            undefined,
            builtins,
          ),
        );
  } catch (error) {
    for (const release of releases) release();
    throw error;
  }
  return () => {
    for (const release of releases) release();
  };
}

export async function loadNotificationPlatform(): Promise<
  typeof import('@nocobase/app-plugin-notification/server') | undefined
> {
  return await import('@nocobase/app-plugin-notification/server').catch(
    (error: unknown) => {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ERR_MODULE_NOT_FOUND' &&
        error.message.includes('@nocobase/app-plugin-notification')
      )
        return undefined;
      throw error;
    },
  );
}
