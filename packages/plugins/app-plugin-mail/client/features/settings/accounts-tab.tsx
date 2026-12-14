import { useTranslation } from '@nocobase/i18n/client';
import { Search, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';

import { MailDataList } from '../../components/mail-data-list.js';
import { MailSelect } from '../../components/mail-select.js';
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
import { useMailLogPage } from '../../hooks/use-mail-log-page.js';
import { formatMailDateTime } from '../../lib/mail-format.js';
import { cn } from '../../lib/utils.js';
import {
  mailAdminAccountStatus,
  type MailAdminAccountView,
  type MailSettingsOverview,
} from '../../mail-client.js';
import { MAIL_PLUGIN_NS } from '../../namespace.js';
import { useMailClient } from '../../runtime.js';
import { useProviderTitle } from './hooks.js';
import { MAIL_ADMIN_ACCOUNT_STATUSES } from './model.js';
import { TabError } from '../../components/mail-tab-error.js';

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
}: {
  readonly overview?: MailSettingsOverview;
  readonly initialStatus?: string;
  readonly initialProvider?: string;
  readonly refreshKey: number;
  readonly onShowRuns: (account: MailAdminAccountView) => void;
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
  // The page header's refresh reloads the page shown, keeping the filters.
  const [refreshed, setRefreshed] = useState(refreshKey);
  if (refreshed !== refreshKey) {
    setRefreshed(refreshKey);
    accounts.reload();
  }
  const providers = (overview?.providers ?? []).filter(
    (item) => item.source === 'config',
  );
  const all = Object.values(statusCounts).reduce(
    (sum, count) => sum + count,
    0,
  );
  const filtered = Boolean(status || provider || query.trim());
  return (
    <div className='space-y-4'>
      <div
        aria-label={t('pages.settings.accounts.status', {
          defaultValue: 'Status',
        })}
        className='flex flex-wrap gap-2'
        role='group'
      >
        {(['', ...MAIL_ADMIN_ACCOUNT_STATUSES] as const).map((value) => {
          const count = value ? (statusCounts[value] ?? 0) : all;
          if (value && !count && status !== value) return null;
          const selected = status === value;
          return (
            <Button
              aria-pressed={selected}
              className='rounded-full'
              key={value || 'all'}
              onClick={() => setStatus(value)}
              size='sm'
              variant={selected ? 'default' : 'outline'}
            >
              {value
                ? t(`pages.settings.accounts.statuses.${value}`, {
                    defaultValue: value,
                  })
                : t('pages.settings.accounts.filter.all', {
                    defaultValue: 'All',
                  })}
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums',
                  selected ? 'bg-primary-foreground/20' : 'bg-muted',
                )}
              >
                {count}
              </span>
            </Button>
          );
        })}
      </div>
      <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center'>
        <InputGroup className='h-9 sm:w-72'>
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
          options={[
            {
              value: '',
              label: t('pages.settings.accounts.allProviders', {
                defaultValue: 'All Providers',
              }),
            },
            ...providers.map((item) => ({
              value: item.name,
              label: `${providerTitle(item)} · ${item.name}`,
            })),
          ]}
          searchable
          value={provider}
        />
        {filtered ? (
          <Button
            onClick={() => {
              setStatus('');
              setProvider('');
              setQuery('');
              setSearch('');
            }}
            size='sm'
            variant='ghost'
          >
            {t('pages.settings.clearFilters', {
              defaultValue: 'Clear filters',
            })}
          </Button>
        ) : null}
      </div>
      {accounts.error ? (
        <TabError message={accounts.error} onRetry={accounts.reload} />
      ) : null}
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
              return (
                <span className='inline-flex flex-wrap items-baseline gap-x-1.5'>
                  {providerTitle({
                    type: account.provider.type,
                    label: configured?.label,
                  })}
                  <code className='font-mono text-xs text-muted-foreground'>
                    {account.provider.name}
                  </code>
                </span>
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
                className='h-auto p-0 text-primary hover:bg-transparent hover:underline'
                onClick={() => onShowRuns(account)}
                variant='ghost'
              >
                {t('pages.settings.accounts.showRuns', {
                  defaultValue: 'Sync logs',
                })}
              </Button>
            ),
          },
        ]}
        empty={
          filtered
            ? t('pages.settings.accounts.noMatches', {
                defaultValue: 'No accounts match these filters.',
              })
            : t('pages.settings.accounts.empty', {
                defaultValue: 'No member has connected an account yet.',
              })
        }
        loading={accounts.loading}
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
            'Administrators cannot authorize or remove members’ accounts. A member reconnects their own account in Personal settings › Mail accounts.',
        })}
      </p>
    </div>
  );
}
