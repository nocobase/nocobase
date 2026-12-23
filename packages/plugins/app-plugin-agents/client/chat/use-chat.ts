import { errorToastOptions } from '@nocobase/app-client';
/**
 * The chat's data: the agents the viewer may chat with, a conversation and its messages kept current (the per-user
 * realtime topic says what changed, then the page fetches `messages?after=<lastSeq>`; while a run is open it also
 * polls, since announcements reach only browsers on the instance that made the change), the viewer's conversations,
 * and the writes on a conversation. Each write toasts its failure; the list refetches after each one.
 *
 * Every hook reads and writes this plugin's cache (`agentsQueryClient()`) and words its toasts in this plugin's
 * namespace, whichever `QueryClientProvider` and namespace are above it, so an application's own chat UI needs only
 * `ChatProvider`.
 */
import {
  ApiClientError,
  useRealtimeReadiness,
  useApiClient,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CancelledError,
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  type InfiniteData,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useSyncExternalStore,
  type Dispatch,
} from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import {
  CONVERSATIONS_TOPIC,
  type ChatAgent,
  type ChatAgentCatalog,
  type ConversationChanged,
  type ConversationDetail,
  type ConversationListQuery,
  type ConversationPage,
  type ChatPreferences,
  type ConversationRunner,
  type ConversationSource,
  type MessageAttachment,
  type PageContext,
} from '../../shared/conversations.js';
import type {
  ModelRef,
  ModelService,
  ReasoningLevel,
} from '../../shared/models.js';
import { useRealtimeTopic } from '../hooks/use-realtime-topic.js';
import { attachmentsGone } from './unsent-messages.js';
import { useQuotaExpiry } from '../hooks/use-quota-expiry.js';
import { RUNNERS_TOPIC } from '../../shared/realtime.js';
import { errorText } from '../hooks/use-notify.js';
import { agentsQueryClient } from '../query.js';
import { useChatController, useChatStream } from './controller.js';
import { ChatApi } from './api.js';
import { chatKeys } from './keys.js';
import {
  EMPTY_MESSAGES,
  messagesReducer,
  type MessagesAction,
  type MessagesState,
} from './message-model.js';

/** How often an open conversation with a run is fetched when no announcement comes. */
export const CHAT_POLL_MS = 60_000;

export function useChatApi(): ChatApi {
  const api = useApiClient();
  return useMemo(() => new ChatApi(api), [api]);
}

/** A conversation's data must never stand in for another one's (the default keeps the previous key's data). */
function noPlaceholder(): undefined {
  return undefined;
}

function notRetriedOnClientErrors(count: number, error: Error): boolean {
  return !(error instanceof ApiClientError && error.status < 500) && count < 1;
}

export function isChatPayload(
  payload: unknown,
): payload is ConversationChanged {
  if (!payload || typeof payload !== 'object') return false;
  const kind = (payload as { kind?: unknown }).kind;
  return (
    kind === 'conversation.messages' ||
    kind === 'conversation.historyReplaced' ||
    kind === 'conversation.changed' ||
    kind === 'conversation.messageUpdated'
  );
}

const catalogAgents = (catalog: ChatAgentCatalog): ChatAgent[] => [
  ...catalog.agents,
];
const catalogChatAvailable = (catalog: ChatAgentCatalog): boolean =>
  catalog.chatAgentsAvailable;

/** The agent catalog (`GET agents/chatAgents`), shared by the hooks below. */
function useChatAgentCatalog<T>(
  enabled: boolean,
  select: (catalog: ChatAgentCatalog) => T,
): UseQueryResult<T> {
  const api = useChatApi();
  return useQuery(
    {
      queryKey: chatKeys.agents,
      queryFn: () => api.agentCatalog(),
      select,
      enabled,
      staleTime: 15_000,
      retry: notRetriedOnClientErrors,
    },
    agentsQueryClient(),
  );
}

/** The agents the viewer may chat with, with whether each can answer now. */
export function useChatAgents(enabled = true): UseQueryResult<ChatAgent[]> {
  const query = useChatAgentCatalog(enabled, catalogAgents);
  useQuotaExpiry(query.data ?? []);
  return query;
}

/** The online runners a Coding Agent conversation may switch to with its next message; read while `enabled`. */
export function useConversationRunners(
  id: string | null,
  enabled = true,
): UseQueryResult<ConversationRunner[]> {
  const api = useChatApi();
  return useQuery(
    {
      queryKey: chatKeys.runners(id ?? ''),
      queryFn: ({ signal }) => api.conversationRunners(id!, signal),
      enabled: enabled && id !== null,
      staleTime: 15_000,
      retry: notRetriedOnClientErrors,
    },
    agentsQueryClient(),
  );
}

/**
 * The reasoning effort the person's new Coding Agent conversations start with when they choose none
 * (`ChatPreferences.effort`): null for each agent's default, undefined while unknown.
 */
export function usePreferredEffort(enabled = true): string | null | undefined {
  const api = useChatApi();
  return useQuery(
    {
      queryKey: chatKeys.preferences,
      queryFn: () => api.preferences(),
      enabled,
      retry: notRetriedOnClientErrors,
      select: (preferences: ChatPreferences) => preferences.effort,
    },
    agentsQueryClient(),
  ).data;
}

/** Whether the viewer can start a Chat Agent conversation now (`meta.chatAgentsAvailable`); undefined while loading. */
export function useChatAgentsAvailable(enabled = true): boolean | undefined {
  return useChatAgentCatalog(enabled, catalogChatAvailable).data;
}

/**
 * Public native chat models; revalidated while open, without turning a failed read into an empty catalog. With
 * `chatAgents`, only the Chat Agents' models the caller may chat with, named as the agents (the chat panel's list).
 */
export function useChatModels(
  enabled = true,
  options: { readonly chatAgents?: boolean } = {},
): UseQueryResult<ModelService[]> {
  const api = useChatApi();
  const client = agentsQueryClient();
  const chatAgents = options.chatAgents === true;
  const key = chatAgents ? chatKeys.chatAgentModels : chatKeys.models;
  const query = useQuery(
    {
      queryKey: key,
      queryFn: ({ signal }) => api.models(signal, { chatAgents }),
      enabled,
      staleTime: 15_000,
      retry: false,
      refetchOnWindowFocus: 'always',
    },
    client,
  );
  const { refetch } = query;
  useEffect(() => {
    if (!enabled) {
      // Closing the last consumer abandons stale revalidation; active consumers keep their request.
      void client.cancelQueries({
        queryKey: key,
        exact: true,
        type: 'inactive',
      });
      return;
    }
    // Multiple mounted consumers share any in-flight open/focus refresh instead of restarting it.
    void refetch({ cancelRefetch: false });
    const refresh = () => void refetch({ cancelRefetch: false });
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [client, enabled, key, refetch]);
  return query;
}

/** One conversation; polled while its run is open. */
export function useConversation(
  conversationId: string | null,
  options: { passive?: boolean } = {},
): UseQueryResult<ConversationDetail> {
  const controller = useChatController();
  const ready = useRealtimeReadiness([CONVERSATIONS_TOPIC]);
  return useQuery(
    {
      queryKey: chatKeys.conversation(conversationId ?? ''),
      queryFn: async () => {
        const current = controller.detailRequest(conversationId ?? '');
        if (!current()) throw new CancelledError({ silent: true });
        const detail = await controller.readDetail(conversationId ?? '');
        if (!current()) throw new CancelledError({ silent: true });
        controller.observeDetail(detail);
        return detail;
      },
      enabled: ready && conversationId !== null,
      ...(options.passive
        ? { refetchOnMount: false, refetchOnWindowFocus: false }
        : {}),
      placeholderData: noPlaceholder,
      retry: notRetriedOnClientErrors,
      refetchIntervalInBackground: false,
      refetchInterval: (query) =>
        !options.passive &&
        (query.state.data?.run ||
          query.state.data?.execution?.status === 'running')
          ? CHAT_POLL_MS
          : false,
    },
    agentsQueryClient(),
  );
}

/** One page or more of the viewer's conversations matching `query`, last message first. */
export type ConversationListPages = InfiniteData<
  ConversationPage,
  string | null
>;

/** The viewer's conversations matching `query`, last message first; `fetchNextPage()` loads the next page. */
export function useConversationList(
  query: ConversationListQuery,
  enabled = true,
): UseInfiniteQueryResult<ConversationListPages> {
  const api = useChatApi();
  const ready = useRealtimeReadiness([CONVERSATIONS_TOPIC]);
  return useInfiniteQuery(
    {
      queryKey: chatKeys.list(query),
      enabled: ready && enabled,
      queryFn: ({ pageParam }) =>
        api.conversations({
          ...query,
          ...(pageParam ? { pageToken: pageParam } : {}),
        }),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
      placeholderData: keepPreviousData,
    },
    agentsQueryClient(),
  );
}

/**
 * Keeps the conversation details and lists current from the per-user topic. Mounted once, by `ChatProvider` while the
 * chat is available; after a reconnect everything is refetched, since announcements were missed meanwhile.
 */
export function useChatRealtime(enabled: boolean): void {
  const queryClient = agentsQueryClient();
  const controller = useChatController();
  useRealtimeTopic(
    enabled ? RUNNERS_TOPIC : null,
    () => {
      controller.invalidateQuery(chatKeys.agents);
      // A runtime coming online or going away changes the runtimes an open conversation may switch to.
      controller.invalidateQuery(['agents', 'chat', 'runners']);
    },
    true,
  );
  useRealtimeTopic(
    enabled ? CONVERSATIONS_TOPIC : null,
    (payload) => {
      if (payload === undefined) {
        for (const query of queryClient
          .getQueryCache()
          .findAll({ queryKey: chatKeys.all })) {
          const key = query.queryKey;
          if (
            key[2] === 'conversation' &&
            key.length === 4 &&
            controller.isWatching(String(key[3]))
          )
            continue;
          controller.invalidateQuery(key, true);
        }
        controller.reconnect();
        return;
      }
      if (!isChatPayload(payload)) return;
      const receipt =
        payload.kind === 'conversation.changed' &&
        typeof payload.seenSeq === 'number' &&
        Number.isSafeInteger(payload.seenSeq) &&
        payload.seenSeq >= 0;
      if (receipt)
        controller.observeReceipt(payload.conversationId, payload.seenSeq);
      const watched = controller.isWatching(payload.conversationId);
      const ownsSnapshot =
        watched &&
        queryClient
          .getQueryCache()
          .find({
            queryKey: chatKeys.conversation(payload.conversationId),
            exact: true,
          })
          ?.isActive();
      if (
        !receipt &&
        !(watched && payload.kind === 'conversation.messageUpdated') &&
        !(ownsSnapshot && payload.kind === 'conversation.changed')
      )
        controller.invalidateLists();
      if (controller.isWatching(payload.conversationId)) {
        if (payload.kind === 'conversation.messages')
          void controller
            .messagesChanged(payload.conversationId, payload.lastSeq)
            .catch(() => {});
        else if (payload.kind === 'conversation.messageUpdated')
          controller.messageUpdated(
            payload.conversationId,
            payload.messageId,
            payload.revision,
          );
        else if (payload.kind === 'conversation.historyReplaced')
          controller.historyReplaced(payload);
      }
      if (payload.kind === 'conversation.changed') {
        const key = chatKeys.conversation(payload.conversationId);
        const seenSeq = payload.seenSeq;
        if (
          typeof seenSeq === 'number' &&
          Number.isSafeInteger(seenSeq) &&
          seenSeq >= 0
        ) {
          const current = queryClient.getQueryData<ConversationDetail>(key);
          if ((current?.seenSeq ?? -1) >= seenSeq) return;
          const refresh = () => controller.invalidateQuery(key, true);
          if (
            !controller.deferReadReceipt(
              payload.conversationId,
              seenSeq,
              refresh,
            )
          )
            refresh();
        } else {
          controller.invalidateQuery(key);
        }
      }
    },
    true,
  );
}

export interface ConversationMessages extends MessagesState {
  readonly loadingOlder: boolean;
  readonly error: unknown;
  readonly loadOlder: () => void;
  /** Fetches what arrived after the last message loaded. */
  readonly fetchNewer: () => void;
  readonly dispatch: Dispatch<MessagesAction>;
}

/** Canonical pages and the initial stream live in one controller, independent of mounted views. */
export function useConversationMessages(
  conversationId: string | null,
): ConversationMessages {
  const controller = useChatController();
  const ready = useRealtimeReadiness([CONVERSATIONS_TOPIC]);
  useChatStream(ready ? conversationId : null);
  useSyncExternalStore(
    controller.subscribe,
    controller.snapshot,
    controller.snapshot,
  );
  const [draft, draftDispatch] = useReducer(messagesReducer, EMPTY_MESSAGES);
  useEffect(() => {
    if (ready && conversationId)
      void controller.refresh(conversationId, false).catch(() => {});
  }, [controller, conversationId, ready]);
  const fetchNewer = useCallback(() => {
    if (conversationId) void controller.refresh(conversationId).catch(() => {});
  }, [controller, conversationId]);
  // One durable subscription/poll owner regardless of how many surfaces display this conversation.
  useEffect(
    () =>
      ready && conversationId ? controller.watch(conversationId) : undefined,
    [controller, conversationId, ready],
  );
  const loaded = conversationId
    ? controller.history(conversationId)
    : { state: draft, loadingOlder: false, error: undefined };
  const records = controller.submissions
    .snapshot()
    .filter(
      (record) =>
        record.conversationId === conversationId &&
        !record.message &&
        !['rejected', 'confirmed'].includes(record.status),
    );
  const pending = conversationId
    ? records.map((record) => ({
        clientId: record.clientId,
        content: record.content,
        context: record.context,
        attachments: record.attachments,
        createdAt: record.createdAt,
        status:
          record.status === 'notSubmitted'
            ? ('failed' as const)
            : record.status === 'unknown' || record.status === 'creationUnknown'
              ? ('unknown' as const)
              : ('sending' as const),
        attachmentsGone:
          record.status === 'notSubmitted' && attachmentsGone(record.error),
      }))
    : loaded.state.pending;
  return {
    ...loaded.state,
    pending,
    // The SDK owns optimistic user messages; recovery controls replace their presentation until admission is reconciled.
    items: loaded.state.items.filter(
      (message) =>
        !records.some(
          (record) =>
            message.id === record.clientId &&
            message.metadata?.seq === undefined,
        ),
    ),
    loadingOlder: loaded.loadingOlder,
    error: loaded.error,
    fetchNewer,
    loadOlder: () => {
      if (conversationId) void controller.loadHistory(conversationId, true);
    },
    dispatch: (action) => {
      if (action.type === 'discard')
        controller.submissions.editRejected(action.clientId);
      if (conversationId) controller.dispatch(conversationId, action);
      else draftDispatch(action);
    },
  };
}

export function useResendMessage(conversationId: string | null): {
  isPending: boolean;
  resend(
    options: import('../../shared/resend.js').OnlineAgentResendOptions & {
      messageId: string;
    },
  ): Promise<import('./controller.js').ResendResult>;
} {
  const controller = useChatController();
  useSyncExternalStore(
    controller.subscribe,
    controller.snapshot,
    controller.snapshot,
  );
  return {
    isPending: Boolean(
      conversationId && controller.isResending(conversationId),
    ),
    resend: (options): Promise<import('./controller.js').ResendResult> => {
      if (!conversationId)
        return Promise.resolve({
          outcome: 'rejected' as const,
          error: new Error('A conversation is required.'),
        });
      return controller.resend(conversationId, options);
    },
  };
}
export interface SendInput {
  readonly content: string;
  readonly context: PageContext | undefined;
  /** Uploaded files to send with it (`useChatAttachments`). */
  readonly attachments?: readonly MessageAttachment[];
  /** Given when sending again a message that failed. */
  readonly clientId?: string;
}

/**
 * Returns synchronous client acceptance (not server confirmation), showing it at once and replacing it with the server's copy (matched by `clientId`). A new
 * conversation (`conversationId` null) is created first, with `agentId` and `source`.
 */
export function useSendMessage({
  conversationId,
  agentId,
  source,
  selectedModel,
  webSearch,
  thinking,
  effort,
  runnerId,
  editorRevision = 0,
  dispatch,
  onCreated,
}: {
  readonly conversationId: string | null;
  readonly agentId: string | null;
  readonly source: ConversationSource;
  /** Snapshotted for a new, explicitly native conversation only; Runner and continuation ignore it. */
  readonly selectedModel?: ModelRef;
  readonly webSearch?: boolean;
  /** The thinking level a new, explicitly native conversation starts with; absent leaves the Agent's default. */
  readonly thinking?: ReasoningLevel;
  /**
   * A Coding Agent's reasoning effort sent with the message: a level, null for the Agent's default. A new conversation
   * is created with it too; absent, it is created with the person's preferred effort and its first message carries
   * the effort the server gave it.
   */
  readonly effort?: string | null;
  /** A Coding Agent's runner the message binds the conversation to, switching from the one it had. */
  readonly runnerId?: string;
  /** A fresh blank editor must not share pending/unknown creation admission with its predecessor. */
  readonly editorRevision?: number;
  readonly dispatch: Dispatch<MessagesAction>;
  readonly onCreated: (conversation: ConversationDetail) => void;
}): (input: SendInput) => boolean {
  const controller = useChatController();
  const editorKey = `registry:${source}:${conversationId ?? 'new'}:${editorRevision}`;
  const editorRef = useRef(editorKey);
  const observersRef = useRef(new Set<() => void>());
  useLayoutEffect(() => {
    editorRef.current = editorKey;
    const observers = observersRef.current;
    return () => {
      for (const cleanup of observers) cleanup();
      observers.clear();
    };
  }, [controller, editorKey]);
  return useCallback(
    (input: SendInput) => {
      if (input.clientId) {
        if (!controller.submissions.editRejected(input.clientId)) return false;
        dispatch({ type: 'discard', clientId: input.clientId });
      }
      const submission = { clientId: undefined as string | undefined };
      const active = controller.lifetime();
      const visible = () =>
        active() &&
        editorRef.current === editorKey &&
        observersRef.current.has(cleanup);
      const cleanup = () => {
        off();
        stop();
        observersRef.current.delete(cleanup);
      };
      const off = controller.submissions.onUpdated(
        (detail, record, created) => {
          if (record.clientId !== submission.clientId || !visible()) return;
          if (created) onCreated(detail);
        },
      );
      const stop = controller.submissions.subscribe(() => {
        const record = controller.submissions
          .snapshot()
          .find((record) => record.clientId === submission.clientId);
        if (!record || !visible()) return;
        if (record.status === 'confirmed') {
          if (record.message)
            dispatch({ type: 'confirmed', message: record.message });
          cleanup();
        } else if (
          ['unknown', 'creationUnknown', 'notSubmitted', 'rejected'].includes(
            record.status,
          )
        ) {
          dispatch({
            type: record.status === 'notSubmitted' ? 'failed' : 'unknown',
            clientId: record.clientId,
          });
          cleanup();
        }
      });
      observersRef.current.add(cleanup);
      const submitted = controller.submissions.submit({
        content: input.content,
        context: input.context,
        attachments: input.attachments ?? [],
        ...(effort === undefined ? {} : { effort }),
        ...(runnerId ? { runnerId } : {}),
        conversationId,
        editorKey,
        create: {
          ...(agentId ? { agentId } : {}),
          source,
          ...(!conversationId && agentId !== 'online' && effort !== undefined
            ? { effort }
            : {}),
          ...(!conversationId && agentId === 'online' && selectedModel
            ? {
                selectedModel,
                ...(webSearch === undefined && thinking === undefined
                  ? {}
                  : {
                      config: {
                        ...(webSearch === undefined ? {} : { webSearch }),
                        ...(thinking === undefined ? {} : { thinking }),
                      },
                    }),
              }
            : {}),
        },
      });
      if (!submitted) {
        cleanup();
        return false;
      }
      const record = controller.submissions.snapshot().at(-1)!;
      submission.clientId = record.clientId;
      dispatch({
        type: 'sending',
        message: {
          clientId: record.clientId,
          content: record.content,
          context: record.context,
          attachments: record.attachments,
          createdAt: record.createdAt,
          status: 'sending',
        },
      });
      return true;
    },
    [
      controller,
      conversationId,
      agentId,
      source,
      selectedModel,
      webSearch,
      thinking,
      effort,
      runnerId,
      editorKey,
      dispatch,
      onCreated,
    ],
  );
}

/** Uploading the files a message will carry, and discarding one removed before sending. */
export interface ChatAttachments {
  upload(file: File, signal?: AbortSignal): Promise<MessageAttachment>;
  /** Best effort: an upload never sent is purged after a day anyway. */
  discard(attachment: MessageAttachment): void;
}

export function useChatAttachments(): ChatAttachments {
  const api = useChatApi();
  return useMemo(
    () => ({
      upload: (file, signal) => api.uploadAttachment(file, signal),
      discard: (attachment) => {
        api.discardAttachment(attachment.id).catch(() => undefined);
      },
    }),
    [api],
  );
}

export interface ConversationActions {
  readonly rename: UseMutationResult<
    ConversationDetail,
    unknown,
    { readonly id: string; readonly title: string }
  >;
  readonly archive: UseMutationResult<
    ConversationDetail,
    unknown,
    { readonly id: string; readonly archived: boolean }
  >;
  readonly stop: UseMutationResult<ConversationDetail, unknown, string>;
  /** Deletes the conversation for good; the lists forget it. */
  readonly remove: UseMutationResult<void, unknown, string>;
  readonly markRead: (id: string) => void;
}

export function useConversationActions(): ConversationActions {
  const api = useChatApi();
  const queryClient = agentsQueryClient();
  const toaster = useToaster();
  const { t } = useTranslation(ACCESS_NAMESPACE);

  const controller = useChatController();
  type Scope = { active: () => boolean };
  const scope = (): Scope => ({ active: controller.lifetime() });
  const failed = (
    error: unknown,
    _input: unknown,
    lifetime: Scope | undefined,
  ): void => {
    if (!lifetime?.active()) return;
    void toaster.show({
      type: 'error',
      ...errorToastOptions(error),
      title: errorText(t, error, t('common.requestFailed')),
    });
  };

  const rename = useMutation(
    {
      mutationFn: (input: { readonly id: string; readonly title: string }) =>
        controller.command(
          input.id,
          () => api.updateConversation(input.id, { title: input.title }),
          (detail) => detail,
        ),
      onMutate: scope,
      onSuccess: (_detail, _input, lifetime) => {
        if (!lifetime.active()) return;
        toaster.show({ type: 'success', title: t('chat.renamed') });
      },
      onError: failed,
    },
    queryClient,
  );

  const archive = useMutation(
    {
      mutationFn: (input: {
        readonly id: string;
        readonly archived: boolean;
      }) =>
        controller.command(
          input.id,
          () => api.updateConversation(input.id, { archived: input.archived }),
          (detail) => detail,
        ),
      onMutate: scope,
      onSuccess: (detail, input, lifetime) => {
        if (!lifetime.active()) return;
        controller.invalidateQuery(chatKeys.lists);
        if (!input.archived) {
          toaster.show({ type: 'success', title: t('chat.unarchived') });
          return;
        }
        const toastId = toaster.show({
          type: 'success',
          title: t('chat.archivedNamed', {
            title: detail.title || t('chat.untitled'),
          }),
          action: {
            label: t('chat.undo'),
            onClick: () => {
              if (!lifetime.active()) return;
              toaster.close(toastId);
              archive.mutate({ id: input.id, archived: false });
            },
          },
        });
      },
      onError: failed,
    },
    queryClient,
  );

  const stop = useMutation(
    {
      mutationFn: (id: string) => controller.stop(id),
      onMutate: scope,
      onError: failed,
    },
    queryClient,
  );

  const remove = useMutation(
    {
      mutationFn: (id: string) => api.deleteConversation(id),
      onMutate: scope,
      onSuccess: (_result, id) => {
        queryClient.removeQueries({ queryKey: chatKeys.conversation(id) });
        void queryClient.invalidateQueries({ queryKey: chatKeys.lists });
      },
      onError: failed,
    },
    queryClient,
  );

  const markRead = useCallback(
    (id: string) => {
      void controller.markRead(id).catch(() => undefined);
    },
    [controller],
  );

  return { rename, archive, stop, remove, markRead };
}
