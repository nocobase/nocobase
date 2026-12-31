// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/inbox-item.tsx: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
import { CheckCircle2Icon, MoreHorizontalIcon } from 'lucide-react';
import { createElement, type KeyboardEvent, type ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from '#components/ui/context-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { cn } from 'cn';

import {
  actionLabel,
  useInboxFrameText,
  type InboxFrameText,
} from './frame.js';
import {
  INBOX_ACTION_ICON,
  inboxActionsFor,
  type InboxAction,
} from './inbox-actions.js';
import { isSettled, kindOf, relativeTime, type InboxEntry } from './model.js';
import { ContributorScope } from './registry-scope.js';
import {
  rendererKey,
  useRendererOf,
  type InboxEntryRenderer,
} from './registry.js';

export interface InboxTypeIconProps {
  readonly entry: InboxEntry;
  readonly renderer: InboxEntryRenderer<never>;
}

/**
 * The icon of an item: its contributor's, amber for a decision that still waits, a check once its decision is
 * settled.
 */
export function InboxTypeIcon({
  entry,
  renderer,
}: InboxTypeIconProps): ReactElement {
  if (isSettled(entry))
    return (
      <CheckCircle2Icon
        className='size-4 shrink-0 text-emerald-600 dark:text-emerald-400'
        aria-hidden='true'
      />
    );
  // The contributor's icon component, chosen per item.
  return createElement(renderer.icon(entry), {
    'aria-hidden': true,
    className: cn(
      'size-4 shrink-0',
      kindOf(entry) === 'decision'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-muted-foreground',
    ),
  });
}

export interface InboxItemCardProps {
  readonly entry: InboxEntry;
  readonly selected: boolean;
  readonly busy: boolean;
  /** Arrived by a realtime push after the list first loaded: slides in. */
  readonly fresh?: boolean;
  readonly onSelect: (entry: InboxEntry) => void;
  readonly onOpen: (entry: InboxEntry) => void;
  readonly onAction: (entry: InboxEntry, action: InboxAction) => void;
}

/** A card, worded by the item's contributor in its own namespace (`registry.ts`). */
export function InboxItemCard(props: InboxItemCardProps): ReactElement {
  const renderer = useRendererOf()(props.entry);
  const frame = useInboxFrameText();
  return (
    <ContributorScope
      key={rendererKey(renderer)}
      namespace={renderer.namespace}
      resources={renderer.resources}
    >
      <ItemCard {...props} renderer={renderer} frame={frame} />
    </ContributorScope>
  );
}

/**
 * One compact card of the inbox list. Clicking anywhere on it shows it in the detail pane (and marks it read); Enter on
 * a focused card opens its route. Its two lines: the title, with what it is about (an issue's identifier), ×N and the
 * time at the end, then one sentence, else the record's name, as its contributor words them. A decision that still waits carries an amber bar, an unread card a
 * dot and a bold title, a settled decision is dimmed with a check, and an item that arrived after the list loaded
 * slides in. The menu button, which takes the time's place on hover and focus, and a right-click offer read / unread and delete.
 */
function ItemCard({
  entry,
  renderer,
  frame,
  selected,
  busy,
  fresh,
  onSelect,
  onOpen,
  onAction,
}: InboxItemCardProps & {
  readonly renderer: InboxEntryRenderer<never>;
  readonly frame: InboxFrameText;
}): ReactElement {
  const { t, language } = frame;
  const wording = renderer.useWording();
  const { item, notice } = entry;
  const { title, subject, sentence } = wording.text(entry);
  const detail = sentence ?? subject;
  const unread = !item.readAt;
  const settled = isSettled(entry);
  const waiting = kindOf(entry) === 'decision' && !settled;
  const actions = inboxActionsFor(entry);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key === 'Enter' && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      onOpen(entry);
    }
  }

  const menuItems = (
    Item: typeof DropdownMenuItem | typeof ContextMenuItem,
  ): ReactElement[] =>
    actions.map((action) => {
      const Icon = INBOX_ACTION_ICON[action];
      return (
        <Item
          key={action}
          disabled={busy}
          onClick={() => onAction(entry, action)}
        >
          <Icon />
          {actionLabel(t, action)}
        </Item>
      );
    });

  return (
    <ContextMenu>
      <ContextMenuTrigger
        data-inbox-item={item.id}
        data-selected={selected ? 'true' : undefined}
        className={cn(
          'group relative flex items-start gap-3 rounded-lg border border-transparent px-3 py-2 transition-[background-color,border-color,opacity] duration-200',
          selected ? 'border-border bg-card shadow-xs' : 'hover:bg-accent/60',
          settled && 'opacity-55',
          fresh &&
            'animate-in duration-200 fade-in slide-in-from-top-1 motion-reduce:animate-none',
        )}
      >
        <span
          aria-hidden='true'
          className={cn(
            'absolute top-2 bottom-2 left-0 w-0.5 rounded-full',
            selected
              ? 'bg-primary'
              : waiting
                ? 'bg-amber-500'
                : 'bg-transparent',
          )}
        />
        {/* As tall as the title's line, so the icon is centered on it. */}
        <span className='flex h-[1lh] shrink-0 items-center text-sm'>
          <InboxTypeIcon entry={entry} renderer={renderer} />
        </span>
        <Button
          variant='ghost'
          type='button'
          aria-current={selected ? 'true' : undefined}
          // Stretched over the whole card, so a click anywhere on it selects the item.
          className="block h-auto min-w-0 flex-1 cursor-pointer space-y-1 rounded-none border-0 bg-transparent p-0 text-left font-normal whitespace-normal hover:bg-transparent active:translate-y-0 after:absolute after:inset-0 after:rounded-lg after:content-[''] focus-visible:outline-none"
          onClick={() => onSelect(entry)}
          onKeyDown={onKeyDown}
        >
          <span className='flex items-center gap-3 text-sm'>
            <span
              className={cn(
                'flex min-w-0 flex-1 items-center gap-1.5 group-has-focus-visible:underline',
                unread ? 'font-semibold' : 'font-normal',
              )}
            >
              {unread ? (
                <span className='size-1.5 shrink-0 rounded-full bg-primary'>
                  <span className='sr-only'>
                    {t('inbox.unread', { defaultValue: 'Unread' })}
                  </span>
                </span>
              ) : null}
              <span className='truncate'>{title}</span>
            </span>
            <span className='flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground'>
              {notice?.subject?.label ? (
                <span className='font-mono'>{notice.subject.label}</span>
              ) : null}
              {notice && notice.count > 1 ? (
                <span className='tabular-nums'>
                  {t('inbox.count', {
                    count: notice.count,
                    defaultValue: '×{{count}}',
                  })}
                </span>
              ) : null}
              {settled ? (
                <span>{t('inbox.resolved', { defaultValue: 'Handled' })}</span>
              ) : null}
              {/* The latest notice's time: a merged item (×N) is sent anew, replacing the previous one. */}
              <time
                className='tabular-nums group-hover:opacity-0 group-has-[[data-inbox-menu]:focus-visible]:opacity-0 group-has-[[data-inbox-menu][data-popup-open]]:opacity-0'
                dateTime={item.createdAt}
                title={new Date(item.createdAt).toLocaleString(language)}
              >
                {relativeTime(item.createdAt, language)}
              </time>
            </span>
          </span>
          {detail ? (
            <span className='line-clamp-1 text-sm text-muted-foreground wrap-anywhere'>
              {detail}
            </span>
          ) : null}
        </Button>
        {/* Over the time, and out of the way of taps there while it is not shown. */}
        <span className='pointer-events-none absolute top-2 right-2 flex h-[1lh] items-center text-sm'>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon-xs'
                  disabled={busy}
                  data-inbox-menu=''
                  className='opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:opacity-100 disabled:opacity-0 disabled:group-hover:opacity-50 data-popup-open:pointer-events-auto data-popup-open:opacity-100'
                  aria-label={t('inbox.actionsFor', {
                    title,
                    defaultValue: 'Actions for {{title}}',
                  })}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-auto min-w-40'>
              <DropdownMenuGroup>
                {menuItems(DropdownMenuItem)}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuGroup>{menuItems(ContextMenuItem)}</ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
}
