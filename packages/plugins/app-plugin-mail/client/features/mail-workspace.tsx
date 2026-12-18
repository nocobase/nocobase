import { useCan } from '@nocobase/app-plugin-authorization/client';
import { MAIL_ACCESS } from '../../shared/access.js';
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
  Archive,
  AtSign,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Mail,
  Mailbox,
  MailOpen,
  Inbox,
  PenLine,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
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
  useToaster,
  type ToastOptions,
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
  type MailboxSidebarCounts,
  type MailboxSmartView,
} from '../components/index.js';
import type { MailMessageListRow } from '../../shared/message-rows.js';
import { MailConfirmDialog } from '../components/mail-confirm-dialog.js';
import { MailLabelTag } from '../components/mail-label-tag.js';
import { MailReauthorizationNotice } from '../components/mail-reauthorization-notice.js';
import { Alert, AlertAction, AlertTitle } from '../components/ui/alert.js';
import { Button } from '../components/ui/button.js';
import { Checkbox } from '../components/ui/checkbox.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../components/ui/empty.js';
import { Skeleton } from '../components/ui/skeleton.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '../components/ui/input-group.js';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../components/ui/popover.js';
import { runMailBatch } from '../lib/mail-batch.js';
import { saveMailDownload } from '../lib/mail-save-download.js';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.js';
import { FieldError } from '../components/ui/field.js';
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
  type MailMessageSummary,
  type MailProviderCapabilities,
  type MailProviderView,
  type MailSyncRunView,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import { mailSyncDateMonthsAgo } from '../../shared/mail-sync-date.js';
import {
  MAIL_VIRTUAL_FOLDER_IDS,
  type MailMoveMessageInput,
} from '../../shared/mail.js';
import { useMailExtensions, type MailExtensions } from '../extensions.js';
import { notifyComposerCompletion } from '../lib/mail-composer-completion.js';
import { MailSlotBoundary } from '../components/mail-slot-boundary.js';
import type { MailWorkspaceSearch } from '../hooks/use-mail-workspace-search.js';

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
  search,
  title,
  description,
  accountsHref,
  headerActions,
  templateVariables = {},
}: MailWorkspacePageProps & {
  readonly t: ReturnType<typeof useTranslation>['t'];
  readonly search: MailWorkspaceSearch;
}): ReactElement {
  const mail = useMailClient();
  const toaster = useToaster();
  const { can: canSendMail } = useCan(MAIL_ACCESS.send);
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
  const { query, setQuery, debouncedQuery } = search;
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
  const [reloadVersion, setReloadVersion] = useState(0);
  const accountIdRef = useRef('');
  const [composeAccountId, setComposeAccountId] = useState('');
  const [composerRequest, setComposerRequest] = useState<MailComposerRequest>();
  const [counts, setCounts] = useState<MailboxSidebarCounts>();
  const [countVersion, setCountVersion] = useState(0);
  const [checked, setChecked] = useState<{
    readonly listVersion: number;
    readonly keys: ReadonlySet<string>;
  }>({ listVersion: -1, keys: new Set() });
  const [pendingDelete, setPendingDelete] =
    useState<readonly MailMessageListRow[]>();
  // The open message waiting for the person to confirm its permanent deletion.
  const [pendingPermanentDelete, setPendingPermanentDelete] =
    useState<MailMessage>();
  const [batchBusy, setBatchBusy] = useState(false);
  const [narrow, setNarrow] = useState(false);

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
    rows,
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
    refreshPage,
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
  const messageProviderCapabilities = (
    message: Pick<MailMessage, 'accountId'>,
  ): MailProviderCapabilities | undefined =>
    findProviderCapabilities(
      accounts.find((account) => account.id === message.accountId),
      providers,
    );
  const deleteDisabledReason = (
    message: MailMessageSummary,
  ): string | undefined => {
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
    if (!messageProviderCapabilities(message)?.moveMessage && !inTrash(message))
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
  const isActiveAccountMessage = (message: Pick<MailMessage, 'accountId'>) =>
    accounts.find((account) => account.id === message.accountId)?.status ===
    'active';
  /** Moving a message to its account's Archive folder, or undefined when this view cannot. */
  const archiveRequest = (
    message: MailMessageSummary,
  ): MailMoveMessageInput | undefined => {
    if (
      message.draft ||
      !isActiveAccountMessage(message) ||
      !messageProviderCapabilities(message)?.moveMessage
    )
      return undefined;
    const archive = foldersByAccountId
      .get(message.accountId)
      ?.find((folder) => folder.type === 'archive');
    if (!archive || message.folderIds.includes(archive.providerFolderId))
      return undefined;
    if (!isImapMessage(message))
      return {
        accountId: message.accountId,
        messageId: message.id,
        providerFolderId: archive.providerFolderId,
      };
    const source = imapSourceFolder(message);
    return source
      ? {
          accountId: message.accountId,
          messageId: message.id,
          providerFolderId: archive.providerFolderId,
          sourceProviderFolderId: source.providerFolderId,
        }
      : undefined;
  };
  const deleteRequest = (message: MailMessageSummary): Promise<void> =>
    isImapMessage(message)
      ? mail.deleteMessage(message.accountId, message.id, inTrash(message), {
          sourceProviderFolderId: imapSourceFolder(message)?.providerFolderId,
        })
      : mail.deleteMessage(message.accountId, message.id, inTrash(message));

  // Only the latest load applies, so a slow earlier answer never replaces a newer one.
  const accountsRequestRef = useRef(0);
  const providersRef = useRef<readonly MailProviderView[]>([]);
  const loadAccounts = useCallback(
    (clearError = true): void => {
      const requestId = ++accountsRequestRef.current;
      setLoadingAccounts(true);
      if (clearError) setError(undefined);
      void Promise.allSettled([
        mail.listAccounts(),
        mail.listProviders(),
        mail.listLabels(),
      ])
        .then(([accountsResult, providersResult, labelsResult]) => {
          if (requestId !== accountsRequestRef.current) return;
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
          // A Provider or label list that failed to load this time keeps what was loaded before.
          const nextProviders =
            providersResult.status === 'fulfilled'
              ? providersResult.value
              : providersRef.current;
          providersRef.current = nextProviders;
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
          if (labelsResult.status === 'fulfilled')
            setCustomLabels(labelsResult.value);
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
        .finally(() => {
          if (requestId === accountsRequestRef.current)
            setLoadingAccounts(false);
        });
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

  // Read when a request settles: the conversation open by then, which may differ from the one open when it started.
  const latestSelectedRef = useRef(selected);
  useEffect(() => {
    latestSelectedRef.current = selected;
  });
  /** Closes the open conversation only when one of the messages that actually left the list belongs to it. */
  const closeSelectionIfRemoved = (
    removed: readonly Pick<
      MailMessageSummary,
      'id' | 'accountId' | 'conversationId'
    >[],
  ): boolean => {
    const current = latestSelectedRef.current;
    const selectionRemoved = Boolean(
      current &&
      removed.some(
        (message) =>
          message.accountId === current.accountId &&
          (message.id === current.id ||
            (current.conversationId !== undefined &&
              message.conversationId === current.conversationId)),
      ),
    );
    if (selectionRemoved) clearSelection();
    return selectionRemoved;
  };

  const mutateMessage = (
    operation: Promise<MailMessage | void>,
    removedMessage?: MailMessageSummary,
  ): void => {
    setError(undefined);
    void operation.then((updated) => {
      if (updated) {
        updateVisibleMessage(updated);
        window.dispatchEvent(new Event(MAIL_UNREAD_COUNT_CHANGED_EVENT));
      }
      if (removedMessage)
        reloadInPlace(closeSelectionIfRemoved([removedMessage]));
    }, requestError);
  };
  // Mail that left the list is reloaded on the page the person is on, keeping any other open conversation.
  const reloadInPlace = (withoutSelection: boolean): void => {
    // A conversation still loading keeps its own request; only the list is reloaded then.
    if (
      refreshPage(withoutSelection) === false &&
      (withoutSelection || refreshPage(true) === false)
    )
      setReloadVersion((version) => version + 1);
  };

  const cancellingScheduledRef = useRef(false);
  const cancelScheduledDraft = async (
    message: MailMessage,
  ): Promise<MailMessage> => {
    if (!message.scheduledSend) return message;
    if (!canSendMail) throw new Error(t('access.denied'));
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
    if (inTrash(message)) setPendingPermanentDelete(message);
    else mutateMessage(deleteRequest(message), message);
  };
  const confirmPermanentDelete = (): void => {
    if (!pendingPermanentDelete) return;
    setPendingPermanentDelete(undefined);
    // Its folders may have changed while the question was open, such as when it was moved out of Trash elsewhere: then
    // it is no longer what was asked about, and stays.
    const message =
      conversation.find(
        (item) =>
          item.id === pendingPermanentDelete.id &&
          item.accountId === pendingPermanentDelete.accountId,
      ) ?? pendingPermanentDelete;
    if (inTrash(message)) mutateMessage(deleteRequest(message), message);
    else requestError(undefined);
  };

  const checkedKeys =
    checked.listVersion === listVersion ? checked.keys : EMPTY_KEYS;
  const checkedRows = rows.filter((row) => checkedKeys.has(row.key));
  const setRowChecked = (row: MailMessageListRow, value: boolean): void =>
    setChecked(() => {
      const keys = new Set(checkedKeys);
      if (value) keys.add(row.key);
      else keys.delete(row.key);
      return { listVersion, keys };
    });
  const clearChecked = (): void => setChecked({ listVersion, keys: new Set() });

  /**
   * Runs one action over the given rows with the existing single-message requests, every matching message of a
   * conversation included wherever the page ends, then says how many succeeded and failed. Changes that remove mail reload the list.
   */
  const runRows = (
    action: WorkspaceBatchAction,
    targetRows: readonly MailMessageListRow[],
    summarize: boolean,
  ): Promise<void> => {
    const targets = targetRows.flatMap((row) =>
      row.messages.filter((message) => {
        if (action.kind === 'read') return !message.read;
        if (action.kind === 'unread') return message.read;
        if (action.kind === 'star') return !message.starred;
        if (action.kind === 'unstar') return message.starred;
        if (action.kind === 'label')
          return !message.labelIds.includes(action.labelId);
        return true;
      }),
    );
    // A conversation is starred through its newest message only.
    const messagesToChange =
      action.kind === 'star'
        ? targetRows.map((row) => row.message).filter((m) => !m.starred)
        : targets;
    if (messagesToChange.length === 0) return Promise.resolve();
    setError(undefined);
    const removes = action.kind === 'archive' || action.kind === 'delete';
    return runMailBatch<MailMessageSummary, MailMessage | void>(
      messagesToChange,
      (message) => {
        if (!isActiveAccountMessage(message)) return undefined;
        switch (action.kind) {
          case 'read':
          case 'unread':
            return setMessageRead(message, action.kind === 'read');
          case 'star':
          case 'unstar':
            return mail.updateMessage({
              accountId: message.accountId,
              messageId: message.id,
              starred: action.kind === 'star',
            });
          case 'label':
            return mail.updateMessageLabels({
              accountId: message.accountId,
              messageId: message.id,
              addLabelIds: [action.labelId],
              removeLabelIds: [],
            });
          case 'archive': {
            const request = archiveRequest(message);
            return request ? mail.moveMessage(request) : undefined;
          }
          case 'delete':
            return deleteDisabledReason(message)
              ? undefined
              : deleteRequest(message);
        }
      },
    ).then((result) => {
      for (const value of result.values) if (value) updateVisibleMessage(value);
      if (result.succeeded > 0)
        window.dispatchEvent(new Event(MAIL_UNREAD_COUNT_CHANGED_EVENT));
      if (removes && result.succeeded > 0)
        reloadInPlace(closeSelectionIfRemoved(result.succeededItems));
      if (summarize)
        toaster.show({
          type: result.failed === 0 ? 'success' : 'warning',
          title: t('workspace.batch.result', {
            succeeded: result.succeeded,
            failed: result.failed,
            defaultValue: 'Succeeded: {{succeeded}}. Failed: {{failed}}.',
          }),
        });
      else if (result.failed > 0)
        setError(
          t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
        );
    });
  };
  const runBatch = (action: WorkspaceBatchAction): void => {
    if (batchBusy || checkedRows.length === 0) return;
    setBatchBusy(true);
    void runRows(action, checkedRows, true).finally(() => {
      setBatchBusy(false);
      clearChecked();
    });
  };
  const rowCanArchive = (row: MailMessageListRow): boolean =>
    row.messages.every((message) => Boolean(archiveRequest(message)));
  const rowCanDelete = (row: MailMessageListRow): boolean =>
    row.messages.every(
      (message) =>
        isActiveAccountMessage(message) && !deleteDisabledReason(message),
    );
  const rowsInTrash = (targetRows: readonly MailMessageListRow[]): boolean =>
    targetRows.some((row) => row.messages.some((message) => inTrash(message)));
  const deletingForever =
    pendingDelete?.length === 1 && rowsInTrash(pendingDelete);
  const confirmDelete = (): void => {
    if (!pendingDelete) return;
    const targetRows = pendingDelete;
    setBatchBusy(true);
    void runRows({ kind: 'delete' }, targetRows, true).finally(() => {
      setBatchBusy(false);
      setPendingDelete(undefined);
      clearChecked();
    });
  };

  // Counts beside the inbox, drafts and unread views, for the account in view, from the list's own totals.
  useEffect(() => {
    const onChange = (): void => setCountVersion((version) => version + 1);
    window.addEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, onChange);
    return () =>
      window.removeEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, onChange);
  }, []);
  useEffect(() => {
    if (accounts.length === 0) return;
    let active = true;
    const scope = accountId || undefined;
    const count = (filter: {
      readonly folderId?: string;
      readonly unread?: boolean;
    }): Promise<number | undefined> =>
      mail.countMessages({ accountId: scope, ...filter });
    const timer = window.setTimeout(() => {
      void Promise.allSettled([
        count({ folderId: MAIL_VIRTUAL_FOLDER_IDS.inbox, unread: true }),
        count({ folderId: MAIL_VIRTUAL_FOLDER_IDS.drafts }),
        count({ unread: true }),
      ]).then(([inbox, drafts, unread]) => {
        if (!active) return;
        const value = (result: PromiseSettledResult<number | undefined>) =>
          result.status === 'fulfilled' ? result.value : undefined;
        setCounts({
          inbox: value(inbox),
          drafts: value(drafts),
          unread: value(unread),
        });
      });
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [accountId, accounts, countVersion, mail, reloadVersion]);

  // The workspace's own width decides whether Compose also sits in the toolbar, as the sidebar folds into a drawer.
  useEffect(() => {
    const element = workspaceRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const rem =
        Number.parseFloat(
          window.getComputedStyle(document.documentElement).fontSize,
        ) || 16;
      setNarrow(
        entry.contentRect.width > 0 && entry.contentRect.width < 56 * rem,
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const syncing = Object.values(syncRuns).some(isActiveSyncRun);
  const accountNames = useMemo(
    () => new Map(accounts.map((account) => [account.id, account.address])),
    [accounts],
  );
  const syncLabel = isAllAccounts
    ? t('workspace.syncAll', { defaultValue: 'Sync all mailboxes' })
    : t('workspace.incrementalRefresh', { defaultValue: 'Sync mailbox' });

  const permanentDeleteText = {
    title: t('workspace.permanentlyDeleteConfirm', {
      defaultValue: 'Permanently delete this message?',
    }),
    description: t('workspace.permanentlyDeleteDescription', {
      defaultValue: 'This action cannot be undone.',
    }),
    confirmLabel: t('workspace.permanentlyDelete', {
      defaultValue: 'Permanently delete',
    }),
  };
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
          defaultValue: 'Needs reauthorization',
        }),
        noMatches: t('workspace.noMatchingAccounts', {
          defaultValue: 'No matching accounts',
        }),
        compose: t('workspace.compose', { defaultValue: 'Compose' }),
        folderNames,
        systemFolderNames,
      }}
      counts={counts}
      onCompose={() => {
        closeMailboxNavigation();
        openComposer(EMPTY_COMPOSER);
      }}
      composeDisabled={!canSend || Boolean(composerRequest)}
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
    <PageContainer className='flex h-full min-h-0 min-w-0 flex-col gap-4 space-y-0 sm:gap-6 sm:space-y-0'>
      <PageHeader
        title={title ?? t('workspace.title', { defaultValue: 'Mailboxes' })}
        description={description}
        actions={
          <div className='flex flex-wrap items-center justify-end gap-2'>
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
                className={syncing ? 'animate-spin' : undefined}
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
                {t('nav.devAccounts', { defaultValue: 'My mailboxes' })}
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
        <MailReauthorizationNotice
          action={
            accountsHref ? (
              <Button
                nativeButton={false}
                render={<a href={resolveAppUrl(accountsHref)} />}
                role='link'
                size='sm'
                variant='outline'
              >
                {t('pages.workspace.reauthorize', {
                  defaultValue: 'Reconnect in My mailboxes',
                })}
              </Button>
            ) : undefined
          }
          message={t('pages.workspace.reauthorizationNotice', {
            addresses: reauthorizationAccounts
              .map((account) => account.address)
              .join(', '),
            defaultValue:
              '{{addresses}} must be reconnected: it does not synchronize or send until then.',
          })}
        />
      ) : null}
      {error ? (
        <Alert variant='destructive'>
          <CircleAlert aria-hidden='true' />
          <AlertTitle>{error}</AlertTitle>
          <AlertAction>
            <Button
              onClick={() => {
                loadAccounts();
                setReloadVersion((version) => version + 1);
                syncRefresh.retry();
              }}
              size='sm'
              variant='outline'
            >
              {t('workspace.retry', { defaultValue: 'Try again' })}
            </Button>
          </AlertAction>
        </Alert>
      ) : null}
      <div
        ref={workspaceRef}
        data-slot='mail-workspace'
        className='@container/mail flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-background'
      >
        {/* One line, as high as the list's title bar below: each field says what it is by its icon and placeholder, and
            to assistive technology by its name. A participant that is not an address or @domain says so on a line of
            its own, only while it is wrong. It starts where the content of the pane below it starts: the message
            list's px-4, and the mailbox sidebar's p-3 once that shows beside it; its end keeps the list's, the pane
            its stretched fields reach. */}
        <div className='flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-1.5 @min-[56rem]/mail:ps-3'>
          {accounts.length > 0 ? (
            <Button
              ref={navigationButtonRef}
              variant='outline'
              className='@min-[56rem]/mail:hidden'
              aria-haspopup='dialog'
              aria-expanded={navigationOpen}
              onClick={() => setNavigationOpen(true)}
            >
              <Mailbox aria-hidden='true' />
              <span className='sr-only @min-[44rem]/mail:not-sr-only'>
                {t('workspace.mailboxNavigation', {
                  defaultValue: 'Mailboxes and folders',
                })}
              </span>
            </Button>
          ) : null}
          <InputGroup className='min-w-40 flex-1 @min-[44rem]/mail:w-64 @min-[44rem]/mail:flex-none'>
            <InputGroupAddon>
              <Search aria-hidden='true' />
            </InputGroupAddon>
            <InputGroupInput
              aria-label={t('workspace.search', {
                defaultValue: 'Search mail',
              })}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('workspace.search', {
                defaultValue: 'Search mail',
              })}
              value={query}
            />
            {query ? (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  aria-label={t('workspace.clearSearch', {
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
          <Popover>
            <PopoverTrigger
              render={<Button variant='outline' />}
              data-slot='mail-filter-trigger'
            >
              <SlidersHorizontal aria-hidden='true' />
              {t('workspace.filter', { defaultValue: 'Filter' })}
              {participant ? (
                <span
                  aria-hidden='true'
                  className='size-1.5 rounded-full bg-primary'
                />
              ) : null}
            </PopoverTrigger>
            <PopoverContent align='start' className='w-80 gap-2 p-3'>
              <label
                htmlFor={`${filterId}-participant`}
                className='text-sm font-medium'
              >
                {t('workspace.participant', { defaultValue: 'Participant' })}
              </label>
              <InputGroup>
                <InputGroupAddon>
                  <AtSign aria-hidden='true' />
                </InputGroupAddon>
                <InputGroupInput
                  id={`${filterId}-participant`}
                  aria-invalid={participantInvalid}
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
                  placeholder={t('workspace.participantPlaceholder', {
                    defaultValue: 'Sender, recipient or @domain',
                  })}
                  value={participant}
                />
              </InputGroup>
              {participantInvalid ? (
                <FieldError
                  id={`${filterId}-participant-error`}
                  className='text-xs'
                >
                  {t('workspace.participantInvalid', {
                    defaultValue:
                      'Enter a valid full email address or @domain.',
                  })}
                </FieldError>
              ) : null}
            </PopoverContent>
          </Popover>
          {participant && !participantInvalid ? (
            <span
              data-slot='mail-filter-chip'
              className='inline-flex h-8 max-w-64 items-center gap-1 rounded-lg border bg-muted/50 ps-2.5 pe-1 text-sm'
            >
              <AtSign
                aria-hidden='true'
                className='size-4 shrink-0 text-muted-foreground'
              />
              <span className='truncate'>{participant}</span>
              <Button
                variant='ghost'
                size='icon-xs'
                aria-label={t('workspace.removeParticipantFilter', {
                  value: participant,
                  defaultValue: 'Remove participant filter {{value}}',
                })}
                onClick={() => {
                  resetMailbox();
                  setParticipant('');
                }}
              >
                <X aria-hidden='true' />
              </Button>
            </span>
          ) : null}
          {narrow ? (
            <Button
              className='ms-auto'
              disabled={!canSend || Boolean(composerRequest)}
              onClick={() => openComposer(EMPTY_COMPOSER)}
            >
              <PenLine aria-hidden='true' />
              {t('workspace.compose', { defaultValue: 'Compose' })}
            </Button>
          ) : null}
        </div>
        {loadingAccounts && accounts.length === 0 ? (
          <div role='status' className='min-h-64 flex-1 overflow-hidden p-4'>
            <span className='sr-only'>
              {t('workspace.loading', { defaultValue: 'Loading messages…' })}
            </span>
            <div aria-hidden='true' className='space-y-2'>
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton className='h-16 w-full rounded-lg' key={index} />
              ))}
            </div>
          </div>
        ) : accounts.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <Inbox aria-hidden='true' />
              </EmptyMedia>
              <EmptyTitle>
                {t('workspace.noAccountsTitle', {
                  defaultValue: 'Connect your first mailbox',
                })}
              </EmptyTitle>
              <EmptyDescription>
                {t('workspace.noAccounts', {
                  defaultValue:
                    'Connect a mail account to sync messages, search conversations, and send from this workspace.',
                })}
              </EmptyDescription>
            </EmptyHeader>
            {accountsHref ? (
              <EmptyContent>
                <Button
                  render={<a href={resolveAppUrl(accountsHref)} />}
                  nativeButton={false}
                  role='link'
                >
                  {t('workspace.connectAccount', {
                    defaultValue: 'Connect mail account',
                  })}
                </Button>
              </EmptyContent>
            ) : null}
          </Empty>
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
                const row = event.target.closest(
                  '[data-slot="mail-message-row-open"]',
                );
                if (row instanceof HTMLButtonElement)
                  selectedRowRef.current = row;
              }}
              className={cn(
                'min-h-0 min-w-0 flex-col @min-[56rem]/mail:flex @min-[56rem]/mail:border-r',
                selected ? 'hidden' : 'flex',
              )}
            >
              <div
                data-slot='mail-list-header'
                className='flex h-11 shrink-0 items-center gap-2 border-b bg-muted/20 px-4'
              >
                {rows.length > 0 ? (
                  <Checkbox
                    aria-label={t('workspace.batch.selectAll', {
                      defaultValue: 'Select all on this page',
                    })}
                    checked={
                      checkedRows.length > 0 &&
                      checkedRows.length === rows.length
                    }
                    indeterminate={
                      checkedRows.length > 0 && checkedRows.length < rows.length
                    }
                    disabled={batchBusy}
                    onCheckedChange={(value) =>
                      setChecked({
                        listVersion,
                        keys: new Set(value ? rows.map((row) => row.key) : []),
                      })
                    }
                  />
                ) : null}
                {checkedRows.length > 0 ? (
                  <div
                    role='toolbar'
                    aria-label={t('workspace.batch.actions', {
                      defaultValue: 'Actions for selected messages',
                    })}
                    data-slot='mail-batch-bar'
                    className='flex min-w-0 flex-1 items-center gap-0.5'
                  >
                    <span
                      aria-live='polite'
                      className='me-auto truncate text-xs font-medium tabular-nums'
                    >
                      {t('workspace.batch.selected', {
                        count: checkedRows.length,
                        defaultValue: '{{count}} selected',
                      })}
                    </span>
                    {(
                      [
                        [
                          'read',
                          MailOpen,
                          t('workspace.markRead', {
                            defaultValue: 'Mark read',
                          }),
                        ],
                        [
                          'unread',
                          Mail,
                          t('workspace.markUnread', {
                            defaultValue: 'Mark unread',
                          }),
                        ],
                        ...(checkedRows.some(rowCanArchive)
                          ? [
                              [
                                'archive',
                                Archive,
                                t('workspace.archive', {
                                  defaultValue: 'Archive',
                                }),
                              ] as const,
                            ]
                          : []),
                      ] as const
                    ).map(([kind, Icon, label]) => (
                      <Button
                        key={kind}
                        variant='ghost'
                        size='icon-sm'
                        aria-label={label}
                        title={label}
                        disabled={batchBusy}
                        onClick={() => runBatch({ kind })}
                      >
                        <Icon aria-hidden='true' />
                      </Button>
                    ))}
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('workspace.delete', {
                        defaultValue: 'Delete',
                      })}
                      title={t('workspace.delete', { defaultValue: 'Delete' })}
                      disabled={batchBusy || !checkedRows.some(rowCanDelete)}
                      onClick={() => setPendingDelete(checkedRows)}
                    >
                      <Trash2 aria-hidden='true' />
                    </Button>
                    {customLabels.length > 0 ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant='ghost'
                              size='icon-sm'
                              disabled={batchBusy}
                            />
                          }
                          aria-label={t('workspace.batch.addLabel', {
                            defaultValue: 'Add label',
                          })}
                          title={t('workspace.batch.addLabel', {
                            defaultValue: 'Add label',
                          })}
                        >
                          <Tag aria-hidden='true' />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align='end' className='w-48'>
                          {customLabels.map((label) => (
                            <DropdownMenuItem
                              key={label.id}
                              onClick={() =>
                                runBatch({ kind: 'label', labelId: label.id })
                              }
                            >
                              <MailLabelTag label={label} />
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('workspace.batch.clear', {
                        defaultValue: 'Clear selection',
                      })}
                      title={t('workspace.batch.clear', {
                        defaultValue: 'Clear selection',
                      })}
                      onClick={clearChecked}
                    >
                      <X aria-hidden='true' />
                    </Button>
                  </div>
                ) : (
                  <h2 className='truncate text-sm font-semibold'>
                    {viewTitle}
                  </h2>
                )}
              </div>
              <MailMessageList
                key={listVersion}
                accountNames={accountNames}
                availableLabels={customLabels}
                labels={{
                  loading: t('workspace.loading', {
                    defaultValue: 'Loading messages…',
                  }),
                  messages: t('workspace.title', { defaultValue: 'Mailboxes' }),
                  empty:
                    folderId && !messageQuery.q && !debouncedParticipant
                      ? t('workspace.emptyFolder', {
                          defaultValue: 'No messages in this folder.',
                        })
                      : t('workspace.empty', {
                          defaultValue: 'No messages match this mailbox view.',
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
                  select: (subject) =>
                    t('workspace.batch.select', {
                      subject,
                      defaultValue: 'Select {{subject}}',
                    }),
                  star: t('workspace.star', { defaultValue: 'Star' }),
                  unstar: t('workspace.unstar', { defaultValue: 'Unstar' }),
                  markRead: t('workspace.markRead', {
                    defaultValue: 'Mark read',
                  }),
                  markUnread: t('workspace.markUnread', {
                    defaultValue: 'Mark unread',
                  }),
                  archive: t('workspace.archive', { defaultValue: 'Archive' }),
                  delete: t('workspace.delete', { defaultValue: 'Delete' }),
                }}
                loading={loadingMessages}
                rows={rows}
                onSelect={selectMessage}
                showAccount={isAllAccounts}
                selectedMessageId={selected?.id}
                checkedKeys={checkedKeys}
                onCheckedChange={batchBusy ? undefined : setRowChecked}
                quickActions={{
                  toggleStarred: (row) =>
                    runRows(
                      {
                        kind: row.messages.some((message) => message.starred)
                          ? 'unstar'
                          : 'star',
                      },
                      [row],
                      false,
                    ),
                  toggleRead: (row) =>
                    runRows(
                      {
                        kind: row.messages.some((message) => !message.read)
                          ? 'read'
                          : 'unread',
                      },
                      [row],
                      false,
                    ),
                  archive: (row) => runRows({ kind: 'archive' }, [row], false),
                  canArchive: rowCanArchive,
                  delete: (row) => {
                    if (rowsInTrash([row])) setPendingDelete([row]);
                    else return runRows({ kind: 'delete' }, [row], false);
                  },
                  canDelete: rowCanDelete,
                }}
              />
              <nav
                aria-label={t('workspace.pagination', {
                  defaultValue: 'Conversation pages',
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
                    : rows.length === 0
                      ? t('workspace.noResults', { defaultValue: '0 results' })
                      : t('workspace.pageRange', {
                          start: pageIndex * messageQuery.pageSize + 1,
                          end: pageIndex * messageQuery.pageSize + rows.length,
                          total,
                          defaultValue: '{{start}}-{{end}} of {{total}}',
                        })}
                </span>
                <div className='flex shrink-0 items-center gap-1'>
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    className='text-muted-foreground'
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
                    <ChevronLeft aria-hidden='true' />
                  </Button>
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    className='text-muted-foreground'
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
                    <ChevronRight aria-hidden='true' />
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
                <ChevronLeft aria-hidden='true' />
                {t('workspace.backToMessages', {
                  defaultValue: 'Back to message list',
                })}
              </Button>
              <MailConversationView
                onMessageLoaded={updateVisibleMessage}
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
                                  message,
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
                        forward: (message) => {
                          if (preparingReplyRef.current || composerRequest)
                            return;
                          preparingReplyRef.current = true;
                          // Like a reply, a body that has not finished downloading is fetched before it is quoted.
                          const incomplete = (item: MailMessage): boolean =>
                            item.contentStatus === 'deferred' ||
                            item.contentStatus === 'failed';
                          void (
                            incomplete(message)
                              ? mail.retryMessageContent(
                                  message.accountId,
                                  message.id,
                                )
                              : Promise.resolve(message)
                          )
                            .then((source) => {
                              if (source !== message)
                                updateVisibleMessage(source);
                              if (incomplete(source)) {
                                setError(
                                  t('content.retryFailed', {
                                    defaultValue:
                                      'Content could not be loaded. You can retry.',
                                  }),
                                );
                                return;
                              }
                              openComposer(
                                {
                                  ...EMPTY_COMPOSER,
                                  mode: 'forward',
                                  relatedMessageId: source.id,
                                  subject: forwardSubject(source.subject),
                                  forwardQuote: createForwardQuote(source),
                                  forwardBodyIncluded: true,
                                },
                                [],
                                source.accountId,
                              );
                            })
                            .catch(requestError)
                            .finally(() => {
                              preparingReplyRef.current = false;
                            });
                        },
                        cancelScheduled: canSendMail
                          ? (message) => editScheduledDraft(message, () => {})
                          : undefined,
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
                  selectMessageHint: t('workspace.selectMessageHint', {
                    defaultValue:
                      'Pick a conversation from the list, or use the filter to find one.',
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
              // What needs the person's attention stays until they close it: the recipients to send to again, or a
              // message that may not have left.
              const notice: ToastOptions | undefined =
                result === 'partial'
                  ? {
                      type: 'warning',
                      duration: 0,
                      title: t('workspace.submissionPartial', {
                        recipients: rejectedRecipients?.join(', '),
                        defaultValue:
                          'The provider rejected these recipients: {{recipients}}. Sending requests for the other recipients were accepted. Resend only to the rejected addresses.',
                      }),
                    }
                  : result === 'unknown'
                    ? {
                        type: 'warning',
                        duration: 0,
                        title: t('workspace.submissionUnknown', {
                          defaultValue:
                            'The sending result could not be confirmed. Check your mailbox with the provider before sending again.',
                        }),
                      }
                    : result === 'failed'
                      ? {
                          type: 'error',
                          duration: 0,
                          title: t('workspace.submissionFailed', {
                            defaultValue:
                              'One or more messages could not be sent. Check the delivery result before retrying.',
                          }),
                        }
                      : result === 'scheduled'
                        ? {
                            type: 'success',
                            title: t('workspace.scheduledSaved'),
                          }
                        : result === 'draft'
                          ? {
                              type: 'success',
                              title: t('workspace.draftSaved', {
                                defaultValue: 'Draft saved',
                              }),
                            }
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
              if (notice) toaster.show({ ...notice, description: detail });
            }}
          />
        ) : null}
      </div>
      <MailConfirmDialog
        open={Boolean(pendingDelete)}
        title={
          deletingForever
            ? permanentDeleteText.title
            : t('workspace.batch.deleteConfirm', {
                count: pendingDelete?.length ?? 0,
                defaultValue: 'Delete {{count}} selected conversations?',
              })
        }
        description={
          deletingForever
            ? permanentDeleteText.description
            : t('workspace.batch.deleteDescription', {
                defaultValue:
                  'Messages move to Trash; messages already in Trash are deleted permanently.',
              })
        }
        confirmLabel={
          deletingForever
            ? permanentDeleteText.confirmLabel
            : t('workspace.delete', { defaultValue: 'Delete' })
        }
        cancelLabel={t('workspace.cancel', { defaultValue: 'Cancel' })}
        destructive
        busy={batchBusy}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(undefined)}
      />
      <MailConfirmDialog
        open={Boolean(pendingPermanentDelete)}
        {...permanentDeleteText}
        cancelLabel={t('workspace.cancel', { defaultValue: 'Cancel' })}
        destructive
        onConfirm={confirmPermanentDelete}
        onCancel={() => setPendingPermanentDelete(undefined)}
      />
    </PageContainer>
  );
}

const EMPTY_KEYS: ReadonlySet<string> = new Set();

type WorkspaceBatchAction =
  | {
      readonly kind:
        'read' | 'unread' | 'star' | 'unstar' | 'archive' | 'delete';
    }
  | { readonly kind: 'label'; readonly labelId: string };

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
  await saveMailDownload(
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
  await saveMailDownload(stream, attachment.contentType, attachment.fileName);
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
