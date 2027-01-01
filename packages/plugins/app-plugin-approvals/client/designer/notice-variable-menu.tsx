import { ChevronDown, Plus } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { Input } from '#components/ui/input';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';

/** Above this many variables the menu offers a search. */
const SEARCH_THRESHOLD = 10;

/**
 * Keeps the keys that edit the search away from the menu, and moves from the search to the results.
 * The menu itself would not: opened from the keyboard, it counts its first item as already reached.
 */
function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
  const down = event.key === 'ArrowDown';
  if (!event.nativeEvent.isComposing) {
    if (event.key === 'Escape' || event.key === 'Tab') return;
    if (down || event.key === 'ArrowUp') {
      event.preventDefault();
      const items = event.currentTarget
        .closest('[role="menu"]')
        ?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      items?.[down ? 0 : items.length - 1]?.focus();
    }
  }
  event.stopPropagation();
}

export interface NoticeVariableGroup {
  readonly key: string;
  readonly label?: string;
  readonly items: readonly {
    readonly name: string;
    readonly description: string;
  }[];
}

/** The variables a notification text can use, by group, with a search when there are many. */
export function NoticeVariableMenu({
  groups,
  onInsert,
}: {
  readonly groups: readonly NoticeVariableGroup[];
  /** Inserts the variable and returns the field to focus. */
  readonly onInsert: (name: string) => HTMLElement | null | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [search, setSearch] = useState('');
  const field = useRef<HTMLElement | null | undefined>(null);
  const searchable =
    groups.reduce((count, group) => count + group.items.length, 0) >
    SEARCH_THRESHOLD;
  const query = search.trim().toLowerCase();
  const shown = groups
    .map((group) => ({
      ...group,
      items: group.items.filter(({ name, description }) =>
        `${description}\n{{${name}}}`.toLowerCase().includes(query),
      ),
    }))
    .filter((group) => group.items.length > 0);
  return (
    <DropdownMenu
      // Highlighting on hover focuses the item, which would take the focus from the search while typing.
      highlightItemOnHover={!searchable}
      onOpenChange={(open) => {
        if (!open) return;
        field.current = null;
        setSearch('');
      }}
    >
      <DropdownMenuTrigger
        render={<Button type='button' variant='outline' size='xs' />}
      >
        <Plus aria-hidden className='size-3' />
        {t('admin.notice.variable')}
        <ChevronDown aria-hidden className='size-3' />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='max-h-[min(18rem,var(--available-height))] w-96 max-w-(--available-width) [overflow-wrap:anywhere]'
        finalFocus={() => field.current ?? true}
      >
        {searchable ? (
          <div className='sticky -top-1 z-10 -mx-1 -mt-1 mb-1 border-b bg-popover p-1.5'>
            <Input
              type='search'
              className='h-7'
              aria-label={t('admin.notice.searchVariables')}
              placeholder={t('admin.notice.searchVariables')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
          </div>
        ) : null}
        {shown.length ? (
          shown.map((group, index) => (
            <DropdownMenuGroup key={group.key}>
              {index > 0 ? <DropdownMenuSeparator /> : null}
              {group.label ? (
                <DropdownMenuLabel>{group.label}</DropdownMenuLabel>
              ) : null}
              {group.items.map(({ name, description }) => (
                <DropdownMenuItem
                  key={name}
                  className='justify-between gap-3 hover:bg-accent'
                  onClick={() => {
                    field.current = onInsert(name);
                  }}
                >
                  <span className='min-w-0'>{description}</span>
                  <code className='max-w-3/5 shrink-0 text-right font-mono text-xs text-muted-foreground'>
                    {`{{${name}}}`}
                  </code>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          ))
        ) : (
          <p className='px-1.5 py-2 text-sm text-muted-foreground'>
            {t('admin.notice.noMatchingVariables')}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
