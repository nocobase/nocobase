import type { ReactElement, ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import { RowActions, type RowAction } from './row-actions.js';
import { Button } from './ui/button.js';

interface MailManagementListItemProps {
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly children: ReactNode;
  readonly actions: readonly RowAction[];
  /** Accessible name of the item's action menu, naming the item. */
  readonly actionsLabel: string;
  readonly ariaLabel?: string;
}

export function MailManagementListItem({
  selected,
  onSelect,
  children,
  actions,
  actionsLabel,
  ariaLabel,
}: MailManagementListItemProps): ReactElement {
  return (
    <div
      className={cn(
        'flex min-w-0 items-center gap-1 rounded-md pr-1 hover:bg-accent has-focus-visible:bg-accent has-aria-expanded:bg-accent',
        selected && 'bg-accent',
      )}
    >
      <Button
        aria-current={selected ? 'true' : undefined}
        aria-label={ariaLabel}
        className={cn(
          'h-auto min-w-0 flex-1 justify-start gap-2 px-3 py-2 text-left hover:bg-transparent dark:hover:bg-transparent',
          selected ? 'font-medium' : 'font-normal',
        )}
        onClick={onSelect}
        type='button'
        variant='ghost'
      >
        {children}
      </Button>
      <RowActions actions={actions} label={actionsLabel} />
    </div>
  );
}
