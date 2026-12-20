import type { ReactElement, ReactNode } from 'react';
import { cn } from 'cn';

import { ToggleGroup, ToggleGroupItem } from '#components/ui/toggle-group';

export interface SegmentedOption<T extends string> {
  readonly value: T;
  readonly label: ReactNode;
  readonly icon?: ReactElement;
  readonly disabled?: boolean;
  /** Extra classes for this segment, such as its pressed colour. */
  readonly className?: string;
}

/** One choice out of a few, as a shadcn toggle group that cannot be emptied. */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  disabled,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  disabled?: boolean;
  onChange: (value: T) => void;
  className?: string;
}): ReactElement {
  return (
    <ToggleGroup
      aria-label={label}
      variant='outline'
      size='sm'
      spacing={0}
      value={[value]}
      disabled={disabled}
      onValueChange={(next) => {
        const chosen = next[0] as T | undefined;
        if (chosen !== undefined && chosen !== value) onChange(chosen);
      }}
      className={cn('shrink-0', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={option.className}
        >
          {option.icon}
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
