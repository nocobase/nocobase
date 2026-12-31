import { Plus, Search, X } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from './ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from './ui/input-group.js';

/**
 * The head of a signature, template or label list: its title, how many there are, a search field narrowing the list by
 * what was typed, and the button that starts a new one. A list with nothing in it leaves the search field out.
 */
export function MailManagementListHeader({
  title,
  count,
  newLabel,
  onNew,
  newDisabled,
  query,
  onQueryChange,
  searchLabel,
  clearSearchLabel,
}: {
  readonly title: string;
  /** Left out until the list has been read. */
  readonly count?: number;
  readonly newLabel: string;
  readonly onNew: () => void;
  readonly newDisabled?: boolean;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly searchLabel: string;
  readonly clearSearchLabel: string;
}): ReactElement {
  const heading = (
    <h2 className='flex min-w-0 flex-1 items-baseline gap-2 px-1 text-sm font-semibold'>
      <span className='truncate'>{title}</span>
      {count === undefined ? null : (
        <span className='text-xs font-normal tabular-nums text-muted-foreground'>
          {count}
        </span>
      )}
    </h2>
  );
  const newButton = (
    <Button
      aria-label={newLabel}
      disabled={newDisabled}
      onClick={onNew}
      size='icon-sm'
      title={newLabel}
      type='button'
      variant='outline'
    >
      <Plus aria-hidden='true' />
    </Button>
  );
  if (count === 0)
    return (
      <div className='flex shrink-0 items-center gap-2 p-3'>
        {heading}
        {newButton}
      </div>
    );
  return (
    <div className='flex shrink-0 flex-col gap-3 p-3'>
      {heading}
      <div className='flex items-center gap-2'>
        <InputGroup className='min-w-0 flex-1'>
          <InputGroupAddon>
            <Search aria-hidden='true' />
          </InputGroupAddon>
          <InputGroupInput
            aria-label={searchLabel}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={searchLabel}
            value={query}
          />
          {query ? (
            <InputGroupAddon align='inline-end'>
              <InputGroupButton
                aria-label={clearSearchLabel}
                onClick={() => onQueryChange('')}
                size='icon-xs'
              >
                <X aria-hidden='true' />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        {newButton}
      </div>
    </div>
  );
}
