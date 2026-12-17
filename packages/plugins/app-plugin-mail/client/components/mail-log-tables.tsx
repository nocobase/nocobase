import { useTranslation } from '@nocobase/i18n/client';
import { Inbox } from 'lucide-react';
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
import { MailPagination } from './mail-pagination.js';
import { SkeletonRows } from './mail-skeleton-rows.js';
import { MailStatusBadge } from './mail-status-badge.js';
import { Button } from './ui/button.js';
import { Empty, EmptyMedia, EmptyTitle } from './ui/empty.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table.js';

/** Why a run or a submission failed, in words, with its code. */
export function MailErrorReason({
  error,
}: {
  readonly error?: MailPublicError;
}): ReactElement | null {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (!error) return null;
  const description = mailErrorDescription(error);
  return (
    <span className='text-xs text-muted-foreground'>
      {description
        ? t(description.key, { defaultValue: description.defaultValue })
        : null}{' '}
      <code className='rounded bg-muted px-1'>{error.code}</code>
    </span>
  );
}

function LogTable({
  headers,
  children,
  empty,
  loading,
}: {
  readonly headers: readonly {
    readonly key: string;
    readonly label: ReactNode;
  }[];
  readonly children: ReactNode;
  readonly empty: boolean;
  readonly loading: boolean;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  // Nothing to list: one line in the card's width, rather than a row of a table wider than a phone.
  if (empty)
    return loading ? (
      <SkeletonRows className='rounded-none border-0' />
    ) : (
      <Empty
        className='min-h-24 flex-none flex-row gap-2 rounded-none px-4 py-6'
        role='status'
      >
        <EmptyMedia className='mb-0 text-muted-foreground'>
          <Inbox aria-hidden='true' className='size-4' />
        </EmptyMedia>
        <EmptyTitle className='text-muted-foreground'>
          {t('pages.empty', { defaultValue: 'Nothing to show.' })}
        </EmptyTitle>
      </Empty>
    );
  return (
    <Table className='min-w-180'>
      <TableHeader>
        <TableRow>
          {headers.map((header) => (
            <TableHead key={header.key}>{header.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  );
}

export interface MailLogActions<T> {
  readonly busyId?: string;
  readonly onRetry?: (item: T) => void;
  readonly onCancel?: (item: T) => void;
}

function LogActions({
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
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div className='flex justify-end gap-2'>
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
    </div>
  );
}

/** Sync runs, newest first: when, which account, how, the result and why it failed. */
export function MailSyncRunsTable({
  runs,
  accountLabel,
  loading,
  actions,
}: {
  readonly runs: readonly MailSyncRunView[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly loading: boolean;
  readonly actions?: MailLogActions<MailSyncRunView>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <LogTable
      empty={runs.length === 0}
      headers={[
        {
          key: 'started',
          label: t('pages.logs.started', { defaultValue: 'Started' }),
        },
        {
          key: 'account',
          label: t('pages.logs.account', { defaultValue: 'Account' }),
        },
        { key: 'mode', label: t('pages.logs.mode', { defaultValue: 'Mode' }) },
        {
          key: 'result',
          label: t('pages.logs.result', { defaultValue: 'Result' }),
        },
        {
          key: 'detail',
          label: t('pages.logs.detail', { defaultValue: 'Detail' }),
        },
        { key: 'actions', label: '' },
      ]}
      loading={loading}
    >
      {runs.map((run) => (
        <TableRow data-slot='mail-sync-run-row' key={run.id}>
          <TableCell className='text-muted-foreground'>
            {formatMailDateTime(run.createdAt)}
          </TableCell>
          <TableCell>{accountLabel(run.accountId)}</TableCell>
          <TableCell className='text-muted-foreground'>
            {run.mode === 'initial'
              ? t('pages.logs.initial', { defaultValue: 'First sync' })
              : t('pages.logs.incremental', { defaultValue: 'Incremental' })}
          </TableCell>
          <TableCell>
            <MailStatusBadge
              label={t(`status.sync.${run.status}`, {
                defaultValue: run.status,
              })}
              tone={syncRunTone(run.status)}
            />
          </TableCell>
          <TableCell className='whitespace-normal'>
            {run.error ? (
              <MailErrorReason error={run.error} />
            ) : (
              <span className='text-xs text-muted-foreground'>
                {t('pages.logs.processed', {
                  count: run.processedMessages,
                  defaultValue: '{{count}} messages',
                })}
              </span>
            )}
          </TableCell>
          <TableCell>
            {actions ? (
              <LogActions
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
            ) : null}
          </TableCell>
        </TableRow>
      ))}
    </LogTable>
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
  actions,
}: {
  readonly submissions: readonly MailSubmissionLogView[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly loading: boolean;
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
  const row = (
    submission: MailSubmissionLogView,
    nested = false,
  ): ReactElement => (
    <TableRow
      className={nested ? 'bg-muted/20' : undefined}
      data-slot='mail-submission-row'
      key={submission.id}
    >
      <TableCell className='text-muted-foreground'>
        {nested
          ? null
          : formatMailDateTime(submission.scheduledAt ?? submission.createdAt)}
      </TableCell>
      <TableCell className='max-w-80 whitespace-normal'>
        {nested ? null : (
          <p className='truncate font-medium' title={submission.subject}>
            {submission.subject ||
              t('workspace.noSubject', { defaultValue: '(no subject)' })}
          </p>
        )}
        <MailErrorReason error={submission.error} />
      </TableCell>
      <TableCell
        className='max-w-60 truncate text-muted-foreground'
        title={recipients(submission)}
      >
        {recipients(submission) || '—'}
      </TableCell>
      <TableCell>
        <SubmissionStatus
          status={submission.status}
          scheduledAt={submission.scheduledAt}
        />
      </TableCell>
      <TableCell className='text-muted-foreground'>
        {nested ? null : accountLabel(submission.accountId)}
      </TableCell>
      <TableCell>
        <LogActions
          busy={actions.busyId === submission.id}
          canCancel={submission.canCancel === true && Boolean(actions.onCancel)}
          canRetry={submission.canRetry === true && Boolean(actions.onRetry)}
          onCancel={() => actions.onCancel?.(submission)}
          onRetry={() => actions.onRetry?.(submission)}
        />
      </TableCell>
    </TableRow>
  );
  return (
    <LogTable
      empty={submissions.length === 0}
      headers={[
        { key: 'time', label: t('pages.logs.time', { defaultValue: 'Time' }) },
        {
          key: 'subject',
          label: t('pages.logs.subject', { defaultValue: 'Subject' }),
        },
        {
          key: 'recipients',
          label: t('pages.logs.recipients', { defaultValue: 'Recipients' }),
        },
        {
          key: 'result',
          label: t('pages.logs.result', { defaultValue: 'Result' }),
        },
        {
          key: 'account',
          label: t('pages.logs.account', { defaultValue: 'Account' }),
        },
        { key: 'actions', label: '' },
      ]}
      loading={loading}
    >
      {ownSubmissionEntries(submissions).flatMap((entry) => {
        const [first] = entry.submissions;
        if (first.batchId === undefined) return [row(first)];
        const open = expanded.has(entry.key);
        const statuses = new Map<string, MailSubmissionLogView>();
        for (const submission of entry.submissions)
          if (!statuses.has(submission.status))
            statuses.set(submission.status, submission);
        return [
          <TableRow data-slot='mail-submission-batch' key={entry.key}>
            <TableCell className='text-muted-foreground'>
              {formatMailDateTime(first.scheduledAt ?? first.createdAt)}
            </TableCell>
            <TableCell className='max-w-80 whitespace-normal'>
              <p className='truncate font-medium' title={first.subject}>
                {first.subject ||
                  t('workspace.noSubject', { defaultValue: '(no subject)' })}
              </p>
              <p className='text-xs text-muted-foreground'>
                {t('pages.logs.bulk', { defaultValue: 'Bulk send' })}
              </p>
            </TableCell>
            <TableCell className='text-muted-foreground'>
              {t('pages.logs.bulkCount', {
                defaultValue: `${entry.submissions.length} (bulk)`,
                count: entry.submissions.length,
              })}
            </TableCell>
            <TableCell>
              <div className='flex flex-wrap gap-1'>
                {[...statuses].map(([status, submission]) => (
                  <span className='flex items-center gap-1' key={status}>
                    <SubmissionStatus
                      status={submission.status}
                      scheduledAt={submission.scheduledAt}
                    />
                    {statuses.size > 1 ? (
                      <span className='text-xs tabular-nums text-muted-foreground'>
                        {
                          entry.submissions.filter(
                            (item) => item.status === status,
                          ).length
                        }
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </TableCell>
            <TableCell className='text-muted-foreground'>
              {accountLabel(first.accountId)}
            </TableCell>
            <TableCell>
              <div className='flex justify-end'>
                <Button
                  aria-expanded={open}
                  className='aria-expanded:bg-transparent'
                  onClick={() => toggle(entry.key)}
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
              </div>
            </TableCell>
          </TableRow>,
          ...(open
            ? entry.submissions.map((submission) => row(submission, true))
            : []),
        ];
      })}
    </LogTable>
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
