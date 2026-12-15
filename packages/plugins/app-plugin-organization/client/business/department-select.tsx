import { cn } from 'cn';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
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
import type { DepartmentStore } from './store.js';
import {
  useDepartmentNames,
  useDepartmentOptions,
  useMyDepartments,
} from './hooks.js';
import { useBusinessTranslation } from './i18n.js';
import { DepartmentNotice } from './notice.js';
import type { DepartmentSourceOptions } from './types.js';

const SEARCH_DELAY_MS = 250;

interface Choice {
  readonly id: string;
  readonly name: string;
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

interface Known {
  readonly store: DepartmentStore;
  readonly scope: string;
  revision: string | undefined;
  options: Map<string, DepartmentOption>;
}

function toIds(value: string | null | readonly string[] | undefined): string[] {
  if (value === undefined || value === null) return [];
  return typeof value === 'string' ? [value] : [...value];
}

/**
 * Chooses departments from a source in a filter bar, form or dialog. The list searches the server as the user types
 * and loads further pages on request, so it stays usable with any number of departments; only what the source offers
 * can be chosen, and the server checks the choice again when the record is saved.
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
  // Options this field has listed, to name its value without another request. They belong to one session and
  // permission revision (the store), one source and record, and one organization revision: anything else names the
  // value again through the source, so a narrowed permission never keeps showing a department's name or path.
  const store = useDepartmentStore();
  const scope = JSON.stringify([source, recordId ?? null]);
  const cache = useRef<Known>(undefined);
  if (cache.current?.store !== store || cache.current.scope !== scope)
    cache.current = { store, scope, revision: undefined, options: new Map() };
  const known = cache.current;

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
  if (options.revision !== undefined && options.revision !== known.revision) {
    if (known.revision !== undefined) known.options = new Map();
    known.revision = options.revision;
  }
  for (const option of options.options) known.options.set(option.id, option);

  // Names for selected IDs this component has not listed, such as a saved record's department.
  const unnamed = ids.filter((value) => !known.options.has(value));
  const names = useDepartmentNames(source, unnamed, {
    recordId,
    enabled: enabled && unnamed.length > 0,
  });

  const mine = useMyDepartments(source, {
    recordId,
    enabled: enabled && !multiple && props.defaultToMain === true,
  });

  const emit = (next: string[]) => {
    if (props.value === undefined) setOwn(next);
    if (props.multiple === true)
      props.onChange?.(
        next,
        next.map((value) => known.options.get(value)),
      );
    else
      props.onChange?.(
        next[0] ?? null,
        next[0] ? (known.options.get(next[0]) ?? null) : null,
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
    if (mine.main) {
      known.options.set(mine.main.id, mine.main);
      emit([mine.main.id]);
    }
  });

  const choice = (value: string): Choice => {
    const option = known.options.get(value);
    if (option)
      return { id: value, name: option.name, path: option.path, option };
    const label = names.get(value);
    if (label) return { id: value, name: label.name, path: label.path };
    return {
      id: value,
      name: label === null ? t('business.unavailable') : '…',
      path: [],
      unavailable: label === null,
    };
  };
  const selected = ids.map(choice);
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
    <div className='border-t p-1'>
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
    <ComboboxItem key={department.id} value={department}>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='flex min-w-0 items-center gap-1.5'>
          <span className='truncate'>{department.name}</span>
          {department.option?.isMain ? (
            <span className='shrink-0 rounded bg-muted px-1 text-[0.6875rem] text-muted-foreground'>
              {t('business.primary')}
            </span>
          ) : null}
        </span>
        {department.path.length > 1 ? (
          <span className='truncate text-xs text-muted-foreground'>
            {department.path.slice(0, -1).join(' / ')}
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
    onOpenChange: (next: boolean) => {
      setOpen(next);
      if (!next) setInput('');
    },
    itemToStringLabel: (department: Choice) => department.name,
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
                    department.unavailable && 'text-muted-foreground',
                  )}
                  title={department.path.join(' / ') || department.name}
                >
                  <span className='max-w-48 truncate'>{department.name}</span>
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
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
      value={selected[0] ?? null}
      onValueChange={(next) => {
        defaulted.current = true;
        emit(next ? [next.id] : []);
      }}
    >
      <ComboboxInput
        id={id}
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
