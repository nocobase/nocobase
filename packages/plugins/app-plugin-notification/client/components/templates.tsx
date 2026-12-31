import {
  ApiClientError,
  ListEmpty,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import { getLocaleDisplayName } from '@nocobase/i18n';
import { cn } from 'cn';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FileTextIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import type {
  NotificationKindChannelPolicy,
  NotificationTemplateText,
  NotificationTemplateView,
} from '@nocobase/notification/shared';
import type {
  NotificationChannelView,
  NotificationKindListItem,
} from '../settings/api.js';
import {
  useCanManageNotifications,
  useLoaded,
  useSettingsApi,
  type Loaded,
} from '../settings/hooks.js';
import {
  CHANNEL_FAMILIES,
  useChannelTypeDisplay,
} from '../settings/channel-display.js';
import { FamilyIcon, LoadState, ToneBadge } from '../settings/shared.js';
import { failureMessage, formatTime, useNotificationText } from '../text.js';
import { listLanguages, pickPreviewLocale } from '../template-language.js';
import {
  isValidDraft,
  savedDraft,
  type TemplateDraft,
} from './template-draft.js';
import { TemplateEditor } from './template-editor.js';
import { MobileFilterField, MobileFilterSheet } from './mobile-filter-sheet.js';
import { useIsPhone } from './use-is-phone.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog.js';
import { Alert, AlertDescription, AlertTitle } from './ui/alert.js';
import { Button } from './ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';
import { Input } from './ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet.js';
import { Spinner } from './ui/spinner.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.js';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

/** Cell spacing of the settings page's tables, as in `DataTable`. */
const CELL = 'px-3 py-2.5 whitespace-normal';

/** The tab of the text every channel shares; the other tabs are named after their channel type. */
const SHARED_TAB = 'default';

const textKey = (value: NotificationTemplateText): string =>
  typeof value === 'string' ? value : `${value.ns}:${value.key}`;

/** A kind's own policies, without the per-event ones its sender chooses. */
function declaredPolicies(
  item: NotificationTemplateView,
): readonly NotificationKindChannelPolicy[] {
  // `sendDirect()` names its channel itself, so the declared policies do not apply to a direct-only template.
  if (item.deliveryMode === 'direct-only') return [];
  return item.policies?.filter(({ policy }) => policy !== 'sender') ?? [];
}

/** The message families with an enabled channel, or `undefined` while channels are unknown. */
function configuredFamilies(
  channels: readonly NotificationChannelView[] | undefined,
): ReadonlySet<string> | undefined {
  return channels
    ? new Set(
        channels
          .filter((channel) => channel.enabled)
          .map((channel) => channel.channelType),
      )
    : undefined;
}

/** A warning icon beside a column heading, saying on hover and keyboard focus that the family has no enabled channel. */
function NoChannelHint({ label }: { readonly label: string }): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-xs'
            aria-label={label}
          />
        }
      >
        <TriangleAlertIcon
          aria-hidden='true'
          className='size-3.5 text-(--status-warning)'
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The notification kinds plugins registered: grouped by category, with their channel policy per message family, and
 * the details, text and a preview in a drawer. The host owns routing, page framing and permission grants.
 */
export function NotificationKinds({
  selectedId,
  onSelect,
  loaded: givenLoaded,
  reload: givenReload,
  channels,
}: {
  /** The kind whose details are open in the drawer; the host keeps it in its URL. */
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  /** The kinds the host loaded; loaded here when absent. */
  readonly loaded?: Loaded<readonly NotificationKindListItem[]>;
  readonly reload?: () => void;
  /** The configured channels, to tell which message families have one; without them the page does not say. */
  readonly channels?: readonly NotificationChannelView[];
}): ReactElement {
  const api = useSettingsApi();
  const { t, text } = useNotificationText();
  const isPhone = useIsPhone();
  const [ownLoaded, ownReload] = useLoaded<
    readonly NotificationKindListItem[] | undefined
  >(
    () => (givenLoaded ? Promise.resolve(undefined) : api.kinds()),
    givenLoaded ? 'kinds:given' : 'kinds',
  );
  const loaded: Loaded<readonly NotificationKindListItem[] | undefined> =
    givenLoaded ?? ownLoaded;
  const reload = givenReload ?? ownReload;
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState('all');
  const [family, setFamily] = useState('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'customized' | 'channel'
  >('all');
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const items = loaded.state === 'ready' ? (loaded.data ?? []) : undefined;
  const hasChannelOverrides = Boolean(
    items?.some((item) => item.channelOverrides),
  );
  const hasEditableSummaries = Boolean(
    items?.some((item) => item.templateSummary),
  );
  const configured = configuredFamilies(channels);
  const categoryEntries = new Map<string, NotificationTemplateText>();
  for (const item of items ?? [])
    categoryEntries.set(textKey(item.category), item.category);
  const categories = [...categoryEntries];
  // One column per message family a kind declares a policy for, so a channel of another type adds no column.
  const used = new Set(
    (items ?? []).flatMap((item) =>
      declaredPolicies(item).map(({ type }) => type),
    ),
  );
  const families = [
    ...CHANNEL_FAMILIES.filter((value) => used.has(value)),
    ...[...used].filter(
      (value) =>
        !CHANNEL_FAMILIES.includes(value as (typeof CHANNEL_FAMILIES)[number]),
    ),
  ];
  const display = useChannelTypeDisplay(channels);
  const query = search.trim().toLowerCase();
  const visible = items?.filter(
    (item) =>
      (category === 'all' || textKey(item.category) === category) &&
      (family === 'all' ||
        declaredPolicies(item).some((policy) => policy.type === family)) &&
      (statusFilter === 'all' ||
        (statusFilter === 'customized' &&
          Boolean(item.templateSummary?.customized)) ||
        (statusFilter === 'channel' &&
          Boolean(item.templateSummary?.channels.length))) &&
      [
        text(item.name),
        text(item.category),
        text(item.trigger),
        item.contributorLabel ? text(item.contributorLabel) : '',
        item.id,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
  );
  const groups = categories
    .map(([key, label]) => ({
      key,
      label: text(label),
      items: visible?.filter((item) => textKey(item.category) === key) ?? [],
    }))
    .filter((group) => group.items.length);
  const categoryLabel = categories.find(([key]) => key === category)?.[1];
  // A kind whose sender selects its channels spans the family columns, or takes one of its own when there are none.
  const channelColumns = Math.max(families.length, 1);
  const totalColumns = channelColumns + 2 + (hasChannelOverrides ? 1 : 0);
  const filtered =
    Boolean(query) ||
    category !== 'all' ||
    family !== 'all' ||
    statusFilter !== 'all';
  const filterCount =
    (category !== 'all' ? 1 : 0) +
    (family !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);
  const statusFilterLabel =
    statusFilter === 'customized'
      ? t('templates.customizedOnly')
      : statusFilter === 'channel'
        ? t('templates.channelOverridesOnly')
        : t('templates.allTemplates');
  const close = () => {
    if (dirty) setConfirmClose(true);
    else onSelect(null);
  };
  const searchInput = (className: string) => (
    <div className={className}>
      <SearchIcon
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        ref={searchRef}
        className='pr-8 pl-8'
        aria-label={t('templates.search')}
        placeholder={t('templates.search')}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {search ? (
        <Button
          variant='ghost'
          size='icon-xs'
          className='absolute top-1/2 right-1.5 -translate-y-1/2'
          aria-label={t('deliveries.clearSearch')}
          onClick={() => setSearch('')}
        >
          <XIcon />
        </Button>
      ) : null}
    </div>
  );
  return (
    <div className='min-w-0 space-y-4'>
      {loaded.state !== 'ready' ? (
        <LoadState loaded={loaded} onRetry={reload} />
      ) : (
        <>
          {!items?.length ? null : isPhone ? (
            <div
              role='toolbar'
              aria-label={t('templates.filters')}
              className='flex items-center gap-2'
            >
              {searchInput('relative min-w-0 flex-1')}
              <MobileFilterSheet
                title={t('templates.filters')}
                count={filterCount}
                clearLabel={t('deliveries.clearFilters')}
                onClear={() => {
                  setSearch('');
                  setCategory('all');
                  setFamily('all');
                  setStatusFilter('all');
                }}
              >
                <MobileFilterField label={t('templates.category')}>
                  <Select
                    value={category}
                    onValueChange={(value) => setCategory(value ?? 'all')}
                  >
                    <SelectTrigger
                      aria-label={t('templates.category')}
                      className='w-full'
                    >
                      <SelectValue>
                        {categoryLabel
                          ? text(categoryLabel)
                          : t('templates.allCategories')}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>
                        {t('templates.allCategories')}
                      </SelectItem>
                      {categories.map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {text(label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </MobileFilterField>
                <MobileFilterField label={t('templates.channel')}>
                  <Select
                    value={family}
                    onValueChange={(value) => setFamily(value ?? 'all')}
                  >
                    <SelectTrigger
                      aria-label={t('templates.channel')}
                      className='w-full'
                    >
                      <SelectValue>
                        {family === 'all'
                          ? t('templates.allChannels')
                          : display.familyName(family)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='all'>
                        {t('templates.allChannels')}
                      </SelectItem>
                      {families.map((value) => (
                        <SelectItem key={value} value={value}>
                          {display.familyName(value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </MobileFilterField>
                {hasEditableSummaries ? (
                  <MobileFilterField label={t('templates.statusFilter')}>
                    <Select
                      value={statusFilter}
                      onValueChange={(value) =>
                        setStatusFilter(
                          (value as 'all' | 'customized' | 'channel') ?? 'all',
                        )
                      }
                    >
                      <SelectTrigger
                        aria-label={t('templates.statusFilter')}
                        className='w-full'
                      >
                        <SelectValue>{statusFilterLabel}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='all'>
                          {t('templates.allTemplates')}
                        </SelectItem>
                        <SelectItem value='customized'>
                          {t('templates.customizedOnly')}
                        </SelectItem>
                        {hasChannelOverrides ? (
                          <SelectItem value='channel'>
                            {t('templates.channelOverridesOnly')}
                          </SelectItem>
                        ) : null}
                      </SelectContent>
                    </Select>
                  </MobileFilterField>
                ) : null}
              </MobileFilterSheet>
            </div>
          ) : (
            <div
              role='toolbar'
              aria-label={t('templates.filters')}
              className='flex flex-wrap items-center gap-2'
            >
              {searchInput('relative w-full sm:w-72')}
              <Select
                value={category}
                onValueChange={(value) => setCategory(value ?? 'all')}
              >
                <SelectTrigger
                  aria-label={t('templates.category')}
                  className='w-full sm:w-auto sm:min-w-36'
                >
                  <SelectValue>
                    {categoryLabel
                      ? text(categoryLabel)
                      : t('templates.allCategories')}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('templates.allCategories')}
                  </SelectItem>
                  {categories.map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {text(label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={family}
                onValueChange={(value) => setFamily(value ?? 'all')}
              >
                <SelectTrigger
                  aria-label={t('templates.channel')}
                  className='w-full sm:w-auto sm:min-w-36'
                >
                  <SelectValue>
                    {family === 'all'
                      ? t('templates.allChannels')
                      : display.familyName(family)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all'>
                    {t('templates.allChannels')}
                  </SelectItem>
                  {families.map((value) => (
                    <SelectItem key={value} value={value}>
                      {display.familyName(value)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {hasEditableSummaries ? (
                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(
                      (value as 'all' | 'customized' | 'channel') ?? 'all',
                    )
                  }
                >
                  <SelectTrigger
                    aria-label={t('templates.statusFilter')}
                    className='w-full sm:w-auto sm:min-w-36'
                  >
                    <SelectValue>{statusFilterLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='all'>
                      {t('templates.allTemplates')}
                    </SelectItem>
                    <SelectItem value='customized'>
                      {t('templates.customizedOnly')}
                    </SelectItem>
                    {hasChannelOverrides ? (
                      <SelectItem value='channel'>
                        {t('templates.channelOverridesOnly')}
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
              ) : null}
              {/* Without a match the message below the filters clears them. */}
              {filtered && groups.length > 0 ? (
                <Button
                  variant='ghost'
                  onClick={() => {
                    setSearch('');
                    setCategory('all');
                    setFamily('all');
                    setStatusFilter('all');
                  }}
                >
                  {t('deliveries.clearFilters')}
                </Button>
              ) : null}
            </div>
          )}
          {groups.length ? (
            <div className='overflow-hidden rounded-lg border'>
              <Table>
                <TableHeader className='bg-muted/40'>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>{t('templates.kind')}</TableHead>
                    {families.length ? null : (
                      <TableHead>{t('templates.channel')}</TableHead>
                    )}
                    {families.map((value) => (
                      <TableHead key={value} className='text-center'>
                        <span className='flex items-center justify-center gap-1'>
                          <FamilyIcon family={value} className='size-3.5' />
                          {display.familyName(value)}
                          {configured && !configured.has(value) ? (
                            <NoChannelHint label={t('templates.noChannel')} />
                          ) : null}
                        </span>
                      </TableHead>
                    ))}
                    {hasChannelOverrides ? (
                      <TableHead>{t('templates.templateMode')}</TableHead>
                    ) : null}
                    <TableHead className='w-px text-right'>
                      {t('deliveries.ranges.7d')}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                {groups.map((group, index) => (
                  <TableBody
                    key={group.key}
                    aria-labelledby={`notification-kind-group-${index}`}
                  >
                    <TableRow className='bg-muted/20 hover:bg-muted/20'>
                      <TableCell
                        id={`notification-kind-group-${index}`}
                        colSpan={totalColumns}
                        className='px-3 py-2 text-xs font-medium text-muted-foreground'
                      >
                        {group.label}
                      </TableCell>
                    </TableRow>
                    {group.items.map((item) => {
                      const policies = declaredPolicies(item);
                      const overrideChannels =
                        item.templateSummary?.channels ?? [];
                      return (
                        <TableRow
                          key={item.id}
                          aria-current={
                            selectedId === item.id ? 'true' : undefined
                          }
                          data-state={
                            selectedId === item.id ? 'selected' : undefined
                          }
                          className='cursor-pointer'
                          onClick={() => onSelect(item.id)}
                        >
                          <TableCell className={cn(CELL, 'min-w-48')}>
                            <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                              <Button
                                variant='link'
                                className='h-auto p-0 text-left font-medium whitespace-normal text-foreground'
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onSelect(item.id);
                                }}
                              >
                                {text(item.name)}
                              </Button>
                              {item.templateSummary?.customized ? (
                                <ToneBadge tone='info'>
                                  {t('templates.modifiedBadge')}
                                </ToneBadge>
                              ) : null}
                              {item.deliveryMode === 'direct-only' ? (
                                <ToneBadge>
                                  <LockIcon aria-hidden />
                                  {t('templates.directOnly')}
                                </ToneBadge>
                              ) : null}
                            </div>
                            <p className='text-xs text-muted-foreground'>
                              {text(item.trigger)}
                            </p>
                          </TableCell>
                          {policies.length ? (
                            families.map((value) => {
                              const policy = policies.find(
                                (entry) => entry.type === value,
                              );
                              return (
                                <TableCell
                                  key={value}
                                  className={cn(CELL, 'text-center')}
                                >
                                  {policy ? (
                                    <PolicyLabel policy={policy.policy} />
                                  ) : (
                                    <span className='text-muted-foreground'>
                                      —
                                    </span>
                                  )}
                                </TableCell>
                              );
                            })
                          ) : (
                            <TableCell
                              colSpan={channelColumns}
                              className={cn(
                                CELL,
                                'text-muted-foreground',
                                families.length > 0 && 'text-center',
                              )}
                            >
                              {t('kinds.senderSelects')}
                            </TableCell>
                          )}
                          {hasChannelOverrides ? (
                            <TableCell className={cn(CELL, 'text-xs')}>
                              {item.channelOverrides ? (
                                overrideChannels.length ? (
                                  <span className='inline-flex flex-wrap items-center gap-1.5'>
                                    <span>
                                      {t('templates.sharedDefaultLabel')}
                                    </span>
                                    <ToneBadge tone='info'>
                                      +
                                      {overrideChannels
                                        .map((ch) => display.familyName(ch))
                                        .join(', ')}
                                    </ToneBadge>
                                  </span>
                                ) : (
                                  <span className='text-muted-foreground'>
                                    {t('templates.sharedDefaultAll')}
                                  </span>
                                )
                              ) : (
                                <span className='text-muted-foreground'>—</span>
                              )}
                            </TableCell>
                          ) : null}
                          <TableCell
                            className={cn(CELL, 'text-right tabular-nums')}
                          >
                            {/* A direct-only send leaves no record to count. */}
                            {item.deliveryMode === 'direct-only'
                              ? '—'
                              : (item.sentLast7Days ?? '—')}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                ))}
              </Table>
            </div>
          ) : items?.length ? (
            <ListNoResults
              title={t('templates.noResults')}
              onClear={() => {
                setSearch('');
                setCategory('all');
                setFamily('all');
                setStatusFilter('all');
                // The button that cleared the filters leaves with them.
                requestAnimationFrame(() => searchRef.current?.focus());
              }}
            />
          ) : (
            <ListEmpty
              icon={<FileTextIcon />}
              title={t('templates.empty')}
              description={t('templates.emptyHint')}
            />
          )}
        </>
      )}
      <Sheet
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <SheetContent
          showCloseButton={false}
          className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
        >
          {selectedId ? (
            <KindDetail
              key={selectedId}
              id={selectedId}
              channels={channels}
              onDirtyChange={setDirty}
              onClose={close}
              onSaved={reload}
            />
          ) : null}
        </SheetContent>
      </Sheet>
      <DiscardDialog
        open={confirmClose}
        description={t('templates.discardOnClose')}
        onCancel={() => setConfirmClose(false)}
        onDiscard={() => {
          setConfirmClose(false);
          setDirty(false);
          onSelect(null);
        }}
      />
    </div>
  );
}

function PolicyLabel({
  policy,
}: {
  readonly policy: NotificationKindChannelPolicy['policy'];
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1',
        policy === 'required' ? 'font-medium' : 'text-muted-foreground',
      )}
    >
      {policy === 'required' ? (
        <LockIcon aria-hidden className='size-3.5' />
      ) : null}
      {t(`kinds.policies.${policy}`)}
    </span>
  );
}

function DiscardDialog({
  open,
  description,
  onCancel,
  onDiscard,
}: {
  readonly open: boolean;
  readonly description: string;
  readonly onCancel: () => void;
  readonly onDiscard: () => void;
}): ReactElement {
  const { t } = useNotificationText();
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('templates.discardTitle')}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('templates.keepEditing')}</AlertDialogCancel>
          <AlertDialogAction variant='destructive' onClick={onDiscard}>
            {t('templates.discard')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function TemplateChoice({
  label,
  value,
  options,
  display,
  badge,
  disabled,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly string[];
  readonly display: (value: string) => string;
  /** A mark beside an option in the list, such as Modified. */
  readonly badge?: (value: string) => string | undefined;
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <Select
      disabled={disabled}
      value={value}
      onValueChange={(next) => {
        if (next && next !== value) onChange(next);
      }}
    >
      <SelectTrigger size='sm' aria-label={label} className='max-w-full'>
        <SelectValue>{display(value)}</SelectValue>
      </SelectTrigger>
      <SelectContent className='w-max max-w-(--available-width) min-w-(--anchor-width)'>
        {options.map((option) => {
          const mark = badge?.(option);
          return (
            <SelectItem key={option} value={option}>
              {display(option)}
              {mark ? <ToneBadge tone='info'>{mark}</ToneBadge> : null}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}

/** One kind: when and to whom it is sent, its channels, its text with a preview, and its variables. */
function KindDetail({
  id,
  channels,
  onDirtyChange,
  onClose,
  onSaved,
}: {
  readonly id: string;
  readonly channels: readonly NotificationChannelView[] | undefined;
  readonly onDirtyChange: (dirty: boolean) => void;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}): ReactElement {
  const api = useSettingsApi();
  const { t, text, language } = useNotificationText();
  const display = useChannelTypeDisplay(channels);
  const canManage = useCanManageNotifications();
  const toaster = useToaster();
  const [loaded, reload] = useLoaded(() => api.kind(id), `kind:${id}`);
  const detail = loaded.state === 'ready' ? loaded.data : undefined;
  const [chosenLocale, setChosenLocale] = useState('');
  const [chosenChannel, setChosenChannel] = useState<string>();
  const [addedChannels, setAddedChannels] = useState<readonly string[]>([]);
  const [chosenPreviewChannel, setChosenPreviewChannel] = useState<string>();
  const [policyExpanded, setPolicyExpanded] = useState(false);
  const usesChannelOverrides = Boolean(detail?.channelOverrides);
  const templateChannels = detail?.templateByChannel
    ? detail.policies
    : undefined;
  const declaredOverrideChannels = usesChannelOverrides
    ? (detail?.policies?.map(({ type }) => type) ?? [])
    : [];
  const channelType = usesChannelOverrides
    ? chosenChannel
    : templateChannels
      ? (chosenChannel ?? templateChannels[0]?.type)
      : undefined;
  const previewChannelType =
    usesChannelOverrides && !channelType
      ? declaredOverrideChannels.includes(chosenPreviewChannel ?? '')
        ? chosenPreviewChannel
        : declaredOverrideChannels[0]
      : undefined;
  // Until the administrator picks a language, the text follows the interface language.
  const locale = !detail
    ? ''
    : detail.localeMode === 'combined'
      ? (detail.locales[0] ?? 'en-US')
      : chosenLocale || pickPreviewLocale(detail.locales, language);
  // Nothing to preview until the kind, and so its language, is known.
  const [preview, reloadPreview, previewLoading] = useLoaded(
    () =>
      locale
        ? api.previewKind(
            id,
            locale,
            undefined,
            channelType,
            previewChannelType,
          )
        : new Promise<never>(() => {}),
    JSON.stringify(['preview', id, locale, channelType, previewChannelType]),
  );
  const saved =
    preview.state === 'ready' && preview.data.requestedLocale === locale
      ? preview.data
      : undefined;
  const edition = saved?.edition;
  const editable = Boolean(edition && canManage);
  const activeOverrideTabs = usesChannelOverrides
    ? [
        ...new Set([
          ...(edition?.customizedChannels ?? []),
          ...addedChannels,
          ...(channelType ? [channelType] : []),
        ]),
      ].filter((type) => declaredOverrideChannels.includes(type))
    : [];
  const remainingOverrideChannels = declaredOverrideChannels.filter(
    (type) => !activeOverrideTabs.includes(type),
  );
  const [draft, setDraft] = useState<{
    readonly key: string;
    readonly value: TemplateDraft;
  }>();
  const draftKey = JSON.stringify([channelType, locale, edition?.revision]);
  const current: TemplateDraft | undefined = edition
    ? draft?.key === draftKey
      ? draft.value
      : savedDraft(edition)
    : undefined;
  const dirty = Boolean(
    edition &&
    current &&
    (current.title !== (edition.overrides.title ?? '') ||
      current.body !== (edition.overrides.body ?? '')),
  );
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  type Selection =
    | { locale: string }
    | { channelType: string | undefined; addChannel?: string };
  const [pending, setPending] = useState<Selection | null>(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmRemoveChannel, setConfirmRemoveChannel] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Somebody else saved first. It stays until the latest text is loaded: nothing can be saved over it before that.
  const [conflict, setConflict] = useState(false);
  const focusTitle = useRef(false);
  useEffect(() => {
    if (previewLoading || !focusTitle.current) return;
    // The button that loaded the latest text left with the notice.
    focusTitle.current = false;
    document.getElementById(`${id}-title`)?.focus();
  }, [id, previewLoading]);
  const customized = Boolean(
    edition &&
    (edition.overrides.title !== undefined ||
      edition.overrides.body !== undefined),
  );
  const valid = Boolean(
    detail && current && isValidDraft(current, detail.variables),
  );
  // The preview's list follows each save; the kind's own is as old as the open drawer.
  const customizedLocales =
    edition?.customizedLocales ?? detail?.templateSummary?.customizedLocales;
  const changedBy = edition?.updatedByName ?? edition?.updatedById;
  const select = (next: Selection) => {
    setDraft(undefined);
    setSaveError(null);
    setConflict(false);
    if ('locale' in next) {
      setChosenLocale(next.locale);
      setAddedChannels([]);
    } else {
      if (next.addChannel) {
        const added = next.addChannel;
        setAddedChannels((prev) =>
          prev.includes(added) ? prev : [...prev, added],
        );
      }
      setChosenChannel(next.channelType);
    }
    setPending(null);
  };
  const switchTemplate = (next: Selection) => {
    if (dirty) setPending(next);
    else select(next);
  };
  /**
   * Saves `overrides`. Without them it restores the built-in text, or with `removeChannel` returns the channel to the
   * shared text.
   */
  const save = async (overrides?: TemplateDraft, removeChannel = false) => {
    if (!edition) return;
    setSaving(true);
    setSaveError(null);
    try {
      const target = { locale, channelType, revision: edition.revision };
      if (overrides)
        await api.saveKindTemplate(id, {
          ...target,
          overrides: {
            ...(overrides.title ? { title: overrides.title } : {}),
            ...(overrides.body ? { body: overrides.body } : {}),
          },
        });
      else await api.resetTemplate(id, target);
      toaster.show({
        type: 'success',
        title: t(
          removeChannel
            ? 'templates.channelOverrideRemoved'
            : overrides
              ? 'templates.saved'
              : 'templates.restored',
        ),
      });
      setDraft(undefined);
      if (removeChannel && channelType) {
        setAddedChannels((prev) => prev.filter((item) => item !== channelType));
        setChosenChannel(undefined);
      } else {
        reloadPreview();
      }
      onSaved();
    } catch (cause) {
      const stale = cause instanceof ApiClientError && cause.status === 409;
      const title = stale
        ? t('templates.conflictTitle')
        : failureMessage(cause, t('templates.saveFailed'));
      if (stale) setConflict(true);
      else setSaveError(title);
      toaster.show({
        type: 'error',
        title: stale ? title : t('templates.saveFailed'),
      });
    } finally {
      setSaving(false);
    }
  };
  const names = detail?.locales.map((code) =>
    getLocaleDisplayName(code, language),
  );
  const policies = detail && declaredPolicies(detail);
  const configured = configuredFamilies(channels);
  // A kind its sender sends lists the channels it uses; each one's family comes from the configured channels.
  // A direct-only template that declares policies names its families there.
  const senderFamilies = [
    ...new Set(
      detail?.policies?.map(({ type }) => type) ??
        (detail?.channels ?? []).map(
          (entry) =>
            channels?.find((channel) => channel.name === entry.name)
              ?.channelType ?? entry.type,
        ),
    ),
  ];
  const renderPolicyDetails = () =>
    detail ? (
      <div className='space-y-4'>
        <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-2 text-sm'>
          {(
            [
              ['trigger', detail.trigger],
              ['recipients', detail.recipients],
              ['businessRule', detail.businessRule],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className='contents'>
              <dt className='text-muted-foreground'>{t(`templates.${key}`)}</dt>
              <dd className='break-words'>{text(value)}</dd>
            </div>
          ))}
          <dt className='text-muted-foreground'>
            {t('templates.languagePolicy')}
          </dt>
          <dd className='space-y-1 break-words'>
            <p>{text(detail.languagePolicy)}</p>
            {detail.localeMode === 'combined' ? (
              <p className='text-xs text-muted-foreground'>
                {t('templates.combined', {
                  languages: names ? listLanguages(names, language) : '',
                })}
              </p>
            ) : detail.locales.length === 1 ? (
              <p className='text-xs text-muted-foreground'>
                {t('templates.singleLocale', { language: names?.[0] })}
              </p>
            ) : null}
          </dd>
        </dl>
        <section className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('templates.status')}</h3>
          <ul className='divide-y rounded-lg border'>
            {(policies?.length
              ? policies.map((policy) => ({
                  family: policy.type,
                  policy,
                }))
              : senderFamilies.map((value) => ({
                  family: value,
                  policy: undefined,
                }))
            ).map(({ family, policy }) => (
              <li
                key={family}
                className='flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm'
              >
                <span className='flex items-center gap-2'>
                  <FamilyIcon family={family} className='size-4' />
                  {display.familyName(family)}
                </span>
                <span className='flex flex-wrap items-center gap-2'>
                  {policy ? (
                    <>
                      <PolicyLabel policy={policy.policy} />
                      <span className='text-xs text-muted-foreground'>
                        {t(
                          policy.adjustable
                            ? 'kinds.adjustableShort'
                            : 'kinds.notAdjustableShort',
                        )}
                      </span>
                    </>
                  ) : (
                    <span className='text-xs text-muted-foreground'>
                      {t('kinds.policies.sender')}
                    </span>
                  )}
                  {configured ? (
                    <ToneBadge
                      tone={configured.has(family) ? 'success' : 'warning'}
                    >
                      {t(
                        configured.has(family)
                          ? 'templates.configured'
                          : 'templates.unconfigured',
                      )}
                    </ToneBadge>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className='space-y-2'>
          <h3 className='text-sm font-semibold'>{t('templates.technical')}</h3>
          <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1.5 text-sm'>
            <dt className='text-muted-foreground'>
              {t('templates.templateId')}
            </dt>
            <dd>
              <code className='text-xs break-all'>{detail.id}</code>
            </dd>
            <dt className='text-muted-foreground'>{t('templates.package')}</dt>
            <dd>
              <code className='text-xs break-all'>{detail.contributor}</code>
            </dd>
          </dl>
        </section>
      </div>
    ) : null;
  return (
    <>
      <SheetHeader className='border-b pr-12'>
        <SheetTitle>
          {detail ? text(detail.name) : t('templates.details')}
        </SheetTitle>
        <SheetDescription
          render={<div />}
          className='flex flex-wrap items-center gap-2'
        >
          {detail ? (
            <>
              <ToneBadge>{text(detail.category)}</ToneBadge>
              {detail.deliveryMode === 'direct-only' ? (
                <ToneBadge>
                  <LockIcon aria-hidden />
                  {t('templates.directOnly')}
                </ToneBadge>
              ) : null}
              {usesChannelOverrides ? (
                <span>{text(detail.trigger)}</span>
              ) : detail.contributorLabel ? (
                <span>
                  {t('templates.providedBy', {
                    name: text(detail.contributorLabel),
                  })}
                </span>
              ) : null}
            </>
          ) : null}
        </SheetDescription>
        <Button
          variant='ghost'
          size='icon-sm'
          className='absolute top-3 right-3'
          aria-label={t('templates.close')}
          onClick={onClose}
        >
          <XIcon />
        </Button>
      </SheetHeader>
      <div className='flex-1 space-y-5 overflow-y-auto p-4 sm:p-6'>
        {loaded.state !== 'ready' ? (
          <LoadState density='inline' loaded={loaded} onRetry={reload} />
        ) : detail ? (
          <>
            {detail.deliveryMode === 'direct-only' ? (
              <Alert role='note'>
                <LockIcon aria-hidden />
                <AlertDescription>
                  {t('templates.directOnlyHint')}
                </AlertDescription>
              </Alert>
            ) : null}
            {usesChannelOverrides ? (
              <div className='rounded-lg bg-muted/60 px-3 py-2.5'>
                <button
                  type='button'
                  aria-expanded={policyExpanded}
                  onClick={() => setPolicyExpanded((open) => !open)}
                  className='flex w-full items-center justify-between gap-2 text-left text-sm font-medium text-foreground'
                >
                  <span>{t('templates.policySummary')}</span>
                  <span className='inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground'>
                    {t(
                      policyExpanded
                        ? 'templates.hideDetails'
                        : 'templates.showDetails',
                    )}
                    {policyExpanded ? (
                      <ChevronUpIcon aria-hidden className='size-3.5' />
                    ) : (
                      <ChevronDownIcon aria-hidden className='size-3.5' />
                    )}
                  </span>
                </button>
                {policyExpanded ? (
                  <div className='mt-3 border-t pt-3'>
                    {renderPolicyDetails()}
                  </div>
                ) : null}
              </div>
            ) : (
              renderPolicyDetails()
            )}
            <section className='space-y-3'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <h3 className='text-sm font-semibold'>{t('templates.text')}</h3>
                <div className='flex min-w-0 flex-wrap items-center gap-2'>
                  {!usesChannelOverrides && channelType && templateChannels ? (
                    <TemplateChoice
                      label={t('templates.channel')}
                      value={channelType}
                      options={templateChannels.map(({ type }) => type)}
                      display={display.familyName}
                      disabled={saving}
                      onChange={(value) =>
                        switchTemplate({ channelType: value })
                      }
                    />
                  ) : null}
                  {detail.localeMode === 'separate' &&
                  detail.locales.length > 1 ? (
                    <TemplateChoice
                      label={t('templates.language')}
                      value={locale}
                      options={detail.locales}
                      display={(code) => getLocaleDisplayName(code, language)}
                      badge={(code) =>
                        customizedLocales?.includes(code)
                          ? t('templates.modifiedBadge')
                          : undefined
                      }
                      disabled={saving}
                      onChange={(value) => switchTemplate({ locale: value })}
                    />
                  ) : null}
                </div>
              </div>
              {usesChannelOverrides ? (
                <div className='flex items-center gap-3'>
                  <Tabs
                    value={channelType ?? SHARED_TAB}
                    onValueChange={(value) =>
                      switchTemplate({
                        channelType:
                          value === SHARED_TAB ? undefined : String(value),
                      })
                    }
                    className='-mx-1 min-w-0 flex-1 overflow-x-auto px-1'
                  >
                    <TabsList
                      variant='line'
                      aria-label={t('templates.channel')}
                    >
                      {[SHARED_TAB, ...activeOverrideTabs].map((type) => (
                        <TabsTrigger
                          key={type}
                          value={type}
                          disabled={saving}
                          className='flex-none'
                        >
                          {type === SHARED_TAB
                            ? t('templates.sharedDefaultTab')
                            : display.familyName(type)}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                  {editable && remainingOverrideChannels.length > 0 ? (
                    <div className='ml-auto'>
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          disabled={saving}
                          render={
                            <Button
                              type='button'
                              variant='outline'
                              size='xs'
                              className='border-dashed text-muted-foreground'
                            />
                          }
                        >
                          <PlusIcon aria-hidden className='size-3' />
                          {t('templates.addChannelOverride')}
                          <ChevronDownIcon aria-hidden className='size-3' />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end'>
                          {remainingOverrideChannels.map((type) => (
                            <DropdownMenuItem
                              key={type}
                              onClick={() => {
                                switchTemplate({
                                  channelType: type,
                                  addChannel: type,
                                });
                              }}
                            >
                              {display.familyName(type)}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ) : null}
                </div>
              ) : null}
              {usesChannelOverrides && channelType ? (
                <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground'>
                  <span>
                    {t('templates.channelOverrideHint', {
                      channel: display.familyName(channelType),
                    })}
                  </span>
                  {editable ? (
                    <Button
                      type='button'
                      variant='link'
                      size='xs'
                      className='h-auto p-0 text-destructive'
                      disabled={saving || previewLoading || conflict}
                      onClick={() => {
                        if (customized) {
                          setConfirmRemoveChannel(true);
                        } else {
                          setAddedChannels((prev) =>
                            prev.filter((item) => item !== channelType),
                          );
                          setDraft(undefined);
                          setChosenChannel(undefined);
                        }
                      }}
                    >
                      {t('templates.removeChannelOverride')}
                    </Button>
                  ) : null}
                </div>
              ) : null}
              {preview.state === 'error' ? (
                <LoadState loaded={preview} onRetry={reloadPreview} />
              ) : !saved ? (
                <LoadState loaded={{ state: 'loading' }} onRetry={reload} />
              ) : editable && edition && current ? (
                <TemplateEditor
                  id={id}
                  locale={locale}
                  channelType={channelType}
                  previewChannelType={previewChannelType}
                  previewChannels={
                    usesChannelOverrides && !channelType
                      ? declaredOverrideChannels
                      : undefined
                  }
                  onPreviewChannelChange={setChosenPreviewChannel}
                  displayChannel={display.familyName}
                  edition={edition}
                  savedPreview={dirty ? undefined : saved}
                  variables={detail.variables}
                  inheritsShared={Boolean(usesChannelOverrides && channelType)}
                  draft={current}
                  disabled={saving || previewLoading}
                  onChange={(value) => {
                    setSaveError(null);
                    setDraft({ key: draftKey, value });
                  }}
                />
              ) : (
                <div className='space-y-2'>
                  <p className='text-xs text-muted-foreground'>
                    {t('templates.synthetic')}
                  </p>
                  <div className='space-y-1 rounded-lg bg-muted p-3 text-sm'>
                    <p className='font-semibold break-words'>
                      {saved.content.title}
                    </p>
                    <p className='break-words whitespace-pre-wrap'>
                      {saved.content.body}
                    </p>
                  </div>
                  <p className='text-xs text-muted-foreground'>
                    {t(
                      edition
                        ? 'templates.editForbidden'
                        : 'templates.notEditable',
                    )}
                  </p>
                </div>
              )}
            </section>
            {saved && !editable && detail.variables.length ? (
              <section className='space-y-2'>
                <h3 className='text-sm font-semibold'>
                  {t('templates.variables')}
                </h3>
                <dl className='grid grid-cols-[minmax(6rem,auto)_1fr] gap-x-4 gap-y-1.5 text-sm'>
                  {detail.variables.map((variable) => (
                    <div key={variable.name} className='contents'>
                      <dt>
                        <code className='text-xs'>{`{{${variable.name}}}`}</code>
                      </dt>
                      <dd className='text-muted-foreground'>
                        {text(variable.description)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </>
        ) : null}
      </div>
      {editable && edition && current ? (
        <div className='space-y-2 border-t bg-background px-4 py-3 sm:px-6'>
          {conflict ? (
            <Alert className='border-(--status-warning)/30 bg-(--status-warning-background) text-(--status-warning)'>
              <TriangleAlertIcon aria-hidden />
              <AlertTitle>{t('templates.conflictTitle')}</AlertTitle>
              <AlertDescription className='space-y-2 text-(--status-warning)'>
                <p>{t('templates.conflictHint')}</p>
                <Button
                  variant='outline'
                  className='h-auto min-h-10 text-foreground whitespace-normal'
                  onClick={() => {
                    setConflict(false);
                    setDraft(undefined);
                    focusTitle.current = true;
                    reloadPreview();
                  }}
                >
                  {t('templates.loadLatest')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : saveError ? (
            <p role='alert' className='text-sm text-destructive'>
              {saveError}
            </p>
          ) : null}
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='min-w-0 flex-1 basis-48 space-y-0.5 text-xs text-muted-foreground'>
              <p className={cn(dirty && 'text-(--status-warning)')}>
                {t(
                  dirty
                    ? 'templates.unsaved'
                    : customized
                      ? 'templates.customized'
                      : 'templates.builtIn',
                )}
              </p>
              {customized && edition.updatedAt ? (
                <p className='break-words'>
                  {changedBy
                    ? t('templates.lastChangedBy', {
                        name: changedBy,
                        time: formatTime(edition.updatedAt, language),
                      })
                    : t('templates.lastChanged', {
                        time: formatTime(edition.updatedAt, language),
                      })}
                </p>
              ) : null}
            </div>
            <span className='ml-auto flex gap-2'>
              <Button
                variant='outline'
                className='h-10'
                disabled={
                  saving ||
                  previewLoading ||
                  conflict ||
                  (!customized && !dirty)
                }
                onClick={() => {
                  if (customized) setConfirmRestore(true);
                  else setDraft({ key: draftKey, value: savedDraft(edition) });
                }}
              >
                {t('templates.restore')}
              </Button>
              <Button
                className='h-10'
                disabled={
                  saving || previewLoading || conflict || !dirty || !valid
                }
                onClick={() => void save(current)}
              >
                {saving ? <Spinner aria-hidden /> : null}
                {t('templates.save')}
              </Button>
            </span>
          </div>
        </div>
      ) : null}
      <DiscardDialog
        open={pending !== null}
        description={t(
          pending && 'channelType' in pending
            ? 'templates.discardOnChannel'
            : 'templates.discardOnLanguage',
        )}
        onCancel={() => setPending(null)}
        onDiscard={() => {
          if (pending) select(pending);
        }}
      />
      <AlertDialog
        open={confirmRestore}
        onOpenChange={(open) => {
          if (!open) setConfirmRestore(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('templates.restoreTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {channelType ? (
                <strong className='block'>
                  {display.familyName(channelType)}
                </strong>
              ) : null}
              {t('templates.restoreDescription', {
                language: getLocaleDisplayName(locale, language),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmRestore(false);
                void save();
              }}
            >
              {t('templates.restore')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={confirmRemoveChannel}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveChannel(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('templates.removeChannelTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('templates.removeChannelDescription', {
                channel: channelType ? display.familyName(channelType) : '',
                language: getLocaleDisplayName(locale, language),
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                setConfirmRemoveChannel(false);
                void save(undefined, true);
              }}
            >
              {t('templates.removeChannelOverride')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** @deprecated The directory lists notification kinds now; use `NotificationKinds`. */
export const NotificationTemplates: typeof NotificationKinds =
  NotificationKinds;
