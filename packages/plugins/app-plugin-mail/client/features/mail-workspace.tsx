import { MAIL_ACCOUNTS_PAGE_PATH } from '../../shared/paths.js';
import { useClientApplication } from '@nocobase/app-client';
import {
  canHaveOriginalMessage,
  MAIL_ORIGINAL_MAX_BYTES,
  originalMessageFileName,
} from '../../shared/original-message.js';
import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import { prepareMailReply } from '../prepare-mail-reply.js';
import { mailErrorDescription } from '../lib/mail-error-description.js';
import { useMailWorkspaceData } from '../hooks/use-mail-workspace-data.js';
import {
  createForwardQuote,
  readDraftComposerBody,
} from '../lib/mail-forward-content.js';
import {
  EMPTY_COMPOSER,
  formatAddressList,
  type ComposerState,
} from '../lib/mail-composer-state.js';
import {
  ChevronLeft,
  ChevronRight,
  Mailbox,
  Inbox,
  PenLine,
  RefreshCw,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from '@nocobase/i18n/client';
import {
  resolveAppUrl,
  useRealtimeRefresh,
  ApiClientError,
} from '@nocobase/app-client';
import { MAIL_REALTIME_TOPIC } from '../../shared/realtime.js';
import type { MailComposerRequest } from '../contracts/composer.js';
import { MailWorkspaceComposer } from '../components/mail-workspace-composer.js';

import {
  MailboxSidebar,
  MailConversationView,
  MailMessageList,
  MAIL_UNREAD_COUNT_CHANGED_EVENT,
  type MailboxSmartView,
} from '../components/index.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../components/ui/field.js';
import { cn } from '../lib/utils.js';
import { parseMailParticipant } from '../../shared/participant.js';
import type { MailTemplateVariables } from '../contracts/composer.js';
import {
  getMailFolderDisplayName,
  getMailFolderSections,
  getVirtualMailFolders,
} from '../lib/mail-folders.js';
import {
  mailErrorMessage,
  type MailAccountView,
  type MailClient,
  type MailFolder,
  type MailLabel,
  type MailMessage,
  type MailProviderCapabilities,
  type MailProviderView,
  type MailSyncRunView,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { mailSyncDateMonthsAgo } from '../../shared/mail-sync-date.js';
import { MAIL_VIRTUAL_FOLDER_IDS } from '../../shared/mail.js';
import { useMailExtensions, type MailExtensions } from '../extensions.js';
import { notifyComposerCompletion } from '../lib/mail-composer-completion.js';
import { MailSlotBoundary } from '../components/mail-slot-boundary.js';

export interface MailWorkspacePageProps {
  readonly title?: string;
  readonly description?: string;
  /**
   * Additional actions appended after the built-in workspace actions. Actions registered in
   * `mail.slots.workspaceActions` follow them.
   */
  readonly headerActions?: ReactNode;
  /** Values available to `{{path.to.value}}` placeholders in mail templates. */
  readonly templateVariables?: MailTemplateVariables;
  /**
   * The page that renders `MailAccountsPage`, relative to the application's base path, such as the plugin's own
   * `/me/mail`. A user with no account, or with an account to reauthorize, is linked there; without it no link is shown.
   */
  readonly accountsHref?: string;
}

const LAST_COMPOSE_ACCOUNT_KEY_PREFIX =
  'nocobase:mail:last-compose-account:v1:';

/** Renders the Mail workspace, with optional actions and template variables from the host. */
export function MailWorkspaceView({
  t,
  title,
  description,
  accountsHref,
  headerActions,
  templateVariables = {},
}: MailWorkspacePageProps & {
  readonly t: ReturnType<typeof useTranslation>['t'];
}): ReactElement {
  const mail = useMailClient();
  const extensions = useMailExtensions();
  const [accounts, setAccounts] = useState<readonly MailAccountView[]>([]);
  const [providers, setProviders] = useState<readonly MailProviderView[]>([]);
  const [accountId, setAccountId] = useState('');
  const [folders, setFolders] = useState<readonly MailFolder[]>([]);
  const [foldersByAccountId, setFoldersByAccountId] = useState<
    ReadonlyMap<string, readonly MailFolder[]>
  >(() => new Map());
  const [folderId, setFolderId] = useState<string | undefined>(
    MAIL_VIRTUAL_FOLDER_IDS.inbox,
  );
  const [folderAccountId, setFolderAccountId] = useState<string>();
  const [customLabels, setCustomLabels] = useState<readonly MailLabel[]>([]);
  const [labelId, setLabelId] = useState<string>();
  const [smartView, setSmartView] = useState<MailboxSmartView>('all');
  const [query, setQuery] = useState('');
  const [participant, setParticipant] = useState('');
  const [debouncedParticipant, setDebouncedParticipant] = useState('');
  const filterId = useId();
  const participantInvalid =
    participant !== '' && !parseMailParticipant(participant);
  const participantReady =
    participant === debouncedParticipant && !participantInvalid;
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [syncRuns, setSyncRuns] = useState<
    Readonly<Record<string, MailSyncRunView>>
  >({});
  const syncRunsRef = useRef<Readonly<Record<string, MailSyncRunView>>>({});
  const syncPollInFlightRef = useRef(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [reloadVersion, setReloadVersion] = useState(0);
  const accountIdRef = useRef('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [composeAccountId, setComposeAccountId] = useState('');
  const [composerRequest, setComposerRequest] = useState<MailComposerRequest>();

  const [navigationOpen, setNavigationOpen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const navigationButtonRef = useRef<HTMLButtonElement>(null);
  const conversationBackRef = useRef<HTMLButtonElement>(null);
  const selectedRowRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (
      !navigationOpen ||
      !navigationButtonRef.current ||
      typeof ResizeObserver === 'undefined'
    )
      return;
    // CSS owns the breakpoint; observing its trigger also handles root font changes.
    const observer = new ResizeObserver(() => {
      if (!navigationButtonRef.current?.getClientRects().length)
        setNavigationOpen(false);
    });
    observer.observe(navigationButtonRef.current);
    return () => observer.disconnect();
  }, [navigationOpen]);
  useEffect(() => {
    syncRunsRef.current = syncRuns;
  }, [syncRuns]);

  const requestError = useCallback(
    (cause: unknown): void => {
      setError(
        mailErrorMessage(
          cause,
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        ),
      );
    },
    [t],
  );

  const messageQuery = useMemo(
    () => ({
      accountId: (folderAccountId ?? accountId) || undefined,
      folderId,
      labelId,
      q: debouncedQuery.trim() || undefined,
      ...(debouncedParticipant ? { participant: debouncedParticipant } : {}),
      unread: smartView === 'unread' ? true : undefined,
      starred: smartView === 'starred' ? true : undefined,
      pageSize: 50,
    }),
    [
      accountId,
      debouncedQuery,
      debouncedParticipant,
      folderAccountId,
      folderId,
      labelId,
      smartView,
    ],
  );

  const {
    messages,
    total,
    nextCursor,
    pageIndex,
    listVersion,
    selected,
    conversation,
    conversationCursor,
    loadingMessages,
    loadingConversation,
    selectMessage,
    changeMessagePage,
    loadMoreConversation,
    updateVisibleMessage,
    setMessageRead,
    clearSelection,
    resetMailbox,
    cancelRequests,
  } = useMailWorkspaceData({
    mail,
    accounts,
    messageQuery,
    queryEnabled: participantReady,
    reloadVersion,
    requestError,
    setError,
    onFocus: () => loadAccounts(false),
  });

  const selectedMessageKey = selected
    ? JSON.stringify([selected.accountId, selected.id])
    : undefined;
  useEffect(() => {
    if (
      selectedMessageKey &&
      navigationButtonRef.current?.getClientRects().length
    )
      conversationBackRef.current?.focus({ preventScroll: true });
  }, [selectedMessageKey]);

  const currentAccount = accounts.find((account) => account.id === accountId);
  const currentProviderCapabilities = findProviderCapabilities(
    currentAccount,
    providers,
  );
  const composeAccount = accounts.find(
    (account) => account.id === composeAccountId,
  );
  const composeProviderCapabilities = findProviderCapabilities(
    composeAccount,
    providers,
  );
  const selectedMessageAccount = selected
    ? accounts.find((account) => account.id === selected.accountId)
    : undefined;
  const selectedFullMessage = selected
    ? conversation.find((message) => message.id === selected.id)
    : undefined;
  const reauthorizationAccounts = accounts.filter(needsReauthorization);
  const selectedMessageProviderCapabilities = findProviderCapabilities(
    selectedMessageAccount,
    providers,
  );
  const syncableAccounts = accounts.filter((account) => {
    const capabilities = findProviderCapabilities(account, providers);
    return account.status === 'active' && capabilities?.incrementalSync;
  });
  const isAllAccounts = accountId === '';
  const canSend = Boolean(
    composeAccount?.status === 'active' && composeProviderCapabilities?.send,
  );
  const canSync = isAllAccounts
    ? syncableAccounts.length > 0
    : Boolean(
        currentAccount?.status === 'active' &&
        currentProviderCapabilities?.incrementalSync,
      );
  const imapSourceFolder = (
    message: Pick<MailMessage, 'accountId' | 'folderIds'>,
  ) =>
    foldersByAccountId
      .get(message.accountId)
      ?.find(
        (folder) =>
          folder.providerFolderId === folderId &&
          (!folderAccountId || folderAccountId === message.accountId) &&
          message.folderIds.includes(folder.providerFolderId),
      );
  const isImapMessage = (message: Pick<MailMessage, 'accountId'>) =>
    accounts.find((account) => account.id === message.accountId)?.provider
      .type === 'imap-smtp';
  const inTrash = (message: Pick<MailMessage, 'accountId' | 'folderIds'>) =>
    isImapMessage(message)
      ? imapSourceFolder(message)?.type === 'trash'
      : isMessageInTrash(message, foldersByAccountId);
  const deleteDisabledReason = (message: MailMessage): string | undefined => {
    if (message.scheduledSend)
      return t('workspace.imapScheduled', {
        defaultValue:
          'Cancel the scheduled delivery before deleting this draft.',
      });
    if (message.providerMessageId?.startsWith('local-draft:')) return undefined;
    if (isImapMessage(message)) {
      if (!imapSourceFolder(message))
        return t('workspace.imapSourceRequired', {
          defaultValue:
            'Open the source folder before moving or deleting this message.',
        });
      if (
        !inTrash(message) &&
        !foldersByAccountId
          .get(message.accountId)
          ?.some((folder) => folder.type === 'trash')
      )
        return t('workspace.imapTrashMissing', {
          defaultValue:
            'This account has no Trash folder. Use your mail client.',
        });
    }
    if (!selectedMessageProviderCapabilities?.moveMessage && !inTrash(message))
      return t('workspace.deleteUnsupported', {
        defaultValue:
          'This account does not support deletion. Use your mail client.',
      });
    return undefined;
  };
  const selectedMessageCanMove = Boolean(
    selectedMessageAccount?.status === 'active' &&
    selectedMessageProviderCapabilities?.moveMessage &&
    (!selected || !isImapMessage(selected) || imapSourceFolder(selected)) &&
    [...(foldersByAccountId.get(selected?.accountId ?? '') ?? [])].some(
      (folder) => folder.type === 'archive',
    ),
  );
  const selectedMessageCanDraft = Boolean(
    selectedMessageAccount?.status === 'active' &&
    selectedMessageProviderCapabilities?.send,
  );
  const selectedMessageCanUseLabels =
    selectedMessageAccount?.status === 'active';
  const selectedMessageInTrash = Boolean(selected && inTrash(selected));

  const loadAccounts = useCallback(
    (clearError = true): void => {
      setLoadingAccounts(true);
      if (clearError) setError(undefined);
      void Promise.allSettled([
        mail.listAccounts(),
        mail.listProviders(),
        mail.listLabels(),
      ])
        .then(([accountsResult, providersResult, labelsResult]) => {
          if (accountsResult.status === 'rejected') {
            requestError(accountsResult.reason);
            return;
          }
          if (providersResult.status === 'rejected') {
            requestError(providersResult.reason);
          }
          if (labelsResult.status === 'rejected') {
            requestError(labelsResult.reason);
          }
          const nextAccounts = accountsResult.value.filter(
            (account) =>
              account.status !== 'suspended' && account.status !== 'removing',
          );
          const nextProviders =
            providersResult.status === 'fulfilled' ? providersResult.value : [];
          const nextLabels =
            labelsResult.status === 'fulfilled' ? labelsResult.value : [];
          const nextAccountId = nextAccounts.some(
            (account) => account.id === accountIdRef.current,
          )
            ? accountIdRef.current
            : '';
          // Preserve effect dependencies when a focus refresh returns unchanged
          // metadata, so folders and composer identities are not fetched again.
          setProviders((current) =>
            JSON.stringify(current) === JSON.stringify(nextProviders)
              ? current
              : nextProviders,
          );
          setAccounts((current) =>
            JSON.stringify(current) === JSON.stringify(nextAccounts)
              ? current
              : nextAccounts,
          );
          setCustomLabels(nextLabels);
          setComposeAccountId((current) => {
            if (nextAccounts.some((account) => account.id === current))
              return current;
            return resolveComposeAccountId(
              nextAccounts,
              nextProviders,
              readLastComposeAccountId(nextAccounts[0]?.userId),
            );
          });
          if (nextAccountId !== accountIdRef.current) {
            resetMailbox();
            accountIdRef.current = nextAccountId;
            setAccountId(nextAccountId);
            setFolders([]);
            setFolderId(MAIL_VIRTUAL_FOLDER_IDS.inbox);
            setFolderAccountId(undefined);
            setLabelId(undefined);
          }
        })
        .catch(requestError)
        .finally(() => setLoadingAccounts(false));
    },
    [mail, requestError, resetMailbox],
  );

  useEffect(() => {
    void Promise.resolve().then(() => loadAccounts());
  }, [loadAccounts]);

  const syncRefresh = useRealtimeRefresh(
    MAIL_REALTIME_TOPIC,
    async (signal) => {
      if (syncPollInFlightRef.current) return;
      const activeRuns = Object.values(syncRunsRef.current).filter(
        isActiveSyncRun,
      );
      if (activeRuns.length === 0) return;
      syncPollInFlightRef.current = true;
      await Promise.all(
        activeRuns.map((run) =>
          mail.getSyncRun(run.id).catch((cause: unknown) => {
            if (signal.aborted) return undefined;
            if (
              !(cause instanceof ApiClientError) ||
              cause.status >= 500 ||
              cause.status === 408 ||
              cause.status === 429
            ) {
              requestError(cause);
              throw cause;
            }
            if (syncRunsRef.current[run.accountId]?.id === run.id) {
              setSyncRuns((current) => {
                if (current[run.accountId]?.id !== run.id) return current;
                const next = { ...current };
                delete next[run.accountId];
                return next;
              });
              requestError(cause);
            }
            return undefined;
          }),
        ),
      )
        .then((nextRuns) => {
          if (signal.aborted) return;
          const resolvedRuns = nextRuns.filter((run): run is MailSyncRunView =>
            Boolean(run),
          );
          const currentRuns = syncRunsRef.current;
          const currentResolvedRuns = resolvedRuns.filter(
            (run) => currentRuns[run.accountId]?.id === run.id,
          );
          setSyncRuns((current) => {
            const next = { ...current };
            let changed = false;
            for (const run of resolvedRuns) {
              if (current[run.accountId]?.id !== run.id) continue;
              changed = true;
              if (isActiveSyncRun(run)) next[run.accountId] = run;
              else delete next[run.accountId];
            }
            return changed ? next : current;
          });
          const failedRuns = currentResolvedRuns.filter(
            (run) => run.status === 'failed' || run.status === 'cancelled',
          );
          if (failedRuns.length > 0) {
            const fallback = t('errors.syncFailed', {
              defaultValue: 'Could not synchronize the mailbox.',
            });
            const syncError = failedRuns[0].error;
            const errorDescription = syncError
              ? mailErrorDescription(syncError)
              : undefined;
            const description = errorDescription
              ? t(errorDescription.key, {
                  defaultValue: errorDescription.defaultValue,
                })
              : undefined;
            setError(
              [fallback, description, syncError?.code]
                .filter(Boolean)
                .join(' '),
            );
          }
          if (
            currentResolvedRuns.length === activeRuns.length &&
            currentResolvedRuns.every((run) => !isActiveSyncRun(run))
          ) {
            loadAccounts(false);
            setReloadVersion((version) => version + 1);
          }
        })
        .finally(() => {
          syncPollInFlightRef.current = false;
        });
    },
    {
      enabled: Object.values(syncRuns).some(isActiveSyncRun),
      refreshIntervalMs: 60_000,
    },
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedParticipant(participant),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [participant]);

  const folderNames = useMemo(
    () => ({
      inbox: t('workspace.defaultFolders.inbox', {
        defaultValue: 'Inbox',
      }),
      sent: t('workspace.defaultFolders.sent', {
        defaultValue: 'Sent',
      }),
      drafts: t('workspace.defaultFolders.drafts', {
        defaultValue: 'Drafts',
      }),
      trash: t('workspace.defaultFolders.trash', {
        defaultValue: 'Trash',
      }),
      junk: t('workspace.defaultFolders.junk', {
        defaultValue: 'Spam',
      }),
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

  useEffect(() => {
    const requestedAccountIds = accountId
      ? [accountId]
      : accounts.map((account) => account.id);
    let active = true;
    void Promise.allSettled(
      requestedAccountIds.map(async (requestedAccountId) => ({
        accountId: requestedAccountId,
        folders: await mail.listFolders(requestedAccountId),
      })),
    ).then((results) => {
      if (!active) return;
      const next = new Map<string, readonly MailFolder[]>();
      for (const result of results) {
        if (result.status === 'fulfilled') {
          next.set(result.value.accountId, result.value.folders);
        } else {
          requestError(result.reason);
        }
      }
      setFoldersByAccountId(next);
      setFolders(
        accountId
          ? getMailFolderSections(
              accountId,
              next.get(accountId) ?? [],
              folderNames,
            ).standard
          : getVirtualMailFolders(folderNames),
      );
    });
    return () => {
      active = false;
    };
  }, [accountId, accounts, folderNames, mail, reloadVersion, requestError]);

  const accountFolderGroups = useMemo(
    () =>
      accounts.map((account) => {
        const accountFolders = foldersByAccountId.get(account.id) ?? [];
        const visibleFolders = accountId
          ? getMailFolderSections(account.id, accountFolders, folderNames).other
          : accountFolders;
        return {
          accountId: account.id,
          accountLabel: account.address,
          folders: visibleFolders,
        };
      }),
    [accountId, accounts, folderNames, foldersByAccountId],
  );

  const rememberComposeAccount = useCallback(
    (nextAccountId: string): void => {
      const account = accounts.find((item) => item.id === nextAccountId);
      if (!account) return;
      setComposeAccountId(account.id);
      writeLastComposeAccountId(account);
    },
    [accounts],
  );

  const startSync = (): void => {
    if (!canSync || Object.values(syncRuns).some(isActiveSyncRun)) return;
    const targetAccounts = accountId
      ? currentAccount && canSync
        ? [currentAccount]
        : []
      : syncableAccounts;
    if (targetAccounts.length === 0) return;
    setError(undefined);
    void Promise.allSettled(
      targetAccounts.map((account) =>
        mail.startSync({
          accountId: account.id,
          receivedAfter:
            account.initialSyncReceivedAfter ??
            new Date(`${mailSyncDateMonthsAgo(1)}T00:00:00.000Z`).toISOString(),
        }),
      ),
    ).then((results) => {
      const started = results.filter(
        (result): result is PromiseFulfilledResult<MailSyncRunView> =>
          result.status === 'fulfilled',
      );
      if (started.length > 0) {
        setSyncRuns((current) => ({
          ...current,
          ...Object.fromEntries(
            started.map(({ value }) => [value.accountId, value]),
          ),
        }));
      }
      const failed = results.filter((result) => result.status === 'rejected');
      if (failed.length > 0) {
        const fallback = t('errors.syncFailed', {
          defaultValue: 'Could not synchronize the mailbox.',
        });
        setError(
          failed.length === targetAccounts.length
            ? fallback
            : `${fallback} (${failed.length} account${failed.length === 1 ? '' : 's'} failed)`,
        );
      }
      if (
        started.length > 0 &&
        started.every(({ value }) => !isActiveSyncRun(value))
      ) {
        loadAccounts(false);
        setReloadVersion((version) => version + 1);
      }
    });
  };

  const mutateMessage = (
    operation: Promise<MailMessage | void>,
    removeMessage = false,
  ): void => {
    setError(undefined);
    void operation.then((updated) => {
      if (updated) {
        updateVisibleMessage(updated);
        window.dispatchEvent(new Event(MAIL_UNREAD_COUNT_CHANGED_EVENT));
      }
      if (removeMessage) {
        clearSelection();
        setReloadVersion((version) => version + 1);
      }
    }, requestError);
  };

  const cancellingScheduledRef = useRef(false);
  const cancelScheduledDraft = async (
    message: MailMessage,
  ): Promise<MailMessage> => {
    if (!message.scheduledSend) return message;
    try {
      await mail.cancelSubmission(message.scheduledSend.id);
    } catch {
      setReloadVersion((version) => version + 1);
      throw new Error(
        t('workspace.scheduledCancelFailed', {
          defaultValue:
            'Sending has started or the status has changed. Refresh to check the sending status.',
        }),
      );
    }
    const restored = { ...message, scheduledSend: undefined };
    updateVisibleMessage(restored);
    setReloadVersion((version) => version + 1);
    return restored;
  };
  const editScheduledDraft = (
    message: MailMessage,
    open: (draft: MailMessage) => void,
  ): void => {
    if (cancellingScheduledRef.current) return;
    cancellingScheduledRef.current = true;
    void mail
      .getMessage(message.accountId, message.id)
      .then((latest) => {
        if (!latest?.draft) throw new Error(t('errors.messageNotFound'));
        return cancelScheduledDraft(latest);
      })
      .then((latest) => {
        updateVisibleMessage(latest);
        open(latest);
      }, requestError)
      .finally(() => {
        cancellingScheduledRef.current = false;
      });
  };
  const preparingReplyRef = useRef(false);
  const composerRequestRef = useRef(composerRequest);
  useEffect(() => {
    composerRequestRef.current = composerRequest;
  }, [composerRequest]);
  const openComposer = (
    value: ComposerState,
    attachments: MailMessage['attachments'] = [],
    preferredAccountId = composeAccountId,
    uploads?: MailComposerRequest['uploads'],
  ): void => {
    if (
      composerRequestRef.current ||
      !accounts.some((account) => account.id === preferredAccountId)
    )
      return;
    rememberComposeAccount(preferredAccountId);
    setComposerRequest({
      value,
      attachments,
      accountId: preferredAccountId,
      uploads,
    });
  };

  const deleteWorkspaceMessage = (message: MailMessage): void => {
    const permanently = inTrash(message);
    if (
      permanently &&
      !window.confirm(
        t('workspace.permanentlyDeleteConfirm', {
          defaultValue:
            'Permanently delete this message? This action cannot be undone.',
        }),
      )
    ) {
      return;
    }
    mutateMessage(
      isImapMessage(message)
        ? mail.deleteMessage(message.accountId, message.id, permanently, {
            sourceProviderFolderId: imapSourceFolder(message)?.providerFolderId,
          })
        : mail.deleteMessage(message.accountId, message.id, permanently),
      true,
    );
  };

  const syncing = Object.values(syncRuns).some(isActiveSyncRun);
  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.address])),
    [accounts],
  );
  const syncLabel = isAllAccounts
    ? t('workspace.syncAll', { defaultValue: 'Sync all mailboxes' })
    : t('workspace.incrementalRefresh', { defaultValue: 'Sync mailbox' });

  const closeMailboxNavigation = (): void => {
    setNavigationOpen(false);
    if (navigationOpen) clearSelection();
  };

  const mailboxNavigation = (
    <MailboxSidebar
      accountId={accountId}
      accounts={accounts}
      customLabels={customLabels}
      folderId={folderId}
      folderAccountId={folderAccountId}
      folders={folders}
      accountFolderGroups={accountFolderGroups}
      labelId={labelId}
      labels={{
        account: t('dev.account', { defaultValue: 'Account' }),
        allAccounts: t('workspace.allAccounts', {
          defaultValue: 'All accounts',
        }),
        unread: t('workspace.unreadOnly', { defaultValue: 'Unread' }),
        starred: t('workspace.starredOnly', { defaultValue: 'Starred' }),
        folders: t('workspace.folders', { defaultValue: 'Folders' }),
        accounts: t('workspace.accounts', { defaultValue: 'Accounts' }),
        labels: t('workspace.labels', { defaultValue: 'Labels' }),
        needsReauthorization: t('pages.workspace.needsReauthorization', {
          defaultValue: 'needs reauthorization',
        }),
        folderNames,
        systemFolderNames,
      }}
      onAccountChange={(value) => {
        closeMailboxNavigation();
        if (value === accountId) return;
        cancelRequests();
        accountIdRef.current = value;
        setAccountId(value);
        if (value) rememberComposeAccount(value);
        setFolders([]);
        setFolderId(MAIL_VIRTUAL_FOLDER_IDS.inbox);
        setFolderAccountId(undefined);
        setLabelId(undefined);
        setSmartView('all');
      }}
      onFolderChange={(value, ownerAccountId) => {
        closeMailboxNavigation();
        if (value === folderId && ownerAccountId === folderAccountId) return;
        cancelRequests();
        setFolderId(value);
        setFolderAccountId(ownerAccountId);
        setLabelId(undefined);
        setSmartView('all');
      }}
      onLabelChange={(value) => {
        closeMailboxNavigation();
        if (value === labelId) return;
        cancelRequests();
        setLabelId(value);
        setFolderId(value ? undefined : MAIL_VIRTUAL_FOLDER_IDS.inbox);
        setFolderAccountId(undefined);
        setSmartView('all');
      }}
      onSmartViewChange={(value) => {
        closeMailboxNavigation();
        if (value === smartView) return;
        cancelRequests();
        setSmartView(value);
        setFolderId(undefined);
        setFolderAccountId(undefined);
        setLabelId(undefined);
      }}
      smartView={smartView}
    />
  );
  const selectedFolder = [
    ...folders,
    ...accountFolderGroups.flatMap((group) => group.folders),
  ].find(
    (folder) =>
      folder.providerFolderId === folderId &&
      (!folderAccountId || folder.accountId === folderAccountId),
  );
  const selectedFolderName = selectedFolder
    ? getMailFolderDisplayName(selectedFolder, folderNames, systemFolderNames)
    : folderId === MAIL_VIRTUAL_FOLDER_IDS.inbox
      ? folderNames.inbox
      : undefined;
  const viewTitle =
    (selectedFolderName
      ? `${selectedFolderName}${folderAccountId && !accountId ? ` — ${accountNames.get(folderAccountId) ?? ''}` : ''}`
      : undefined) ??
    customLabels.find((label) => label.id === labelId)?.name ??
    (smartView === 'unread'
      ? t('workspace.unreadOnly', { defaultValue: 'Unread' })
      : smartView === 'starred'
        ? t('workspace.starredOnly', { defaultValue: 'Starred' })
        : t('workspace.allMail', { defaultValue: 'All mail' }));
  return (
    <PageContainer className='flex h-full min-h-0 min-w-0 flex-col space-y-0 gap-6'>
      <PageHeader
        title={title ?? t('workspace.title', { defaultValue: 'Mail' })}
        description={description}
        actions={
          <div className='flex flex-wrap items-center justify-end gap-2'>
            <Button
              disabled={!canSend || Boolean(composerRequest)}
              onClick={() => openComposer(EMPTY_COMPOSER)}
            >
              <PenLine aria-hidden='true' className='size-4' />
              {t('workspace.compose', { defaultValue: 'Compose' })}
            </Button>
            <Button
              aria-label={syncLabel}
              disabled={
                !canSync ||
                syncing ||
                loadingAccounts ||
                loadingMessages ||
                loadingConversation
              }
              onClick={startSync}
              variant='outline'
            >
              <RefreshCw
                aria-hidden='true'
                className={`size-4 ${syncing ? 'animate-spin' : ''}`}
              />
              <span>
                {syncing
                  ? t('workspace.syncing', {
                      defaultValue: 'Synchronizing…',
                    })
                  : syncLabel}
              </span>
            </Button>
            {accountsHref && accounts.length > 0 ? (
              <Button
                render={<a href={resolveAppUrl(accountsHref)} />}
                nativeButton={false}
                role='link'
                variant='outline'
              >
                {t('nav.devAccounts', { defaultValue: 'Mail accounts' })}
              </Button>
            ) : null}
            {headerActions}
            {extensions.slots.workspaceActions.list().map((action) => (
              <MailSlotBoundary key={action.name}>
                <action.component
                  accounts={accounts}
                  accountId={accountId}
                  selectedMessage={selectedFullMessage}
                  reload={() => setReloadVersion((version) => version + 1)}
                />
              </MailSlotBoundary>
            ))}
          </div>
        }
      />
      {reauthorizationAccounts.length > 0 ? (
        <div
          role='status'
          data-slot='mail-reauthorization-notice'
          className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive'
        >
          <span>
            {t('pages.workspace.reauthorizationNotice', {
              addresses: reauthorizationAccounts
                .map((account) => account.address)
                .join(', '),
              defaultValue:
                '{{addresses}} must be reconnected: it does not synchronize or send until then.',
            })}
          </span>
          {accountsHref ? (
            <a
              className='font-medium underline underline-offset-4'
              href={resolveAppUrl(accountsHref)}
            >
              {t('pages.workspace.reauthorize', {
                defaultValue: 'Reconnect in Mail accounts',
              })}
            </a>
          ) : null}
        </div>
      ) : null}
      <div
        ref={workspaceRef}
        data-slot='mail-workspace'
        className='@container/mail flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border bg-background'
      >
        <div className='grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-2 border-b px-4 py-1.5 @min-[44rem]/mail:flex @min-[44rem]/mail:flex-wrap @min-[44rem]/mail:gap-4 @min-[44rem]/mail:py-4'>
          {accounts.length > 0 ? (
            <Button
              ref={navigationButtonRef}
              variant='outline'
              className='@min-[56rem]/mail:hidden'
              aria-haspopup='dialog'
              aria-expanded={navigationOpen}
              onClick={() => setNavigationOpen(true)}
            >
              <Mailbox aria-hidden='true' className='size-4' />
              <span className='sr-only @min-[44rem]/mail:not-sr-only'>
                {t('workspace.mailboxNavigation', {
                  defaultValue: 'Mailboxes and folders',
                })}
              </span>
            </Button>
          ) : null}
          <FieldGroup className='contents @min-[44rem]/mail:flex @min-[44rem]/mail:min-w-0 @min-[44rem]/mail:flex-1 @min-[44rem]/mail:basis-full @min-[44rem]/mail:flex-row @min-[44rem]/mail:items-start @min-[44rem]/mail:gap-4 @min-[56rem]/mail:basis-auto'>
            <Field className='col-start-2 min-w-0 @min-[44rem]/mail:w-64'>
              <FieldLabel
                className='sr-only @min-[44rem]/mail:not-sr-only'
                htmlFor={`${filterId}-search`}
              >
                {t('workspace.search', { defaultValue: 'Search mail' })}
              </FieldLabel>
              <Input
                id={`${filterId}-search`}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('workspace.search', {
                  defaultValue: 'Search mail',
                })}
                value={query}
              />
            </Field>
            <Field
              className='col-span-2 min-w-0 gap-1 @min-[44rem]/mail:w-80 @min-[44rem]/mail:gap-2'
              data-invalid={participantInvalid}
            >
              <FieldLabel htmlFor={`${filterId}-participant`}>
                {t('workspace.participant', { defaultValue: 'Participant' })}
              </FieldLabel>
              <Input
                id={`${filterId}-participant`}
                aria-invalid={participantInvalid}
                aria-describedby={`${filterId}-participant-hint`}
                aria-errormessage={
                  participantInvalid
                    ? `${filterId}-participant-error`
                    : undefined
                }
                onChange={(event) => {
                  // Invalidate immediately, before the debounced replacement request.
                  resetMailbox();
                  setParticipant(event.target.value);
                }}
                placeholder='alice@example.com / @example.com'
                value={participant}
              />
              <FieldDescription id={`${filterId}-participant-hint`}>
                {t('workspace.participantHint', {
                  defaultValue:
                    'Full email address or @domain. Matches From, To and Cc only.',
                })}
              </FieldDescription>
              {participantInvalid ? (
                <FieldError id={`${filterId}-participant-error`}>
                  {t('workspace.participantInvalid', {
                    defaultValue:
                      'Enter a valid full email address or @domain.',
                  })}
                </FieldError>
              ) : null}
            </Field>
          </FieldGroup>
        </div>
        {error ? (
          <div
            role='alert'
            className='flex items-center gap-3 border-b bg-destructive/5 px-4 py-2 text-sm text-destructive'
          >
            <span className='flex-1'>{error}</span>
            <Button
              onClick={() => {
                loadAccounts();
                setReloadVersion((version) => version + 1);
                syncRefresh.retry();
              }}
              variant='ghost'
            >
              {t('workspace.retry', { defaultValue: 'Try again' })}
            </Button>
          </div>
        ) : null}

        {notice ? (
          <div
            role='status'
            className='flex items-center gap-3 border-b bg-primary/5 px-4 py-2 text-sm'
          >
            <span className='flex-1'>{notice}</span>
            <Button variant='ghost' onClick={() => setNotice(undefined)}>
              {t('workspace.dismiss', { defaultValue: 'Dismiss' })}
            </Button>
          </div>
        ) : null}
        {loadingAccounts && accounts.length === 0 ? (
          <div
            role='status'
            className='flex min-h-64 flex-1 items-center justify-center gap-2 text-sm text-muted-foreground'
          >
            <RefreshCw aria-hidden='true' className='size-4 animate-spin' />
            {t('workspace.loading', { defaultValue: 'Loading messages…' })}
          </div>
        ) : accounts.length === 0 ? (
          <div className='grid flex-1 place-items-center p-8'>
            <div className='max-w-md space-y-4 text-center'>
              <span className='mx-auto grid size-14 place-items-center rounded-2xl bg-muted'>
                <Inbox
                  aria-hidden='true'
                  className='size-6 text-muted-foreground'
                />
              </span>
              <div>
                <h2 className='text-lg font-semibold text-foreground'>
                  {t('workspace.noAccountsTitle', {
                    defaultValue: 'Connect your first mailbox',
                  })}
                </h2>
                <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                  {t('workspace.noAccounts', {
                    defaultValue:
                      'Connect a mail account to sync messages, search conversations, and send from this workspace.',
                  })}
                </p>
              </div>
              {accountsHref ? (
                <Button
                  render={<a href={resolveAppUrl(accountsHref)} />}
                  nativeButton={false}
                  role='link'
                >
                  <PenLine aria-hidden='true' className='size-4' />
                  {t('workspace.connectAccount', {
                    defaultValue: 'Connect mail account',
                  })}
                </Button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className='grid min-h-0 min-w-0 flex-1 grid-cols-1 overflow-hidden @min-[56rem]/mail:grid-cols-[13rem_20rem_minmax(0,1fr)]'>
            <div
              data-slot='mail-navigation-pane'
              className='hidden min-h-0 @min-[56rem]/mail:block'
            >
              {mailboxNavigation}
            </div>
            <div
              data-slot='mail-list-pane'
              onClickCapture={(event) => {
                if (!(event.target instanceof Element)) return;
                const row = event.target.closest('button');
                const list = event.currentTarget.querySelector('section');
                if (row instanceof HTMLButtonElement && list?.contains(row))
                  selectedRowRef.current = row;
              }}
              className={cn(
                'min-h-0 min-w-0 flex-col @min-[56rem]/mail:flex @min-[56rem]/mail:border-r',
                selected ? 'hidden' : 'flex',
              )}
            >
              <div className='flex shrink-0 items-center justify-between gap-3 border-b bg-muted/20 px-4 py-3'>
                <h2 className='truncate text-sm font-semibold'>{viewTitle}</h2>
              </div>
              <MailMessageList
                key={listVersion}
                accountNames={accountNames}
                availableLabels={customLabels}
                labels={{
                  loading: t('workspace.loading', {
                    defaultValue: 'Loading messages…',
                  }),
                  messages: t('workspace.title', { defaultValue: 'Mail' }),
                  empty: t('workspace.empty', {
                    defaultValue: 'No messages match this mailbox view.',
                  }),
                  loadMore: t('workspace.loadMore', {
                    defaultValue: 'Load more',
                  }),
                  noSubject: t('workspace.noSubject', {
                    defaultValue: '(no subject)',
                  }),
                  subjectCount: (count) =>
                    t('workspace.subjectCount', {
                      count,
                      defaultValue: '{{count}} messages in this conversation',
                    }),
                  unknownSender: t('workspace.unknownSender', {
                    defaultValue: 'Unknown sender',
                  }),
                }}
                loading={loadingMessages}
                messages={messages}
                onLoadMore={() => changeMessagePage(pageIndex + 1)}
                onSelect={selectMessage}
                showAccount={isAllAccounts}
                selectedMessageId={selected?.id}
              />
              <nav
                aria-label={t('workspace.pagination', {
                  defaultValue: 'Message pages',
                })}
                className='flex shrink-0 items-center justify-end gap-2 border-t px-3 py-2'
              >
                <span
                  aria-live='polite'
                  className='min-w-0 overflow-x-auto text-xs whitespace-nowrap tabular-nums text-muted-foreground'
                >
                  {total === undefined
                    ? t('workspace.pageNumber', {
                        page: pageIndex + 1,
                        defaultValue: `Page ${pageIndex + 1}`,
                      })
                    : messages.length === 0
                      ? t('workspace.noResults', { defaultValue: '0 results' })
                      : t('workspace.pageRange', {
                          start: pageIndex * messageQuery.pageSize + 1,
                          end:
                            pageIndex * messageQuery.pageSize + messages.length,
                          total,
                          defaultValue: '{{start}}-{{end}} of {{total}}',
                        })}
                </span>
                <div className='flex shrink-0 items-center gap-1'>
                  <Button
                    variant='ghost'
                    className='size-7 shrink-0 rounded-md border-0 p-0 text-muted-foreground shadow-none'
                    disabled={loadingMessages || pageIndex === 0}
                    aria-label={t('workspace.previousPage', {
                      defaultValue: 'Previous page',
                    })}
                    title={t('workspace.previousPage', {
                      defaultValue: 'Previous page',
                    })}
                    type='button'
                    onClick={() => changeMessagePage(pageIndex - 1)}
                  >
                    <ChevronLeft aria-hidden='true' className='size-3.5' />
                  </Button>
                  <Button
                    variant='ghost'
                    className='size-7 shrink-0 rounded-md border-0 p-0 text-muted-foreground shadow-none'
                    disabled={loadingMessages || !nextCursor}
                    aria-label={t('workspace.nextPage', {
                      defaultValue: 'Next page',
                    })}
                    title={t('workspace.nextPage', {
                      defaultValue: 'Next page',
                    })}
                    type='button'
                    onClick={() => changeMessagePage(pageIndex + 1)}
                  >
                    <ChevronRight aria-hidden='true' className='size-3.5' />
                  </Button>
                </div>
              </nav>
            </div>
            <div
              data-slot='mail-conversation-pane'
              className={cn(
                'min-h-0 min-w-0 flex-col @min-[56rem]/mail:flex',
                selected ? 'flex' : 'hidden',
              )}
            >
              <Button
                ref={conversationBackRef}
                variant='ghost'
                className='m-2 shrink-0 self-start @min-[56rem]/mail:hidden'
                onClick={() => {
                  clearSelection();
                  window.requestAnimationFrame(() => {
                    if (selectedRowRef.current?.isConnected)
                      selectedRowRef.current.focus({ preventScroll: true });
                  });
                }}
              >
                <ChevronLeft aria-hidden='true' className='size-4' />
                {t('workspace.backToMessages', {
                  defaultValue: 'Back to message list',
                })}
              </Button>
              <MailConversationView
                availableLabels={
                  selectedMessageCanUseLabels ? customLabels : []
                }
                actions={
                  selectedMessageAccount?.status === 'active'
                    ? {
                        archive: selectedMessageCanMove
                          ? (message) => {
                              const archive = foldersByAccountId
                                .get(message.accountId)
                                ?.find((folder) => folder.type === 'archive');
                              if (archive)
                                mutateMessage(
                                  mail.moveMessage({
                                    accountId: message.accountId,
                                    messageId: message.id,
                                    providerFolderId: archive.providerFolderId,
                                    ...(isImapMessage(message)
                                      ? {
                                          sourceProviderFolderId:
                                            imapSourceFolder(message)
                                              ?.providerFolderId,
                                        }
                                      : {}),
                                  }),
                                  true,
                                );
                            }
                          : undefined,
                        delete: (message) => deleteWorkspaceMessage(message),
                        canDelete: (message) => !deleteDisabledReason(message),
                        deleteDisabledReason,
                        canDownloadOriginal: (message) => {
                          const account = accounts.find(
                            ({ id }) => id === message.accountId,
                          );
                          return (
                            account?.status === 'active' &&
                            canHaveOriginalMessage(message.providerMessageId) &&
                            findProviderCapabilities(account, providers)
                              ?.downloadOriginal === true
                          );
                        },
                        downloadOriginal: (message) => {
                          void downloadOriginal(mail, message).catch((cause) =>
                            setError(
                              mailErrorMessage(
                                cause,
                                t('workspace.downloadOriginalFailed'),
                              ),
                            ),
                          );
                        },
                        downloadAttachment: (message, attachment) => {
                          void downloadAttachment(
                            mail,
                            message,
                            attachment,
                          ).catch((cause) =>
                            setError(
                              mailErrorMessage(
                                cause,
                                t('workspace.downloadFailed', {
                                  defaultValue:
                                    'Unable to download attachment.',
                                }),
                              ),
                            ),
                          );
                        },
                        reply: (message) => {
                          if (preparingReplyRef.current || composerRequest)
                            return;
                          preparingReplyRef.current = true;
                          void prepareMailReply(mail, message)
                            .then((reply) => {
                              openComposer(
                                reply.value,
                                reply.attachments,
                                reply.accountId,
                                reply.uploads,
                              );
                            })
                            .catch(requestError)
                            .finally(() => {
                              preparingReplyRef.current = false;
                            });
                        },
                        forward: (message) =>
                          openComposer(
                            {
                              ...EMPTY_COMPOSER,
                              mode: 'forward',
                              relatedMessageId: message.id,
                              subject: forwardSubject(message.subject),
                              forwardQuote: createForwardQuote(message),
                              forwardBodyIncluded: true,
                            },
                            [],
                            message.accountId,
                          ),
                        cancelScheduled: (message) =>
                          editScheduledDraft(message, () => {}),
                        editDraft: selectedMessageCanDraft
                          ? (message) =>
                              editScheduledDraft(message, (message) =>
                                openComposer(
                                  {
                                    ...EMPTY_COMPOSER,
                                    mode: 'edit',
                                    draftMessageId: message.id,
                                    draftRevision: message.draftRevision,
                                    draftSource: message.draftSource,
                                    fromAddress: message.from?.address,
                                    to: formatAddressList(message.to),
                                    cc: formatAddressList(message.cc),
                                    bcc: formatAddressList(message.bcc),
                                    subject: message.subject,
                                    ...readDraftComposerBody(message),
                                    draftConflict: message.draftConflict,
                                  },
                                  message.attachments,
                                  message.accountId,
                                ),
                              )
                          : undefined,
                        toggleRead: (message) =>
                          mutateMessage(setMessageRead(message, !message.read)),
                        toggleStarred: (message) =>
                          mutateMessage(
                            mail.updateMessage({
                              accountId: message.accountId,
                              messageId: message.id,
                              starred: !message.starred,
                            }),
                          ),
                        toggleTodo: (message) =>
                          mutateMessage(
                            mail.updateMessage({
                              accountId: message.accountId,
                              messageId: message.id,
                              todo: !message.todo,
                            }),
                          ),
                        saveNote: (message, note) =>
                          mutateMessage(
                            mail.updateMessage({
                              accountId: message.accountId,
                              messageId: message.id,
                              note: note.trim() || null,
                            }),
                          ),
                        toggleLabel: selectedMessageCanUseLabels
                          ? (message, labelId, assigned) =>
                              mutateMessage(
                                mail.updateMessageLabels({
                                  accountId: message.accountId,
                                  messageId: message.id,
                                  addLabelIds: assigned ? [labelId] : [],
                                  removeLabelIds: assigned ? [] : [labelId],
                                }),
                              )
                          : undefined,
                      }
                    : undefined
                }
                actionLabels={{
                  archive: t('workspace.archive', { defaultValue: 'Archive' }),
                  delete: selectedMessageInTrash
                    ? t('workspace.permanentlyDelete', {
                        defaultValue: 'Permanently delete',
                      })
                    : t('workspace.delete', { defaultValue: 'Delete' }),
                  download: t('workspace.download', {
                    defaultValue: 'Download',
                  }),
                  reply: t('workspace.reply', { defaultValue: 'Reply' }),
                  forward: t('workspace.forward', { defaultValue: 'Forward' }),
                  editDraft: t('workspace.editDraft', {
                    defaultValue: 'Edit draft',
                  }),
                  markRead: t('workspace.markRead', {
                    defaultValue: 'Mark read',
                  }),
                  markUnread: t('workspace.markUnread', {
                    defaultValue: 'Mark unread',
                  }),
                  star: t('workspace.star', { defaultValue: 'Star' }),
                  unstar: t('workspace.unstar', {
                    defaultValue: 'Remove star',
                  }),
                  collapseMessage: t('workspace.collapseMessage', {
                    defaultValue: 'Collapse message',
                  }),
                  expandMessage: t('workspace.expandMessage', {
                    defaultValue: 'Expand message',
                  }),
                }}
                labels={{
                  attachmentCount: (count) =>
                    t('workspace.attachmentCount', {
                      count,
                      defaultValue: '{{count}} attachments',
                    }),
                  conversation: (count) =>
                    t('workspace.conversation', {
                      count,
                      defaultValue: '{{count}} messages in this conversation',
                    }),
                  loadMore: t('workspace.loadEarlier', {
                    defaultValue: 'Load earlier messages',
                  }),
                  noSubject: t('workspace.noSubject', {
                    defaultValue: '(no subject)',
                  }),
                  selectMessage: t('workspace.selectMessage', {
                    defaultValue: 'Select a message to read it.',
                  }),
                  unknownSender: t('workspace.unknownSender', {
                    defaultValue: 'Unknown sender',
                  }),
                  labels: t('workspace.labels', { defaultValue: 'Labels' }),
                  note: t('workspace.note', { defaultValue: 'Note' }),
                  notePlaceholder: t('workspace.notePlaceholder', {
                    defaultValue: 'Add a private note…',
                  }),
                  saveNote: t('workspace.saveNote', {
                    defaultValue: 'Save note',
                  }),
                  todo: t('workspace.todo', { defaultValue: 'To do' }),
                  more: t('workspace.more', { defaultValue: 'More actions' }),
                }}
                loading={loadingConversation}
                messages={conversation}
                nextCursor={conversationCursor}
                onLoadMore={loadMoreConversation}
                subject={selected?.subject}
              />
              {selectedFullMessage ? (
                <MessageAsides
                  accounts={accounts}
                  extensions={extensions}
                  message={selectedFullMessage}
                />
              ) : null}
            </div>
          </div>
        )}
        <Sheet open={navigationOpen} onOpenChange={setNavigationOpen}>
          <SheetContent
            side='left'
            closeLabel={t('workspace.closeNavigation', {
              defaultValue: 'Close mailbox navigation',
            })}
            finalFocus={() =>
              navigationButtonRef.current?.getClientRects().length
                ? navigationButtonRef.current
                : workspaceRef.current?.querySelector('input')
            }
          >
            <SheetHeader className='pr-14'>
              <SheetTitle>
                {t('workspace.mailboxNavigation', {
                  defaultValue: 'Mailboxes and folders',
                })}
              </SheetTitle>
            </SheetHeader>
            <div
              className='min-h-0 flex-1 overflow-y-auto'
              onClickCapture={(event) => {
                // Current folders can return early inside the reused sidebar itself.
                if (
                  event.target instanceof Element &&
                  event.target.closest('button[aria-current="page"]')
                )
                  closeMailboxNavigation();
              }}
            >
              {mailboxNavigation}
            </div>
          </SheetContent>
        </Sheet>
        {composerRequest ? (
          <MailWorkspaceComposer
            onSelectAccount={rememberComposeAccount}
            request={composerRequest}
            accounts={accounts}
            providers={providers}
            templateVariables={templateVariables}
            onClose={() => setComposerRequest(undefined)}
            onComplete={(
              result,
              rejectedRecipients,
              operationError,
              details,
            ) => {
              setReloadVersion((version) => version + 1);
              for (const handler of extensions.composer.onComplete.list())
                notifyComposerCompletion(
                  handler,
                  undefined,
                  result,
                  rejectedRecipients,
                  operationError,
                  details,
                );
              const notice =
                result === 'partial'
                  ? t('workspace.submissionPartial', {
                      recipients: rejectedRecipients?.join(', '),
                      defaultValue:
                        'The provider rejected these recipients: {{recipients}}. Sending requests for the other recipients were accepted. Resend only to the rejected addresses.',
                    })
                  : result === 'unknown'
                    ? t('workspace.submissionUnknown', {
                        defaultValue:
                          'The sending result could not be confirmed. Check your mailbox with the provider before sending again.',
                      })
                    : result === 'failed'
                      ? t('workspace.submissionFailed', {
                          defaultValue:
                            'One or more messages could not be sent. Check the delivery result before retrying.',
                        })
                      : result === 'scheduled'
                        ? t('workspace.scheduledSaved')
                        : result === 'draft'
                          ? t('workspace.draftSaved', {
                              defaultValue: 'Draft saved',
                            })
                          : undefined;
              const operationErrorDescription = operationError
                ? mailErrorDescription(operationError)
                : undefined;
              const detail =
                operationError && operationErrorDescription
                  ? `${t(operationErrorDescription.key, {
                      defaultValue: operationErrorDescription.defaultValue,
                    })} (${operationError.code})`
                  : undefined;
              setNotice(
                [notice, detail].filter(Boolean).join(' ') || undefined,
              );
            }}
          />
        ) : null}
      </div>
    </PageContainer>
  );
}

function isActiveSyncRun(run: MailSyncRunView): boolean {
  return run.status === 'pending' || run.status === 'running';
}

function resolveComposeAccountId(
  accounts: readonly MailAccountView[],
  providers: readonly MailProviderView[],
  preferredId?: string,
): string {
  const preferred = accounts.find((account) => account.id === preferredId);
  if (preferred && isSendCapableAccount(preferred, providers)) {
    return preferred.id;
  }
  return (
    accounts.find((account) => isSendCapableAccount(account, providers))?.id ??
    preferred?.id ??
    accounts[0]?.id ??
    ''
  );
}

function isSendCapableAccount(
  account: MailAccountView,
  providers: readonly MailProviderView[],
): boolean {
  return Boolean(
    account.status === 'active' &&
    findProviderCapabilities(account, providers)?.send,
  );
}

function readLastComposeAccountId(userId?: string): string | undefined {
  if (!userId) return undefined;
  try {
    return (
      window.localStorage.getItem(
        `${LAST_COMPOSE_ACCOUNT_KEY_PREFIX}${encodeURIComponent(userId)}`,
      ) ?? undefined
    );
  } catch {
    return undefined;
  }
}

function writeLastComposeAccountId(account: MailAccountView): void {
  try {
    window.localStorage.setItem(
      `${LAST_COMPOSE_ACCOUNT_KEY_PREFIX}${encodeURIComponent(account.userId)}`,
      account.id,
    );
  } catch {
    // Browser privacy settings or storage pressure can disable this preference.
  }
}

function findProviderCapabilities(
  account: MailAccountView | undefined,
  providers: readonly MailProviderView[],
): MailProviderCapabilities | undefined {
  if (!account) return undefined;
  return providers.find(
    (provider) =>
      provider.type === account.provider.type &&
      provider.name === account.provider.name,
  )?.capabilities;
}

function isMessageInTrash(
  message: Pick<MailMessage, 'accountId' | 'folderIds'>,
  foldersByAccountId: ReadonlyMap<string, readonly MailFolder[]>,
): boolean {
  const trash = foldersByAccountId
    .get(message.accountId)
    ?.find((folder) => folder.type === 'trash');
  return Boolean(trash && message.folderIds.includes(trash.providerFolderId));
}

function forwardSubject(subject: string): string {
  return /^fwd?:/iu.test(subject.trim()) ? subject : `Fwd: ${subject}`;
}

async function downloadOriginal(
  mail: MailClient,
  message: MailMessage,
): Promise<void> {
  const stream = await mail.downloadOriginalMessage(
    message.accountId,
    message.id,
    AbortSignal.timeout(65_000),
  );
  let total = 0;
  const bounded = stream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        total += chunk.byteLength;
        if (total > MAIL_ORIGINAL_MAX_BYTES)
          throw new Error(
            'The original message exceeds the download size limit.',
          );
        controller.enqueue(chunk);
      },
      flush() {
        if (total === 0) throw new Error('The original message is empty.');
      },
    }),
  );
  await saveDownload(
    bounded,
    'message/rfc822',
    originalMessageFileName(message.subject),
  );
}

async function downloadAttachment(
  mail: MailClient,
  message: MailMessage,
  attachment: MailMessage['attachments'][number],
): Promise<void> {
  const stream = await mail.downloadAttachment(
    message.accountId,
    message.id,
    attachment.id,
  );
  await saveDownload(stream, attachment.contentType, attachment.fileName);
}

async function saveDownload(
  stream: ReadableStream<Uint8Array>,
  contentType: string,
  fileName: string,
): Promise<void> {
  const blob = await new Response(stream, {
    headers: { 'content-type': contentType },
  }).blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function needsReauthorization(account: MailAccountView): boolean {
  return (
    account.status === 'reauthorizationRequired' || account.status === 'revoked'
  );
}

/** What applications registered beside the open message, given its counterpart addresses. */
function MessageAsides({
  accounts,
  extensions,
  message,
}: {
  readonly accounts: readonly MailAccountView[];
  readonly extensions: MailExtensions;
  readonly message: MailMessage;
}): ReactElement | null {
  const asides = extensions.slots.messageAside.list();
  const addresses = useMemo(() => {
    const own = new Set(
      accounts.map((account) => account.address.toLowerCase()),
    );
    return [
      ...new Set(
        [message.from, ...message.to, ...message.cc]
          .flatMap((address) =>
            address ? [address.address.toLowerCase()] : [],
          )
          .filter((address) => !own.has(address)),
      ),
    ];
  }, [accounts, message]);
  if (asides.length === 0) return null;
  return (
    <aside
      data-slot='mail-message-aside'
      className='shrink-0 space-y-3 border-t bg-muted/10 p-4'
    >
      {asides.map((aside) => (
        <MailSlotBoundary key={aside.name}>
          <aside.component message={message} addresses={addresses} />
        </MailSlotBoundary>
      ))}
    </aside>
  );
}

/** Returns the personal Mail accounts path when the application has registered that page. */
export function useMailAccountsHref(): string | undefined {
  const { routes } = useClientApplication().runtime;
  const hasAccountsPage = routes.some(function visit(route): boolean {
    return (
      route.id === '@nocobase/app-plugin-mail:mailAccounts' ||
      !!route.children?.some(visit)
    );
  });
  return hasAccountsPage ? MAIL_ACCOUNTS_PAGE_PATH : undefined;
}
