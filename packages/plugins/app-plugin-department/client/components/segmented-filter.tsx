import { cn } from 'cn';
import type { ReactElement } from 'react';

import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group.js';

export interface SegmentedFilterOption<T extends string> {
  readonly value: T;
  readonly label: string;
  /** How many records the option shows, once known. */
  readonly count?: number;
}

/**
 * A list's single-choice filter with counts, such as All / Enabled / Disabled: as high as the inputs beside it, its
 * choice raised the way the selected tab of a segmented `Tabs` is. One option is always chosen; the arrow keys move
 * between them. A set of labels too long for its place scrolls sideways inside the bar.
 */
export function SegmentedFilter<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  /** The accessible name of the group. */
  readonly label: string;
  readonly value: T;
  readonly options: readonly SegmentedFilterOption<T>[];
  readonly onChange: (value: T) => void;
  readonly className?: string;
}): ReactElement {
  return (
    <ToggleGroup
      aria-label={label}
      value={[value]}
      onValueChange={(next: string[]) => {
        const chosen = options.find((option) => option.value === next[0]);
        if (chosen) onChange(chosen.value);
      }}
      spacing={1}
      className={cn('h-8 max-w-full overflow-x-auto bg-muted p-0.5', className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className='h-full min-w-0 flex-auto rounded-md border border-transparent px-2 text-muted-foreground hover:bg-transparent aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm dark:aria-pressed:border-input dark:aria-pressed:bg-input/30'
        >
          {option.label}
          <span className='text-xs text-muted-foreground tabular-nums'>
            {option.count ?? ''}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
