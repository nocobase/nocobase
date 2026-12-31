import { ListEmpty } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { RefreshCw, Send } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import type {
  MailPublicError,
  MailSubmissionLogView,
  MailSyncRunView,
} from '../mail-client.js';
import { mailErrorDescription } from '../lib/mail-error-description.js';
import { formatMailDateTime } from '../lib/mail-format.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { submissionTone, syncRunTone } from '../lib/mail-log-tone.js';
import { MailDataList, type MailDataListColumn } from './mail-data-list.js';
import { MailPagination } from './mail-pagination.js';
import { MailStatusBadge } from './mail-status-badge.js';
import { Button } from './ui/button.js';

/** A column that takes the width the others leave and cuts its text, so a long address never widens the table. */
const FLEXIBLE_COLUMN = 'w-1/4 max-w-0';

/** Why a run or a submission failed, in words, with its code. */
export function MailErrorReason({
  error,
}: {
  readonly error?: MailPublicError;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (!error) return null;
  const description = mailErrorDescription(error);
  const recipients = error.recipients;
  return (
    <span className='text-xs text-muted-foreground wrap-anywhere'>
      {recipients?.rejected.length && recipients.accepted.length
        ? t('workspace.submissionPartial', {
            recipients: recipients.rejected.join(', '),
          })
        : description
          ? t(description.key, { defaultValue: description.defaultValue })
          : null}{' '}
      {recipients && !recipients.accepted.length
        ? recipients.rejected.join(', ')
        : null}{' '}
      <code className='rounded bg-muted px-1'>{error.code}</code>
    </span>
  );
}

/** The caller's own activity sits in a card, so what replaces its list is compact. */
interface MailLogRead {
  readonly loading: boolean;
  readonly error?: string;
  readonly onRetry?: () => void;
}

export interface MailLogActions<T> {
  readonly busyId?: string;
  readonly onRetry?: (item: T) => void;
  readonly onCancel?: (item: T) => void;
}

/** Retry and cancel for one run or submission; nothing when neither applies. */
export function MailLogRowActions({
  busy,
  canRetry,
  canCancel,
  onRetry,
  onCancel,
}: {
  readonly busy: boolean;
  readonly canRetry: boolean;
  readonly canCancel: boolean;
  readonly onRetry: () => void;
  readonly onCancel: () => void;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (!canRetry && !canCancel) return null;
  return (
    <span className='flex justify-end gap-2'>
      {canRetry ? (
        <Button disabled={busy} onClick={onRetry} size='sm' variant='outline'>
          {t('pages.logs.retry', { defaultValue: 'Retry' })}
        </Button>
      ) : null}
      {canCancel ? (
        <Button disabled={busy} onClick={onCancel} size='sm' variant='outline'>
          {t('pages.logs.cancel', { defaultValue: 'Cancel' })}
        </Button>
      ) : null}
    </span>
  );
}

/** An account's address: cut to its column in a table, wrapped on a phone's card. */
function AccountAddress({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <span
      className='block text-muted-foreground wrap-anywhere md:truncate'
      title={typeof children === 'string' ? children : undefined}
    >
      {children}
    </span>
  );
}

/** Sync runs, newest first: when, which account, how, the result and why it failed. */
export function MailSyncRunsTable({
  runs,
  accountLabel,
  loading,
  error,
  onRetry,
  actions,
}: MailLogRead & {
  readonly runs: readonly MailSyncRunView[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly actions?: MailLogActions<MailSyncRunView>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const columns: readonly MailDataListColumn<MailSyncRunView>[] = [
    {
      key: 'started',
      header: t('pages.logs.started', { defaultValue: 'Started' }),
      className: 'whitespace-nowrap',
      cell: (run) => (
        <span className='text-muted-foreground'>
          {formatMailDateTime(run.createdAt)}
        </span>
      ),
    },
    {
      key: 'account',
      header: t('pages.logs.account', { defaultValue: 'Account' }),
      className: FLEXIBLE_COLUMN,
      cell: (run) => (
        <AccountAddress>{accountLabel(run.accountId)}</AccountAddress>
      ),
    },
    {
      key: 'mode',
      header: t('pages.logs.mode', { defaultValue: 'Mode' }),
      className: 'whitespace-nowrap',
      cell: (run) => (
        <span className='text-muted-foreground'>
          {run.mode === 'initial'
            ? t('pages.logs.initial', { defaultValue: 'First sync' })
            : t('pages.logs.incremental', { defaultValue: 'Incremental' })}
        </span>
      ),
    },
    {
      key: 'result',
      header: t('pages.logs.result', { defaultValue: 'Result' }),
      cell: (run) => (
        <MailStatusBadge
          label={t(`status.sync.${run.status}`, { defaultValue: run.status })}
          tone={syncRunTone(run.status)}
        />
      ),
    },
    {
      key: 'detail',
      header: t('pages.logs.detail', { defaultValue: 'Detail' }),
      cell: (run) =>
        run.error ? (
          <MailErrorReason error={run.error} />
        ) : (
          <span className='text-xs text-muted-foreground'>
            {t('pages.logs.processed', {
              count: run.processedMessages,
              defaultValue: '{{count}} messages',
            })}
          </span>
        ),
    },
    {
      key: 'actions',
      header: '',
      cell: (run) =>
        actions ? (
          <MailLogRowActions
            busy={actions.busyId === run.id}
            canCancel={
              run.canManage !== false &&
              Boolean(actions.onCancel) &&
              (run.status === 'pending' || run.status === 'running')
            }
            canRetry={
              run.canManage !== false &&
              Boolean(actions.onRetry) &&
              (run.status === 'failed' || run.status === 'cancelled')
            }
            onCancel={() => actions.onCancel?.(run)}
            onRetry={() => actions.onRetry?.(run)}
          />
        ) : null,
    },
  ];
  return (
    <MailDataList
      className='rounded-none border-0'
      columns={columns}
      density='inline'
      empty={
        <ListEmpty
          density='inline'
          description={t('pages.activity.emptySyncsHint', {
            defaultValue:
              'Each synchronization of your accounts appears here with its result.',
          })}
          icon={<RefreshCw />}
          title={t('pages.activity.emptySyncs', {
            defaultValue: 'No synchronizations yet',
          })}
        />
      }
      error={error}
      loading={loading}
      onRetry={onRetry}
      rowKey={(run) => run.id}
      rows={runs}
      slot='mail-sync-run-row'
    />
  );
}

function recipients(submission: MailSubmissionLogView): string {
  return (submission.recipients ?? [])
    .map((recipient) => recipient.address)
    .join(', ');
}

/** One entry of the caller's send history: a single send, or every recipient of one bulk send. */
interface OwnSubmissionEntry {
  readonly key: string;
  readonly submissions: readonly MailSubmissionLogView[];
}

/** A bulk send as a whole, rather than a single send or one of its recipients. */
function isBulk(row: OwnSubmissionRow): boolean {
  return (
    row.recipientOf === undefined && row.submissions[0].batchId !== undefined
  );
}

/** A row of the list: an entry, or under an opened bulk send one of its recipients. */
interface OwnSubmissionRow extends OwnSubmissionEntry {
  readonly recipientOf?: string;
}

/** Groups the recipients of each bulk send, which the grouped history lists one after another, into one entry. */
function ownSubmissionEntries(
  submissions: readonly MailSubmissionLogView[],
): readonly OwnSubmissionEntry[] {
  const entries: { key: string; submissions: MailSubmissionLogView[] }[] = [];
  for (const submission of submissions) {
    const last = entries.at(-1);
    if (
      submission.batchId !== undefined &&
      last?.key === `batch:${submission.batchId}`
    )
      last.submissions.push(submission);
    else
      entries.push({
        key:
          submission.batchId !== undefined
            ? `batch:${submission.batchId}`
            : submission.id,
        submissions: [submission],
      });
  }
  return entries;
}

/**
 * The caller's own sends: subject, recipients and the result, with retry and cancel. A bulk send is one row, with its
 * recipients' results counted, and opens to a row per recipient, each with its own retry and cancel.
 */
export function MailOwnSubmissionsTable({
  submissions,
  accountLabel,
  loading,
  error,
  onRetry,
  actions,
}: MailLogRead & {
  readonly submissions: readonly MailSubmissionLogView[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly actions: MailLogActions<MailSubmissionLogView>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const toggle = (key: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const rows = ownSubmissionEntries(submissions).flatMap(
    (entry): readonly OwnSubmissionRow[] =>
      isBulk(entry) && expanded.has(entry.key)
        ? [
            entry,
            ...entry.submissions.map((submission) => ({
              key: submission.id,
              submissions: [submission],
              recipientOf: entry.key,
            })),
          ]
        : [entry],
  );
  // A recipient's row repeats neither the time, the subject nor the account of the bulk send above it.
  const columns: readonly MailDataListColumn<OwnSubmissionRow>[] = [
    {
      key: 'time',
      header: t('pages.logs.time', { defaultValue: 'Time' }),
      className: 'whitespace-nowrap',
      cell: ({ submissions: [first], recipientOf }) =>
        recipientOf ? null : (
          <span className='text-muted-foreground'>
            {formatMailDateTime(first.scheduledAt ?? first.createdAt)}
          </span>
        ),
    },
    {
      key: 'subject',
      header: t('pages.logs.subject', { defaultValue: 'Subject' }),
      className: FLEXIBLE_COLUMN,
      cell: (row) => {
        const [first] = row.submissions;
        if (row.recipientOf) return null;
        return (
          <div className='min-w-0'>
            <p className='truncate font-medium' title={first.subject}>
              {first.subject ||
                t('workspace.noSubject', { defaultValue: '(no subject)' })}
            </p>
            {isBulk(row) ? (
              <p className='text-xs text-muted-foreground'>
                {t('pages.logs.bulk', { defaultValue: 'Bulk send' })}
              </p>
            ) : (
              <MailErrorReason error={first.error} />
            )}
          </div>
        );
      },
    },
    {
      key: 'recipients',
      header: t('pages.logs.recipients', { defaultValue: 'Recipients' }),
      className: FLEXIBLE_COLUMN,
      cell: (row) =>
        isBulk(row) ? (
          <span className='text-muted-foreground'>
            {t('pages.logs.bulkCount', {
              defaultValue: `${row.submissions.length} (bulk)`,
              count: row.submissions.length,
            })}
          </span>
        ) : (
          <div className='min-w-0 text-muted-foreground'>
            <p className='truncate' title={recipients(row.submissions[0])}>
              {recipients(row.submissions[0]) || '—'}
            </p>
            {row.recipientOf ? (
              <MailErrorReason error={row.submissions[0].error} />
            ) : null}
          </div>
        ),
    },
    {
      key: 'result',
      header: t('pages.logs.result', { defaultValue: 'Result' }),
      cell: (row) => <SubmissionResults submissions={row.submissions} />,
    },
    {
      key: 'account',
      header: t('pages.logs.account', { defaultValue: 'Account' }),
      className: FLEXIBLE_COLUMN,
      cell: ({ submissions: [first], recipientOf }) =>
        recipientOf ? null : (
          <AccountAddress>{accountLabel(first.accountId)}</AccountAddress>
        ),
    },
    {
      key: 'actions',
      header: '',
      cell: (row) => {
        const [first] = row.submissions;
        if (!isBulk(row))
          return (
            <MailLogRowActions
              busy={actions.busyId === first.id}
              canCancel={first.canCancel === true && Boolean(actions.onCancel)}
              canRetry={first.canRetry === true && Boolean(actions.onRetry)}
              onCancel={() => actions.onCancel?.(first)}
              onRetry={() => actions.onRetry?.(first)}
            />
          );
        const open = expanded.has(row.key);
        return (
          <span className='flex justify-end'>
            <Button
              aria-expanded={open}
              className='aria-expanded:bg-transparent'
              onClick={() => toggle(row.key)}
              size='sm'
              variant='ghost'
            >
              {open
                ? t('pages.logs.hideRecipients', {
                    defaultValue: 'Hide recipients',
                  })
                : t('pages.logs.showRecipients', {
                    defaultValue: 'Show recipients',
                  })}
            </Button>
          </span>
        );
      },
    },
  ];
  return (
    <MailDataList
      className='rounded-none border-0'
      columns={columns}
      density='inline'
      empty={
        <ListEmpty
          density='inline'
          description={t('pages.activity.emptySendsHint', {
            defaultValue:
              'Messages you send from this app appear here with their result.',
          })}
          icon={<Send />}
          title={t('pages.activity.emptySends', {
            defaultValue: 'No sends yet',
          })}
        />
      }
      error={error}
      loading={loading}
      onRetry={onRetry}
      rowClassName={(row) => row.recipientOf !== undefined && 'bg-muted/20'}
      rowKey={(row) => `${row.recipientOf ?? ''}:${row.key}`}
      rows={rows}
      slot='mail-submission-row'
    />
  );
}

/** A send's result, or each result of a bulk send with how many recipients it has. */
function SubmissionResults({
  submissions,
}: {
  readonly submissions: readonly MailSubmissionLogView[];
}): ReactElement {
  const statuses = new Map<string, MailSubmissionLogView[]>();
  for (const submission of submissions) {
    const same = statuses.get(submission.status);
    if (same) same.push(submission);
    else statuses.set(submission.status, [submission]);
  }
  return (
    <span className='flex flex-wrap gap-x-2 gap-y-1'>
      {[...statuses].map(([status, same]) => (
        <span className='flex items-center gap-1' key={status}>
          <SubmissionStatus scheduledAt={same[0].scheduledAt} status={status} />
          {statuses.size > 1 ? (
            <span className='text-xs tabular-nums text-muted-foreground'>
              {same.length}
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}

function SubmissionStatus({
  status,
  scheduledAt,
}: {
  readonly status: string;
  readonly scheduledAt?: string;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <MailStatusBadge
      label={
        status === 'pending' && scheduledAt
          ? t('pages.logs.scheduled', { defaultValue: 'Scheduled' })
          : t(`status.submission.${status}`, { defaultValue: status })
      }
      tone={submissionTone(status)}
    />
  );
}

/** Pagination under a log table. */
export function MailLogPagination({
  page,
  pageSize,
  total,
  hasNext,
  maxPage,
  loading,
  onPageChange,
  onPageSizeChange,
}: {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
  readonly loading: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (pageSize: number) => void;
  /** For a list paged by token: whether another page follows, and the furthest page reached so far. */
  readonly hasNext?: boolean;
  readonly maxPage?: number;
}): ReactElement {
  return (
    <MailPagination
      disabled={loading}
      hasNext={hasNext ?? page * pageSize < total}
      maxPage={maxPage}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      page={page}
      pageSize={pageSize}
      total={total}
    />
  );
}
