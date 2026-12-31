import { ChevronDown } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';

import type { NotificationTemplateView } from '@nocobase/notification/shared';
import { useNotificationText } from '../text.js';
import { Button } from './ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';
import { Input } from './ui/input.js';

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

type Variable = NotificationTemplateView['variables'][number];

/** The variables of a template, in submenus by group; while searching, every match in one flat list. */
export function VariableMenu({
  label,
  variables,
  disabled,
  onInsert,
}: {
  /** The field the variable goes into. */
  readonly label: string;
  readonly variables: readonly Variable[];
  readonly disabled: boolean;
  /** Inserts the variable and returns the field to focus. */
  readonly onInsert: (name: string) => HTMLElement | null;
}): ReactElement {
  const { t, text } = useNotificationText();
  const [search, setSearch] = useState('');
  const field = useRef<HTMLElement | null>(null);
  const searchable = variables.length > SEARCH_THRESHOLD;
  const query = search.trim().toLowerCase();
  const matches = query
    ? variables.filter((variable) =>
        `${text(variable.description)}\n{{${variable.name}}}`
          .toLowerCase()
          .includes(query),
      )
    : [];
  const groups = new Map<string, Variable[]>();
  for (const variable of variables) {
    const group = variable.group ? text(variable.group) : '';
    const entries = groups.get(group);
    if (entries) entries.push(variable);
    else groups.set(group, [variable]);
  }
  const item = (variable: Variable) => (
    <DropdownMenuItem
      key={variable.name}
      className='justify-between gap-3 hover:bg-accent'
      onClick={() => {
        field.current = onInsert(variable.name);
      }}
    >
      <span className='min-w-0'>{text(variable.description)}</span>
      <code className='max-w-3/5 shrink-0 text-right font-mono text-xs text-muted-foreground'>
        {`{{${variable.name}}}`}
      </code>
    </DropdownMenuItem>
  );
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
        aria-label={`${t('templates.insertVariable')} (${label})`}
        disabled={disabled}
        render={<Button type='button' size='xs' variant='outline' />}
      >
        {t('templates.insertVariable')}
        <ChevronDown aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className={`${searchable ? 'w-96' : 'w-max'} max-h-[min(22rem,var(--available-height))] max-w-[min(24rem,var(--available-width))] [overflow-wrap:anywhere]`}
        finalFocus={() => field.current ?? true}
      >
        {searchable ? (
          <div className='sticky -top-1 z-10 -mx-1 -mt-1 mb-1 border-b bg-popover p-1.5'>
            <Input
              type='search'
              className='h-7'
              aria-label={t('templates.searchVariables')}
              placeholder={t('templates.searchVariables')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={onSearchKeyDown}
            />
          </div>
        ) : null}
        {query ? (
          matches.length ? (
            matches.map(item)
          ) : (
            <p className='px-1.5 py-2 text-sm text-muted-foreground'>
              {t('templates.noMatchingVariables')}
            </p>
          )
        ) : (
          Array.from(groups, ([group, entries]) =>
            group ? (
              <DropdownMenuSub key={group}>
                <DropdownMenuSubTrigger>{group}</DropdownMenuSubTrigger>
                <DropdownMenuSubContent className='max-h-[min(22rem,var(--available-height))] max-w-[min(24rem,var(--available-width))] [overflow-wrap:anywhere]'>
                  {entries.map(item)}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            ) : (
              entries.map(item)
            ),
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
