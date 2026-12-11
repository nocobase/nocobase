import type { ReactElement, ReactNode } from 'react';

import { cn } from '../lib/utils.js';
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
  readonly disabled?: boolean;
}

export interface MailSelectProps {
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly options: readonly MailSelectOption[];
  /** Shown while the value is none of the options. */
  readonly placeholder?: ReactNode;
  readonly disabled?: boolean;
  /** The trigger's classes: as high as the fields beside it and as wide as its container, unless they say otherwise. */
  readonly className?: string;
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
  readonly title?: string;
  /** Told when the list opens and closes, such as to keep an editor's selection while it is open. */
  readonly onOpenChange?: (open: boolean) => void;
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
  className,
  title,
  onOpenChange,
  ...labelling
}: MailSelectProps): ReactElement {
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
        title={title}
        className={cn('w-full font-normal data-[size=default]:h-9', className)}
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
