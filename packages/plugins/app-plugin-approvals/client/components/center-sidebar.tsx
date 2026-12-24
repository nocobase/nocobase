/**
 * The approval center's own sidebar content (`sidebar.contentLoader` on `/approvals`): the sources, each with the
 * approvals it holds folded under it. The whole row of a source is one target: from elsewhere it opens the source and
 * unfolds it, on the source's full list it folds and unfolds, and from one of its approvals it goes back to the full
 * list. In the icon mode a source opens its approvals beside it instead.
 */
import type { AppClientRouteSidebarContentProps } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  ChevronRight,
  CircleCheckBig,
  FileCheck,
  Inbox,
  Mail,
  Send,
  type LucideIcon,
} from 'lucide-react';
import {
  createElement,
  useState,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';

import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '#components/ui/popover';
import { useApprovalSlots } from '#extensions/slots';
import { useTaskCounts } from '#hooks/use-task-counts';
import { approvalIcon } from '#lib/approval-icons';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import type { ApprovalTaskGroup } from '../../shared/views.js';
import { flowPath, tasksPath } from '../paths.js';
import { groupsOf, totalsOf, type BoxTotals } from '../pages/center/boxes.js';
import {
  useRefreshOnCounts,
  useTaskGroups,
} from '../pages/center/task-list-data.js';
import { BoxCount } from './box-count.js';

interface Source {
  readonly key: string;
  readonly path: string;
  readonly label: string;
  readonly icon: LucideIcon;
  readonly groups: readonly ApprovalTaskGroup[];
  readonly totals: BoxTotals;
}

const ICONS = {
  pending: Inbox,
  mine: Send,
  done: CircleCheckBig,
  cc: Mail,
} as const;

const ROW =
  'flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring [&>svg]:size-4 [&>svg]:shrink-0';
const SELECTED =
  'bg-sidebar-primary font-medium text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground';

export default function ApprovalCenterSidebar({
  collapsed,
  closeMobile,
}: AppClientRouteSidebarContentProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const { centerNavItems } = useApprovalSlots();
  const location = useLocation();
  const [search] = useSearchParams();
  const counts = useTaskCounts();
  const groups = useTaskGroups();
  useRefreshOnCounts(counts);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());

  const itemLabel = (item: (typeof centerNavItems)[number]): string =>
    item.namespace
      ? tGlobal(item.labelKey, { ns: item.namespace })
      : t(item.labelKey);
  const extensions = [...centerNavItems].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );
  const sources: Source[] = [
    ...(['pending', 'mine', 'done', 'cc'] as const).map((key) => ({
      key,
      path: tasksPath(key),
      label: t(`center.tabs.${key}`),
      icon: ICONS[key],
      groups: groupsOf(groups, key),
      totals: totalsOf(groups, key),
    })),
    ...extensions
      .filter((item) => item.placement !== 'footer')
      .map((item) => {
        const own = groupsOf(groups, item.key);
        const count = item.badge?.({ ...counts }) ?? 0;
        return {
          key: item.key,
          path: item.path,
          label: itemLabel(item),
          icon: item.icon ?? FileCheck,
          groups: own,
          totals: own.length
            ? totalsOf(groups, item.key)
            : { count, alert: count, drafts: 0 },
        };
      }),
  ];
  const links = extensions.filter((item) => item.placement === 'footer');

  const path = location.pathname.replace(/\/+$/, '');
  // A document's own page keeps the list it was opened from selected.
  const openedFrom = (location.state as { box?: unknown } | null)?.box;
  const current = sources.find(
    (source) =>
      path === source.path ||
      (openedFrom === source.key && !sources.some((s) => s.path === path)),
  )?.key;
  const onList = sources.some((source) => source.path === path);
  const approvalKey = onList ? (search.get('approval') ?? '') : '';

  if (collapsed)
    return (
      <nav aria-label={t('nav.center')} className='flex flex-col gap-1 p-2'>
        {sources.map((source) => (
          <CollapsedSource
            key={source.key}
            source={source}
            selected={source.key === current}
            approvalKey={source.key === current ? approvalKey : undefined}
          />
        ))}
        {links.map((item) => {
          const Icon = item.icon ?? FileCheck;
          return (
            <Link
              key={item.key}
              to={item.path}
              title={itemLabel(item)}
              aria-label={itemLabel(item)}
              className={cn(
                ROW,
                'size-8 justify-center p-0',
                path === item.path && SELECTED,
              )}
            >
              <Icon aria-hidden />
            </Link>
          );
        })}
      </nav>
    );

  const toggle = (key: string, next?: boolean): void =>
    setOpen((previous) => {
      const result = new Set(previous);
      if (next ?? !previous.has(key)) result.add(key);
      else result.delete(key);
      return result;
    });

  return (
    <nav
      aria-label={t('nav.center')}
      className='flex min-h-full flex-col gap-1 p-2'
    >
      <div className='flex h-8 items-center px-2 text-xs font-medium text-sidebar-foreground/70'>
        {t('nav.groupApprovals')}
      </div>
      <ul className='flex flex-col gap-1'>
        {sources.map((source) => {
          const selected = source.key === current;
          // An address that names an approval shows it, folded or not.
          const expanded =
            open.has(source.key) || (selected && approvalKey !== '');
          return (
            <li key={source.key}>
              <SourceRow
                source={source}
                selected={selected}
                expanded={expanded}
                onClick={(event) => {
                  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                  if (selected && onList && !approvalKey) {
                    event.preventDefault();
                    toggle(source.key);
                    return;
                  }
                  toggle(source.key, true);
                  closeMobile();
                }}
              />
              {expanded && source.groups.length ? (
                <ul className='ml-4 flex flex-col gap-0.5 border-l border-sidebar-border py-1 pl-2'>
                  {source.groups.map((group) => (
                    <li key={group.approvalKey}>
                      <FlowRow
                        source={source}
                        group={group}
                        selected={selected && approvalKey === group.approvalKey}
                        onClick={() => {
                          toggle(source.key, true);
                          closeMobile();
                        }}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
      {links.length ? (
        <ul className='mt-auto flex flex-col gap-1 pt-2'>
          {links.map((item) => {
            const Icon = item.icon ?? FileCheck;
            return (
              <li key={item.key}>
                <Link
                  to={item.path}
                  onClick={closeMobile}
                  aria-current={path === item.path ? 'page' : undefined}
                  className={cn(ROW, path === item.path && SELECTED)}
                >
                  <Icon aria-hidden />
                  <span className='min-w-0 flex-1 truncate'>
                    {itemLabel(item)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}

function SourceRow({
  source,
  selected,
  expanded,
  onClick,
}: {
  source: Source;
  selected: boolean;
  expanded: boolean;
  onClick: (event: MouseEvent) => void;
}): ReactElement {
  const Icon = source.icon;
  const foldable = source.groups.length > 0;
  return (
    <Link
      to={source.path}
      aria-current={selected ? 'page' : undefined}
      {...(foldable ? { 'aria-expanded': expanded } : {})}
      className={cn(ROW, selected && SELECTED)}
      data-box={source.key}
      onClick={onClick}
    >
      <Icon aria-hidden />
      <span className='min-w-0 flex-1 truncate'>{source.label}</span>
      <BoxCount {...source.totals} />
      <ChevronRight
        aria-hidden
        className={cn(
          'text-muted-foreground transition-transform',
          expanded && 'rotate-90',
          !foldable && 'invisible',
        )}
      />
    </Link>
  );
}

function FlowRow({
  source,
  group,
  selected,
  onClick,
}: {
  source: Source;
  group: ApprovalTaskGroup;
  selected: boolean;
  onClick: () => void;
}): ReactElement {
  return (
    <Link
      to={flowPath(source.path, group.approvalKey)}
      aria-current={selected ? 'page' : undefined}
      className={cn(ROW, 'h-8', selected && SELECTED)}
      data-approval={group.approvalKey}
      onClick={onClick}
    >
      {createElement(approvalIcon(group.icon) ?? FileCheck, {
        'aria-hidden': true,
      })}
      <span className='min-w-0 flex-1 truncate' title={group.name}>
        {group.name}
      </span>
      <BoxCount count={group.count} alert={group.alert ?? 0} />
    </Link>
  );
}

/** The icon mode: the source's approvals open beside its icon, which carries a dot when something needs the viewer. */
function CollapsedSource({
  source,
  selected,
  approvalKey,
}: {
  source: Source;
  selected: boolean;
  approvalKey: string | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [open, setOpen] = useState(false);
  const Icon = source.icon;
  const choose = (): void => setOpen(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type='button'
            title={source.label}
            aria-label={source.label}
            data-box={source.key}
            className={cn(
              ROW,
              'relative size-8 justify-center p-0',
              selected && SELECTED,
            )}
          />
        }
      >
        <Icon aria-hidden />
        {source.totals.alert ? (
          <span
            aria-hidden
            className='absolute top-1 right-1 size-1.5 rounded-full bg-destructive'
          />
        ) : null}
      </PopoverTrigger>
      <PopoverContent side='right' align='start' className='w-60 gap-1 p-1.5'>
        <PopoverTitle className='flex items-center justify-between px-2 py-1 text-sm'>
          {source.label}
          <BoxCount {...source.totals} />
        </PopoverTitle>
        <Link
          to={source.path}
          onClick={choose}
          className={cn(ROW, 'h-8', approvalKey === '' && SELECTED)}
        >
          <span className='flex-1'>{t('center.filters.allApprovals')}</span>
        </Link>
        {source.groups.map((group) => (
          <FlowRow
            key={group.approvalKey}
            source={source}
            group={group}
            selected={approvalKey === group.approvalKey}
            onClick={choose}
          />
        ))}
      </PopoverContent>
    </Popover>
  );
}
