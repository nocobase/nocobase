import { ListEmpty, ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { Mail, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { MailDataList } from '../../components/mail-data-list.js';
import { MailSelect } from '../../components/mail-select.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { useIsPhone } from '../../components/use-is-phone.js';
import {
  MailStatusBadge,
  type MailStatusTone,
} from '../../components/mail-status-badge.js';
import { MailTablePagination } from '../../components/mail-table-pagination.js';
import { Button } from '../../components/ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import {
  useMailLogPage,
  useReportLoading,
} from '../../hooks/use-mail-log-page.js';
import { formatMailDateTime } from '../../lib/mail-format.js';
import { mailProviderLabel } from '../../lib/mail-provider-label.js';
import {
  mailAdminAccountStatus,
  type MailAdminAccountView,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useProviderTitle } from './hooks.js';
import { MAIL_ADMIN_ACCOUNT_STATUSES } from './model.js';
import { StatusFilter } from './shared.js';

const STATUS_TONES: Readonly<Record<string, MailStatusTone>> = {
  active: 'success',
  connecting: 'info',
  reauthorizationRequired: 'warning',
  suspended: 'neutral',
  revoked: 'danger',
  removing: 'neutral',
  removalFailed: 'danger',
};

/** The search waits this long after the last keystroke before it asks the server. */
const SEARCH_DELAY_MS = 300;

/** An account's status as a badge, with failed removals in red. */
export function MailAdminAccountStatusBadge({
  account,
}: {
  readonly account: Pick<MailAdminAccountView, 'status' | 'removalFailed'>;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const status = mailAdminAccountStatus(account);
  return (
    <MailStatusBadge
      label={t(`status.account.${status}`, { defaultValue: status })}
      tone={STATUS_TONES[status] ?? 'neutral'}
    />
  );
}

/** Every member's accounts, filtered by status, Provider and a search, one page at a time. */
export function AccountsTab({
  overview,
  initialStatus = '',
  initialProvider = '',
  refreshKey,
  onShowRuns,
  onLoadingChange,
}: {
  readonly overview?: MailSettingsOverview;
  readonly initialStatus?: string;
  readonly initialProvider?: string;
  readonly refreshKey: number;
  readonly onShowRuns: (account: MailAdminAccountView) => void;
  /** Told whether the page of accounts shown is loading, so the page header's Refresh can show it. */
  readonly onLoadingChange?: (loading: boolean) => void;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const mail = useMailClient();
  const providerTitle = useProviderTitle();
  const [status, setStatus] = useState(initialStatus);
  const [provider, setProvider] = useState(initialProvider);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [statusCounts, setStatusCounts] = useState<
    Readonly<Record<string, number>>
  >({});
  useEffect(() => {
    const next = query.trim();
    if (next === search) return;
    const timer = window.setTimeout(() => setSearch(next), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query, search]);
  const load = useCallback(
    async (page: number, pageSize: number) => {
      const result = await mail.listManagedAccountsPage({
        page,
        pageSize,
        ...(status ? { statuses: [status] } : {}),
        ...(provider ? { provider } : {}),
        ...(search ? { q: search } : {}),
      });
      setStatusCounts(result.statusCounts);
      return { items: result.items, total: result.total };
    },
    [mail, provider, search, status],
  );
  const accounts = useMailLogPage(load);
  useReportLoading(onLoadingChange, accounts.loading);
  // The page header's refresh reloads the page shown, keeping the filters.
  const [refreshed, setRefreshed] = useState(refreshKey);
  if (refreshed !== refreshKey) {
    setRefreshed(refreshKey);
    accounts.reload();
  }
  const providers = (overview?.providers ?? []).filter(
    (item) => item.source === 'config',
  );
  // The applied search counts until a cleared one has been read again.
  const filtered = Boolean(status || provider || query.trim() || search);
  const clearFilters = () => {
    setStatus('');
    setProvider('');
    setQuery('');
    setSearch('');
  };
  const isEmpty =
    !accounts.loading && !accounts.error && accounts.total === 0 && !filtered;
  // The message in place of the list clears the filters then.
  const unmatched =
    !accounts.loading && !accounts.error && accounts.items.length === 0;
  // A first read that failed leaves nothing to search or filter; a page read before keeps its filters.
  const [everRead, setEverRead] = useState(false);
  if (!everRead && !accounts.loading && !accounts.error) setEverRead(true);
  const unread = Boolean(accounts.error) && !everRead;
  const statusOptions = [
    {
      value: '',
      label: t('pages.settings.accounts.filter.all', {
        defaultValue: 'All',
      }),
      count: Object.values(statusCounts).reduce((sum, count) => sum + count, 0),
    },
    ...MAIL_ADMIN_ACCOUNT_STATUSES.filter(
      (value) => statusCounts[value] || value === status,
    ).map((value) => ({
      value,
      label: t(`pages.settings.accounts.statuses.${value}`, {
        defaultValue: value,
      }),
      count: statusCounts[value] ?? 0,
    })),
  ];
  const isPhone = useIsPhone();
  const filterCount = (status ? 1 : 0) + (provider ? 1 : 0);
  const providerOptions = [
    {
      value: '',
      label: t('pages.settings.accounts.allProviders', {
        defaultValue: 'All Providers',
      }),
    },
    ...providers.map((item) => ({
      value: item.name,
      label: mailProviderLabel(item, providerTitle(item), t),
    })),
  ];
  return (
    <div className='space-y-4'>
      {isEmpty || unread ? null : isPhone ? (
        <div className='flex items-center gap-2'>
          <InputGroup className='min-w-0 flex-1'>
            <InputGroupAddon>
              <Search aria-hidden='true' />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={t('pages.settings.accounts.search', {
                defaultValue: 'Member or address',
              })}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('pages.settings.accounts.search', {
                defaultValue: 'Member or address',
              })}
              value={query}
            />
            {query ? (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  aria-label={t('pages.settings.clearSearch', {
                    defaultValue: 'Clear search',
                  })}
                  onClick={() => setQuery('')}
                  size='icon-xs'
                >
                  <X aria-hidden='true' />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
          <MobileFilterSheet
            title={t('workspace.filter', { defaultValue: 'Filter' })}
            count={filterCount}
            clearLabel={t('pages.settings.clearFilters', {
              defaultValue: 'Clear filters',
            })}
            onClear={clearFilters}
          >
            {statusOptions.length > 1 ? (
              <MobileFilterField
                label={t('pages.settings.accounts.status', {
                  defaultValue: 'Status',
                })}
              >
                <MailSelect
                  aria-label={t('pages.settings.accounts.status', {
                    defaultValue: 'Status',
                  })}
                  className='w-full'
                  onValueChange={setStatus}
                  options={statusOptions.map((option) => ({
                    value: option.value,
                    label:
                      option.count !== undefined
                        ? `${option.label} (${option.count})`
                        : option.label,
                  }))}
                  value={status}
                />
              </MobileFilterField>
            ) : null}
            <MobileFilterField
              label={t('pages.settings.accounts.provider', {
                defaultValue: 'Provider',
              })}
            >
              <MailSelect
                aria-label={t('pages.settings.accounts.provider', {
                  defaultValue: 'Provider',
                })}
                className='w-full'
                emptyText={t('pages.settings.noMatches', {
                  defaultValue: 'No matches',
                })}
                onValueChange={setProvider}
                options={providerOptions}
                searchable
                value={provider}
              />
            </MobileFilterField>
          </MobileFilterSheet>
        </div>
      ) : (
        <>
          {/* Only "All" and no chosen status: there is nothing to choose, so the row is left out. A chosen status stays
              listed, even at 0, so it can be cleared. */}
          {statusOptions.length > 1 ? (
            <StatusFilter
              label={t('pages.settings.accounts.status', {
                defaultValue: 'Status',
              })}
              onChange={setStatus}
              options={statusOptions}
              value={status}
            />
          ) : null}
          <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
            <InputGroup className='sm:w-72'>
              <InputGroupAddon>
                <Search aria-hidden='true' />
              </InputGroupAddon>
              <InputGroupInput
                aria-label={t('pages.settings.accounts.search', {
                  defaultValue: 'Member or address',
                })}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('pages.settings.accounts.search', {
                  defaultValue: 'Member or address',
                })}
                value={query}
              />
              {query ? (
                <InputGroupAddon align='inline-end'>
                  <InputGroupButton
                    aria-label={t('pages.settings.clearSearch', {
                      defaultValue: 'Clear search',
                    })}
                    onClick={() => setQuery('')}
                    size='icon-xs'
                  >
                    <X aria-hidden='true' />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
            <MailSelect
              aria-label={t('pages.settings.accounts.provider', {
                defaultValue: 'Provider',
              })}
              className='sm:w-60'
              emptyText={t('pages.settings.noMatches', {
                defaultValue: 'No matches',
              })}
              onValueChange={setProvider}
              options={providerOptions}
              searchable
              value={provider}
            />
            {filtered && !unmatched ? (
              <Button onClick={clearFilters} variant='ghost'>
                {t('pages.settings.clearFilters', {
                  defaultValue: 'Clear filters',
                })}
              </Button>
            ) : null}
          </div>
        </>
      )}
      <MailDataList
        columns={[
          {
            key: 'account',
            header: t('pages.logs.accountMember', {
              defaultValue: 'Account · member',
            }),
            cell: (account) => (
              <span className='grid'>
                <span className='break-all font-medium'>{account.address}</span>
                <span className='text-xs text-muted-foreground'>
                  {account.ownerName ?? account.userId}
                </span>
              </span>
            ),
          },
          {
            key: 'provider',
            header: t('pages.settings.accounts.provider', {
              defaultValue: 'Provider',
            }),
            cell: (account) => {
              const configured = overview?.providers.find(
                (item) => item.name === account.provider.name,
              );
              return mailProviderLabel(
                configured ?? account.provider,
                providerTitle({
                  type: account.provider.type,
                  label: configured?.label,
                }),
                t,
              );
            },
          },
          {
            key: 'status',
            header: t('pages.settings.accounts.status', {
              defaultValue: 'Status',
            }),
            cell: (account) => (
              <MailAdminAccountStatusBadge account={account} />
            ),
          },
          {
            key: 'lastSynced',
            header: t('pages.settings.accounts.lastSynced', {
              defaultValue: 'Last synchronized',
            }),
            className: 'whitespace-nowrap',
            cell: (account) => (
              <span className='text-muted-foreground'>
                {formatMailDateTime(account.lastSyncedAt)}
              </span>
            ),
          },
          {
            key: 'actions',
            header: '',
            className: 'text-right',
            cell: (account) => (
              <Button
                aria-label={t('pages.settings.accounts.showRunsOf', {
                  defaultValue: 'Sync logs of {{address}}',
                  address: account.address,
                })}
                className='h-auto p-0'
                onClick={() => onShowRuns(account)}
                variant='link'
              >
                {t('pages.settings.accounts.showRuns', {
                  defaultValue: 'Sync logs',
                })}
              </Button>
            ),
          },
        ]}
        empty={
          isEmpty ? (
            <ListEmpty
              description={t('pages.settings.accounts.emptyHint', {
                defaultValue:
                  'Accounts appear here once members connect their mailboxes.',
              })}
              icon={<Mail />}
              title={t('pages.settings.accounts.empty', {
                defaultValue: 'No member has connected an account yet',
              })}
            />
          ) : (
            <ListNoResults onClear={filtered ? clearFilters : undefined} />
          )
        }
        error={accounts.error}
        loading={accounts.loading}
        onRetry={accounts.reload}
        rowKey={(account) => account.id}
        rows={accounts.items}
        slot='mail-admin-account-row'
      />
      <MailTablePagination
        disabled={accounts.loading}
        onPageChange={accounts.setPage}
        onPageSizeChange={accounts.setPageSize}
        page={accounts.page}
        pageSize={accounts.pageSize}
        total={accounts.total}
      />
      <p className='text-xs text-muted-foreground'>
        {t('pages.settings.accounts.note', {
          defaultValue:
            'Administrators cannot authorize or remove members’ accounts. A member reconnects their own account in Mailboxes › Mail settings.',
        })}
      </p>
    </div>
  );
}
