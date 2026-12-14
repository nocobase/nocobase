/**
 * The Settings tab: the section sidebar beside an inset whose toolbar holds the sidebar trigger, a section select
 * (while the sidebar is an icon rail or on a phone), the search and the state filters, all kept in the address
 * (`?section=`, `?q=`, `?status=`). Browsing shows the selected section's panel; a search or state filter shows what
 * matches across sections, and choosing a section on the left then scrolls to its results without clearing the
 * filters.
 */
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router';

import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
} from '#components/ui/empty';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Separator } from '#components/ui/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '#components/ui/sidebar';
import { ToggleGroup, ToggleGroupItem } from '#components/ui/toggle-group';

import {
  filtersOf,
  isBrowsing,
  matchesQuery,
  matchesStatus,
  NO_FILTERS,
  withFilters,
  type ItemFilters,
  type StatusFilter,
} from './filters.js';
import { buildCategories, sectionOf, type CategoryInfo } from './model.js';
import { SectionSidebar, type SectionState } from './nav.js';
import { SearchResults, SectionPanel } from './panel.js';
import { sectionHits, type SectionHits } from './search.js';
import { useConfigShell } from './shell.js';
import { UI_KIT } from './ui-kit.js';

/** Brings a section's results into view and marks them for a moment. */
function scrollToSection(section: string): void {
  const target = document.querySelector<HTMLElement>(
    `[data-section="${CSS.escape(section)}"]`,
  );
  if (!target) return;
  // The toolbar stays on top while scrolling on wider screens: stop below it, whatever its height after wrapping.
  const toolbar = document.querySelector<HTMLElement>('[data-config-toolbar]');
  const covering =
    toolbar && getComputedStyle(toolbar).position === 'sticky'
      ? toolbar.offsetHeight
      : 0;
  target.style.scrollMarginTop = `${covering + 12}px`;
  target.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  target.dataset.highlighted = 'true';
  window.setTimeout(() => delete target.dataset.highlighted, 1600);
}

export function SettingsView(): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  return (
    <SidebarProvider
      labels={useMemo(
        () => ({
          toggle: t('workspace.toggle'),
          title: t('workspace.title'),
          description: t('workspace.description'),
          close: t('common.close'),
        }),
        [t],
      )}
      data-config-workspace
      className='rounded-xl bg-card ring-1 ring-foreground/10'
    >
      <Workspace />
    </SidebarProvider>
  );
}

function Workspace(): ReactElement {
  const shell = useConfigShell();
  const { t, items, meta, registry, canEdit, drafts } = shell;
  const { state, isMobile } = useSidebar();
  const [params, setParams] = useSearchParams();
  const filters = filtersOf(params);
  const browsing = isBrowsing(filters);
  // The search box answers at once and the address follows it; only a change the box did not make, such as a reset,
  // going back or another tab's link, is copied back into it.
  const [query, setQuery] = useState(filters.query);
  // The values the box wrote that the address has not caught up with, oldest first: typing outpaces the address, so
  // an older value can arrive after a newer one was typed and must not replace it.
  const written = useRef<string[]>([filters.query]);
  const write = (value: string) => written.current.push(value);
  useEffect(() => {
    const index = written.current.lastIndexOf(filters.query);
    if (index >= 0) {
      written.current = written.current.slice(index);
      return;
    }
    written.current = [filters.query];
    setQuery(filters.query);
  }, [filters.query]);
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
  const hits: SectionHits[] = browsing
    ? []
    : sections
        .map((section) => sectionHits(shell, section, filters))
        .filter((hit): hit is SectionHits => hit !== undefined);
  const states = new Map<string, SectionState>(
    sections.map((section) => {
      const hit = hits.find((entry) => entry.section.key === section.key);
      return [
        section.key,
        {
          count: section.items.length,
          pending:
            section.items.some((item) => pending.has(item.path)) ||
            remoteOnly.some((path) => sectionOf(path) === section.key),
          drafts: Object.keys(drafts).filter(
            (path) => sectionOf(path) === section.key,
          ).length,
          ...(hit
            ? {
                hits:
                  hit.items.length +
                  [...hit.groups.values()].reduce(
                    (count, names) => count + (names?.length ?? 1),
                    0,
                  ),
              }
            : {}),
        },
      ];
    }),
  );
  const requested = params.get('section');
  const selected =
    sections.find((section) => section.key === requested) ?? sections[0];

  const setFilters = (next: ItemFilters) => {
    write(next.query);
    setParams((previous) => withFilters(previous, next), { replace: true });
  };
  // Leaving the results for a section's panel is a step of its own, so Back returns to the results; anything else
  // replaces the current entry.
  const openSection = (section: string, keepFilters: boolean) =>
    setParams(
      (previous) => {
        const query = keepFilters
          ? new URLSearchParams(previous)
          : withFilters(previous, NO_FILTERS);
        query.set('section', section);
        return query;
      },
      { replace: keepFilters || browsing },
    );
  // While filtering, choosing a section scrolls to its results and keeps the filters; else it opens its panel.
  const select = (section: string) => {
    openSection(section, !browsing);
    if (!browsing) scrollToSection(section);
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
  const sectionTitle = (key: string) => {
    const section = sections.find((candidate) => candidate.key === key);
    return shell.text(section?.registration?.title) ?? key;
  };

  return (
    <>
      <SectionSidebar
        categories={shown}
        selected={selected?.key}
        states={states}
        filtering={!browsing}
        onSelect={select}
      />
      <SidebarInset className='rounded-xl md:rounded-l-none'>
        <div
          role='toolbar'
          data-config-toolbar
          aria-label={t('workspace.toolbar')}
          className='flex flex-wrap items-center gap-2 rounded-t-xl border-b bg-card p-3 md:sticky md:top-0 md:z-10'
        >
          <SidebarTrigger />
          {(isMobile || state === 'collapsed') && (
            <>
              <Separator orientation='vertical' className='h-4' />
              <Select
                // While searching or filtering no section is open, so the select shows none, and choosing any one,
                // the address's own included, opens its whole panel; the list on the left keeps the filters.
                value={browsing ? (selected?.key ?? null) : null}
                onValueChange={(value) => value && openSection(value, false)}
                items={sections.map((section) => ({
                  value: section.key,
                  label: sectionTitle(section.key),
                }))}
              >
                <SelectTrigger
                  aria-label={t('sectionNav.select')}
                  className='min-w-0 flex-1 md:w-56 md:flex-none'
                >
                  <SelectValue placeholder={t('sectionNav.select')} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectGroup key={category.id}>
                      <SelectLabel>
                        {shell.text(category.title) ?? category.id}
                      </SelectLabel>
                      {category.sections.map((section) => (
                        <SelectItem key={section.key} value={section.key}>
                          {sectionTitle(section.key)}
                          <span className='font-mono text-xs text-muted-foreground'>
                            {section.key}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <InputGroup className='min-w-0 basis-full md:basis-64 md:flex-1'>
            <InputGroupAddon>
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type='search'
              aria-label={t('filters.search')}
              placeholder={t('filters.search')}
              value={query}
              onChange={(event) => {
                const next = event.target.value;
                setQuery(next);
                write(next);
                setParams(
                  (previous) => {
                    return withFilters(previous, {
                      ...filtersOf(previous),
                      query: next,
                    });
                  },
                  { replace: true },
                );
              }}
            />
            {query && (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  size='icon-xs'
                  aria-label={t('workspace.clearSearch')}
                  onClick={() => {
                    setQuery('');
                    setFilters({ ...filters, query: '' });
                  }}
                >
                  <X aria-hidden />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          {isMobile ? (
            <Select
              value={filters.status}
              onValueChange={(value) =>
                value && setFilters({ ...filters, status: value })
              }
              items={statuses.map((status) => ({
                value: status,
                label: `${t(`filters.${status}`)} (${counts[status]})`,
              }))}
            >
              <SelectTrigger
                aria-label={t('workspace.status')}
                className='min-w-0 flex-1'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {t(`filters.${status}`)} ({counts[status]})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <ToggleGroup
              aria-label={t('workspace.status')}
              variant='outline'
              size='sm'
              spacing={0}
              value={[filters.status]}
              onValueChange={(value: string[]) => {
                const next = value[0] as StatusFilter | undefined;
                if (next) setFilters({ ...filters, status: next });
              }}
            >
              {statuses.map((status) => (
                <ToggleGroupItem key={status} value={status}>
                  {t(`filters.${status}`)}
                  <span className='font-mono text-xs text-muted-foreground'>
                    {counts[status]}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          {!browsing && (
            <Button
              type='button'
              size='sm'
              variant='ghost'
              onClick={() => {
                setQuery('');
                setFilters(NO_FILTERS);
              }}
            >
              {t('filters.reset')}
            </Button>
          )}
        </div>
        <div className='min-w-0 flex-1 p-3 sm:p-4'>
          {browsing ? (
            selected ? (
              <SectionPanel key={selected.key} section={selected} ui={UI_KIT} />
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyDescription>{t('panel.empty')}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )
          ) : hits.length || remote.length ? (
            <div className='space-y-3'>
              {hits.length > 0 && (
                <p className='text-sm text-muted-foreground' role='status'>
                  {t('workspace.results', { count: hits.length })}
                </p>
              )}
              <SearchResults
                hits={hits}
                remote={remote}
                onOpen={(section) => openSection(section, false)}
              />
            </div>
          ) : (
            <Empty className='border border-dashed'>
              <EmptyHeader>
                <EmptyDescription>{t('filters.empty')}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type='button'
                  size='sm'
                  variant='outline'
                  onClick={() => {
                    setQuery('');
                    setFilters(NO_FILTERS);
                  }}
                >
                  {t('filters.reset')}
                </Button>
              </EmptyContent>
            </Empty>
          )}
        </div>
      </SidebarInset>
    </>
  );
}
