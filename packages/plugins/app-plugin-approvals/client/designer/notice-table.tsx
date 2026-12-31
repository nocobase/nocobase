import { useNavigationGuard, useToaster } from '@nocobase/app-client';
import { getLocaleDisplayName } from '@nocobase/i18n';
import { useOptionalI18nRuntime } from '@nocobase/i18n/client';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  ArrowUpRight,
  Ban,
  ChevronDown,
  Plus,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Checkbox } from '#components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '#components/ui/sheet';
import { Skeleton } from '#components/ui/skeleton';
import { Switch } from '#components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { Textarea } from '#components/ui/textarea';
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
  DEFAULT_TEMPLATE_CHANNEL,
  defaultNoticeChannels,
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
  sortNoticeChannels,
  type FieldPermissions,
  type Flow,
  type NoticeLabel,
} from '../../shared/definition.js';
import type { ApprovalDesignerOptions } from '../../shared/management-views.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import {
  hasDocumentLink,
  withDocumentLink,
} from '../../shared/notifications/defaults-v1.js';
import {
  approvalNoticeKind,
  defaultNoticeRule,
  type ChannelOptions,
  type NoticeResolver,
  type RegisteredNoticeDefaults,
  type TemplateParts,
} from '../../shared/notifications/templates.js';
import { ListLoadFailed } from '../pages/admin/list-states.js';
import { useNoticeChannelCatalog } from './notice-channel-catalog.js';
import {
  NoticeVariableMenu,
  type NoticeVariableGroup,
} from './notice-variable-menu.js';
import {
  approvalBaseChannels,
  approvalChannelMode,
  extractCustomRules,
  hasCustomCopyContent,
  inheritedEventChannels,
  ruleDraftChanged,
  ruleKey,
  scopeNodeKey,
  type ApprovalChannelMode,
  type CustomRuleDraft,
  type CustomRuleScope,
  type NoticePart,
  type NoticePolicyChange,
  type NoticeRuleRow,
  type NoticeTableEditor,
  type RuleDeliveryMode,
} from './notice-rules-view.js';

export type {
  ApprovalChannelMode,
  CustomRuleDraft,
  CustomRuleScope,
  NoticePart,
  NoticePolicyChange,
  NoticeRuleRow,
  NoticeTableEditor,
  RuleDeliveryMode,
};

type TemplatePart = 'title' | 'body';
type FieldElement = HTMLInputElement | HTMLTextAreaElement;
type SampleWord = 'sample' | 'samplePerson' | 'sampleComment';

type DrawerState =
  | {
      readonly kind: 'preview-event';
      readonly event: string;
      readonly language: string;
      readonly previewChannel: string;
    }
  | {
      readonly kind: 'rule';
      readonly mode: 'add' | 'edit';
      readonly original?: {
        readonly event: string;
        readonly scope: CustomRuleScope;
      };
      readonly draft: CustomRuleDraft;
      /** The draft as the drawer opened it, to tell whether closing loses anything. */
      readonly initial: CustomRuleDraft;
      readonly language: string;
      /** `'default'` for the shared all-channel tab, or a specific channel key. */
      readonly copyTab: string;
      readonly previewChannel: string;
    };

async function sampleWordsIn(
  language: string,
): Promise<Partial<Record<SampleWord, string>>> {
  const loaded = (await locales[language]?.()) as
    { default: ApprovalFlowsResource } | undefined;
  return loaded?.default.admin.notice ?? {};
}

function globalTemplateLink(basePath: string, event: string): string {
  const [pathname, searchStr = ''] = basePath.split('?');
  const params = new URLSearchParams(searchStr);
  params.set('kindId', approvalNoticeKind(event));
  return `${pathname}?${params.toString()}`;
}

const noSeatFields = (): readonly string[] => [];
const defaultRule: NoticeResolver = (
  _config,
  event,
  _overrides,
  context,
  availableChannels,
) => defaultNoticeRule(context ?? event, availableChannels);

function NoticePreviewCard({
  eventName,
  recipientRole,
  channel,
  channelLabel,
  availableChannels,
  onSelectChannel,
  language,
  preview,
  samplePerson,
  sampleNodeName,
  loading,
  noteText,
  showEmailAutoLink,
}: {
  readonly eventName: string;
  readonly recipientRole: string;
  readonly channel: string;
  readonly channelLabel: (type: string) => string;
  readonly availableChannels?: readonly string[];
  readonly onSelectChannel?: (channel: string) => void;
  readonly language: string;
  readonly preview: { title: string; body: string };
  readonly samplePerson: string;
  readonly sampleNodeName?: string;
  readonly loading: boolean;
  readonly noteText?: string;
  readonly showEmailAutoLink?: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const body =
    !preview.body.trim() && (channel === 'in-app' || channel === 'email')
      ? preview.title
      : preview.body;

  return (
    <div
      data-slot='notice-preview'
      className='grid gap-2.5 rounded-lg border bg-muted/50 p-3'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-baseline gap-1.5'>
          <strong className='text-sm font-medium'>
            {t('admin.notice.preview')}
          </strong>
          <span className='text-xs text-muted-foreground'>
            ({t('admin.notice.sampleData')})
          </span>
        </div>
        {availableChannels &&
        availableChannels.length > 1 &&
        onSelectChannel ? (
          <div
            role='group'
            aria-label={t('admin.notice.channels')}
            className='inline-flex flex-wrap items-center gap-0.5 rounded-md border bg-muted p-0.5'
          >
            {availableChannels.map((ch) => {
              const active = ch === channel;
              return (
                <button
                  key={ch}
                  type='button'
                  aria-pressed={active}
                  onClick={() => onSelectChannel(ch)}
                  className={cn(
                    'rounded px-2 py-0.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {channelLabel(ch)}
                </button>
              );
            })}
          </div>
        ) : channel !== DEFAULT_TEMPLATE_CHANNEL ? (
          <span className='text-xs text-muted-foreground'>
            {channelLabel(channel)}
          </span>
        ) : null}
      </div>

      {noteText ? <p className='text-xs text-primary'>{noteText}</p> : null}

      <div
        data-preview-channel={channel}
        aria-busy={loading}
        className='overflow-hidden rounded-lg border bg-card text-card-foreground shadow-2xs'
      >
        <div
          className={cn(
            'grid gap-1 border-b px-3 py-2.5',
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
                  ? `, ${t('admin.notice.sampleNode', { node: sampleNodeName })}`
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

        <div className='px-3 py-2.5'>
          {loading ? (
            <div className='min-h-12 pt-1'>
              <Skeleton className='h-4 w-3/4' />
            </div>
          ) : (
            <p className='max-h-48 min-h-12 overflow-y-auto text-sm leading-6 break-words whitespace-pre-wrap'>
              {body}
            </p>
          )}
          {showEmailAutoLink ? (
            <p className='mt-2 text-xs text-primary'>
              {t('admin.notice.emailAutoLinkPreview')}
            </p>
          ) : null}
        </div>

        {(channel === 'in-app' || channel === 'email') && (
          <div className='flex items-center justify-between gap-2 border-t px-3 py-2 text-xs leading-4 text-muted-foreground'>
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
  > &
    Partial<Pick<UseQueryResult<ApprovalDesignerOptions>, 'isFetching'>>;
  /** Kept optional for backwards compatibility; approval notifications are edited in one unified tab. */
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
  /** Where a package file opens, linked from a locale or config that cannot be read. */
  readonly fileLink?: (file: string) => string;
  /** Link to global notification templates in system settings. */
  readonly globalTemplatesPath?: string;
  readonly editor?: NoticeTableEditor;
}

/**
 * The refactored approval notifications configuration view:
 * 1) Delivery channels policy card (default / custom / mute + consistent channel bar + active events pill strip)
 * 2) Custom rules flat overview table (event x scope, decoupled channels & copy, inline enable switch)
 * 3) Right-hand Sheet drawer for quick default preview or decoupled custom rule editing with dynamic channel tabs.
 *
 * Without `editor` nothing can be changed and no text says how to. Without `rules` either, as on the community version
 * page, only the application's default channels and the events are shown, without a form control.
 */
export function NoticeTable(props: NoticeTableProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const catalog = useNoticeChannelCatalog();
  const { options } = props;
  const mounted = useRef(false);
  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;
    // Cached options may be older than the templates just edited on the settings page; a first load is already on its way.
    if (options?.data !== undefined && !options.isFetching)
      void options.refetch();
  }, [options]);
  // What a version inherits and what a saved rule changes both depend on the channels, so nothing shows or can be
  // edited on a guess before they are known. A failed refresh keeps the last ones.
  if (!catalog.data)
    return catalog.isError ? (
      <ListLoadFailed
        title={t('admin.notice.loadFailed')}
        error={catalog.error}
        retry={() => void catalog.refetch()}
        retrying={catalog.isFetching}
      />
    ) : (
      <div
        data-slot='approval-notifications-loading'
        aria-busy='true'
        className='grid gap-2.5'
      >
        <Skeleton className='h-5 w-32' />
        <Skeleton className='h-36 w-full rounded-lg' />
      </div>
    );
  // Drawers, rows kept after switching on and remembered channels belong to one version of one approval.
  return (
    <NoticeTableView
      key={`${props.approvalKey}/${props.versionNo}`}
      {...props}
      readyChannelTypes={catalog.data}
    />
  );
}

function NoticeTableView({
  approvalKey,
  approvalName,
  versionNo,
  files,
  flow,
  language: language0,
  text,
  permissions,
  options: optionsQuery,
  events: shownEvents,
  rules,
  seatFields = noSeatFields,
  builtins,
  extraNamespace,
  fileLink,
  globalTemplatesPath = '/settings/notifications?tab=kinds',
  editor,
  readyChannelTypes,
}: NoticeTableProps & {
  /** The enabled channel types that reach people. */
  readonly readyChannelTypes: readonly string[];
}): ReactElement {
  const canDesign = Boolean(editor);
  // Without rules of its own, as in the community engine, a version only follows the application's defaults.
  const defaultsOnly = !rules && !editor;
  const options = optionsQuery?.data;
  const resolveRule = rules ?? defaultRule;
  const runtime = useOptionalI18nRuntime();
  const toaster = useToaster();
  const { t } = useApprovalFlowsTranslation();
  const [search, setSearch] = useSearchParams();

  const fallback = runtime?.getDefaultLocale() ?? 'en-US';
  const messages = useMemo(
    () =>
      new Map(
        packageLanguages(files).map((lang) => [
          lang,
          localeMessages(files[localeFile(lang)]),
        ]),
      ),
    [files],
  );
  const extensions = useMemo(
    () => options?.noticeExtensions ?? [],
    [options?.noticeExtensions],
  );
  const languages = useMemo(
    () => [
      ...new Set([
        language0,
        fallback,
        ...(runtime?.getLocales() ?? []),
        ...messages.keys(),
        ...extensions.flatMap((e) => Object.keys(e.defaults)),
      ]),
    ],
    [language0, fallback, runtime, messages, extensions],
  );

  const parsed = readNoticeConfig(files[NOTIFICATIONS_FILE]);
  const invalidConfig = files[NOTIFICATIONS_FILE] !== undefined && !parsed;
  const config = useMemo(() => (rules ? (parsed ?? {}) : {}), [rules, parsed]);
  const mode = approvalChannelMode(config);
  const isMuted = mode === 'mute';
  const isCustomChannels = mode === 'custom';

  const events = useMemo(
    () =>
      availableEvents(extensions).filter(
        (event) => !shownEvents || shownEvents.includes(event),
      ),
    [extensions, shownEvents],
  );

  const nodes = useMemo(
    () => [...placedNodes(flow?.nodes ?? [])].map((entry) => entry.node),
    [flow],
  );

  const persistedRows = useMemo(
    () =>
      rules
        ? extractCustomRules(
            config,
            flow,
            events,
            extensions,
            messages,
            resolveRule,
            readyChannelTypes,
          )
        : [],
    [
      rules,
      config,
      flow,
      events,
      extensions,
      messages,
      resolveRule,
      readyChannelTypes,
    ],
  );

  // When a disabled (`off`) rule is toggled back on via the inline switch and becomes identical to defaults,
  // keep a local UI placeholder row so it doesn't vanish abruptly and guides the admin to customize or remove it.
  const [redundantKeys, setRedundantKeys] = useState<readonly string[]>([]);
  // Remember previous delivery mode when toggling a rule off via the inline switch for quick undo.
  const previousDeliveryRef = useRef<
    Map<string, { deliveryMode: RuleDeliveryMode; channels: readonly string[] }>
  >(new Map());

  const persistedKeySet = useMemo(
    () => new Set(persistedRows.map((row) => row.key)),
    [persistedRows],
  );

  const allRows: readonly NoticeRuleRow[] = useMemo(() => {
    const extras: NoticeRuleRow[] = [];
    for (const key of redundantKeys) {
      if (persistedKeySet.has(key)) continue;
      const [ev, sc] = key.split('\0') as [string, CustomRuleScope];
      if (!ev || !sc || !events.includes(ev)) continue;
      const basis = eventContext(ev, extensions);
      const nodeKey = scopeNodeKey(sc);
      extras.push({
        key,
        event: ev,
        scope: sc,
        ...(nodeKey ? { nodeKey } : {}),
        deliveryMode: 'inherit',
        channels: inheritedEventChannels(
          config,
          ev,
          sc,
          basis,
          resolveRule,
          readyChannelTypes,
        ),
        customCopy: false,
        defaultCopy: {},
        channelCopy: {},
        overrideChannels: [],
        rule: resolveRule(config, ev, undefined, basis, readyChannelTypes),
        redundant: true,
      });
    }
    const order = new Map(events.map((ev, idx) => [ev, idx]));
    const rank = (ev: string) => order.get(ev) ?? Number.MAX_SAFE_INTEGER;
    return [...persistedRows, ...extras].sort((a, b) => {
      const byEvent = rank(a.event) - rank(b.event);
      if (byEvent !== 0) return byEvent;
      if (a.scope === 'flow' && b.scope !== 'flow') return -1;
      if (b.scope === 'flow' && a.scope !== 'flow') return 1;
      return a.scope.localeCompare(b.scope);
    });
  }, [
    redundantKeys,
    persistedKeySet,
    persistedRows,
    events,
    extensions,
    config,
    resolveRule,
    readyChannelTypes,
  ]);

  const allChannelTypes = useMemo(() => {
    const fromRules = allRows.flatMap((row) => [
      ...row.channels,
      ...row.overrideChannels,
    ]);
    return sortNoticeChannels([
      ...readyChannelTypes,
      ...(config.channels ?? []),
      ...fromRules,
    ]).filter((type) => type !== DEFAULT_TEMPLATE_CHANNEL);
  }, [readyChannelTypes, config.channels, allRows]);
  /** What a rule of its own starts with when nothing is inherited. */
  const selectableChannels = readyChannelTypes.length
    ? sortNoticeChannels(readyChannelTypes)
    : allChannelTypes;
  /** The text is previewed as shared by every channel when there is none to preview it on. */
  const fallbackPreviewChannel =
    selectableChannels[0] ?? DEFAULT_TEMPLATE_CHANNEL;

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

  const offHintFor = (event: string): string => {
    const key = `admin.notice.offHints.${event}`;
    if (runtime?.i18n.exists(key, { ns: PACKAGE_NAME })) return t(key);
    return t('admin.notice.offHints.default');
  };

  const channelLabel = (type: string) => {
    const provider = options?.noticeChannelDisplays?.[type];
    const systemKey = 'channelTypes.' + type;
    const ns = '@nocobase/app-plugin-notification';
    return runtime?.i18n.exists(systemKey, { ns })
      ? t(systemKey, { ns })
      : provider?.label
        ? label(provider.label)
        : type.charAt(0).toUpperCase() + type.slice(1).replaceAll('-', ' ');
  };

  const formatChannels = (ids: readonly string[]) =>
    ids.map((id) => channelLabel(id)).join(', ');

  const scopeTitle = (scope: CustomRuleScope): string => {
    const nodeKey = scopeNodeKey(scope);
    if (!nodeKey) return t('admin.notice.scopeFlow');
    const found = nodes.find((n) => n.key === nodeKey);
    return t('admin.notice.scopeNode', {
      name: found ? nodeName(t, found, text) : nodeKey,
    });
  };

  const [drawer, setDrawer] = useState<DrawerState | null>(null);
  // What to do once the administrator agrees to lose the changes in the rule drawer.
  const [pendingDiscard, setPendingDiscard] = useState<{
    readonly proceed: () => void;
  } | null>(null);
  const fieldRefs = useRef<Partial<Record<TemplatePart, FieldElement | null>>>(
    {},
  );
  const selectionRef = useRef<
    Partial<Record<TemplatePart, { start: number; end: number }>>
  >({});

  const clearUrlParams = () => {
    if (
      !search.has('event') &&
      !search.has('node') &&
      !search.has('action') &&
      !search.has('channel') &&
      !search.has('part') &&
      !search.has('token')
    )
      return;
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        for (const param of [
          'event',
          'node',
          'action',
          'channel',
          'part',
          'token',
          'language',
        ])
          next.delete(param);
        return next;
      },
      { replace: true },
    );
  };

  const closeDrawer = () => {
    setDrawer(null);
    clearUrlParams();
  };

  const drawerDirty =
    canDesign &&
    drawer?.kind === 'rule' &&
    ruleDraftChanged(drawer.draft, drawer.initial);
  const leaveDrawer = (proceed: () => void) => {
    if (drawerDirty) setPendingDiscard({ proceed });
    else proceed();
  };
  // Back closes the drawer on a phone. It would leave the page on a wide screen, or once Keep editing has used up the
  // drawer's own history entry, so it asks about the drawer instead.
  useNavigationGuard(({ action }) => {
    if (action !== 'pop' || !drawerDirty) return true;
    leaveDrawer(closeDrawer);
    return false;
  });

  const openPreviewDrawer = (event: string, lang = language0) => {
    const chs = approvalBaseChannels(config, readyChannelTypes);
    setDrawer({
      kind: 'preview-event',
      event,
      language: lang,
      previewChannel: chs[0] ?? fallbackPreviewChannel,
    });
  };

  const openEditRuleDrawer = (
    row: NoticeRuleRow,
    opts?: { language?: string; copyTab?: string },
  ) => {
    const basis = eventContext(row.event, extensions);
    const inheritedChs = inheritedEventChannels(
      config,
      row.event,
      row.scope,
      basis,
      resolveRule,
      readyChannelTypes,
    );
    const chs = row.deliveryMode === 'custom' ? row.channels : inheritedChs;
    const defaultTab =
      opts?.copyTab ??
      (Object.keys(row.defaultCopy).length === 0 &&
      row.overrideChannels.length > 0
        ? row.overrideChannels[0]
        : DEFAULT_TEMPLATE_CHANNEL);
    const draft: CustomRuleDraft = {
      event: row.event,
      scope: row.scope,
      deliveryMode: row.deliveryMode,
      channels: [...(chs.length ? chs : selectableChannels)],
      customCopy: row.customCopy,
      defaultCopy: row.defaultCopy,
      channelCopy: row.channelCopy,
    };
    setDrawer({
      kind: 'rule',
      mode: 'edit',
      original: { event: row.event, scope: row.scope },
      draft,
      initial: draft,
      language: opts?.language ?? language0,
      copyTab: defaultTab,
      previewChannel: chs[0] ?? fallbackPreviewChannel,
    });
  };

  const openAddRuleDrawer = (preset?: {
    event?: string;
    scope?: CustomRuleScope;
    language?: string;
  }) => {
    let defaultEv = preset?.event;
    let defaultScope: CustomRuleScope = preset?.scope ?? 'flow';
    if (!defaultEv) {
      const availFlow = events.find(
        (ev) => !allRows.some((r) => r.event === ev && r.scope === 'flow'),
      );
      defaultEv = availFlow ?? events[0] ?? 'todo';
      if (!availFlow) {
        const firstNode = nodes.find((n) =>
          nodeEvents(n.type).includes(eventContext(defaultEv!, extensions)),
        );
        if (firstNode) defaultScope = `node:${firstNode.key}`;
      }
    }
    const basis = eventContext(defaultEv, extensions);
    if (!isNodeEvent(basis)) defaultScope = 'flow';
    const baseCh = inheritedEventChannels(
      config,
      defaultEv,
      defaultScope,
      basis,
      resolveRule,
      readyChannelTypes,
    );
    const draft: CustomRuleDraft = {
      event: defaultEv,
      scope: defaultScope,
      deliveryMode: 'inherit',
      channels: [...(baseCh.length ? baseCh : selectableChannels)],
      customCopy: false,
      defaultCopy: {},
      channelCopy: {},
    };
    setDrawer({
      kind: 'rule',
      mode: 'add',
      draft,
      initial: draft,
      language: preset?.language ?? language0,
      copyTab: DEFAULT_TEMPLATE_CHANNEL,
      previewChannel: baseCh[0] ?? fallbackPreviewChannel,
    });
  };

  // Handle URL deep-linking (from Flow Node Panel shortcuts or validation diagnostics).
  const urlEvent = search.get('event');
  const urlNode = search.get('node');
  const urlAction = search.get('action');
  const urlChannel = search.get('channel');
  const urlPart = search.get('part');
  const urlToken = search.get('token');
  const urlLanguage = search.get('language');
  const urlSignature =
    urlEvent && events.includes(urlEvent)
      ? `${versionNo}:${urlEvent}:${urlNode ?? ''}:${urlAction ?? ''}:${urlChannel ?? ''}:${urlPart ?? ''}:${urlLanguage ?? ''}:${urlToken ?? ''}`
      : '';
  const [handledUrlSignature, setHandledUrlSignature] = useState<string>('');

  if (urlSignature !== handledUrlSignature) {
    setHandledUrlSignature(urlSignature);
    if (urlSignature && urlEvent) {
      const targetScope: CustomRuleScope = urlNode ? `node:${urlNode}` : 'flow';
      const existing = allRows.find(
        (r) => r.event === urlEvent && r.scope === targetScope,
      );
      const lang =
        urlLanguage && languages.includes(urlLanguage)
          ? urlLanguage
          : language0;
      if (existing) {
        const targetTab =
          urlChannel &&
          urlChannel !== DEFAULT_TEMPLATE_CHANNEL &&
          existing.overrideChannels.includes(urlChannel)
            ? urlChannel
            : DEFAULT_TEMPLATE_CHANNEL;
        openEditRuleDrawer(existing, { language: lang, copyTab: targetTab });
      } else if (canDesign && (urlAction === 'add' || urlNode)) {
        openAddRuleDrawer({
          event: urlEvent,
          scope: targetScope,
          language: lang,
        });
      } else {
        openPreviewDrawer(urlEvent, lang);
      }
    }
  }

  const selectedTokenSigRef = useRef<string>('');
  const focusDiagnosedField = (part: TemplatePart, el: FieldElement | null) => {
    fieldRefs.current[part] = el;
    if (!el || !drawer || drawer.kind !== 'rule') return;
    if (urlPart !== part) return;
    const sig = `${urlSignature}:${part}:${urlToken ?? ''}`;
    if (selectedTokenSigRef.current === sig) return;
    const start = urlToken ? el.value.indexOf(urlToken) : -1;
    if (urlToken && start < 0) return;
    selectedTokenSigRef.current = sig;
    const apply = () => {
      if (fieldRefs.current[part] !== el) return;
      el.focus();
      if (start >= 0 && urlToken) {
        el.setSelectionRange(start, start + urlToken.length);
      }
    };
    apply();
    // Base UI Sheet moves initial focus after portal mount; re-apply once.
    setTimeout(apply, 0);
  };

  useEffect(() => {
    if (!urlEvent) selectedTokenSigRef.current = '';
  }, [urlEvent]);

  useEffect(() => {
    if (!drawer || drawer.kind !== 'rule') return;
    if (urlPart !== 'title' && urlPart !== 'body') return;
    focusDiagnosedField(urlPart, fieldRefs.current[urlPart] ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawer, urlPart, urlToken]);

  // Sample words in the drawer's active language for realistic preview rendering.
  const activeDrawerLanguage = drawer?.language ?? language0;
  const sampleLanguage = noticeLocale(
    noticeLocales,
    activeDrawerLanguage,
    fallback,
  );
  const {
    data: sampleWords,
    isPending: samplePending,
    isPlaceholderData: samplePlaceholder,
  } = useQuery({
    queryKey: ['approvalFlows', 'noticeSampleWords', sampleLanguage],
    queryFn: () => sampleWordsIn(sampleLanguage),
    enabled: sampleLanguage !== language0,
    staleTime: Infinity,
  });
  const sampleLoading =
    sampleLanguage !== language0 && (samplePending || samplePlaceholder);
  const sampleText = (key: SampleWord): string =>
    (sampleLanguage !== language0 && sampleWords?.[key]) ||
    t(`admin.notice.${key}`);

  const model = useMemo(() => parseDocumentModel(files[MODEL_FILE]), [files]);

  /**
   * The text a rule's `channel` sends without one of its own, as a template: `shared` typed in the same drawer, then the
   * approval-wide rule of a step's event, then the application's. `DEFAULT_TEMPLATE_CHANNEL` is the text every channel
   * shares, so it never carries what one channel adds, such as the link in an email.
   */
  const inheritedCopy = (opts: {
    event: string;
    scope: CustomRuleScope;
    channel: string;
    language: string;
    shared?: TemplateParts;
  }): { title: string; body: string } => {
    const basis = eventContext(opts.event, extensions);
    const approvalWide: ChannelOptions | undefined =
      opts.scope === 'flow'
        ? undefined
        : opts.channel === DEFAULT_TEMPLATE_CHANNEL
          ? channelOptions(
              config.events?.[opts.event],
              DEFAULT_TEMPLATE_CHANNEL,
            )
          : resolveRule(config, opts.event, undefined, basis, readyChannelTypes)
              .byChannel[opts.channel];
    const inherited = (part: TemplatePart) =>
      opts.shared?.[part]?.trim()
        ? opts.shared[part]
        : noticeTemplate(
            basis,
            part,
            approvalWide?.[part],
            messages,
            opts.language,
            fallback,
            options?.noticeTemplates,
            extensions.find((e) => e.event === opts.event),
            opts.channel,
            builtins,
          );
    const body = inherited('body');
    const sharedBody =
      Boolean(opts.shared?.body?.trim()) ||
      Boolean(approvalWide?.body && approvalWide.sharedBody);
    return {
      title: inherited('title'),
      // An email gets the link added when it sends the shared text, but not when it sends its own copy of it.
      body:
        sharedBody && !hasDocumentLink(body)
          ? withDocumentLink(body, opts.channel)
          : body,
    };
  };

  const renderTemplatePreview = (opts: {
    event: string;
    scope: CustomRuleScope;
    channel: string;
    language: string;
    overrideText?: TemplateParts;
    sharedFallbackText?: TemplateParts;
    isSharedText?: boolean;
  }): {
    preview: { title: string; body: string };
    sampleNodeName?: string;
    visibleFields: readonly { name: string; title: string }[];
  } => {
    const extension = extensions.find((e) => e.event === opts.event);
    const basis = eventContext(opts.event, extensions);
    const scopeNode = scopeNodeKey(opts.scope);
    const eligible = nodes.filter((n) => nodeEvents(n.type).includes(basis));
    const previewNode = scopeNode
      ? nodes.find((n) => n.key === scopeNode)
      : eligible[0];

    const scopesFor = (part: TemplatePart) =>
      scopeNode
        ? [scopeNode]
        : noticeScopes(
            config,
            opts.event,
            part,
            opts.channel,
            undefined,
            nodes,
            basis,
            resolveRule,
            readyChannelTypes,
          );
    const colsFor = (part: TemplatePart) =>
      scopesFor(part).map((key) => noticeColumns(basis, key, nodes));
    const access = { title: colsFor('title'), body: colsFor('body') };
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
      return types.some((tp) =>
        ['string', 'integer', 'number', 'boolean'].includes(tp),
      );
    });
    const visibleFields = fields
      .filter((f) => visible(f.name, 'title') || visible(f.name, 'body'))
      .map((f) => ({
        name: f.name,
        title: editor?.fieldTitle?.(f.name) ?? text(f.title) ?? f.name,
      }));

    const sampleValues = Object.fromEntries(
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
    const appTemplates = options?.noticeTemplates;

    const flowRule =
      opts.scope !== 'flow'
        ? resolveRule(config, opts.event, undefined, basis, readyChannelTypes)
        : undefined;
    const sharedFallbackTitle = opts.sharedFallbackText?.title?.trim()
      ? opts.sharedFallbackText.title
      : undefined;
    const sharedFallbackBody = opts.sharedFallbackText?.body?.trim()
      ? opts.sharedFallbackText.body
      : undefined;

    const previewMessages = new Map(messages);
    const syntheticKeyTitle = '__preview_title__';
    const syntheticKeyBody = '__preview_body__';
    const ownTitle = opts.overrideText?.title?.trim()
      ? opts.overrideText.title
      : undefined;
    const ownBody = opts.overrideText?.body?.trim()
      ? opts.overrideText.body
      : undefined;
    const effectiveTitle = ownTitle ?? sharedFallbackTitle;
    const effectiveBody = ownBody ?? sharedFallbackBody;
    const bodyIsShared = ownBody
      ? Boolean(opts.isSharedText)
      : Boolean(sharedFallbackBody);
    if (effectiveTitle || effectiveBody) {
      previewMessages.set(opts.language, {
        ...(previewMessages.get(opts.language) ?? {}),
        ...(effectiveTitle ? { [syntheticKeyTitle]: effectiveTitle } : {}),
        ...(effectiveBody ? { [syntheticKeyBody]: effectiveBody } : {}),
      });
    }

    const preview = model
      ? createMessageRenderer(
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
            approval: { key: approvalKey, name: approvalName },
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
            values: sampleValues,
          },
          model,
          visible,
          previewMessages,
          opts.language,
          fallback,
          appTemplates,
          extension,
          extension
            ? extension.samples[
                noticeLocale(
                  Object.keys(extension.defaults),
                  opts.language,
                  fallback,
                )
              ]
            : Object.fromEntries(
                seatFields(basis).map((field) => [field, person.nickname]),
              ),
          undefined,
          builtins,
        )(
          {
            title: effectiveTitle
              ? syntheticKeyTitle
              : flowRule?.byChannel[opts.channel]?.title,
            body: effectiveBody
              ? syntheticKeyBody
              : flowRule?.byChannel[opts.channel]?.body,
            ...(bodyIsShared
              ? { sharedBody: true }
              : !effectiveBody && flowRule?.byChannel[opts.channel]?.sharedBody
                ? { sharedBody: true }
                : {}),
          },
          opts.channel,
        )
      : inheritedCopy({ ...opts, shared: opts.sharedFallbackText });

    return {
      preview,
      sampleNodeName:
        isNodeEvent(basis) && previewNode
          ? nodeName(t, previewNode, text)
          : undefined,
      visibleFields,
    };
  };

  // ==================== POLICY HANDLERS ====================
  const appDefaultChannelsForBar = useMemo(
    () => defaultNoticeChannels(readyChannelTypes),
    [readyChannelTypes],
  );

  const handleModeChange = (nextMode: ApprovalChannelMode) => {
    if (!canDesign || nextMode === mode) return;
    if (nextMode === 'default') {
      editor?.setPolicy({ mode: 'default' });
    } else if (nextMode === 'custom') {
      const initial =
        config.channels && config.channels.length > 0
          ? config.channels
          : selectableChannels;
      // At least one channel is kept, so without any there is nothing to choose.
      if (!initial.length) return;
      editor?.setPolicy({ mode: 'custom', channels: initial });
    } else {
      editor?.setPolicy({ mode: 'mute' });
    }
  };

  const currentCustomChannels =
    config.channels && config.channels.length > 0
      ? config.channels
      : appDefaultChannelsForBar;

  const handleCustomChannelToggle = (channel: string, checked: boolean) => {
    if (!canDesign || !isCustomChannels) return;
    if (checked) {
      const next = sortNoticeChannels([...currentCustomChannels, channel]);
      editor?.setPolicy({ mode: 'custom', channels: next });
    } else if (currentCustomChannels.length > 1) {
      const next = currentCustomChannels.filter((c) => c !== channel);
      editor?.setPolicy({ mode: 'custom', channels: next });
    }
  };

  // ==================== TABLE SWITCH & REMOVE HANDLERS ====================
  const handleRemoveRedundant = (row: NoticeRuleRow) => {
    setRedundantKeys((prev) => prev.filter((k) => k !== row.key));
    if (persistedKeySet.has(row.key)) {
      editor?.deleteRule({ event: row.event, scope: row.scope });
    }
    toaster.show({
      type: 'info',
      title: t('admin.notice.ruleRemoved'),
    });
  };

  const handleToggleRuleSwitch = (row: NoticeRuleRow, nextEnabled: boolean) => {
    if (!canDesign) return;
    const evName = eventLabel(row.event, 'name');
    const scLabel = scopeTitle(row.scope);
    if (!nextEnabled) {
      previousDeliveryRef.current.set(row.key, {
        deliveryMode: row.deliveryMode,
        channels: row.channels,
      });
      setRedundantKeys((prev) => prev.filter((k) => k !== row.key));
      editor?.saveRule(
        {
          event: row.event,
          scope: row.scope,
          deliveryMode: 'off',
          channels: [],
          customCopy: row.customCopy,
          defaultCopy: row.defaultCopy,
          channelCopy: row.channelCopy,
        },
        { event: row.event, scope: row.scope },
      );
      toaster.show({
        type: 'info',
        title: t('admin.notice.ruleDisabledToast', {
          name: evName,
          scope: scLabel,
        }),
      });
      return;
    }

    const prev = previousDeliveryRef.current.get(row.key);
    const basis = eventContext(row.event, extensions);
    const inheritedCh = inheritedEventChannels(
      config,
      row.event,
      row.scope,
      basis,
      resolveRule,
      readyChannelTypes,
    );
    const restoredMode: RuleDeliveryMode =
      prev && prev.deliveryMode !== 'off' ? prev.deliveryMode : 'inherit';
    const restoredChannels =
      prev && prev.channels.length ? prev.channels : inheritedCh;
    const becomesRedundant =
      restoredMode === 'inherit' && !hasCustomCopyContent(row);

    if (becomesRedundant) {
      // Remove `false` from JSON (keeps files sparse) and show in-table redundant guidance row.
      editor?.deleteRule({ event: row.event, scope: row.scope });
      setRedundantKeys((keys) =>
        keys.includes(row.key) ? keys : [...keys, row.key],
      );
      toaster.show({
        type: 'warning',
        title: t('admin.notice.ruleEnabledRedundantToast', { name: evName }),
      });
    } else {
      setRedundantKeys((keys) => keys.filter((k) => k !== row.key));
      editor?.saveRule(
        {
          event: row.event,
          scope: row.scope,
          deliveryMode: restoredMode,
          channels: restoredChannels,
          customCopy: row.customCopy,
          defaultCopy: row.defaultCopy,
          channelCopy: row.channelCopy,
        },
        { event: row.event, scope: row.scope },
      );
      toaster.show({
        type: 'info',
        title: t('admin.notice.ruleEnabledToast', {
          name: evName,
          scope: scLabel,
        }),
      });
    }
  };

  // ==================== VARIABLE INSERTION HELPER ====================
  const recordSelection = (part: TemplatePart, el: FieldElement) => {
    if (el.selectionStart === null || el.selectionEnd === null) return;
    selectionRef.current[part] = {
      start: el.selectionStart,
      end: el.selectionEnd,
    };
  };

  /** Puts `value` in the draft and the cursor at `caret`; returns the field. */
  const writeCopy = (
    part: TemplatePart,
    value: string,
    caret: number,
    onUpdate: (nextValue: string) => void,
  ) => {
    // Before the pressed button goes away: a dialog that loses its focused element takes the focus.
    fieldRefs.current[part]?.focus();
    selectionRef.current[part] = { start: caret, end: caret };
    onUpdate(value);
    queueMicrotask(() => {
      const el = fieldRefs.current[part];
      if (!el) return;
      el.focus();
      el.setSelectionRange(caret, caret);
    });
    return fieldRefs.current[part];
  };

  const insertVariableIntoDraft = (
    part: TemplatePart,
    currentValue: string,
    variable: string,
    onUpdate: (nextValue: string) => void,
  ) => {
    const snippet = `{{${variable}}}`;
    const saved = selectionRef.current[part];
    const start = saved
      ? Math.min(saved.start, currentValue.length)
      : currentValue.length;
    const end = saved
      ? Math.min(saved.end, currentValue.length)
      : currentValue.length;
    return writeCopy(
      part,
      currentValue.slice(0, start) + snippet + currentValue.slice(end),
      start + snippet.length,
      onUpdate,
    );
  };

  // ==================== RENDER ====================
  const isChannelReady = (ch: string) => readyChannelTypes.includes(ch);
  // Read-only pages state what applies; only the designer says how to change it.
  const channelsHint = !isCustomChannels
    ? canDesign
      ? t('admin.notice.defaultChannelsHint')
      : t('admin.notice.defaultChannelsReadOnlyHint')
    : canDesign && currentCustomChannels.length === 1
      ? t('admin.notice.customChannelsLastHint')
      : t('admin.notice.customChannelsHint');

  return (
    <div data-slot='approval-notifications' className='grid min-w-0 gap-6'>
      {invalidConfig ? (
        <div
          role='alert'
          className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive'
        >
          <span>{t('admin.notice.invalid', { file: NOTIFICATIONS_FILE })}</span>
          {fileLink ? (
            <Link
              to={fileLink(NOTIFICATIONS_FILE)}
              className='font-medium underline'
            >
              {NOTIFICATIONS_FILE}
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* SECTION 1: Delivery Channels */}
      <section
        aria-labelledby='approval-notice-policy-heading'
        className='grid min-w-0 gap-2.5'
      >
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h2
            id='approval-notice-policy-heading'
            className='text-sm font-semibold tracking-tight'
          >
            {t('admin.notice.policySection')}
          </h2>
          {globalTemplatesPath ? (
            <Link
              to={globalTemplatesPath}
              className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
            >
              {t('admin.notice.manageGlobalTemplates')}
              <ArrowUpRight aria-hidden className='size-3.5' />
            </Link>
          ) : null}
        </div>

        <div className='overflow-hidden rounded-lg border bg-card'>
          <div className='grid gap-3 p-4'>
            {/* 3-choice radio cards, which only a version with rules can choose between */}
            {!defaultsOnly ? (
              <RadioGroup
                aria-label={t('admin.notice.policySection')}
                value={mode}
                disabled={!canDesign}
                onValueChange={(value) =>
                  handleModeChange(value as ApprovalChannelMode)
                }
                className='grid-cols-1 sm:grid-cols-3'
              >
                {(
                  [
                    {
                      value: 'default' as const,
                      title: t('admin.notice.modeDefaultTitle'),
                      desc: t('admin.notice.modeDefaultDesc'),
                      danger: false,
                    },
                    {
                      value: 'custom' as const,
                      title: t('admin.notice.modeCustomTitle'),
                      desc: t('admin.notice.modeCustomDesc'),
                      danger: false,
                    },
                    {
                      value: 'mute' as const,
                      title: t('admin.notice.modeMuteTitle'),
                      desc: t('admin.notice.modeMuteDesc'),
                      danger: true,
                    },
                  ] as const
                ).map((option) => {
                  const checked = mode === option.value;
                  return (
                    <label
                      key={option.value}
                      data-ch-mode={option.value}
                      data-checked={String(checked)}
                      className={cn(
                        'flex min-w-0 items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors',
                        canDesign
                          ? 'cursor-pointer hover:bg-muted/50'
                          : 'cursor-default opacity-80',
                        checked &&
                          !option.danger &&
                          'border-primary bg-primary/5',
                        checked &&
                          option.danger &&
                          'border-(--status-warning)/60 bg-(--status-warning-background)',
                      )}
                    >
                      <RadioGroupItem
                        value={option.value}
                        disabled={
                          option.value === 'custom' &&
                          !checked &&
                          !config.channels?.length &&
                          !selectableChannels.length
                        }
                        className='mt-0.5'
                      />
                      <span className='grid gap-0.5'>
                        <span className='text-sm leading-5 font-semibold text-foreground'>
                          {option.title}
                        </span>
                        {canDesign ? (
                          <span className='text-xs leading-4 text-muted-foreground'>
                            {option.desc}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </RadioGroup>
            ) : null}

            {/* Layer 2: Channel tags, Consistent Channel Checkbox Bar or Mute Banner */}
            {defaultsOnly ? (
              <div className='grid gap-2.5'>
                {appDefaultChannelsForBar.length > 0 ? (
                  <ul
                    aria-label={t('admin.notice.channels')}
                    className='flex flex-wrap items-center gap-1.5'
                  >
                    {appDefaultChannelsForBar.map((ch) => (
                      <li key={ch} className='inline-flex'>
                        <Badge variant='secondary'>{channelLabel(ch)}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className='text-sm text-muted-foreground'>
                    {t('admin.notice.noChannels')}
                  </p>
                )}
                <p className='text-xs text-muted-foreground'>{channelsHint}</p>
              </div>
            ) : !isMuted ? (
              <div className='grid gap-2 rounded-lg bg-muted/60 px-3.5 py-2.5'>
                {allChannelTypes.length > 0 ? (
                  <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                    {allChannelTypes.map((ch) => {
                      const checked = isCustomChannels
                        ? currentCustomChannels.includes(ch)
                        : appDefaultChannelsForBar.includes(ch);
                      const isReady = isChannelReady(ch);
                      const lockLast =
                        isCustomChannels &&
                        checked &&
                        currentCustomChannels.length === 1;
                      const disabled =
                        !canDesign || !isCustomChannels || lockLast;
                      return (
                        <div
                          key={ch}
                          className={cn(
                            'inline-flex items-center gap-1.5 text-sm select-none',
                            !isCustomChannels && !checked && 'opacity-50',
                            !isCustomChannels && checked && 'opacity-80',
                          )}
                        >
                          <label
                            className={cn(
                              'inline-flex items-center gap-2',
                              disabled ? 'cursor-default' : 'cursor-pointer',
                            )}
                          >
                            <Checkbox
                              checked={checked}
                              disabled={disabled}
                              onCheckedChange={(value) =>
                                handleCustomChannelToggle(ch, Boolean(value))
                              }
                            />
                            <span>{channelLabel(ch)}</span>
                          </label>
                          {!isReady ? (
                            <span className='text-xs text-muted-foreground'>
                              ({t('admin.notice.channelNotConfigured')})
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className='text-sm text-muted-foreground'>
                    {t('admin.notice.noChannels')}
                  </p>
                )}
                <p className='text-xs text-muted-foreground'>{channelsHint}</p>
              </div>
            ) : (
              <div
                role='status'
                className='flex items-start gap-2.5 rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) px-3.5 py-2.5 text-sm text-(--status-warning)'
              >
                <Ban
                  aria-hidden
                  className='mt-0.5 size-4 shrink-0 text-(--status-warning)'
                />
                <div className='grid gap-0.5'>
                  <span>{t('admin.notice.muteBanner')}</span>
                  {persistedRows.length > 0 ? (
                    <span className='text-xs opacity-85'>
                      {t(
                        canDesign
                          ? 'admin.notice.muteSavedRulesHint'
                          : 'admin.notice.muteSavedRulesReadOnlyHint',
                        { count: persistedRows.length },
                      )}
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {/* Compact Default Events Pill Strip */}
          {!isMuted ? (
            <div className='grid gap-2 border-t px-4 py-3'>
              <p className='text-xs text-muted-foreground'>
                {canDesign
                  ? t('admin.notice.activeEventsHint')
                  : t('admin.notice.activeEventsReadOnlyHint')}
              </p>
              <div className='flex flex-wrap items-center gap-1.5'>
                {events.map((ev) => {
                  const flowRule = allRows.find(
                    (r) => r.event === ev && r.scope === 'flow',
                  );
                  const nodeRules = allRows.filter(
                    (r) => r.event === ev && r.scope !== 'flow',
                  );
                  const isOff = flowRule?.deliveryMode === 'off';
                  const hasAny = Boolean(flowRule || nodeRules.length > 0);
                  return (
                    <button
                      key={ev}
                      type='button'
                      title={eventLabel(ev, 'trigger')}
                      onClick={() => {
                        if (flowRule) openEditRuleDrawer(flowRule);
                        else openPreviewDrawer(ev);
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-primary/60 hover:bg-primary/5',
                        isOff
                          ? 'border-border text-muted-foreground line-through opacity-75'
                          : hasAny
                            ? 'border-primary/35 bg-primary/5 font-medium text-primary'
                            : 'border-border bg-background text-foreground',
                      )}
                    >
                      {hasAny && !isOff ? (
                        <span
                          aria-hidden
                          className='size-1.5 shrink-0 rounded-full bg-primary'
                        />
                      ) : null}
                      <span>{eventLabel(ev, 'name')}</span>
                      {nodeRules.length > 0 ? (
                        <span className='text-xs font-normal text-muted-foreground'>
                          {t('admin.notice.nodeRuleCount', {
                            count: nodeRules.length,
                          })}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 2: Custom Rules (hidden when muted, and where a version cannot have any) */}
      {!isMuted && !defaultsOnly ? (
        <section
          aria-labelledby='approval-notice-rules-heading'
          className='grid min-w-0 gap-2.5'
        >
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <h2
              id='approval-notice-rules-heading'
              className='text-sm font-semibold tracking-tight'
            >
              {t('admin.notice.customRulesSection')}
            </h2>
            {canDesign ? (
              <Button
                type='button'
                size='sm'
                onClick={() => openAddRuleDrawer()}
              >
                <Plus aria-hidden className='size-3.5' />
                {t('admin.notice.addCustomRule')}
              </Button>
            ) : null}
          </div>

          <div className='overflow-hidden rounded-lg border bg-card'>
            {allRows.length > 0 ? (
              <div className='overflow-x-auto'>
                <Table>
                  <TableHeader className='bg-muted/40'>
                    <TableRow className='hover:bg-transparent'>
                      <TableHead className='w-[20%]'>
                        {t('admin.notice.event')}
                      </TableHead>
                      <TableHead className='w-[20%]'>
                        {t('admin.notice.scopeColumn')}
                      </TableHead>
                      <TableHead className='w-[32%]'>
                        {t('admin.notice.channels')}
                      </TableHead>
                      <TableHead className='w-[18%]'>
                        {t('admin.notice.copyColumn')}
                      </TableHead>
                      <TableHead className='w-[10%] text-right'>
                        {t('admin.notice.enabledColumn')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allRows.map((row, idx) => {
                      const sameAsPrev =
                        idx > 0 && allRows[idx - 1].event === row.event;
                      const sameAsNext =
                        idx < allRows.length - 1 &&
                        allRows[idx + 1].event === row.event;
                      const isNodeScope = row.scope !== 'flow';
                      const isEnabled = row.deliveryMode !== 'off';
                      const isRedundant =
                        row.redundant ||
                        (row.deliveryMode === 'inherit' && !row.customCopy);
                      const basis = eventContext(row.event, extensions);
                      const baseCh = inheritedEventChannels(
                        config,
                        row.event,
                        row.scope,
                        basis,
                        resolveRule,
                        readyChannelTypes,
                      );
                      const evName = eventLabel(row.event, 'name');

                      return (
                        <TableRow
                          key={row.key}
                          onClick={() => openEditRuleDrawer(row)}
                          className='cursor-pointer'
                        >
                          <TableCell
                            className={cn(
                              'whitespace-normal',
                              !isEnabled && 'opacity-60',
                              sameAsNext && 'border-b-transparent',
                            )}
                          >
                            {sameAsPrev ? null : (
                              <div className='flex flex-wrap items-center gap-1.5 font-medium'>
                                <span>{evName}</span>
                                <Badge
                                  variant='secondary'
                                  className='font-normal text-muted-foreground'
                                >
                                  {eventLabel(row.event, 'recipients')}
                                </Badge>
                              </div>
                            )}
                          </TableCell>
                          <TableCell
                            className={cn(
                              'whitespace-nowrap',
                              !isEnabled && 'opacity-60',
                            )}
                          >
                            <span
                              className={cn(
                                'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                                isNodeScope
                                  ? 'border-primary/30 bg-primary/5 text-primary'
                                  : 'border-border bg-background text-muted-foreground',
                              )}
                            >
                              {scopeTitle(row.scope)}
                            </span>
                          </TableCell>
                          {isRedundant ? (
                            <TableCell
                              colSpan={2}
                              className='whitespace-normal'
                            >
                              <div className='flex flex-wrap items-center gap-2 text-xs'>
                                <Badge
                                  variant='outline'
                                  className='border-(--status-warning)/40 bg-(--status-warning-background) text-(--status-warning)'
                                >
                                  {t('admin.notice.redundantBadge')}
                                </Badge>
                                <span className='text-muted-foreground'>
                                  {canDesign
                                    ? t('admin.notice.redundantHint')
                                    : t('admin.notice.redundantReadOnlyHint')}
                                </span>
                                {canDesign ? (
                                  <Button
                                    type='button'
                                    variant='link'
                                    size='xs'
                                    className='h-auto p-0'
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveRedundant(row);
                                    }}
                                  >
                                    {t('admin.notice.removeRule')}
                                  </Button>
                                ) : null}
                              </div>
                            </TableCell>
                          ) : (
                            <>
                              <TableCell
                                className={cn(
                                  'whitespace-normal',
                                  !isEnabled && 'opacity-60',
                                )}
                              >
                                {!isEnabled ? (
                                  <span className='text-sm font-medium text-(--status-warning)'>
                                    {t('admin.notice.deliveryOff')}
                                  </span>
                                ) : row.deliveryMode === 'custom' ? (
                                  <span className='inline-flex flex-wrap items-center gap-1.5 text-sm'>
                                    <span>{formatChannels(row.channels)}</span>
                                    <Badge
                                      variant='secondary'
                                      className='bg-primary/10 text-primary'
                                    >
                                      {t('admin.notice.deliveryOverrideBadge')}
                                    </Badge>
                                  </span>
                                ) : (
                                  <span className='text-sm text-muted-foreground'>
                                    {t('admin.notice.deliveryFollowApproval', {
                                      channels: baseCh.length
                                        ? formatChannels(baseCh)
                                        : t('admin.notice.deliveryOff'),
                                    })}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell
                                className={cn(
                                  'whitespace-normal',
                                  !isEnabled && 'opacity-60',
                                )}
                              >
                                {row.customCopy ? (
                                  <div className='flex flex-wrap items-center gap-1'>
                                    <Badge
                                      variant='secondary'
                                      className='bg-primary/10 text-primary'
                                    >
                                      {t('admin.notice.copyCustomBadge')}
                                    </Badge>
                                    {row.overrideChannels.length > 0 ? (
                                      <Badge
                                        variant='secondary'
                                        className='font-normal text-muted-foreground'
                                      >
                                        +{formatChannels(row.overrideChannels)}
                                      </Badge>
                                    ) : null}
                                  </div>
                                ) : !isEnabled ? (
                                  <span className='text-sm text-muted-foreground'>
                                    —
                                  </span>
                                ) : (
                                  <span className='text-sm text-muted-foreground'>
                                    {isNodeScope
                                      ? t('admin.notice.copyFollowApproval')
                                      : t('admin.notice.copyGlobalDefault')}
                                  </span>
                                )}
                              </TableCell>
                            </>
                          )}
                          <TableCell
                            className='text-right'
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Switch
                              checked={isEnabled}
                              disabled={!canDesign}
                              aria-label={t('admin.notice.enableRuleAria', {
                                name: evName,
                              })}
                              onCheckedChange={(checked) =>
                                handleToggleRuleSwitch(row, checked)
                              }
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className='grid justify-items-center gap-1 px-4 py-7 text-center'>
                <p className='text-sm font-medium'>
                  {t('admin.notice.emptyRulesTitle')}
                </p>
                <p className='text-xs text-muted-foreground'>
                  {t('admin.notice.emptyRulesDesc')}
                </p>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* RIGHT-HAND SHEET DRAWER */}
      <Sheet
        open={drawer !== null}
        onOpenChange={(open) => {
          if (!open) leaveDrawer(closeDrawer);
        }}
      >
        <SheetContent
          showCloseButton={false}
          className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
        >
          {drawer?.kind === 'preview-event'
            ? (() => {
                const chs = approvalBaseChannels(config, readyChannelTypes);
                const activeCh = chs.includes(drawer.previewChannel)
                  ? drawer.previewChannel
                  : (chs[0] ?? fallbackPreviewChannel);
                const rendered = renderTemplatePreview({
                  event: drawer.event,
                  scope: 'flow',
                  channel: activeCh,
                  language: drawer.language,
                });
                const evName = eventLabel(drawer.event, 'name');
                const recipient = eventLabel(drawer.event, 'recipients');
                return (
                  <>
                    <SheetHeader className='border-b pr-12'>
                      <SheetTitle className='flex flex-wrap items-center gap-2'>
                        <span>{evName}</span>
                        <Badge
                          variant='secondary'
                          className='font-normal text-muted-foreground'
                        >
                          {recipient}
                        </Badge>
                      </SheetTitle>
                      <SheetDescription>
                        {eventLabel(drawer.event, 'trigger')}
                      </SheetDescription>
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        className='absolute top-3 right-3'
                        aria-label={t('admin.notice.closeDrawer')}
                        onClick={closeDrawer}
                      >
                        <X className='size-4' />
                      </Button>
                    </SheetHeader>
                    <div className='flex-1 space-y-4 overflow-y-auto p-4 sm:p-5'>
                      <div className='rounded-lg border bg-muted/50 px-3 py-2.5 text-xs leading-5 text-foreground'>
                        {chs.length
                          ? t(
                              canDesign
                                ? 'admin.notice.previewBanner'
                                : 'admin.notice.previewReadOnlyBanner',
                              { channels: formatChannels(chs) },
                            )
                          : t('admin.notice.noChannels')}
                      </div>
                      <div className='space-y-3'>
                        <div className='flex flex-wrap items-center justify-between gap-2'>
                          <h3 className='text-sm font-medium text-foreground'>
                            {t('admin.notice.previewDefaultHeading')}
                          </h3>
                          <Select
                            value={drawer.language}
                            onValueChange={(next) => {
                              if (next)
                                setDrawer({ ...drawer, language: next });
                            }}
                          >
                            <SelectTrigger
                              size='sm'
                              aria-label={t('admin.notice.language')}
                              className='w-auto'
                            >
                              <SelectValue>
                                {getLocaleDisplayName(
                                  drawer.language,
                                  language0,
                                )}
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {languages.map((lang) => (
                                <SelectItem key={lang} value={lang}>
                                  {getLocaleDisplayName(lang, language0)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <NoticePreviewCard
                          eventName={evName}
                          recipientRole={recipient}
                          channel={activeCh}
                          channelLabel={channelLabel}
                          availableChannels={chs}
                          onSelectChannel={(next) =>
                            setDrawer({ ...drawer, previewChannel: next })
                          }
                          language={drawer.language}
                          preview={rendered.preview}
                          samplePerson={sampleText('samplePerson')}
                          sampleNodeName={rendered.sampleNodeName}
                          loading={sampleLoading}
                        />
                      </div>
                    </div>
                    <div className='flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5'>
                      {globalTemplatesPath ? (
                        <Link
                          to={globalTemplateLink(
                            globalTemplatesPath,
                            drawer.event,
                          )}
                          className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
                        >
                          {t('admin.notice.editGlobalDefault')}
                          <ArrowUpRight aria-hidden className='size-3.5' />
                        </Link>
                      ) : (
                        <span />
                      )}
                      <div className='flex items-center gap-2'>
                        <Button
                          type='button'
                          variant='outline'
                          onClick={closeDrawer}
                        >
                          {t('admin.notice.closeDrawer')}
                        </Button>
                        {canDesign ? (
                          <Button
                            type='button'
                            onClick={() =>
                              openAddRuleDrawer({
                                event: drawer.event,
                                scope: 'flow',
                                language: drawer.language,
                              })
                            }
                          >
                            {t('admin.notice.addRuleForEvent')}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </>
                );
              })()
            : drawer?.kind === 'rule'
              ? (() => {
                  const {
                    mode: dMode,
                    original,
                    draft,
                    language,
                    copyTab,
                  } = drawer;
                  const basis = eventContext(draft.event, extensions);
                  const nodeScoped = isNodeEvent(basis);
                  const isNodeScope = draft.scope !== 'flow';
                  const baseCh = inheritedEventChannels(
                    config,
                    draft.event,
                    draft.scope,
                    basis,
                    resolveRule,
                    readyChannelTypes,
                  );
                  const effCh =
                    draft.deliveryMode === 'off'
                      ? []
                      : draft.deliveryMode === 'custom'
                        ? draft.channels
                        : baseCh;
                  const eligibleNodes = nodeScoped
                    ? nodes.filter((n) => nodeEvents(n.type).includes(basis))
                    : [];
                  const scopeOptions: {
                    value: CustomRuleScope;
                    label: string;
                  }[] = [
                    { value: 'flow', label: t('admin.notice.scopeFlow') },
                    ...eligibleNodes.map((n) => ({
                      value: `node:${n.key}` as CustomRuleScope,
                      label: t('admin.notice.scopeNode', {
                        name: nodeName(t, n, text),
                      }),
                    })),
                  ];

                  const duplicateRow = allRows.find(
                    (r) =>
                      r.event === draft.event &&
                      r.scope === draft.scope &&
                      !(
                        original &&
                        r.event === original.event &&
                        r.scope === original.scope
                      ),
                  );

                  const hasCopy = hasCustomCopyContent(draft);
                  // An event that is not sent has no use for its text, unless a reported problem in it is being fixed.
                  const showsCopy =
                    draft.deliveryMode !== 'off' || Boolean(urlPart);
                  const sortedDraftChannels = sortNoticeChannels(
                    draft.channels,
                  );
                  const hasChannelDiff =
                    draft.deliveryMode === 'off' ||
                    (draft.deliveryMode === 'custom' &&
                      (sortedDraftChannels.length !== baseCh.length ||
                        sortedDraftChannels.some(
                          (ch, idx) => ch !== baseCh[idx],
                        )));
                  const isAllDefault =
                    draft.deliveryMode === 'inherit' && !draft.customCopy;
                  const invalidLocale = !readLocaleObject(
                    files[localeFile(language)],
                  );
                  const isNoOp = !hasChannelDiff && !hasCopy && !invalidLocale;
                  // Saving it would send nothing without saying so, which “Do not send” is for.
                  const lacksChannels =
                    draft.deliveryMode === 'custom' &&
                    draft.channels.length === 0;

                  const updateDraft = (
                    patch: Partial<CustomRuleDraft>,
                    extra?: Partial<
                      Pick<
                        Extract<DrawerState, { kind: 'rule' }>,
                        'language' | 'copyTab' | 'previewChannel'
                      >
                    >,
                  ) => {
                    setDrawer({
                      ...drawer,
                      ...extra,
                      draft: { ...draft, ...patch },
                    });
                  };

                  const channelTabs = sortNoticeChannels(
                    Object.keys(draft.channelCopy),
                  );
                  const activeCopyTab =
                    copyTab === DEFAULT_TEMPLATE_CHANNEL ||
                    channelTabs.includes(copyTab)
                      ? copyTab
                      : DEFAULT_TEMPLATE_CHANNEL;
                  const remainingCopyChannels = allChannelTypes.filter(
                    (ch) => !channelTabs.includes(ch),
                  );
                  const availPrevChannels = effCh.length
                    ? effCh
                    : selectableChannels.length
                      ? selectableChannels
                      : [DEFAULT_TEMPLATE_CHANNEL];
                  const previewCh =
                    activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                      ? availPrevChannels.includes(drawer.previewChannel)
                        ? drawer.previewChannel
                        : availPrevChannels[0]
                      : activeCopyTab;

                  const sharedSlotParts: TemplateParts =
                    draft.defaultCopy[language] ?? {};
                  const sharedOtherLocale = languages.find((lang) => {
                    if (lang === language) return false;
                    const parts = draft.defaultCopy[lang];
                    return Boolean(parts?.title?.trim() || parts?.body?.trim());
                  });
                  const effectiveSharedParts: TemplateParts | undefined =
                    sharedSlotParts.title?.trim() ||
                    sharedSlotParts.body?.trim()
                      ? sharedSlotParts
                      : sharedOtherLocale
                        ? draft.defaultCopy[sharedOtherLocale]
                        : undefined;

                  const currentSlotParts: TemplateParts =
                    activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                      ? sharedSlotParts
                      : (draft.channelCopy[activeCopyTab]?.[language] ?? {});

                  const otherLocaleWithText = languages.find((lang) => {
                    if (lang === language) return false;
                    const parts =
                      activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                        ? draft.defaultCopy[lang]
                        : draft.channelCopy[activeCopyTab]?.[lang];
                    return Boolean(parts?.title?.trim() || parts?.body?.trim());
                  });
                  const missingCurrentLocale =
                    draft.customCopy &&
                    !currentSlotParts.title?.trim() &&
                    !currentSlotParts.body?.trim() &&
                    Boolean(otherLocaleWithText);

                  const activeOverrideText: TemplateParts | undefined =
                    !draft.customCopy
                      ? undefined
                      : activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                        ? effectiveSharedParts
                        : currentSlotParts.title?.trim() ||
                            currentSlotParts.body?.trim()
                          ? currentSlotParts
                          : otherLocaleWithText
                            ? draft.channelCopy[activeCopyTab]?.[
                                otherLocaleWithText
                              ]
                            : undefined;

                  const rendered = renderTemplatePreview({
                    event: draft.event,
                    scope: draft.scope,
                    channel: previewCh,
                    language,
                    overrideText: activeOverrideText,
                    sharedFallbackText:
                      draft.customCopy &&
                      activeCopyTab !== DEFAULT_TEMPLATE_CHANNEL
                        ? effectiveSharedParts
                        : undefined,
                    isSharedText:
                      draft.customCopy &&
                      activeCopyTab === DEFAULT_TEMPLATE_CHANNEL,
                  });

                  const evName = eventLabel(draft.event, 'name');
                  const recipient = eventLabel(draft.event, 'recipients');

                  const allowedVariables = new Set([
                    ...noticeVariables(basis, []),
                    ...seatFields(basis),
                    ...(extensions
                      .find((e) => e.event === draft.event)
                      ?.variables.map((v) => v.name) ?? []),
                  ]);
                  const extVars =
                    extensions.find((e) => e.event === draft.event)
                      ?.variables ?? [];
                  const variableGroups: NoticeVariableGroup[] = [
                    ...groups.map((g) => ({
                      key: g.key,
                      label: t(`admin.notice.variableGroups.${g.key}`),
                      items: (g.key === 'people'
                        ? [...g.items, ...seatFields(basis)]
                        : g.items
                      )
                        .filter((name) => allowedVariables.has(name))
                        .map((name) => ({
                          name,
                          description: noticeText(
                            `admin.notice.variables.${name}`,
                          ),
                        })),
                    })),
                    {
                      key: 'extension',
                      items: extVars.map((v) => ({
                        name: v.name,
                        description: label(v.description),
                      })),
                    },
                    {
                      key: 'fields',
                      label: t('admin.notice.variableGroups.fields'),
                      items: rendered.visibleFields.map((f) => ({
                        name: `values.${f.name}`,
                        description: f.title,
                      })),
                    },
                  ];
                  // What an empty field sends. The shared text is not read through the channel previewed below it.
                  const inherited = inheritedCopy({
                    event: draft.event,
                    scope: draft.scope,
                    channel: activeCopyTab,
                    language,
                    shared:
                      activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                        ? undefined
                        : effectiveSharedParts,
                  });

                  const handleCopyInput = (part: TemplatePart, val: string) => {
                    if (activeCopyTab === DEFAULT_TEMPLATE_CHANNEL) {
                      const prevLang = draft.defaultCopy[language] ?? {};
                      const nextLang: TemplateParts = {
                        ...prevLang,
                        [part]: val,
                      };
                      updateDraft({
                        defaultCopy: {
                          ...draft.defaultCopy,
                          [language]: nextLang,
                        },
                      });
                    } else {
                      const prevCh = draft.channelCopy[activeCopyTab] ?? {};
                      const prevLang = prevCh[language] ?? {};
                      updateDraft({
                        channelCopy: {
                          ...draft.channelCopy,
                          [activeCopyTab]: {
                            ...prevCh,
                            [language]: { ...prevLang, [part]: val },
                          },
                        },
                      });
                    }
                  };

                  const renderCopyActions = (
                    part: TemplatePart,
                    fieldLabel: string,
                  ) => {
                    if (!canDesign) return null;
                    const currentVal = currentSlotParts[part] ?? '';
                    const update = (nextVal: string) =>
                      handleCopyInput(part, nextVal);
                    return (
                      <span className='ml-auto flex flex-wrap items-center justify-end gap-1'>
                        {!currentVal && inherited[part] && !invalidLocale ? (
                          <Button
                            type='button'
                            variant='ghost'
                            size='xs'
                            aria-label={`${t('admin.notice.fillInherited')} (${fieldLabel})`}
                            onClick={() =>
                              writeCopy(
                                part,
                                inherited[part],
                                inherited[part].length,
                                update,
                              )
                            }
                          >
                            {t('admin.notice.fillInherited')}
                          </Button>
                        ) : null}
                        <NoticeVariableMenu
                          groups={variableGroups}
                          onInsert={(name) =>
                            insertVariableIntoDraft(
                              part,
                              currentVal,
                              name,
                              update,
                            )
                          }
                        />
                      </span>
                    );
                  };

                  const handleDeleteCurrentRule = () => {
                    if (!original) return;
                    const key = ruleKey(original.event, original.scope);
                    setRedundantKeys((prev) => prev.filter((k) => k !== key));
                    if (persistedKeySet.has(key)) {
                      editor?.deleteRule(original);
                    }
                    closeDrawer();
                    toaster.show({
                      type: 'info',
                      title: t('admin.notice.ruleRemoved'),
                    });
                  };

                  const handleSaveCurrentRule = () => {
                    if (!canDesign || duplicateRow || isNoOp || lacksChannels)
                      return;
                    const off = draft.deliveryMode === 'off';
                    // While the text is hidden, keep what was saved before rather than edits nobody sees.
                    const copy = showsCopy ? draft : drawer.initial;
                    const keepCopy = hasCustomCopyContent(copy);
                    const cleaned: CustomRuleDraft = {
                      ...draft,
                      channels: off ? [] : draft.channels,
                      customCopy: keepCopy,
                      defaultCopy: keepCopy ? copy.defaultCopy : {},
                      channelCopy: keepCopy ? copy.channelCopy : {},
                    };
                    const newKey = ruleKey(cleaned.event, cleaned.scope);
                    setRedundantKeys((prev) =>
                      prev.filter(
                        (k) =>
                          k !== newKey &&
                          (!original ||
                            k !== ruleKey(original.event, original.scope)),
                      ),
                    );
                    editor?.saveRule(cleaned, original);
                    closeDrawer();
                    toaster.show({
                      type: 'success',
                      title:
                        dMode === 'add'
                          ? t('admin.notice.ruleAddedToast', {
                              event: eventLabel(cleaned.event, 'name'),
                              scope: scopeTitle(cleaned.scope),
                            })
                          : t('admin.notice.ruleSavedToast'),
                    });
                  };

                  return (
                    <>
                      <SheetHeader className='border-b pr-12'>
                        <SheetTitle className='flex flex-wrap items-center gap-2'>
                          <span>
                            {!canDesign
                              ? t('admin.notice.viewRuleTitle')
                              : dMode === 'add'
                                ? t('admin.notice.addRuleTitle')
                                : t('admin.notice.editRuleTitle')}
                          </span>
                          {dMode === 'edit' ? (
                            <span
                              className={cn(
                                'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                                isNodeScope
                                  ? 'border-primary/30 bg-primary/5 text-primary'
                                  : 'border-border bg-background text-muted-foreground',
                              )}
                            >
                              {scopeTitle(draft.scope)}
                            </span>
                          ) : null}
                        </SheetTitle>
                        <SheetDescription>
                          {canDesign
                            ? t('admin.notice.ruleDrawerDesc')
                            : eventLabel(draft.event, 'trigger')}
                        </SheetDescription>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon-sm'
                          className='absolute top-3 right-3'
                          aria-label={t('admin.notice.closeDrawer')}
                          onClick={() => leaveDrawer(closeDrawer)}
                        >
                          <X className='size-4' />
                        </Button>
                      </SheetHeader>

                      <div className='flex-1 space-y-5 overflow-y-auto p-4 sm:p-5'>
                        {/* 1. Target Event & Scope */}
                        <div className='grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2'>
                          <div className='flex min-w-0 flex-col gap-1.5'>
                            <Label htmlFor='rule-event-select'>
                              {t('admin.notice.event')}
                            </Label>
                            <Select
                              value={draft.event}
                              disabled={!canDesign}
                              onValueChange={(nextEv) => {
                                if (!nextEv) return;
                                const nextBasis = eventContext(
                                  nextEv,
                                  extensions,
                                );
                                const scopedNode = nodes.find(
                                  (n) => n.key === scopeNodeKey(draft.scope),
                                );
                                updateDraft({
                                  event: nextEv,
                                  scope:
                                    scopedNode &&
                                    nodeEvents(scopedNode.type).includes(
                                      nextBasis,
                                    )
                                      ? draft.scope
                                      : 'flow',
                                });
                              }}
                            >
                              <SelectTrigger
                                id='rule-event-select'
                                className='w-full min-w-0'
                              >
                                <SelectValue className='min-w-0 overflow-hidden'>
                                  <span className='truncate'>
                                    {`${evName} (${recipient})`}
                                  </span>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {events.map((ev) => (
                                  <SelectItem key={ev} value={ev}>
                                    {`${eventLabel(ev, 'name')} (${eventLabel(ev, 'recipients')})`}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className='flex min-w-0 flex-col gap-1.5'>
                            <Label htmlFor='rule-scope-select'>
                              {t('admin.notice.scopeColumn')}
                            </Label>
                            <Select
                              value={draft.scope}
                              disabled={!canDesign || !nodeScoped}
                              onValueChange={(nextScope) => {
                                if (nextScope)
                                  updateDraft({
                                    scope: nextScope,
                                  });
                              }}
                            >
                              <SelectTrigger
                                id='rule-scope-select'
                                className='w-full min-w-0'
                              >
                                <SelectValue className='min-w-0 overflow-hidden'>
                                  <span className='truncate'>
                                    {scopeTitle(draft.scope)}
                                  </span>
                                </SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                {scopeOptions.map((opt) => {
                                  const taken = allRows.some(
                                    (r) =>
                                      r.event === draft.event &&
                                      r.scope === opt.value &&
                                      !(
                                        original &&
                                        r.event === original.event &&
                                        r.scope === original.scope
                                      ),
                                  );
                                  return (
                                    <SelectItem
                                      key={opt.value}
                                      value={opt.value}
                                    >
                                      {opt.label}
                                      {taken
                                        ? t('admin.notice.scopeTaken')
                                        : ''}
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {duplicateRow ? (
                          <div
                            role='alert'
                            className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) px-3 py-2.5 text-xs text-(--status-warning)'
                          >
                            <span>
                              {t('admin.notice.duplicateRuleWarning', {
                                event: evName,
                                scope: scopeTitle(draft.scope),
                              })}
                            </span>
                            <Button
                              type='button'
                              variant='outline'
                              size='xs'
                              onClick={() =>
                                leaveDrawer(() =>
                                  openEditRuleDrawer(duplicateRow),
                                )
                              }
                            >
                              {t('admin.notice.openExistingRule')}
                            </Button>
                          </div>
                        ) : null}

                        {/* 2. Decoupled Delivery Channels */}
                        <div className='space-y-3 border-t pt-4'>
                          <h3 className='text-sm font-medium text-foreground'>
                            {t('admin.notice.channels')}
                          </h3>
                          <RadioGroup
                            aria-label={t('admin.notice.channels')}
                            value={draft.deliveryMode}
                            disabled={!canDesign}
                            onValueChange={(value) => {
                              const deliveryMode = value as RuleDeliveryMode;
                              updateDraft({
                                deliveryMode,
                                channels:
                                  deliveryMode === 'custom' &&
                                  draft.channels.length === 0
                                    ? [
                                        ...(baseCh.length
                                          ? baseCh
                                          : selectableChannels),
                                      ]
                                    : draft.channels,
                              });
                            }}
                            className='grid-cols-1 sm:grid-cols-3'
                          >
                            {(
                              [
                                {
                                  value: 'inherit' as const,
                                  title: t('admin.notice.ruleDeliveryInherit'),
                                  desc: baseCh.length
                                    ? formatChannels(baseCh)
                                    : readyChannelTypes.length
                                      ? t('admin.notice.ruleDeliveryPaused')
                                      : t('admin.notice.noChannels'),
                                  danger: false,
                                },
                                {
                                  value: 'custom' as const,
                                  title: t('admin.notice.ruleDeliveryCustom'),
                                  desc: t(
                                    'admin.notice.ruleDeliveryCustomDesc',
                                  ),
                                  danger: false,
                                },
                                {
                                  value: 'off' as const,
                                  title: t('admin.notice.ruleDeliveryOff'),
                                  desc: t('admin.notice.ruleDeliveryOffDesc'),
                                  danger: true,
                                },
                              ] as const
                            ).map((option) => {
                              const checked =
                                draft.deliveryMode === option.value;
                              return (
                                <label
                                  key={option.value}
                                  data-checked={String(checked)}
                                  className={cn(
                                    'flex min-w-0 items-start gap-2 rounded-lg border px-2.5 py-2 transition-colors',
                                    canDesign
                                      ? 'cursor-pointer hover:bg-muted/50'
                                      : 'cursor-default opacity-80',
                                    checked &&
                                      !option.danger &&
                                      'border-primary bg-primary/5',
                                    checked &&
                                      option.danger &&
                                      'border-(--status-warning)/60 bg-(--status-warning-background)',
                                  )}
                                >
                                  <RadioGroupItem
                                    value={option.value}
                                    className='mt-0.5'
                                  />
                                  <span className='grid min-w-0 gap-0.5'>
                                    <span className='text-sm leading-5 font-medium text-foreground'>
                                      {option.title}
                                    </span>
                                    <span className='truncate text-xs text-muted-foreground'>
                                      {option.desc}
                                    </span>
                                  </span>
                                </label>
                              );
                            })}
                          </RadioGroup>

                          {draft.deliveryMode === 'custom' ? (
                            <div className='rounded-lg bg-muted/60 px-3 py-2.5'>
                              {allChannelTypes.length > 0 ? (
                                <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                                  {allChannelTypes.map((ch) => {
                                    const checked = draft.channels.includes(ch);
                                    const lockLast =
                                      checked && draft.channels.length === 1;
                                    const isReady = isChannelReady(ch);
                                    return (
                                      <div
                                        key={ch}
                                        className='inline-flex items-center gap-1.5 text-sm select-none'
                                      >
                                        <label className='inline-flex cursor-pointer items-center gap-2'>
                                          <Checkbox
                                            checked={checked}
                                            disabled={!canDesign || lockLast}
                                            onCheckedChange={(val) => {
                                              if (val) {
                                                updateDraft({
                                                  channels: sortNoticeChannels([
                                                    ...draft.channels,
                                                    ch,
                                                  ]),
                                                });
                                              } else if (
                                                draft.channels.length > 1
                                              ) {
                                                updateDraft({
                                                  channels:
                                                    draft.channels.filter(
                                                      (x) => x !== ch,
                                                    ),
                                                });
                                              }
                                            }}
                                          />
                                          <span>{channelLabel(ch)}</span>
                                        </label>
                                        {!isReady ? (
                                          <span className='text-xs text-muted-foreground'>
                                            (
                                            {t(
                                              'admin.notice.channelNotConfigured',
                                            )}
                                            )
                                          </span>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className='text-sm text-muted-foreground'>
                                  {t('admin.notice.noChannels')}
                                </p>
                              )}
                            </div>
                          ) : draft.deliveryMode === 'off' ? (
                            <div className='rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) px-3 py-2.5 text-xs text-(--status-warning)'>
                              {offHintFor(draft.event)}
                            </div>
                          ) : null}
                        </div>

                        {invalidLocale ? (
                          <div
                            role='alert'
                            className='flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive'
                          >
                            <span>
                              {t('admin.notice.invalid', {
                                file: localeFile(language),
                              })}
                            </span>
                            {fileLink ? (
                              <Link
                                to={fileLink(localeFile(language))}
                                className='font-medium underline'
                              >
                                {localeFile(language)}
                              </Link>
                            ) : null}
                          </div>
                        ) : null}

                        {/* 3. Decoupled Message Text */}
                        {showsCopy ? (
                          <div className='space-y-3 border-t pt-4'>
                            <div className='flex flex-wrap items-center justify-between gap-2'>
                              <div className='flex flex-wrap items-center gap-1.5'>
                                <label className='inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground select-none'>
                                  <Checkbox
                                    checked={draft.customCopy}
                                    disabled={!canDesign}
                                    onCheckedChange={(val) => {
                                      updateDraft(
                                        { customCopy: Boolean(val) },
                                        { copyTab: DEFAULT_TEMPLATE_CHANNEL },
                                      );
                                    }}
                                  />
                                  <span>
                                    {t('admin.notice.customCopyToggle')}
                                  </span>
                                </label>
                                {canDesign ? (
                                  <span className='text-xs font-normal text-muted-foreground'>
                                    (
                                    {isNodeScope
                                      ? t(
                                          'admin.notice.customCopyFollowApproval',
                                        )
                                      : t(
                                          'admin.notice.customCopyFollowGlobal',
                                        )}
                                    )
                                  </span>
                                ) : null}
                              </div>
                              <Select
                                value={language}
                                onValueChange={(next) => {
                                  if (next)
                                    setDrawer({ ...drawer, language: next });
                                }}
                              >
                                <SelectTrigger
                                  size='sm'
                                  aria-label={t('admin.notice.language')}
                                  className='w-auto'
                                >
                                  <SelectValue>
                                    {getLocaleDisplayName(language, language0)}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  {languages.map((lang) => (
                                    <SelectItem key={lang} value={lang}>
                                      {getLocaleDisplayName(lang, language0)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            {!draft.customCopy ? (
                              <NoticePreviewCard
                                eventName={evName}
                                recipientRole={recipient}
                                channel={previewCh}
                                channelLabel={channelLabel}
                                availableChannels={availPrevChannels}
                                onSelectChannel={(next) =>
                                  setDrawer({ ...drawer, previewChannel: next })
                                }
                                language={language}
                                preview={rendered.preview}
                                samplePerson={sampleText('samplePerson')}
                                sampleNodeName={rendered.sampleNodeName}
                                loading={sampleLoading}
                              />
                            ) : (
                              <Tabs
                                value={activeCopyTab}
                                onValueChange={(value) =>
                                  setDrawer({
                                    ...drawer,
                                    copyTab: String(value),
                                  })
                                }
                                className='gap-3'
                              >
                                {/* Dynamic Channel Tabs */}
                                <div className='flex items-center gap-3'>
                                  <div className='-mx-1 min-w-0 flex-1 overflow-x-auto px-1'>
                                    <TabsList
                                      variant='line'
                                      aria-label={t('admin.notice.copyColumn')}
                                    >
                                      {[
                                        DEFAULT_TEMPLATE_CHANNEL,
                                        ...channelTabs,
                                      ].map((ch) => (
                                        <TabsTrigger
                                          key={ch}
                                          value={ch}
                                          className='flex-none'
                                        >
                                          {ch === DEFAULT_TEMPLATE_CHANNEL
                                            ? t('admin.notice.sharedCopyTab')
                                            : channelLabel(ch)}
                                        </TabsTrigger>
                                      ))}
                                    </TabsList>
                                  </div>
                                  {canDesign &&
                                  remainingCopyChannels.length > 0 ? (
                                    <div className='shrink-0'>
                                      <DropdownMenu>
                                        <DropdownMenuTrigger
                                          render={
                                            <Button
                                              type='button'
                                              variant='outline'
                                              size='xs'
                                              className='border-dashed text-muted-foreground'
                                            />
                                          }
                                        >
                                          <Plus
                                            aria-hidden
                                            className='size-3'
                                          />
                                          {t('admin.notice.addChannelCopy')}
                                          <ChevronDown
                                            aria-hidden
                                            className='size-3'
                                          />
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align='end'>
                                          {remainingCopyChannels.map((ch) => (
                                            <DropdownMenuItem
                                              key={ch}
                                              onClick={() => {
                                                updateDraft(
                                                  {
                                                    channelCopy: {
                                                      ...draft.channelCopy,
                                                      [ch]: {},
                                                    },
                                                  },
                                                  { copyTab: ch },
                                                );
                                              }}
                                            >
                                              {channelLabel(ch)}
                                            </DropdownMenuItem>
                                          ))}
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </div>
                                  ) : null}
                                </div>

                                <TabsContent
                                  value={activeCopyTab}
                                  className='space-y-3'
                                >
                                  {activeCopyTab !==
                                  DEFAULT_TEMPLATE_CHANNEL ? (
                                    <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
                                      <span>
                                        {t(
                                          canDesign
                                            ? 'admin.notice.channelCopyHint'
                                            : 'admin.notice.channelCopyPreviewNote',
                                          {
                                            channel:
                                              channelLabel(activeCopyTab),
                                          },
                                        )}
                                      </span>
                                      {canDesign ? (
                                        <Button
                                          type='button'
                                          variant='link'
                                          size='xs'
                                          className='h-auto p-0 text-destructive'
                                          onClick={() => {
                                            const nextCopy = {
                                              ...draft.channelCopy,
                                            };
                                            delete nextCopy[activeCopyTab];
                                            updateDraft(
                                              { channelCopy: nextCopy },
                                              {
                                                copyTab:
                                                  DEFAULT_TEMPLATE_CHANNEL,
                                              },
                                            );
                                          }}
                                        >
                                          {t('admin.notice.removeChannelCopy')}
                                        </Button>
                                      ) : null}
                                    </div>
                                  ) : null}

                                  <div className='grid gap-1.5'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                      <Label htmlFor='rule-copy-title'>
                                        {t('admin.notice.title')}
                                      </Label>
                                      {renderCopyActions(
                                        'title',
                                        t('admin.notice.title'),
                                      )}
                                    </div>
                                    <Input
                                      id='rule-copy-title'
                                      ref={(el) =>
                                        focusDiagnosedField('title', el)
                                      }
                                      value={currentSlotParts.title ?? ''}
                                      disabled={!canDesign || invalidLocale}
                                      placeholder={inherited.title}
                                      onSelect={(e) =>
                                        recordSelection(
                                          'title',
                                          e.currentTarget,
                                        )
                                      }
                                      onKeyUp={(e) =>
                                        recordSelection(
                                          'title',
                                          e.currentTarget,
                                        )
                                      }
                                      onChange={(e) =>
                                        handleCopyInput('title', e.target.value)
                                      }
                                    />
                                  </div>

                                  <div className='grid gap-1.5'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                      <Label htmlFor='rule-copy-body'>
                                        {t('admin.notice.body')}
                                      </Label>
                                      {renderCopyActions(
                                        'body',
                                        t('admin.notice.body'),
                                      )}
                                    </div>
                                    <Textarea
                                      id='rule-copy-body'
                                      ref={(el) =>
                                        focusDiagnosedField('body', el)
                                      }
                                      rows={4}
                                      value={currentSlotParts.body ?? ''}
                                      disabled={!canDesign || invalidLocale}
                                      placeholder={inherited.body}
                                      onSelect={(e) =>
                                        recordSelection('body', e.currentTarget)
                                      }
                                      onKeyUp={(e) =>
                                        recordSelection('body', e.currentTarget)
                                      }
                                      onChange={(e) =>
                                        handleCopyInput('body', e.target.value)
                                      }
                                    />
                                  </div>

                                  {missingCurrentLocale &&
                                  otherLocaleWithText ? (
                                    <div className='rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) px-3 py-2 text-xs text-(--status-warning)'>
                                      {t(
                                        canDesign
                                          ? 'admin.notice.missingTranslation'
                                          : 'admin.notice.missingTranslationReadOnly',
                                        {
                                          language: getLocaleDisplayName(
                                            language,
                                            language0,
                                          ),
                                          source: getLocaleDisplayName(
                                            otherLocaleWithText,
                                            language0,
                                          ),
                                        },
                                      )}
                                    </div>
                                  ) : null}

                                  <NoticePreviewCard
                                    eventName={evName}
                                    recipientRole={recipient}
                                    channel={previewCh}
                                    channelLabel={channelLabel}
                                    availableChannels={
                                      activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                                        ? availPrevChannels
                                        : undefined
                                    }
                                    onSelectChannel={
                                      activeCopyTab === DEFAULT_TEMPLATE_CHANNEL
                                        ? (next) =>
                                            setDrawer({
                                              ...drawer,
                                              previewChannel: next,
                                            })
                                        : undefined
                                    }
                                    language={language}
                                    preview={rendered.preview}
                                    samplePerson={sampleText('samplePerson')}
                                    sampleNodeName={rendered.sampleNodeName}
                                    loading={sampleLoading}
                                    noteText={
                                      activeCopyTab ===
                                        DEFAULT_TEMPLATE_CHANNEL &&
                                      channelTabs.includes(previewCh)
                                        ? t(
                                            'admin.notice.channelCopyPreviewNote',
                                            {
                                              channel: channelLabel(previewCh),
                                            },
                                          )
                                        : undefined
                                    }
                                    showEmailAutoLink={
                                      activeCopyTab ===
                                        DEFAULT_TEMPLATE_CHANNEL &&
                                      previewCh === 'email' &&
                                      !channelTabs.includes('email') &&
                                      Boolean(
                                        effectiveSharedParts?.body?.trim(),
                                      ) &&
                                      !hasDocumentLink(
                                        effectiveSharedParts!.body!,
                                      )
                                    }
                                  />
                                </TabsContent>
                              </Tabs>
                            )}
                          </div>
                        ) : null}

                        {/* No-op Warning Banner (shown only when all dimensions are still at default) */}
                        {isAllDefault && !duplicateRow && !invalidLocale ? (
                          <div
                            role='alert'
                            className='flex flex-wrap items-start justify-between gap-2.5 rounded-lg border border-(--status-warning)/40 bg-(--status-warning-background) px-3 py-2.5 text-xs text-(--status-warning)'
                          >
                            <div className='flex min-w-0 flex-1 items-start gap-2'>
                              <TriangleAlert
                                aria-hidden
                                className='mt-0.5 size-4 shrink-0 text-(--status-warning)'
                              />
                              <span>
                                {!canDesign
                                  ? t('admin.notice.redundantReadOnlyHint')
                                  : dMode === 'edit'
                                    ? t('admin.notice.noOpEditWarning')
                                    : t('admin.notice.noOpAddWarning')}
                              </span>
                            </div>
                            {dMode === 'edit' && canDesign ? (
                              <Button
                                type='button'
                                variant='outline'
                                size='xs'
                                onClick={handleDeleteCurrentRule}
                              >
                                {t('admin.notice.deleteAndRestore')}
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>

                      <div className='flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 sm:px-5'>
                        {dMode === 'edit' && canDesign ? (
                          <Button
                            type='button'
                            variant='link'
                            className='px-0 text-destructive'
                            onClick={handleDeleteCurrentRule}
                          >
                            {t('admin.notice.deleteRule')}
                          </Button>
                        ) : (
                          <span />
                        )}
                        <div className='flex items-center gap-2'>
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => leaveDrawer(closeDrawer)}
                          >
                            {canDesign
                              ? t('admin.notice.cancel')
                              : t('admin.notice.closeDrawer')}
                          </Button>
                          {canDesign ? (
                            <Button
                              type='button'
                              disabled={
                                Boolean(duplicateRow) ||
                                isNoOp ||
                                invalidLocale ||
                                lacksChannels
                              }
                              onClick={handleSaveCurrentRule}
                            >
                              {t('admin.notice.saveRule')}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </>
                  );
                })()
              : null}
        </SheetContent>
      </Sheet>
      <AlertDialog
        open={pendingDiscard !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDiscard(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.notice.discardTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.notice.discardHint')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t('admin.fields.keepEditing')}
            </AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                setPendingDiscard(null);
                pendingDiscard?.proceed();
              }}
            >
              {t('admin.environmentPeople.discard')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
