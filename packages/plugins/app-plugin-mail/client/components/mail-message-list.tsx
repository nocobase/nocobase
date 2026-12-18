import { MailScheduledStatus } from './mail-scheduled-status.js';
import {
  Archive,
  CheckSquare2,
  Inbox,
  Mail,
  MailOpen,
  Paperclip,
  Star,
  StickyNote,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import type { MailLabel, MailMessageSummary } from '../mail-client.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { cn } from '../lib/utils.js';
import { formatMailListTime } from '../lib/mail-format.js';
import {
  groupMailMessageListRows,
  type MailMessageListRow,
} from '../../shared/message-rows.js';

export type { MailMessageListRow };
import {
  mailAddressName,
  formatMailAddress,
  formatMailAddresses,
} from '../lib/mail-address.js';
import { Button } from './ui/button.js';
import { Badge } from './ui/badge.js';
import { Checkbox } from './ui/checkbox.js';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from './ui/empty.js';
import { Skeleton } from './ui/skeleton.js';
import { MailLabelTag } from './mail-label-tag.js';

export interface MailMessageListLabels {
  readonly empty: string;
  readonly loading?: string;
  readonly messages?: string;
  readonly noSubject: string;
  readonly subjectCount?: (count: number) => string;
  readonly unknownSender: string;
  /** Names a row's checkbox, such as "Select Project update". */
  readonly select?: (subject: string) => string;
  readonly star?: string;
  readonly unstar?: string;
  readonly markRead?: string;
  readonly markUnread?: string;
  readonly archive?: string;
  readonly delete?: string;
}

/**
 * What a row offers on hover and focus; each receives the row with every matching message of its conversation. An action
 * that returns a promise disables the row's actions until it settles, so a second click sends no second request.
 */
export interface MailMessageListQuickActions {
  readonly toggleStarred?: (row: MailMessageListRow) => QuickActionResult;
  readonly toggleRead?: (row: MailMessageListRow) => QuickActionResult;
  /** Absent, or answering false, hides archiving for the row. */
  readonly archive?: (row: MailMessageListRow) => QuickActionResult;
  readonly canArchive?: (row: MailMessageListRow) => boolean;
  readonly delete?: (row: MailMessageListRow) => QuickActionResult;
  readonly canDelete?: (row: MailMessageListRow) => boolean;
}

// The quick actions cover the row's star and time wherever they show, which is on hover and focus unless the pointer
// is coarse; the static star and time hide under exactly that condition, so the row never shows two stars.
const QUICK_ACTIONS_COVER =
  'not-pointer-coarse:group-focus-within/row:invisible not-pointer-coarse:group-hover/row:invisible';

type QuickActionResult = void | Promise<unknown>;

export interface MailMessageListProps {
  /** Account addresses by id, shown on each row with `showAccount`. */
  readonly accountNames?: ReadonlyMap<string, string>;
  readonly availableLabels?: readonly MailLabel[];
  readonly labels: MailMessageListLabels;
  readonly loading?: boolean;
  /** One row per conversation or message outside one, as `listConversations()` answers them. */
  readonly rows?: readonly MailMessageListRow[];
  /**
   * @deprecated Pass `rows` from `listConversations()`. Messages, newest first, grouped into rows here; a conversation
   * split across pages of `listMessages()` shows on each of them.
   */
  readonly messages?: readonly MailMessageSummary[];
  readonly onSelect: (message: MailMessageSummary) => void;
  readonly selectedMessageId?: string;
  /** Shows the account each row belongs to, as in an all-accounts view. */
  readonly showAccount?: boolean;
  /** Keys of the rows checked for a batch action; with `onCheckedChange`, rows get a checkbox. */
  readonly checkedKeys?: ReadonlySet<string>;
  readonly onCheckedChange?: (
    row: MailMessageListRow,
    checked: boolean,
  ) => void;
  readonly quickActions?: MailMessageListQuickActions;
}

export function MailMessageList({
  accountNames,
  availableLabels = [],
  labels,
  loading = false,
  rows: givenRows,
  messages,
  onSelect,
  selectedMessageId,
  showAccount = false,
  checkedKeys,
  onCheckedChange,
  quickActions,
}: MailMessageListProps): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const rows = givenRows ?? groupMailMessageListRows(messages ?? []);
  const labelsById = new Map(availableLabels.map((label) => [label.id, label]));
  const selectable = Boolean(onCheckedChange);

  return (
    <section
      aria-busy={loading}
      aria-label={labels.messages ?? 'Messages'}
      className='h-full min-h-0 overflow-y-auto'
    >
      {loading && rows.length === 0 ? (
        <div role='status' className='space-y-4 p-4'>
          <span className='sr-only'>
            {labels.loading ?? 'Loading messages…'}
          </span>
          {[0, 1, 2, 3].map((row) => (
            <div key={row} aria-hidden='true' className='space-y-2'>
              <Skeleton className='h-4 w-2/3' />
              <Skeleton className='h-3 w-full' />
              <Skeleton className='h-3 w-4/5' />
            </div>
          ))}
        </div>
      ) : null}
      {rows.length === 0 && !loading ? (
        <Empty className='h-full'>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <Inbox aria-hidden='true' />
            </EmptyMedia>
            <EmptyTitle>{labels.empty}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : null}
      <div className='divide-y'>
        {rows.map((row) => {
          const { message, subjectCount } = row;
          const selected = selectedMessageId === message.id;
          const checked = checkedKeys?.has(row.key) ?? false;
          const sender = mailAddressName(message.from);
          const recipients = message.to
            .map(mailAddressName)
            .filter(Boolean)
            .join(', ');
          const accountName = showAccount
            ? accountNames?.get(message.accountId)
            : undefined;
          const messageLabels = message.labelIds
            .map((labelId) => labelsById.get(labelId))
            .filter((label): label is MailLabel => Boolean(label));
          const subject = message.subject || labels.noSubject;
          return (
            <div
              className={cn(
                'group/row relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/60',
                selected && 'bg-accent hover:bg-accent',
                checked && !selected && 'bg-muted/50',
              )}
              data-slot='mail-message-row'
              data-unread={message.read ? undefined : 'true'}
              key={row.key}
            >
              {/* The current conversation: a bar on the leading edge, apart from the unread dot beside the sender. */}
              {selected ? (
                <span
                  aria-hidden='true'
                  className='absolute inset-y-0 start-0 w-0.5 bg-primary'
                />
              ) : null}
              {selectable ? (
                <Checkbox
                  aria-label={labels.select?.(subject) ?? subject}
                  checked={checked}
                  className='relative z-10 mt-0.5'
                  onCheckedChange={(next) =>
                    onCheckedChange?.(row, next === true)
                  }
                />
              ) : null}
              <div className='min-w-0 flex-1'>
                <div className='flex items-center gap-2'>
                  <span
                    aria-label={
                      message.read
                        ? undefined
                        : t('workspace.unreadOnly', { defaultValue: 'Unread' })
                    }
                    role={message.read ? undefined : 'img'}
                    className={cn(
                      'size-2 shrink-0 rounded-full',
                      message.read ? 'bg-transparent' : 'bg-primary',
                    )}
                  />
                  <span
                    aria-label={t('workspace.senderLabel', {
                      defaultValue: 'From',
                    })}
                    title={
                      message.from ? formatMailAddress(message.from) : undefined
                    }
                    className={cn(
                      'min-w-0 flex-1 truncate text-sm',
                      message.read
                        ? 'text-foreground/90'
                        : 'font-semibold text-foreground',
                    )}
                  >
                    {sender || labels.unknownSender}
                  </span>
                  {message.starred ? (
                    <Star
                      aria-label={t('workspace.starredOnly', {
                        defaultValue: 'Starred',
                      })}
                      role='img'
                      className={cn(
                        'size-3.5 shrink-0 fill-amber-400 text-amber-500',
                        quickActions && QUICK_ACTIONS_COVER,
                      )}
                    />
                  ) : null}
                  <time
                    className={cn(
                      'shrink-0 text-xs tabular-nums',
                      message.read
                        ? 'text-muted-foreground'
                        : 'font-medium text-foreground',
                      quickActions && QUICK_ACTIONS_COVER,
                    )}
                    dateTime={message.receivedAt ?? message.sentAt}
                  >
                    {formatMailListTime(message.receivedAt ?? message.sentAt)}
                  </time>
                </div>
                <div className='ps-4'>
                  {recipients ? (
                    <p
                      aria-label={t('workspace.to', { defaultValue: 'To' })}
                      title={formatMailAddresses(message.to)}
                      className='mt-1 truncate text-xs text-muted-foreground'
                    >
                      {recipients}
                    </p>
                  ) : null}
                  <div className='mt-1 flex items-center gap-2'>
                    {/* The row's open control spans the whole row; the checkbox and quick actions sit above it. */}
                    <Button
                      aria-current={selected ? 'true' : undefined}
                      className={cn(
                        'block h-auto min-w-0 flex-1 cursor-pointer truncate rounded-none border-0 p-0 text-left text-foreground no-underline after:absolute after:inset-0 hover:no-underline focus-visible:ring-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset active:not-aria-[haspopup]:translate-none',
                        message.read && 'font-normal',
                      )}
                      data-slot='mail-message-row-open'
                      onClick={() => onSelect(message)}
                      type='button'
                      variant='link'
                    >
                      {subject}
                    </Button>
                    {subjectCount > 1 ? (
                      <Badge
                        variant='secondary'
                        aria-label={
                          labels.subjectCount?.(subjectCount) ??
                          t('workspace.conversation', {
                            count: subjectCount,
                            defaultValue: `${subjectCount} messages in this conversation`,
                          })
                        }
                      >
                        {subjectCount}
                      </Badge>
                    ) : null}
                    {message.hasAttachments ? (
                      <Paperclip
                        aria-label={t('workspace.hasAttachments', {
                          defaultValue: 'Has attachments',
                        })}
                        className='size-3.5 shrink-0 text-muted-foreground'
                      />
                    ) : null}
                    {message.note ? (
                      <StickyNote
                        aria-label={t('workspace.hasNote', {
                          defaultValue: 'Has note',
                        })}
                        className='size-3.5 shrink-0 text-muted-foreground'
                      />
                    ) : null}
                    {message.todo ? (
                      <CheckSquare2
                        aria-label={t('workspace.todo', {
                          defaultValue: 'To do',
                        })}
                        className='size-3.5 shrink-0 text-primary'
                      />
                    ) : null}
                  </div>
                  {messageLabels.length > 0 ? (
                    <div className='mt-2 flex min-w-0 flex-wrap gap-1.5'>
                      {messageLabels.map((label) => (
                        <MailLabelTag key={label.id} label={label} />
                      ))}
                    </div>
                  ) : null}
                  <MailScheduledStatus message={message} />
                  {message.preview ? (
                    <p className='mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground'>
                      {message.preview}
                    </p>
                  ) : null}
                  {accountName ? (
                    <p
                      aria-label={t('workspace.accountOfMessage', {
                        defaultValue: 'Account',
                      })}
                      className='mt-1 truncate text-xs text-muted-foreground'
                      data-slot='mail-message-row-account'
                      title={accountName}
                    >
                      {accountName}
                    </p>
                  ) : null}
                </div>
              </div>
              {quickActions ? (
                <RowQuickActions
                  actions={quickActions}
                  labels={labels}
                  row={row}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RowQuickActions({
  actions,
  labels,
  row,
}: {
  readonly actions: MailMessageListQuickActions;
  readonly labels: MailMessageListLabels;
  readonly row: MailMessageListRow;
}): ReactElement {
  const { message } = row;
  // Set synchronously, so a double click that lands before the next render is ignored too.
  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const start = (action: () => QuickActionResult): void => {
    if (runningRef.current) return;
    const result = action();
    if (!result) return;
    runningRef.current = true;
    setRunning(true);
    void result
      .catch(() => undefined)
      .finally(() => {
        runningRef.current = false;
        setRunning(false);
      });
  };
  const items: {
    readonly key: string;
    readonly icon: LucideIcon;
    readonly label: string;
    readonly run: () => QuickActionResult;
    readonly filled?: boolean;
    readonly danger?: boolean;
  }[] = [];
  if (actions.toggleStarred)
    items.push({
      key: 'star',
      icon: Star,
      label: message.starred
        ? (labels.unstar ?? 'Remove star')
        : (labels.star ?? 'Star'),
      filled: message.starred,
      run: () => actions.toggleStarred?.(row),
    });
  if (actions.toggleRead)
    items.push({
      key: 'read',
      icon: message.read ? Mail : MailOpen,
      label: message.read
        ? (labels.markUnread ?? 'Mark unread')
        : (labels.markRead ?? 'Mark read'),
      run: () => actions.toggleRead?.(row),
    });
  if (actions.archive && (actions.canArchive?.(row) ?? true))
    items.push({
      key: 'archive',
      icon: Archive,
      label: labels.archive ?? 'Archive',
      run: () => actions.archive?.(row),
    });
  if (actions.delete && (actions.canDelete?.(row) ?? true))
    items.push({
      key: 'delete',
      icon: Trash2,
      label: labels.delete ?? 'Delete',
      danger: true,
      run: () => actions.delete?.(row),
    });
  return (
    <div
      className='absolute end-3 top-2 z-10 flex items-center gap-0.5 rounded-lg border bg-background p-0.5 opacity-0 shadow-sm transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:hidden'
      aria-busy={running || undefined}
      data-slot='mail-message-row-actions'
    >
      {items.map(({ key, icon: Icon, label, run, filled, danger }) => (
        <Button
          aria-label={label}
          className={cn(
            'text-muted-foreground',
            danger && 'hover:text-destructive',
            filled && 'text-amber-500',
          )}
          disabled={running}
          key={key}
          onClick={() => start(run)}
          size='icon-sm'
          title={label}
          type='button'
          variant='ghost'
        >
          <Icon aria-hidden='true' fill={filled ? 'currentColor' : 'none'} />
        </Button>
      ))}
    </div>
  );
}
