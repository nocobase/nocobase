import type { ReactElement } from 'react';
import { cn } from 'cn';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';

export interface ActionOption<T> {
  readonly value: string;
  readonly label: string;
  /** What it leads to, or why it cannot be chosen. */
  readonly note?: string;
  readonly disabled?: boolean;
  readonly choice: T;
}

/** What to do about something that has to be reviewed. */
export function ActionSelect<T>({
  label,
  value,
  options,
  invalid,
  disabled,
  className,
  onChoose,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly ActionOption<T>[];
  readonly invalid?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly onChoose: (choice: T) => void;
}): ReactElement {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        const option = options.find((item) => item.value === next);
        if (option) onChoose(option.choice);
      }}
    >
      <SelectTrigger
        className={cn('w-full', className)}
        aria-label={label}
        aria-invalid={invalid || undefined}
      >
        <SelectValue>
          {(chosen: string) =>
            options.find((item) => item.value === chosen)?.label
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        align='end'
        alignItemWithTrigger={false}
        className='w-80 max-md:w-(--anchor-width)'
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            disabled={option.disabled}
          >
            <span className='flex flex-col whitespace-normal'>
              <span>{option.label}</span>
              {option.note ? (
                <span className='text-xs text-muted-foreground'>
                  {option.note}
                </span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
