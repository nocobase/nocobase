import { Plus, Search, X } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Button } from './ui/button.js';
import { Input } from './ui/input.js';

/**
 * The head of a signature, template or label list: its icon and title, how many there are, the button that starts a
 * new one, and a search field narrowing the list by what was typed.
 */
export function MailManagementListHeader({
  icon,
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
  readonly icon: ReactNode;
  readonly title: string;
  readonly count: number;
  readonly newLabel: string;
  readonly onNew: () => void;
  readonly newDisabled?: boolean;
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  readonly searchLabel: string;
  readonly clearSearchLabel: string;
}): ReactElement {
  return (
    <div className='shrink-0 space-y-3 border-b px-4 py-3'>
      <div className='flex items-center justify-between gap-3'>
        <div className='flex min-w-0 items-center gap-2'>
          <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary'>
            {icon}
          </span>
          <h2 className='truncate font-semibold'>{title}</h2>
          <span className='inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-muted px-2 text-xs font-medium text-muted-foreground'>
            {count}
          </span>
        </div>
        <Button
          aria-label={newLabel}
          className='shrink-0'
          disabled={newDisabled}
          onClick={onNew}
          size='icon-sm'
          title={newLabel}
          type='button'
          variant='outline'
        >
          <Plus aria-hidden='true' />
        </Button>
      </div>
      <div className='relative'>
        <Search
          aria-hidden='true'
          className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
        />
        <Input
          aria-label={searchLabel}
          className='h-8 pr-8 pl-8'
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={searchLabel}
          value={query}
        />
        {query ? (
          <Button
            aria-label={clearSearchLabel}
            className='absolute top-1/2 right-1 -translate-y-1/2'
            onClick={() => onQueryChange('')}
            size='icon-xs'
            type='button'
            variant='ghost'
          >
            <X aria-hidden='true' />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
