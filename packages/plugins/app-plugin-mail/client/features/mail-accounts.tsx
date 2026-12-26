import {
  mailProviderLabel,
  mailProviderName,
} from '../lib/mail-provider-label.js';
import {
  ApiClientError,
  ListError,
  useRealtimeRefresh,
} from '@nocobase/app-client';
import { MAIL_REALTIME_TOPIC } from '../../shared/realtime.js';
import { PageContainer } from '../components/page-container.js';
import {
  ArrowRight,
  CircleCheckIcon,
  FileText,
  Link2,
  Mail,
  PenLine,
  Tag,
} from 'lucide-react';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { Link, useLocation, useNavigate } from 'react-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from '@nocobase/i18n/client';

import {
  MailAccountConnector,
  PageHeader,
  MailLabelManager,
  MailStatusBadge,
  MailSyncPolicyFields,
  MailSignatureManager,
  MailTemplateManager,
  type MailSyncPolicyValue,
  type MailStatusTone,
  type MailAccountCredentials,
} from '../components/index.js';
import { Button } from '../components/ui/button.js';
import { Card } from '../components/ui/card.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../components/ui/empty.js';
import { Alert, AlertDescription } from '../components/ui/alert.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { MAIL_ACCESS } from '../../shared/access.js';
import { useMailDiscardConfirm } from '../hooks/use-mail-discard-confirm.js';
import { useMailPageHref } from '../hooks/use-mail-accounts-href.js';
import { notifyMailNavigationChanged } from '../hooks/use-mail-navigation.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import {
  mailErrorMessage,
  type MailAccountView,
  type MailProviderView,
  type MailSyncRunView,
} from '../mail-client.js';
import { MailConfirmDialog } from '../components/mail-confirm-dialog.js';
import { MailFormError } from '../components/mail-form-error.js';
import { SkeletonRows } from '../components/mail-skeleton-rows.js';
import { RefreshButton } from '../components/refresh-button.js';
import { RowActions } from '../components/row-actions.js';
import { syncRunTone } from '../lib/mail-log-tone.js';
import { MailDataList } from '../components/mail-data-list.js';
import { MailPagination } from '../components/mail-pagination.js';
import { MailReauthorizationNotice } from '../components/mail-reauthorization-notice.js';
import { MailSyncFoldersDialog } from '../components/mail-sync-folders-dialog.js';
import { useMailTablePage } from '../hooks/use-mail-table-page.js';
import { mailSyncDateMonthsAgo } from '../../shared/mail-sync-date.js';
import { useMailClient } from '../runtime.js';

export interface MailAccountsPageProps {
  readonly providerKeys?: readonly string[];
  readonly credentialDefaults?: Pick<
    MailAccountCredentials,
    'username' | 'password'
  >;
  /**
   * Renders the accounts inside a page that has its own title and its own tabs for templates, signatures and labels,
   * such as the plugin's Mail settings page: no page title and no buttons opening those managers.
   */
  readonly embedded?: boolean;
}

/** Renders the default Mail Accounts content. */
export function MailAccountsView({
  t,
  providerKeys,
  credentialDefaults,
  embedded = false,
}: MailAccountsPageProps & {
  readonly t: ReturnType<typeof useTranslation>['t'];
}): ReactElement {
  const mail = useMailClient();
  const [providers, setProviders] = useState<readonly MailProviderView[]>([]);
  const [accounts, setAccounts] = useState<readonly MailAccountView[]>([]);
  const accountPage = useMailTablePage(accounts);
  const [loading, setLoading] = useState(true);
  // Until the first read succeeds nothing is known about the accounts: no count, no empty state and no way to connect one.
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [connectingProviderName, setConnectingProviderName] =
    useState<string>();
  const [syncing, setSyncing] = useState<string>();
  const [updatingAccountId, setUpdatingAccountId] = useState<string>();
  const [syncRuns, setSyncRuns] = useState<SyncRuns>({});
  // The runs the page follows, current as soon as they change, so a status answer that arrives after its run was
  // replaced, such as by the initial run of a new scope, is recognised before it shows anything.
  const syncRunsRef = useRef<SyncRuns>({});
  const updateSyncRuns = useCallback(
    (update: (current: SyncRuns) => SyncRuns) => {
      syncRunsRef.current = update(syncRunsRef.current);
      setSyncRuns(syncRunsRef.current);
    },
    [],
  );
  const isFollowed = (run: MailSyncRunView): boolean =>
    syncRunsRef.current[run.accountId]?.id === run.id;
  const [policy, setPolicy] = useState<MailSyncPolicyValue>(() => ({
    receivedAfter: mailSyncDateMonthsAgo(1),
  }));
  const [showConnector, setShowConnector] = useState(false);
  const [submittingCredentials, setSubmittingCredentials] = useState(false);
  const [connectorDirty, setConnectorDirty] = useState(false);
  const connectorDiscard = useMailDiscardConfirm(connectorDirty);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showLabels, setShowLabels] = useState(false);
  const [showSignatures, setShowSignatures] = useState(false);
  const [accountToRemove, setAccountToRemove] = useState<MailAccountView>();
  const [folderAccount, setFolderAccount] = useState<MailAccountView>();
  const [accountToDeactivate, setAccountToDeactivate] =
    useState<MailAccountView>();
  const [removingAccountId, setRemovingAccountId] = useState<string>();
  const [error, setError] = useState<string>();
  // A failed connection is told inside the connect drawer only, where it was started.
  const [connectError, setConnectError] = useState<string>();
  const [connectFooter, setConnectFooter] = useState<HTMLElement | null>(null);
  // What an OAuth Provider's return address says, read once: the address is cleaned at once, so a reload or a shared
  // link does not tell of the connection again.
  const location = useLocation();
  const navigate = useNavigate();
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [authorizationReturn] = useState(() =>
    readAuthorizationReturn(new URLSearchParams(location.search)),
  );
  const [authorizationNotice, setAuthorizationNotice] = useState(
    authorizationReturn.notice,
  );
  // Through the router, so a later change of its query, such as switching tabs, cannot copy the parameters back. The
  // other parameters and the hash stay.
  useEffect(() => {
    const current = new URLSearchParams(location.search);
    if (!AUTHORIZATION_RETURN_PARAMS.some((name) => current.has(name))) return;
    for (const name of AUTHORIZATION_RETURN_PARAMS) current.delete(name);
    const search = current.toString();
    void navigate(
      { search: search ? `?${search}` : '', hash: location.hash },
      { replace: true },
    );
  }, [location.hash, location.search, navigate]);
  const mailHref = useMailPageHref('mail');
  const settingsHref = useMailPageHref('mailSettings');
  const { can: canReadSettings } = useCan(MAIL_ACCESS.settingsRead);

  const refresh = useCallback((): void => {
    setLoading(true);
    setError(undefined);
    void Promise.all([mail.listProviders(), mail.listAccounts()])
      .then(([nextProviders, nextAccounts]) => {
        setProviders(
          nextProviders.filter((provider) =>
            matchesProvider(provider, providerKeys),
          ),
        );
        setAccounts(
          nextAccounts.filter((account) =>
            matchesProvider(account.provider, providerKeys),
          ),
        );
        setLoaded(true);
        setLoadError(undefined);
      })
      .catch((cause: unknown) => {
        setLoadError(
          mailErrorMessage(
            cause,
            t('errors.requestFailed', {
              defaultValue: 'Mail request failed.',
            }),
          ),
        );
      })
      .finally(() => setLoading(false));
  }, [mail, providerKeys, t]);

  useEffect(() => {
    void Promise.resolve().then(refresh);
  }, [refresh]);
  // A connected, changed or removed account also changes the Mail navigation beside this page.
  const refreshAndNotify = (): void => {
    refresh();
    notifyMailNavigationChanged();
  };

  // Returning from an OAuth Provider: continue with the folder selection of the account it connected.
  const [offerFolderSelection, setOfferFolderSelection] = useState(
    authorizationNotice === 'success',
  );
  useEffect(() => {
    if (!offerFolderSelection || loading) return;
    const connectedId = authorizationReturn.accountId;
    const waiting = accounts.find(
      (account) =>
        account.id === connectedId &&
        account.status === 'active' &&
        account.syncFolderIds?.length === 0,
    );
    void Promise.resolve().then(() => {
      setOfferFolderSelection(false);
      if (waiting) setFolderAccount(waiting);
    });
  }, [accounts, authorizationReturn, loading, offerFolderSelection]);

  const syncRefresh = useRealtimeRefresh(
    MAIL_REALTIME_TOPIC,
    async (signal) => {
      const activeRuns = Object.values(syncRuns).filter(
        (run) => run.status === 'pending' || run.status === 'running',
      );
      if (activeRuns.length === 0) return undefined;
      await Promise.all(
        activeRuns.map((run) =>
          mail.getSyncRun(run.id).then(
            (nextRun) => {
              if (signal.aborted || !isFollowed(run)) return;
              updateSyncRuns((current) => ({
                ...current,
                [nextRun.accountId]: nextRun,
              }));
              if (
                nextRun.status !== 'pending' &&
                nextRun.status !== 'running'
              ) {
                setSyncing((current) =>
                  current === nextRun.accountId ? undefined : current,
                );
              }
            },
            (cause: unknown) => {
              // A replaced run's failure is neither shown nor retried.
              if (signal.aborted || !isFollowed(run)) return;
              setError(
                mailErrorMessage(
                  cause,
                  t('errors.requestFailed', {
                    defaultValue: 'Mail request failed.',
                  }),
                ),
              );
              if (
                !(cause instanceof ApiClientError) ||
                cause.status >= 500 ||
                cause.status === 408 ||
                cause.status === 429
              )
                throw cause;
              updateSyncRuns((current) => {
                const next = { ...current };
                delete next[run.accountId];
                return next;
              });
              setSyncing((current) =>
                current === run.accountId ? undefined : current,
              );
            },
          ),
        ),
      );
    },
    {
      enabled: Object.values(syncRuns).some(
        (run) => run.status === 'pending' || run.status === 'running',
      ),
      refreshIntervalMs: 60_000,
    },
  );

  const hasRemovingAccounts = accounts.some(
    (account) => account.status === 'removing',
  );
  const removalRefresh = useRealtimeRefresh(
    MAIL_REALTIME_TOPIC,
    async (signal) => {
      const next = await mail.listAccounts();
      if (!signal.aborted)
        setAccounts(
          next.filter((account) =>
            matchesProvider(account.provider, providerKeys),
          ),
        );
    },
    { enabled: hasRemovingAccounts, refreshIntervalMs: 60_000 },
  );

  const providerLabels = useMemo(
    () =>
      new Map(
        providers.map(
          (provider) =>
            [
              providerKey(provider),
              mailProviderLabel(provider, provider.label, t),
            ] as const,
        ),
      ),
    [providers, t],
  );
  const connect = (provider: MailProviderView): void => {
    setAuthorizationNotice(undefined);
    setConnectingProviderName(provider.name);
    setConnectError(undefined);
    void mail
      .startAuthorization({
        type: provider.type,
        name: provider.name,
        initialSyncReceivedAfter: toSyncDate(policy.receivedAfter),
        // The folders are chosen once the account is connected and its folder list is known.
        syncFolderIds: [],
      })
      .then((authorization) => {
        window.location.assign(authorization.authorizationUrl);
      })
      .catch((cause: unknown) => {
        setConnectError(
          mailErrorMessage(
            cause,
            t('errors.authorizationFailed', {
              defaultValue: 'Could not start mail authorization.',
            }),
          ),
        );
        setConnectingProviderName(undefined);
      });
  };

  const connectWithCredentials = (
    provider: MailProviderView,
    credentials: MailAccountCredentials,
  ): void => {
    setAuthorizationNotice(undefined);
    setConnectingProviderName(provider.name);
    setConnectError(undefined);
    setSubmittingCredentials(true);
    void mail
      .connectAccount({
        type: provider.type,
        name: provider.name,
        initialSyncReceivedAfter: toSyncDate(policy.receivedAfter),
        syncFolderIds: [],
        ...credentials,
      })
      .then((account) => {
        setAuthorizationNotice('success');
        setConnectingProviderName(undefined);
        setShowConnector(false);
        setFolderAccount(account);
        refreshAndNotify();
      })
      .catch((cause: unknown) => {
        setConnectError(
          mailErrorMessage(
            cause,
            t('errors.authorizationFailed', {
              defaultValue: 'Could not connect the mail account.',
            }),
          ),
        );
        setConnectingProviderName(undefined);
      })
      .finally(() => setSubmittingCredentials(false));
  };

  // Synchronizing always confirms the scope first; the dialog starts the run or saves a changed scope.
  const startSync = (account: MailAccountView): void => {
    setError(undefined);
    setFolderAccount(account);
  };

  const updateAccount = (
    account: MailAccountView,
    change: {
      readonly status?: 'active' | 'suspended';
    },
  ): void => {
    setError(undefined);
    setUpdatingAccountId(account.id);
    void mail
      .updateAccount({ accountId: account.id, ...change })
      .then(
        () => {
          setAccountToDeactivate(undefined);
          refreshAndNotify();
        },
        (cause: unknown) => {
          setError(
            mailErrorMessage(
              cause,
              t('errors.requestFailed', {
                defaultValue: 'Mail request failed.',
              }),
            ),
          );
        },
      )
      .finally(() => setUpdatingAccountId(undefined));
  };

  const requestRemoveAccount = (account: MailAccountView): void => {
    setError(undefined);
    setAccountToRemove(account);
  };

  const confirmRemoveAccount = (): void => {
    const account = accountToRemove;
    if (!account) return;

    setRemovingAccountId(account.id);
    setError(undefined);
    void mail.removeAccount(account.id).then(
      () => {
        setRemovingAccountId(undefined);
        setAccountToRemove(undefined);
        setAccounts((current) =>
          current.map((item) =>
            item.id === account.id ? { ...item, status: 'removing' } : item,
          ),
        );
        updateSyncRuns((current) => {
          const next = { ...current };
          delete next[account.id];
          return next;
        });
        setSyncing((current) => (current === account.id ? undefined : current));
        refreshAndNotify();
      },
      (cause: unknown) => {
        setRemovingAccountId(undefined);
        setError(
          mailErrorMessage(
            cause,
            t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
          ),
        );
      },
    );
  };

  // An account being connected keeps its form until the server answers, and typed credentials are not lost unasked.
  const closeConnector = (): void => {
    if (submittingCredentials) return;
    connectorDiscard.confirm(() => {
      setShowConnector(false);
      setConnectError(undefined);
    });
  };
  const openConnector = (): void => {
    setConnectError(undefined);
    setShowConnector(true);
    setShowTemplates(false);
    setShowLabels(false);
    setShowSignatures(false);
  };
  const refreshAll = (): void => {
    refresh();
    syncRefresh.retry();
    removalRefresh.retry();
  };
  const connectButton = loaded ? (
    <Button onClick={openConnector} type='button'>
      <Link2 aria-hidden='true' />
      {t('dev.associateAccount', {
        defaultValue: 'Connect account',
      })}
    </Button>
  ) : null;
  const refreshButton = (
    <RefreshButton
      label={t('actions.refresh', { defaultValue: 'Refresh' })}
      onRefresh={refreshAll}
      refreshing={loading}
    />
  );

  const reauthorizationAccounts = accounts.filter(
    (account) =>
      account.status === 'reauthorizationRequired' ||
      account.status === 'revoked',
  );

  return (
    <PageContainer className={embedded ? 'p-0 sm:p-0 md:p-0' : undefined}>
      {/* Embedded in a page with its own title, the list's own header carries the actions. */}
      {embedded ? null : (
        <PageHeader
          actions={
            // PageHeader keeps its actions on one row beside the title; five of them need more than one until it is wide.
            <div className='flex flex-wrap items-center gap-2 sm:max-w-xs sm:justify-end xl:max-w-none'>
              {connectButton}
              <Button
                onClick={() => {
                  setShowTemplates(true);
                  setShowConnector(false);
                  setShowLabels(false);
                  setShowSignatures(false);
                }}
                type='button'
                variant='outline'
              >
                <FileText aria-hidden='true' />
                {t('dev.templateManagement', {
                  defaultValue: 'Templates',
                })}
              </Button>
              <Button
                onClick={() => {
                  setShowSignatures(true);
                  setShowConnector(false);
                  setShowTemplates(false);
                  setShowLabels(false);
                  setError(undefined);
                }}
                type='button'
                variant='outline'
              >
                <PenLine aria-hidden='true' />
                {t('dev.signatureManagement', { defaultValue: 'Signatures' })}
              </Button>
              <Button
                onClick={() => {
                  setShowLabels(true);
                  setShowConnector(false);
                  setShowTemplates(false);
                  setShowSignatures(false);
                }}
                type='button'
                variant='outline'
              >
                <Tag aria-hidden='true' />
                {t('dev.labelManagement', { defaultValue: 'Labels' })}
              </Button>
              {refreshButton}
            </div>
          }
          description={t('dev.accountsDescription', {
            defaultValue:
              'Connect and manage your mail accounts and choose when to start synchronizing messages.',
          })}
          title={t('nav.devAccounts', { defaultValue: 'Mail settings' })}
        />
      )}
      {reauthorizationAccounts.length > 0 ? (
        <MailReauthorizationNotice
          action={
            <Button
              onClick={openConnector}
              size='sm'
              type='button'
              variant='outline'
            >
              {t('pages.accounts.reauthorize', {
                defaultValue: 'Reconnect',
              })}
            </Button>
          }
          message={t('pages.accounts.reauthorizationNotice', {
            addresses: reauthorizationAccounts
              .map((account) => account.address)
              .join(', '),
            defaultValue:
              'The authorization of {{addresses}} is no longer accepted: it does not synchronize or send until you connect it again with the same Provider.',
          })}
        />
      ) : null}
      {authorizationNotice === 'success' ? (
        <Alert data-tone='info' role='status'>
          <CircleCheckIcon />
          <AlertDescription className='flex flex-wrap items-center justify-between gap-3 text-foreground'>
            <span className='min-w-0'>
              {t('settings.authorizationSuccess', {
                defaultValue:
                  'Account connected. Choose the folders to sync to start importing messages. Initial synchronization may take some time; view progress in Activity.',
              })}
            </span>
            {mailHref ? (
              <Button
                nativeButton={false}
                render={<Link to={mailHref} />}
                role='link'
                size='sm'
                variant='outline'
              >
                {t('personal.goToMail', { defaultValue: 'Go to Mailboxes' })}
                <ArrowRight aria-hidden='true' />
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}
      <MailFormError
        message={
          authorizationNotice === 'failure'
            ? t('settings.authorizationFailure', {
                defaultValue:
                  'The mail account could not be connected. Try again.',
              })
            : undefined
        }
      />
      <MailFormError message={error} />
      {/* Accounts already read stay; a failed first read is told in their place below. */}
      <MailFormError message={loaded ? loadError : undefined} />

      <Card className='overflow-hidden'>
        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b px-4 py-3'>
          <h2 className='flex min-w-0 items-baseline gap-2 text-sm font-semibold'>
            {t('dev.connectedAccountsTitle', {
              defaultValue: 'Connected accounts',
            })}
            {loaded ? (
              <span className='text-xs font-normal tabular-nums text-muted-foreground'>
                {accounts.length}
              </span>
            ) : null}
          </h2>
          {embedded ? (
            <div className='flex flex-wrap items-center gap-2'>
              {connectButton}
              {refreshButton}
            </div>
          ) : null}
        </div>

        {accounts.length === 0 ? (
          !loaded && loadError ? (
            <ListError
              density='inline'
              description={loadError}
              onRetry={refresh}
              retrying={loading}
            />
          ) : loading || !loaded ? (
            <SkeletonRows className='rounded-none border-0' />
          ) : (
            <EmptyState
              description={t('dev.connectedAccountsEmptyDescription', {
                defaultValue:
                  'Select Connect account to connect your first mailbox.',
              })}
              title={t('settings.accounts.emptyTitle', {
                defaultValue: 'No accounts connected',
              })}
            />
          )
        ) : (
          <MailDataList
            className='rounded-none border-0'
            columns={[
              {
                key: 'account',
                header: t('dev.accountColumn', { defaultValue: 'Account' }),
                cell: (account) => {
                  const run = syncRuns[account.id];
                  return (
                    <AccountCell
                      account={account}
                      chooseFoldersLabel={t('settings.syncFolders.pending', {
                        defaultValue: 'Choose folders to start syncing',
                      })}
                      onChooseFolders={(account) => {
                        setError(undefined);
                        setFolderAccount(account);
                      }}
                      progress={run ? <SyncProgress run={run} /> : null}
                    />
                  );
                },
              },
              {
                key: 'provider',
                header: t('dev.providerColumn', { defaultValue: 'Provider' }),
                cell: (account) => (
                  <>
                    {providerLabels.get(providerKey(account.provider)) ??
                      mailProviderName(account.provider, t)}
                  </>
                ),
              },
              {
                key: 'status',
                header: t('dev.statusColumn', { defaultValue: 'Status' }),
                cell: (account) => (
                  <MailStatusBadge
                    label={
                      account.removalFailed
                        ? t('settings.accounts.removalFailed', {
                            defaultValue:
                              'Removal failed; retrying automatically',
                          })
                        : t(`status.account.${account.status}`, {
                            defaultValue: account.status,
                          })
                    }
                    tone={
                      account.removalFailed
                        ? 'danger'
                        : accountStatusTone(account.status)
                    }
                  />
                ),
              },
              {
                key: 'initialSync',
                header: t('dev.initialSyncColumn', {
                  defaultValue: 'Initial sync start date',
                }),
                cell: (account) =>
                  account.initialSyncReceivedAfter ? (
                    <time dateTime={account.initialSyncReceivedAfter}>
                      {account.initialSyncReceivedAfter.slice(0, 10)}
                    </time>
                  ) : (
                    <span className='text-muted-foreground'>—</span>
                  ),
              },
              {
                key: 'actions',
                header: '',
                className: 'text-right',
                cell: (account) => {
                  const run = syncRuns[account.id];
                  const removing =
                    removingAccountId === account.id ||
                    account.status === 'removing';
                  return (
                    <AccountActions
                      account={account}
                      busy={
                        removing ||
                        updatingAccountId === account.id ||
                        syncing === account.id ||
                        (run !== undefined &&
                          (run.status === 'pending' ||
                            run.status === 'running'))
                      }
                      moreLabel={t('personal.actionsFor', {
                        name: account.address,
                        defaultValue: `Actions for ${account.address}`,
                      })}
                      onRemove={requestRemoveAccount}
                      onSync={startSync}
                      onToggleStatus={(account) => {
                        if (account.status === 'suspended') {
                          updateAccount(account, { status: 'active' });
                        } else {
                          setError(undefined);
                          setAccountToDeactivate(account);
                        }
                      }}
                      removeLabel={
                        removing
                          ? t('settings.accounts.removing', {
                              defaultValue: 'Removing…',
                            })
                          : t('settings.accounts.remove', {
                              defaultValue: 'Remove account',
                            })
                      }
                      syncLabel={t('settings.accounts.sync', {
                        defaultValue: 'Sync',
                      })}
                      toggleStatusLabel={
                        account.status === 'suspended'
                          ? t('settings.accounts.activate', {
                              defaultValue: 'Activate',
                            })
                          : t('settings.accounts.deactivate', {
                              defaultValue: 'Deactivate',
                            })
                      }
                    />
                  );
                },
              },
            ]}
            // Only rendered with accounts to show.
            empty={<></>}
            loading={loading}
            rowKey={(account) => account.id}
            rows={accountPage.rows}
            slot='mail-account-row'
          />
        )}
        <MailPagination
          {...accountPage}
          disabled={
            loading || Boolean(removingAccountId) || Boolean(updatingAccountId)
          }
        />
      </Card>
      <Sheet
        open={showConnector}
        onOpenChange={(open) => {
          if (!open) closeConnector();
        }}
      >
        <SheetContent
          className='gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl'
          closeLabel={t('dev.closePanel', { defaultValue: 'Close' })}
          side='right'
        >
          <SheetHeader className='shrink-0 border-b pr-12'>
            <SheetTitle>
              {t('settings.providers.title', {
                defaultValue: 'Add mail account',
              })}
            </SheetTitle>
            <SheetDescription>
              {t('settings.providers.description', {
                defaultValue:
                  'Choose an account type, then authorize it or enter its mailbox credentials. After connecting, choose the folders to sync; messages are imported from the initial sync date. Initial sync may take some time, depending on the number of messages and network conditions. Check progress in Sync logs.',
              })}
            </SheetDescription>
          </SheetHeader>

          <div className='min-h-0 flex-1 space-y-4 overflow-y-auto p-4'>
            <MailFormError message={connectError} />
            <MailSyncPolicyFields
              labels={{
                receivedAfter: t('settings.initialSync.receivedAfter', {
                  defaultValue: 'Import messages received after',
                }),
              }}
              onChange={setPolicy}
              value={policy}
            />

            {loading && providers.length === 0 ? (
              <div
                aria-busy='true'
                aria-label={t('settings.loading', {
                  defaultValue: 'Loading mail configuration…',
                })}
                className='grid gap-2'
                role='status'
              >
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-8 w-full' />
              </div>
            ) : providers.length === 0 ? (
              <EmptyState
                action={
                  // Only someone who may see Mail settings is sent there; providers are added in config.yml.
                  canReadSettings && settingsHref ? (
                    <Button
                      nativeButton={false}
                      render={<Link to={settingsHref} />}
                      role='link'
                      variant='outline'
                    >
                      {t('personal.goToMailSettings', {
                        defaultValue: 'Go to mailbox settings',
                      })}
                      <ArrowRight aria-hidden='true' />
                    </Button>
                  ) : undefined
                }
                description={t('settings.providers.emptyDescription', {
                  defaultValue:
                    'Ask an administrator to configure a Gmail, Microsoft, or IMAP/SMTP provider.',
                })}
                title={t('settings.providers.emptyTitle', {
                  defaultValue: 'No mail providers configured',
                })}
              />
            ) : (
              <MailAccountConnector
                actionContainer={connectFooter}
                credentialDefaults={credentialDefaults}
                connectedAccountCount={(provider) =>
                  accounts.filter(
                    (account) =>
                      account.provider.type === provider.type &&
                      account.provider.name === provider.name,
                  ).length
                }
                connectingProviderName={connectingProviderName}
                labels={{
                  accountType: t('settings.providers.accountType', {
                    defaultValue: 'Account type',
                  }),
                  chooseAccountType: t('settings.providers.chooseAccountType', {
                    defaultValue: 'Select an account type',
                  }),
                  connect: t('settings.providers.connect', {
                    defaultValue: 'Connect account',
                  }),
                  connecting: t('settings.providers.connecting', {
                    defaultValue: 'Connecting…',
                  }),
                  connectedAccounts: (count) =>
                    t('settings.providers.connected', {
                      count,
                      defaultValue: '{{count}} connected',
                    }),
                  capability: (capability) =>
                    t(`capabilities.${capability}`, {
                      defaultValue: capability,
                    }),
                  configurationRequired: t(
                    'settings.providers.configurationRequired',
                    {
                      defaultValue:
                        'Ask an administrator to configure this mail provider first',
                    },
                  ),
                  emailAddress: t('settings.providers.emailAddress', {
                    defaultValue: 'Email address',
                  }),
                  username: t('settings.providers.username', {
                    defaultValue: 'Username (optional)',
                  }),
                  usernameDescription: t(
                    'settings.providers.usernameDescription',
                    {
                      defaultValue:
                        'Usually your email address. Leave blank to use the email address you entered.',
                    },
                  ),
                  password: t('settings.providers.password', {
                    defaultValue: 'Password',
                  }),
                  showPassword: t('personal.showPassword', {
                    defaultValue: 'Show password',
                  }),
                  hidePassword: t('personal.hidePassword', {
                    defaultValue: 'Hide password',
                  }),
                  displayName: t('settings.providers.displayName', {
                    defaultValue: 'Sender name (optional)',
                  }),
                }}
                onConnect={connect}
                onDirtyChange={setConnectorDirty}
                onConnectCredentials={connectWithCredentials}
                onConnected={() => {
                  setShowConnector(false);
                  refreshAndNotify();
                }}
                receivedAfter={toSyncDay(policy.receivedAfter)}
                providers={providers}
              />
            )}
          </div>
          <SheetFooter className='flex-row flex-wrap justify-end border-t'>
            <Button onClick={closeConnector} type='button' variant='outline'>
              {t('settings.syncFolders.cancel', { defaultValue: 'Cancel' })}
            </Button>
            {/* The connect button of the chosen account type lands here. */}
            <div className='contents' ref={setConnectFooter} />
          </SheetFooter>
          {connectorDiscard.dialog}
        </SheetContent>
      </Sheet>

      <Sheet open={showLabels} onOpenChange={setShowLabels}>
        <SheetContent
          className='gap-0 overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-4xl'
          closeLabel={t('dev.closePanel', { defaultValue: 'Close' })}
          side='right'
        >
          <SheetHeader className='shrink-0 border-b pr-12'>
            <SheetTitle>
              {t('dev.labelManagementTitle', {
                defaultValue: 'Label management',
              })}
            </SheetTitle>
            <SheetDescription>
              {t('dev.labelManagementDescription', {
                defaultValue: 'Create and review labels stored in NocoBase.',
              })}
            </SheetDescription>
          </SheetHeader>
          <div className='min-h-0 min-w-0 flex-1 overflow-y-auto p-4 lg:overflow-hidden'>
            <MailLabelManager />
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={showTemplates} onOpenChange={setShowTemplates}>
        <SheetContent
          className='gap-0 overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-4xl'
          closeLabel={t('dev.closePanel', { defaultValue: 'Close' })}
          side='right'
        >
          <SheetHeader className='shrink-0 border-b pr-12'>
            <SheetTitle>
              {t('dev.templateManagementTitle', {
                defaultValue: 'Template management',
              })}
            </SheetTitle>
            <SheetDescription>
              {t('dev.templateManagementDescription', {
                defaultValue:
                  'Create reusable subjects and message bodies without leaving the account workspace.',
              })}
            </SheetDescription>
          </SheetHeader>
          <div className='min-h-0 min-w-0 flex-1 overflow-y-auto p-4 lg:overflow-hidden'>
            <MailTemplateManager />
          </div>
        </SheetContent>
      </Sheet>

      <Sheet
        open={showSignatures}
        onOpenChange={(open) => {
          setShowSignatures(open);
          if (!open) setError(undefined);
        }}
      >
        <SheetContent
          className='gap-0 overflow-hidden data-[side=right]:w-full data-[side=right]:sm:max-w-4xl'
          closeLabel={t('dev.closePanel', { defaultValue: 'Close' })}
          side='right'
        >
          <SheetHeader className='shrink-0 border-b pr-12'>
            <SheetTitle>
              {t('dev.signatureManagementTitle', {
                defaultValue: 'Signature management',
              })}
            </SheetTitle>
            <SheetDescription>
              {t('dev.signatureManagementDescription', {
                defaultValue: 'Manage signatures for each connected account.',
              })}
            </SheetDescription>
          </SheetHeader>

          <div className='flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4 lg:overflow-hidden'>
            <MailFormError message={error} />
            {!loaded ? (
              loadError ? (
                <ListError
                  density='inline'
                  description={loadError}
                  onRetry={refresh}
                  retrying={loading}
                />
              ) : (
                <SkeletonRows rows={3} />
              )
            ) : accounts.length === 0 ? (
              <EmptyState
                description={t('dev.connectedAccountsEmptyDescription', {
                  defaultValue:
                    'Select Connect account to connect your first mailbox.',
                })}
                title={t('settings.accounts.emptyTitle', {
                  defaultValue: 'No accounts connected',
                })}
              />
            ) : (
              <MailSignatureManager accounts={accounts} onError={setError} />
            )}
          </div>
        </SheetContent>
      </Sheet>

      <MailSyncFoldersDialog
        account={folderAccount}
        defaultReceivedAfter={toSyncDate(policy.receivedAfter)}
        providerLabel={
          folderAccount
            ? (providerLabels.get(providerKey(folderAccount.provider)) ??
              folderAccount.provider.name)
            : undefined
        }
        onClose={() => setFolderAccount(undefined)}
        onSaved={({ account, scopeSaved, run }) => {
          setFolderAccount(undefined);
          setAuthorizationNotice(undefined);
          if (run) {
            // Follow the run the confirmation started, reused or scheduled for a new scope like any manual sync. It
            // takes the place of the run shown before, which a scope change has cancelled.
            setSyncing(
              run.status === 'pending' || run.status === 'running'
                ? account.id
                : (current) => (current === account.id ? undefined : current),
            );
            updateSyncRuns((current) => ({ ...current, [account.id]: run }));
          }
          if (!scopeSaved) return;
          setAccounts((current) =>
            current.map((item) => (item.id === account.id ? account : item)),
          );
          refreshAndNotify();
        }}
      />

      <MailConfirmDialog
        busy={updatingAccountId !== undefined}
        busyLabel={t('settings.accounts.deactivating', {
          defaultValue: 'Deactivating…',
        })}
        cancelLabel={t('settings.accounts.deactivateCancel', {
          defaultValue: 'Cancel',
        })}
        confirmLabel={t('settings.accounts.deactivateConfirm', {
          defaultValue: 'Deactivate account',
        })}
        description={t('settings.accounts.deactivateDescription', {
          defaultValue:
            'This account will stop synchronizing and sending mail and will be hidden from the Mail center. Synchronized mail will remain available in Mail management. You can activate the account again later.',
        })}
        error={error}
        onCancel={() => {
          setAccountToDeactivate(undefined);
          setError(undefined);
        }}
        onConfirm={() => {
          if (accountToDeactivate)
            updateAccount(accountToDeactivate, { status: 'suspended' });
        }}
        open={accountToDeactivate !== undefined}
        title={t('settings.accounts.deactivateTitle', {
          defaultValue: 'Deactivate mail account?',
        })}
      >
        <p className='text-sm font-medium wrap-anywhere'>
          {accountToDeactivate?.address}
        </p>
      </MailConfirmDialog>

      <MailConfirmDialog
        busy={removingAccountId !== undefined}
        busyLabel={t('settings.accounts.removing', {
          defaultValue: 'Removing…',
        })}
        cancelLabel={t('settings.accounts.removeCancel', {
          defaultValue: 'Cancel',
        })}
        confirmLabel={t('settings.accounts.removeConfirm', {
          defaultValue: 'Remove account',
        })}
        description={t('settings.accounts.removeDescription', {
          defaultValue:
            'This will delete synchronized mail, folders, signatures, sync records, and authorization data stored in this app. It will not delete mail from your provider.',
        })}
        destructive
        error={error}
        onCancel={() => {
          setAccountToRemove(undefined);
          setError(undefined);
        }}
        onConfirm={confirmRemoveAccount}
        open={accountToRemove !== undefined}
        title={t('settings.accounts.removeTitle', {
          defaultValue: 'Remove mail account?',
        })}
      >
        <p className='text-sm font-medium wrap-anywhere'>
          {accountToRemove?.address}
        </p>
      </MailConfirmDialog>
    </PageContainer>
  );
}

function AccountCell({
  account,
  chooseFoldersLabel,
  onChooseFolders,
  progress,
}: {
  readonly account: MailAccountView;
  readonly chooseFoldersLabel: string;
  readonly onChooseFolders: (account: MailAccountView) => void;
  /** The account's synchronization in progress, shown under it. */
  readonly progress: ReactElement | null;
}): ReactElement {
  return (
    <div className='grid min-w-0 gap-2'>
      <div className='flex min-w-0 items-center gap-3'>
        <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground'>
          <Mail aria-hidden='true' className='size-4' />
        </span>
        <div className='min-w-0'>
          <p className='truncate font-medium' title={account.address}>
            {account.address}
          </p>
          {account.displayName ? (
            <p className='truncate text-xs text-muted-foreground'>
              {account.displayName}
            </p>
          ) : null}
          {account.syncFolderIds?.length === 0 &&
          account.status === 'active' ? (
            <Button
              className='-ml-2 text-(--status-warning)'
              onClick={() => onChooseFolders(account)}
              size='xs'
              type='button'
              variant='link'
            >
              {chooseFoldersLabel}
            </Button>
          ) : null}
        </div>
      </div>
      {progress}
    </div>
  );
}

/** One action in view, the rest in a menu, so a narrow row keeps its width. */
function AccountActions({
  account,
  busy,
  moreLabel,
  onRemove,
  onSync,
  onToggleStatus,
  removeLabel,
  syncLabel,
  toggleStatusLabel,
}: {
  readonly account: MailAccountView;
  /** Synchronizing, being changed or being removed: the menu's actions wait. */
  readonly busy: boolean;
  readonly moreLabel: string;
  readonly onRemove: (account: MailAccountView) => void;
  readonly onSync: (account: MailAccountView) => void;
  readonly onToggleStatus: (account: MailAccountView) => void;
  readonly removeLabel: string;
  readonly syncLabel: string;
  readonly toggleStatusLabel: string;
}): ReactElement {
  return (
    <div className='flex justify-end gap-1'>
      <Button
        // The scope dialog stays available during a run: an unchanged scope follows the active run, a changed one
        // replaces it.
        disabled={account.status !== 'active'}
        onClick={() => onSync(account)}
        size='sm'
        type='button'
        variant='outline'
      >
        {syncLabel}
      </Button>
      <RowActions
        actions={[
          {
            key: 'toggle',
            label: toggleStatusLabel,
            disabled: busy,
            onClick: () => onToggleStatus(account),
          },
          {
            key: 'remove',
            label: removeLabel,
            destructive: true,
            disabled: busy,
            onClick: () => onRemove(account),
          },
        ]}
        label={moreLabel}
      />
    </div>
  );
}

type SyncRuns = Readonly<Record<string, MailSyncRunView>>;

function SyncProgress({
  run,
}: {
  readonly run: MailSyncRunView;
}): ReactElement {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  return (
    <div className='flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm'>
      <MailStatusBadge
        label={t(`status.sync.${run.status}`, { defaultValue: run.status })}
        tone={syncRunTone(run.status)}
      />
      <span>
        {t('settings.accounts.syncProgress', {
          defaultValue: '{{messages}} messages in {{pages}} batches',
          messages: run.processedMessages,
          pages: run.processedPages,
        })}
      </span>
      <span className='text-muted-foreground'>
        · {t(`status.syncPhase.${run.phase}`, { defaultValue: run.phase })}
      </span>
    </div>
  );
}

function accountStatusTone(status: MailAccountView['status']): MailStatusTone {
  if (status === 'active') return 'success';
  if (status === 'connecting') return 'info';
  if (status === 'reauthorizationRequired') return 'warning';
  if (status === 'revoked') return 'danger';
  return 'neutral';
}

function EmptyState({
  title,
  description,
  action,
}: {
  readonly title: string;
  readonly description: string;
  readonly action?: ReactElement;
}): ReactElement {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <Mail aria-hidden='true' />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
}

function providerKey(
  provider: Pick<MailProviderView, 'type' | 'name'>,
): string {
  return `${provider.type}:${provider.name}`;
}

function matchesProvider(
  provider: Pick<MailProviderView, 'type' | 'name'>,
  providerKeys?: readonly string[],
): boolean {
  return (
    providerKeys === undefined || providerKeys.includes(providerKey(provider))
  );
}

/** The parameters an OAuth Provider's return address carries. */
const AUTHORIZATION_RETURN_PARAMS = ['mailAuthorization', 'mailAccountId'];

/** Whether the OAuth Provider connected an account, and which one, as its return address tells. */
function readAuthorizationReturn(params: URLSearchParams): {
  readonly notice?: 'success' | 'failure';
  readonly accountId?: string;
} {
  const value = params.get('mailAuthorization');
  return {
    notice: value === 'success' || value === 'failure' ? value : undefined,
    accountId: params.get('mailAccountId') ?? undefined,
  };
}

/** The chosen first day to synchronize, `YYYY-MM-DD`, or a month ago when none is chosen. */
function toSyncDay(value?: string): string {
  return value || mailSyncDateMonthsAgo(1);
}

function toSyncDate(value?: string): string {
  return new Date(`${toSyncDay(value)}T00:00:00Z`).toISOString();
}
