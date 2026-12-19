import { cn } from 'cn';
import { useRef, type KeyboardEvent, type ReactElement } from 'react';

/**
 * A single choice among a few short options, drawn as a light gray track with
 * the chosen option raised in white, like the appearance settings. Arrow keys
 * move between the options that can be chosen.
 *
 * The group's one Tab stop is derived from the props on every render: the
 * chosen option when it can be chosen, else the first option that can. A rule
 * that narrows the options or changes the value from outside therefore never
 * leaves the group without a Tab stop or with one on an option ruled out.
 */
export function SegmentedChoices<T extends string | number | null>({
  label,
  value,
  choices,
  format,
  onChange,
  disabled = false,
  unavailable,
  id,
  invalid = false,
  describedBy,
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
  readonly id?: string;
  /** Marks the group as failing validation; `describedBy` names its error message. */
  readonly invalid?: boolean;
  readonly describedBy?: string;
}): ReactElement {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const ruledOut = (choice: T): boolean => unavailable?.(choice) ?? false;
  const usable = choices
    .map((choice, index) => ({ choice, index }))
    .filter(({ choice }) => !disabled && !ruledOut(choice));
  const tabStop = (usable.find(({ choice }) => choice === value) ?? usable[0])
    ?.index;

  const move = (event: KeyboardEvent, from: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (!step || usable.length === 0) return;
    event.preventDefault();
    const at = usable.findIndex(({ index }) => index === from);
    const next =
      usable[at === -1 ? 0 : (at + step + usable.length) % usable.length];
    buttons.current[next.index]?.focus();
    if (next.choice !== value) onChange(next.choice);
  };

  return (
    <div
      id={id}
      role='radiogroup'
      aria-label={label}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
      data-disabled={disabled || undefined}
      className={cn(
        'inline-flex w-fit max-w-full flex-wrap gap-0.5 rounded-lg p-0.5',
        // A locked group drops the gray track for a dashed outline, so it reads as not editable at rest.
        disabled
          ? 'border border-dashed border-border bg-transparent'
          : 'border border-transparent bg-muted',
        invalid && 'border-destructive ring-3 ring-destructive/20',
      )}
    >
      {choices.map((choice, index) => {
        const checked = choice === value;
        const off = ruledOut(choice);
        return (
          <button
            key={String(choice)}
            ref={(button) => {
              buttons.current[index] = button;
            }}
            type='button'
            role='radio'
            aria-checked={checked}
            disabled={disabled || off}
            tabIndex={index === tabStop ? 0 : -1}
            data-unavailable={off || undefined}
            onClick={() => {
              if (!checked) onChange(choice);
            }}
            onKeyDown={(event) => move(event, index)}
            className={cn(
              'inline-flex h-7 items-center justify-center rounded-md px-2.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed',
              checked
                ? disabled
                  ? 'bg-muted font-medium text-foreground'
                  : 'bg-background font-medium text-foreground shadow-xs ring-1 ring-foreground/10'
                : off
                  ? 'text-muted-foreground/50 line-through'
                  : disabled
                    ? 'text-muted-foreground/60'
                    : 'cursor-pointer text-muted-foreground hover:text-foreground',
            )}
          >
            {format(choice)}
          </button>
        );
      })}
    </div>
  );
}
