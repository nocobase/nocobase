import { useCan } from '@nocobase/app-plugin-authorization/client';
import { MAIL_ACCESS } from '../../shared/access.js';
import type { ReactNode } from 'react';
import { useRealtimeRefresh } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from 'react';

import { MAIL_REALTIME_TOPIC } from '../../shared/realtime.js';
import {
  MailLabelManager,
  MailSignatureManager,
  MailTemplateManager,
} from '../components/index.js';
import {
  MailLogPagination,
  MailOwnSubmissionsTable,
  MailSyncRunsTable,
} from '../components/mail-log-tables.js';
import { useMailLogPage } from '../hooks/use-mail-log-page.js';
import { MailPageTabs } from '../components/mail-page-tabs.js';
import {
  MAIL_ACCOUNTS_TABS,
  type useMailAccountsSettings,
} from '../hooks/use-mail-accounts-settings.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { RefreshButton } from '../components/refresh-button.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import { MailFormError } from '../components/mail-form-error.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../components/ui/empty.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import { SkeletonRows } from '../components/mail-skeleton-rows.js';
import { TabError } from '../components/mail-tab-error.js';
import { useMailLeaveGuard } from '../hooks/use-mail-discard-confirm.js';
import { PenLine } from 'lucide-react';
import {
  mailErrorMessage,
  type MailAccountView,
  type MailSubmissionLogView,
  type MailSyncRunView,
  type MailTemplate,
} from '../mail-client.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import { useMailWorkspaceState } from '../hooks/use-mail-workspace.js';
import { EMPTY_COMPOSER } from '../lib/mail-composer-state.js';
import { useMailClient } from '../runtime.js';
import MailAccountsPage from '../pages/mail-accounts-page.js';

/** Renders the Mail Accounts Settings using the caller's state and actions. */
export function MailAccountsSettingsView<TExtra extends string>({
  state,
  t,
  headerActions,
}: {
  readonly state: ReturnType<typeof useMailAccountsSettings<TExtra>>;
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly headerActions?: ReactNode;
}): ReactElement {
  const { tab, setTab, extraTabs } = state;
  const { can: canUse } = useCan(MAIL_ACCESS.workspace);
  const activeTab = tab === 'activity' && !canUse ? 'accounts' : tab;
  // Signatures, templates and labels report unsaved changes; another tab or page asks before it drops them.
  const [dirty, setDirty] = useState(false);
  const leaveDialog = useMailLeaveGuard(dirty);
  // Inside the Mail workspace, Use now writes a message from a template in the composer the Mail pages share.
  const navigation = useMailWorkspaceState();
  const writeFromTemplate =
    navigation && navigation.canSend
      ? (template: MailTemplate) =>
          navigation.openComposer(
            EMPTY_COMPOSER,
            [],
            undefined,
            undefined,
            template,
          )
      : undefined;

  return (
    // The description says who can read the user's mail, so a phone shows all of it instead of PageHeader's two lines.
    <PageContainer className='h-full overflow-y-auto [&>header>p]:line-clamp-none'>
      <PageHeader
        actions={headerActions}
        title={t('pages.accounts.title', { defaultValue: 'Mail settings' })}
        description={t('pages.accounts.description', {
          defaultValue:
            'Connect your mailboxes to send and receive mail. Members who can view Team mailboxes can read your synchronized mail, except unsent drafts. Members who can process it can also change its read status and stars, archive it, and move or delete it through the API.',
        })}
      />
      <MailPageTabs
        label={t('pages.accounts.title', { defaultValue: 'Mail settings' })}
        onChange={setTab}
        tabs={[
          ...MAIL_ACCOUNTS_TABS.filter(
            (key) => key !== 'activity' || canUse,
          ).map((key) => ({
            key,
            label: t(`pages.accounts.tabs.${key}`, { defaultValue: key }),
          })),
          ...extraTabs,
        ]}
        value={activeTab}
      />
      {activeTab === 'accounts' ? <MailAccountsPage embedded /> : null}
      {activeTab === 'signatures' ? (
        <SignaturesTab
          onDirtyChange={setDirty}
          onOpenAccounts={() => setTab('accounts')}
        />
      ) : null}
      {activeTab === 'templates' ? (
        <MailTemplateManager
          onDirtyChange={setDirty}
          onUse={writeFromTemplate}
        />
      ) : null}
      {activeTab === 'labels' ? (
        <MailLabelManager onDirtyChange={setDirty} />
      ) : null}
      {activeTab === 'activity' ? <ActivityTab /> : null}
      {extraTabs.find(({ key }) => key === activeTab)?.content}
      {leaveDialog}
    </PageContainer>
  );
}

function useOwnAccounts(): {
  readonly accounts: readonly MailAccountView[];
  readonly loading: boolean;
  readonly error?: string;
  readonly reload: () => void;
} {
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const [state, setState] = useState<{
    readonly accounts: readonly MailAccountView[];
    readonly loading: boolean;
    readonly error?: string;
  }>({ accounts: [], loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    void mail.listAccounts().then(
      (accounts) => {
        if (active) setState({ accounts, loading: false });
      },
      (cause: unknown) => {
        if (active)
          setState((current) => ({
            ...current,
            loading: false,
            error: mailErrorMessage(
              cause,
              t('errors.requestFailed', {
                defaultValue: 'Mail request failed.',
              }),
            ),
          }));
      },
    );
    return () => {
      active = false;
    };
  }, [mail, t, version]);
  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true, error: undefined }));
    setVersion((current) => current + 1);
  }, []);
  return { ...state, reload };
}

function SignaturesTab({
  onDirtyChange,
  onOpenAccounts,
}: {
  readonly onDirtyChange: (dirty: boolean) => void;
  readonly onOpenAccounts: () => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const { accounts, loading, error: loadError, reload } = useOwnAccounts();
  const [error, setError] = useState<string>();
  if (loadError) return <TabError message={loadError} onRetry={reload} />;
  // Until the accounts are known the tab shows their shape, not an empty state that may be wrong.
  if (loading) return <SkeletonRows rows={3} />;
  if (accounts.length === 0)
    return (
      <Card>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <PenLine aria-hidden='true' />
            </EmptyMedia>
            <EmptyTitle>
              {t('settings.accounts.emptyTitle', {
                defaultValue: 'No accounts connected',
              })}
            </EmptyTitle>
            <EmptyDescription>
              {t('personal.signaturesNeedAccount', {
                defaultValue:
                  'A signature belongs to a mail account. Connect an account first.',
              })}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={onOpenAccounts} type='button' variant='outline'>
              {t('personal.goToAccounts', { defaultValue: 'Go to Accounts' })}
            </Button>
          </EmptyContent>
        </Empty>
      </Card>
    );
  return (
    <div className='space-y-4'>
      <MailFormError message={error} />
      <MailSignatureManager
        accounts={accounts}
        onDirtyChange={onDirtyChange}
        onError={setError}
      />
    </div>
  );
}

/** The person's own sends (scheduled and bulk ones by batch) and synchronizations, with retry and cancel. */
function ActivityTab(): ReactElement {
  const { can: canSend } = useCan(MAIL_ACCESS.send);
  const mail = useMailClient();
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const { accounts, loading: accountsLoading } = useOwnAccounts();
  const [kind, setKind] = useState<'sends' | 'syncs'>('sends');
  const [busyId, setBusyId] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const accountLabels = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.address])),
    [accounts],
  );
  const loadSubmissions = useCallback(
    (page: number, pageSize: number) =>
      mail.listSubmissionsPage({ page, pageSize, groupByBatch: true }),
    [mail],
  );
  const loadRuns = useCallback(
    (page: number, pageSize: number) =>
      mail.listSyncRunsPage({ page, pageSize }),
    [mail],
  );
  const submissions = useMailLogPage(loadSubmissions);
  const runs = useMailLogPage(loadRuns);
  useRealtimeRefresh(MAIL_REALTIME_TOPIC, () => {
    submissions.reload();
    runs.reload();
  });
  const act = (id: string, action: () => Promise<unknown>): void => {
    setBusyId(id);
    setActionError(undefined);
    void action()
      .then(() => (kind === 'sends' ? submissions.reload() : runs.reload()))
      .catch((cause: unknown) =>
        setActionError(
          mailErrorMessage(
            cause,
            t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
          ),
        ),
      )
      .finally(() => setBusyId(undefined));
  };
  // Until the accounts arrive an address is not known yet, which a dash would misreport as missing.
  const accountLabel = (accountId: string): ReactNode =>
    accountsLoading ? (
      <Skeleton className='h-3.5 w-36' />
    ) : (
      (accountLabels.get(accountId) ?? '—')
    );
  const current = kind === 'sends' ? submissions : runs;
  return (
    <Card className='overflow-hidden'>
      <div className='flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3'>
        <Tabs
          onValueChange={(value) => setKind(value as typeof kind)}
          value={kind}
        >
          <TabsList
            activateOnFocus
            aria-label={t('pages.accounts.tabs.activity', {
              defaultValue: 'Activity',
            })}
          >
            {(['sends', 'syncs'] as const).map((value) => (
              <TabsTrigger key={value} value={value}>
                {t(`pages.activity.${value}`, { defaultValue: value })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <RefreshButton
          label={t('actions.refresh', { defaultValue: 'Refresh' })}
          onRefresh={current.reload}
          refreshing={current.loading}
        />
      </div>
      {current.error || actionError ? (
        <div className='border-b px-4 py-3'>
          <MailFormError message={actionError ?? current.error} />
        </div>
      ) : null}
      {kind === 'sends' ? (
        <MailOwnSubmissionsTable
          accountLabel={accountLabel}
          actions={
            canSend
              ? {
                  busyId,
                  onRetry: (submission: MailSubmissionLogView) =>
                    act(submission.id, () =>
                      mail.retrySubmission(submission.id),
                    ),
                  onCancel: (submission: MailSubmissionLogView) =>
                    act(submission.id, () =>
                      mail.cancelSubmission(submission.id),
                    ),
                }
              : {}
          }
          loading={submissions.loading}
          submissions={submissions.items}
        />
      ) : (
        <MailSyncRunsTable
          accountLabel={accountLabel}
          actions={{
            busyId,
            onRetry: (run: MailSyncRunView) =>
              act(run.id, () => mail.retrySyncRun(run.id)),
            onCancel: (run: MailSyncRunView) =>
              act(run.id, () => mail.cancelSyncRun(run.id)),
          }}
          loading={runs.loading}
          runs={runs.items}
        />
      )}
      <MailLogPagination
        loading={current.loading}
        onPageChange={current.setPage}
        onPageSizeChange={current.setPageSize}
        page={current.page}
        pageSize={current.pageSize}
        total={current.total}
      />
    </Card>
  );
}
