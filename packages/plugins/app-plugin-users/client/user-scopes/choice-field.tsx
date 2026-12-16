import { useContext, useId, type ReactElement } from 'react';

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from '../components/ui/combobox.js';
import { Label } from '../components/ui/label.js';
import { Switch } from '../components/ui/switch.js';

import { AlwaysMultipleContext } from './choice-mode.js';

export interface UserScopeChoiceOption {
  readonly value: string;
  /** Already translated. */
  readonly label: string;
}

export interface UserScopeChoiceFieldProps {
  /** What can be chosen; `undefined` while loading, when a saved value is shown as it is rather than as missing. */
  readonly options: readonly UserScopeChoiceOption[] | undefined;
  /** The chosen values: at most one unless `multiple`; the type's `validate` refuses more. */
  readonly value: readonly string[];
  readonly multiple: boolean;
  /** Turning `multiple` off keeps only the first chosen value. */
  readonly onChange: (value: string[], multiple: boolean) => void;
  readonly disabled?: boolean | undefined;
  /** The accessible name of the search field, such as "Search roles for Condition 1: Users with a role". */
  readonly searchLabel: string;
  readonly placeholder: string;
  readonly emptyText: string;
  /** The label of the switch that allows several values, such as "Multiple roles". */
  readonly multipleLabel?: string;
  /** How a saved value that is no longer among `options` shows, such as "Deleted role: sales". */
  readonly missingLabel: (value: string) => string;
  /** From the editor's props, so the field is marked invalid while the picker shows an error. */
  readonly error?: string | undefined;
  readonly errorId?: string | undefined;
}

/**
 * Chooses one value from a list, or several once its "multiple" switch is on: the field the built-in role condition
 * uses, for a condition type that names people through records such as departments. Store the switch with the values
 * (`{ multiple?: true, departmentIds: [...] }`) and refuse more than one value without it on the server, as `role`
 * does, so the picker, its preview and run-time resolution apply the same rule.
 */
export function UserScopeChoiceField({
  options,
  value,
  multiple: configuredMultiple,
  onChange,
  disabled,
  searchLabel,
  placeholder,
  emptyText,
  multipleLabel,
  missingLabel,
  error,
  errorId,
}: UserScopeChoiceFieldProps): ReactElement {
  const alwaysMultiple = useContext(AlwaysMultipleContext);
  const multiple = alwaysMultiple || configuredMultiple;
  const anchor = useComboboxAnchor();
  const switchId = useId();
  const known = new Map(options?.map((option) => [option.value, option.label]));
  const isMissing = (item: string) => Boolean(options) && !known.has(item);
  const labelOf = (item: string) =>
    known.get(item) ?? (options ? missingLabel(item) : item);
  const items = options?.map((option) => option.value) ?? [];
  const describedBy = error ? errorId : undefined;
  const list = (
    <ComboboxContent anchor={multiple ? anchor : undefined}>
      <ComboboxEmpty>{emptyText}</ComboboxEmpty>
      <ComboboxList>
        {(item: string) => (
          <ComboboxItem key={item} value={item}>
            <span className='min-w-0 whitespace-normal break-words'>
              {labelOf(item)}
            </span>
          </ComboboxItem>
        )}
      </ComboboxList>
    </ComboboxContent>
  );

  return (
    <div className='flex min-w-0 flex-col gap-2'>
      {multiple ? (
        // Keyed apart: a combobox keeps its own state, which does not carry over between one value and a list.
        <Combobox<string, true>
          key='multiple'
          multiple
          items={items}
          value={[...value]}
          disabled={disabled || !options}
          itemToStringLabel={labelOf}
          onValueChange={(next) => onChange(next, true)}
        >
          <ComboboxChips ref={anchor} className='w-full'>
            <ComboboxValue>
              {(chosen: string[]) => (
                <>
                  {chosen.map((item) => (
                    <ComboboxChip
                      key={item}
                      className={
                        isMissing(item)
                          ? 'bg-destructive/10 text-destructive'
                          : undefined
                      }
                    >
                      <span className='max-w-48 truncate'>{labelOf(item)}</span>
                    </ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    aria-label={searchLabel}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    placeholder={chosen.length ? '' : placeholder}
                  />
                </>
              )}
            </ComboboxValue>
          </ComboboxChips>
          {list}
        </Combobox>
      ) : (
        <Combobox<string>
          key='single'
          items={items}
          value={value[0] ?? null}
          disabled={disabled || !options}
          itemToStringLabel={labelOf}
          onValueChange={(next) => onChange(next ? [next] : [], false)}
        >
          <ComboboxInput
            className={
              value[0] && isMissing(value[0])
                ? 'w-full text-destructive'
                : 'w-full'
            }
            aria-label={searchLabel}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            placeholder={placeholder}
            disabled={disabled || !options}
          />
          {list}
        </Combobox>
      )}
      {!alwaysMultiple && multipleLabel && (
        <div className='flex items-center gap-2'>
          <Switch
            id={switchId}
            size='sm'
            checked={multiple}
            disabled={disabled}
            onCheckedChange={(checked) =>
              onChange(checked ? [...value] : value.slice(0, 1), checked)
            }
          />
          <Label
            htmlFor={switchId}
            className='text-xs font-normal text-muted-foreground'
          >
            {multipleLabel}
          </Label>
        </div>
      )}
    </div>
  );
}
