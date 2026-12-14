import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDownLeft,
  ArrowUpRight,
  AtSign,
  ChevronLeft,
  ChevronRight,
  Download,
  Paperclip,
  Search,
  Star,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useMemo,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { MailConfirmDialog } from '../components/mail-confirm-dialog.js';
import { MailMessageContent } from '../components/mail-message-content.js';
import { MailLogPagination } from '../components/mail-log-tables.js';
import type { MailTeamState } from '../hooks/use-mail-team.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { Checkbox } from '../components/ui/checkbox.js';
import { FieldError } from '../components/ui/field.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../components/ui/input-group.js';
import { MailSelect } from '../components/mail-select.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import {
  mailErrorMessage,
  type MailAddress,
  type MailFolder,
  type MailManagementMessageAction,
  type MailMessage,
  type MailMessageSummary,
  type MailTeamAccountView,
} from '../mail-client.js';
import { formatBytes } from '../lib/mail-composer-state.js';
import { getMailFolderDisplayName } from '../lib/mail-folders.js';
import { formatMailDateTime, formatMailListTime } from '../lib/mail-format.js';
import { saveMailDownload } from '../lib/mail-save-download.js';
import { cn } from '../lib/utils.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { useMailClient } from '../runtime.js';

const BATCH_ACTIONS: readonly MailManagementMessageAction[] = [
  'markRead',
  'markUnread',
  'star',
  'unstar',
  'archive',
];

type Translate = ReturnType<typeof useTranslation>['t'];

/**
 * Renders Team mail with the caller's state. Opening a message leaves its read status
 * unchanged. Batch actions require the Team mail process permission.
 */
export function MailTeamView({
  t,
  state,
  headerActions,
}: {
  readonly t: Translate;
  readonly state: MailTeamState;
  readonly headerActions?: ReactNode;
}): ReactElement {
  const {
    canProcess,
    memberAccounts,
    members,
    accountId,
    userId,
    setUserId,
    setAccountId,
    participantInput,
    setParticipantInput,
    participantInvalid,
    queryInput,
    setQueryInput,
    readState,
    setReadState,
    starredOnly,
    setStarredOnly,
    folder,
    setFolder,
    filtered,
    resetFilters,
    busy,
    selected,
    apply,
    pending,
    confirm,
    cancel,
    error,
    messages,
    notice,
    allSelected,
    setSelected,
    key,
    accountById,
    open,
    setOpen,
  } = state;
  const participantId = useId();
  const noMatches = t('pages.settings.noMatches', {
    defaultValue: 'No matches',
  });
  const toggle = (message: MailMessageSummary, checked: boolean): void =>
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(key(message));
      else next.delete(key(message));
      return next;
    });
  const openIndex = open
    ? messages.items.findIndex((message) => key(message) === key(open))
    : -1;
  const rowProps = (message: MailMessageSummary) => ({
    'data-slot': 'mail-team-row',
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (
        event.target instanceof Element &&
        event.target.closest('[data-slot="checkbox"], button, a, label')
      )
        return;
      setOpen(message);
    },
  });

  return (
    <PageContainer>
      <PageHeader
        actions={headerActions}
        title={t('pages.team.title', { defaultValue: 'Team mail' })}
        description={t('pages.team.description', {
          defaultValue:
            'Read the mail members have synchronized, for handovers and compliance checks. Opening a message does not mark it read and you cannot reply.',
        })}
      />
      <Card className='gap-0 overflow-hidden py-0'>
        <div
          className='flex flex-wrap items-start gap-2 border-b px-4 py-3'
          data-slot='mail-team-filters'
        >
          <MailSelect
            aria-label={t('pages.member', { defaultValue: 'Member' })}
            className='w-full sm:w-44'
            searchable
            emptyText={noMatches}
            onValueChange={(next) => {
              setUserId(next);
              setAccountId('');
            }}
            options={[
              {
                value: '',
                label: t('pages.allMembers', { defaultValue: 'All members' }),
              },
              ...members.map(([id, name]) => ({ value: id, label: name })),
            ]}
            value={userId}
          />
          <MailSelect
            aria-label={t('pages.team.account', { defaultValue: 'Account' })}
            className='w-full sm:w-52'
            searchable
            emptyText={noMatches}
            onValueChange={setAccountId}
            options={[
              {
                value: '',
                label: t('pages.team.allAccounts', {
                  defaultValue: 'All accounts',
                }),
              },
              ...memberAccounts.map((account) => ({
                value: account.id,
                label: account.address,
              })),
            ]}
            value={accountId}
          />
          <div className='grid w-full gap-1 sm:w-56'>
            <InputGroup className='h-9'>
              <InputGroupAddon>
                <AtSign aria-hidden='true' />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={t('pages.team.participant', {
                  defaultValue: 'Address or @domain',
                })}
                aria-invalid={participantInvalid}
                aria-errormessage={
                  participantInvalid ? `${participantId}-error` : undefined
                }
                onChange={(event) => setParticipantInput(event.target.value)}
                placeholder={t('pages.team.participant', {
                  defaultValue: 'Address or @domain',
                })}
                value={participantInput}
              />
            </InputGroup>
            {participantInvalid ? (
              <FieldError id={`${participantId}-error`} className='text-xs'>
                {t('pages.team.participantInvalid', {
                  defaultValue:
                    'Enter a full email address or @domain. The list is not filtered until it is valid.',
                })}
              </FieldError>
            ) : null}
          </div>
          <InputGroup className='h-9 w-full sm:w-52'>
            <InputGroupAddon>
              <Search aria-hidden='true' />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={t('pages.team.keyword', {
                defaultValue: 'Subject keyword',
              })}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder={t('pages.team.keyword', {
                defaultValue: 'Subject keyword',
              })}
              value={queryInput}
            />
            {queryInput ? (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  aria-label={t('pages.settings.clearSearch', {
                    defaultValue: 'Clear search',
                  })}
                  onClick={() => setQueryInput('')}
                  size='icon-xs'
                >
                  <X aria-hidden='true' />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          <MailSelect
            aria-label={t('pages.team.readState', {
              defaultValue: 'Read status',
            })}
            className='w-full sm:w-36'
            onValueChange={(next) =>
              setReadState(next === 'unread' || next === 'read' ? next : '')
            }
            options={[
              {
                value: '',
                label: t('pages.team.anyReadState', {
                  defaultValue: 'Read and unread',
                }),
              },
              {
                value: 'unread',
                label: t('pages.team.unread', { defaultValue: 'Unread' }),
              },
              {
                value: 'read',
                label: t('pages.team.read', { defaultValue: 'Read' }),
              },
            ]}
            value={readState}
          />
          <MailSelect
            aria-label={t('pages.team.folder', { defaultValue: 'Folder' })}
            className='w-full sm:w-36'
            onValueChange={(next) =>
              setFolder(next === 'inbox' || next === 'sent' ? next : '')
            }
            options={[
              {
                value: '',
                label: t('pages.team.anyFolder', {
                  defaultValue: 'All folders',
                }),
              },
              {
                value: 'inbox',
                label: t('workspace.defaultFolders.inbox', {
                  defaultValue: 'Inbox',
                }),
              },
              {
                value: 'sent',
                label: t('workspace.defaultFolders.sent', {
                  defaultValue: 'Sent',
                }),
              },
            ]}
            value={folder}
          />
          <label className='flex h-9 items-center gap-2 rounded-md border px-3 text-sm'>
            <Checkbox
              checked={starredOnly}
              onCheckedChange={(checked) => setStarredOnly(checked)}
            />
            {t('pages.team.starredOnly', { defaultValue: 'Starred only' })}
          </label>
          {filtered ? (
            <Button className='h-9' onClick={resetFilters} variant='ghost'>
              {t('pages.team.resetFilters', { defaultValue: 'Reset filters' })}
            </Button>
          ) : null}
        </div>
        {canProcess && selected.size > 0 ? (
          <div
            className='flex flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-2'
            data-slot='mail-team-batch-actions'
            role='toolbar'
            aria-label={t('pages.team.batchActions', {
              defaultValue: 'Actions for selected messages',
            })}
          >
            <span
              aria-live='polite'
              className='me-auto text-sm font-medium tabular-nums'
            >
              {t('pages.team.selectedCount', {
                count: selected.size,
                defaultValue: '{{count}} selected',
              })}
            </span>
            {BATCH_ACTIONS.map((action) => (
              <Button
                disabled={busy}
                key={action}
                onClick={() => apply(action)}
                size='sm'
                variant='outline'
              >
                {t(`pages.team.actions.${action}`, { defaultValue: action })}
              </Button>
            ))}
            <Button
              disabled={busy}
              onClick={() => setSelected(new Set())}
              size='sm'
              variant='ghost'
            >
              {t('pages.team.clearSelection', {
                defaultValue: 'Clear selection',
              })}
            </Button>
          </div>
        ) : null}
        {error || messages.error ? (
          <p className='px-4 pt-3 text-sm text-destructive' role='alert'>
            {error ?? messages.error}
          </p>
        ) : null}
        {notice ? (
          <p className='px-4 pt-3 text-sm text-muted-foreground' role='status'>
            {notice}
          </p>
        ) : null}
        {messages.items.length === 0 ? (
          <p
            className='px-4 py-10 text-center text-sm text-muted-foreground'
            role={messages.loading ? 'status' : undefined}
          >
            {messages.loading
              ? t('pages.loading', { defaultValue: 'Loading…' })
              : t('pages.team.empty', {
                  defaultValue: 'No synchronized mail matches.',
                })}
          </p>
        ) : (
          <>
            <table
              className='hidden w-full table-fixed text-left text-sm md:table'
              data-slot='mail-team-table'
            >
              <thead className='border-b bg-muted/30 text-xs text-muted-foreground'>
                <tr>
                  {canProcess ? (
                    <th className='w-10 px-4 py-3'>
                      <Checkbox
                        aria-label={t('pages.team.selectAll', {
                          defaultValue: 'Select all on this page',
                        })}
                        checked={allSelected}
                        indeterminate={!allSelected && selected.size > 0}
                        onCheckedChange={(checked) =>
                          setSelected(
                            checked
                              ? new Set(messages.items.map(key))
                              : new Set(),
                          )
                        }
                      />
                    </th>
                  ) : null}
                  <th className='w-32 px-4 py-3 font-medium'>
                    {t('pages.logs.time', { defaultValue: 'Time' })}
                  </th>
                  <th className='w-1/5 px-4 py-3 font-medium'>
                    {t('pages.team.memberAccount', {
                      defaultValue: 'Member · account',
                    })}
                  </th>
                  <th className='w-1/5 px-4 py-3 font-medium'>
                    {t('pages.team.counterpart', { defaultValue: 'With' })}
                  </th>
                  <th className='px-4 py-3 font-medium'>
                    {t('pages.logs.subject', { defaultValue: 'Subject' })}
                  </th>
                </tr>
              </thead>
              <tbody className='divide-y'>
                {messages.items.map((message) => {
                  const account = accountById.get(message.accountId);
                  return (
                    <tr
                      {...rowProps(message)}
                      className={cn(
                        'cursor-pointer align-top transition-colors hover:bg-muted/40',
                        open && key(open) === key(message) && 'bg-muted/60',
                      )}
                      key={key(message)}
                    >
                      {canProcess ? (
                        <td className='px-4 py-3'>
                          <Checkbox
                            aria-label={message.subject}
                            checked={selected.has(key(message))}
                            onCheckedChange={(checked) =>
                              toggle(message, checked)
                            }
                          />
                        </td>
                      ) : null}
                      <td
                        className='px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums'
                        title={formatMailDateTime(
                          message.receivedAt ?? message.sentAt,
                        )}
                      >
                        {formatMailListTime(
                          message.receivedAt ?? message.sentAt,
                        )}
                      </td>
                      <td className='px-4 py-3'>
                        <p className='truncate font-medium'>
                          {account?.ownerName ?? account?.userId ?? '—'}
                        </p>
                        <p className='truncate text-xs text-muted-foreground'>
                          {account?.address}
                        </p>
                      </td>
                      <td className='px-4 py-3 text-muted-foreground'>
                        <TeamCounterpart
                          account={account}
                          message={message}
                          t={t}
                        />
                      </td>
                      <td className='px-4 py-3'>
                        <TeamSubject
                          message={message}
                          onOpen={() => setOpen(message)}
                          t={t}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <ul className='divide-y md:hidden' data-slot='mail-team-cards'>
              {messages.items.map((message) => {
                const account = accountById.get(message.accountId);
                return (
                  <li
                    {...rowProps(message)}
                    className={cn(
                      'flex cursor-pointer gap-3 px-4 py-3 transition-colors hover:bg-muted/40',
                      open && key(open) === key(message) && 'bg-muted/60',
                    )}
                    key={key(message)}
                  >
                    {canProcess ? (
                      <Checkbox
                        aria-label={message.subject}
                        className='mt-0.5'
                        checked={selected.has(key(message))}
                        onCheckedChange={(checked) => toggle(message, checked)}
                      />
                    ) : null}
                    <div className='grid min-w-0 flex-1 gap-1'>
                      <div className='flex min-w-0 items-center gap-2 text-xs text-muted-foreground'>
                        <span className='min-w-0 truncate'>
                          {account?.ownerName ?? account?.userId ?? '—'} ·{' '}
                          {account?.address}
                        </span>
                        <span className='ms-auto shrink-0 tabular-nums'>
                          {formatMailListTime(
                            message.receivedAt ?? message.sentAt,
                          )}
                        </span>
                      </div>
                      <div className='text-sm text-muted-foreground'>
                        <TeamCounterpart
                          account={account}
                          message={message}
                          t={t}
                        />
                      </div>
                      <TeamSubject
                        message={message}
                        onOpen={() => setOpen(message)}
                        t={t}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <MailLogPagination
          loading={messages.loading}
          onPageChange={(page) => {
            setSelected(new Set());
            messages.setPage(page);
          }}
          onPageSizeChange={messages.setPageSize}
          page={messages.page}
          pageSize={messages.pageSize}
          total={messages.total}
        />
      </Card>
      <TeamMessageSheet
        account={open ? accountById.get(open.accountId) : undefined}
        message={open}
        onClose={() => setOpen(undefined)}
        onPrevious={
          openIndex > 0
            ? () => setOpen(messages.items[openIndex - 1])
            : undefined
        }
        onNext={
          openIndex >= 0 && openIndex < messages.items.length - 1
            ? () => setOpen(messages.items[openIndex + 1])
            : undefined
        }
        position={
          openIndex >= 0
            ? t('pages.team.position', {
                index: openIndex + 1,
                total: messages.items.length,
                defaultValue: '{{index}} of {{total}}',
              })
            : undefined
        }
      />
      <MailConfirmDialog
        open={Boolean(pending)}
        title={
          pending === 'archive'
            ? t('pages.team.confirmArchive', {
                count: selected.size,
                defaultValue: 'Archive {{count}} messages?',
              })
            : t('pages.team.confirmMarkRead', {
                count: selected.size,
                defaultValue: 'Mark {{count}} messages as read?',
              })
        }
        description={t('pages.team.confirmDescription', {
          defaultValue:
            'This changes the members’ own mailboxes, and their mail providers on the next synchronization.',
        })}
        confirmLabel={
          pending
            ? t(`pages.team.actions.${pending}`, { defaultValue: pending })
            : ''
        }
        cancelLabel={t('pages.team.cancel', { defaultValue: 'Cancel' })}
        busy={busy}
        onConfirm={confirm}
        onCancel={cancel}
      />
    </PageContainer>
  );
}

/** Whom a member's message is with, and which way it went. */
function TeamCounterpart({
  account,
  message,
  t,
}: {
  readonly account?: MailTeamAccountView;
  readonly message: MailMessageSummary;
  readonly t: Translate;
}): ReactElement {
  const sent = Boolean(
    account &&
    message.from?.address.toLowerCase() === account.address.toLowerCase(),
  );
  const counterpart = sent ? message.to[0] : message.from;
  const label = sent
    ? t('pages.team.sent', { defaultValue: 'Sent' })
    : t('pages.team.received', { defaultValue: 'Received' });
  const Icon = sent ? ArrowUpRight : ArrowDownLeft;
  return (
    <span className='flex min-w-0 items-center gap-1.5'>
      <Icon
        aria-label={label}
        role='img'
        className={cn(
          'size-3.5 shrink-0',
          sent
            ? 'text-sky-600 dark:text-sky-400'
            : 'text-emerald-600 dark:text-emerald-400',
        )}
      />
      <span className='truncate' title={counterpart?.address}>
        {counterpart ? formatAddress(counterpart) : '—'}
      </span>
    </span>
  );
}

/** A message's subject, status and one line of its text; the subject opens the message. */
function TeamSubject({
  message,
  onOpen,
  t,
}: {
  readonly message: MailMessageSummary;
  readonly onOpen: () => void;
  readonly t: Translate;
}): ReactElement {
  return (
    <div className='grid min-w-0 gap-0.5'>
      <div className='flex min-w-0 items-center gap-1.5'>
        {message.read ? null : (
          <span
            aria-label={t('workspace.unreadOnly', { defaultValue: 'Unread' })}
            role='img'
            className='size-2 shrink-0 rounded-full bg-primary'
          />
        )}
        <button
          className={cn(
            'min-w-0 truncate text-start hover:underline focus-visible:underline focus-visible:outline-none',
            message.read ? 'font-medium' : 'font-semibold',
          )}
          data-slot='mail-team-open'
          onClick={onOpen}
          type='button'
        >
          {message.subject ||
            t('workspace.noSubject', { defaultValue: '(no subject)' })}
        </button>
        {message.hasAttachments ? (
          <Paperclip
            aria-label={t('pages.team.hasAttachments', {
              defaultValue: 'Has attachments',
            })}
            role='img'
            className='size-3.5 shrink-0 text-muted-foreground'
          />
        ) : null}
        {message.starred ? (
          <Star
            aria-label={t('workspace.starredOnly', { defaultValue: 'Starred' })}
            role='img'
            className='size-3.5 shrink-0 fill-amber-400 text-amber-500'
          />
        ) : null}
      </div>
      {message.preview ? (
        <p className='truncate text-xs text-muted-foreground'>
          {message.preview}
        </p>
      ) : null}
    </div>
  );
}

function formatAddress(address: MailAddress): string {
  return address.name
    ? `${address.name} <${address.address}>`
    : address.address;
}

/** A member's message, read only: loading it does not mark it read. */
function TeamMessageSheet({
  account,
  message,
  onClose,
  onPrevious,
  onNext,
  position,
}: {
  readonly account?: MailTeamAccountView;
  readonly message?: MailMessageSummary;
  readonly onClose: () => void;
  readonly onPrevious?: () => void;
  readonly onNext?: () => void;
  readonly position?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const [loaded, setLoaded] = useState<{
    readonly message: MailMessageSummary;
    readonly detail?: MailMessage;
    readonly error?: string;
  }>();
  const [folders, setFolders] = useState<{
    readonly accountId: string;
    readonly folders: readonly MailFolder[];
  }>();
  // Keyed by message, so moving to another message leaves its error behind.
  const [downloadError, setDownloadError] = useState<{
    readonly messageId: string;
    readonly text: string;
  }>();
  useEffect(() => {
    if (!message) return;
    let active = true;
    void mail.getManagedMessage(message.accountId, message.id).then(
      (detail) => {
        if (active) setLoaded({ message, detail });
      },
      (cause: unknown) => {
        if (active)
          setLoaded({
            message,
            error: mailErrorMessage(
              cause,
              t('errors.messageNotFound', {
                defaultValue: 'Mail message was not found.',
              }),
            ),
          });
      },
    );
    return () => {
      active = false;
    };
  }, [mail, message, t]);
  const folderAccountId = message?.accountId;
  useEffect(() => {
    if (!folderAccountId || folders?.accountId === folderAccountId) return;
    let active = true;
    void mail.listManagedFolders(folderAccountId).then(
      (next) => {
        if (active) setFolders({ accountId: folderAccountId, folders: next });
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [folderAccountId, folders?.accountId, mail]);
  const folderNames = useMemo(
    () => ({
      inbox: t('workspace.defaultFolders.inbox', { defaultValue: 'Inbox' }),
      sent: t('workspace.defaultFolders.sent', { defaultValue: 'Sent' }),
      drafts: t('workspace.defaultFolders.drafts', { defaultValue: 'Drafts' }),
      trash: t('workspace.defaultFolders.trash', { defaultValue: 'Trash' }),
      junk: t('workspace.defaultFolders.junk', { defaultValue: 'Spam' }),
      archive: t('workspace.defaultFolders.archive', {
        defaultValue: 'Archive',
      }),
    }),
    [t],
  );
  const systemFolderNames = useMemo(
    () => ({
      allMail: t('workspace.systemFolders.allMail', {
        defaultValue: 'All Mail',
      }),
      chat: t('workspace.systemFolders.chat', { defaultValue: 'Chats' }),
      important: t('workspace.systemFolders.important', {
        defaultValue: 'Important',
      }),
      starred: t('workspace.systemFolders.starred', {
        defaultValue: 'Starred',
      }),
      unread: t('workspace.systemFolders.unread', { defaultValue: 'Unread' }),
      personal: t('workspace.systemFolders.personal', {
        defaultValue: 'Personal',
      }),
      social: t('workspace.systemFolders.social', { defaultValue: 'Social' }),
      promotions: t('workspace.systemFolders.promotions', {
        defaultValue: 'Promotions',
      }),
      updates: t('workspace.systemFolders.updates', {
        defaultValue: 'Updates',
      }),
      forums: t('workspace.systemFolders.forums', { defaultValue: 'Forums' }),
    }),
    [t],
  );
  const current = loaded?.message === message ? loaded : undefined;
  const detail = current?.detail;
  const error = current?.error;
  const folderLabel =
    detail && folders?.accountId === detail.accountId
      ? detail.folderIds
          .map((id) =>
            folders.folders.find((folder) => folder.providerFolderId === id),
          )
          .filter((folder): folder is MailFolder => Boolean(folder))
          .map((folder) =>
            getMailFolderDisplayName(folder, folderNames, systemFolderNames),
          )
          .join(', ')
      : '';
  const attachments = (detail?.attachments ?? []).filter(
    (attachment) => !attachment.inline,
  );
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, iframe')
    )
      return;
    if (event.key === 'ArrowLeft' && onPrevious) onPrevious();
    if (event.key === 'ArrowRight' && onNext) onNext();
  };
  return (
    <Sheet
      open={Boolean(message)}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        className='overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-3xl'
        closeLabel={t('dev.closePanel', { defaultValue: 'Close' })}
        side='right'
        onKeyDown={onKeyDown}
      >
        <SheetHeader className='gap-3 border-b pr-14'>
          <div className='flex items-center gap-1 text-xs text-muted-foreground'>
            <Button
              aria-label={t('pages.team.previousMessage', {
                defaultValue: 'Previous message',
              })}
              disabled={!onPrevious}
              onClick={onPrevious}
              size='icon-sm'
              variant='outline'
            >
              <ChevronLeft aria-hidden='true' />
            </Button>
            <Button
              aria-label={t('pages.team.nextMessage', {
                defaultValue: 'Next message',
              })}
              disabled={!onNext}
              onClick={onNext}
              size='icon-sm'
              variant='outline'
            >
              <ChevronRight aria-hidden='true' />
            </Button>
            {position ? (
              <span className='ms-1 tabular-nums'>{position}</span>
            ) : null}
          </div>
          <SheetTitle>
            {message?.subject ||
              t('workspace.noSubject', { defaultValue: '(no subject)' })}
          </SheetTitle>
          <SheetDescription>
            {t('pages.team.readOnly', {
              defaultValue: 'Read only. Opening it does not mark it read.',
            })}
          </SheetDescription>
          {detail ? (
            <dl
              className='grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm'
              data-slot='mail-team-details'
            >
              <TeamDetail
                label={t('pages.team.from', { defaultValue: 'From' })}
              >
                {detail.from ? formatAddress(detail.from) : '—'}
              </TeamDetail>
              <TeamDetail label={t('pages.team.to', { defaultValue: 'To' })}>
                {detail.to.map(formatAddress).join(', ') || '—'}
              </TeamDetail>
              {detail.cc.length > 0 ? (
                <TeamDetail label={t('pages.team.cc', { defaultValue: 'Cc' })}>
                  {detail.cc.map(formatAddress).join(', ')}
                </TeamDetail>
              ) : null}
              <TeamDetail
                label={t('pages.team.account', { defaultValue: 'Account' })}
              >
                {account
                  ? `${account.ownerName ?? account.userId} · ${account.address}`
                  : '—'}
              </TeamDetail>
              <TeamDetail
                label={t('pages.team.folder', { defaultValue: 'Folder' })}
              >
                {folderLabel || '—'}
              </TeamDetail>
              <TeamDetail
                label={t('pages.logs.time', { defaultValue: 'Time' })}
              >
                {formatMailDateTime(detail.receivedAt ?? detail.sentAt)}
              </TeamDetail>
            </dl>
          ) : null}
        </SheetHeader>
        <div className='grid gap-4 p-4'>
          {error ? (
            <p className='text-sm text-destructive' role='alert'>
              {error}
            </p>
          ) : detail ? (
            <>
              <MailMessageContent
                canRetry={false}
                message={detail}
                title={detail.subject}
              />
              {attachments.length > 0 ? (
                <section
                  className='grid gap-2 border-t pt-3'
                  data-slot='mail-team-attachments'
                >
                  <h3 className='flex items-center gap-2 text-xs font-medium text-muted-foreground'>
                    <Paperclip aria-hidden='true' className='size-3.5' />
                    {t('pages.team.attachments', {
                      count: attachments.length,
                      defaultValue: 'Attachments ({{count}})',
                    })}
                  </h3>
                  <div className='flex flex-wrap gap-2'>
                    {attachments.map((attachment) => (
                      <Button
                        aria-label={t('pages.team.download', {
                          name: attachment.fileName,
                          defaultValue: 'Download {{name}}',
                        })}
                        className='h-auto max-w-full justify-start gap-2 px-3 py-2'
                        key={attachment.id}
                        onClick={() => {
                          void mail
                            .downloadManagedAttachment(
                              detail.accountId,
                              detail.id,
                              attachment.id,
                            )
                            .then((stream) =>
                              saveMailDownload(
                                stream,
                                attachment.contentType,
                                attachment.fileName,
                              ),
                            )
                            .catch((cause: unknown) =>
                              setDownloadError({
                                messageId: detail.id,
                                text: mailErrorMessage(
                                  cause,
                                  t('errors.requestFailed', {
                                    defaultValue: 'Mail request failed.',
                                  }),
                                ),
                              }),
                            );
                        }}
                        variant='outline'
                      >
                        <Download
                          aria-hidden='true'
                          className='size-3.5 shrink-0'
                        />
                        <span className='truncate'>{attachment.fileName}</span>
                        <span className='shrink-0 text-xs text-muted-foreground'>
                          {formatBytes(attachment.size)}
                        </span>
                      </Button>
                    ))}
                  </div>
                  {downloadError?.messageId === detail.id ? (
                    <p className='text-sm text-destructive' role='alert'>
                      {downloadError.text}
                    </p>
                  ) : null}
                </section>
              ) : null}
            </>
          ) : (
            <p className='text-sm text-muted-foreground' role='status'>
              {t('pages.loading', { defaultValue: 'Loading…' })}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function TeamDetail({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <>
      <dt className='text-muted-foreground'>{label}</dt>
      <dd className='break-words'>{children}</dd>
    </>
  );
}
