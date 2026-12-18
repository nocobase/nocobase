import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import type { ReactElement } from 'react';

/**
 * A single choice among a few short options, drawn as a light gray track with
 * the chosen option raised in white, like the appearance settings. Arrow keys
 * move between options.
 */
export function SegmentedChoices<T extends string | number | null>({
  label,
  value,
  choices,
  format,
  onChange,
  disabled = false,
  unavailable,
}: {
  readonly label: string;
  readonly value: T;
  readonly choices: readonly T[];
  readonly format: (choice: T) => string;
  readonly onChange: (choice: T) => void;
  /** Locks the whole group, such as for someone who may only read it. */
  readonly disabled?: boolean;
  /** Options a rule rules out: shown struck through and never chosen. */
  readonly unavailable?: (choice: T) => boolean;
}): ReactElement {
  // Radio values are compared as strings, so `null` (no limit, off) stays a choice of its own.
  const key = (choice: T): string => String(choice);
  return (
    <RadioGroupPrimitive
      aria-label={label}
      value={key(value)}
      disabled={disabled}
      onValueChange={(next) => {
        const choice = choices.find((item) => key(item) === next);
        if (choice !== undefined) onChange(choice);
      }}
      className='inline-flex w-fit max-w-full flex-wrap gap-0.5 rounded-lg bg-muted p-0.5'
    >
      {choices.map((choice) => {
        const ruledOut = unavailable?.(choice) ?? false;
        return (
          <RadioPrimitive.Root
            key={key(choice)}
            value={key(choice)}
            disabled={ruledOut}
            data-unavailable={ruledOut || undefined}
            className='inline-flex h-7 cursor-pointer items-center justify-center rounded-md px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-background data-checked:font-medium data-checked:text-foreground data-checked:shadow-xs data-checked:ring-1 data-checked:ring-foreground/10 data-disabled:cursor-not-allowed data-disabled:hover:text-muted-foreground data-checked:data-disabled:hover:text-foreground data-unavailable:text-muted-foreground/50 data-unavailable:line-through'
          >
            {format(choice)}
          </RadioPrimitive.Root>
        );
      })}
    </RadioGroupPrimitive>
  );
}
