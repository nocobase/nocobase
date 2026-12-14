/**
 * The Settings tab: a search and state filters over every section, the section list, and either the selected
 * section's panel (`?section=<key>`) or, while searching or filtering, what matches across sections.
 */
import { Search } from 'lucide-react';
import { useMemo, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';

import {
  isBrowsing,
  matchesQuery,
  matchesStatus,
  NO_FILTERS,
  type ItemFilters,
  type StatusFilter,
} from './filters.js';
import { buildCategories, sectionOf, type CategoryInfo } from './model.js';
import { SectionNav, SectionSelect, type SectionState } from './nav.js';
import { SearchResults, SectionPanel } from './panel.js';
import { sectionHits, type SectionHits } from './search.js';
import { useConfigShell } from './shell.js';
import { UI_KIT } from './ui-kit.js';

export function SettingsView({
  filters,
  onFilters,
}: {
  readonly filters: ItemFilters;
  readonly onFilters: (filters: ItemFilters) => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t, items, meta, registry, canEdit, drafts } = shell;
  const [params, setParams] = useSearchParams();
  const categories = useMemo(
    () => buildCategories(items, meta, registry, canEdit),
    [items, meta, registry, canEdit],
  );
  const sections = categories.flatMap((category) => category.sections);
  const pending: ReadonlySet<string> = new Set(shell.pending.keys());
  // Settings only other instances wait for: counted and listed too, as read-only rows.
  const remoteOnly = [...shell.pending.keys()].filter(
    (path) => !shell.byPath.has(path),
  );
  const states = new Map<string, SectionState>(
    sections.map((section) => [
      section.key,
      {
        count: section.items.length,
        pending:
          section.items.some((item) => pending.has(item.path)) ||
          remoteOnly.some((path) => sectionOf(path) === section.key),
        drafts: Object.keys(drafts).filter(
          (path) => sectionOf(path) === section.key,
        ).length,
      },
    ]),
  );
  const requested = params.get('section');
  const selected =
    sections.find((section) => section.key === requested) ?? sections[0];
  const browsing = isBrowsing(filters);

  const select = (section: string) => {
    onFilters(NO_FILTERS);
    setParams(
      (previous) => {
        const query = new URLSearchParams(previous);
        query.set('section', section);
        return query;
      },
      { replace: true },
    );
  };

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

  const hits: SectionHits[] = browsing
    ? []
    : sections
        .map((section) => sectionHits(shell, section, filters))
        .filter((hit): hit is SectionHits => hit !== undefined);
  const remote = browsing
    ? []
    : remoteOnly.filter(
        (path) =>
          (filters.status === 'pendingRestart' ||
            (filters.status === 'all' && filters.query.trim() !== '')) &&
          matchesQuery(filters.query, [path, shell.labels.title(path)]),
      );
  const shown: readonly CategoryInfo[] = browsing
    ? categories
    : categories
        .map((category) => ({
          ...category,
          sections: category.sections.filter((section) =>
            hits.some((hit) => hit.section.key === section.key),
          ),
        }))
        .filter((category) => category.sections.length > 0);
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
      {browsing && (
        <SectionSelect
          categories={categories}
          selected={selected?.key}
          states={states}
          onSelect={select}
        />
      )}
      <div className='flex items-start gap-4'>
        <SectionNav
          categories={shown}
          selected={browsing ? selected?.key : undefined}
          states={states}
          total={items.length}
          onSelect={select}
        />
        <div className='min-w-0 flex-1'>
          {browsing ? (
            selected ? (
              <SectionPanel key={selected.key} section={selected} ui={UI_KIT} />
            ) : (
              <p className='rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground'>
                {t('panel.empty')}
              </p>
            )
          ) : hits.length || remote.length ? (
            <SearchResults hits={hits} remote={remote} onOpen={select} />
          ) : (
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
          )}
        </div>
      </div>
    </div>
  );
}
