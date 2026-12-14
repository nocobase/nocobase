/**
 * The section list: categories with their sections, each with its title, key, state and number of settings. On a
 * narrow screen it becomes a native select above the panel.
 */
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useId, useState, type ReactElement } from 'react';

import type { CategoryInfo, SectionInfo } from './model.js';
import { useConfigShell } from './shell.js';

export interface SectionState {
  readonly pending: boolean;
  readonly drafts: number;
  readonly count: number;
}

function Dot({
  section,
  state,
}: {
  readonly section: SectionInfo;
  readonly state: SectionState;
}): ReactElement {
  const { t } = useConfigShell();
  const [color, label] = state.pending
    ? ['bg-amber-500', t('sectionNav.status.pending')]
    : section.editable
      ? ['bg-primary', t('sectionNav.status.editable')]
      : ['bg-muted-foreground/40', t('sectionNav.status.readOnly')];
  return (
    <span
      className={`size-1.5 shrink-0 rounded-full ${color}`}
      title={label}
      aria-label={label}
      role='img'
    />
  );
}

export function SectionNav({
  categories,
  selected,
  states,
  total,
  onSelect,
}: {
  readonly categories: readonly CategoryInfo[];
  /** The section whose panel shows; none while searching. */
  readonly selected: string | undefined;
  readonly states: ReadonlyMap<string, SectionState>;
  readonly total: number;
  readonly onSelect: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  const { t } = shell;
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const sections = categories.reduce(
    (count, category) => count + category.sections.length,
    0,
  );
  return (
    <nav
      aria-label={t('sectionNav.label')}
      className='hidden w-[200px] shrink-0 self-start overflow-hidden rounded-lg border sm:block'
    >
      <div className='flex items-center justify-between gap-2 border-b bg-muted/40 px-3 py-2'>
        <span className='min-w-0'>
          <span className='block text-sm font-medium'>
            {t('sectionNav.all')}
          </span>
          <span className='block font-mono text-xs text-muted-foreground'>
            {t('sectionNav.sections', { count: sections })}
          </span>
        </span>
        <span className='font-mono text-xs text-muted-foreground'>{total}</span>
      </div>
      <div className='space-y-2 p-1.5'>
        {categories.map((category) => {
          const containsSelected = category.sections.some(
            (section) => section.key === selected,
          );
          const folded =
            category.collapsible && !open.has(category.id) && !containsSelected;
          const title = shell.text(category.title) ?? category.id;
          return (
            <div key={category.id} data-category={category.id}>
              {category.collapsible ? (
                <button
                  type='button'
                  aria-expanded={!folded}
                  className='flex w-full items-center justify-between px-1.5 py-1 text-left text-xs font-semibold text-muted-foreground hover:text-foreground'
                  onClick={() =>
                    setOpen((previous) => {
                      const next = new Set(previous);
                      if (!next.delete(category.id)) next.add(category.id);
                      return next;
                    })
                  }
                >
                  {title}
                  {folded ? (
                    <ChevronDown className='size-3' aria-hidden />
                  ) : (
                    <ChevronUp className='size-3' aria-hidden />
                  )}
                </button>
              ) : (
                <p className='px-1.5 py-1 text-xs font-semibold text-muted-foreground'>
                  {title}
                </p>
              )}
              {!folded && (
                <ul className='space-y-0.5'>
                  {category.sections.map((section) => {
                    const state = states.get(section.key)!;
                    const active = section.key === selected;
                    return (
                      <li key={section.key}>
                        <button
                          type='button'
                          aria-current={active ? 'page' : undefined}
                          data-section-link={section.key}
                          className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left transition-colors ${
                            active
                              ? 'border-primary/40 bg-primary/5 text-primary'
                              : 'border-transparent hover:bg-muted/60'
                          }`}
                          onClick={() => onSelect(section.key)}
                        >
                          <span className='min-w-0'>
                            <span className='block truncate text-sm font-medium'>
                              {shell.text(section.registration?.title) ??
                                section.key}
                            </span>
                            <span className='block truncate font-mono text-xs text-muted-foreground'>
                              {section.key}
                            </span>
                          </span>
                          <span className='flex shrink-0 items-center gap-1.5'>
                            {state.drafts > 0 && (
                              <span
                                className='rounded-full bg-primary/10 px-1.5 font-mono text-[10px] text-primary'
                                title={t('sectionNav.unsaved')}
                              >
                                {state.drafts}
                              </span>
                            )}
                            <Dot section={section} state={state} />
                            <span className='font-mono text-xs text-muted-foreground'>
                              {state.count}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

/** The section list as a native select, for screens narrower than 640px. */
export function SectionSelect({
  categories,
  selected,
  states,
  onSelect,
}: {
  readonly categories: readonly CategoryInfo[];
  readonly selected: string | undefined;
  readonly states: ReadonlyMap<string, SectionState>;
  readonly onSelect: (section: string) => void;
}): ReactElement {
  const shell = useConfigShell();
  const id = useId();
  return (
    <div className='flex items-center gap-2 sm:hidden'>
      <label htmlFor={id} className='shrink-0 text-sm font-medium'>
        {shell.t('sectionNav.select')}
      </label>
      <select
        id={id}
        className='h-9 w-full min-w-0 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30'
        value={selected ?? ''}
        onChange={(event) => event.target.value && onSelect(event.target.value)}
      >
        {selected === undefined && (
          <option value=''>{shell.t('sectionNav.all')}</option>
        )}
        {categories.map((category) => (
          <optgroup
            key={category.id}
            label={shell.text(category.title) ?? category.id}
          >
            {category.sections.map((section) => {
              const state = states.get(section.key)!;
              const title =
                shell.text(section.registration?.title) ?? section.key;
              return (
                <option key={section.key} value={section.key}>
                  {title === section.key ? title : `${title} (${section.key})`}
                  {state.drafts > 0 ? ' •' : ''}
                </option>
              );
            })}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
