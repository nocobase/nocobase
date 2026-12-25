import { getAvatarInitials } from '@nocobase/app-client';
import { isVisibleMailAttachment } from '../../shared/inline-images.js';
import { cn } from '../lib/utils.js';
import { MailAttachmentItem } from './mail-attachment-item.js';
import { MailScheduledStatus } from './mail-scheduled-status.js';
import {
  Archive,
  Check,
  CheckSquare2,
  ChevronDown,
  ChevronRight,
  Download,
  Forward,
  Inbox,
  Mail,
  MailOpen,
  MoreHorizontal,
  Paperclip,
  PenLine,
  Reply,
  Star,
  StickyNote,
  Tag,
  Trash2,
} from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import { MailMessageContent } from './mail-message-content.js';
import type { MailLabel, MailMessage } from '../mail-client.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import {
  mailAddressName,
  formatMailAddress,
  formatMailAddresses,
} from '../lib/mail-address.js';
import { Button, type ButtonProps } from './ui/button.js';
import { Checkbox } from './ui/checkbox.js';
import { MailLabelTag } from './mail-label-tag.js';
import { MailAccountDot } from './mail-account-dot.js';
import {
  isOwnMailAddress,
  type MailAccountMark,
} from '../lib/mail-account-mark.js';
import { parseInertHtml } from '../lib/mail-html-safety.js';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.js';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty.js';
import { Skeleton } from './ui/skeleton.js';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip.js';
import { Textarea } from './ui/textarea.js';

export interface MailConversationViewLabels {
  readonly attachmentCount: (count: number) => string;
  readonly conversation: (count: number) => string;
  readonly loadMore: string;
  readonly noSubject: string;
  readonly selectMessage: string;
  /** A second line under `selectMessage`, such as how to start. */
  readonly selectMessageHint?: string;
  readonly unknownSender: string;
  readonly labels: string;
  readonly addLabel?: string;
  readonly note: string;
  readonly editNote?: string;
  readonly notePlaceholder: string;
  readonly saveNote: string;
  readonly todo: string;
  readonly markTodo?: string;
  readonly cancelTodo?: string;
  readonly completeTodo?: string;
  readonly more?: string;
  readonly close?: string;
  readonly collapseMessage?: string;
  readonly expandMessage?: string;
}

export interface MailConversationViewProps {
  readonly labels: MailConversationViewLabels;
  readonly loading?: boolean;
  readonly messages: readonly MailMessage[];
  readonly nextCursor?: string;
  readonly onLoadMore: () => void;
  /** Receives a message whose body a retry downloaded, so the conversation shows its attachments and forwards it whole. */
  readonly onMessageLoaded?: (message: MailMessage) => void;
  readonly subject?: string;
  /** Offered under the empty state, such as a Compose button. */
  readonly emptyAction?: ReactNode;
  readonly availableLabels?: readonly MailLabel[];
  /** How each account is marked, by account id, as `mailAccountMarks()` makes them: an open message names its account. */
  readonly accountMarks?: ReadonlyMap<string, MailAccountMark>;
  /** The user's own addresses, in lowercase: a message from one of them names its account as the one it was sent from. */
  readonly ownAddresses?: ReadonlySet<string>;
  readonly actions?: {
    readonly archive?: (message: MailMessage) => void;
    readonly delete: (message: MailMessage) => void;
    readonly canDelete?: (message: MailMessage) => boolean;
    readonly deleteDisabledReason?: (
      message: MailMessage,
    ) => string | undefined;
    readonly downloadOriginal?: (message: MailMessage) => void;
    readonly canDownloadOriginal?: (message: MailMessage) => boolean;
    readonly downloadAttachment?: (
      message: MailMessage,
      attachment: MailMessage['attachments'][number],
    ) => void;
    readonly reply?: (message: MailMessage) => void;
    readonly forward?: (message: MailMessage) => void;
    readonly editDraft?: (message: MailMessage) => void;
    readonly cancelScheduled?: (message: MailMessage) => void;
    readonly toggleRead: (message: MailMessage) => void;
    readonly toggleStarred: (message: MailMessage) => void;
    readonly toggleTodo?: (message: MailMessage) => void;
    readonly saveNote?: (message: MailMessage, note: string) => void;
    readonly toggleLabel?: (
      message: MailMessage,
      labelId: string,
      assigned: boolean,
    ) => void;
  };
  readonly actionLabels?: {
    readonly archive: string;
    readonly delete: string;
    readonly download: string;
    readonly reply: string;
    readonly forward: string;
    readonly editDraft?: string;
    readonly markRead: string;
    readonly markUnread: string;
    readonly star: string;
    readonly unstar: string;
    readonly collapseMessage?: string;
    readonly expandMessage?: string;
  };
}

const CJK_TEXT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

export function MailConversationView({
  labels,
  loading = false,
  messages,
  nextCursor,
  onLoadMore,
  onMessageLoaded,
  subject,
  actions,
  actionLabels,
  availableLabels = [],
  emptyAction,
  accountMarks,
  ownAddresses,
}: MailConversationViewProps): ReactElement {
  const { t, i18n } = useTranslation(MAIL_PLUGIN_NS);
  const noteTriggerRef = useRef<HTMLButtonElement>(null);
  const [noteEditor, setNoteEditor] = useState<{
    readonly messageId: string;
    readonly value: string;
  }>();
  const noteMessage = messages.find(
    (message) => message.id === noteEditor?.messageId,
  );
  const editNoteLabel =
    labels.editNote ?? t('workspace.editNote', { defaultValue: 'Edit note' });
  const addLabelText =
    labels.addLabel ?? t('workspace.addLabel', { defaultValue: 'Add label' });
  const openNoteEditor = (
    message: MailMessage,
    trigger: HTMLButtonElement | null,
  ): void => {
    noteTriggerRef.current = trigger;
    setNoteEditor({ messageId: message.id, value: message.note ?? '' });
  };
  const conversationKey = JSON.stringify([
    subject,
    messages[0]?.accountId,
    messages[0]?.conversationId,
  ]);
  // Conversation pages are ordered oldest first; older pages are prepended. Only the newest message that is not a
  // draft opens at first, whatever has been read; the others show a one-line preview until expanded.
  const expandedFirstId = (
    [...messages].reverse().find((message) => !message.draft) ?? messages.at(-1)
  )?.id;
  const [collapseState, setCollapseState] = useState<{
    readonly conversationKey: string;
    readonly messages: ReadonlyMap<string, boolean>;
  }>(() => ({
    conversationKey,
    messages: new Map(
      messages.map((message) => [message.id, message.id !== expandedFirstId]),
    ),
  }));
  let messageCollapseStates = collapseState.messages;
  if (
    collapseState.conversationKey !== conversationKey ||
    messages.some((message) => !collapseState.messages.has(message.id))
  ) {
    // Keep what the reader opened or closed; a message seen for the first time follows the rule above.
    messageCollapseStates = new Map(
      messages.map((message) => [
        message.id,
        (collapseState.conversationKey === conversationKey
          ? collapseState.messages.get(message.id)
          : undefined) ?? message.id !== expandedFirstId,
      ]),
    );
    setCollapseState({ conversationKey, messages: messageCollapseStates });
  }
  const latestMessage = [...messages]
    .reverse()
    .find((message) => !message.draft);
  const canCollapse = messages.length > 1;
  const collapsedMessageIds = new Set(
    canCollapse
      ? messages
          .filter((message) => messageCollapseStates.get(message.id))
          .map((message) => message.id)
      : [],
  );

  if (messages.length === 0) {
    if (loading)
      return (
        <section
          aria-busy='true'
          className='h-full min-h-0 flex-1 overflow-hidden p-5'
          data-slot='mail-conversation-skeleton'
          role='status'
        >
          <span className='sr-only'>
            {t('workspace.loadingConversation', {
              defaultValue: 'Loading the conversation…',
            })}
          </span>
          <div aria-hidden='true' className='space-y-5'>
            <Skeleton className='h-6 w-2/3' />
            <div className='flex items-center gap-3'>
              <Skeleton className='size-9 shrink-0 rounded-full' />
              <div className='grid flex-1 gap-2'>
                <Skeleton className='h-3.5 w-1/3' />
                <Skeleton className='h-3 w-1/2' />
              </div>
            </div>
            <div className='space-y-2.5'>
              <Skeleton className='h-3 w-full' />
              <Skeleton className='h-3 w-11/12' />
              <Skeleton className='h-3 w-4/5' />
              <Skeleton className='h-3 w-2/3' />
            </div>
          </div>
        </section>
      );
    return (
      <section
        className='flex h-full min-h-0 flex-1 overflow-y-auto'
        data-slot='mail-conversation-empty'
      >
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <Inbox aria-hidden='true' />
            </EmptyMedia>
            <EmptyTitle>{labels.selectMessage}</EmptyTitle>
            {labels.selectMessageHint ? (
              <EmptyDescription>{labels.selectMessageHint}</EmptyDescription>
            ) : null}
          </EmptyHeader>
          {emptyAction ? <EmptyContent>{emptyAction}</EmptyContent> : null}
        </Empty>
      </section>
    );
  }

  return (
    <section
      aria-busy={loading}
      className='@container/conversation h-full min-h-0 flex-1 overflow-y-auto bg-card text-card-foreground'
    >
      <header className='flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 pt-5 pb-4'>
        <h2 className='min-w-0 font-heading text-lg leading-snug font-semibold tracking-tight wrap-anywhere'>
          {subject || labels.noSubject}
        </h2>
        {messages.length > 1 ? (
          <span className='shrink-0 text-xs text-muted-foreground'>
            {labels.conversation(messages.length)}
          </span>
        ) : null}
      </header>
      <div className='px-5 pb-5'>
        {nextCursor ? (
          <Button
            className='mb-4 w-full'
            disabled={loading}
            onClick={onLoadMore}
            variant='outline'
          >
            {labels.loadMore}
          </Button>
        ) : null}
        {messages.map((message) => {
          const visibleAttachments = message.attachments.filter(
            isVisibleMailAttachment,
          );
          const sender = mailAddressName(message.from);
          const initials = getAvatarInitials(sender, {
            cjk: Boolean(
              message.from?.name && sender !== message.from.address.trim(),
            ),
            fallback: sender.trim().charAt(0).toUpperCase() || '?',
          });
          const accountMark = accountMarks?.get(message.accountId);
          const messageLabels = availableLabels.filter((label) =>
            message.labelIds.includes(label.id),
          );
          const canEditLabels =
            availableLabels.length > 0 && Boolean(actions?.toggleLabel);
          return (
            <article
              className='py-4 first:pt-0 last:pb-0 [&+article]:border-t'
              key={message.id}
            >
              <MailScheduledStatus
                message={message}
                variant='banner'
                action={
                  message.scheduledSend &&
                  ['pending', 'failed'].includes(
                    message.scheduledSend.status,
                  ) &&
                  actions?.cancelScheduled ? (
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() => actions.cancelScheduled?.(message)}
                    >
                      {t('workspace.cancelScheduled', {
                        defaultValue: 'Cancel scheduled send',
                      })}
                    </Button>
                  ) : null
                }
              />
              <header className='relative isolate flex items-center gap-3'>
                {canCollapse ? (
                  <Button
                    aria-expanded={!collapsedMessageIds.has(message.id)}
                    aria-label={
                      collapsedMessageIds.has(message.id)
                        ? (actionLabels?.expandMessage ??
                          labels.expandMessage ??
                          'Expand message')
                        : (actionLabels?.collapseMessage ??
                          labels.collapseMessage ??
                          'Collapse message')
                    }
                    className='absolute -inset-2 z-0 block h-auto w-auto cursor-pointer border-0 p-0 hover:bg-muted/50 active:not-aria-[haspopup]:translate-y-0 aria-expanded:bg-transparent aria-expanded:hover:bg-muted/50'
                    onClick={() =>
                      setCollapseState((current) => {
                        const next = new Map(current.messages);
                        next.set(message.id, !next.get(message.id));
                        return { conversationKey, messages: next };
                      })
                    }
                    type='button'
                    variant='ghost'
                  />
                ) : null}
                {canCollapse ? (
                  <span className='pointer-events-none relative text-muted-foreground'>
                    {collapsedMessageIds.has(message.id) ? (
                      <ChevronRight aria-hidden='true' className='size-4' />
                    ) : (
                      <ChevronDown aria-hidden='true' className='size-4' />
                    )}
                  </span>
                ) : null}
                <span
                  className={cn(
                    'pointer-events-none relative grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary',
                    // Two CJK characters fill the circle at the size that suits Latin initials.
                    CJK_TEXT.test(initials) ? 'text-xs' : 'text-sm',
                  )}
                >
                  {initials}
                </span>
                <div className='pointer-events-none relative min-w-0 flex-1'>
                  <p
                    aria-label={t('workspace.senderLabel', {
                      defaultValue: 'From',
                    })}
                    title={
                      message.from ? formatMailAddress(message.from) : undefined
                    }
                    className='truncate text-sm font-medium'
                  >
                    {sender || labels.unknownSender}
                  </p>
                  {message.from?.address &&
                  message.from.address.trim() !== sender ? (
                    <p className='truncate text-xs text-muted-foreground'>
                      {message.from.address}
                    </p>
                  ) : null}
                </div>
                <div className='pointer-events-none relative flex max-w-2/3 shrink-0 flex-col items-end gap-1 @2xl/conversation:flex-row @2xl/conversation:items-center @2xl/conversation:gap-3'>
                  <time className='pointer-events-none relative max-w-full text-right text-xs text-muted-foreground'>
                    {formatFullDate(
                      message.receivedAt ?? message.sentAt,
                      i18n.language,
                    )}
                  </time>
                  {actions ? (
                    <div className='pointer-events-none relative flex max-w-full flex-wrap items-center justify-end gap-1 [&_button]:pointer-events-auto'>
                      {actionLabels ? (
                        <>
                          {message.draft &&
                          actions.editDraft &&
                          (!message.scheduledSend ||
                            (actions.cancelScheduled &&
                              ['pending', 'failed'].includes(
                                message.scheduledSend.status,
                              ))) ? (
                            <MessageActionButton
                              aria-label={
                                message.scheduledSend
                                  ? t('workspace.cancelScheduledEdit', {
                                      defaultValue: 'Cancel schedule and edit',
                                    })
                                  : actionLabels.editDraft
                              }
                              title={
                                message.scheduledSend
                                  ? t('workspace.cancelScheduledEdit', {
                                      defaultValue: 'Cancel schedule and edit',
                                    })
                                  : actionLabels.editDraft
                              }
                              size='icon-sm'
                              onClick={() => actions.editDraft?.(message)}
                              variant='ghost'
                            >
                              <PenLine aria-hidden='true' />
                            </MessageActionButton>
                          ) : null}
                          {!message.draft && actions.reply ? (
                            <MessageActionButton
                              aria-label={actionLabels.reply}
                              title={actionLabels.reply}
                              size='icon-sm'
                              onClick={() => actions.reply?.(message)}
                              variant='ghost'
                            >
                              <Reply aria-hidden='true' />
                            </MessageActionButton>
                          ) : null}
                          {!message.draft && actions.forward ? (
                            <MessageActionButton
                              aria-label={actionLabels.forward}
                              title={actionLabels.forward}
                              size='icon-sm'
                              onClick={() => actions.forward?.(message)}
                              variant='ghost'
                            >
                              <Forward aria-hidden='true' />
                            </MessageActionButton>
                          ) : null}
                          <MessageActionButton
                            aria-label={
                              message.starred
                                ? actionLabels.unstar
                                : actionLabels.star
                            }
                            title={
                              message.starred
                                ? actionLabels.unstar
                                : actionLabels.star
                            }
                            size='icon-sm'
                            onClick={() => actions.toggleStarred(message)}
                            variant='ghost'
                          >
                            <Star
                              aria-hidden='true'
                              className={
                                message.starred
                                  ? 'fill-amber-400 text-amber-500'
                                  : undefined
                              }
                            />
                          </MessageActionButton>
                        </>
                      ) : null}
                      {canEditLabels ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <MessageActionButton
                                aria-label={addLabelText}
                                title={addLabelText}
                                size='icon-sm'
                                variant='ghost'
                              />
                            }
                          >
                            <Tag aria-hidden='true' />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align='end'
                            aria-label={labels.labels}
                            className='max-h-64 w-64 max-w-(--available-width)'
                          >
                            {availableLabels.map((label) => (
                              <DropdownMenuCheckboxItem
                                key={label.id}
                                label={label.name}
                                checked={message.labelIds.includes(label.id)}
                                closeOnClick={false}
                                onCheckedChange={(assigned) =>
                                  actions?.toggleLabel?.(
                                    message,
                                    label.id,
                                    assigned,
                                  )
                                }
                              >
                                <MailLabelTag label={label} size='md' />
                              </DropdownMenuCheckboxItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                      <MessageMoreActions
                        actionLabels={actionLabels}
                        actions={actions}
                        availableLabels={availableLabels}
                        key={`${message.id}:${message.note ?? ''}`}
                        labels={labels}
                        message={message}
                        noteOpen={noteMessage?.id === message.id}
                        onEditNote={(trigger) =>
                          openNoteEditor(message, trigger)
                        }
                      />
                    </div>
                  ) : null}
                </div>
              </header>
              {!collapsedMessageIds.has(message.id) ? (
                <div className='mt-2 space-y-1 text-xs text-muted-foreground'>
                  {(
                    [
                      ['to', 'To', message.to],
                      ['cc', 'Cc', message.cc],
                      ['bcc', 'Bcc', message.bcc],
                    ] as const
                  ).map(([key, fallback, addresses]) => {
                    const value = formatMailAddresses(addresses);
                    const label = t(`workspace.${key}`, {
                      defaultValue: fallback,
                    });
                    return value ? (
                      <p key={key} aria-label={label} className='wrap-anywhere'>
                        {label}: {value}
                      </p>
                    ) : null;
                  })}
                  {accountMark ? (
                    <p
                      className='flex min-w-0 items-center gap-1.5'
                      data-slot='mail-message-account'
                    >
                      <span className='shrink-0'>
                        {message.draft ||
                        isOwnMailAddress(message.from, ownAddresses)
                          ? t('workspace.sentFromAccount', {
                              defaultValue: 'Sent from',
                            })
                          : t('workspace.receivedInAccount', {
                              defaultValue: 'Received in',
                            })}
                        :
                      </span>
                      <MailAccountDot mark={accountMark} />
                      <span
                        className='min-w-0 truncate'
                        title={accountMark.address}
                      >
                        {accountMark.displayName
                          ? `${accountMark.displayName} <${accountMark.address}>`
                          : accountMark.address}
                      </span>
                    </p>
                  ) : null}
                </div>
              ) : null}
              {collapsedMessageIds.has(message.id) ? (
                <p className='mt-3 truncate text-sm text-muted-foreground'>
                  {message.preview ??
                    message.text ??
                    (message.html ? plainMessageBody(message) : '')}
                </p>
              ) : null}
              {message.todo ||
              (!collapsedMessageIds.has(message.id) &&
                messageLabels.length > 0) ? (
                <div className='mt-3 flex flex-wrap items-center gap-1.5'>
                  {message.todo ? (
                    <label className='inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary has-disabled:cursor-default'>
                      <Checkbox
                        checked={false}
                        disabled={!actions?.toggleTodo}
                        aria-label={
                          labels.completeTodo ??
                          t('workspace.completeTodo', {
                            defaultValue: 'Mark as completed',
                          })
                        }
                        onCheckedChange={() => actions?.toggleTodo?.(message)}
                        className='size-3.5 accent-primary'
                      />
                      {labels.todo}
                    </label>
                  ) : null}
                  {!collapsedMessageIds.has(message.id)
                    ? messageLabels.map((label) => (
                        <MailLabelTag key={label.id} label={label} size='md' />
                      ))
                    : null}
                </div>
              ) : null}
              {message.note ? (
                <div className='mt-3 flex items-start gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm'>
                  <StickyNote
                    aria-hidden='true'
                    className='mt-0.5 size-4 shrink-0 text-muted-foreground'
                  />
                  <p
                    aria-label={labels.note}
                    className={
                      collapsedMessageIds.has(message.id)
                        ? 'min-w-0 flex-1 truncate'
                        : 'min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere'
                    }
                  >
                    {message.note}
                  </p>
                  {actions?.saveNote ? (
                    <MessageActionButton
                      aria-label={editNoteLabel}
                      title={editNoteLabel}
                      className='self-center text-muted-foreground'
                      size='icon-sm'
                      onClick={(event) =>
                        openNoteEditor(message, event.currentTarget)
                      }
                      variant='ghost'
                    >
                      <PenLine aria-hidden='true' />
                    </MessageActionButton>
                  ) : null}
                </div>
              ) : null}
              {!collapsedMessageIds.has(message.id) ? (
                <MessageBody
                  message={message}
                  onLoaded={onMessageLoaded}
                  title={message.subject || labels.noSubject}
                />
              ) : null}
              {!collapsedMessageIds.has(message.id) &&
              visibleAttachments.length > 0 ? (
                <div className='mt-4 border-t pt-3 text-xs text-muted-foreground'>
                  <div className='mb-2 flex items-center gap-2'>
                    <Paperclip aria-hidden='true' className='size-3.5' />
                    {labels.attachmentCount(visibleAttachments.length)}
                  </div>
                  <ul className='flex min-w-0 flex-wrap gap-2'>
                    {visibleAttachments.map((attachment) => (
                      <MailAttachmentItem
                        downloadLabel={
                          actionLabels
                            ? `${actionLabels.download} ${attachment.fileName}`
                            : undefined
                        }
                        fileName={attachment.fileName}
                        key={attachment.id}
                        onDownload={
                          actions?.downloadAttachment && actionLabels
                            ? () =>
                                actions.downloadAttachment?.(
                                  message,
                                  attachment,
                                )
                            : undefined
                        }
                        size={attachment.size}
                      />
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
      {latestMessage && actionLabels && (actions?.reply || actions?.forward) ? (
        <footer className='flex flex-wrap items-center gap-2 px-5 py-4'>
          {actions.reply ? (
            <Button
              aria-label={t('workspace.replyLatest', {
                defaultValue: 'Reply to latest message',
              })}
              disabled={loading}
              onClick={() => actions.reply?.(latestMessage)}
              type='button'
              variant='outline'
            >
              <Reply aria-hidden='true' />
              {actionLabels.reply}
            </Button>
          ) : null}
          {actions.forward ? (
            <Button
              aria-label={t('workspace.forwardLatest', {
                defaultValue: 'Forward latest message',
              })}
              disabled={loading}
              onClick={() => actions.forward?.(latestMessage)}
              type='button'
              variant='outline'
            >
              <Forward aria-hidden='true' />
              {actionLabels.forward}
            </Button>
          ) : null}
        </footer>
      ) : null}
      <Dialog
        open={Boolean(noteMessage)}
        onOpenChange={(open) => {
          if (!open) setNoteEditor(undefined);
        }}
      >
        <DialogContent finalFocus={noteTriggerRef} closeLabel={labels.close}>
          <DialogHeader>
            <DialogTitle>{labels.note}</DialogTitle>
          </DialogHeader>
          <Textarea
            aria-label={labels.note}
            autoFocus
            className='min-h-28'
            onChange={(event) => {
              const value = event.target.value;
              setNoteEditor((current) =>
                current ? { ...current, value } : current,
              );
            }}
            placeholder={labels.notePlaceholder}
            value={noteEditor?.value ?? ''}
          />
          <DialogFooter>
            <Button
              onClick={() => setNoteEditor(undefined)}
              type='button'
              variant='outline'
            >
              {t('workspace.cancel', { defaultValue: 'Cancel' })}
            </Button>
            <Button
              disabled={noteEditor?.value === (noteMessage?.note ?? '')}
              onClick={() => {
                if (noteMessage && noteEditor) {
                  actions?.saveNote?.(noteMessage, noteEditor.value);
                  setNoteEditor(undefined);
                }
              }}
              type='button'
            >
              {labels.saveNote}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function MessageActionButton({ title, ...props }: ButtonProps): ReactElement {
  return (
    <TooltipProvider delay={200}>
      <Tooltip>
        <TooltipTrigger render={<Button {...props} />} />
        <TooltipContent className='max-w-xs' side='bottom' sideOffset={4}>
          {title}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function MessageMoreActions({
  actionLabels,
  actions,
  availableLabels,
  labels,
  message,
  noteOpen,
  onEditNote,
}: {
  readonly actionLabels: MailConversationViewProps['actionLabels'];
  readonly actions: NonNullable<MailConversationViewProps['actions']>;
  readonly availableLabels: readonly MailLabel[];
  readonly labels: MailConversationViewLabels;
  readonly message: MailMessage;
  readonly noteOpen: boolean;
  readonly onEditNote: (trigger: HTMLButtonElement | null) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const moreButtonRef = useRef<HTMLButtonElement>(null);
  const deleteReasonId = useId();
  const deleteDisabledReason = actions.deleteDisabledReason?.(message);
  const [labelsOpen, setLabelsOpen] = useState(false);
  const assignedLabelCount = availableLabels.filter((label) =>
    message.labelIds.includes(label.id),
  ).length;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={moreButtonRef}
          render={
            <MessageActionButton
              aria-label={labels.more ?? 'More actions'}
              title={labels.more ?? 'More actions'}
              size='icon-sm'
              variant='ghost'
            />
          }
        >
          <MoreHorizontal aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='end'
          finalFocus={!(noteOpen || labelsOpen)}
          className='w-auto min-w-40'
        >
          {actions.saveNote ? (
            <DropdownMenuItem onClick={() => onEditNote(moreButtonRef.current)}>
              <StickyNote aria-hidden='true' />
              <span className='flex-1'>{labels.note}</span>
              {message.note ? (
                <Check aria-hidden='true' className='text-primary' />
              ) : null}
            </DropdownMenuItem>
          ) : null}
          {actions.toggleTodo ? (
            <DropdownMenuItem
              role='menuitemcheckbox'
              aria-checked={Boolean(message.todo)}
              onClick={() => actions.toggleTodo?.(message)}
            >
              <CheckSquare2 aria-hidden='true' />
              <span className='flex-1'>
                {message.todo
                  ? (labels.cancelTodo ??
                    t('workspace.cancelTodo', {
                      defaultValue: 'Remove to-do mark',
                    }))
                  : (labels.markTodo ??
                    t('workspace.markTodo', {
                      defaultValue: 'Mark as to do',
                    }))}
              </span>
              {message.todo ? (
                <Check aria-hidden='true' className='text-primary' />
              ) : null}
            </DropdownMenuItem>
          ) : null}
          {availableLabels.length > 0 && actions.toggleLabel ? (
            <DropdownMenuItem onClick={() => setLabelsOpen(true)}>
              <Tag aria-hidden='true' />
              <span className='flex-1'>{labels.labels}</span>
              {assignedLabelCount > 0 ? (
                <span className='text-xs text-muted-foreground'>
                  {assignedLabelCount}
                </span>
              ) : null}
            </DropdownMenuItem>
          ) : null}
          {actions.downloadOriginal &&
          actions.canDownloadOriginal?.(message) ? (
            <DropdownMenuItem
              onClick={() => actions.downloadOriginal?.(message)}
            >
              <Download aria-hidden='true' />
              {t('workspace.downloadOriginal')}
            </DropdownMenuItem>
          ) : null}
          {actionLabels ? (
            <>
              {actions.saveNote ||
              actions.toggleTodo ||
              (availableLabels.length > 0 && actions.toggleLabel) ? (
                <DropdownMenuSeparator />
              ) : null}
              <DropdownMenuItem onClick={() => actions.toggleRead(message)}>
                {message.read ? (
                  <Mail aria-hidden='true' />
                ) : (
                  <MailOpen aria-hidden='true' />
                )}
                {message.read ? actionLabels.markUnread : actionLabels.markRead}
              </DropdownMenuItem>
              {actions.archive ? (
                <DropdownMenuItem onClick={() => actions.archive?.(message)}>
                  <Archive aria-hidden='true' />
                  {actionLabels.archive}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                aria-describedby={
                  deleteDisabledReason ? deleteReasonId : undefined
                }
                disabled={
                  actions.canDelete ? !actions.canDelete(message) : false
                }
                onClick={() => actions.delete(message)}
                variant='destructive'
              >
                <Trash2 aria-hidden='true' />
                {actionLabels.delete}
              </DropdownMenuItem>
              {deleteDisabledReason ? (
                <p
                  className='max-w-64 px-1.5 py-1 text-xs text-muted-foreground'
                  role='status'
                  id={deleteReasonId}
                >
                  {deleteDisabledReason}
                </p>
              ) : null}
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={labelsOpen} onOpenChange={setLabelsOpen}>
        <DialogContent finalFocus={moreButtonRef} closeLabel={labels.close}>
          <DialogHeader>
            <DialogTitle>{labels.labels}</DialogTitle>
          </DialogHeader>
          <fieldset className='grid gap-2'>
            <legend className='sr-only'>{labels.labels}</legend>
            {availableLabels.map((label) => {
              const assigned = message.labelIds.includes(label.id);
              return (
                <label
                  className='flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted/50'
                  key={label.id}
                >
                  <Checkbox
                    checked={assigned}
                    onCheckedChange={(checked) =>
                      actions.toggleLabel?.(message, label.id, checked === true)
                    }
                  />
                  <MailLabelTag label={label} size='md' />
                </label>
              );
            })}
          </fieldset>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MessageBody({
  message,
  title,
  onLoaded,
}: {
  readonly message: MailMessage;
  readonly title: string;
  readonly onLoaded?: (message: MailMessage) => void;
}): ReactElement {
  return (
    <MailMessageContent message={message} onLoaded={onLoaded} title={title} />
  );
}

function plainMessageBody(message: MailMessage): string {
  if (message.text) return message.text;
  if (message.preview) return message.preview;
  if (!message.html) return '';
  if (typeof DOMParser === 'undefined') {
    return message.html
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const document = parseInertHtml(message.html);
  for (const element of document.querySelectorAll('style')) {
    element.remove();
  }
  return document.body.textContent?.trim() ?? '';
}

function formatFullDate(value?: string, locale?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
