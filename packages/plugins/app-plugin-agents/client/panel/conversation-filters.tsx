/**
 * The filters of a conversation list behind one button: a menu with a row per filter, its name and what it is set to,
 * whose choices open as a submenu. The button counts the filters that are set. The first of a filter's items stands
 * for not filtering, which its row shows as "All".
 */
import { SlidersHorizontalIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { cn } from 'cn';

import { Button } from '../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import { useChatTranslation } from './chat-i18n.js';

export interface ConversationFilter {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  /** Not filtering first. */
  readonly items: readonly {
    readonly value: string;
    readonly label: string | null | undefined;
  }[];
  readonly onChange: (value: string) => void;
}

/** What a submenu needs beside its row. */
const SUBMENU_ROOM = 340;

type Side = 'right' | 'left' | 'bottom';

export function ConversationFilters({
  filters,
  inline = false,
}: {
  readonly filters: readonly ConversationFilter[];
  /** An icon among a title's other actions rather than a button beside a field. */
  readonly inline?: boolean;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const button = useRef<HTMLButtonElement>(null);
  // Beside the row where the window has room, below it otherwise; the rows' arrows point there.
  const [side, setSide] = useState<Side>('right');
  if (filters.length === 0) return null;
  const set = filters.filter(
    (filter) => filter.value !== filter.items[0]?.value,
  ).length;
  const label = t('chat.list.filters');
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        const box = button.current?.getBoundingClientRect();
        if (!open || !box) return;
        setSide(
          window.innerWidth - box.right >= SUBMENU_ROOM
            ? 'right'
            : box.right >= SUBMENU_ROOM * 2
              ? 'left'
              : 'bottom',
        );
      }}
    >
      <DropdownMenuTrigger
        render={
          <Button
            ref={button}
            type='button'
            variant={inline ? 'ghost' : 'outline'}
            size={inline ? 'icon-sm' : 'icon'}
            className='relative shrink-0'
            aria-label={set > 0 ? `${label} (${String(set)})` : label}
            title={label}
            data-testid='conversation-filters'
          />
        }
      >
        {/* It fills its box, unlike a plus: smaller among the title's icons, to look as large. */}
        <SlidersHorizontalIcon
          className={inline ? 'size-3' : 'size-4'}
          strokeWidth={inline ? 2.5 : 2}
        />
        {set > 0 ? (
          <span
            aria-hidden='true'
            className='absolute -top-1 -right-1 h-4.5 min-w-4.5 rounded-full bg-primary px-1 text-center text-[11px] leading-4.5 font-medium text-primary-foreground tabular-nums'
          >
            {set}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-52'
      >
        {filters.map((filter) => {
          const chosen = filter.items.find(
            (item) => item.value === filter.value,
          );
          const filtering = filter.value !== filter.items[0]?.value;
          return (
            <DropdownMenuSub key={filter.key}>
              <DropdownMenuSubTrigger
                className={cn(
                  side === 'left' && '[&>svg]:rotate-180',
                  side === 'bottom' && '[&>svg]:rotate-90',
                )}
                data-testid={`conversation-filter-${filter.key}`}
              >
                <span className='shrink-0'>{filter.label}</span>
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate pl-3 text-right',
                    filtering ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {filtering ? chosen?.label : t('chat.list.all')}
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent
                side={side}
                align={side === 'bottom' ? 'end' : 'start'}
                alignOffset={side === 'bottom' ? 0 : -4}
                sideOffset={side === 'bottom' ? 4 : 6}
                className='max-w-[min(var(--container-sm),var(--available-width))] min-w-36'
              >
                <DropdownMenuRadioGroup
                  value={filter.value}
                  onValueChange={(next: string) => filter.onChange(next)}
                >
                  {filter.items.map((item) => (
                    // A choice made closes the whole menu.
                    <DropdownMenuRadioItem
                      key={item.value}
                      value={item.value}
                      closeOnClick
                    >
                      {item.label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
