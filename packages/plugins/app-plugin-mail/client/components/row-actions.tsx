import { EllipsisVerticalIcon } from 'lucide-react';
import type { MouseEvent, ReactElement, ReactNode } from 'react';

import { Button } from './ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';

/** One action on a table row or list item. */
export interface RowAction {
  readonly key: string;
  readonly label: ReactNode;
  readonly onClick: () => void;
  /** Delete and other destructive actions: placed last, after a separator, in the destructive style. */
  readonly destructive?: boolean;
  /** Unavailable for now, such as while the action runs. */
  readonly disabled?: boolean;
}

// Menu items render in a portal, but React events still bubble to the row: a click on the trigger or an item must
// not also run the row's own click handler.
function stop(event: MouseEvent): void {
  event.stopPropagation();
}

/** The actions of one row: an icon-only "⋮" button opening a menu, as the application template's `RowActions`. */
export function RowActions({
  label,
  actions,
}: {
  /** Accessible name of the menu trigger, naming the record: "Actions for Apollo". */
  readonly label: string;
  readonly actions: readonly RowAction[];
}): ReactElement {
  const regular = actions.filter((action) => !action.destructive);
  const destructive = actions.filter((action) => action.destructive);
  const group = (items: readonly RowAction[]): ReactElement => (
    <DropdownMenuGroup>
      {items.map((action) => (
        <DropdownMenuItem
          disabled={action.disabled}
          key={action.key}
          onClick={action.onClick}
          variant={action.destructive ? 'destructive' : 'default'}
        >
          {action.label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuGroup>
  );
  return (
    <div className='shrink-0' data-slot='row-actions' onClick={stop}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button aria-label={label} size='icon-sm' variant='ghost' />}
        >
          <EllipsisVerticalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-auto min-w-40'>
          {regular.length > 0 ? group(regular) : null}
          {regular.length > 0 && destructive.length > 0 ? (
            <DropdownMenuSeparator />
          ) : null}
          {destructive.length > 0 ? group(destructive) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
