import { cn } from 'cn';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
} from 'react';

import { Button } from '../components/ui/button.js';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.js';
import { Switch } from '../components/ui/switch.js';
import type { DepartmentOption } from '../../shared/business.js';
import { useDepartmentStore } from './context.js';
import { scopeKey, type DepartmentStore } from './store.js';
import {
  useDepartmentNames,
  useDepartmentOptions,
  useMyDepartments,
} from './hooks.js';
import { useBusinessTranslation } from './i18n.js';
import { DepartmentNotice } from './notice.js';
import type { DepartmentQueryError, DepartmentSourceOptions } from './types.js';

const SEARCH_DELAY_MS = 250;

/** A refused or signed-out read, as opposed to one that is slow or failed for now. */
function isRefusal(error: DepartmentQueryError | null): boolean {
  return error?.kind === 'forbidden' || error?.kind === 'unauthenticated';
}
const NO_OPTIONS: readonly DepartmentOption[] = [];

interface Choice {
  readonly id: string;
  readonly name: string;
  /** Names from the root, ending in `name`; empty while the value has no name to show. */
  readonly path: readonly string[];
  readonly option?: DepartmentOption;
  /** The value is selected but this user cannot see its name, or it no longer exists. */
  readonly unavailable?: boolean;
}

interface CommonProps extends DepartmentSourceOptions {
  /** The application-registered source for this screen: a filter, create, transfer or admin source. */
  readonly source: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
  /** Marks the field invalid for assistive technology and styling. */
  readonly invalid?: boolean;
  readonly id?: string;
  /** Adds hidden inputs with the selected IDs for a native form submission. */
  readonly name?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-describedby'?: string;
  /** Options per page while searching; up to 100. Defaults to 20. */
  readonly pageSize?: number;
  /**
   * Only for list filters: shows an “Include sub-departments” switch. Leave both unset on create, transfer and other
   * write forms, which never include sub-departments.
   */
  readonly includeDescendants?: boolean;
  readonly onIncludeDescendantsChange?: (includeDescendants: boolean) => void;
  /**
   * Called with selected IDs the source no longer offers or names, such as a transfer target a narrowed permission or
   * a changed record excludes. The field shows them as “Unavailable department” and leaves the value to the caller:
   * a write form should clear them so they cannot be submitted.
   */
  readonly onUnavailable?: (ids: string[]) => void;
  readonly className?: string;
}

export interface DepartmentSelectSingleProps extends CommonProps {
  readonly multiple?: false;
  /** Controlled value; `null` for none. */
  readonly value?: string | null;
  readonly defaultValue?: string | null;
  readonly onChange?: (
    id: string | null,
    department: DepartmentOption | null,
  ) => void;
  /**
   * Chooses the current user's primary assignment once while the value is empty, such as on a new contract with a
   * create source. Clearing it afterwards is respected.
   */
  readonly defaultToMain?: boolean;
}

export interface DepartmentSelectMultipleProps extends CommonProps {
  readonly multiple: true;
  readonly value?: readonly string[];
  readonly defaultValue?: readonly string[];
  /** Departments not shown in the loaded options are reported as `undefined`. */
  readonly onChange?: (
    ids: string[],
    departments: (DepartmentOption | undefined)[],
  ) => void;
  readonly defaultToMain?: never;
}

export type DepartmentSelectProps =
  DepartmentSelectSingleProps | DepartmentSelectMultipleProps;

function toIds(value: string | null | readonly string[] | undefined): string[] {
  if (value === undefined || value === null) return [];
  return typeof value === 'string' ? [value] : [...value];
}

/** What a choice reads as everywhere: the list, the chosen value, its chip and its accessible name. */
function choiceLabel(choice: Choice): string {
  return choice.path.length ? choice.path.join(' / ') : choice.name;
}

/**
 * Chooses departments from a source in a filter bar, form or dialog. The list searches the server as the user types
 * and loads further pages on request, so it stays usable with any number of departments; only what the source offers
 * can be chosen, and the server checks the choice again when the record is saved. Options, chosen values and saved
 * values all read as the department's full path from the root, so two departments with the same name stay apart
 * whether or not the other one is on screen; ancestors the source does not offer are named but never offered.
 */
export function DepartmentSelect(props: DepartmentSelectProps): ReactElement {
  const {
    source,
    recordId,
    enabled = true,
    placeholder,
    disabled,
    invalid,
    id,
    name,
    pageSize,
    includeDescendants,
    onIncludeDescendantsChange,
    className,
  } = props;
  const multiple = props.multiple === true;
  const { t } = useBusinessTranslation();
  const anchor = useComboboxAnchor();
  const switchId = useId();
  const [own, setOwn] = useState<string[]>(() => toIds(props.defaultValue));
  const ids = props.value === undefined ? own : toIds(props.value);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [term, setTerm] = useState('');
  const store = useDepartmentStore();

  useEffect(() => {
    const timer = setTimeout(() => setTerm(input.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [input]);

  const options = useDepartmentOptions(source, {
    q: term,
    recordId,
    pageSize,
    enabled: enabled && open,
  });
  // Only the current answer names a value directly. Anything else, such as a value listed before the list was
  // refreshed, on another page or outside the search, is named through the source's names, which follow the same
  // session, permissions and revision; a value the source no longer offers then shows as unavailable.
  // While closed, the last answer of this session, source and record still names the value; opening again refreshes
  // it, and a refused answer leaves nothing.
  const scope = scopeKey(source, recordId);
  const last = useRef<{
    readonly store: DepartmentStore;
    readonly scope: string;
    readonly options: readonly DepartmentOption[];
  }>(undefined);
  if (open && options.status !== 'idle')
    last.current = { store, scope, options: options.options };
  const answer = open
    ? options.options
    : last.current?.store === store && last.current.scope === scope
      ? last.current.options
      : NO_OPTIONS;
  const listed = useMemo(
    () => new Map(answer.map((option) => [option.id, option])),
    [answer],
  );
  const unnamed = ids.filter((value) => !listed.has(value));
  const names = useDepartmentNames(source, unnamed, {
    recordId,
    enabled: enabled && unnamed.length > 0,
  });

  // Once a list has been answered again, confirm the selected values it lacks: they may have been named before the
  // record or the permissions changed. Values the answer contains are confirmed by it.
  const settled =
    options.status === 'success' && !options.isRefreshing
      ? options.options
      : undefined;
  const unnamedKey = unnamed.join(',');
  useEffect(() => {
    if (settled && unnamedKey)
      store.names(source, recordId).recheck(unnamedKey.split(','));
    // Only a new answer starts a check.
  }, [settled]);

  // Which selected values the source no longer offers. Only clear evidence rules a value out: the source refused its
  // list, an unfiltered and complete answer leaves the value out, or a successful name lookup finds no such
  // department or names it for display only. A list kept from before it was opened again proves nothing until its new
  // answer arrives. A value that is only on a page not loaded, outside the search, still being looked up or whose
  // lookup failed for now stays selected. The ruling is
  // kept for this session, source and record, so a late answer to an earlier request cannot bring the value back;
  // only a settled answer that offers the value again does.
  const ruled = useRef<{
    readonly store: DepartmentStore;
    readonly scope: string;
    readonly ids: Set<string>;
  }>(undefined);
  if (ruled.current?.store !== store || ruled.current.scope !== scope)
    ruled.current = { store, scope, ids: new Set() };
  const out = ruled.current.ids;
  if (store.listRefusal(scope) || (open && isRefusal(options.error)))
    for (const value of ids) out.add(value);
  else if (open && settled) {
    const complete = term === '' && !options.hasMore;
    for (const value of ids)
      if (listed.has(value)) out.delete(value);
      else if (complete) out.add(value);
  }
  // Names cover every choice and say whether each is one, so a successful lookup rules the value out when it lacks
  // the value or names it for display only, without loading every page. A refused name lookup does not: a source may
  // need more for names than for choices.
  if (enabled && unnamed.length) {
    const lookups = store.names(source, recordId);
    for (const value of unnamed) {
      const state = lookups.get(value);
      if (
        state &&
        state.error === null &&
        (state.label === null || state.label.selectable === false)
      )
        out.add(value);
    }
  }
  const unavailable = ids.filter((value) => out.has(value));
  const unavailableKey = unavailable.join(',');
  const { onUnavailable } = props;
  useEffect(() => {
    if (unavailableKey) onUnavailable?.(unavailableKey.split(','));
    // Report each set of unavailable values once.
  }, [unavailableKey]);

  const mine = useMyDepartments(source, {
    recordId,
    enabled: enabled && !multiple && props.defaultToMain === true,
  });

  const emit = (next: string[], extra?: DepartmentOption) => {
    const find = (value: string) =>
      listed.get(value) ?? (extra?.id === value ? extra : undefined);
    if (props.value === undefined) setOwn(next);
    if (props.multiple === true)
      props.onChange?.(
        next,
        next.map((value) => find(value)),
      );
    else
      props.onChange?.(
        next[0] ?? null,
        next[0] ? (find(next[0]) ?? null) : null,
      );
  };

  // Default to the primary assignment once, before the user touches the field.
  const defaulted = useRef(false);
  useEffect(() => {
    if (defaulted.current || multiple || props.defaultToMain !== true) return;
    if (ids.length) {
      defaulted.current = true;
      return;
    }
    if (mine.status !== 'success') return;
    defaulted.current = true;
    if (mine.main) emit([mine.main.id], mine.main);
  });

  const choice = (value: string): Choice => {
    if (out.has(value))
      return {
        id: value,
        name: t('business.unavailable'),
        path: [],
        unavailable: true,
      };
    const option = listed.get(value);
    if (option)
      return { id: value, name: option.name, path: option.path, option };
    const label = names.get(value);
    if (label) return { id: value, name: label.name, path: label.path };
    // Still being looked up, or the lookup failed for now: kept, and looked up again on the next answer.
    return { id: value, name: '…', path: [] };
  };
  const selected = ids.map(choice);
  // The single field's value keeps its identity until what it shows changes. The combobox puts the chosen label back
  // into the field whenever its value is a new object, so a fresh one on every keystroke would overwrite what the user
  // is typing to replace it.
  const kept = useRef<Choice | null>(null);
  const next = selected[0] ?? null;
  const prev = kept.current;
  if (
    !next ||
    !prev ||
    next.id !== prev.id ||
    choiceLabel(next) !== choiceLabel(prev) ||
    next.unavailable !== prev.unavailable
  )
    kept.current = next;
  const single = kept.current;
  // Offer only what the current search term answered, never the previous term's options.
  const items = useMemo<Choice[]>(
    () =>
      options.options.map((option) => ({
        id: option.id,
        name: option.name,
        path: option.path,
        option,
      })),
    [options.options],
  );
  const waiting = term !== input.trim();

  // The keyboard reaches further pages from the list itself: Tab leaves the field, so the Load more button is for
  // pointers. ArrowDown on the last loaded option loads the next page and keeps that option highlighted; the next
  // ArrowDown moves on to the first new option, without the focus ever leaving the field.
  const highlighted = useRef<string>(undefined);
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      event.key === 'ArrowDown' &&
      options.hasMore &&
      items.length > 0 &&
      highlighted.current === items.at(-1)!.id
    ) {
      event.preventDefault();
      if (!options.isLoadingMore) options.loadMore();
    }
  };

  const notice = (
    <DepartmentNotice
      loading={
        !items.length && (options.status === 'loading' || waiting) && open
      }
      error={options.error}
      empty={
        !items.length && options.status === 'success' && !waiting
          ? term
            ? t('business.noMatches')
            : t('business.empty')
          : undefined
      }
      onRetry={options.reload}
    />
  );
  const footer = options.hasMore ? (
    // Announces the new count when the keyboard or the button loads another page.
    <div className='border-t p-1' aria-live='polite'>
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='w-full'
        disabled={options.isLoadingMore}
        onClick={options.loadMore}
      >
        {options.isLoadingMore
          ? t('business.loading')
          : t('business.loadMore', {
              shown: options.options.length,
              total: options.total,
            })}
      </Button>
    </div>
  ) : null;

  const item = (department: Choice) => (
    <ComboboxItem
      key={department.id}
      value={department}
      // One name for the whole path: the muted ancestors are a separate element.
      aria-label={
        department.option?.isMain
          ? `${choiceLabel(department)} (${t('business.primary')})`
          : choiceLabel(department)
      }
    >
      <span className='flex min-w-0 flex-1 items-start gap-1.5'>
        <span className='min-w-0 break-words'>
          {department.path.length > 1 ? (
            <span className='text-muted-foreground'>
              {department.path.slice(0, -1).join(' / ') + ' / '}
            </span>
          ) : null}
          {department.name}
        </span>
        {department.option?.isMain ? (
          <span className='shrink-0 rounded bg-muted px-1 text-[0.6875rem] text-muted-foreground'>
            {t('business.primary')}
          </span>
        ) : null}
      </span>
    </ComboboxItem>
  );

  const root = {
    items,
    filter: null,
    disabled,
    open,
    // Stay on the last option while more pages can follow, instead of wrapping to the first one.
    loopFocus: !options.hasMore,
    onItemHighlighted: (department: Choice | undefined) => {
      highlighted.current = department?.id;
    },
    onOpenChange: (next: boolean) => {
      setOpen(next);
      if (!next) setInput('');
    },
    itemToStringLabel: choiceLabel,
    itemToStringValue: (department: Choice) => department.id,
    isItemEqualToValue: (a: Choice, b: Choice) => a.id === b.id,
    onInputValueChange: (next: string, details: { reason: string }) => {
      if (details.reason === 'input-change' || details.reason === 'input-clear')
        setInput(next);
    },
  };
  const describedBy = props['aria-describedby'];
  const ariaLabel = props['aria-label'];

  const field = multiple ? (
    <Combobox<Choice, true>
      {...root}
      multiple
      value={selected}
      onValueChange={(next) => {
        defaulted.current = true;
        emit(next.map((department) => department.id));
      }}
    >
      <ComboboxChips ref={anchor} className='w-full min-w-0'>
        <ComboboxValue>
          {(chosen: Choice[]) => (
            <>
              {chosen.map((department) => (
                <ComboboxChip
                  key={department.id}
                  className={cn(
                    'max-w-full min-w-0',
                    department.unavailable && 'text-muted-foreground',
                  )}
                  title={choiceLabel(department)}
                >
                  <span className='min-w-0 truncate'>
                    {choiceLabel(department)}
                  </span>
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
                onKeyDown={onKeyDown}
                aria-label={ariaLabel}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                placeholder={
                  chosen.length
                    ? ''
                    : (placeholder ?? t('business.placeholderMultiple'))
                }
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxList>{item}</ComboboxList>
        {notice}
        {footer}
      </ComboboxContent>
    </Combobox>
  ) : (
    <Combobox<Choice>
      {...root}
      value={single}
      onValueChange={(next) => {
        defaulted.current = true;
        emit(next ? [next.id] : []);
      }}
    >
      <ComboboxInput
        id={id}
        onKeyDown={onKeyDown}
        className='w-full min-w-0'
        showClear={selected.length > 0 && !disabled}
        clearLabel={t('business.clearSelection')}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        placeholder={placeholder ?? t('business.placeholder')}
      />
      <ComboboxContent>
        <ComboboxList>{item}</ComboboxList>
        {notice}
        {footer}
      </ComboboxContent>
    </Combobox>
  );

  return (
    <div
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2',
        className,
      )}
    >
      <div className='min-w-0 flex-1 basis-48'>{field}</div>
      {onIncludeDescendantsChange ? (
        <label
          htmlFor={switchId}
          className='flex shrink-0 items-center gap-2 text-sm'
        >
          <Switch
            id={switchId}
            size='sm'
            disabled={disabled}
            checked={includeDescendants ?? false}
            onCheckedChange={(checked) => onIncludeDescendantsChange(checked)}
          />
          {t('business.includeDescendants')}
        </label>
      ) : null}
      {name
        ? ids.map((value) => (
            <input key={value} type='hidden' name={name} value={value} />
          ))
        : null}
    </div>
  );
}
