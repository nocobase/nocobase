import { withoutSubmittedDrafts } from '../lib/mail-pending-delivery.js';
import {
  mailMessageListRow,
  mailMessageListRowKey,
  type MailMessageListRow,
} from '../../shared/message-rows.js';
import { ApiClientError } from '@nocobase/app-client';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type {
  MailClient,
  MailAccountView,
  MailMessage,
  MailMessageSummary,
  MailMessagesQuery,
  MailPage,
} from '../mail-client.js';
import { MAIL_UNREAD_COUNT_CHANGED_EVENT } from '../subscription.js';
import { useMailInvalidations } from './use-mail-invalidations.js';

interface MailWorkspaceDataOptions {
  readonly mail: MailClient;
  readonly accounts: readonly MailAccountView[];
  readonly messageQuery: MailMessagesQuery;
  /** Suppress list requests while a filter is invalid or awaiting its debounce. */
  readonly queryEnabled?: boolean;
  readonly reloadVersion: number;
  readonly requestError: (cause: unknown) => void;
  readonly setError: Dispatch<SetStateAction<string | undefined>>;
  readonly onFocus: () => void;
}

/** Owns list/conversation state, pagination and stale responses for one mailbox view. */
export function useMailWorkspaceData({
  mail,
  accounts,
  messageQuery,
  queryEnabled = true,
  reloadVersion,
  requestError,
  setError,
  onFocus,
}: MailWorkspaceDataOptions): MailWorkspaceData {
  const [rows, setRows] = useState<readonly MailMessageListRow[]>([]);
  const [total, setTotal] = useState<number>();
  const [nextCursor, setNextCursor] = useState<string>();
  const [pageCursors, setPageCursors] = useState<
    readonly (string | undefined)[]
  >([undefined]);
  const [pageIndex, setPageIndex] = useState(0);
  const [listVersion, setListVersion] = useState(0);
  const [selected, setSelected] = useState<MailMessageSummary>();
  const [conversation, setConversation] = useState<readonly MailMessage[]>([]);
  const [conversationCursor, setConversationCursor] = useState<string>();
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const conversationRequestIdRef = useRef(0);
  const markingReadRef = useRef(new Map<string, Promise<void>>());
  const openedRef = useRef(new Set<string>());
  const readIntentRef = useRef(new Map<string, number>());
  const readQueueRef = useRef({ running: 0, waiting: [] as (() => void)[] });
  const accountsKey = JSON.stringify(
    accounts.map((account) => [account.id, account.status]).sort(),
  );
  const accountCount = accounts.length;
  const messageRequestIdRef = useRef(0);
  const settledMessageQueryRef = useRef<typeof messageQuery | undefined>(
    undefined,
  );
  const messagePageRequestRef = useRef<number | undefined>(undefined);

  const backgroundRefreshIdRef = useRef(0);
  useEffect(
    () => () => {
      // A conversation still loading when the workspace goes away is not marked read once it arrives.
      backgroundRefreshIdRef.current += 1;
      conversationRequestIdRef.current += 1;
      messageRequestIdRef.current += 1;
      openedRef.current = new Set();
    },
    [],
  );
  const markOpenedMessagesRead = useCallback(
    (openedMessages: readonly MailMessage[], requestId: number): void => {
      for (const message of openedMessages) {
        const key = `${message.accountId}:${message.id}`;
        const opened = openedRef.current;
        if (opened.has(key)) continue;
        opened.add(key);
        if (
          message.read ||
          message.draft ||
          markingReadRef.current.has(key) ||
          !accounts.some(
            (account) =>
              account.id === message.accountId && account.status === 'active',
          )
        )
          continue;
        const intent = readIntentRef.current.get(key);
        const operation = enqueueRead(readQueueRef.current, async () => {
          if (
            !openedRef.current.has(key) ||
            readIntentRef.current.get(key) !== intent
          )
            return;
          const updated = await mail.updateMessage({
            accountId: message.accountId,
            messageId: message.id,
            read: true,
          });
          return updated;
        })
          .then((updated) => {
            if (!updated || readIntentRef.current.get(key) !== intent) return;
            backgroundRefreshIdRef.current += 1;
            const matches = (item: MailMessageSummary): boolean =>
              item.accountId === updated.accountId && item.id === updated.id;
            // Patch only read state so other edits made while this request ran survive.
            setRows((current) =>
              patchRowMessages(current, matches, (item) => ({
                ...item,
                read: updated.read,
              })),
            );
            setConversation((current) =>
              current.map((item) =>
                matches(item) ? { ...item, read: updated.read } : item,
              ),
            );
            setSelected((current) =>
              current && matches(current)
                ? { ...current, read: updated.read }
                : current,
            );
            window.dispatchEvent(new Event(MAIL_UNREAD_COUNT_CHANGED_EVENT));
          })
          .catch((cause: unknown) => {
            if (conversationRequestIdRef.current === requestId)
              requestError(cause);
          })
          .finally(() => {
            markingReadRef.current.delete(key);
          });
        markingReadRef.current.set(key, operation);
      }
    },
    [accounts, mail, requestError],
  );

  /**
   * Reads the current page again. When it is the last one and its rows are gone, as after archiving all of them, reads
   * the nearest page before it that still has rows; only an empty first page means an empty list.
   */
  const reloadedPage = async (): Promise<{
    readonly index: number;
    readonly page: MailPage<MailMessageListRow>;
    readonly rows: readonly MailMessageListRow[];
  }> => {
    for (let index = pageIndex; ; index -= 1) {
      const page = await mail.listConversations({
        ...messageQuery,
        pageToken: pageCursors[index],
      });
      const rows = withoutSubmittedDraftRows(page.items);
      if (rows.length > 0 || page.nextCursor || index === 0)
        return { index, page, rows };
    }
  };

  /**
   * Loads the current page again in place, and the open conversation with it unless `withoutSelection`, as after mail
   * changed. Answers `false` while a load is under way and nothing was refreshed.
   */
  const refreshPage = (withoutSelection = false): boolean | undefined => {
    if (!queryEnabled) return undefined;
    // A conversation still loading is refreshed later, so invalidations wait; a list-only refresh need not.
    if (
      loadingMessages ||
      (loadingConversation && !withoutSelection) ||
      settledMessageQueryRef.current !== messageQuery
    )
      return false;
    const refreshId = ++backgroundRefreshIdRef.current;
    const requestId = messageRequestIdRef.current;
    const refreshSelection =
      !withoutSelection && selected && !loadingConversation;
    const conversationRequestId = refreshSelection
      ? ++conversationRequestIdRef.current
      : conversationRequestIdRef.current;
    const pageToken = pageCursors[pageIndex];
    void Promise.allSettled([
      reloadedPage(),
      refreshSelection
        ? !selected.draft && selected.conversationId
          ? reloadConversation(mail, selected, conversation.length)
          : mail.getMessage(selected.accountId, selected.id).then((detail) => ({
              items: detail ? [detail] : [],
              nextCursor: undefined,
            }))
        : undefined,
      // Only a first page says how many rows there are, and what changed may have changed that.
      pageToken
        ? mail.listConversations({ ...messageQuery, pageSize: 1 })
        : undefined,
    ])
      .then(([listResult, detailResult, firstResult]) => {
        if (
          refreshId !== backgroundRefreshIdRef.current ||
          requestId !== messageRequestIdRef.current
        )
          return;
        if (listResult.status === 'rejected') {
          requestError(listResult.reason);
          return;
        }
        const { index, page, rows: pageRows } = listResult.value;
        setRows(pageRows);
        const first =
          firstResult.status === 'fulfilled' ? firstResult.value : undefined;
        const refreshedTotal = page.total ?? first?.total;
        setTotal((current) => refreshedTotal ?? current);
        setNextCursor(page.nextCursor);
        if (index !== pageIndex) {
          setPageCursors(pageCursors.slice(0, index + 1));
          setPageIndex(index);
          setListVersion((version) => version + 1);
        }
        if (detailResult.status === 'rejected') {
          if (
            detailResult.reason instanceof ApiClientError &&
            (detailResult.reason.reason === 'MAIL_MESSAGE_NOT_FOUND' ||
              detailResult.reason.reason === 'MAIL_ACCOUNT_NOT_FOUND')
          ) {
            if (conversationRequestId === conversationRequestIdRef.current) {
              setSelected(undefined);
              setConversation([]);
              setConversationCursor(undefined);
            }
          } else requestError(detailResult.reason);
          return;
        }
        const detail = detailResult.value;
        if (
          refreshSelection &&
          conversationRequestId === conversationRequestIdRef.current
        ) {
          // A conversation can gain a different representative after new mail arrives.
          const selectedKey = mailMessageListRowKey(selected);
          const representative = page.items.find(
            (row) => row.key === selectedKey,
          )?.message;
          const retainedSelection = detail?.items.length
            ? (representative ?? selected)
            : undefined;
          setSelected(retainedSelection);
          setConversation(retainedSelection ? (detail?.items ?? []) : []);
          setConversationCursor(
            retainedSelection ? detail?.nextCursor : undefined,
          );
          if (retainedSelection && detail) {
            markOpenedMessagesRead(detail.items, conversationRequestId);
          }
        }
      })
      .catch((cause: unknown) => {
        if (
          refreshId === backgroundRefreshIdRef.current &&
          requestId === messageRequestIdRef.current
        )
          requestError(cause);
      });
    return true;
  };
  useMailInvalidations(() => refreshPage(), onFocus);
  // Called after a request settles, so it acts on the page and selection shown by then.
  const latestRefreshPageRef = useRef(refreshPage);
  useEffect(() => {
    latestRefreshPageRef.current = refreshPage;
  });
  const refreshCurrentPage = useCallback(
    (withoutSelection?: boolean) =>
      latestRefreshPageRef.current(withoutSelection),
    [],
  );

  useEffect(() => {
    const requestId = messageRequestIdRef.current + 1;
    messageRequestIdRef.current = requestId;
    conversationRequestIdRef.current += 1;
    settledMessageQueryRef.current = undefined;
    openedRef.current = new Set();
    void Promise.resolve()
      .then(() => {
        if (messageRequestIdRef.current !== requestId) return undefined;
        setLoadingMessages(true);
        setRows([]);
        setTotal(undefined);
        setNextCursor(undefined);
        setPageCursors([undefined]);
        setPageIndex(0);
        setListVersion((version) => version + 1);
        openedRef.current = new Set();
        setSelected(undefined);
        setConversation([]);
        setConversationCursor(undefined);
        setLoadingConversation(false);
        setError(undefined);
        if (!queryEnabled) {
          setLoadingMessages(false);
          return undefined;
        }
        return accountCount === 0
          ? { items: [], nextCursor: undefined, total: 0 }
          : mail.listConversations(messageQuery);
      })
      .then(
        (page) => {
          if (!page || messageRequestIdRef.current !== requestId) return;
          settledMessageQueryRef.current = messageQuery;
          setRows(withoutSubmittedDraftRows(page.items));
          setTotal(page.total);
          setNextCursor(page.nextCursor);
          setSelected(undefined);
          setConversation([]);
          setConversationCursor(undefined);
          conversationRequestIdRef.current += 1;
          if (messageRequestIdRef.current === requestId)
            setLoadingMessages(false);
        },
        (cause: unknown) => {
          if (messageRequestIdRef.current !== requestId) return;
          // A settled failure must allow later invalidations to retry this query.
          settledMessageQueryRef.current = messageQuery;
          requestError(cause);
          setLoadingMessages(false);
        },
      );
  }, [
    accountsKey,
    accountCount,
    mail,
    messageQuery,
    queryEnabled,
    reloadVersion,
    requestError,
    setError,
  ]);

  const selectMessage = useCallback(
    (message: MailMessageSummary): void => {
      const requestId = conversationRequestIdRef.current + 1;
      conversationRequestIdRef.current = requestId;
      openedRef.current = new Set();
      setSelected(message);
      setConversation([]);
      setConversationCursor(undefined);
      setLoadingConversation(true);
      setError(undefined);
      const request =
        !message.draft && message.conversationId
          ? mail.listConversationMessages(
              message.accountId,
              message.conversationId,
              { pageSize: 50 },
            )
          : mail
              .getMessage(message.accountId, message.id)
              .then((detail) => ({ items: [detail], nextCursor: undefined }));
      void request
        .then((page) => {
          if (conversationRequestIdRef.current !== requestId) return;
          setConversation(page.items);
          setConversationCursor(page.nextCursor);
          markOpenedMessagesRead(page.items, requestId);
        })
        .catch((cause: unknown) => {
          if (conversationRequestIdRef.current === requestId)
            requestError(cause);
        })
        .finally(() => {
          if (conversationRequestIdRef.current === requestId)
            setLoadingConversation(false);
        });
    },
    [mail, markOpenedMessagesRead, requestError, setError],
  );

  const changeMessagePage = (targetIndex: number): void => {
    if (
      !queryEnabled ||
      loadingMessages ||
      settledMessageQueryRef.current !== messageQuery ||
      messagePageRequestRef.current === messageRequestIdRef.current ||
      targetIndex < 0 ||
      targetIndex > pageIndex + 1 ||
      (targetIndex > pageIndex && !nextCursor)
    )
      return;
    backgroundRefreshIdRef.current += 1;
    const cursor =
      targetIndex > pageIndex ? nextCursor : pageCursors[targetIndex];
    const requestId = messageRequestIdRef.current;
    messagePageRequestRef.current = requestId;
    setLoadingMessages(true);
    setError(undefined);
    void mail
      .listConversations({ ...messageQuery, pageToken: cursor })
      .then((page) => {
        if (messageRequestIdRef.current !== requestId) return;
        setRows(withoutSubmittedDraftRows(page.items));
        // Later pages leave the total out; it stays the first page's.
        setTotal((current) => page.total ?? current);
        setNextCursor(page.nextCursor);
        setPageCursors((current) => [...current.slice(0, targetIndex), cursor]);
        setPageIndex(targetIndex);
        setListVersion((version) => version + 1);
        openedRef.current = new Set();
        setSelected(undefined);
        setConversation([]);
        setConversationCursor(undefined);
        setLoadingConversation(false);
        conversationRequestIdRef.current += 1;
      })
      .catch((cause: unknown) => {
        if (messageRequestIdRef.current === requestId) requestError(cause);
      })
      .finally(() => {
        if (messagePageRequestRef.current === requestId)
          messagePageRequestRef.current = undefined;
        if (messageRequestIdRef.current === requestId)
          setLoadingMessages(false);
      });
  };

  const loadMoreConversation = (): void => {
    if (!selected?.conversationId || !conversationCursor || loadingConversation)
      return;
    const requestId = ++conversationRequestIdRef.current;
    const { accountId: selectedAccountId, conversationId } = selected;
    setLoadingConversation(true);
    void mail
      .listConversationMessages(selectedAccountId, conversationId, {
        pageToken: conversationCursor,
        pageSize: 50,
      })
      .then((page) => {
        if (conversationRequestIdRef.current !== requestId) return;
        setConversation((current) => [...page.items, ...current]);
        setConversationCursor(page.nextCursor);
        markOpenedMessagesRead(page.items, requestId);
      })
      .catch((cause: unknown) => {
        if (conversationRequestIdRef.current === requestId) requestError(cause);
      })
      .finally(() => {
        if (conversationRequestIdRef.current === requestId)
          setLoadingConversation(false);
      });
  };

  const setMessageRead = async (
    message: MailMessageSummary,
    read: boolean,
  ): Promise<MailMessage> => {
    const key = `${message.accountId}:${message.id}`;
    openedRef.current.add(key);
    readIntentRef.current.set(key, (readIntentRef.current.get(key) ?? 0) + 1);
    await markingReadRef.current.get(key);
    return mail.updateMessage({
      accountId: message.accountId,
      messageId: message.id,
      read,
    });
  };

  const updateVisibleMessage = (updated: MailMessage): void => {
    backgroundRefreshIdRef.current += 1;
    setConversation((current) =>
      current.map((message) => (message.id === updated.id ? updated : message)),
    );
    setRows((current) =>
      patchRowMessages(
        current,
        (message) => message.id === updated.id,
        (message) => ({ ...updated, subjectCount: message.subjectCount }),
      ),
    );
    setSelected((current) => (current?.id === updated.id ? updated : current));
  };

  const cancelRequests = useCallback((): void => {
    messageRequestIdRef.current += 1;
    conversationRequestIdRef.current += 1;
    backgroundRefreshIdRef.current += 1;
    openedRef.current = new Set();
  }, []);
  const clearSelection = useCallback((): void => {
    conversationRequestIdRef.current += 1;
    openedRef.current = new Set();
    setSelected(undefined);
    setConversation([]);
    setConversationCursor(undefined);
    setLoadingConversation(false);
  }, []);
  const resetMailbox = useCallback((): void => {
    cancelRequests();
    clearSelection();
    setRows([]);
    setTotal(undefined);
    setNextCursor(undefined);
    setPageCursors([undefined]);
    setPageIndex(0);
    setListVersion((version) => version + 1);
    settledMessageQueryRef.current = undefined;
    setLoadingMessages(false);
  }, [cancelRequests, clearSelection]);

  return {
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
    refreshPage: refreshCurrentPage,
    clearSelection,
    resetMailbox,
    cancelRequests,
  };
}

interface MailWorkspaceData {
  /** The page's rows, one per conversation or message outside one. */
  readonly rows: readonly MailMessageListRow[];
  readonly total: number | undefined;
  readonly nextCursor: string | undefined;
  readonly pageIndex: number;
  readonly listVersion: number;
  readonly selected: MailMessageSummary | undefined;
  readonly conversation: readonly MailMessage[];
  readonly conversationCursor: string | undefined;
  readonly loadingMessages: boolean;
  readonly loadingConversation: boolean;
  readonly selectMessage: (message: MailMessageSummary) => void;
  readonly changeMessagePage: (index: number) => void;
  readonly loadMoreConversation: () => void;
  readonly setMessageRead: (
    message: MailMessageSummary,
    read: boolean,
  ) => Promise<MailMessage>;
  readonly updateVisibleMessage: (message: MailMessage) => void;
  readonly refreshPage: (withoutSelection?: boolean) => boolean | undefined;
  readonly clearSelection: () => void;
  readonly resetMailbox: () => void;
  readonly cancelRequests: () => void;
}

/** The rows without drafts this browser has already submitted for delivery; a draft is always a row of its own. */
function withoutSubmittedDraftRows(
  rows: readonly MailMessageListRow[],
): readonly MailMessageListRow[] {
  const kept = new Set(withoutSubmittedDrafts(rows.map((row) => row.message)));
  return rows.filter((row) => kept.has(row.message));
}

/** Changes the matching messages of the rows and recomputes what those rows show. */
function patchRowMessages(
  rows: readonly MailMessageListRow[],
  matches: (message: MailMessageSummary) => boolean,
  patch: (message: MailMessageSummary) => MailMessageSummary,
): readonly MailMessageListRow[] {
  return rows.map((row) => {
    if (!row.messages.some(matches)) return row;
    const [newest, ...older] = row.messages.map((message) =>
      matches(message) ? patch(message) : message,
    );
    return mailMessageListRow([newest, ...older]);
  });
}

async function reloadConversation(
  mail: MailClient,
  selected: MailMessageSummary,
  loadedCount: number,
): Promise<{
  readonly items: readonly MailMessage[];
  readonly nextCursor?: string;
}> {
  const items: MailMessage[] = [];
  let cursor: string | undefined;
  const target = Math.max(50, loadedCount);
  do {
    const page = await mail.listConversationMessages(
      selected.accountId,
      selected.conversationId!,
      { pageSize: Math.min(100, target - items.length), pageToken: cursor },
    );
    items.unshift(...page.items);
    cursor = page.nextCursor;
    if (page.items.length === 0) break;
  } while (cursor && items.length < target);
  return { items, nextCursor: cursor };
}

/** Bound automatic provider mutations across conversation pages and refreshes. */
function enqueueRead<T>(
  queue: { running: number; waiting: (() => void)[] },
  task: () => Promise<T>,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = (): void => {
      queue.running += 1;
      void task()
        .then(resolve, reject)
        .finally(() => {
          queue.running -= 1;
          queue.waiting.shift()?.();
        });
    };
    if (queue.running < 4) run();
    else queue.waiting.push(run);
  });
}
