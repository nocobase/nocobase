import {
  errorToastOptions,
  ListNoResults,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { History, X } from 'lucide-react';
import {
  useCallback,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  MailDataList,
  type MailDataListColumn,
} from '../../components/mail-data-list.js';
import {
  MailErrorReason,
  MailLogRowActions,
} from '../../components/mail-log-tables.js';
import { MailPagination } from '../../components/mail-pagination.js';
import { MailSelect } from '../../components/mail-select.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { useIsPhone } from '../../components/use-is-phone.js';
import { MailStatusBadge } from '../../components/mail-status-badge.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  useMailCursorLogPage,
  useReportLoading,
} from '../../hooks/use-mail-log-page.js';
import type { MailSettingsFilters } from '../../hooks/use-mail-settings.js';
import {
  formatMailDateTime,
  formatMailTime,
  MAIL_TIME_WINDOWS,
  mailWindowStart,
  type MailTimeWindow,
} from '../../lib/mail-format.js';
import { submissionTone, syncRunTone } from '../../lib/mail-log-tone.js';
import {
  mailErrorMessage,
  type MailManagedSubmissionView,
  type MailPage,
  type MailSyncRunView,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { StatusFilter } from './shared.js';

const SYNC_STATUSES = [
  'failed',
  'partial',
  'running',
  'pending',
  'completed',
  'cancelled',
] as const;
const SUBMISSION_STATUSES = [
  'failed',
  'unknown',
  'partial',
  'submitting',
  'pending',
  'accepted',
  'cancelled',
] as const;

type LogFilters = NonNullable<MailSettingsFilters['logs']>;

interface PendingAction<T> {
  readonly item: T;
  readonly action: 'retry' | 'cancel';
}

/** Filters, the window's end and the confirmed retry and cancel shared by both log tabs. */
function useLogTab<T extends { readonly id: string }>(
  initial: LogFilters,
  openedAt: number,
  load: (request: {
    pageToken?: string;
    pageSize: number;
    statuses?: readonly string[];
    userId?: string;
    accountId?: string;
    from?: string;
    to: string;
  }) => Promise<MailPage<T>>,
) {
  const [status, setStatus] = useState(initial.status ?? '');
  const [userId, setUserId] = useState(initial.userId ?? '');
  const [account, setAccount] = useState(initial.account);
  const [timeWindow, setTimeWindow] = useState<MailTimeWindow>(
    initial.window ?? 'week',
  );
  // A retry starts a run after the window's end, which then moves to now so the new run shows.
  const [retriedAt, setRetriedAt] = useState(0);
  const asOf = Math.max(openedAt, retriedAt);
  // The window ends when the tab opened or the page was refreshed, so paging never moves it.
  const page = useMailCursorLogPage(
    useCallback(
      (pageToken: string | undefined, pageSize: number) =>
        load({
          pageToken,
          pageSize,
          ...(status ? { statuses: [status] } : {}),
          ...(userId ? { userId } : {}),
          ...(account ? { accountId: account.id } : {}),
          from: mailWindowStart(timeWindow, asOf),
          to: new Date(asOf).toISOString(),
        }),
      [account, asOf, load, status, timeWindow, userId],
    ),
  );
  return {
    status,
    setStatus,
    userId,
    // Choosing another member drops an account filter that belongs to someone else.
    setUserId: (next: string) => {
      setUserId(next);
      if (account && next !== initial.userId) setAccount(undefined);
    },
    account,
    clearAccount: () => setAccount(undefined),
    timeWindow,
    setTimeWindow,
    asOf,
    /** Ends the window now, reloading the list with what was just started. */
    showLatest: () => setRetriedAt(Date.now()),
    filtered: Boolean(status || userId || account || timeWindow !== 'week'),
    clear: () => {
      setStatus('');
      setUserId('');
      setAccount(undefined);
      setTimeWindow('week');
    },
    page,
  };
}

function LogFiltersBar({
  statuses,
  statusLabel,
  state,
  members,
}: {
  readonly statuses: readonly string[];
  readonly statusLabel: (status: string) => string;
  readonly state: ReturnType<typeof useLogTab>;
  readonly members: readonly (readonly [string, string])[];
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const isPhone = useIsPhone();
  const statusOptions = [
    {
      value: '',
      label: t('pages.settings.accounts.filter.all', {
        defaultValue: 'All',
      }),
    },
    ...statuses.map((value) => ({ value, label: statusLabel(value) })),
  ];
  const memberOptions = [
    {
      value: '',
      label: t('pages.allMembers', { defaultValue: 'All members' }),
    },
    ...members.map(([id, name]) => ({ value: id, label: name })),
  ];
  const windowOptions = MAIL_TIME_WINDOWS.map((value) => ({
    value,
    label: t(`pages.logs.windows.${value}`, { defaultValue: value }),
  }));
  const filterCount = (state.status ? 1 : 0) + (state.userId ? 1 : 0);
  const { page } = state;
  const unmatched = !page.loading && !page.error && page.items.length === 0;
  const accountChip = state.account ? (
    <span
      className='inline-flex h-8 max-w-full items-center gap-1 rounded-lg border border-primary/30 bg-primary/10 pl-3 pr-1 text-sm text-primary'
      data-slot='mail-log-account-filter'
    >
      <span className='truncate'>
        {t('pages.settings.logs.accountFilter', {
          defaultValue: 'Account: {{address}}',
          address: state.account.label,
        })}
      </span>
      <Button
        aria-label={t('pages.settings.logs.removeAccountFilter', {
          defaultValue: 'Remove the account filter',
        })}
        className='text-primary hover:bg-primary/10 dark:hover:bg-primary/10'
        onClick={state.clearAccount}
        size='icon-xs'
        variant='ghost'
      >
        <X aria-hidden='true' />
      </Button>
    </span>
  ) : null;
  if (isPhone) {
    return (
      <div className='space-y-2'>
        <div className='flex items-center gap-2'>
          <MailSelect
            aria-label={t('pages.logs.window', { defaultValue: 'Time' })}
            className='min-w-0 flex-1'
            onValueChange={(next) =>
              state.setTimeWindow(next as MailTimeWindow)
            }
            options={windowOptions}
            value={state.timeWindow}
          />
          <MobileFilterSheet
            title={t('workspace.filter', { defaultValue: 'Filter' })}
            count={filterCount}
            clearLabel={t('pages.settings.clearFilters', {
              defaultValue: 'Clear filters',
            })}
            onClear={state.clear}
          >
            <MobileFilterField
              label={t('pages.logs.result', { defaultValue: 'Result' })}
            >
              <MailSelect
                aria-label={t('pages.logs.result', { defaultValue: 'Result' })}
                className='w-full'
                onValueChange={state.setStatus}
                options={statusOptions}
                value={state.status}
              />
            </MobileFilterField>
            <MobileFilterField
              label={t('pages.member', { defaultValue: 'Member' })}
            >
              <MailSelect
                aria-label={t('pages.member', { defaultValue: 'Member' })}
                className='w-full'
                emptyText={t('pages.settings.noMatches', {
                  defaultValue: 'No matches',
                })}
                onValueChange={state.setUserId}
                options={memberOptions}
                searchable
                value={state.userId}
              />
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
        {accountChip}
        <p className='text-xs text-muted-foreground'>
          {t('pages.settings.logs.asOf', {
            defaultValue: 'As of {{time}}; paging keeps it',
            time: formatMailTime(state.asOf),
          })}
        </p>
      </div>
    );
  }
  return (
    <div className='space-y-4'>
      <StatusFilter
        label={t('pages.logs.result', { defaultValue: 'Result' })}
        onChange={state.setStatus}
        options={statusOptions}
        value={state.status}
      />
      <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
        <MailSelect
          aria-label={t('pages.member', { defaultValue: 'Member' })}
          className='sm:w-56'
          emptyText={t('pages.settings.noMatches', {
            defaultValue: 'No matches',
          })}
          onValueChange={state.setUserId}
          options={memberOptions}
          searchable
          value={state.userId}
        />
        {accountChip}
        <MailSelect
          aria-label={t('pages.logs.window', { defaultValue: 'Time' })}
          className='sm:w-40'
          onValueChange={(next) => state.setTimeWindow(next as MailTimeWindow)}
          options={windowOptions}
          value={state.timeWindow}
        />
        {/* Without a match the message below the filters clears them. */}
        {state.filtered && !unmatched ? (
          <Button onClick={state.clear} variant='ghost'>
            {t('pages.settings.clearFilters', {
              defaultValue: 'Clear filters',
            })}
          </Button>
        ) : null}
        <span className='text-sm text-muted-foreground sm:ml-auto'>
          {t('pages.settings.logs.asOf', {
            defaultValue: 'As of {{time}}; paging keeps it',
            time: formatMailTime(state.asOf),
          })}
        </span>
      </div>
    </div>
  );
}

/** Asks before retrying or cancelling another member's work, then reports the result and reloads the page. */
function useConfirmedAction<T extends { readonly id: string }>({
  run,
  onDone,
  describe,
}: {
  readonly run: (pending: PendingAction<T>) => Promise<unknown>;
  readonly onDone: (pending: PendingAction<T>) => void;
  readonly describe: (pending: PendingAction<T>) => {
    readonly title: string;
    readonly description: string;
    readonly confirm: string;
    readonly done: string;
  };
}) {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  const [pending, setPending] = useState<PendingAction<T>>();
  const [busy, setBusy] = useState(false);
  const text = pending ? describe(pending) : undefined;
  const dialog = (
    <AlertDialog
      onOpenChange={(open) => {
        if (!open && !busy) setPending(undefined);
      }}
      open={Boolean(pending)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{text?.title}</AlertDialogTitle>
          <AlertDialogDescription>{text?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {t('pages.settings.logs.keep', { defaultValue: 'Back' })}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={() => {
              if (!pending || !text) return;
              setBusy(true);
              run(pending)
                .then(() => {
                  toaster.show({ type: 'success', title: text.done });
                  setPending(undefined);
                  onDone(pending);
                })
                .catch((cause: unknown) => {
                  toaster.show({
                    type: 'error',
                    title: mailErrorMessage(
                      cause,
                      t('errors.requestFailed', {
                        defaultValue: 'Mail request failed.',
                      }),
                    ),
                    ...errorToastOptions(cause),
                  });
                })
                .finally(() => setBusy(false));
            }}
            variant={pending?.action === 'cancel' ? 'destructive' : 'default'}
          >
            {text?.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return {
    ask: setPending,
    busyId: busy ? pending?.item.id : undefined,
    dialog,
  };
}

/**
 * What stands in for a log without rows. Its time range always applies, so a log is never said to be empty as a whole.
 */
function LogPlaceholder({
  state,
}: {
  readonly state: ReturnType<typeof useLogTab>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  if (state.filtered) return <ListNoResults onClear={state.clear} />;
  return (
    <ListNoResults
      description={t('pages.settings.logs.emptyHint', {
        defaultValue: 'Choose a longer time range to see earlier records.',
      })}
      icon={<History />}
      title={t('pages.settings.logs.empty', {
        defaultValue: 'No records in this period',
      })}
    />
  );
}

function LogPagination({
  page,
}: {
  readonly page: ReturnType<typeof useMailCursorLogPage>;
}): ReactElement {
  return (
    <MailPagination
      disabled={page.loading}
      hasNext={page.hasNext ?? false}
      maxPage={page.maxPage ?? page.page}
      onPageChange={page.setPage}
      onPageSizeChange={page.setPageSize}
      page={page.page}
      pageSize={page.pageSize}
      total={page.total}
    />
  );
}

/** Every member's synchronization runs, newest first, with retry and cancel for those who may manage them. */
export function SyncRunsTab({
  initial,
  asOf,
  members,
  accountLabel,
  onChanged,
  onLoadingChange,
}: {
  readonly initial: LogFilters;
  /** The end of the time window: when the tab opened or the page was refreshed. */
  readonly asOf: number;
  readonly members: readonly (readonly [string, string])[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly onChanged: () => void;
  /** Told whether the page of the log shown is loading, so the page header's Refresh can show it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const state = useLogTab<MailSyncRunView>(
    initial,
    asOf,
    useCallback((request) => mail.listManagedSyncRunsPage(request), [mail]),
  );
  useReportLoading(onLoadingChange, state.page.loading);
  const confirm = useConfirmedAction<MailSyncRunView>({
    run: ({ item, action }) =>
      action === 'retry'
        ? mail.retryManagedSyncRun(item.id)
        : mail.cancelManagedSyncRun(item.id),
    onDone: ({ action }) => {
      if (action === 'retry') state.showLatest();
      else state.page.reload();
      onChanged();
    },
    describe: ({ action }) =>
      action === 'retry'
        ? {
            title: t('pages.settings.logs.retrySyncTitle', {
              defaultValue: 'Retry this synchronization?',
            }),
            description: t('pages.settings.logs.retrySyncDescription', {
              defaultValue:
                'A new synchronization run starts for this member’s account.',
            }),
            confirm: t('pages.logs.retry', { defaultValue: 'Retry' }),
            done: t('pages.settings.logs.retrySyncDone', {
              defaultValue: 'Synchronization started again.',
            }),
          }
        : {
            title: t('pages.settings.logs.cancelSyncTitle', {
              defaultValue: 'Cancel this synchronization?',
            }),
            description: t('pages.settings.logs.cancelSyncDescription', {
              defaultValue:
                'The run stops. Messages already imported are kept, and the next automatic synchronization continues from there.',
            }),
            confirm: t('pages.settings.logs.cancelSync', {
              defaultValue: 'Cancel synchronization',
            }),
            done: t('pages.settings.logs.cancelSyncDone', {
              defaultValue: 'Synchronization cancelled.',
            }),
          },
  });
  const columns: MailDataListColumn<MailSyncRunView>[] = [
    {
      key: 'started',
      header: t('pages.logs.started', { defaultValue: 'Started' }),
      className: 'whitespace-nowrap',
      cell: (run) => formatMailDateTime(run.createdAt),
    },
    {
      key: 'account',
      header: t('pages.logs.accountMember', {
        defaultValue: 'Account · member',
      }),
      className: 'min-w-52',
      cell: (run) => accountLabel(run.accountId),
    },
    {
      key: 'mode',
      header: t('pages.logs.mode', { defaultValue: 'Mode' }),
      className: 'whitespace-nowrap',
      cell: (run) =>
        run.mode === 'initial'
          ? t('pages.logs.initial', { defaultValue: 'First sync' })
          : t('pages.logs.incremental', { defaultValue: 'Incremental' }),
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
          <span className='text-muted-foreground'>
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
      cell: (run) => (
        <MailLogRowActions
          busy={confirm.busyId === run.id}
          canCancel={
            run.canManage !== false &&
            (run.status === 'pending' || run.status === 'running')
          }
          canRetry={
            run.canManage !== false &&
            (run.status === 'failed' || run.status === 'cancelled')
          }
          onCancel={() => confirm.ask({ item: run, action: 'cancel' })}
          onRetry={() => confirm.ask({ item: run, action: 'retry' })}
        />
      ),
    },
  ];
  return (
    <div className='space-y-4'>
      <LogFiltersBar
        members={members}
        state={state}
        statusLabel={(value) =>
          t(`status.sync.${value}`, { defaultValue: value })
        }
        statuses={SYNC_STATUSES}
      />
      <MailDataList
        columns={columns}
        empty={<LogPlaceholder state={state} />}
        error={state.page.error}
        loading={state.page.loading}
        onRetry={state.page.reload}
        rowKey={(run) => run.id}
        rows={state.page.items}
        slot='mail-sync-run-row'
      />
      <LogPagination page={state.page} />
      {confirm.dialog}
    </div>
  );
}

/** Every member's sends without their content, newest first, with retry and cancel for those who may manage them. */
export function SubmissionsTab({
  initial,
  asOf,
  members,
  accountLabel,
  onChanged,
  onLoadingChange,
}: {
  readonly initial: LogFilters;
  /** The end of the time window: when the tab opened or the page was refreshed. */
  readonly asOf: number;
  readonly members: readonly (readonly [string, string])[];
  readonly accountLabel: (accountId: string) => ReactNode;
  readonly onChanged: () => void;
  /** Told whether the page of the log shown is loading, so the page header's Refresh can show it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const state = useLogTab<MailManagedSubmissionView>(
    initial,
    asOf,
    useCallback((request) => mail.listManagedSubmissionsPage(request), [mail]),
  );
  useReportLoading(onLoadingChange, state.page.loading);
  const confirm = useConfirmedAction<MailManagedSubmissionView>({
    run: ({ item, action }) =>
      action === 'retry'
        ? mail.retryManagedSubmission(item.id)
        : mail.cancelManagedSubmission(item.id),
    onDone: () => {
      state.page.reload();
      onChanged();
    },
    describe: ({ item, action }) =>
      action === 'retry'
        ? {
            title: t('pages.settings.logs.retrySendTitle', {
              defaultValue: 'Send this message again?',
            }),
            description:
              item.status === 'unknown'
                ? t('pages.settings.logs.retryUnknownDescription', {
                    defaultValue:
                      'It is not known whether the Provider accepted the first attempt, so recipients may receive this message twice.',
                  })
                : t('pages.settings.logs.retrySendDescription', {
                    defaultValue:
                      'The message is handed to the Provider again from this member’s account.',
                  }),
            confirm: t('pages.settings.logs.retrySend', {
              defaultValue: 'Send again',
            }),
            done: t('pages.settings.logs.retrySendDone', {
              defaultValue: 'The message was queued to send again.',
            }),
          }
        : {
            title: t('pages.settings.logs.cancelSendTitle', {
              defaultValue: 'Cancel this send?',
            }),
            description: t('pages.settings.logs.cancelSendDescription', {
              defaultValue:
                'The message is not sent. The member can still find it in their send history.',
            }),
            confirm: t('pages.settings.logs.cancelSend', {
              defaultValue: 'Cancel send',
            }),
            done: t('pages.settings.logs.cancelSendDone', {
              defaultValue: 'Send cancelled.',
            }),
          },
  });
  const columns: MailDataListColumn<MailManagedSubmissionView>[] = [
    {
      key: 'time',
      header: t('pages.logs.time', { defaultValue: 'Time' }),
      className: 'whitespace-nowrap',
      cell: (submission) =>
        formatMailDateTime(submission.scheduledAt ?? submission.createdAt),
    },
    {
      key: 'account',
      header: t('pages.logs.accountMember', {
        defaultValue: 'Account · member',
      }),
      className: 'min-w-52',
      cell: (submission) => accountLabel(submission.accountId),
    },
    {
      key: 'recipients',
      header: t('pages.logs.recipientCount', { defaultValue: 'Recipients' }),
      className: 'whitespace-nowrap',
      cell: (submission) =>
        submission.bulk
          ? t('pages.logs.bulkCount', {
              count: submission.recipientCount,
              defaultValue: '{{count}} (bulk)',
            })
          : submission.recipientCount,
    },
    {
      key: 'result',
      header: t('pages.logs.result', { defaultValue: 'Result' }),
      cell: (submission) => (
        <MailStatusBadge
          label={
            submission.status === 'pending' && submission.scheduledAt
              ? t('pages.logs.scheduled', { defaultValue: 'Scheduled' })
              : t(`status.submission.${submission.status}`, {
                  defaultValue: submission.status,
                })
          }
          tone={submissionTone(submission.status)}
        />
      ),
    },
    {
      key: 'reason',
      header: t('pages.logs.reason', { defaultValue: 'Reason' }),
      cell: (submission) => <MailErrorReason error={submission.error} />,
    },
    {
      key: 'actions',
      header: '',
      cell: (submission) => (
        <MailLogRowActions
          busy={confirm.busyId === submission.id}
          canCancel={submission.canCancel === true}
          canRetry={submission.canRetry === true}
          onCancel={() => confirm.ask({ item: submission, action: 'cancel' })}
          onRetry={() => confirm.ask({ item: submission, action: 'retry' })}
        />
      ),
    },
  ];
  return (
    <div className='space-y-4'>
      <LogFiltersBar
        members={members}
        state={state}
        statusLabel={(value) =>
          t(`status.submission.${value}`, { defaultValue: value })
        }
        statuses={SUBMISSION_STATUSES}
      />
      <MailDataList
        columns={columns}
        empty={<LogPlaceholder state={state} />}
        error={state.page.error}
        loading={state.page.loading}
        onRetry={state.page.reload}
        rowKey={(submission) => submission.id}
        rows={state.page.items}
        slot='mail-managed-submission-row'
      />
      <LogPagination page={state.page} />
      {confirm.dialog}
    </div>
  );
}
