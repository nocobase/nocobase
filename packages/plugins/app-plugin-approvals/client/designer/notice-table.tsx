import { useApiClient, useClientApplication } from '@nocobase/app-client';
import { useOptionalI18nRuntime } from '@nocobase/i18n/client';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  ArrowUpRight,
  Bell,
  ChevronDown,
  Languages,
  Mail,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { Textarea } from '#components/ui/textarea';
import { useIsMobile } from '../hooks/use-mobile.js';
import { errorStatus } from '../lib/errors.js';
import { nodeName } from '../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import locales from '../locales/index.js';
import type { ApprovalFlowsResource } from '../locales/en-US.js';
import {
  localeFile,
  localeMessages,
  packageLanguages,
  readLocaleObject,
  type PackageText,
} from '../lib/package-text.js';
import {
  availableEvents,
  channelOptions,
  createMessageRenderer,
  deliveryChannels,
  eventContext,
  isNodeEvent,
  MODEL_FILE,
  modelFields,
  nodeEvents,
  noticeColumns,
  noticeLocale,
  noticeLocales,
  noticeScopes,
  noticeTemplate,
  noticeVariableGroups as groups,
  noticeVariables,
  NOTIFICATIONS_FILE,
  parseDocumentModel,
  placedNodes,
  readNoticeConfig,
  sampleNoticeAction,
  validNoticeEvents,
  type EventOverrides,
  type FieldPermissions,
  type Flow,
  type NoticeLabel,
  type NoticeOverride,
  type NoticeRule,
} from '../../shared/definition.js';
import type { ApprovalDesignerOptions } from '../../shared/management-views.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import {
  defaultNoticeRule,
  type NoticeResolver,
  type RegisteredNoticeDefaults,
  type TemplateParts,
} from '../../shared/notifications/templates.js';

/** The part of an event's notice a change sets: whether a channel sends it, or its title or body. */
export type NoticePart = 'enabled' | 'title' | 'body';

type TemplatePart = 'title' | 'body';
type FieldElement = HTMLInputElement | HTMLTextAreaElement;

type SampleWord = 'sample' | 'samplePerson' | 'sampleComment';

/** The preview's sample words in a language, which the application itself may not offer. */
async function sampleWordsIn(
  language: string,
): Promise<Partial<Record<SampleWord, string>>> {
  const loaded = (await locales[language]?.()) as
    { default: ApprovalFlowsResource } | undefined;
  return loaded?.default.admin.notice ?? {};
}

const noSeatFields = (): readonly string[] => [];
const defaultRule: NoticeResolver = (_config, event, _overrides, context) =>
  defaultNoticeRule(context ?? event);

function NoticePreview({
  eventName,
  recipientRole,
  channel,
  language,
  preview,
  samplePerson,
  sampleNodeName,
  loading,
}: {
  eventName: string;
  recipientRole: string;
  channel: string;
  language: string;
  preview: { title: string; body: string };
  samplePerson: string;
  sampleNodeName?: string;
  /** The sample words are still loading: the texts holding them are left out rather than shown in two languages. */
  loading: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const body =
    !preview.body.trim() && (channel === 'in-app' || channel === 'email')
      ? preview.title
      : preview.body;

  return (
    <div
      data-slot='notice-preview'
      className='grid gap-2.5 rounded-lg border bg-muted/40 p-3'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <strong className='text-sm font-medium'>
          {t('admin.notice.preview')}
        </strong>
        <div className='flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground'>
          <span>
            {t('admin.notice.recipientLabel', { role: recipientRole })}
          </span>
          <span aria-hidden>—</span>
          <span>{t('admin.notice.sampleData')}</span>
        </div>
      </div>

      <div
        data-preview-channel={channel}
        aria-busy={loading}
        className='overflow-hidden rounded-lg border bg-background'
      >
        <div
          className={cn(
            'grid gap-1 border-b px-3.5 py-2.5',
            channel === 'email' && 'bg-muted/25',
          )}
        >
          <div className='flex items-baseline justify-between gap-2'>
            {loading ? (
              <Skeleton className='my-0.5 h-4 w-48 max-w-full' />
            ) : (
              <strong className='min-w-0 text-sm leading-5 font-semibold break-words'>
                {preview.title}
              </strong>
            )}
            <span className='shrink-0 text-xs leading-4 text-muted-foreground'>
              {channel === 'in-app' ? t('admin.notice.justNow') : language}
            </span>
          </div>
          <div className='truncate text-xs leading-4 text-muted-foreground'>
            {channel !== 'email' ? (
              <>
                {eventName}
                {sampleNodeName
                  ? `${t('center.flow.separator')}${t('admin.notice.sampleNode', { node: sampleNodeName })}`
                  : ''}
              </>
            ) : (
              <>
                <span>{t('admin.notice.recipient')}: </span>
                {loading ? (
                  <Skeleton className='inline-block h-3 w-32 align-middle' />
                ) : (
                  <span className='text-foreground/85'>
                    {`${samplePerson} <alex@example.test>`}
                  </span>
                )}
                <span> ({recipientRole})</span>
              </>
            )}
          </div>
        </div>

        <div className='px-3.5 py-3'>
          {loading ? (
            <div className='min-h-12 pt-1'>
              <Skeleton className='h-4 w-3/4' />
            </div>
          ) : (
            <p className='max-h-48 min-h-12 overflow-y-auto text-sm leading-6 break-words whitespace-pre-wrap'>
              {body}
            </p>
          )}
        </div>

        {(channel === 'in-app' || channel === 'email') && (
          <div className='flex items-center justify-between gap-2 border-t px-3.5 py-2 text-xs leading-4 text-muted-foreground'>
            {channel === 'in-app' ? (
              <>
                <span className='truncate'>
                  {t('admin.notice.sampleRef', { ref: 'A-123' })}
                </span>
                <span className='inline-flex shrink-0 items-center gap-0.5 font-medium text-primary'>
                  {t('admin.notice.openDocument')}
                  <ArrowUpRight aria-hidden className='size-3' />
                </span>
              </>
            ) : (
              <>
                <span className='shrink-0'>
                  {t('admin.notice.plainTextEmail')}
                </span>
                <span className='truncate text-right'>
                  {t('admin.notice.emailChannelNote')}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** What a change of an event's notice names; the designer turns it into the new `notifications.json` or `flow.json`. */
export interface NoticeChange {
  readonly event: string;
  readonly part: NoticePart;
  readonly value: boolean | string | undefined;
  readonly language: string;
  readonly channel: string;
}

/** Copies the event's own title and body in `language` from the shown channel to `channel`. */
export interface NoticeCopy {
  readonly event: string;
  readonly language: string;
  readonly channel: string;
  readonly own: TemplateParts;
}

/** How the Approvals Pro designer changes the notices; without it the table only shows them. */
export interface NoticeTableEditor {
  readonly change: (change: NoticeChange) => void;
  readonly copy: (copy: NoticeCopy) => void;
  /** A collection field's title, for the variables offered while writing a template. */
  readonly fieldTitle?: (name: string) => string | undefined;
}

export interface NoticeTableProps {
  readonly approvalKey: string;
  readonly approvalName: string;
  readonly versionNo: number;
  readonly files: Readonly<Record<string, string>>;
  readonly flow: Flow | undefined;
  /** The interface's language, the template shown first. */
  readonly language: string;
  readonly text: PackageText;
  readonly permissions: FieldPermissions | undefined;
  /** The designer options with the application's templates and notice extensions; without them, the built-in ones. */
  readonly options?: Pick<
    UseQueryResult<ApprovalDesignerOptions>,
    'data' | 'isError' | 'refetch'
  >;
  /** A step's own notices, in its panel; the approval's otherwise. */
  readonly node?: { readonly key: string; readonly type: string };
  /** The events listed, when not every built-in one is sent. */
  readonly events?: readonly string[];
  /**
   * How `notifications.json` and the steps' own settings choose the channels and templates. Without it, as in the
   * community engine, every event goes through its default channels with the application's or built-in templates.
   */
  readonly rules?: NoticeResolver;
  /** The variables a seat adds to an event, such as who delegated a task. */
  readonly seatFields?: (event: string) => readonly string[];
  /** Built-in default templates registered by an extension such as Approvals Pro. */
  readonly builtins?: RegisteredNoticeDefaults;
  /** Extension translation namespace (such as Approvals Pro) for extension events and seat variables. */
  readonly extraNamespace?: string;
  /** Where a package file opens, linked from a locale that cannot be read. */
  readonly fileLink?: (file: string) => string;
  /** Where a step's own notices of an event open, linked from the approval's row. */
  readonly nodeLink?: (node: string, event: string) => string;
  readonly editor?: NoticeTableEditor;
}

/**
 * The notices of an approval or a step, as the Approvals Pro designer's Notifications tab shows them: who is told of
 * which event through which channels, and, opened, each channel's title and body with a preview. The community version
 * page shows it as it is; the designer passes an `editor` to change it.
 */
export function NoticeTable({
  approvalKey,
  approvalName,
  versionNo,
  files,
  flow,
  language: language0,
  text,
  permissions,
  options: optionsQuery,
  node: panelNode,
  events: shownEvents,
  rules,
  seatFields = noSeatFields,
  builtins,
  extraNamespace,
  fileLink,
  nodeLink,
  editor,
}: NoticeTableProps): ReactElement {
  // Applicant result notifications belong to the flow, including when edited from its start panel.
  const node = panelNode?.type === 'start' ? undefined : panelNode;
  const canDesign = Boolean(editor);
  const options = optionsQuery?.data;
  const resolveRule = rules ?? defaultRule;
  const api = useApiClient();
  const runtime = useOptionalI18nRuntime();
  const { services } = useClientApplication();
  const catalog = useQuery({
    queryKey: ['approvalFlows', 'noticeChannelCatalog'],
    queryFn: async () => {
      try {
        const { data } = await api.request<{
          data: { channelTypes: string[] };
        }>({
          path: 'notifications/preferences',
        });
        const displays: { type: string; title: NoticeLabel }[] = [];
        if (
          runtime?.registry.hasNamespace('@nocobase/app-plugin-notification')
        ) {
          const { notificationChannelTypesToken } =
            await import('@nocobase/app-plugin-notification/client');
          if (services.has(notificationChannelTypesToken)) {
            for (const display of services
              .resolve(notificationChannelTypesToken)
              .list())
              displays.push({ type: display.type, title: display.title });
          }
        }
        return { types: data.channelTypes, displays };
      } catch (error) {
        if (errorStatus(error) === 404) return { types: [], displays: [] };
        throw error;
      }
    },
  });
  const { t } = useApprovalFlowsTranslation();
  const mobile = useIsMobile();
  const navigate = useNavigate();
  const [search, setSearch] = useSearchParams();
  const { key: locationKey } = useLocation();
  const targetPart = search.get('part');
  const token = search.get('token');
  const fieldRefs = useRef<Partial<Record<TemplatePart, FieldElement | null>>>(
    {},
  );
  const selectionRef = useRef<
    Partial<Record<TemplatePart, { start: number; end: number }>>
  >({});
  const fallback = runtime?.getDefaultLocale() ?? 'en-US';
  const messages = new Map(
    packageLanguages(files).map((lang) => [
      lang,
      localeMessages(files[localeFile(lang)]),
    ]),
  );
  const extensions = options?.noticeExtensions ?? [];
  const languages = [
    ...new Set([
      language0,
      fallback,
      ...(runtime?.getLocales() ?? []),
      ...messages.keys(),
      ...extensions.flatMap((e) => Object.keys(e.defaults)),
    ]),
  ];
  const language =
    languages.find((lang) => lang === search.get('language')) ?? language0;
  const languageFile = localeFile(language);
  // The preview reads as its recipient does: the sample words are in the template's language, not the interface's.
  // Placeholder data counts as loading, as the application's queries keep the data of the key before: another language's words.
  const sampleLanguage = noticeLocale(noticeLocales, language, fallback);
  const {
    data: sampleWords,
    isPending,
    isPlaceholderData,
  } = useQuery({
    queryKey: ['approvalFlows', 'noticeSampleWords', sampleLanguage],
    queryFn: () => sampleWordsIn(sampleLanguage),
    enabled: sampleLanguage !== language0,
    staleTime: Infinity,
  });
  const sampleLoading =
    sampleLanguage !== language0 && (isPending || isPlaceholderData);
  // A word the language lacks, or whose load failed, is in the interface's language.
  const sampleText = (key: SampleWord): string =>
    (sampleLanguage !== language0 && sampleWords?.[key]) ||
    t(`admin.notice.${key}`);
  const invalidLocale = !readLocaleObject(files[languageFile]);
  const parsed = readNoticeConfig(files[NOTIFICATIONS_FILE]);
  // Without its own rules the engine reads neither the version's file nor the steps' settings.
  const config = rules ? (parsed ?? {}) : {};
  const noticeVariableGroups = groups.map((group) =>
    group.key === 'people'
      ? { ...group, items: [...group.items, ...seatFields('todo')] }
      : group,
  );
  const KNOWN_VARIABLES = new Set(noticeVariableGroups.flatMap((g) => g.items));
  const nodes = [...placedNodes(flow?.nodes ?? [])].map((p) => p.node);
  const overrides: EventOverrides | undefined =
    node && rules
      ? nodes.find((n) => n.key === node.key)?.notifications
      : undefined;

  const events = availableEvents(extensions, panelNode?.type).filter(
    (event) => !shownEvents || shownEvents.includes(event),
  );
  const label = (value: NoticeLabel) =>
    typeof value === 'string'
      ? value
      : t(value.key, { ns: value.ns, defaultValue: value.defaultValue });
  const noticeText = (key: string): string =>
    extraNamespace &&
    !runtime?.i18n.exists(key, { ns: PACKAGE_NAME }) &&
    runtime?.i18n.exists(key, { ns: extraNamespace })
      ? t(key, { ns: extraNamespace })
      : t(key);
  const eventLabel = (
    event: string,
    part: 'name' | 'trigger' | 'recipients',
  ) => {
    const extension = extensions.find((e) => e.event === event);
    return extension
      ? label(extension[part])
      : noticeText(
          'admin.notice.' +
            { name: 'events', trigger: 'triggers', recipients: 'recipients' }[
              part
            ] +
            '.' +
            event,
        );
  };
  const selected = events.find((e) => e === search.get('event'));
  const types = catalog.data?.types ?? [];
  const requested = search.get('channel');
  const channel =
    types.find((type) => type === requested) ?? types[0] ?? 'in-app';
  const setChannel = (type: string) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        next.set('channel', type);
        next.delete('part');
        next.delete('token');
        return next;
      },
      { replace: true },
    );
  const channelLabel = (type: string) => {
    const provider = options?.noticeChannelDisplays?.[type];
    const title = catalog.data?.displays.find(
      (display) => display.type === (provider?.type ?? type),
    )?.title;
    if (title) return label(title);
    const systemKey = 'channelTypes.' + type;
    const ns = '@nocobase/app-plugin-notification';
    return runtime?.i18n.exists(systemKey, { ns })
      ? t(systemKey, { ns })
      : provider?.label
        ? label(provider.label)
        : // A type nobody names reads as a phrase rather than a key: `fax-relay` becomes "Fax relay".
          type.charAt(0).toUpperCase() + type.slice(1).replaceAll('-', ' ');
  };
  const [templateDraft, setTemplateDraft] = useState<Record<string, string>>(
    {},
  );
  const activeRow = useRef<HTMLTableRowElement>(null);
  const activeItem = useRef<HTMLLIElement>(null);
  const draftKey = (part: TemplatePart) =>
    `${versionNo}:${node?.key ?? ''}:${selected ?? ''}:${channel}:${language}:${part}`;

  useEffect(() => {
    if (selected)
      (activeRow.current ?? activeItem.current)?.scrollIntoView?.({
        block: 'nearest',
      });
    selectionRef.current = {};
  }, [selected, channel, language, versionNo, node?.key, catalog.data]);

  useEffect(() => {
    if (targetPart !== 'title' && targetPart !== 'body') return;
    const input = fieldRefs.current[targetPart];
    if (!input) return;
    input.focus();
    const start = token ? input.value.indexOf(token) : -1;
    if (start >= 0 && token)
      input.setSelectionRange(start, start + token.length);
  }, [
    targetPart,
    token,
    language,
    selected,
    versionNo,
    node?.key,
    locationKey,
    options,
    catalog.data,
  ]);

  const setEvent = (event: string) =>
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('part');
        next.delete('token');
        if (event === selected) next.delete('event');
        else next.set('event', event);
        return next;
      },
      { replace: true },
    );

  const model = parseDocumentModel(files[MODEL_FILE]);

  const edit = (
    event: string,
    part: NoticePart,
    value: boolean | string | undefined,
    type = channel,
  ) => {
    if (!canDesign) return;
    editor?.change({ event, part, value, language, channel: type });
  };

  const recordSelection = (part: TemplatePart, el: FieldElement) => {
    if (el.selectionStart === null || el.selectionEnd === null) return;
    selectionRef.current[part] = {
      start: el.selectionStart,
      end: el.selectionEnd,
    };
  };

  const clearTemplateDraft = (part: TemplatePart) => {
    const key = draftKey(part);
    setTemplateDraft((current) => {
      if (current[key] === undefined) return current;
      const copy = { ...current };
      delete copy[key];
      return copy;
    });
  };

  const handleTextChange = (
    part: TemplatePart,
    next: string,
    hasOwn: boolean,
  ) => {
    const key = draftKey(part);
    if (!next.trim()) {
      setTemplateDraft((current) => ({ ...current, [key]: next }));
      if (hasOwn && selected) edit(selected, part, '');
      return;
    }
    clearTemplateDraft(part);
    if (selected) edit(selected, part, next);
  };

  const insertVariable = (
    part: TemplatePart,
    currentValue: string,
    variable: string,
    hasOwn: boolean,
  ) => {
    const snippet = `{{${variable}}}`;
    const saved = selectionRef.current[part];
    const start = saved
      ? Math.min(saved.start, currentValue.length)
      : currentValue.length;
    const end = saved
      ? Math.min(saved.end, currentValue.length)
      : currentValue.length;
    const next =
      currentValue.slice(0, start) + snippet + currentValue.slice(end);
    const caret = start + snippet.length;
    selectionRef.current[part] = { start: caret, end: caret };
    handleTextChange(part, next, hasOwn);
    queueMicrotask(() => {
      const el = fieldRefs.current[part];
      if (!el) return;
      el.focus();
      el.setSelectionRange(caret, caret);
    });
  };

  function details(
    event: string,
    effectiveRule: NoticeRule,
    overrides: NoticeOverride,
  ) {
    const own = channelOptions(overrides, channel);
    const rule = effectiveRule.byChannel[channel] ?? {};
    const extension = extensions.find((e) => e.event === event);
    const basis = eventContext(event, extensions);
    // A muted channel still needs a representative step for its sample placeholders.
    const eligible = nodes.filter((n) => nodeEvents(n.type).includes(basis));
    const previewNode = node
      ? nodes.find((n) => n.key === node.key)
      : (eligible.find((n) =>
          resolveRule(config, event, n.notifications, basis).channels.includes(
            channel,
          ),
        ) ?? eligible[0]);
    const scopes = (part: TemplatePart) =>
      node
        ? [node.key]
        : noticeScopes(
            config,
            event,
            part,
            channel,
            undefined,
            nodes,
            basis,
            resolveRule,
          );
    const columns = (part: TemplatePart) =>
      scopes(part).map((key) => noticeColumns(basis, key, nodes));
    const access = { title: columns('title'), body: columns('body') };
    const visible = (field: string, part: TemplatePart) =>
      access[part].length > 0 &&
      access[part].every((group) =>
        group.some(
          (column) =>
            (permissions?.fields[field]?.[column] ?? 'hide') !== 'hide',
        ),
      );
    const fields = modelFields(model).filter(({ name }) => {
      const type = model?.properties[name]?.type;
      if (type === undefined) return true;
      const types = typeof type === 'string' ? [type] : type;
      return types.some((t) =>
        ['string', 'integer', 'number', 'boolean'].includes(t),
      );
    });
    const sample = Object.fromEntries(
      fields
        .filter((f) => visible(f.name, 'title') || visible(f.name, 'body'))
        .map((f) => [
          f.name,
          f.values?.[0] ??
            (f.type === 'boolean'
              ? true
              : ['integer', 'number', 'decimal'].includes(f.type)
                ? 1234.5
                : f.type === 'date' || f.type === 'datetime'
                  ? '2026-01-15'
                  : sampleText('sample')),
        ]),
    );
    const person = {
      nickname: sampleText('samplePerson'),
      username: 'alex',
    };
    const templates = options?.noticeTemplates;
    const source = (part: TemplatePart) =>
      noticeTemplate(
        basis,
        part,
        rule[part],
        messages,
        language,
        fallback,
        templates,
        extension,
        channel,
        builtins,
      );
    const preview =
      model &&
      createMessageRenderer(
        basis,
        {
          document: {
            id: '123',
            url:
              options?.noticeDocumentUrl ??
              'https://app.example.test/approvals/123',
            refKey: 'A-123',
            documentNo: 'A-0001',
            title: sampleText('sample'),
            status: isNodeEvent(basis) ? 'running' : basis,
          },
          approval: {
            key: approvalKey,
            name: approvalName,
          },
          node: previewNode
            ? {
                key: previewNode.key,
                name: previewNode.name ?? 'node.' + previewNode.key,
              }
            : undefined,
          applicant: isNodeEvent(basis)
            ? { nickname: person.nickname }
            : { ...person, email: 'alex@example.test' },
          actor: { nickname: person.nickname },
          action: {
            type: extension?.event ?? sampleNoticeAction[basis],
            comment: sampleText('sampleComment'),
          },
          values: sample,
        },
        model,
        visible,
        messages,
        language,
        fallback,
        templates,
        extension,
        extension
          ? extension.samples[
              noticeLocale(Object.keys(extension.defaults), language, fallback)
            ]
          : Object.fromEntries(
              seatFields(basis)
                .filter((field) =>
                  (['title', 'body'] as const).some((part) =>
                    source(part).includes(field),
                  ),
                )
                .map((field) => [field, person.nickname]),
            ),
        undefined,
        builtins,
      )(rule, channel);
    const application =
      templates?.[event]?.[channel]?.[
        noticeLocale(
          extension ? Object.keys(extension.defaults) : noticeLocales,
          language,
          fallback,
        )
      ];
    const sampleNodeName =
      isNodeEvent(basis) && previewNode
        ? nodeName(t, previewNode, text)
        : undefined;
    return (
      <div
        className={cn(
          'grid gap-4',
          !panelNode &&
            !mobile &&
            'lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:items-start lg:gap-6',
        )}
      >
        <div className='col-span-full flex flex-wrap items-center justify-between gap-2'>
          {types.length > 0 && (
            <Tabs
              value={channel}
              onValueChange={(next: unknown) => {
                if (typeof next === 'string') setChannel(next);
              }}
              className='gap-0'
            >
              <TabsList
                aria-label={t('admin.notice.channels')}
                className='h-auto flex-wrap group-data-horizontal/tabs:h-auto'
              >
                {types.map((type) => (
                  <TabsTrigger
                    key={type}
                    value={type}
                    className='px-2.5 text-xs'
                  >
                    {type === 'email' ? (
                      <Mail aria-hidden className='size-3.5' />
                    ) : (
                      <Bell aria-hidden className='size-3.5' />
                    )}
                    {channelLabel(type)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
          {canDesign &&
            !invalidLocale &&
            types.length > 1 &&
            (own.title || own.body) && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button type='button' variant='outline' size='xs' />}
                >
                  {t('admin.notice.copyTo')}
                  <ChevronDown aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  {types
                    .filter((type) => type !== channel)
                    .map((type) => (
                      <DropdownMenuItem
                        key={type}
                        onClick={() => {
                          editor?.copy({
                            event,
                            language,
                            channel: type,
                            own,
                          });
                          setChannel(type);
                        }}
                      >
                        {channelLabel(type)}
                      </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
        </div>
        <div className='grid min-w-0 gap-3.5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h3 className='text-sm font-medium'>
              {t('admin.notice.template')}
            </h3>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant='ghost'
                    size='xs'
                    className='gap-1.5 text-muted-foreground hover:text-foreground'
                    aria-label={t('admin.notice.language')}
                    title={`${t('admin.notice.language')}: ${language}`}
                  />
                }
              >
                <Languages aria-hidden />
                <span>{language}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                <DropdownMenuRadioGroup
                  value={language}
                  onValueChange={(lang: string) =>
                    setSearch(
                      (current) => {
                        const next = new URLSearchParams(current);
                        next.set('language', lang);
                        next.delete('part');
                        next.delete('token');
                        return next;
                      },
                      { replace: true },
                    )
                  }
                >
                  {languages.map((lang) => (
                    <DropdownMenuRadioItem key={lang} value={lang}>
                      {lang}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {invalidLocale && (
            <p role='alert' className='text-sm'>
              {fileLink ? (
                <Link
                  className='text-primary underline'
                  to={fileLink(languageFile)}
                >
                  {t('admin.notice.invalid', { file: languageFile })}
                </Link>
              ) : (
                t('admin.notice.invalid', { file: languageFile })
              )}
            </p>
          )}
          {(['title', 'body'] as const).map((part) => {
            const inheritedKey = node
              ? channelOptions(config.events?.[event], channel)[part]
              : undefined;
            const inherited = noticeTemplate(
              basis,
              part,
              inheritedKey,
              messages,
              language,
              fallback,
              options?.noticeTemplates,
              extension,
              channel,
              builtins,
            );
            const effective = source(part);
            const hasOwn = Boolean(own[part]);
            // A custom text written in another language reaches this language's readers as it is (`translation`),
            // whether this level wrote it or inherits it from the approval.
            const key = rule[part];
            const textIn = (lang: string) => {
              const text = key ? messages.get(lang)?.[key] : '';
              return typeof text === 'string' && text.trim() !== '';
            };
            const translatedFrom =
              key && !textIn(language)
                ? [fallback, ...[...messages.keys()].sort()].find(textIn)
                : undefined;
            const resolved = own[part]
              ? messages.get(language)?.[own[part]] || effective
              : effective;
            const value = templateDraft[draftKey(part)] ?? resolved;
            const id = 'approval-notice-' + event + '-' + part;
            const customizing =
              hasOwn || templateDraft[draftKey(part)] !== undefined;
            const editable = canDesign && !invalidLocale && customizing;
            const invalid =
              part === targetPart && token && value.includes(token)
                ? true
                : undefined;
            const variables = editable
              ? [
                  ...seatFields(basis),
                  ...noticeVariables(
                    basis,
                    fields
                      .filter((f) => visible(f.name, part))
                      .map((f) => f.name),
                  ),
                ]
              : [];
            const variableSet = new Set(variables);
            const fieldTitle = (name: string) => {
              const fromDesigner = editor?.fieldTitle?.(name);
              if (fromDesigner) return text(fromDesigner);
              const fromModel = fields.find((f) => f.name === name)?.title;
              return fromModel ? text(fromModel) : name;
            };
            const variableLabel = (v: string) => {
              if (v.startsWith('values.')) return fieldTitle(v.slice(7));
              return KNOWN_VARIABLES.has(v)
                ? noticeText(`admin.notice.variables.${v}`)
                : label(
                    extension?.variables.find((item) => item.name === v)
                      ?.description ?? v,
                  );
            };
            const extensionVariables =
              extension?.variables.filter(
                (v) => !KNOWN_VARIABLES.has(v.name),
              ) ?? [];
            const groupedVariables = [
              {
                key: 'extension',
                label: eventLabel(event, 'name'),
                items: extensionVariables.map((v) => v.name),
              },
              ...noticeVariableGroups.map((group) => ({
                key: group.key,
                label: t(`admin.notice.variableGroups.${group.key}`),
                items: group.items.filter((v) => variableSet.has(v)),
              })),
              {
                key: 'fields',
                label: t('admin.notice.variableGroups.fields'),
                items: variables.filter((v) => v.startsWith('values.')),
              },
            ].filter((group) => group.items.length > 0);

            return (
              <div key={part} data-notice-part={part} className='grid gap-1.5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <div className='flex items-center gap-2'>
                    <Label htmlFor={id}>{t('admin.notice.' + part)}</Label>
                    <Badge
                      variant='secondary'
                      className={cn(
                        'text-xs',
                        hasOwn
                          ? 'font-medium text-foreground/80'
                          : 'text-muted-foreground',
                      )}
                    >
                      {t(
                        customizing
                          ? 'admin.notice.customTemplate'
                          : inheritedKey
                            ? 'admin.notice.approvalTemplate'
                            : application?.[part]
                              ? 'admin.notice.pluginTemplate'
                              : 'admin.notice.builtin',
                      )}
                    </Badge>
                  </div>
                  {canDesign && !invalidLocale && (
                    <div className='flex items-center gap-1'>
                      {customizing ? (
                        <Button
                          size='xs'
                          variant='ghost'
                          type='button'
                          className='text-muted-foreground hover:text-foreground'
                          onClick={() => {
                            clearTemplateDraft(part);
                            delete selectionRef.current[part];
                            if (hasOwn) edit(event, part, undefined);
                          }}
                        >
                          <RotateCcw aria-hidden className='size-3' />
                          {t('admin.notice.restoreDefault')}
                        </Button>
                      ) : (
                        <Button
                          size='xs'
                          variant='outline'
                          type='button'
                          onClick={() => {
                            setTemplateDraft((current) => ({
                              ...current,
                              [draftKey(part)]: resolved,
                            }));
                            fieldRefs.current[part]?.focus();
                          }}
                        >
                          {t('admin.notice.customize')}
                        </Button>
                      )}
                      {variables.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                size='xs'
                                variant='outline'
                                type='button'
                              />
                            }
                          >
                            <Plus aria-hidden />
                            {t('admin.notice.variable')}
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align='end'
                            className='max-h-72 w-auto min-w-64'
                          >
                            {groupedVariables.map((group, index) => (
                              <Fragment key={group.key}>
                                {index > 0 && <DropdownMenuSeparator />}
                                <DropdownMenuGroup>
                                  <DropdownMenuLabel>
                                    {group.label}
                                  </DropdownMenuLabel>
                                  {group.items.map((v) => (
                                    <DropdownMenuItem
                                      key={v}
                                      className='justify-between gap-4'
                                      onClick={() =>
                                        insertVariable(part, value, v, hasOwn)
                                      }
                                    >
                                      <span className='truncate'>
                                        {variableLabel(v)}
                                      </span>
                                      <span className='shrink-0 font-mono text-xs text-muted-foreground'>
                                        {v}
                                      </span>
                                    </DropdownMenuItem>
                                  ))}
                                </DropdownMenuGroup>
                              </Fragment>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  )}
                </div>
                {part === 'title' ? (
                  <Input
                    id={id}
                    ref={(el) => {
                      fieldRefs.current.title = el;
                    }}
                    aria-invalid={invalid}
                    placeholder={inherited}
                    className={cn(
                      !editable && 'bg-muted/40 text-muted-foreground',
                    )}
                    value={value}
                    readOnly={!editable}
                    onSelect={(e) => recordSelection('title', e.currentTarget)}
                    onKeyUp={(e) => recordSelection('title', e.currentTarget)}
                    onBlur={(e) => {
                      recordSelection('title', e.currentTarget);
                    }}
                    onChange={(e) => {
                      recordSelection('title', e.currentTarget);
                      handleTextChange('title', e.target.value, hasOwn);
                    }}
                  />
                ) : (
                  <Textarea
                    id={id}
                    ref={(el) => {
                      fieldRefs.current.body = el;
                    }}
                    aria-invalid={invalid}
                    placeholder={inherited}
                    className={cn(
                      !editable && 'bg-muted/40 text-muted-foreground',
                    )}
                    rows={3}
                    value={value}
                    readOnly={!editable}
                    onSelect={(e) => recordSelection('body', e.currentTarget)}
                    onKeyUp={(e) => recordSelection('body', e.currentTarget)}
                    onBlur={(e) => {
                      recordSelection('body', e.currentTarget);
                    }}
                    onChange={(e) => {
                      recordSelection('body', e.currentTarget);
                      handleTextChange('body', e.target.value, hasOwn);
                    }}
                  />
                )}
                {translatedFrom && (
                  <p className='text-xs text-(--status-warning)'>
                    {t('admin.notice.missingTranslation', {
                      language,
                      source: translatedFrom,
                    })}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {preview && (
          <div className={cn('min-w-0', !panelNode && 'lg:sticky lg:top-4')}>
            <NoticePreview
              eventName={eventLabel(event, 'name')}
              recipientRole={eventLabel(event, 'recipients')}
              channel={channel}
              language={language}
              preview={preview}
              samplePerson={person.nickname}
              loading={sampleLoading}
              sampleNodeName={sampleNodeName}
            />
            {channel === 'email' && !options?.noticeDocumentUrl && (
              <p className='mt-2 text-xs text-muted-foreground'>
                {t('admin.notice.originHint')}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  if (optionsQuery?.isError || catalog.isError)
    return (
      <div role='alert'>
        {t('admin.notice.loadFailed')}{' '}
        <Button
          variant='outline'
          onClick={() => {
            if (optionsQuery?.isError) void optionsQuery.refetch();
            if (catalog.isError) void catalog.refetch();
          }}
        >
          {t('center.list.retry')}
        </Button>
      </div>
    );
  if ((optionsQuery && !optionsQuery.data) || !catalog.data)
    return (
      <div
        role='status'
        className='flex items-center gap-2 py-6 text-sm text-muted-foreground'
      >
        <Spinner aria-hidden />
        <span>{t('status.loading')}</span>
      </div>
    );
  if (
    (rules && !parsed) ||
    (overrides !== undefined && !validNoticeEvents(overrides))
  )
    return (
      <p>
        {t('admin.notice.invalid', {
          file: parsed ? 'flow.json' : NOTIFICATIONS_FILE,
        })}
      </p>
    );
  // Base UI marks a disabled checkbox with data-disabled rather than :disabled.
  const frozenBox = 'data-disabled:cursor-not-allowed data-disabled:opacity-50';
  const rows = events.map((event) => {
    const basis = eventContext(event, extensions);
    const rule = resolveRule(config, event, overrides, basis);
    const own = (node ? overrides?.[event] : config.events?.[event]) ?? {};
    const channels = deliveryChannels(rule, types);
    return {
      event,
      basis,
      rule,
      own,
      channels,
      name: eventLabel(event, 'name'),
      recipient: eventLabel(event, 'recipients'),
      open: selected === event,
      custom:
        Boolean(node) &&
        (own === false ||
          Object.keys(own).some(
            (type) => channelOptions(own, type).enabled !== undefined,
          )),
      // Nodes that change this event, linked from the approval-wide row.
      customized: node
        ? []
        : nodes.filter((n) => {
            const entries: EventOverrides | undefined = n.notifications;
            return (
              nodeEvents(n.type).includes(basis) &&
              entries?.[event] !== undefined
            );
          }),
    };
  });
  type Row = (typeof rows)[number];

  const toggle = (row: Row, type: string, checked: boolean) =>
    edit(row.event, 'enabled', checked, type);
  const expand = (row: Row) => ({
    onClick: ({ target }: { target: EventTarget }) => {
      if (
        target instanceof Element &&
        !target.closest(
          'button, input, label, a[href], [role="radio"], [role="checkbox"], [role="menu"]',
        )
      )
        setEvent(row.event);
    },
  });
  const eventButton = (row: Row) => (
    <Button
      type='button'
      variant='ghost'
      size='sm'
      className='-ms-1.5 h-auto px-1.5 py-0.5 text-start whitespace-normal aria-expanded:bg-transparent hover:bg-muted'
      aria-expanded={row.open}
      aria-controls={row.open ? 'notice-details-' + row.event : undefined}
      onClick={() => setEvent(row.event)}
    >
      {row.name}
    </Button>
  );
  /** The event's name and what follows it, beside the expand chevron so every line starts at the same edge. */
  const eventSummary = (row: Row, children: ReactElement) => (
    <div className='flex items-start gap-1'>
      <ChevronDown
        aria-hidden
        className={cn(
          'mt-1.5 size-3.5 shrink-0 text-muted-foreground transition-transform',
          !row.open && '-rotate-90',
        )}
      />
      <div className='grid min-w-0 flex-1 gap-1'>{children}</div>
    </div>
  );
  const customizedLink = (row: Row) => {
    if (!row.customized.length || !nodeLink) return null;
    const linkText = t('admin.notice.nodeOverrides', {
      count: row.customized.length,
    });
    const target = (n: { key: string }) => nodeLink(n.key, row.event);
    const className =
      'inline-flex items-center gap-0.5 text-xs font-medium text-primary underline-offset-2 hover:underline';
    const [only] = row.customized;
    return only && row.customized.length === 1 ? (
      <Link className={className} to={target(only)}>
        {linkText}
        <ArrowUpRight aria-hidden className='size-3' />
      </Link>
    ) : (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<button type='button' className={className} />}
        >
          {linkText}
          <ChevronDown aria-hidden className='size-3' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='start'>
          {row.customized.map((n) => (
            <DropdownMenuItem
              key={n.key}
              onClick={() => void navigate(target(n))}
            >
              {nodeName(t, n, text)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  const source = (row: Row) =>
    t(
      Object.values(row.own || {}).some(
        (v) => typeof v === 'object' && (v.title || v.body),
      )
        ? node
          ? 'admin.notice.sourceNode'
          : 'admin.notice.sourceApproval'
        : node &&
            Object.values(row.rule.byChannel).some((v) => v.title || v.body)
          ? 'admin.notice.sourceApproval'
          : 'admin.notice.sourceApplication',
    );
  /** Channels as a row of toggles for cards and node panels; unavailable types stay stored but are not shown. */
  const channelTags = (row: Row) =>
    types.length ? (
      <div
        role='group'
        aria-label={
          row.name + t('center.flow.separator') + t('admin.notice.channels')
        }
        className='flex flex-wrap gap-x-4 gap-y-2'
      >
        {types.map((type) => (
          <Label
            key={type}
            className={cn('gap-1.5 font-normal', canDesign && 'cursor-pointer')}
          >
            <Checkbox
              className={frozenBox}
              checked={row.rule.channels.includes(type)}
              disabled={!canDesign}
              onCheckedChange={(checked) => toggle(row, type, checked)}
            />
            {channelLabel(type)}
          </Label>
        ))}
      </div>
    ) : (
      <span className='text-xs text-muted-foreground'>
        {t('admin.notice.noChannels')}
      </span>
    );
  /** A node's channels; a note appears only when they differ from what the approval would send. */
  const nodeDelivery = (row: Row) => (
    <div className='grid gap-1.5'>
      {channelTags(row)}
      {row.custom && (
        <p className='flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground'>
          <span>{t('admin.notice.nodeChannels')}</span>
          {canDesign && (
            <Button
              type='button'
              variant='link'
              size='xs'
              className='h-auto px-0'
              onClick={() => edit(row.event, 'enabled', undefined)}
            >
              <RotateCcw aria-hidden className='size-3' />
              {t('admin.notice.useApprovalChannels')}
            </Button>
          )}
        </p>
      )}
    </div>
  );
  const detailsOf = (row: Row) => details(row.event, row.rule, row.own);

  if (mobile || panelNode)
    return (
      <ul aria-label={t('admin.notice.heading')} className='grid gap-2.5'>
        {rows.map((row) => (
          <li
            key={row.event}
            ref={row.open ? activeItem : undefined}
            data-notice-event={row.event}
            data-sent={row.channels.length > 0}
            className='grid gap-2.5 rounded-lg border p-3'
          >
            {/* Only the summary toggles the card, so clicks in the expanded editor keep it open. */}
            <div className='cursor-pointer' {...expand(row)}>
              {eventSummary(
                row,
                <>
                  <div
                    className={cn(
                      'grid gap-1',
                      !row.channels.length && 'opacity-60',
                    )}
                  >
                    {/* The title bar names the event and whom it goes to; the line below says when it is sent. */}
                    <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                      {eventButton(row)}
                      <Badge
                        variant='secondary'
                        className='font-normal'
                        title={t('admin.notice.recipientLabel', {
                          role: row.recipient,
                        })}
                      >
                        {row.recipient}
                      </Badge>
                      {customizedLink(row)}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      {eventLabel(row.event, 'trigger')}
                    </p>
                  </div>
                  <div className='pt-1.5'>
                    {node ? nodeDelivery(row) : channelTags(row)}
                  </div>
                </>,
              )}
            </div>
            {row.open && (
              <div id={'notice-details-' + row.event} className='border-t pt-3'>
                {detailsOf(row)}
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  return (
    <Table aria-label={t('admin.notice.heading')}>
      <TableHeader>
        <TableRow>
          <TableHead>{t('admin.notice.event')}</TableHead>
          <TableHead>{t('admin.notice.recipientColumn')}</TableHead>
          {types.map((type) => (
            <TableHead key={type} className='text-center'>
              {channelLabel(type)}
            </TableHead>
          ))}
          <TableHead>{t('admin.notice.source')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <Fragment key={row.event}>
            <TableRow
              ref={row.open ? activeRow : undefined}
              data-notice-event={row.event}
              data-sent={row.channels.length > 0}
              className={cn(
                'cursor-pointer',
                row.open && 'border-b-0 bg-muted/30',
              )}
              {...expand(row)}
            >
              <TableCell
                className={cn(
                  'whitespace-normal',
                  !row.channels.length && 'opacity-60',
                )}
              >
                {eventSummary(
                  row,
                  <>
                    <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                      {eventButton(row)}
                      {customizedLink(row)}
                    </div>
                    <p className='text-xs text-muted-foreground'>
                      {eventLabel(row.event, 'trigger')}
                    </p>
                  </>,
                )}
              </TableCell>
              <TableCell
                className={cn(
                  'whitespace-normal',
                  !row.channels.length && 'opacity-60',
                )}
              >
                {row.recipient}
              </TableCell>
              {types.map((type) => (
                <TableCell key={type} className='text-center'>
                  <Checkbox
                    aria-label={channelLabel(type)}
                    className={cn('mx-auto', frozenBox)}
                    checked={row.rule.channels.includes(type)}
                    disabled={!canDesign}
                    onCheckedChange={(checked) => toggle(row, type, checked)}
                  />
                </TableCell>
              ))}
              <TableCell
                className={cn(
                  'text-xs text-muted-foreground',
                  !row.channels.length && 'opacity-60',
                )}
              >
                {source(row)}
              </TableCell>
            </TableRow>
            {row.open && (
              <TableRow
                id={'notice-details-' + row.event}
                className='bg-muted/30 hover:bg-muted/30'
              >
                <TableCell
                  colSpan={types.length + 3}
                  className='px-3 pt-1 pb-4 whitespace-normal'
                >
                  {detailsOf(row)}
                </TableCell>
              </TableRow>
            )}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
}
