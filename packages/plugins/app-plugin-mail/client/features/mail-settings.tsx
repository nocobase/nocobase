import { useTranslation } from '@nocobase/i18n/client';
import { AlertTriangle, BookOpen, Plus, X } from 'lucide-react';
import {
  useCallback,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { MailPageTabs } from '../components/mail-page-tabs.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { RefreshButton } from '../components/refresh-button.js';
import { Button } from '../components/ui/button.js';
import {
  useDismissedFailures,
  type MailFailureKind,
} from '../hooks/use-dismissed-failures.js';
import {
  MAIL_SETTINGS_TABS,
  type useMailSettings,
} from '../hooks/use-mail-settings.js';
import type { MailAdminAccountView } from '../mail-client.js';
import { mailProviderName } from '../lib/mail-provider-label.js';
import { AccountsTab } from './settings/accounts-tab.js';
import { MailGuideDialog } from './settings/guide-dialog.js';
import {
  RUNTIME_GUIDE_TAB,
  type MailGuideTab,
  type MailSettingsProvider,
} from './settings/model.js';
import { SubmissionsTab, SyncRunsTab } from './settings/logs-tab.js';
import { ProviderFormDialog } from './settings/provider-form-dialog.js';
import { ProviderDialog, ProvidersTab } from './settings/providers-tab.js';
import { RuntimeTab } from './settings/runtime-tab.js';

/**
 * Renders the Mail Settings using the caller's state: Providers and the runtime configuration, changed here by those who
 * may, and every member's accounts and their sync and send logs. Each tab loads and fails on its own; the
 * header's refresh reloads all of them.
 */
export function MailSettingsView<TExtra extends string>({
  state,
  t,
  headerActions,
}: {
  readonly state: ReturnType<typeof useMailSettings<TExtra>>;
  readonly t: ReturnType<typeof useTranslation>['t'];
  /** Shown before Refresh. */
  readonly headerActions?: ReactNode;
}): ReactElement {
  const {
    tab,
    setTab,
    extraTabs,
    overview,
    accounts,
    failures,
    members,
    refresh,
    refreshKey,
    asOf,
    filters,
    filtersKey,
    open,
  } = state;
  const [provider, setProvider] = useState<MailSettingsProvider>();
  const [guide, setGuide] = useState<{ open: boolean; tab: MailGuideTab }>({
    open: false,
    tab: '',
  });
  // A Provider to edit, or `'new'` to add one.
  const [editing, setEditing] = useState<MailSettingsProvider | 'new'>();
  const [tabLoading, setTabLoading] = useState(false);
  const openGuide = (next: MailGuideTab = '') =>
    setGuide({ open: true, tab: next });

  const accountLabel = useCallback(
    (accountId: string): ReactNode => {
      const account = accounts.data?.find((item) => item.id === accountId);
      if (!account)
        return <code className='font-mono text-xs'>{accountId}</code>;
      return (
        <span>
          <span
            className='block wrap-anywhere md:max-w-80 md:truncate'
            title={account.address}
          >
            {account.address}
          </span>
          {account.ownerName ? (
            <span className='block text-xs text-muted-foreground'>
              {account.ownerName}
            </span>
          ) : null}
        </span>
      );
    },
    [accounts.data],
  );
  const showRuns = (account: MailAdminAccountView) =>
    open('syncRuns', {
      logs: {
        userId: account.userId,
        account: { id: account.id, label: account.address },
      },
    });

  const reauthorization = overview.data?.accounts.reauthorizationRequired ?? 0;
  const syncFailures = failures.data?.syncRuns ?? 0;
  const sendFailures = failures.data?.submissions ?? 0;
  // A dismissed kind of failure stays out of the banner until one fails after the latest it showed; ISO times sort as text.
  const [dismissed, setDismissed] = useDismissedFailures();
  const latest = failures.data?.latest ?? {};
  const shown = (kind: MailFailureKind, count: number) =>
    count > 0 && !(latest[kind] && latest[kind] <= (dismissed[kind] ?? ''));
  const showSyncFailures = shown('syncRuns', syncFailures);
  const showSendFailures = shown('submissions', sendFailures);
  const dismiss = (kinds: readonly MailFailureKind[]) =>
    setDismissed(
      Object.fromEntries(
        kinds.flatMap((kind) => (latest[kind] ? [[kind, latest[kind]]] : [])),
      ),
    );
  const configuredProviders =
    overview.data?.providers.filter((item) => item.source === 'config') ?? [];
  // The Provider being edited as last loaded; a reload answers new objects, so it is found again by name.
  const editingName = editing === 'new' ? undefined : editing?.name;
  const edited =
    editing === 'new'
      ? undefined
      : (configuredProviders.find((item) => item.name === editingName) ??
        editing);
  const alerts = [
    reauthorization
      ? t('pages.settings.alerts.reauthorization', {
          count: reauthorization,
          defaultValue:
            '{{count}} accounts need reauthorization and will not sync or send until their members reconnect',
        })
      : null,
    showSyncFailures
      ? t('pages.settings.alerts.syncFailures', {
          count: syncFailures,
          defaultValue:
            '{{count}} synchronizations failed in the last 24 hours',
        })
      : null,
    showSendFailures
      ? t('pages.settings.alerts.sendFailures', {
          count: sendFailures,
          defaultValue: '{{count}} sends failed in the last 24 hours',
        })
      : null,
  ].filter((item): item is string => Boolean(item));
  const configuration = overview.data?.configuration;
  const canEdit = Boolean(
    configuration?.storeEnabled && configuration.canManage,
  );
  // Refresh also reloads the page of accounts or logs the current tab shows, so it is busy until that page arrives.
  const loading =
    overview.loading || accounts.loading || failures.loading || tabLoading;

  return (
    <PageContainer>
      <PageHeader
        actions={
          <>
            {headerActions}
            {tab !== 'providers' || !overview.data ? null : canEdit ? (
              overview.data.providerTypes?.length ? (
                <Button
                  className='max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
                  aria-label={t('pages.settings.providers.add', {
                    defaultValue: 'Add Provider',
                  })}
                  onClick={() => setEditing('new')}
                >
                  <Plus aria-hidden='true' />
                  <span className='max-sm:sr-only'>
                    {t('pages.settings.providers.add', {
                      defaultValue: 'Add Provider',
                    })}
                  </span>
                </Button>
              ) : null
            ) : configuration?.storeEnabled ? null : (
              <Button
                className='max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0'
                aria-label={t('pages.settings.providers.howToAdd', {
                  defaultValue: 'How to add a Provider',
                })}
                onClick={() => openGuide()}
              >
                <BookOpen aria-hidden='true' />
                <span className='max-sm:sr-only'>
                  {t('pages.settings.providers.howToAdd', {
                    defaultValue: 'How to add a Provider',
                  })}
                </span>
              </Button>
            )}
            <RefreshButton
              label={t('pages.settings.refresh', { defaultValue: 'Refresh' })}
              onRefresh={refresh}
              refreshing={loading}
            />
          </>
        }
        title={t('pages.settings.title', {
          defaultValue: 'Mailboxes',
        })}
        description={t('pages.settings.description', {
          defaultValue:
            'The mail Providers members can connect, and the connection, synchronization and sending status of every account. No message content is shown here.',
        })}
      />
      {alerts.length ? (
        <div
          className='flex flex-col gap-3 rounded-lg border border-(--status-warning)/30 bg-(--status-warning-background) px-4 py-2.5 text-sm text-(--status-warning) md:flex-row md:items-center md:justify-between'
          data-slot='mail-settings-alert'
          role='status'
        >
          <p className='flex items-start gap-2'>
            <AlertTriangle
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0'
            />
            <span>
              {t('pages.settings.alerts.join', {
                defaultValue: '{{items}}.',
                items: alerts.join(
                  t('pages.settings.alerts.separator', { defaultValue: '; ' }),
                ),
              })}
            </span>
          </p>
          <div className='flex shrink-0 flex-wrap gap-2 md:justify-end'>
            {reauthorization ? (
              <Button
                onClick={() =>
                  open('accounts', {
                    accounts: { status: 'reauthorizationRequired' },
                  })
                }
                size='sm'
                variant='outline'
              >
                {t('pages.settings.alerts.showAccounts', {
                  defaultValue: 'View accounts',
                })}
              </Button>
            ) : null}
            {showSyncFailures ? (
              <Button
                onClick={() => {
                  dismiss(['syncRuns']);
                  open('syncRuns', {
                    logs: { status: 'failed', window: 'day' },
                  });
                }}
                size='sm'
                variant='outline'
              >
                {t('pages.settings.alerts.showSyncFailures', {
                  defaultValue: 'View failed synchronizations',
                })}
              </Button>
            ) : null}
            {showSendFailures ? (
              <Button
                onClick={() => {
                  dismiss(['submissions']);
                  open('submissions', {
                    logs: { status: 'failed', window: 'day' },
                  });
                }}
                size='sm'
                variant='outline'
              >
                {t('pages.settings.alerts.showSendFailures', {
                  defaultValue: 'View failed sends',
                })}
              </Button>
            ) : null}
            {showSyncFailures || showSendFailures ? (
              <Button
                aria-label={t('pages.settings.alerts.dismiss', {
                  defaultValue: 'Dismiss failures',
                })}
                onClick={() => dismiss(['syncRuns', 'submissions'])}
                size='icon-sm'
                variant='ghost'
              >
                <X aria-hidden='true' />
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <MailPageTabs
        label={t('pages.settings.title', {
          defaultValue: 'Mailboxes',
        })}
        onChange={setTab}
        tabs={[
          ...MAIL_SETTINGS_TABS.map((key) => ({
            key,
            label: t(`pages.settings.tabs.${key}`, { defaultValue: key }),
            ...(key === 'providers'
              ? { count: configuredProviders.length }
              : key === 'accounts'
                ? { count: reauthorization, countTone: 'warning' as const }
                : key === 'syncRuns'
                  ? { count: syncFailures, countTone: 'danger' as const }
                  : key === 'submissions'
                    ? { count: sendFailures, countTone: 'danger' as const }
                    : {}),
          })),
          ...extraTabs,
        ]}
        value={tab}
      >
        {tab === 'providers' ? (
          <ProvidersTab
            canEdit={canEdit}
            onEditProvider={setEditing}
            onShowAccounts={(name, status) =>
              open('accounts', { accounts: { provider: name, status } })
            }
            onShowProvider={setProvider}
            overview={overview}
          />
        ) : null}
        {tab === 'accounts' ? (
          <AccountsTab
            initialProvider={filters.accounts?.provider}
            initialStatus={filters.accounts?.status}
            key={filtersKey}
            onShowRuns={showRuns}
            onLoadingChange={setTabLoading}
            overview={overview.data}
            refreshKey={refreshKey}
          />
        ) : null}
        {tab === 'syncRuns' ? (
          <SyncRunsTab
            accountLabel={accountLabel}
            initial={filters.logs ?? {}}
            key={filtersKey}
            asOf={asOf}
            members={members}
            onChanged={failures.reload}
            onLoadingChange={setTabLoading}
          />
        ) : null}
        {tab === 'submissions' ? (
          <SubmissionsTab
            accountLabel={accountLabel}
            initial={filters.logs ?? {}}
            key={filtersKey}
            asOf={asOf}
            members={members}
            onChanged={failures.reload}
            onLoadingChange={setTabLoading}
          />
        ) : null}
        {tab === 'runtime' ? (
          <RuntimeTab
            canEdit={canEdit}
            onOpenGuide={
              configuration?.storeEnabled
                ? undefined
                : () => openGuide(RUNTIME_GUIDE_TAB)
            }
            overview={overview}
          />
        ) : null}
        {extraTabs.find(({ key }) => key === tab)?.content}
      </MailPageTabs>
      {editing && overview.data ? (
        <ProviderFormDialog
          callbackUrl={overview.data.runtime.oauthCallbackUrl.value}
          names={configuredProviders
            .filter((item) => item.name !== editingName)
            .map((item) => mailProviderName(item, t))}
          keys={configuredProviders.map(({ name }) => name)}
          onClose={() => setEditing(undefined)}
          onConflict={overview.reload}
          onSaved={() => {
            setEditing(undefined);
            overview.reload();
          }}
          provider={edited}
          types={overview.data.providerTypes ?? []}
          revision={configuration?.revision ?? ''}
        />
      ) : null}
      <ProviderDialog
        callbackUrl={overview.data?.runtime.oauthCallbackUrl.value ?? ''}
        onClose={() => setProvider(undefined)}
        onOpenGuide={
          configuration?.storeEnabled
            ? undefined
            : (type) => {
                setProvider(undefined);
                openGuide(type);
              }
        }
        provider={provider}
      />
      <MailGuideDialog
        callbackUrl={overview.data?.runtime.oauthCallbackUrl.value ?? ''}
        onOpenChange={(next) =>
          setGuide((current) => ({ ...current, open: next }))
        }
        onTabChange={(next) =>
          setGuide((current) => ({ ...current, tab: next }))
        }
        open={guide.open}
        tab={guide.tab}
        types={(overview.data?.providers ?? []).map((item) => item.type)}
      />
    </PageContainer>
  );
}
