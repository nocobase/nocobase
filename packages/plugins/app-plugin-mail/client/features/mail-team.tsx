import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDownLeft,
  ArrowUpRight,
  AtSign,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Filter,
  Mail,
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
  type ReactElement,
  type ReactNode,
} from 'react';

import { isVisibleMailAttachment } from '../../shared/inline-images.js';
import { MailAttachmentItem } from '../components/mail-attachment-item.js';
import { MailConfirmDialog } from '../components/mail-confirm-dialog.js';
import {
  MailDataList,
  type MailDataListColumn,
} from '../components/mail-data-list.js';
import { MailMessageContent } from '../components/mail-message-content.js';
import { MailTablePagination } from '../components/mail-table-pagination.js';
import type { MailTeamState } from '../hooks/use-mail-team.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { Alert, AlertTitle } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import { Field, FieldError } from '../components/ui/field.js';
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
  SheetTrigger,
} from '../components/ui/sheet.js';
import { Skeleton } from '../components/ui/skeleton.js';
import {
  mailErrorMessage,
  type MailAddress,
  type MailFolder,
  type MailManagementMessageAction,
  type MailMessage,
  type MailMessageSummary,
  type MailTeamAccountView,
} from '../mail-client.js';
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
  const keywordLabel = t('pages.team.keyword', {
    defaultValue: 'Subject keyword',
  });
  /** The filters beside the search: inline on a wide screen, under their labels in the bottom sheet on a phone. */
  const unmatched =
    !messages.loading && !messages.error && messages.items.length === 0;
  const filters = (place: 'bar' | 'sheet'): ReactElement => {
    // Beside the search a list is as wide as its choice needs, so no translation is cut off.
    const listWidth = place === 'sheet' ? 'w-full' : 'w-fit min-w-32';
    const labels = {
      member: t('pages.member', { defaultValue: 'Member' }),
      account: t('pages.team.account', { defaultValue: 'Account' }),
      participant: t('pages.team.participant', {
        defaultValue: 'Address or @domain',
      }),
      readState: t('pages.team.readState', { defaultValue: 'Read status' }),
      folder: t('pages.team.folder', { defaultValue: 'Folder' }),
    };
    const allMembers = t('pages.allMembers', { defaultValue: 'All members' });
    const allAccounts = t('pages.team.allAccounts', {
      defaultValue: 'All accounts',
    });
    return (
      <>
        <TeamFilter fit={allMembers} label={labels.member} place={place}>
          <MailSelect
            aria-label={labels.member}
            searchable
            emptyText={noMatches}
            onValueChange={(next) => {
              setUserId(next);
              setAccountId('');
            }}
            options={[
              { value: '', label: allMembers },
              ...members.map(([id, name]) => ({ value: id, label: name })),
            ]}
            value={userId}
          />
        </TeamFilter>
        <TeamFilter fit={allAccounts} label={labels.account} place={place}>
          <MailSelect
            aria-label={labels.account}
            searchable
            emptyText={noMatches}
            onValueChange={setAccountId}
            options={[
              { value: '', label: allAccounts },
              ...memberAccounts.map((account) => ({
                value: account.id,
                label: account.address,
              })),
            ]}
            value={accountId}
          />
        </TeamFilter>
        <TeamFilter
          fit={labels.participant}
          label={labels.participant}
          place={place}
        >
          <div className='grid gap-1'>
            <InputGroup>
              <InputGroupAddon>
                <AtSign aria-hidden='true' />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={labels.participant}
                aria-invalid={participantInvalid}
                aria-errormessage={
                  participantInvalid
                    ? `${participantId}-${place}-error`
                    : undefined
                }
                onChange={(event) => setParticipantInput(event.target.value)}
                placeholder={labels.participant}
                value={participantInput}
              />
            </InputGroup>
            {participantInvalid ? (
              <FieldError
                id={`${participantId}-${place}-error`}
                className='text-xs'
              >
                {t('pages.team.participantInvalid', {
                  defaultValue:
                    'Enter a full email address or @domain. The list is not filtered until it is valid.',
                })}
              </FieldError>
            ) : null}
          </div>
        </TeamFilter>
        <TeamFilter label={labels.readState} place={place}>
          <MailSelect
            aria-label={labels.readState}
            className={listWidth}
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
        </TeamFilter>
        {/* The last two wrap together, so no small control is left on a line of its own. */}
        <div className={place === 'sheet' ? 'contents' : 'flex gap-2'}>
          <TeamFilter label={labels.folder} place={place}>
            <MailSelect
              aria-label={labels.folder}
              className={listWidth}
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
          </TeamFilter>
          <label className='flex h-8 shrink-0 items-center gap-2 rounded-lg border border-input px-2.5 text-sm whitespace-nowrap dark:bg-input/30'>
            <Checkbox
              checked={starredOnly}
              onCheckedChange={(checked) => setStarredOnly(checked)}
            />
            {t('pages.team.starredOnly', { defaultValue: 'Starred only' })}
          </label>
        </div>
        {/* Without a match the message in place of the list clears the filters; the phone's sheet covers it. */}
        {filtered && (place === 'sheet' || !unmatched) ? (
          <Button
            className={place === 'sheet' ? 'self-start' : undefined}
            onClick={resetFilters}
            variant='ghost'
          >
            {t('pages.team.resetFilters', { defaultValue: 'Reset filters' })}
          </Button>
        ) : null}
      </>
    );
  };
  const filterTitle = t('pages.team.filter', { defaultValue: 'Filter' });
  // The search has its own field beside the button, so it is not counted on it.
  const filterCount = [
    userId,
    accountId,
    participantInput.trim() && !participantInvalid,
    readState,
    folder,
    starredOnly,
  ].filter(Boolean).length;
  const columns: readonly MailDataListColumn<MailMessageSummary>[] = [
    {
      key: 'time',
      header: t('pages.logs.time', { defaultValue: 'Time' }),
      className: 'w-32',
      cell: (message) => (
        <span
          className='whitespace-nowrap text-muted-foreground tabular-nums'
          title={formatMailDateTime(message.receivedAt ?? message.sentAt)}
        >
          {/* A draft kept only in this application has no date. */}
          {formatMailListTime(message.receivedAt ?? message.sentAt) || '—'}
        </span>
      ),
    },
    {
      key: 'member',
      header: t('pages.team.memberAccount', {
        defaultValue: 'Member · account',
      }),
      className: 'w-1/5',
      cell: (message) => {
        const account = accountById.get(message.accountId);
        return (
          <div className='min-w-0'>
            <p className='truncate font-medium'>
              {account?.ownerName ?? account?.userId ?? '—'}
            </p>
            <p className='truncate text-xs text-muted-foreground'>
              {account?.address}
            </p>
          </div>
        );
      },
    },
    {
      key: 'counterpart',
      header: t('pages.team.counterpart', { defaultValue: 'With' }),
      className: 'w-1/5',
      cell: (message) => (
        <TeamCounterpart
          account={accountById.get(message.accountId)}
          message={message}
          t={t}
        />
      ),
    },
    {
      key: 'subject',
      header: t('pages.logs.subject', { defaultValue: 'Subject' }),
      cell: (message) => (
        <TeamSubject message={message} onOpen={() => setOpen(message)} t={t} />
      ),
    },
  ];

  return (
    // The description says what opening a member's mail does, so a phone shows all of it instead of PageHeader's two
    // lines.
    <PageContainer className='h-full overflow-y-auto [&>header>p]:line-clamp-none'>
      <PageHeader
        actions={headerActions}
        title={t('pages.team.title', { defaultValue: 'Team mailboxes' })}
        description={t('pages.team.description', {
          defaultValue:
            'Read the mail members have synchronized, for handovers and compliance checks. Opening a message does not mark it read and you cannot reply.',
        })}
      />
      <div className='flex flex-col gap-4'>
        <div
          className='flex flex-wrap items-start gap-2'
          data-slot='mail-team-filters'
        >
          <FittedField
            className='max-md:min-w-0 max-md:basis-36 md:max-w-64'
            text={keywordLabel}
          >
            <InputGroup>
              <InputGroupAddon>
                <Search aria-hidden='true' />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={keywordLabel}
                onChange={(event) => setQueryInput(event.target.value)}
                placeholder={keywordLabel}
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
          </FittedField>
          <div className='hidden md:contents'>{filters('bar')}</div>
          <Sheet>
            <SheetTrigger
              aria-label={
                filterCount > 0
                  ? `${filterTitle} · ${filterCount}`
                  : filterTitle
              }
              data-slot='mail-team-filter-trigger'
              render={
                <Button
                  className='relative md:hidden'
                  size='icon'
                  variant='outline'
                />
              }
            >
              <Filter aria-hidden='true' />
              {filterCount > 0 ? (
                <span
                  aria-hidden='true'
                  className='absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground tabular-nums'
                >
                  {filterCount}
                </span>
              ) : null}
            </SheetTrigger>
            <SheetContent
              className='max-h-[calc(100dvh-2rem)] gap-0'
              side='bottom'
            >
              <SheetHeader>
                <SheetTitle>{filterTitle}</SheetTitle>
              </SheetHeader>
              {/* ui-component-exception: the bottom padding follows the device safe area through env(), which no scale value expresses */}
              <div className='flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]'>
                {filters('sheet')}
              </div>
            </SheetContent>
          </Sheet>
        </div>
        {canProcess && selected.size > 0 ? (
          <div
            className='flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2'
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
        {error ? (
          <Alert variant='destructive'>
            <CircleAlert aria-hidden='true' />
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        ) : null}
        {notice ? (
          <Alert role='status'>
            <AlertTitle>{notice}</AlertTitle>
          </Alert>
        ) : null}
        <MailDataList
          columns={columns}
          empty={
            filtered ? (
              <ListNoResults onClear={resetFilters} />
            ) : (
              <ListEmpty icon={<Mail />} />
            )
          }
          error={messages.error}
          loading={messages.loading}
          onRetry={messages.reload}
          onRowClick={setOpen}
          rowClassName={(message) =>
            open && key(open) === key(message) && 'bg-muted/60'
          }
          rowKey={key}
          rows={messages.items}
          selection={
            canProcess
              ? {
                  isSelected: (message) => selected.has(key(message)),
                  onSelectedChange: toggle,
                  rowLabel: (message) => message.subject,
                  allSelected,
                  someSelected: selected.size > 0,
                  onSelectAll: (checked) =>
                    setSelected(
                      checked ? new Set(messages.items.map(key)) : new Set(),
                    ),
                  selectAllLabel: t('pages.team.selectAll', {
                    defaultValue: 'Select all on this page',
                  }),
                }
              : undefined
          }
          slot='mail-team-row'
          tableClassName='table-fixed'
        />
        <MailTablePagination
          disabled={messages.loading}
          onPageChange={messages.setPage}
          onPageSizeChange={messages.setPageSize}
          page={messages.page}
          pageSize={messages.pageSize}
          total={messages.total}
        />
      </div>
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
            'This changes the members’ own mailboxes. The changes are sent to their mail providers right away.',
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

/** One filter: the control alone on the toolbar, which carries its own name, and under a visible label in the sheet. */
function TeamFilter({
  fit,
  label,
  place,
  children,
}: {
  /** The text a field shows before anything is chosen or typed, which the bar leaves room for. */
  readonly fit?: string;
  readonly label: string;
  readonly place: 'bar' | 'sheet';
  readonly children: ReactElement;
}): ReactElement {
  if (place === 'bar')
    return fit ? (
      <FittedField className='max-w-64' text={fit}>
        {children}
      </FittedField>
    ) : (
      children
    );
  return (
    <Field>
      <span aria-hidden='true' className='text-sm font-medium'>
        {label}
      </span>
      {children}
    </Field>
  );
}

/**
 * A field in the filter bar, at least as wide as `text`, its placeholder or default choice, so the bar wraps instead
 * of cutting it off in a longer language. The field does not change width while someone types.
 */
function FittedField({
  className,
  text,
  children,
}: {
  readonly className?: string;
  readonly text: string;
  readonly children: ReactElement;
}): ReactElement {
  return (
    <div
      className={cn(
        // The invisible text gives the width, with room for the icons; the field itself adds none and fills it.
        // A searchable list also renders a hidden input, which stays as it is.
        'grid min-w-36 flex-auto before:invisible before:h-0 before:px-8 before:text-sm before:whitespace-nowrap before:content-[attr(data-text)] [&>:not(input)]:w-0 [&>:not(input)]:min-w-full',
        className,
      )}
      data-text={text}
    >
      {children}
    </div>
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
    <span className='flex min-w-0 items-center gap-1.5 text-muted-foreground'>
      <Icon aria-label={label} role='img' className='size-3.5 shrink-0' />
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
        <Button
          className={cn(
            'block h-auto min-w-0 shrink truncate rounded-sm border-0 p-0 text-start text-foreground',
            !message.read && 'font-semibold',
          )}
          data-slot='mail-team-open'
          onClick={onOpen}
          type='button'
          variant='link'
        >
          {message.subject ||
            t('workspace.noSubject', { defaultValue: '(no subject)' })}
        </Button>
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
    isVisibleMailAttachment,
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
            <Alert variant='destructive'>
              <CircleAlert aria-hidden='true' />
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          ) : detail ? (
            <>
              <MailMessageContent
                canRetry={false}
                message={detail}
                scope='management'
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
                  <ul className='flex min-w-0 flex-wrap gap-2'>
                    {attachments.map((attachment) => (
                      <MailAttachmentItem
                        downloadLabel={t('pages.team.download', {
                          name: attachment.fileName,
                          defaultValue: 'Download {{name}}',
                        })}
                        fileName={attachment.fileName}
                        key={attachment.id}
                        onDownload={() => {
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
                        size={attachment.size}
                      />
                    ))}
                  </ul>
                  {downloadError?.messageId === detail.id ? (
                    <Alert variant='destructive'>
                      <CircleAlert aria-hidden='true' />
                      <AlertTitle>{downloadError.text}</AlertTitle>
                    </Alert>
                  ) : null}
                </section>
              ) : null}
            </>
          ) : (
            <div className='space-y-2.5' role='status'>
              <span className='sr-only'>
                {t('pages.loading', { defaultValue: 'Loading…' })}
              </span>
              <Skeleton className='h-3 w-full' />
              <Skeleton className='h-3 w-11/12' />
              <Skeleton className='h-3 w-4/5' />
              <Skeleton className='h-3 w-2/3' />
            </div>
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
