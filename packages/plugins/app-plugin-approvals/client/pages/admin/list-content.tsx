/**
 * Approval management's list (ui.md 5.1): four tiles count what is enabled, the documents in flight, the drafts not
 * published yet and the approvals that need someone; below them every approval with its version and draft, its
 * documents in flight, who can start it and its state, filtered by category, state, sort order and a search. A row
 * opens the approval's flow design and its menu the other places; the designer covers this page as a child page.
 */
import { ListNoResults, useFirstLoadFailure } from '@nocobase/app-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import {
  ArrowUpRight,
  FileText,
  History,
  MoreHorizontal,
  PencilRuler,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import {
  useCallback,
  useMemo,
  useState,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Outlet, useMatch, useNavigate, useSearchParams } from 'react-router';

import { ApprovalMark } from '#components/approval-mark';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '#components/mobile-filter-sheet';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { RefreshButton } from '#components/refresh-button';
import { Alert, AlertTitle, AlertDescription } from '#components/ui/alert';
import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '#components/ui/empty';
import { Input } from '#components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Skeleton } from '#components/ui/skeleton';
import { Switch } from '#components/ui/switch';
import { useApprovalEnabled } from './use-approval-settings.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#components/ui/table';
import {
  useApprovalSlots,
  type AdminFlowStateControl,
} from '#extensions/slots';
import { useFlowAccess } from '#hooks/use-flow-access';
import { useIsMobile } from '#hooks/use-mobile';
import { useManagementApi } from '#hooks/use-management-api';
import { useRoleTitle } from '#hooks/use-role-title';
import { useScopeDescriber } from '#hooks/use-flow-describers';
import { errorMessage } from '#lib/errors';
import { formatTime } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalFlowListItem } from '../../../shared/management-views.js';
import { DeleteApprovalDialog } from '../../designer/delete-dialog.js';
import {
  ADMIN_DOCUMENTS_PATH,
  ADMIN_FLOWS_PATH,
  designerPath,
} from './paths.js';
import { ListLoadFailed, ListRefreshFailed } from './list-states.js';
import { AdminSections } from './sections.js';

const ALL = '';
const STATUS_FILTERS = [
  'all',
  'on',
  'off',
  'pending',
  'draft',
  'attn',
] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

const SORT_OPTIONS = [
  'default',
  'name',
  'inFlight',
  'attention',
  'recent',
] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

const hasDocuments = (flow: ApprovalFlowListItem): boolean =>
  flow.inFlight > 0 ||
  flow.currentVersion.referenced ||
  flow.otherVersions.some((v) => v.referenced);

const editableOtherVersions = (flow: ApprovalFlowListItem) =>
  flow.otherVersions.filter((v) => !v.frozen);

const noInitiators = (flow: ApprovalFlowListItem): boolean =>
  !flow.initiators.allUsers &&
  flow.initiators.roles.length +
    flow.initiators.users.length +
    (flow.initiators.conditionTypes?.length ?? 0) ===
    0;

/** Something only a person can fix: a broken page, a conflicted draft, missing people or nobody who can start it. */
const needsAttention = (flow: ApprovalFlowListItem): boolean =>
  Boolean(flow.uiBroken) ||
  flow.missingPeople ||
  noInitiators(flow) ||
  flow.otherVersions.some((v) => v.origin?.unresolvedConflicts === true);

const latestUpdatedTime = (flow: ApprovalFlowListItem): number => {
  let latest = Date.parse(flow.currentVersion.createdAt) || 0;
  for (const v of flow.otherVersions) {
    const t = Date.parse(v.createdAt) || 0;
    if (t > latest) latest = t;
  }
  return latest;
};

function matches(flow: ApprovalFlowListItem, status: StatusFilter): boolean {
  switch (status) {
    case 'on':
      return flow.enabled;
    case 'pending':
      return !flow.enabled && flow.currentVersion.state === 'pendingActivation';
    case 'off':
      return !flow.enabled;
    case 'draft':
      return editableOtherVersions(flow).length > 0;
    case 'attn':
      return needsAttention(flow);
    default:
      return true;
  }
}

const documentsOf = (key: string): string =>
  `${ADMIN_DOCUMENTS_PATH}?approval=${encodeURIComponent(key)}`;

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

function Tag({
  tone = 'muted',
  title,
  href,
  onNavigate,
  children,
}: {
  tone?: 'muted' | 'danger' | 'warning' | 'info';
  title?: string;
  href?: string;
  onNavigate?: () => void;
  children: ReactNode;
}): ReactElement {
  const className = cn(
    'inline-flex h-5 items-center rounded px-1.5 text-xs font-normal whitespace-nowrap',
    tone === 'muted' && 'bg-muted text-muted-foreground',
    tone === 'danger' && 'bg-destructive/10 text-destructive',
    tone === 'warning' &&
      'bg-(--status-warning-background) text-(--status-warning)',
    tone === 'info' && 'bg-primary/10 text-primary',
    href && 'hover:underline',
  );
  if (href) {
    return (
      <a
        href={href}
        title={title}
        className={className}
        onClick={(event) => {
          event.stopPropagation();
          if (onNavigate && isPlainLeftClick(event)) {
            event.preventDefault();
            onNavigate();
          }
        }}
      >
        {children}
      </a>
    );
  }
  return (
    <span title={title} className={className}>
      {children}
    </span>
  );
}

function Issues({
  flow,
  onGo,
  className,
}: {
  flow: ApprovalFlowListItem;
  onGo: (path: string) => void;
  className?: string;
}): ReactElement | null {
  const { t } = useApprovalFlowsTranslation();
  const items: ReactElement[] = [];
  if (flow.uiBroken) {
    const path = designerPath(flow.key, flow.currentVersion.no, 'flow');
    items.push(
      <Tag key='ui' tone='danger' href={path} onNavigate={() => onGo(path)}>
        {t('admin.list.uiBrokenLong')}
      </Tag>,
    );
  }
  for (const v of flow.otherVersions.filter(
    (v) => v.origin?.unresolvedConflicts === true,
  )) {
    const path = designerPath(flow.key, v.no, 'flow');
    items.push(
      <Tag key={v.id} tone='danger' href={path} onNavigate={() => onGo(path)}>
        V{v.no}
        {t('center.flow.separator')}
        {t('admin.review.conflictBadge')}
      </Tag>,
    );
  }
  if (flow.missingPeople) {
    const path = designerPath(
      flow.key,
      flow.missingPeopleVersion ?? flow.currentVersion.no,
      'people',
    );
    items.push(
      <Tag
        key='people'
        tone='warning'
        href={path}
        onNavigate={() => onGo(path)}
      >
        {t('admin.list.missingPeopleLong', {
          no: flow.missingPeopleVersion ?? '',
        })}
      </Tag>,
    );
  }
  return items.length ? (
    <div className={cn('mt-1.5 flex flex-wrap gap-1', className)}>{items}</div>
  ) : null;
}

function FlowSearchInput({
  value,
  placeholder,
  clearLabel,
  className,
  onChange,
}: {
  value: string;
  placeholder: string;
  clearLabel: string;
  className?: string;
  onChange: (next: string) => void;
}): ReactElement {
  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        type='search'
        className={cn(
          'pl-8 [&::-webkit-search-cancel-button]:hidden',
          value && 'pr-8',
        )}
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button
          type='button'
          aria-label={clearLabel}
          className='absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
          onClick={() => onChange('')}
        >
          <X aria-hidden className='size-3.5' />
        </button>
      ) : null}
    </div>
  );
}

function VersionCell({
  flow,
  onGo,
}: {
  flow: ApprovalFlowListItem;
  onGo: (path: string) => void;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const drafts = editableOtherVersions(flow);
  const newestDraft = drafts[0];
  const draftPath = newestDraft
    ? designerPath(flow.key, newestDraft.no, 'flow')
    : undefined;
  return (
    <div className='space-y-0.5'>
      <div className='flex flex-wrap items-center gap-1.5'>
        <span className='font-medium tabular-nums'>
          {matches(flow, 'pending')
            ? t('delivery.unpublished', { no: flow.currentVersion.no })
            : `V${flow.currentVersion.no}`}
        </span>
      </div>
      {matches(flow, 'pending') && (
        <div className='text-xs text-(--status-warning)'>
          {t('admin.list.unpublishedHint')}
        </div>
      )}
      {drafts.length && draftPath ? (
        <a
          href={draftPath}
          className='block text-xs whitespace-nowrap text-(--status-warning) hover:underline'
          onClick={(event) => {
            event.stopPropagation();
            if (isPlainLeftClick(event)) {
              event.preventDefault();
              onGo(draftPath);
            }
          }}
        >
          {drafts.length === 1 && newestDraft
            ? t('admin.list.draftVersion', { no: newestDraft.no })
            : t('admin.list.draftPending', { count: drafts.length })}
        </a>
      ) : matches(flow, 'pending') ? null : (
        <div className='text-xs whitespace-nowrap text-muted-foreground'>
          {t('admin.list.publishedSame', {
            time: formatTime(flow.currentVersion.createdAt, i18n.language).text,
          })}
        </div>
      )}
    </div>
  );
}

function Initiators({
  flow,
  roleTitle,
  scopeTitle,
  onGo,
}: {
  flow: ApprovalFlowListItem;
  roleTitle: (key: string) => string;
  scopeTitle: (key: string) => string;
  onGo: (path: string) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  if (flow.initiators.allUsers) return <Tag>{t('admin.start.allUsers')}</Tag>;
  const items = [
    ...flow.initiators.roles.map((role) =>
      t('admin.people.role', { role: roleTitle(role) }),
    ),
    ...flow.initiators.users.map((user) => user.nickname),
    ...(flow.initiators.conditionTypes ?? []).map((type) => scopeTitle(type)),
  ];
  if (!items.length) {
    const path = `${designerPath(flow.key, flow.currentVersion.no, 'basic')}#approval-initiators`;
    return (
      <a
        href={path}
        className='text-sm text-destructive hover:underline'
        onClick={(event) => {
          event.stopPropagation();
          if (isPlainLeftClick(event)) {
            event.preventDefault();
            onGo(path);
          }
        }}
      >
        {t('admin.list.noInitiators')}
      </a>
    );
  }
  const full = items.join(t('center.people.separator'));
  return (
    <div className='flex flex-wrap gap-1' title={full}>
      {items.slice(0, 2).map((item) => (
        <Tag key={item}>{item}</Tag>
      ))}
      {items.length > 2 ? (
        <Tag title={items.slice(2).join(t('center.people.separator'))}>
          +{items.length - 2}
        </Tag>
      ) : null}
    </div>
  );
}

function FlowStatusBadge({
  enabled,
  className,
}: {
  enabled: boolean;
  className?: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        enabled
          ? 'bg-(--status-success-background) text-(--status-success)'
          : 'bg-muted text-muted-foreground',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-1.5 rounded-full',
          enabled ? 'bg-(--status-success)' : 'bg-muted-foreground/60',
        )}
      />
      {t(enabled ? 'admin.status.enabled' : 'admin.status.disabled')}
    </span>
  );
}

function DefaultState({
  flow,
  canPublish,
  render,
}: {
  flow: ApprovalFlowListItem;
  canPublish: boolean;
  render?: (control: AdminFlowStateControl) => ReactNode;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const queryClient = useQueryClient();
  const { change, busy } = useApprovalEnabled(flow, async (version) => {
    await api.activate(flow.key, version.no, version.revision, true);
    await queryClient.invalidateQueries({ queryKey: ['approvalFlows'] });
  });
  if (render) {
    return (
      <>
        {render({
          checked: flow.enabled,
          busy,
          disabled: !canPublish || busy,
          onChange: (enabled) => void change(enabled),
        })}
      </>
    );
  }
  if (!canPublish) return <FlowStatusBadge enabled={flow.enabled} />;
  return (
    <div
      className='inline-flex items-center'
      title={t(flow.enabled ? 'admin.status.enabled' : 'admin.status.disabled')}
      onClick={(event) => event.stopPropagation()}
    >
      <Switch
        size='sm'
        checked={flow.enabled}
        disabled={busy}
        aria-label={t('admin.list.flowSwitch', { name: flow.name })}
        onCheckedChange={(enabled) => void change(enabled)}
      />
    </div>
  );
}

function State({
  flow,
  canPublish,
  size = 'sm',
}: {
  flow: ApprovalFlowListItem;
  canPublish: boolean;
  size?: 'sm' | 'default';
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const approvalClientSlots = useApprovalSlots();
  const CustomState = approvalClientSlots.adminFlowState;
  const render = (control: AdminFlowStateControl): ReactNode =>
    canPublish ? (
      <div
        className={cn(
          'inline-flex shrink-0 items-center',
          size === 'default' && 'min-h-7 px-0.5',
        )}
        title={t(
          flow.enabled ? 'admin.status.enabled' : 'admin.status.disabled',
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <Switch
          size={size}
          checked={control.checked}
          disabled={control.disabled}
          aria-label={t('admin.list.flowSwitch', { name: flow.name })}
          onCheckedChange={control.onChange}
        />
      </div>
    ) : (
      <FlowStatusBadge
        enabled={flow.enabled}
        className={size === 'default' ? 'text-[11px]' : undefined}
      />
    );
  if (CustomState) {
    return (
      <CustomState flow={flow} canPublish={canPublish} render={render} />
    );
  }
  return <DefaultState flow={flow} canPublish={canPublish} render={render} />;
}

function RowMenu({
  flow,
  onRefresh,
  onExportError,
  compact = false,
}: {
  flow: ApprovalFlowListItem;
  onRefresh: () => void;
  onExportError: (error: unknown) => void;
  compact?: boolean;
}): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const DeleteDialog = approvalClientSlots.deleteDialog ?? DeleteApprovalDialog;
  const { t } = useApprovalFlowsTranslation();
  const navigate = useNavigate();
  const access = useFlowAccess();
  const go = (path: string) => void navigate(path);
  // The dialog a row action opened; it outlives the menu, which closes with the click.
  const [dialog, setDialog] = useState<ReactNode>(null);
  const openDialog = (render: (close: () => void) => ReactNode): void =>
    setDialog(render(() => setDialog(null)));
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              size={compact ? 'icon-sm' : 'icon'}
              aria-label={t('admin.list.menu.label', { name: flow.name })}
              onClick={(event) => event.stopPropagation()}
            />
          }
        >
          <MoreHorizontal aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='end'
          className='w-52'
          onClick={(event) => event.stopPropagation()}
        >
          <DropdownMenuItem
            onClick={() =>
              go(designerPath(flow.key, flow.currentVersion.no, 'flow'))
            }
          >
            <PencilRuler aria-hidden />
            {t('admin.list.menu.design')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              go(designerPath(flow.key, flow.currentVersion.no, 'basic'))
            }
          >
            <Settings2 aria-hidden />
            {t('admin.list.menu.basic')}
          </DropdownMenuItem>
          {access.documents ? (
            <DropdownMenuItem onClick={() => go(documentsOf(flow.key))}>
              <FileText aria-hidden />
              {t('admin.list.menu.documents')}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onClick={() =>
              go(designerPath(flow.key, flow.currentVersion.no, 'versions'))
            }
          >
            <History aria-hidden />
            {t('admin.list.menu.versions')}
          </DropdownMenuItem>
          {approvalClientSlots.adminFlowsRowActions.map((Action) => (
            <Action
              key={Action.displayName || Action.name}
              flowKey={flow.key}
              flow={flow}
              onRefresh={onRefresh}
              onExportError={onExportError}
              openDialog={openDialog}
            />
          ))}
          {access.remove ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant='destructive'
                disabled={hasDocuments(flow)}
                onClick={() =>
                  openDialog((close) => (
                    <DeleteDialog
                      flowKey={flow.key}
                      open
                      onOpenChange={(next) => {
                        if (!next) close();
                      }}
                      onDeleted={() => {
                        close();
                        onRefresh();
                      }}
                    />
                  ))
                }
              >
                <Trash2 aria-hidden />
                {t('admin.basic.delete')}
              </DropdownMenuItem>
              {hasDocuments(flow) ? (
                <p className='px-2 py-1 text-xs text-muted-foreground'>
                  {t('admin.basic.deleteReferenced')}
                </p>
              ) : null}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog ? (
        // The row opens the flow on a click; a click inside its dialog (portaled, but bubbling through React) must not.
        <div className='contents' onClick={(event) => event.stopPropagation()}>
          {dialog}
        </div>
      ) : null}
    </>
  );
}

function Stat({
  label,
  value,
  hint,
  dot,
  alert = false,
  active = false,
  navigates = false,
  onClick,
}: {
  label: string;
  value: number;
  hint: string;
  dot: string;
  alert?: boolean;
  active?: boolean;
  navigates?: boolean;
  onClick?: () => void;
}): ReactElement {
  const hasAlert = alert && value > 0;
  const className = cn(
    'group/stat flex min-w-0 flex-col px-4 py-2.5 text-left transition-colors',
    hasAlert
      ? active
        ? 'bg-destructive/10 shadow-[inset_0_-2px_0_0_var(--destructive)]'
        : 'bg-destructive/5'
      : active
        ? 'bg-primary/8 shadow-[inset_0_-2px_0_0_var(--primary)]'
        : undefined,
    onClick &&
      (hasAlert
        ? !active && 'hover:bg-destructive/10'
        : !active && 'hover:bg-muted/50'),
  );
  const content = (
    <>
      <div className='flex items-center gap-1.5 text-xs text-muted-foreground'>
        <span aria-hidden className={cn('size-2 shrink-0 rounded-full', dot)} />
        <span className='truncate'>{label}</span>
        {navigates && onClick ? (
          <ArrowUpRight
            aria-hidden
            className='ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform group-hover/stat:translate-x-0.5 group-hover/stat:-translate-y-0.5'
          />
        ) : null}
      </div>
      <div
        className={cn(
          'mt-1 text-xl leading-tight font-semibold tabular-nums',
          hasAlert
            ? 'text-destructive'
            : active
              ? 'text-primary'
              : 'text-foreground',
        )}
      >
        {value}
      </div>
    </>
  );
  if (!onClick) {
    return (
      <div title={hint} className={className}>
        {content}
      </div>
    );
  }
  return (
    <button
      type='button'
      title={hint}
      aria-pressed={navigates ? undefined : active}
      className={cn(
        className,
        'cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset',
      )}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

function CompactStat({
  label,
  value,
  dot,
  alert = false,
  active = false,
  navigates = false,
  onClick,
}: {
  label: string;
  value: number;
  dot: string;
  alert?: boolean;
  active?: boolean;
  navigates?: boolean;
  onClick?: () => void;
}): ReactElement {
  const hasAlert = alert && value > 0;
  const className = cn(
    'flex min-w-0 flex-col items-center justify-center gap-0.5 px-1.5 py-2 text-center transition-colors',
    hasAlert
      ? active
        ? 'bg-destructive/12'
        : 'bg-destructive/5'
      : active
        ? 'bg-primary/10'
        : undefined,
    onClick && 'cursor-pointer active:bg-muted/70',
  );
  const content = (
    <>
      <span
        className={cn(
          'text-base leading-tight font-semibold tabular-nums',
          hasAlert
            ? 'text-destructive'
            : active
              ? 'text-primary'
              : 'text-foreground',
        )}
      >
        {value}
      </span>
      <span className='flex max-w-full items-center gap-1 text-[11px] leading-tight text-muted-foreground'>
        <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', dot)} />
        <span className='truncate'>{label}</span>
        {navigates && onClick ? (
          <ArrowUpRight aria-hidden className='size-2.5 shrink-0 opacity-75' />
        ) : null}
      </span>
    </>
  );
  if (!onClick) return <div className={className}>{content}</div>;
  return (
    <button
      type='button'
      aria-pressed={navigates ? undefined : active}
      className={className}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

function Stats({
  flows,
  status,
  mobile = false,
  onStatus,
  onDocuments,
}: {
  flows: readonly ApprovalFlowListItem[];
  status: StatusFilter;
  mobile?: boolean;
  onStatus: (status: StatusFilter) => void;
  onDocuments: (() => void) | null;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const on = flows.filter((flow) => matches(flow, 'on')).length;
  const inFlight = flows.reduce((sum, flow) => sum + flow.inFlight, 0);
  const carrying = flows.filter((flow) => flow.inFlight > 0).length;
  const drafts = flows.filter((flow) => matches(flow, 'draft')).length;
  const attention = flows.filter(needsAttention).length;
  const toggle = (next: StatusFilter) =>
    onStatus(status === next ? 'all' : next);
  if (mobile) {
    return (
      <div className='grid grid-cols-4 divide-x divide-border overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'>
        <CompactStat
          label={t('admin.list.stats.enabled')}
          value={on}
          dot='bg-(--status-success)'
          active={status === 'on'}
          onClick={() => toggle('on')}
        />
        <CompactStat
          label={t('admin.list.inFlight')}
          value={inFlight}
          dot='bg-primary'
          navigates
          onClick={onDocuments ?? undefined}
        />
        <CompactStat
          label={t('admin.list.stats.drafts')}
          value={drafts}
          dot='bg-(--status-warning)'
          active={status === 'draft'}
          onClick={() => toggle('draft')}
        />
        <CompactStat
          label={t('admin.list.stats.attention')}
          value={attention}
          dot='bg-destructive'
          alert
          active={status === 'attn'}
          onClick={() => toggle('attn')}
        />
      </div>
    );
  }
  return (
    <div className='grid grid-cols-4 divide-x divide-border overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'>
      <Stat
        label={t('admin.list.stats.enabled')}
        value={on}
        hint={t('admin.list.stats.enabledHint', {
          total: flows.length,
          off: flows.length - on,
        })}
        dot='bg-(--status-success)'
        active={status === 'on'}
        onClick={() => toggle('on')}
      />
      <Stat
        label={t('admin.list.stats.inFlight')}
        value={inFlight}
        hint={t('admin.list.stats.inFlightHint', { count: carrying })}
        dot='bg-primary'
        navigates
        onClick={onDocuments ?? undefined}
      />
      <Stat
        label={t('admin.list.stats.drafts')}
        value={drafts}
        hint={t('admin.list.stats.draftsHint')}
        dot='bg-(--status-warning)'
        active={status === 'draft'}
        onClick={() => toggle('draft')}
      />
      <Stat
        label={t('admin.list.stats.attention')}
        value={attention}
        hint={t('admin.list.stats.attentionHint')}
        dot='bg-destructive'
        alert
        active={status === 'attn'}
        onClick={() => toggle('attn')}
      />
    </div>
  );
}

function FlowCard({
  flow,
  roleTitle,
  scopeTitle,
  canPublish,
  canViewDocuments,
  onOpen,
  onGo,
  onRefresh,
  onExportError,
}: {
  flow: ApprovalFlowListItem;
  roleTitle: (key: string) => string;
  scopeTitle: (key: string) => string;
  canPublish: boolean;
  canViewDocuments: boolean;
  onOpen: () => void;
  onGo: (path: string) => void;
  onRefresh: () => void;
  onExportError: (error: unknown) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const drafts = editableOtherVersions(flow);
  const newestDraft = drafts[0];
  const draftPath = newestDraft
    ? designerPath(flow.key, newestDraft.no, 'flow')
    : undefined;
  const missingInitiators = noInitiators(flow);
  const initiatorNames = flow.initiators.allUsers
    ? t('admin.start.allUsers')
    : (() => {
        const items = [
          ...flow.initiators.roles.map((role) =>
            t('admin.people.role', { role: roleTitle(role) }),
          ),
          ...flow.initiators.users.map((user) => user.nickname),
          ...(flow.initiators.conditionTypes ?? []).map((type) =>
            scopeTitle(type),
          ),
        ];
        if (!items.length) return '';
        const shown = items.slice(0, 2).join(t('center.people.separator'));
        return items.length > 2 ? `${shown} +${items.length - 2}` : shown;
      })();
  const subline =
    flow.category && initiatorNames
      ? `${flow.category} (${initiatorNames})`
      : flow.category || initiatorNames || flow.description || '';
  const initiatorsPath = `${designerPath(flow.key, flow.currentVersion.no, 'basic')}#approval-initiators`;

  return (
    <li
      className='cursor-pointer rounded-xl bg-card px-3 py-2.5 text-card-foreground ring-1 ring-foreground/10 transition-colors active:bg-muted/40'
      data-flow={flow.key}
      onClick={onOpen}
    >
      <div className='flex items-start gap-2.5'>
        <div className={cn('pt-0.5', !flow.enabled && 'opacity-60')}>
          <ApprovalMark name={flow.name} icon={flow.icon} />
        </div>
        <div className='min-w-0 flex-1 space-y-1'>
          <div className='flex items-center gap-2'>
            <a
              href={designerPath(flow.key, flow.currentVersion.no, 'flow')}
              className={cn(
                'min-w-0 flex-1 truncate text-sm font-medium',
                !flow.enabled && 'text-muted-foreground',
              )}
              onClick={(event) => {
                event.stopPropagation();
                if (isPlainLeftClick(event)) {
                  event.preventDefault();
                  onOpen();
                }
              }}
            >
              {flow.name}
            </a>
            <State flow={flow} canPublish={canPublish} size='default' />
            <RowMenu
              flow={flow}
              onRefresh={onRefresh}
              onExportError={onExportError}
              compact
            />
          </div>
              {subline ? (
                <p className='truncate text-xs text-muted-foreground'>
                  {subline}
                </p>
              ) : null}
              <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground'>
                <span className='font-medium text-foreground tabular-nums'>
                  {matches(flow, 'pending')
                    ? t('delivery.unpublished', { no: flow.currentVersion.no })
                    : `V${flow.currentVersion.no}`}
                </span>
                {drafts.length && draftPath ? (
                  <a
                    href={draftPath}
                    className='font-medium whitespace-nowrap text-(--status-warning) hover:underline'
                    onClick={(event) => {
                      event.stopPropagation();
                      if (isPlainLeftClick(event)) {
                        event.preventDefault();
                        onGo(draftPath);
                      }
                    }}
                  >
                    {drafts.length === 1 && newestDraft
                      ? t('admin.list.draftVersion', { no: newestDraft.no })
                      : t('admin.list.draftPending', { count: drafts.length })}
                  </a>
                ) : null}
                {flow.inFlight > 0 ? (
                  canViewDocuments ? (
                    <a
                      href={documentsOf(flow.key)}
                      className='font-medium whitespace-nowrap text-primary tabular-nums hover:underline'
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isPlainLeftClick(event)) {
                          event.preventDefault();
                          onGo(documentsOf(flow.key));
                        }
                      }}
                    >
                      {flow.inFlight} {t('admin.list.inFlight')}
                    </a>
                  ) : (
                    <span className='whitespace-nowrap tabular-nums'>
                      {flow.inFlight} {t('admin.list.inFlight')}
                    </span>
                  )
                ) : null}
                {matches(flow, 'pending') ? (
                  <span className='text-(--status-warning)'>
                    {t('admin.list.unpublishedHint')}
                  </span>
                ) : null}
                {missingInitiators ? (
                  <Tag
                    tone='danger'
                    href={initiatorsPath}
                    onNavigate={() => onGo(initiatorsPath)}
                  >
                    {t('admin.list.noInitiators')}
                  </Tag>
                ) : null}
              </div>
              <Issues flow={flow} onGo={onGo} />
            </div>
          </div>
        </li>
  );
}

export default function ApprovalAdminListPage(): ReactElement {
  const approvalClientSlots = useApprovalSlots();
  const { t } = useApprovalFlowsTranslation();
  const api = useManagementApi();
  const navigate = useNavigate();
  const access = useFlowAccess();
  const mobile = useIsMobile();
  const child = useMatch(`${ADMIN_FLOWS_PATH}/:key/*`);
  const [search, setSearch] = useSearchParams();

  const category = search.get('category') ?? ALL;
  const rawStatus = search.get('status') as StatusFilter | null;
  const status: StatusFilter =
    rawStatus && STATUS_FILTERS.includes(rawStatus) ? rawStatus : 'all';
  const rawSort = search.get('sort') as SortOption | null;
  const sort: SortOption =
    rawSort && SORT_OPTIONS.includes(rawSort) ? rawSort : 'default';
  const q = search.get('q') ?? '';

  const updateSearch = useCallback(
    (patch: Record<string, string | undefined>) => {
      setSearch(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(patch)) {
            if (value) next.set(key, value);
            else next.delete(key);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearch],
  );

  const [exportError, setExportError] = useState<unknown>(null);

  const list = useQuery({
    queryKey: ['approvalFlows', 'list'],
    queryFn: () => api.list(),
    enabled: !child && access.view,
  });
  const failure = useFirstLoadFailure(list);
  const flows = useMemo(() => list.data?.flows ?? [], [list.data]);
  const hasRoles = useMemo(
    () => flows.some((flow) => flow.initiators.roles.length > 0),
    [flows],
  );
  const roleTitle = useRoleTitle(!child && hasRoles);
  const titleOf = useScopeDescriber();
  const scopeTitle = useCallback(
    (key: string) => titleOf(key) ?? key,
    [titleOf],
  );

  const categories = useMemo(
    () => [...new Set(flows.map((flow) => flow.category).filter(Boolean))],
    [flows],
  );
  const shown = useMemo(() => {
    const needle = q.trim().toLocaleLowerCase();
    const matched = flows.filter(
      (flow) =>
        (category === ALL || flow.category === category) &&
        matches(flow, status) &&
        (!needle ||
          [flow.name, flow.key, flow.description ?? '', flow.category].some(
            (text) => text.toLocaleLowerCase().includes(needle),
          )),
    );
    if (sort === 'default') return matched;
    return [...matched].sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'inFlight':
          return b.inFlight - a.inFlight || a.name.localeCompare(b.name);
        case 'attention':
          return (
            Number(needsAttention(b)) - Number(needsAttention(a)) ||
            b.inFlight - a.inFlight ||
            a.name.localeCompare(b.name)
          );
        case 'recent':
          return (
            latestUpdatedTime(b) - latestUpdatedTime(a) ||
            a.name.localeCompare(b.name)
          );
      }
    });
  }, [flows, category, status, q, sort]);
  const headerActions = approvalClientSlots.adminFlowsHeaderActions;
  const refresh = () => {
    void list.refetch();
  };
  if (child) return <Outlet />;
  const go = (path: string) => void navigate(path);
  const open = (flow: ApprovalFlowListItem) =>
    go(designerPath(flow.key, flow.currentVersion.no, 'flow'));
  const menu = (flow: ApprovalFlowListItem) => (
    <RowMenu flow={flow} onRefresh={refresh} onExportError={setExportError} />
  );
  const filtered = category !== ALL || status !== 'all' || q.trim() !== '';
  const filterCount =
    (category !== ALL ? 1 : 0) +
    (status !== 'all' ? 1 : 0) +
    (sort !== 'default' ? 1 : 0);
  let body: ReactNode;
  if (access.loading || (list.isLoading && !failure))
    body = (
      <div className='space-y-2'>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className='h-14' />
        ))}
      </div>
    );
  else if (!access.view)
    body = (
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{t('admin.list.denied')}</EmptyTitle>
          <EmptyDescription>{t('admin.list.deniedHint')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  else if (failure)
    body = (
      <ListLoadFailed
        title={t('admin.list.failed')}
        error={failure.error}
        retry={refresh}
        retrying={list.isFetching}
      />
    );
  else if (!flows.length)
    body = (
      <Empty className='border'>
        <EmptyHeader>
          <EmptyTitle>{t('admin.list.empty')}</EmptyTitle>
          <EmptyDescription>{t('admin.list.emptyHint')}</EmptyDescription>
        </EmptyHeader>
        {headerActions.length > 0 ? (
          <EmptyContent className='grid w-full max-w-2xl items-stretch gap-3 sm:grid-cols-3'>
            {headerActions.map((Action) => (
              <Action
                key={Action.displayName || Action.name}
                flows={flows}
                categories={categories}
                emptyState
                onRefresh={refresh}
              />
            ))}
          </EmptyContent>
        ) : null}
      </Empty>
    );
  else if (!shown.length)
    body = (
      <ListNoResults
        title={t('admin.list.noMatches')}
        onClear={() =>
          updateSearch({
            category: undefined,
            status: undefined,
            q: undefined,
          })
        }
      />
    );
  else if (mobile)
    body = (
      <ul className='space-y-2'>
        {shown.map((flow) => (
          <FlowCard
            canPublish={access.publish}
            canViewDocuments={access.documents}
            key={flow.key}
            flow={flow}
            roleTitle={roleTitle}
            scopeTitle={scopeTitle}
            onOpen={() => open(flow)}
            onGo={go}
            onRefresh={refresh}
            onExportError={setExportError}
          />
        ))}
      </ul>
    );
  else
    body = (
      <div className='overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className='pl-4'>{t('admin.list.approval')}</TableHead>
              <TableHead>{t('admin.list.version')}</TableHead>
              <TableHead>{t('admin.list.inFlight')}</TableHead>
              <TableHead>{t('admin.list.initiators')}</TableHead>
              <TableHead className='whitespace-nowrap'>
                {t(access.publish ? 'admin.basic.enabled' : 'admin.basic.status')}
              </TableHead>
              <TableHead className='w-12' />
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((flow) => (
              <TableRow
                key={flow.key}
                className='cursor-pointer'
                data-flow={flow.key}
                onClick={() => open(flow)}
              >
                <TableCell className='max-w-96 py-3 pl-4 whitespace-normal'>
                  <div className='flex items-center gap-3'>
                    <div className={cn(!flow.enabled && 'opacity-70')}>
                      <ApprovalMark name={flow.name} icon={flow.icon} />
                    </div>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-wrap items-center gap-1.5'>
                        <a
                          href={designerPath(
                            flow.key,
                            flow.currentVersion.no,
                            'flow',
                          )}
                          className={cn(
                            'font-medium hover:underline',
                            !flow.enabled && 'text-foreground/75',
                          )}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (isPlainLeftClick(event)) {
                              event.preventDefault();
                              open(flow);
                            }
                          }}
                        >
                          {flow.name}
                        </a>
                        {flow.category ? (
                          <button
                            type='button'
                            aria-pressed={category === flow.category}
                            title={t('admin.basic.category')}
                            className={cn(
                              'inline-flex h-5 cursor-pointer items-center rounded border px-1.5 text-xs font-normal whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                              category === flow.category
                                ? 'border-primary/40 bg-primary/10 text-primary'
                                : 'border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                            )}
                            onClick={(event) => {
                              event.stopPropagation();
                              updateSearch({
                                category:
                                  category === flow.category
                                    ? undefined
                                    : flow.category,
                              });
                            }}
                          >
                            {flow.category}
                          </button>
                        ) : null}
                      </div>
                      {flow.description ? (
                        <div
                          title={flow.description}
                          className='truncate text-xs text-muted-foreground'
                        >
                          {flow.description}
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <Issues flow={flow} onGo={go} className='pl-12' />
                </TableCell>
                <TableCell>
                  <VersionCell flow={flow} onGo={go} />
                </TableCell>
                <TableCell className='tabular-nums'>
                  {flow.inFlight && access.documents ? (
                    <a
                      href={documentsOf(flow.key)}
                      className='font-medium text-primary hover:underline'
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isPlainLeftClick(event)) {
                          event.preventDefault();
                          go(documentsOf(flow.key));
                        }
                      }}
                    >
                      {flow.inFlight}
                    </a>
                  ) : (
                    <span
                      className={cn(!flow.inFlight && 'text-muted-foreground')}
                    >
                      {flow.inFlight}
                    </span>
                  )}
                </TableCell>
                <TableCell className='max-w-56 whitespace-normal'>
                  <Initiators
                    flow={flow}
                    roleTitle={roleTitle}
                    scopeTitle={scopeTitle}
                    onGo={go}
                  />
                </TableCell>
                <TableCell>
                  <State flow={flow} canPublish={access.publish} />
                </TableCell>
                <TableCell className='pr-2'>{menu(flow)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  const pageHeaderActions =
    // Not while the list is unknown, and an application without approvals offers them in its guide instead.
    !flows.length || headerActions.length === 0
      ? undefined
      : headerActions.map((Action) => (
          <Action
            key={Action.displayName || Action.name}
            flows={flows}
            categories={categories}
            emptyState={false}
            onRefresh={refresh}
          />
        ));
  return (
    <PageContainer>
      <PageHeader
        title={t('nav.admin')}
        description={t('admin.list.subtitle')}
        actions={
          pageHeaderActions || access.view ? (
            <>
              {pageHeaderActions}
              {access.view ? (
                <RefreshButton
                  label={t('center.detail.refresh')}
                  refreshing={list.isFetching}
                  onRefresh={refresh}
                />
              ) : null}
            </>
          ) : undefined
        }
      />
      <AdminSections value='flows' count={list.data ? flows.length : null} />
      {list.data?.importFailures?.map(({ key, reason }) => {
        const flow = flows.find((item) => item.key === key);
        return (
          <Alert key={key} variant='destructive' className='wrap-anywhere'>
            <AlertTitle>
              {t('admin.list.importFailed', { name: flow?.name ?? key })}
            </AlertTitle>
            <AlertDescription>
              {reason}
              {flow?.enabled
                ? ' ' +
                  t('admin.list.stillActive', { no: flow.currentVersion.no })
                : null}
            </AlertDescription>
          </Alert>
        );
      })}
      {flows.length ? (
        <Stats
          flows={flows}
          status={status}
          mobile={mobile}
          onStatus={(next) =>
            updateSearch({ status: next === 'all' ? undefined : next })
          }
          onDocuments={access.documents ? () => go(ADMIN_DOCUMENTS_PATH) : null}
        />
      ) : null}
      <div className='flex flex-col gap-3'>
        {flows.length ? (
          mobile ? (
            <div className='space-y-2'>
              <div className='flex items-center gap-2'>
                <FlowSearchInput
                  className='min-w-0 flex-1'
                  value={q}
                  placeholder={t('admin.list.search')}
                  clearLabel={t('center.filters.clearSearch')}
                  onChange={(next) => updateSearch({ q: next || undefined })}
                />
                <MobileFilterSheet
                  title={t('admin.documents.filters')}
                  count={filterCount}
                  clearLabel={t('admin.list.clearFilters')}
                  onClear={() =>
                    updateSearch({
                      category: undefined,
                      status: undefined,
                      sort: undefined,
                    })
                  }
                >
                  {categories.length ? (
                    <MobileFilterField label={t('admin.basic.category')}>
                      <Select
                        items={[
                          { value: ALL, label: t('admin.list.all') },
                          ...categories.map((entry) => ({
                            value: entry,
                            label: entry,
                          })),
                        ]}
                        value={category}
                        onValueChange={(value) =>
                          updateSearch({
                            category:
                              !value || value === ALL
                                ? undefined
                                : String(value),
                          })
                        }
                      >
                        <SelectTrigger
                          className='w-full'
                          aria-label={t('admin.basic.category')}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={ALL}>
                            {t('admin.list.all')}
                          </SelectItem>
                          {categories.map((entry) => (
                            <SelectItem key={entry} value={entry}>
                              {entry}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </MobileFilterField>
                  ) : null}
                  <MobileFilterField label={t('admin.list.statusFilter.label')}>
                    <Select
                      items={STATUS_FILTERS.map((value) => ({
                        value,
                        label:
                          value === 'pending'
                            ? t('delivery.pending')
                            : t(`admin.list.statusFilter.${value}`),
                      }))}
                      value={status}
                      onValueChange={(value) =>
                        updateSearch({
                          status: !value || value === 'all' ? undefined : value,
                        })
                      }
                    >
                      <SelectTrigger
                        className='w-full'
                        aria-label={t('admin.list.statusFilter.label')}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUS_FILTERS.map((value) => (
                          <SelectItem key={value} value={value}>
                            {value === 'pending'
                              ? t('delivery.pending')
                              : t(`admin.list.statusFilter.${value}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </MobileFilterField>
                  <MobileFilterField label={t('admin.list.sort.label')}>
                    <Select
                      items={SORT_OPTIONS.map((value) => ({
                        value,
                        label: t(`admin.list.sort.${value}`),
                      }))}
                      value={sort}
                      onValueChange={(value) =>
                        updateSearch({
                          sort:
                            !value || value === 'default' ? undefined : value,
                        })
                      }
                    >
                      <SelectTrigger
                        className='w-full'
                        aria-label={t('admin.list.sort.label')}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SORT_OPTIONS.map((value) => (
                          <SelectItem key={value} value={value}>
                            {t(`admin.list.sort.${value}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </MobileFilterField>
                </MobileFilterSheet>
              </div>
              {filtered ? (
                <div className='flex items-center justify-between gap-2'>
                  <p className='text-xs text-muted-foreground tabular-nums'>
                    {t('admin.list.shown', {
                      count: shown.length,
                      total: flows.length,
                    })}
                  </p>
                  {shown.length > 0 ? (
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      className='h-6 px-2 text-xs'
                      onClick={() =>
                        updateSearch({
                          category: undefined,
                          status: undefined,
                          q: undefined,
                        })
                      }
                    >
                      {t('admin.list.clearFilters')}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : (
            <div className='flex flex-wrap items-center gap-2'>
              <FlowSearchInput
                className='min-w-52 flex-1 sm:max-w-72'
                value={q}
                placeholder={t('admin.list.search')}
                clearLabel={t('center.filters.clearSearch')}
                onChange={(next) => updateSearch({ q: next || undefined })}
              />
              {categories.length ? (
                <Select
                  items={[
                    { value: ALL, label: t('admin.list.all') },
                    ...categories.map((entry) => ({
                      value: entry,
                      label: entry,
                    })),
                  ]}
                  value={category}
                  onValueChange={(value) =>
                    updateSearch({
                      category:
                        !value || value === ALL ? undefined : String(value),
                    })
                  }
                >
                  <SelectTrigger
                    className='w-fit min-w-32 max-w-full'
                    aria-label={t('admin.basic.category')}
                  >
                    <span className='text-muted-foreground'>
                      {t('admin.basic.category')}
                    </span>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{t('admin.list.all')}</SelectItem>
                    {categories.map((entry) => (
                      <SelectItem key={entry} value={entry}>
                        {entry}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <Select
                items={STATUS_FILTERS.map((value) => ({
                  value,
                  label:
                    value === 'pending'
                      ? t('delivery.pending')
                      : t(`admin.list.statusFilter.${value}`),
                }))}
                value={status}
                onValueChange={(value) =>
                  updateSearch({
                    status: !value || value === 'all' ? undefined : value,
                  })
                }
              >
                <SelectTrigger
                  className='w-fit min-w-32 max-w-full'
                  aria-label={t('admin.list.statusFilter.label')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {value === 'pending'
                        ? t('delivery.pending')
                        : t(`admin.list.statusFilter.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                items={SORT_OPTIONS.map((value) => ({
                  value,
                  label: t(`admin.list.sort.${value}`),
                }))}
                value={sort}
                onValueChange={(value) =>
                  updateSearch({
                    sort: !value || value === 'default' ? undefined : value,
                  })
                }
              >
                <SelectTrigger
                  className='w-fit min-w-32 max-w-full'
                  aria-label={t('admin.list.sort.label')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((value) => (
                    <SelectItem key={value} value={value}>
                      {t(`admin.list.sort.${value}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {filtered ? (
                <div className='ml-auto flex items-center gap-2'>
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    {t('admin.list.shown', {
                      count: shown.length,
                      total: flows.length,
                    })}
                  </span>
                  {shown.length > 0 ? (
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() =>
                        updateSearch({
                          category: undefined,
                          status: undefined,
                          q: undefined,
                        })
                      }
                    >
                      {t('admin.list.clearFilters')}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        ) : null}
        {exportError ? (
          <p role='alert' className='text-sm text-destructive'>
            {errorMessage(t, exportError)}
          </p>
        ) : null}
        {list.isRefetchError ? (
          <ListRefreshFailed
            title={t('admin.list.failed')}
            error={list.error}
            retry={refresh}
            retrying={list.isFetching}
          />
        ) : null}
        {body}
      </div>
    </PageContainer>
  );
}
