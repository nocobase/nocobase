/**
 * Who a new conversation goes to, in the composer's toolbar: the agent's avatar and name, then, in grey, its model.
 * The menu searches the agents the viewer may chat with and lists them in two groups, those reached over a model API
 * and those that run on a machine, each with what it is good at and its default tag; one that cannot answer the viewer
 * now says why and cannot be picked. A conversation that has started keeps its agent: the trigger only names it.
 */
import {
  AgentAvatar,
  useAgentText,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ChatAgent } from '@nocobase/app-plugin-agents/shared/conversations';
import { CheckIcon, ChevronsUpDownIcon, SearchIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { Input } from '#components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '#components/ui/popover';
import { cn } from 'cn';

import { useAgentPickerLabels, useChatTranslation } from './chat-i18n.js';

export interface AgentSelectProps {
  readonly agents: readonly ChatAgent[];
  /** The agent the conversation goes to; null while none is chosen and there is no default. */
  readonly agent: ChatAgent | null;
  /** Shown when `agent` is not in `agents`, such as a started conversation's agent. */
  readonly name?: string | null;
  readonly onSelect: (agentId: string) => void;
  /** The conversation has started: its agent stays. */
  readonly locked?: boolean;
  readonly disabled?: boolean;
  /** Says the menu lists only the agents the viewer may chat with (a member rather than an administrator). */
  readonly memberHint?: boolean;
  /** The model shown in grey beside the agent; the agent's own when left out. */
  readonly model?: string | null;
}

const GROUPS = ['online', 'runner'] as const;

export function AgentSelect({
  agents,
  agent,
  name,
  onSelect,
  locked = false,
  disabled = false,
  memberHint = false,
  model,
}: AgentSelectProps): ReactElement {
  const { t } = useChatTranslation();
  const labels = useAgentPickerLabels();
  const text = useAgentText();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const shownName =
    (agent ? text.name(agent) : null) ?? name ?? t('chat.anyAgent');
  const shownModel = model === undefined ? (agent?.model ?? null) : model;
  const q = query.trim().toLocaleLowerCase();
  const matches = agents.filter(
    (item) =>
      !q ||
      text.name(item).toLocaleLowerCase().includes(q) ||
      (text.description(item) ?? '').toLocaleLowerCase().includes(q),
  );
  const kindOf = (item: ChatAgent) =>
    item.kind ?? (item.id === 'online' ? 'online' : 'runner');
  const trigger = (
    <>
      <AgentAvatar name={agent || name ? shownName : null} size='xs' />
      <span className='truncate'>{shownName}</span>
      {locked ? null : (
        <ChevronsUpDownIcon
          className='size-3.5 shrink-0 opacity-60'
          aria-hidden='true'
        />
      )}
    </>
  );
  const triggerClass =
    'inline-flex h-7 max-w-44 min-w-0 shrink items-center gap-1.5 rounded-md px-1.5 text-xs font-medium text-foreground hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 @md:max-w-56';
  return (
    <div className='flex min-w-0 items-center gap-0.5'>
      {locked ? (
        <span
          className={cn(triggerClass, 'hover:bg-transparent')}
          title={t('chat.panel.picker.locked')}
          data-testid='chat-agent-name'
        >
          {trigger}
        </span>
      ) : (
        <Popover
          open={open}
          onOpenChange={(next: boolean) => {
            setOpen(next);
            if (!next) setQuery('');
          }}
        >
          <PopoverTrigger
            className={triggerClass}
            disabled={disabled}
            aria-label={t('chat.panel.picker.trigger', { name: shownName })}
            data-testid='chat-agent-picker'
          >
            {trigger}
          </PopoverTrigger>
          <PopoverContent
            side='top'
            align='start'
            className='w-[min(22rem,calc(100vw-2rem))] gap-0 p-0'
            data-testid='chat-agent-menu'
          >
            <div className='relative border-b'>
              <SearchIcon
                className='pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground'
                aria-hidden='true'
              />
              <Input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('chat.panel.picker.search')}
                aria-label={t('chat.panel.picker.search')}
                className='h-10 rounded-none border-0 pl-9 shadow-none focus-visible:ring-0 dark:bg-transparent'
              />
            </div>
            {memberHint ? (
              <p className='px-3 pt-2 text-xs text-muted-foreground'>
                {t('chat.panel.picker.memberHint')}
              </p>
            ) : null}
            <div
              className='max-h-96 overflow-y-auto p-1'
              role='listbox'
              aria-label={t('chat.panel.picker.search')}
            >
              {matches.length === 0 ? (
                <p className='px-2 py-3 text-sm text-muted-foreground'>
                  {t('chat.panel.picker.noMatch')}
                </p>
              ) : (
                GROUPS.map((group) => {
                  const rows = matches.filter((item) => kindOf(item) === group);
                  if (!rows.length) return null;
                  return (
                    <div
                      key={group}
                      role='group'
                      aria-label={t(`chat.panel.picker.${group}`)}
                    >
                      <p className='px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground'>
                        {t(`chat.panel.picker.${group}`)}
                      </p>
                      {rows.map((item) => {
                        const chosen = item.id === agent?.id;
                        const off = !item.availability.online && !chosen;
                        const reason = item.availability.online
                          ? null
                          : labels.availability[
                              item.availability.reason ?? 'noRunner'
                            ];
                        const detail = reason
                          ? t('chat.panel.picker.unavailable', { reason })
                          : text.description(item);
                        return (
                          <button
                            key={item.id}
                            type='button'
                            role='option'
                            aria-selected={chosen}
                            aria-disabled={off || undefined}
                            disabled={off}
                            data-agent={item.id}
                            className={cn(
                              'flex w-full min-w-0 items-start gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
                              chosen && 'bg-muted',
                            )}
                            onClick={() => {
                              setOpen(false);
                              setQuery('');
                              if (!chosen) onSelect(item.id);
                            }}
                          >
                            <AgentAvatar
                              name={text.name(item)}
                              size='sm'
                              className='mt-0.5'
                            />
                            <span className='flex min-w-0 flex-1 flex-col'>
                              <span className='flex min-w-0 items-center gap-1.5'>
                                <span className='truncate text-sm font-medium'>
                                  {text.name(item)}
                                </span>
                                {item.isMyDefault || item.isSystemDefault ? (
                                  <span className='inline-flex h-5 shrink-0 items-center rounded-full bg-primary/10 px-2 text-xs font-medium text-primary dark:bg-primary/20'>
                                    {t('chat.panel.picker.default')}
                                  </span>
                                ) : null}
                              </span>
                              {detail ? (
                                <span
                                  className={cn(
                                    'line-clamp-2 text-xs text-muted-foreground',
                                    reason && 'text-destructive',
                                  )}
                                >
                                  {detail}
                                </span>
                              ) : null}
                            </span>
                            {chosen ? (
                              <CheckIcon
                                className='mt-1 size-4 shrink-0'
                                aria-hidden='true'
                              />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      )}
      {shownModel ? (
        <span
          className='min-w-0 truncate px-1 text-xs text-muted-foreground'
          title={shownModel}
          data-testid='chat-agent-model'
        >
          {shownModel}
        </span>
      ) : null}
    </div>
  );
}
