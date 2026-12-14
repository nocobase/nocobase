/**
 * The right-hand side of the page: one section's panel, its registered form or the default one, and the results of a
 * search or state filter across every section, grouped by section with a way into each section's panel.
 */
import type {
  ConfigItemView,
  ConfigSectionComponentProps,
  ConfigSectionUIKit,
} from '@nocobase/app-client/config';
import { ArrowRight, Lock } from 'lucide-react';
import {
  createContext,
  Suspense,
  useContext,
  type ComponentType,
  type ReactElement,
} from 'react';

import { StatusBadge } from '#components/status-badge';
import { Button } from '#components/ui/button';
import { Empty, EmptyDescription, EmptyHeader } from '#components/ui/empty';
import { Spinner } from '#components/ui/spinner';

import type { ConfigItem } from '../../lib/api.js';
import { CopyCommand } from './copy-command.js';
import { NamedEntriesCard } from './entries.js';
import { lazyComponent } from './labels.js';
import { ItemRow, RemoteRow } from './item-row.js';
import {
  isEntryLeaf,
  optionsOf,
  sectionOf,
  type SectionInfo,
} from './model.js';
import type { SectionHits } from './search.js';
import { useConfigShell, type ConfigShell } from './shell.js';

/** Within a section: what the caller can change first, then settings with a title, then by path. */
function byRelevance(shell: ConfigShell) {
  const rank = (item: ConfigItem) =>
    item.actions.includes('set')
      ? 0
      : shell.labels.title(item.path) !== item.path
        ? 1
        : 2;
  return (a: ConfigItem, b: ConfigItem) =>
    rank(a) - rank(b) || a.path.localeCompare(b.path);
}

/** One setting, with the page's draft, restart state and registered control. */
export function ItemRowBlock({
  item,
}: {
  readonly item: ConfigItemView;
}): ReactElement {
  const shell = useConfigShell();
  const field = shell.fieldOf(item.path);
  return (
    <ItemRow
      item={item}
      draft={shell.drafts[item.path]}
      stale={shell.stale.get(item.path)}
      pending={shell.pending.get(item.path)}
      options={optionsOf(
        item,
        shell.items,
        shell.meta.namedEntries,
        field?.options,
      )}
      expanded={shell.expanded.has(item.path)}
      canEdit={shell.canEdit}
      lockedReason={shell.lockedReason}
      onToggle={() => shell.toggleExpanded(item.path)}
      onChange={(draft) => shell.onDraft(item.path, draft)}
      onUndo={() => shell.onDraft(item.path, undefined)}
      onReset={() => shell.onDraft(item.path, { op: 'unset' })}
      labels={shell.labels}
      {...(field?.component ? { fieldComponent: field.component } : {})}
      t={shell.t}
    />
  );
}

/** The section whose panel is shown, so `ui.DefaultSection` without a `section` renders it. */
const CurrentSection = createContext<string | undefined>(undefined);

/** Rows of settings. Leaves of named entries are left out: the entry cards show them. */
export function ItemList({
  items,
}: {
  readonly items: readonly ConfigItemView[];
}): ReactElement | null {
  const shell = useConfigShell();
  const rows = items.filter(
    (item) => !isEntryLeaf(shell.meta.namedEntries, item.path),
  );
  if (!rows.length) return null;
  return (
    <div
      data-slot='item-list'
      className='overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10'
    >
      {rows.sort(byRelevance(shell)).map((item) => (
        <ItemRowBlock key={item.path} item={item} />
      ))}
    </div>
  );
}

/** The generic panel: the section's named entry cards, then its other settings. */
export function DefaultSection({
  section,
}: {
  readonly section?: string;
}): ReactElement {
  const shell = useConfigShell();
  const current = useContext(CurrentSection);
  const key = section ?? current ?? '';
  const groups = shell.meta.namedEntries.filter(
    (group) => group.section === key,
  );
  const scalars = shell.items.filter(
    (item) => sectionOf(item.path) === key && !isEntryLeaf(groups, item.path),
  );
  return (
    <div className='space-y-3'>
      {groups.map((group) => (
        <NamedEntriesCard key={group.path} group={group} />
      ))}
      <ItemList items={scalars} />
      {!groups.length && !scalars.length && (
        <Empty className='border border-dashed'>
          <EmptyHeader>
            <EmptyDescription>{shell.t('panel.empty')}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  );
}

function SectionHeader({
  section,
  onOpen,
}: {
  readonly section: SectionInfo;
  readonly onOpen?: () => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const title = shell.text(section.registration?.title) ?? section.key;
  const description = shell.text(section.registration?.description);
  return (
    <header className='flex flex-wrap items-start justify-between gap-2'>
      <div className='min-w-0 space-y-1'>
        <h2 className='flex flex-wrap items-center gap-2 text-base font-semibold'>
          {title}
          <code className='rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-normal text-muted-foreground'>
            {section.key}
          </code>
          {section.bootstrap ? (
            <StatusBadge>
              <Lock aria-hidden />
              {t('item.readonly.bootstrap')}
            </StatusBadge>
          ) : section.editable ? (
            <StatusBadge tone='success'>{t('panel.editable')}</StatusBadge>
          ) : (
            <StatusBadge>{t('panel.readOnly')}</StatusBadge>
          )}
        </h2>
        {description && (
          <p className='text-sm text-muted-foreground'>{description}</p>
        )}
      </div>
      {onOpen ? (
        <Button type='button' size='sm' variant='ghost' onClick={onOpen}>
          {t('panel.open', { section: section.key })}
          <ArrowRight aria-hidden />
        </Button>
      ) : (
        <CopyCommand
          command={`nocobase config get ${section.key}`}
          label
          t={t}
        />
      )}
    </header>
  );
}

function SectionForm({
  Component,
  ...props
}: ConfigSectionComponentProps & {
  readonly Component: ComponentType<ConfigSectionComponentProps>;
}): ReactElement {
  return <Component {...props} />;
}

/** A section's panel: the registered form when there is one, else the default panel. */
export function SectionPanel({
  section,
  ui,
}: {
  readonly section: SectionInfo;
  /** The building blocks handed to a registered form. */
  readonly ui: ConfigSectionUIKit;
}): ReactElement {
  const shell = useConfigShell();
  const registration = section.registration;
  const Custom = registration?.component
    ? registration.component
    : registration?.lazy
      ? lazyComponent(registration.lazy)
      : undefined;
  const props: ConfigSectionComponentProps = {
    section: section.key,
    items: section.items,
    allItems: shell.items,
    namedEntries: section.groups,
    meta: shell.meta,
    canEdit: shell.canEdit,
    ...(shell.canEdit ? {} : { lockedReason: shell.lockedReason }),
    drafts: shell.drafts,
    onDraft: shell.onDraft,
    onCommit: shell.onCommit,
    ui,
  };
  return (
    <section
      aria-label={shell.text(registration?.title) ?? section.key}
      data-section={section.key}
      className='space-y-4'
    >
      <SectionHeader section={section} />
      <div>
        <CurrentSection.Provider value={section.key}>
          {Custom ? (
            <Suspense
              fallback={
                <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                  <Spinner />
                  {shell.t('common.loading')}
                </div>
              }
            >
              <SectionForm Component={Custom} {...props} />
            </Suspense>
          ) : (
            <DefaultSection section={section.key} />
          )}
        </CurrentSection.Provider>
      </div>
    </section>
  );
}

/** Results across sections, each with its header and a button into its panel. */
export function SearchResults({
  hits,
  remote,
  onOpen,
}: {
  readonly hits: readonly SectionHits[];
  /** Waiting settings only other instances list, shown with the waiting filter and a search. */
  readonly remote: readonly string[];
  readonly onOpen: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  return (
    <div className='space-y-4'>
      {hits.map(({ section, groups, items }) => (
        <section
          key={section.key}
          data-section={section.key}
          aria-label={shell.text(section.registration?.title) ?? section.key}
          className='scroll-mt-4 space-y-3 rounded-xl border p-3 transition-shadow data-highlighted:ring-2 data-highlighted:ring-primary/50 sm:p-4'
        >
          <SectionHeader section={section} onOpen={() => onOpen(section.key)} />
          <div className='space-y-3'>
            {section.groups
              .filter((group) => groups.has(group.path))
              .map((group) => {
                const names = groups.get(group.path);
                return (
                  <NamedEntriesCard
                    key={group.path}
                    group={group}
                    {...(names ? { entryNames: names } : {})}
                  />
                );
              })}
            <ItemList items={items} />
          </div>
        </section>
      ))}
      {remote.length > 0 && (
        <section
          aria-label={shell.t('restart.remote')}
          className='overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10'
        >
          {remote.map((path) => (
            <RemoteRow
              key={path}
              target={shell.pending.get(path)!}
              labels={shell.labels}
              t={shell.t}
            />
          ))}
        </section>
      )}
    </div>
  );
}
