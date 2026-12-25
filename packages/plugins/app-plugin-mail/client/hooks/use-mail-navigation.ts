import { realtimeClientToken, useService } from '@nocobase/app-client';
import type { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { MailComposerRequest } from '../contracts/composer.js';
import type {
  MailboxFolderGroup,
  MailboxSidebarCounts,
  MailboxSmartView,
} from '../components/mailbox-sidebar.js';
import { findProviderCapabilities } from '../lib/mail-composer-state.js';
import type { ComposerState } from '../lib/mail-composer-state.js';
import {
  getMailFolderSections,
  getVirtualMailFolders,
  type MailDefaultFolderNames,
  type MailSystemFolderNames,
} from '../lib/mail-folders.js';
import {
  mailErrorMessage,
  type MailAccountView,
  type MailFolder,
  type MailLabel,
  type MailMessage,
  type MailProviderView,
} from '../mail-client.js';
import { useMailClient } from '../runtime.js';
import {
  MAIL_UNREAD_COUNT_CHANGED_EVENT,
  subscribeToMailInvalidations,
} from '../subscription.js';
import { MAIL_VIRTUAL_FOLDER_IDS } from '../../shared/mail.js';

/** Dispatched on `window` after accounts or labels change elsewhere, such as on Mail settings, so Mail's navigation reloads them. */
export const MAIL_NAVIGATION_CHANGED_EVENT = 'nocobase:mail-navigation-changed';

/** Tells Mail's navigation that accounts or labels changed. */
export function notifyMailNavigationChanged(): void {
  window.dispatchEvent(new Event(MAIL_NAVIGATION_CHANGED_EVENT));
}

const LAST_COMPOSE_ACCOUNT_KEY_PREFIX =
  'nocobase:mail:last-compose-account:v1:';

/**
 * What the Mail workspace's navigation shows and selects — accounts, folders, labels and their counts — with the
 * composer it opens. The workspace page owns one of its own; inside the route sidebar the plugin's
 * `MailWorkspaceProvider` owns it, so the sidebar, the workspace and the other Mail pages share it.
 */
export interface MailNavigationState {
  readonly accounts: readonly MailAccountView[];
  readonly providers: readonly MailProviderView[];
  readonly customLabels: readonly MailLabel[];
  readonly loadingAccounts: boolean;
  /**
   * Why the latest read of the accounts failed, kept until one succeeds. While `accounts` is empty too, whether the
   * person has any is unknown.
   */
  readonly accountsError: string | undefined;
  /** The latest failure loading providers, labels or folders. */
  readonly error: string | undefined;
  readonly clearError: () => void;
  /** Accounts the person must reconnect before they synchronize or send again. */
  readonly reauthorizationAccounts: readonly MailAccountView[];

  /** The account in view; empty for every account. */
  readonly accountId: string;
  readonly folderId: string | undefined;
  /** The account a folder belongs to when it is picked under one account among all of them. */
  readonly folderAccountId: string | undefined;
  readonly labelId: string | undefined;
  readonly smartView: MailboxSmartView;
  readonly selectAccount: (accountId: string) => void;
  readonly selectFolder: (folderId?: string, folderAccountId?: string) => void;
  readonly selectLabel: (labelId?: string) => void;
  readonly selectSmartView: (view: MailboxSmartView) => void;

  /** The standard folders of the account in view, or the virtual ones across every account. */
  readonly folders: readonly MailFolder[];
  readonly foldersByAccountId: ReadonlyMap<string, readonly MailFolder[]>;
  readonly accountFolderGroups: readonly MailboxFolderGroup[];
  readonly folderNames: MailDefaultFolderNames;
  readonly systemFolderNames: MailSystemFolderNames;
  readonly counts: MailboxSidebarCounts | undefined;

  /** Loads accounts, providers and labels again. */
  readonly reload: (clearError?: boolean) => void;
  /** Loads folders and counts again, as after mail was synchronized or sent. */
  readonly refresh: () => void;

  readonly composeAccountId: string;
  readonly rememberComposeAccount: (accountId: string) => void;
  /** Whether the account Compose starts from can send. */
  readonly canSend: boolean;
  readonly composerRequest: MailComposerRequest | undefined;
  /**
   * Opens the composer unless one is open; does nothing for an account that is not connected. `template` fills it
   * with a saved template, as Use now on Mail settings does.
   */
  readonly openComposer: (
    value: ComposerState,
    attachments?: MailMessage['attachments'],
    preferredAccountId?: string,
    uploads?: MailComposerRequest['uploads'],
    template?: MailComposerRequest['template'],
  ) => void;
  readonly closeComposer: () => void;
  /** Counts the composer's completions, so the page that shows mail reloads its list after a send. */
  readonly completedVersion: number;
  readonly markComposerCompleted: () => void;
}

/** Owns the navigation state of the Mail workspace; nothing loads while `enabled` is false. */
export function useMailNavigation({
  enabled,
  t,
}: {
  readonly enabled: boolean;
  readonly t: ReturnType<typeof useTranslation>['t'];
}): MailNavigationState {
  const mail = useMailClient();
  const [accounts, setAccounts] = useState<readonly MailAccountView[]>([]);
  const [providers, setProviders] = useState<readonly MailProviderView[]>([]);
  const [customLabels, setCustomLabels] = useState<readonly MailLabel[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [accountsError, setAccountsError] = useState<string>();
  const [error, setError] = useState<string>();
  const [accountId, setAccountId] = useState('');
  const accountIdRef = useRef('');
  const [folderId, setFolderId] = useState<string | undefined>(
    MAIL_VIRTUAL_FOLDER_IDS.inbox,
  );
  const [folderAccountId, setFolderAccountId] = useState<string>();
  const [labelId, setLabelId] = useState<string>();
  const [smartView, setSmartView] = useState<MailboxSmartView>('all');
  const [folders, setFolders] = useState<readonly MailFolder[]>([]);
  const [foldersByAccountId, setFoldersByAccountId] = useState<
    ReadonlyMap<string, readonly MailFolder[]>
  >(() => new Map());
  const [counts, setCounts] = useState<MailboxSidebarCounts>();
  const [version, setVersion] = useState(0);
  const [countVersion, setCountVersion] = useState(0);
  const [composeAccountId, setComposeAccountId] = useState('');
  const [composerRequest, setComposerRequest] = useState<MailComposerRequest>();
  const [completedVersion, setCompletedVersion] = useState(0);

  const errorMessage = useCallback(
    (cause: unknown): string =>
      mailErrorMessage(
        cause,
        t('errors.requestFailed', { defaultValue: 'Mail request failed.' }),
      ),
    [t],
  );
  const requestError = useCallback(
    (cause: unknown): void => setError(errorMessage(cause)),
    [errorMessage],
  );

  // Only the latest load applies, so a slow earlier answer never replaces a newer one.
  const accountsRequestRef = useRef(0);
  const providersRef = useRef<readonly MailProviderView[]>([]);
  const reload = useCallback(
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
            setAccountsError(errorMessage(accountsResult.reason));
            return;
          }
          setAccountsError(undefined);
          if (providersResult.status === 'rejected')
            requestError(providersResult.reason);
          if (labelsResult.status === 'rejected')
            requestError(labelsResult.reason);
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
            setCustomLabels((current) =>
              JSON.stringify(current) === JSON.stringify(labelsResult.value)
                ? current
                : labelsResult.value,
            );
          setComposeAccountId((current) =>
            nextAccounts.some((account) => account.id === current)
              ? current
              : resolveComposeAccountId(
                  nextAccounts,
                  nextProviders,
                  readLastComposeAccountId(nextAccounts[0]?.userId),
                ),
          );
          if (
            accountIdRef.current &&
            !nextAccounts.some((account) => account.id === accountIdRef.current)
          ) {
            accountIdRef.current = '';
            setAccountId('');
            setFolders([]);
            setFolderId(MAIL_VIRTUAL_FOLDER_IDS.inbox);
            setFolderAccountId(undefined);
            setLabelId(undefined);
          }
          // A label that was removed no longer filters the list.
          if (labelsResult.status === 'fulfilled')
            setLabelId((current) =>
              current &&
              !labelsResult.value.some((label) => label.id === current)
                ? undefined
                : current,
            );
        })
        .catch(requestError)
        .finally(() => {
          if (requestId === accountsRequestRef.current)
            setLoadingAccounts(false);
        });
    },
    [errorMessage, mail, requestError],
  );

  useEffect(() => {
    if (!enabled) return;
    void Promise.resolve().then(() => reload());
    const onChange = (): void => reload(false);
    window.addEventListener(MAIL_NAVIGATION_CHANGED_EVENT, onChange);
    return () => {
      // An answer arriving after the navigation went to sleep is dropped.
      accountsRequestRef.current += 1;
      window.removeEventListener(MAIL_NAVIGATION_CHANGED_EVENT, onChange);
    };
  }, [enabled, reload]);

  // Changes made elsewhere, such as mail arriving or an account losing its authorization in another window, reach the
  // accounts and the counts. A burst of changes reloads them once.
  const realtime = useService(realtimeClientToken);
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleReload = (): void => {
      if (timer !== undefined) return;
      timer = setTimeout(() => {
        timer = undefined;
        reload(false);
        setCountVersion((current) => current + 1);
      }, 100);
    };
    let ready = false;
    const unsubscribe = subscribeToMailInvalidations(
      realtime,
      window,
      () => {
        // Mounting has just loaded everything; only what follows is a change.
        if (!ready) {
          ready = true;
          return;
        }
        scheduleReload();
      },
      () => reload(false),
    );
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      unsubscribe();
    };
  }, [enabled, realtime, reload]);

  const folderNames = useMemo<MailDefaultFolderNames>(
    () => ({
      inbox: t('workspace.defaultFolders.inbox', { defaultValue: 'Inbox' }),
      sent: t('workspace.defaultFolders.sent', { defaultValue: 'Sent' }),
      drafts: t('workspace.defaultFolders.drafts', { defaultValue: 'Drafts' }),
      trash: t('workspace.defaultFolders.trash', { defaultValue: 'Trash' }),
      junk: t('workspace.defaultFolders.junk', { defaultValue: 'Spam' }),
      archive: t('workspace.defaultFolders.archive', {
        defaultValue: 'Archive',
      }),
    }),
    [t],
  );
  const systemFolderNames = useMemo<MailSystemFolderNames>(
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
    if (!enabled) return;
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
        if (result.status === 'fulfilled')
          next.set(result.value.accountId, result.value.folders);
        else requestError(result.reason);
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
  }, [accountId, accounts, enabled, folderNames, mail, requestError, version]);

  const accountFolderGroups = useMemo(
    () =>
      accounts.map((account) => {
        const accountFolders = foldersByAccountId.get(account.id) ?? [];
        return {
          accountId: account.id,
          accountLabel: account.address,
          folders: accountId
            ? getMailFolderSections(account.id, accountFolders, folderNames)
                .other
            : accountFolders,
        };
      }),
    [accountId, accounts, folderNames, foldersByAccountId],
  );

  // Counts beside the inbox, drafts and unread views, for the account in view.
  useEffect(() => {
    if (!enabled) return;
    const onChange = (): void => setCountVersion((current) => current + 1);
    window.addEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, onChange);
    return () =>
      window.removeEventListener(MAIL_UNREAD_COUNT_CHANGED_EVENT, onChange);
  }, [enabled]);
  useEffect(() => {
    if (!enabled || accounts.length === 0) return;
    let active = true;
    const scope = accountId || undefined;
    const count = (filter: {
      readonly folderId?: string;
      readonly unread?: boolean;
    }): Promise<number> => mail.countMessages({ accountId: scope, ...filter });
    const timer = window.setTimeout(() => {
      void Promise.allSettled([
        count({ folderId: MAIL_VIRTUAL_FOLDER_IDS.inbox, unread: true }),
        count({ folderId: MAIL_VIRTUAL_FOLDER_IDS.drafts }),
        count({ unread: true }),
      ]).then(([inbox, drafts, unread]) => {
        if (!active) return;
        const value = (result: PromiseSettledResult<number>) =>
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
  }, [accountId, accounts, countVersion, enabled, mail, version]);

  const rememberComposeAccount = useCallback(
    (nextAccountId: string): void => {
      const account = accounts.find((item) => item.id === nextAccountId);
      if (!account) return;
      setComposeAccountId(account.id);
      writeLastComposeAccountId(account);
    },
    [accounts],
  );

  const selectAccount = useCallback(
    (value: string): void => {
      if (value === accountIdRef.current) return;
      accountIdRef.current = value;
      setAccountId(value);
      if (value) rememberComposeAccount(value);
      setFolders([]);
      setFolderId(MAIL_VIRTUAL_FOLDER_IDS.inbox);
      setFolderAccountId(undefined);
      setLabelId(undefined);
      setSmartView('all');
    },
    [rememberComposeAccount],
  );
  const selectFolder = useCallback(
    (value?: string, ownerAccountId?: string): void => {
      setFolderId(value);
      setFolderAccountId(ownerAccountId);
      setLabelId(undefined);
      setSmartView('all');
    },
    [],
  );
  const selectLabel = useCallback((value?: string): void => {
    setLabelId(value);
    setFolderId(value ? undefined : MAIL_VIRTUAL_FOLDER_IDS.inbox);
    setFolderAccountId(undefined);
    setSmartView('all');
  }, []);
  const selectSmartView = useCallback((value: MailboxSmartView): void => {
    setSmartView(value);
    if (value === 'all') return;
    setFolderId(undefined);
    setFolderAccountId(undefined);
    setLabelId(undefined);
  }, []);

  const composerRequestRef = useRef(composerRequest);
  useEffect(() => {
    composerRequestRef.current = composerRequest;
  }, [composerRequest]);
  const openComposer = useCallback(
    (
      value: ComposerState,
      attachments: MailMessage['attachments'] = [],
      preferredAccountId?: string,
      uploads?: MailComposerRequest['uploads'],
      template?: MailComposerRequest['template'],
    ): void => {
      const targetAccountId = preferredAccountId ?? composeAccountId;
      if (
        composerRequestRef.current ||
        !accounts.some((account) => account.id === targetAccountId)
      )
        return;
      rememberComposeAccount(targetAccountId);
      const request = {
        value,
        attachments,
        accountId: targetAccountId,
        uploads,
        template,
      };
      composerRequestRef.current = request;
      setComposerRequest(request);
    },
    [accounts, composeAccountId, rememberComposeAccount],
  );
  const closeComposer = useCallback(() => {
    composerRequestRef.current = undefined;
    setComposerRequest(undefined);
  }, []);
  const markComposerCompleted = useCallback(() => {
    setCompletedVersion((current) => current + 1);
    setVersion((current) => current + 1);
  }, []);
  const refresh = useCallback(() => setVersion((current) => current + 1), []);
  const clearError = useCallback(() => setError(undefined), []);

  const composeAccount = accounts.find(
    (account) => account.id === composeAccountId,
  );
  const canSend = Boolean(
    composeAccount?.status === 'active' &&
    findProviderCapabilities(composeAccount, providers)?.send,
  );
  const reauthorizationAccounts = useMemo(
    () => accounts.filter(needsReauthorization),
    [accounts],
  );

  // One object per change, so what shares it, such as the plugin's provider, re-renders only when it changes.
  return useMemo(
    () => ({
      accounts,
      providers,
      customLabels,
      loadingAccounts,
      accountsError,
      error,
      clearError,
      reauthorizationAccounts,
      accountId,
      folderId,
      folderAccountId,
      labelId,
      smartView,
      selectAccount,
      selectFolder,
      selectLabel,
      selectSmartView,
      folders,
      foldersByAccountId,
      accountFolderGroups,
      folderNames,
      systemFolderNames,
      counts,
      reload,
      refresh,
      composeAccountId,
      rememberComposeAccount,
      canSend,
      composerRequest,
      openComposer,
      closeComposer,
      completedVersion,
      markComposerCompleted,
    }),
    [
      accountFolderGroups,
      accountId,
      accounts,
      accountsError,
      canSend,
      clearError,
      closeComposer,
      completedVersion,
      composeAccountId,
      composerRequest,
      counts,
      customLabels,
      error,
      folderAccountId,
      folderId,
      folderNames,
      folders,
      foldersByAccountId,
      labelId,
      loadingAccounts,
      markComposerCompleted,
      openComposer,
      providers,
      reauthorizationAccounts,
      refresh,
      reload,
      rememberComposeAccount,
      selectAccount,
      selectFolder,
      selectLabel,
      selectSmartView,
      smartView,
      systemFolderNames,
    ],
  );
}

export function needsReauthorization(account: MailAccountView): boolean {
  return (
    account.status === 'reauthorizationRequired' || account.status === 'revoked'
  );
}

function resolveComposeAccountId(
  accounts: readonly MailAccountView[],
  providers: readonly MailProviderView[],
  preferredId?: string,
): string {
  const preferred = accounts.find((account) => account.id === preferredId);
  if (preferred && isSendCapableAccount(preferred, providers))
    return preferred.id;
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
