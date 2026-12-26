import { useState, type ReactElement, type ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from './ui/combobox.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';

/** One choice of a `MailSelect`. */
export interface MailSelectOption {
  readonly value: string;
  /** What the list and, once chosen, the trigger show. */
  readonly label: ReactNode;
  /** A second, muted line under the label in a searchable list, such as an account's status; the field never shows it. */
  readonly description?: ReactNode;
  readonly disabled?: boolean;
}

export interface MailSelectProps {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly options: readonly MailSelectOption[];
  /** Shown while the value is none of the options. */
  readonly placeholder?: ReactNode;
  readonly disabled?: boolean;
  /** The trigger's height, as of a Button: `sm` beside small buttons. A searchable trigger has only the default one. */
  readonly size?: 'sm' | 'default';
  /** The trigger's classes; it is as wide as its container unless they say otherwise. */
  readonly className?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly 'aria-describedby'?: string;
  readonly title?: string;
  /** Told when the list opens and closes, such as to keep an editor's selection while it is open. */
  readonly onOpenChange?: (open: boolean) => void;
  /**
   * Type to narrow a long list, such as members or Providers: the trigger becomes a search field matching the options'
   * text labels, with a clear button that returns to the option whose value is `''` when there is one.
   */
  readonly searchable?: boolean;
  /** Shown in a searchable list when nothing matches what was typed. */
  readonly emptyText?: ReactNode;
}

/**
 * A list to choose one of a few values from, as Mail's pages need them: the application's Select (shadcn, on Base UI)
 * with its options given as data, so its trigger shows the chosen option's label and every page reads alike.
 */
export function MailSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  size,
  className,
  title,
  onOpenChange,
  searchable,
  emptyText,
  ...labelling
}: MailSelectProps): ReactElement {
  if (searchable)
    return (
      <MailSearchableSelect
        className={className}
        disabled={disabled}
        emptyText={emptyText}
        onValueChange={onValueChange}
        options={options}
        placeholder={placeholder}
        title={title}
        value={value}
        {...labelling}
      />
    );
  const chosen = options.some((option) => option.value === value);
  return (
    <Select
      items={options.map(({ value: item, label }) => ({ value: item, label }))}
      value={chosen ? value : null}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next === 'string') onValueChange(next);
      }}
      {...(onOpenChange ? { onOpenChange } : {})}
    >
      <SelectTrigger
        {...labelling}
        size={size}
        title={title}
        className={cn(
          'w-full font-normal',
          // An option whose value is empty, such as "All folders", is a choice like the others.
          chosen && 'data-placeholder:text-foreground',
          className,
        )}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem
            disabled={option.disabled}
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** The text a searchable option is found and shown by: its label when that is text, its value otherwise. */
function optionText(option: MailSelectOption): string {
  return typeof option.label === 'string' ? option.label : option.value;
}

function MailSearchableSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  className,
  title,
  emptyText,
  ...labelling
}: Omit<
  MailSelectProps,
  'searchable' | 'onOpenChange' | 'size'
>): ReactElement {
  const selected = options.find((option) => option.value === value) ?? null;
  const reset = options.find((option) => option.value === '');
  // Closed, the field shows the choice; opened, it is an empty search with the choice as its placeholder, so typing
  // never runs into the chosen label.
  const [search, setSearch] = useState<string>();
  const chosenText = selected ? optionText(selected) : '';
  return (
    <Combobox<MailSelectOption>
      disabled={disabled}
      inputValue={search ?? chosenText}
      isItemEqualToValue={(item, chosen) => item.value === chosen.value}
      itemToStringLabel={optionText}
      items={options}
      onInputValueChange={(next, details) => {
        if (details.reason === 'input-change') setSearch(next);
      }}
      onOpenChange={(open) => setSearch(open ? '' : undefined)}
      onValueChange={(next) => {
        setSearch(undefined);
        if (next) onValueChange(next.value);
        else if (reset) onValueChange(reset.value);
      }}
      value={selected}
    >
      <ComboboxInput
        {...labelling}
        className={cn(
          // Closed, it is a list to open; opened, a field to type in. The text and the space around the buttons follow.
          'w-full [&_[data-slot=input-group-addon]]:[cursor:inherit] [&_input]:[cursor:inherit]',
          disabled
            ? 'cursor-default'
            : search === undefined
              ? 'cursor-pointer'
              : 'cursor-text',
          className,
        )}
        placeholder={
          chosenText ||
          (typeof placeholder === 'string' ? placeholder : undefined)
        }
        showClear={Boolean(reset && value !== reset.value)}
        title={title}
      />
      {/* At least as wide as the whole field: the standard minimum adds the buttons beside the input it is anchored to. Wider for long options such as addresses, which neither wrap nor lose their end. */}
      <ComboboxContent className='w-max max-w-[min(var(--available-width),24rem)]'>
        <ComboboxEmpty className='px-3 py-2 text-left text-sm text-muted-foreground'>
          {emptyText}
        </ComboboxEmpty>
        <ComboboxList>
          {(option: MailSelectOption) => (
            <ComboboxItem
              disabled={option.disabled}
              key={option.value}
              title={optionText(option)}
              value={option}
            >
              <span className='flex min-w-0 flex-1 flex-col'>
                <span className='truncate'>{option.label}</span>
                {option.description ? (
                  <span className='truncate text-xs text-muted-foreground'>
                    {option.description}
                  </span>
                ) : null}
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
