/**
 * The rows of the agent picker's menu (`agent-picker.tsx`): one agent with what it is good at, why it cannot answer
 * now when it cannot, its tags and availability; and the search box at the top of a menu that also offers models,
 * which keeps typing in the box and moves into the list with the arrow keys.
 */
import { CheckIcon, SearchIcon } from 'lucide-react';
import type { ReactElement, Ref } from 'react';

import type { ChatAgent } from '../../shared/conversations.js';
import { AgentAvatar } from './agent-avatar.js';
import { AgentTags, AvailabilityDot } from './agent-identity.js';
import {
  availabilityText,
  type AgentPickerLabels,
} from './agent-picker-labels.js';
import { DropdownMenuItem } from './ui/dropdown-menu.js';
import { Input } from './ui/input.js';

export function AgentMenuItem({
  agent,
  name,
  words,
  checked,
  selectable,
  onSelect,
}: {
  readonly agent: ChatAgent;
  readonly name: string | null;
  readonly words: AgentPickerLabels;
  readonly checked: boolean;
  /** An agent that cannot answer the viewer now says why and cannot be picked. */
  readonly selectable: boolean;
  readonly onSelect: () => void;
}): ReactElement {
  return (
    <DropdownMenuItem
      disabled={!selectable}
      onClick={onSelect}
      data-agent={agent.id}
      className='items-start'
    >
      <AgentAvatar name={name} size='xs' />
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='truncate'>{name ?? words.none}</span>
        {agent.description ? (
          <span className='truncate text-xs text-muted-foreground'>
            {agent.description}
          </span>
        ) : null}
        {agent.availability.online ? null : (
          <span className='truncate text-xs text-muted-foreground'>
            {availabilityText(agent.availability, words)}
          </span>
        )}
      </span>
      <AgentTags agent={agent} labels={words} />
      <AvailabilityDot availability={agent.availability} labels={words} />
      {checked ? <CheckIcon className='size-3.5' aria-hidden='true' /> : null}
    </DropdownMenuItem>
  );
}

export function PickerSearch({
  ref,
  label,
  value,
  onChange,
}: {
  readonly ref: Ref<HTMLInputElement>;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <div className='flex shrink-0 items-center gap-1.5 px-1.5 py-1'>
      <SearchIcon
        className='size-3.5 shrink-0 text-muted-foreground'
        aria-hidden='true'
      />
      <Input
        ref={ref}
        type='search'
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' || event.key === 'Tab') return;
          event.stopPropagation();
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const items = event.currentTarget
              .closest('[role="menu"]')
              ?.querySelectorAll<HTMLElement>(
                '[role="menuitem"]:not([aria-disabled="true"])',
              );
            const item =
              event.key === 'ArrowUp' ? items?.[items.length - 1] : items?.[0];
            item?.focus();
          }
        }}
        className='h-7 w-full min-w-0 rounded-sm border-0 bg-transparent px-0 py-0 text-base shadow-none outline-none md:text-xs dark:bg-transparent placeholder:text-muted-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50'
      />
    </div>
  );
}
