import { ChevronDown, ChevronUp, Lock, Search } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';

import type { ConfigItem } from '../../lib/api.js';
import {
  CONFIG_CATALOG,
  CONFIG_GROUPS,
  groupOf,
  optionsOf,
  type ConfigGroup,
} from '../../lib/catalog.js';
import { descriptionOf, titleOf, type Translate } from '../../lib/format.js';
import {
  matchesStatus,
  NO_FILTERS,
  type ItemFilters,
  type StatusFilter,
} from './filters.js';
import {
  ItemRow,
  RemoteRow,
  type Draft,
  type DraftChange,
} from './item-row.js';
import type { RestartTarget, StaleReason } from './review.js';

/** Within a group: what the caller can change first, then the settings the catalog describes, then by path. */
function byRelevance(a: ConfigItem, b: ConfigItem): number {
  const rank = (item: ConfigItem) =>
    item.actions.includes('set') ? 0 : CONFIG_CATALOG[item.path] ? 1 : 2;
  return rank(a) - rank(b) || a.path.localeCompare(b.path);
}

/** The settings, searchable and filtered by state and group, each group a section; startup settings fold away. */
export function ItemsTab({
  items,
  filters,
  onFilters,
  drafts,
  stale,
  pendingTargets,
  onDraft,
  canEdit,
  lockedReason,
  t,
}: {
  readonly items: readonly ConfigItem[];
  readonly filters: ItemFilters;
  readonly onFilters: (filters: ItemFilters) => void;
  readonly drafts: Readonly<Record<string, Draft>>;
  readonly stale: ReadonlyMap<string, StaleReason>;
  /** Every setting a restart would apply, shared with the banner and the restart dialog, including ones only other instances list. */
  readonly pendingTargets: readonly RestartTarget[];
  readonly onDraft: (path: string, draft: DraftChange | undefined) => void;
  readonly canEdit: boolean;
  readonly lockedReason: 'noPermission' | 'storeDisabled';
  readonly t: Translate;
}): ReactElement {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [bootstrapOpen, setBootstrapOpen] = useState(false);
  const query = filters.query.trim().toLowerCase();
  const byPath = new Map(items.map((item) => [item.path, item] as const));
  const targets = new Map(
    pendingTargets.map((target) => [target.path, target] as const),
  );
  const pending: ReadonlySet<string> = new Set(targets.keys());
  // Settings only other instances wait for: counted and listed too, as read-only rows.
  const remoteOnly = pendingTargets.filter(
    (target) => !byPath.has(target.path),
  );
  const matchesQuery = (path: string, extra: readonly string[] = []) =>
    !query ||
    [path, titleOf(path, t), descriptionOf(path, t) ?? '', ...extra]
      .join(' ')
      .toLowerCase()
      .includes(query);
  const counts: Record<StatusFilter, number> = {
    all: items.length,
    editable: items.filter((item) => matchesStatus(item, 'editable', pending))
      .length,
    customized: items.filter((item) =>
      matchesStatus(item, 'customized', pending),
    ).length,
    pendingRestart:
      items.filter((item) => matchesStatus(item, 'pendingRestart', pending))
        .length + remoteOnly.length,
    lockedByEnv: items.filter((item) =>
      matchesStatus(item, 'lockedByEnv', pending),
    ).length,
  };
  const statuses: StatusFilter[] = [
    'all',
    ...(canEdit ? (['editable'] as const) : []),
    'customized',
    ...(counts.pendingRestart || filters.status === 'pendingRestart'
      ? (['pendingRestart'] as const)
      : []),
    'lockedByEnv',
  ];
  const visible = [...items].sort(byRelevance).filter((item) => {
    if (filters.group !== 'all' && groupOf(item) !== filters.group)
      return false;
    if (!matchesStatus(item, filters.status, pending)) return false;
    return matchesQuery(item.path, [
      item.variable ?? '',
      item.shadowedBy ?? '',
    ]);
  });
  // Shown with the waiting filter, or when a search over every setting finds them.
  const visibleRemote = remoteOnly.filter(
    (target) =>
      (filters.status === 'pendingRestart' ||
        (filters.status === 'all' && query !== '')) &&
      (filters.group === 'all' || groupOf(target) === filters.group) &&
      matchesQuery(target.path),
  );
  const groupCounts = new Map<ConfigGroup, number>();
  for (const item of items)
    groupCounts.set(groupOf(item), (groupCounts.get(groupOf(item)) ?? 0) + 1);
  const sections = CONFIG_GROUPS.map((group) => ({
    group,
    rows: visible.filter((item) => groupOf(item) === group),
    remote: visibleRemote.filter((target) => groupOf(target) === group),
  })).filter((section) => section.rows.length + section.remote.length > 0);
  // Startup settings open by themselves when asked for: their group, a search, or the environment filter.
  const bootstrapAuto =
    filters.group === 'bootstrap' ||
    query !== '' ||
    filters.status === 'lockedByEnv' ||
    filters.status === 'pendingRestart';
  const toggle = (path: string) =>
    setExpanded((previous) => {
      const next = new Set(previous);
      if (!next.delete(path)) next.add(path);
      return next;
    });
  const pill = (active: boolean) =>
    `inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors ${
      active
        ? 'border-foreground bg-foreground text-background'
        : 'bg-background text-muted-foreground hover:text-foreground'
    }`;
  return (
    <div className='space-y-3'>
      <div className='flex flex-col gap-2 lg:flex-row lg:items-center'>
        <div className='relative min-w-0 flex-1'>
          <Search
            className='pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground'
            aria-hidden
          />
          <Input
            type='search'
            className='pl-8'
            aria-label={t('filters.search')}
            placeholder={t('filters.search')}
            value={filters.query}
            onChange={(event) =>
              onFilters({ ...filters, query: event.target.value })
            }
          />
        </div>
        <div
          className='flex flex-wrap gap-1.5'
          role='group'
          aria-label={t('filters.all')}
        >
          {statuses.map((status) => (
            <button
              key={status}
              type='button'
              aria-pressed={filters.status === status}
              className={pill(filters.status === status)}
              onClick={() => onFilters({ ...filters, status })}
            >
              {t(`filters.${status}`)}
              <span className='font-mono opacity-70'>{counts[status]}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        className='-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1'
        role='group'
        aria-label={t('groups.all')}
      >
        {(
          [
            'all',
            ...CONFIG_GROUPS.filter((group) => groupCounts.has(group)),
          ] as const
        ).map((group) => (
          <button
            key={group}
            type='button'
            aria-pressed={filters.group === group}
            className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md border px-2.5 text-xs ${
              filters.group === group
                ? 'border-primary/40 bg-primary/10 font-medium text-primary'
                : 'bg-muted/40 text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => onFilters({ ...filters, group })}
          >
            {t(`groups.${group}`)}
            <span className='font-mono opacity-70'>
              {group === 'all' ? items.length : groupCounts.get(group)}
            </span>
          </button>
        ))}
      </div>
      {sections.length === 0 ? (
        <div className='flex flex-wrap items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-sm text-muted-foreground'>
          {t('filters.empty')}
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => onFilters(NO_FILTERS)}
          >
            {t('filters.reset')}
          </Button>
        </div>
      ) : (
        sections.map(({ group, rows, remote }) => {
          const bootstrap = group === 'bootstrap';
          const collapsed = bootstrap && !bootstrapAuto && !bootstrapOpen;
          const heading = (
            <>
              <span className='flex flex-wrap items-center gap-2'>
                <span className='text-sm font-semibold'>
                  {t(`groups.${group}`)}
                </span>
                <Badge variant='outline' className='text-muted-foreground'>
                  {t('groups.count', { count: rows.length + remote.length })}
                </Badge>
                {bootstrap && (
                  <Badge variant='outline' className='text-muted-foreground'>
                    <Lock aria-hidden />
                    {t('groups.bootstrapReadOnly')}
                  </Badge>
                )}
              </span>
              <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
                {t(
                  `groups.descriptions.${bootstrap && collapsed ? 'bootstrapCollapsed' : group}`,
                )}
                {bootstrap &&
                  (collapsed ? (
                    <ChevronDown className='size-3' aria-hidden />
                  ) : (
                    <ChevronUp className='size-3' aria-hidden />
                  ))}
              </span>
            </>
          );
          const headClass =
            'flex w-full flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2 text-left sm:px-4';
          return (
            <section
              key={group}
              className='overflow-hidden rounded-lg border'
              aria-label={t(`groups.${group}`)}
            >
              {bootstrap && !bootstrapAuto ? (
                <button
                  type='button'
                  className={headClass}
                  aria-expanded={!collapsed}
                  onClick={() => setBootstrapOpen((open) => !open)}
                >
                  {heading}
                </button>
              ) : (
                <div className={headClass}>{heading}</div>
              )}
              {!collapsed &&
                rows.map((item) => (
                  <ItemRow
                    key={item.path}
                    item={item}
                    draft={drafts[item.path]}
                    stale={stale.get(item.path)}
                    pending={targets.get(item.path)}
                    options={optionsOf(item, items)}
                    expanded={expanded.has(item.path)}
                    canEdit={canEdit}
                    lockedReason={lockedReason}
                    onToggle={() => toggle(item.path)}
                    onChange={(draft) => onDraft(item.path, draft)}
                    onUndo={() => onDraft(item.path, undefined)}
                    onReset={() => onDraft(item.path, { op: 'unset' })}
                    t={t}
                  />
                ))}
              {!collapsed &&
                remote.map((target) => (
                  <RemoteRow key={target.path} target={target} t={t} />
                ))}
            </section>
          );
        })
      )}
    </div>
  );
}
