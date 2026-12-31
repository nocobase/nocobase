import { SnapshotView } from './snapshot-view.js';
/**
 * One conversation, the panel's main view: the messages as a log (older pages on demand), what an application adds
 * among them, the agent at work, notices about who answers, and the composer. Without a conversation
 * (`conversationId` null) it is a new one: an empty log whose first message creates it on the server, and the
 * composer's toolbar chooses its agent (`NewChatChoice`) from either mode, starting
 * with the one last used.
 */
import {
  AgentAvatar,
  CapturingPageDraftContext,
  PageDraftStoreContext,
  RestoredPageDraftContext,
  ChatExtensionsContext,
  getAIToolSourceMessage,
  appUIMessageText,
  chatMessageSegments,
  chatFeedback,
  chatIsRunning,
  useChatScroll,
  useDefaultChatAgent,
  ONLINE_AGENT_ID,
  timelineOrder,
  useAgentText,
  useChatAttachments,
  useChatModels,
  useConversationModel,
  useChatPanel,
  useConversation,
  useConversationActions,
  useConversationMessages,
  useConversationRunners,
  usePreferredEffort,
  thinkingLevelText,
  useChatStream,
  useChatController,
  useRetryCarries,
  useRetryRun,
  useSendMessage,
  useResendMessage,
  useAgentSlot,
  type OnlineAgentResendOptions,
  type ChatTimelineItem,
  AgentsOptionsContext,
} from '@nocobase/app-plugin-agents/client/chat';
import type {
  ConversationDetail,
  ConversationRunner,
} from '@nocobase/app-plugin-agents/shared/conversations';
import {
  isReasoningLevel,
  REASONING_LEVELS,
  type ModelRef,
  type ReasoningLevel,
} from '@nocobase/app-plugin-agents/shared/models';
import { GlobeIcon, PaperclipIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ClientApplicationContext } from '@nocobase/app-client';
import { pageAccess } from '@nocobase/app-client/plugins';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#components/ui/empty';
import { Skeleton } from '#components/ui/skeleton';
import { Spinner } from '#components/ui/spinner';
import { cn } from 'cn';

import { NewChatChoice, ConversationModelChoice } from './agent-choice.js';
import { AgentNotice } from './agent-status.js';
import { errorStatus, useChatTranslation } from './chat-i18n.js';
import { LoadError } from './chat-ui.js';
import { Composer } from './composer.js';
import {
  ComposerOptions,
  PendingRunnerNotice,
  type ComposerEffortChoice,
  type ComposerRunnerChoice,
} from './composer-options.js';
import { ConversationMetadata } from './conversation-metadata.js';
import { LiveSteps, TurnAnnouncer } from './live-steps.js';
import { MessageItem, PendingItem } from './message-item.js';
import { MessageActions, MessageEditor } from './message-actions.js';
import {
  ContinueAction,
  RefreshHistoryAction,
  ReplyStatusCard,
  ResendAction,
  type ReplyStatus,
} from './run-failure-card.js';
import { AgentSlotOutlet } from '@nocobase/app-plugin-agents/client/chat';

const NO_ITEMS: readonly ChatTimelineItem[] = [];

function noTimelineItems(): readonly ChatTimelineItem[] {
  return NO_ITEMS;
}

export type ConversationVariant = 'panel' | 'page';

/** The full-page view's column: the messages and the composer at a readable width, centred. */
export const PAGE_COLUMN = 'mx-auto w-full max-w-3xl px-4 sm:px-6';

export function ConversationView({
  conversationId,
  className,
  variant = 'panel',
}: {
  readonly conversationId: string | null;
  readonly className?: string;
  /** `page`: the full-page view, its messages and composer centred at a readable width. */
  readonly variant?: ConversationVariant;
}): ReactElement {
  const { t } = useChatTranslation();
  const panel = useChatPanel();
  const detail = useConversation(conversationId);
  // A conversation its first message just created keeps the same body (no skeleton, no remount), so the composer
  // keeps its focus and the message stays where it is.
  const [created, setCreated] = useState<string | null>(null);
  const continuing = conversationId !== null && created === conversationId;
  // An explicit fresh blank chat also drops its optimistic timeline and pending creation observer.
  // Existing conversations keep their message/stream owner; only their composer follows the revision.
  const [freshKey, setFreshKey] = useState(0);
  // The full page hands its unsent message to the panel, which may already show the conversation: it opens anew.
  const surface = useContext(CapturingPageDraftContext);
  const [handedKey, setHandedKey] = useState(0);
  const [seenId, setSeenId] = useState(conversationId);
  const [seenRevision, setSeenRevision] = useState(panel.composerRevision);
  if (seenId !== conversationId || seenRevision !== panel.composerRevision) {
    setSeenId(conversationId);
    setSeenRevision(panel.composerRevision);
    if (conversationId === null) {
      setFreshKey((value) => value + 1);
      setCreated(null);
    } else if (surface?.expects(conversationId)) {
      setHandedKey((value) => value + 1);
      setCreated(null);
    }
  }

  if (conversationId && detail.isError && !detail.data) {
    const status = errorStatus(detail.error);
    const gone = status === 403 || status === 404;
    return gone ? (
      <div className={variant === 'page' ? cn(PAGE_COLUMN, 'py-10') : 'p-1'}>
        <Empty className='min-h-48 border border-dashed'>
          <EmptyHeader>
            <EmptyMedia variant='icon'>
              <ChatIcon />
            </EmptyMedia>
            <EmptyTitle>{t('chat.notFound')}</EmptyTitle>
            <EmptyDescription>{t('chat.notFoundDescription')}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              variant='outline'
              onClick={() => panel.selectConversation(null)}
            >
              {t('chat.newConversation')}
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    ) : (
      <div
        className={variant === 'page' ? cn(PAGE_COLUMN, 'py-10') : undefined}
      >
        <LoadError
          title={t('chat.loadFailed')}
          error={detail.error}
          onRetry={() => void detail.refetch()}
        />
      </div>
    );
  }
  if (conversationId && !continuing && !detail.data) {
    return (
      <div
        role='status'
        aria-label={t('chat.loading')}
        className={cn(
          'flex flex-col gap-3',
          variant === 'page' ? cn(PAGE_COLUMN, 'py-6') : 'p-1',
        )}
      >
        <Skeleton className='h-12 w-3/4' />
        <Skeleton className='ml-auto h-10 w-2/3' />
        <Skeleton className='h-16 w-4/5' />
      </div>
    );
  }
  if (detail.data?.snapshot)
    return (
      <SnapshotView
        key={`${conversationId}:${detail.data.updatedAt}`}
        conversation={detail.data}
      />
    );
  return (
    <UnsentMessage
      key={
        continuing || conversationId === null
          ? `new-${freshKey}`
          : `${conversationId}:${handedKey}`
      }
      conversationId={conversationId}
    >
      <ConversationBody
        conversationId={conversationId}
        conversation={detail.data ?? null}
        onCreated={(id) => setCreated(id)}
        className={className}
        variant={variant}
      />
    </UnsentMessage>
  );
}

/**
 * Keeps the conversation's unsent message on its surface: the composer below starts from what was handed over or kept
 * for it, and what it holds is kept again when it goes away, as when a phone's panel closes.
 */
function UnsentMessage({
  conversationId,
  children,
}: {
  readonly conversationId: string | null;
  readonly children: ReactNode;
}): ReactElement {
  const surface = useContext(CapturingPageDraftContext);
  const store = useContext(PageDraftStoreContext);
  const handed = useContext(RestoredPageDraftContext);
  const { composerRevision: revision } = useChatPanel();
  const files = useChatAttachments();
  // oxlint-disable-next-line react/hook-use-state -- What this composer started from.
  const [start] = useState(() => ({
    revision,
    draft:
      handed && !store?.used(handed)
        ? handed
        : (surface?.claim(conversationId, revision) ?? null),
  }));
  const shownRef = useRef({ id: conversationId, revision });
  useLayoutEffect(() => {
    shownRef.current.id = conversationId;
    shownRef.current.revision = revision;
  }, [conversationId, revision]);
  // A parent's layout effects are cleaned up before its children's: the composer can still be read as it leaves.
  useLayoutEffect(
    () =>
      surface?.show(shownRef.current, start.draft, (attachment) =>
        files.discard(attachment),
      ),
    [surface, start, files],
  );
  return (
    <RestoredPageDraftContext.Provider
      value={revision === start.revision ? start.draft : null}
    >
      {children}
    </RestoredPageDraftContext.Provider>
  );
}

interface Entry {
  readonly key: string;
  readonly at: string;
  /** Messages before other items at the same time. */
  readonly rank: number;
  readonly seq?: number;
  readonly node: ReactNode;
}

function ConversationBody({
  conversationId,
  conversation,
  onCreated,
  className,
  variant,
}: {
  readonly conversationId: string | null;
  readonly conversation: ConversationDetail | null;
  readonly onCreated: (conversationId: string) => void;
  readonly className?: string;
  readonly variant: ConversationVariant;
}): ReactElement {
  const { t } = useChatTranslation();
  const panel = useChatPanel();
  const extensions = useContext(ChatExtensionsContext);
  const actions = useConversationActions();
  const {
    agent,
    agents,
    ready: agentsReady,
    chatAgentsAvailable,
    remember,
  } = useDefaultChatAgent(panel.newAgentId, panel.open);
  const nativeConversation =
    conversation?.mode === 'online' && Boolean(conversation.execution);
  // The chat panel offers Chat Agents: each model in this list is one, named as the agent.
  const catalog = useChatModels(
    panel.open && (!conversation || nativeConversation),
    { chatAgents: true },
  );
  const {
    configuration,
    select: selectModel,
    changing: changingModel,
  } = useConversationModel(
    nativeConversation ? conversation.id : null,
    panel.open,
  );
  const restored = useContext(RestoredPageDraftContext);
  const store = useContext(CapturingPageDraftContext);
  const [chosenModel, setChosenModel] = useState<ModelRef | null>(
    restored?.model ?? null,
  );
  const [chosenSearch, setChosenSearch] = useState(restored?.search ?? false);
  // A new conversation's level; undefined leaves the Agent's default.
  const [chosenThinking, setChosenThinking] = useState<
    ReasoningLevel | undefined
  >(restored?.thinking);
  // A Coding Agent's effort chosen here: undefined keeps the conversation's (or a new one's preferred), null the
  // Agent's default.
  const [chosenEffort, setChosenEffort] = useState<string | null | undefined>(
    restored?.effort,
  );
  // A new Coding Agent conversation's runtime; null is "Auto", by the person's preference. Kept while it is offline:
  // the person chooses again rather than the conversation going elsewhere.
  const [chosenRunner, setChosenRunner] = useState<ConversationRunner | null>(
    restored?.runner ?? null,
  );
  // The runtime an existing Coding Agent conversation's next message switches to (`runnerId`). Cleared once the
  // conversation runs there, so a refused message is sent again with it.
  const [runnerSwitch, setRunnerSwitch] = useState<{
    readonly runner: ConversationRunner;
    /** The runtime the conversation was on when the switch was chosen: the switch holds only while it still is. */
    readonly from: string | null;
  } | null>(() =>
    restored?.pendingRunner && restored.id === conversationId
      ? {
          runner: restored.pendingRunner,
          from: conversation?.runner?.id ?? null,
        }
      : null,
  );
  const runnerConversation =
    conversation?.mode === 'runner' && !conversation.snapshot
      ? conversation
      : null;
  const conversationRunners = useConversationRunners(
    runnerConversation && !runnerConversation.archivedAt
      ? runnerConversation.id
      : null,
    panel.open,
  );
  const modelChangeBlocked =
    changingModel ||
    (nativeConversation &&
      (selectModel.isError ||
        configuration.isFetching ||
        !configuration.isSuccess));
  const run = conversation?.run ?? null;
  const stream = useChatStream(conversation?.execution ? conversationId : null);
  const receiving =
    stream?.status === 'submitted' || stream?.status === 'streaming';
  const running = chatIsRunning(conversation) || receiving;
  const chatController = useChatController();
  const messages = useConversationMessages(conversationId);
  const resend = useResendMessage(conversationId);
  const [editing, setEditing] = useState<{
    messageId: string;
    text: string;
  } | null>(null);
  const [resendNotice, setResendNotice] = useState<
    'rejected' | 'unknown' | 'needsSync' | null
  >(null);
  const resendPendingRef = useRef(false);
  const viewActiveRef = useRef(true);
  useEffect(() => {
    viewActiveRef.current = true;
    return () => {
      viewActiveRef.current = false;
    };
  }, []);
  if (
    !resend.isPending &&
    editing &&
    !messages.items.some((message) => message.id === editing.messageId)
  )
    setEditing(null);
  const nativeMessages = conversation?.mode === 'online';
  const resendDisabled =
    !nativeMessages ||
    !conversationId ||
    Boolean(conversation?.archivedAt) ||
    running ||
    resend.isPending ||
    modelChangeBlocked;
  const submitResend = async (
    options: OnlineAgentResendOptions & { messageId: string },
  ) => {
    if (resendDisabled || resendPendingRef.current) return;
    resendPendingRef.current = true;
    setResendNotice(null);
    try {
      const result = await resend.resend(options);
      if (!viewActiveRef.current) return;
      if (result.outcome === 'accepted') {
        setEditing(null);
        if (result.needsSync) setResendNotice('needsSync');
      } else {
        setResendNotice(result.outcome);
      }
    } catch {
      // Preflight failed before the SDK submitted a write; retain the edit.
      if (viewActiveRef.current) {
        setResendNotice('rejected');
      }
    } finally {
      resendPendingRef.current = false;
    }
  };
  const useTimelineItems = extensions.useTimelineItems ?? noTimelineItems;
  const revision =
    messages.items.reduce(
      (sum, message) => sum + (message.metadata?.revision ?? 0),
      messages.lastSeq,
    ) + (running ? 1 : 0);
  const timeline: readonly ChatTimelineItem[] = useTimelineItems(
    conversationId ?? '',
    revision,
  );
  const target = conversation ? null : agent;
  // A new chat with a Chat Agent goes to the model it stands for.
  const chatTarget = target?.mode === 'online';
  // The Coding Agent a new conversation goes to, or an existing one's, as the catalog offers it (its efforts and,
  // for a new conversation, its runtimes).
  const codingAgent = runnerConversation
    ? (agents.find((agent) => agent.id === runnerConversation.agent.id) ?? null)
    : target && target.mode !== 'online'
      ? target
      : null;
  const efforts = codingAgent?.efforts ?? [];
  // The runtime the next message switches the conversation to: once the conversation runs elsewhere (the switch took
  // effect), the switch is over.
  const boundRunnerId = runnerConversation?.runner?.id ?? null;
  const pendingRunner =
    runnerSwitch && runnerSwitch.from === boundRunnerId
      ? runnerSwitch.runner
      : null;
  const setPendingRunner = (runner: ConversationRunner | null) =>
    setRunnerSwitch(runner ? { runner, from: boundRunnerId } : null);
  const preferredEffort = usePreferredEffort(
    panel.open && !conversation && codingAgent !== null,
  );
  // A level chosen here while the Agent still offers it; null is the Agent's default.
  const chosenLevel =
    chosenEffort !== undefined &&
    (chosenEffort === null || efforts.includes(chosenEffort))
      ? chosenEffort
      : undefined;
  // What the next message runs at as shown: the level chosen here, else the conversation's saved effort, else for a
  // new conversation the person's preferred one; null is the Agent's default.
  const effectiveEffort =
    chosenLevel !== undefined
      ? chosenLevel
      : conversation
        ? (conversation.effort ?? null)
        : preferredEffort && efforts.includes(preferredEffort)
          ? preferredEffort
          : null;
  // What the next message carries. The server reads an omitted effort as the Agent's default, so a Runner
  // conversation's message always carries one, its saved effort while the catalog has not said what it offers. A
  // new conversation carries only a chosen level: unchosen, it is created with the person's preferred effort and its
  // first message carries that (`ChatSubmissions`).
  const sentEffort = runnerConversation
    ? chosenLevel !== undefined
      ? chosenLevel
      : (runnerConversation.effort ?? null)
    : !conversation && codingAgent
      ? chosenLevel
      : undefined;
  const newRunners = !conversation ? (codingAgent?.runners ?? []) : [];
  // A runtime chosen for a new conversation that is no longer offered: the message waits for another choice.
  const chosenRunnerGone =
    !conversation &&
    chosenRunner !== null &&
    agentsReady &&
    !newRunners.some((runner) => runner.id === chosenRunner.id);
  // A pending switch to a runtime the conversation may no longer switch to.
  const pendingRunnerGone =
    pendingRunner !== null &&
    conversationRunners.isSuccess &&
    !conversationRunners.data.some((runner) => runner.id === pendingRunner.id);
  const runnerGone = chosenRunnerGone || pendingRunnerGone;
  const sentRunnerId = conversation ? pendingRunner?.id : chosenRunner?.id;

  useEffect(() => {
    if (!store) return;
    return store.register('choices', () => ({
      agent: target?.id ?? null,
      model: chosenModel,
      thinking: chosenThinking,
      search: chosenSearch,
      ...(chosenEffort !== undefined ? { effort: chosenEffort } : {}),
      runner: chosenRunner,
      pendingRunner,
    }));
  }, [
    store,
    target,
    chosenModel,
    chosenThinking,
    chosenSearch,
    chosenEffort,
    chosenRunner,
    pendingRunner,
  ]);

  // Without a choice, the first Chat Agent: the picker shows who a new chat goes to.
  const firstChatModel: ModelRef | null = (() => {
    const service = catalog.data?.find((item) =>
      item.models.some((option) => option.kind === 'chat'),
    );
    const option = service?.models.find((item) => item.kind === 'chat');
    return service && option
      ? { modelService: service.name, model: option.value }
      : null;
  })();
  const model =
    chosenModel ?? (chatTarget ? target?.chatModel : null) ?? firstChatModel;
  const chatAgentOf = (ref: ModelRef | null | undefined) =>
    ref
      ? catalog.data
          ?.find((service) => service.name === ref.modelService)
          ?.models.find((item) => item.value === ref.model)
      : undefined;
  // A chat-panel conversation answers only through a Chat Agent the caller may use (the server refuses otherwise,
  // `CHAT_AGENT_UNAVAILABLE`); one an application's scope gave its models is not the panel's to judge.
  const chatAgentGone = Boolean(
    nativeConversation &&
    conversation.source === 'panel' &&
    configuration.isSuccess &&
    !configuration.data?.model?.length &&
    catalog.isSuccess &&
    !chatAgentOf(configuration.data?.selectedModel),
  );
  const hasChatModels = Boolean(
    catalog.data?.some((service) =>
      service.models.some((item) => item.kind === 'chat'),
    ),
  );
  // A removed explicit selection must not silently fall back to another model.
  const modelOffered = Boolean(
    model &&
    catalog.data?.some(
      (service) =>
        service.name === model.modelService &&
        service.models.some(
          (item) => item.kind === 'chat' && item.value === model.model,
        ),
    ),
  );
  const searchModel = nativeConversation
    ? configuration.data?.selectedModel
    : model;
  const searchSupported = Boolean(
    searchModel &&
    catalog.data
      ?.find((service) => service.name === searchModel.modelService)
      ?.models.find((item) => item.value === searchModel.model)?.capabilities
      ?.webSearch &&
    chatAgentOf(searchModel)?.agent?.webSearch !== false,
  );
  /**
   * A new conversation starts with the level remembered for its model; only without one does the Agent's own default
   * apply. A remembered value that is not a standard level reads as none.
   */
  // A Chat Agent's thinking level is its own setting: a new chat leaves it to the agent.
  const newThinking = (_selected: ModelRef): ReasoningLevel | undefined =>
    undefined;
  const searchEnabled = nativeConversation
    ? configuration.data?.webSearch === true
    : chosenSearch && searchSupported;
  const nativeReady =
    catalog.isSuccess &&
    !catalog.isFetching &&
    (model ? modelOffered : hasChatModels);

  const { selectConversation, resetSource, source, focusComposer } = panel;
  const created = useCallback(
    (detail: ConversationDetail) => {
      onCreated(detail.id);
      // The first message binds the new conversation to the runtime chosen for it; until it does, the choice is the
      // conversation's pending switch, so a refused message is sent again with it.
      if (chosenRunner) {
        setRunnerSwitch({
          runner: chosenRunner,
          from: detail.runner?.id ?? null,
        });
        setChosenRunner(null);
      }
      selectConversation(detail.id, undefined, { preserveComposer: true });
      resetSource();
    },
    [onCreated, selectConversation, resetSource, chosenRunner],
  );
  const files = useChatAttachments();
  const send = useSendMessage({
    conversationId,
    agentId: conversation
      ? conversation.agent.id
      : chatTarget
        ? ONLINE_AGENT_ID
        : (target?.id ?? null),
    source,
    editorRevision: panel.composerRevision,
    dispatch: messages.dispatch,
    onCreated: created,
    ...(chatTarget && model ? { selectedModel: model } : {}),
    webSearch: chatTarget && searchSupported ? searchEnabled : undefined,
    thinking: chatTarget ? chosenThinking : undefined,
    ...(sentEffort !== undefined ? { effort: sentEffort } : {}),
    ...(sentRunnerId ? { runnerId: sentRunnerId } : {}),
  });

  // Viewed: tell the server the agent's latest replies were read.
  const { markRead } = actions;
  const unread = conversation !== null && !conversation.read;
  useEffect(() => {
    if (panel.open && unread && conversationId) markRead(conversationId);
  }, [panel.open, unread, conversationId, markRead]);

  const text = useAgentText();
  const names = useMemo(() => {
    const byId = new Map<string, string>();
    for (const agent of agents) byId.set(agent.id, text.name(agent));
    for (const agent of [conversation?.agent, conversation?.fallbackFrom]) {
      const name = agent ? text.name(agent) : null;
      if (agent && name) byId.set(agent.id, name);
    }
    return byId;
  }, [agents, conversation?.agent, conversation?.fallbackFrom, text]);
  const ownName = conversation ? text.name(conversation.agent) : null;
  const agentName = (agentId: string | undefined): string =>
    (agentId ? names.get(agentId) : undefined) ??
    ownName ??
    t('chat.agentGone');
  // A new conversation with no agent to go to yet (none chosen, no default) is not a deleted agent.
  // A new chat with a Chat Agent: named as the agent, and what it is good at below.
  const newChatAgent =
    !conversation && chatTarget ? chatAgentOf(model) : undefined;
  const currentName =
    ownName ??
    newChatAgent?.label ??
    (target ? text.name(target) : null) ??
    (conversation ? t('chat.agentGone') : t('chat.anyAgent'));

  const segments = chatMessageSegments(messages.items);
  // The conversation's latest agent reply shows its answer whole; earlier ones fold a long answer.
  const latestReply = segments
    .filter((segment) => segment.message.role === 'assistant')
    .at(-1)?.message.id;
  const segmented = new Set(segments.map((segment) => segment.message));
  const extraEntries: Entry[] = extensions.renderMessageExtra
    ? messages.items.flatMap((message): Entry[] => {
        if (segmented.has(message)) return [];
        const extra = extensions.renderMessageExtra?.(message);
        if (extra == null) return [];
        const source = message.metadata?.sourceRecords?.at(-1);
        return [
          {
            key: `extra-${message.id}`,
            at: source?.createdAt ?? message.metadata?.createdAt ?? '',
            seq: source?.seq ?? message.metadata?.seq,
            rank: 0,
            node: (
              <li
                key={`extra-${message.id}`}
                className='min-w-0 max-w-full overflow-x-auto wrap-anywhere'
                data-message-id={message.id}
              >
                {extra}
              </li>
            ),
          },
        ];
      })
    : [];
  // A failed run's card: whether its reply had begun, and, while nothing runs and nothing followed it, a retry that
  // starts that run again with its own input (its message, files and page context), not the last message sent.
  const failedRunOf = (
    message: (typeof messages.items)[number],
  ): { readonly runId: string; readonly reason: string | null } | undefined => {
    for (const part of message.parts) {
      if (part.type !== 'data-business' || part.data.kind !== 'runFailed')
        continue;
      const { runId, reason } = part.data.payload as {
        runId?: unknown;
        reason?: unknown;
      };
      if (typeof runId === 'string')
        return { runId, reason: typeof reason === 'string' ? reason : null };
    }
    return undefined;
  };
  // Only a failure nothing followed yet: once its retry (or anything else) answered, retrying it again is refused.
  const lastItem = messages.items.at(-1);
  const latestFailedRun = lastItem ? failedRunOf(lastItem)?.runId : undefined;
  // The person's message the failed turn answered: the first one sent to that run. Retry is offered only when the run's
  // own inputs say a retry would give the agent that message again (with its files and page context); otherwise, and
  // while that cannot be told, the card says to send it again.
  const failedTurnMessage =
    latestFailedRun === undefined
      ? null
      : (messages.items.find(
          (item) =>
            item.role === 'user' &&
            item.metadata?.executionId === latestFailedRun,
        )?.id ?? null);
  const retryCarries = useRetryCarries(
    latestFailedRun ?? null,
    failedTurnMessage,
  );
  const canRetry =
    conversationId !== null && !conversation?.archivedAt && !running;
  const retryRun = useRetryRun();
  const retryFailed = async (runId: string): Promise<void> => {
    await retryRun(runId);
    messages.fetchNewer();
    if (conversationId) void chatController.resume(conversationId);
  };
  // The person's last message; "Resend" sends it again, as editing it and sending would.
  const afterUser =
    messages.items.filter((item) => item.role === 'user').at(-1)?.metadata
      ?.seq ?? Infinity;
  const resendLast = (): void => {
    const lastUser = messages.items
      .filter((message) => message.role === 'user')
      .at(-1);
    if (lastUser) void submitResend({ messageId: lastUser.id });
  };
  const refreshHistory = (): void => {
    messages.fetchNewer();
    if (conversationId) void chatController.resume(conversationId);
  };
  // What a reply that did not finish offers on the latest turn: refresh first when its result is not confirmed, and
  // sending the person's message again where the conversation can.
  const canResend =
    nativeMessages && conversationId !== null && !conversation?.archivedAt;
  // A turn paused at its step limit goes on with a new message that reuses the tool results it kept. Like any follow-up,
  // it carries the last message's page references for the server to authorize again, not its stale page parameters.
  const continueTurn = (): void => {
    const context = messages.items
      .filter((message) => message.role === 'user')
      .at(-1)?.metadata?.context;
    send({
      content: t('chat.failure.continue'),
      context: context
        ? {
            route: context.route,
            items: context.items.map(({ kind, id }) => ({ kind, id })),
          }
        : undefined,
    });
  };
  // Whether the composer takes a message now. "Continue" sends one too, so a conversation that can only be read (its
  // Chat Agent gone, offline, or without an execution) offers it as disabled rather than one the server refuses.
  const sendBlocked =
    resend.isPending ||
    modelChangeBlocked ||
    (!conversation && chatTarget && !nativeReady) ||
    running ||
    Boolean(conversation && !conversation.availability.online) ||
    chatController.submissions.blocked(
      conversationId,
      `registry:${source}:${conversationId ?? 'new'}`,
    ) ||
    Boolean(conversation && !conversation.execution) ||
    chatAgentGone;
  const statusActions = (status: ReplyStatus, allowResend = true): ReactNode =>
    status === 'paused' ? (
      canResend ? (
        <ContinueAction
          disabled={resendDisabled || sendBlocked}
          onClick={continueTurn}
        />
      ) : null
    ) : status === 'unknown' ? (
      <>
        <RefreshHistoryAction onClick={refreshHistory} />
        {canResend && allowResend ? (
          <ResendAction
            variant='ghost'
            disabled={resendDisabled}
            onClick={resendLast}
          />
        ) : null}
      </>
    ) : canResend && allowResend ? (
      <ResendAction disabled={resendDisabled} onClick={resendLast} />
    ) : null;
  // A turn whose result is not confirmed says so before anything else, even when its reply also saved a failed or
  // cancelled outcome: the actions it started may have completed (`requiresEffectReview`), or the connection dropped
  // before the result arrived. The same order as `chatFeedback`.
  const unconfirmed: string | null =
    !running && conversation?.execution?.requiresEffectReview
      ? t('chat.failure.unconfirmed')
      : stream?.error
        ? t('chat.failure.disconnected')
        : null;
  // The latest turn's reply says itself how it ended (`execution-status`), or its Runner run's failure card does.
  const turnCard =
    latestFailedRun !== undefined ||
    messages.items.some(
      (item) =>
        item.role === 'assistant' &&
        (item.metadata?.seq ?? -Infinity) > afterUser &&
        item.parts.some(
          (part) =>
            part.type === 'data-notice' &&
            part.id === 'execution-status' &&
            (part.data.type === 'failed' || part.data.type === 'cancelled'),
        ),
    );
  const scoped =
    conversationId !== null && panel.scoped?.conversationId === conversationId
      ? panel.scoped
      : null;
  // The conversation's own scopes; the panel knows the one it opened the conversation in before they are read.
  const scopes = [
    ...(configuration.data?.scope ?? []),
    ...(scoped === null ? [] : [scoped.scope]),
  ];
  // A turn's last reply, which carries what applications show under it once the turn has ended.
  const turnReplies = new Map(
    messages.items.flatMap((item) =>
      item.role === 'assistant' && item.metadata?.executionId
        ? [[item.metadata.executionId, item.id] as const]
        : [],
    ),
  );
  const messageExtra = (segment: (typeof segments)[number]): ReactNode => {
    if (!segment.last) return null;
    const { message } = segment;
    const extra = extensions.renderMessageExtra?.(message);
    const ended =
      conversationId !== null &&
      message.metadata?.executionId !== undefined &&
      turnReplies.get(message.metadata.executionId) === message.id &&
      !(running && (message.metadata.seq ?? Infinity) > afterUser);
    return ended ? (
      <>
        {extra}
        <AgentSlotOutlet
          name='messageFooter'
          scopes={scopes}
          props={{ conversationId, message }}
        />
      </>
    ) : (
      extra
    );
  };
  const entries: Entry[] = timelineOrder([
    ...extraEntries,
    ...segments.map((segment): Entry => ({
      key: `m-${segment.key}`,
      at: segment.at,
      seq: segment.seq,
      rank: 0,
      node: (
        <MessageItem
          key={`m-${segment.key}`}
          message={segment.message}
          sourceMessage={getAIToolSourceMessage(
            segment.message,
            messages.items,
          )}
          readOnly={!conversationId || Boolean(conversation?.archivedAt)}
          editor={
            segment.message.role === 'user' &&
            editing?.messageId === segment.message.id ? (
              <MessageEditor
                text={editing.text}
                disabled={resendDisabled}
                hasFiles={segment.message.parts.some(
                  (part) => part.type === 'file',
                )}
                onChange={(value) => setEditing({ ...editing, text: value })}
                onCancel={() => setEditing(null)}
                onSend={() =>
                  void submitResend({
                    messageId: editing.messageId,
                    input: { text: editing.text },
                  })
                }
              />
            ) : null
          }
          actions={
            segment.last &&
            segment.message.role !== 'system' &&
            // A reply offers its actions once it is over and has text to copy.
            (segment.message.role === 'user' ||
              (appUIMessageText(segment.message).trim() !== '' &&
                !(running && segment.message.id === latestReply))) ? (
              <MessageActions
                text={appUIMessageText(segment.message)}
                disabled={resendDisabled}
                onEdit={
                  nativeMessages &&
                  segment.message.role === 'user' &&
                  segment.message.metadata?.seq !== undefined
                    ? () => {
                        setEditing({
                          messageId: segment.message.id,
                          text: appUIMessageText(segment.message),
                        });
                        setResendNotice(null);
                      }
                    : undefined
                }
                onRefresh={
                  nativeMessages &&
                  segment.message.role === 'assistant' &&
                  segment.message.metadata?.sourceUserMessageId
                    ? () =>
                        void submitResend({
                          messageId:
                            segment.message.metadata!.sourceUserMessageId!,
                        })
                    : undefined
                }
              >
                {conversationId ? (
                  <AgentSlotOutlet
                    name='messageActions'
                    props={{ conversationId, message: segment.message }}
                  />
                ) : null}
              </MessageActions>
            ) : null
          }
          segment={segment}
          working={running}
          history={
            segment.message.role === 'assistant' &&
            segment.message.id !== latestReply
          }
          failure={
            segment.message.role === 'system'
              ? (() => {
                  const failed = failedRunOf(segment.message);
                  if (failed === undefined) return undefined;
                  return {
                    ...(failed.runId === latestFailedRun &&
                    canRetry &&
                    retryCarries !== 'loading'
                      ? retryCarries === 'carries'
                        ? { onRetry: () => retryFailed(failed.runId) }
                        : { sendAgain: true }
                      : {}),
                  };
                })()
              : undefined
          }
          {...(segment.message.role === 'assistant' &&
          (segment.message.metadata?.seq ?? -Infinity) > afterUser
            ? {
                statusActions,
                ...(unconfirmed === null ? {} : { unconfirmed }),
              }
            : {})}
          streaming={
            receiving && segment.message.id === messages.items.at(-1)?.id
          }
          agentName={agentName}
          extra={messageExtra(segment)}
          approvalDisabled={receiving}
          onApproval={
            conversationId
              ? (input) => chatController.approve(conversationId, input)
              : undefined
          }
        />
      ),
    })),
    ...timeline.map((item): Entry => ({
      key: `x-${item.key}`,
      at: item.at,
      rank: 1,
      node: (
        <li
          key={`x-${item.key}`}
          data-chat-item={item.key}
          className='min-w-0 max-w-full overflow-x-auto wrap-anywhere'
        >
          {item.node}
        </li>
      ),
    })),
  ]);

  // Follow the end of the log as messages arrive; keep the place when older ones are loaded above.
  const listRef = useChatScroll(segments[0]?.seq);
  const stopping =
    conversationId !== null &&
    chatController.isStopping(conversationId) &&
    running;
  const feedback = chatFeedback({
    execution: conversation?.execution,
    lastSeq: messages.lastSeq,
    running,
    stopping,
    submission: chatController.submissions
      .snapshot()
      .filter(
        (record) =>
          record.conversationId === conversationId &&
          (conversationId !== null ||
            record.editorKey === `registry:${source}:new`),
      )
      .at(-1),
    stream,
    hasOutput: messages.items.some(
      (item) =>
        (item.metadata?.seq ?? Infinity) > afterUser &&
        item.role === 'assistant' &&
        (appUIMessageText(item).trim().length > 0 ||
          item.parts.some(
            (part) =>
              (part.type === 'reasoning' && part.text.trim().length > 0) ||
              part.type === 'dynamic-tool' ||
              part.type.startsWith('tool-') ||
              part.type === 'file',
          )),
    ),
  });
  // The current turn's reply already shows something (its stage, its process, its text).
  const replyShowing = messages.items.some(
    (item) =>
      item.role === 'assistant' &&
      (item.metadata?.seq ?? Infinity) >= afterUser &&
      // Its stage line shows only while the reply is received.
      item.parts.some((part) => part.type !== 'data-phase' || receiving),
  );
  const busyFeedback =
    feedback === 'sending' ||
    feedback === 'waiting' ||
    feedback === 'thinking' ||
    feedback === 'stopping';
  const feedbackNotice = busyFeedback ? (
    <div
      role='status'
      aria-live='polite'
      className='flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground'
      data-chat-feedback={feedback}
    >
      <Spinner aria-hidden='true' className='shrink-0' />
      {t(`chat.feedback.${feedback}`)}
    </div>
  ) : null;
  // A turn that ended without a reply saying so itself (the connection dropped, its result is not confirmed, or it
  // ended before anything was saved) gets the same card where its reply would be. A message still waiting to be
  // accepted says where it stands on its own.
  const endedStatus: ReplyStatus | null =
    feedback === 'unknown' || feedback === 'effectReview'
      ? 'unknown'
      : feedback === 'failed' || feedback === 'cancelled'
        ? feedback
        : null;
  const endedCard =
    endedStatus && !turnCard && messages.pending.length === 0 ? (
      <li className='flex min-w-0 flex-col gap-1.5' data-chat-ended={feedback}>
        {/* Where the reply would be: under the agent's name, as its own reply's card would be. */}
        <p className='flex min-w-0 items-center gap-1.5 text-xs'>
          <AgentAvatar name={currentName} size='sm' />
          <span className='min-w-0 truncate font-medium text-muted-foreground'>
            {currentName}
          </span>
        </p>
        <ReplyStatusCard
          status={endedStatus}
          description={
            endedStatus === 'unknown'
              ? (unconfirmed ?? t('chat.failure.unconfirmed'))
              : t('chat.failure.check')
          }
          actions={statusActions(endedStatus)}
        />
      </li>
    ) : null;

  const empty =
    entries.length === 0 &&
    messages.pending.length === 0 &&
    !busyFeedback &&
    !running;
  const page = variant === 'page';
  // In the panel and the workspace the message list spans the column, so its scrollbar runs along the column's edge;
  // everything beside it keeps the column's side padding on its own.
  const inset = page ? undefined : 'mx-4';
  // The composer's insert, for the empty state's slot.
  const insertRef = useRef<((text: string) => void) | null>(null);
  const registerInsert = useCallback((insert: (text: string) => void) => {
    insertRef.current = insert;
    return () => {
      if (insertRef.current === insert) insertRef.current = null;
    };
  }, []);
  const insertText = useCallback((text: string) => {
    insertRef.current?.(text);
  }, []);
  // A conversation opened in a business scope shows that scope's own empty state, when one is registered.
  const emptyStateSlot = useAgentSlot('emptyState');
  const emptyScope =
    scoped && emptyStateSlot.some((entry) => entry.scope === scoped.scope)
      ? scoped.scope
      : undefined;
  const emptyStateProps = {
    agentId: target?.id ?? null,
    conversationId,
    scope: scoped?.scope ?? null,
    subject: scoped?.subject ?? null,
    insertText,
  };

  // Files dropped anywhere on the conversation go to the composer, which uploads them.
  const addFilesRef = useRef<((files: readonly File[]) => void) | null>(null);
  const registerAddFiles = useCallback(
    (add: (files: readonly File[]) => void) => {
      addFilesRef.current = add;
      return () => {
        if (addFilesRef.current === add) addFilesRef.current = null;
      };
    },
    [],
  );
  const [dragging, setDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const carriesFiles = (event: DragEvent<HTMLElement>): boolean =>
    addFilesRef.current !== null && event.dataTransfer.types.includes('Files');

  const registryBlocked = chatController.submissions.blocked(
    conversationId,
    `registry:${source}:${conversationId ?? 'new'}`,
  );
  // A message on its way, or not yet known to have arrived, owns the runtime and effort it went with. One the server
  // refused does not: the person may undo or change them before sending it again.
  const submissionInFlight = chatController.submissions.inFlight(
    conversationId,
    `registry:${source}:${conversationId ?? 'new'}`,
  );
  // What a Chat Agent's options wait for: the turn, a model change and the catalog.
  const chatOptionsBlocked =
    running ||
    resend.isPending ||
    stopping ||
    modelChangeBlocked ||
    catalog.isFetching ||
    !catalog.isSuccess ||
    registryBlocked;
  const searchChoice =
    (nativeConversation || chatTarget) && searchSupported
      ? {
          enabled: searchEnabled,
          disabled: chatOptionsBlocked,
          onToggle: () => {
            if (nativeConversation)
              selectModel.mutate({ webSearch: !searchEnabled });
            else setChosenSearch(!searchEnabled);
          },
        }
      : undefined;
  const runnerOptionsBlocked =
    running ||
    stopping ||
    resend.isPending ||
    Boolean(conversation?.archivedAt) ||
    submissionInFlight;
  const effortText = (level: string) =>
    t(`chat.options.efforts.${level}`, { defaultValue: level });
  const effortChoice = ((): ComposerEffortChoice | undefined => {
    if (nativeConversation || chatTarget) {
      // A Chat Agent offers every thinking level; untouched, a new chat keeps the Agent's own.
      const own =
        chatAgentOf(
          nativeConversation ? configuration.data?.selectedModel : model,
        )?.agent?.effort ?? 'provider-default';
      const agentDefault = isReasoningLevel(own) ? own : 'provider-default';
      const value = nativeConversation
        ? (configuration.data?.thinking ?? 'provider-default')
        : (chosenThinking ?? agentDefault);
      return {
        options: REASONING_LEVELS.map((level) => ({
          value: level,
          label: thinkingLevelText(level, t),
          ...(level === 'provider-default'
            ? { hint: t('chat.options.providerDefault') }
            : {}),
        })),
        value,
        leadingDefault: true,
        changed: value !== agentDefault,
        disabled:
          chatOptionsBlocked || (nativeConversation && !configuration.data),
        onChange: (level) => {
          if (!isReasoningLevel(level)) return;
          if (nativeConversation) selectModel.mutate({ thinking: level });
          else setChosenThinking(level);
        },
      };
    }
    if (!codingAgent || !efforts.length) return undefined;
    // Only the levels the Agent's runtimes report; its default leads when it is not one of them.
    const agentDefault = codingAgent.effort ?? null;
    const defaultListed =
      agentDefault !== null && efforts.includes(agentDefault);
    return {
      options: [
        ...(defaultListed
          ? []
          : [{ value: '', label: t('chat.options.defaultEffort') }]),
        ...efforts.map((level) => ({
          value: level,
          label: effortText(level),
          ...(level === agentDefault
            ? { hint: t('chat.options.agentDefault') }
            : {}),
        })),
      ],
      value: effectiveEffort ?? (defaultListed ? agentDefault : ''),
      leadingDefault: !defaultListed,
      changed: effectiveEffort !== null && effectiveEffort !== agentDefault,
      disabled: runnerOptionsBlocked,
      onChange: (level) =>
        setChosenEffort(level === '' || level === agentDefault ? null : level),
    };
  })();
  const runnerChoice = ((): ComposerRunnerChoice | undefined => {
    if (runnerConversation) {
      const runners = conversationRunners.data ?? [];
      return {
        runners,
        value: runnerConversation.runner?.id ?? null,
        auto: false,
        current: runnerConversation.runner ?? null,
        // While its message is on its way, the switch is that message's.
        pending: submissionInFlight ? null : pendingRunner,
        disabled: runnerOptionsBlocked || !conversationRunners.isSuccess,
        onOpen: () => void conversationRunners.refetch(),
        onChange: (id) =>
          setPendingRunner(
            id === null || id === runnerConversation.runner?.id
              ? null
              : (runners.find((runner) => runner.id === id) ?? null),
          ),
      };
    }
    if (conversation || !codingAgent) return undefined;
    // A chosen runtime no longer offered stays listed, offline, until the person chooses again.
    const runners = chosenRunnerGone
      ? [...newRunners, { ...chosenRunner, status: 'offline' as const }]
      : newRunners;
    if (!runners.length) return undefined;
    return {
      runners,
      value: chosenRunner?.id ?? null,
      auto: true,
      disabled: submissionInFlight,
      onChange: (id) =>
        setChosenRunner(
          id === null
            ? null
            : (newRunners.find((runner) => runner.id === id) ?? null),
        ),
    };
  })();
  const runnerNotice =
    runnerConversation && pendingRunner && !submissionInFlight ? (
      <PendingRunnerNotice
        runner={pendingRunner}
        unavailable={pendingRunnerGone}
        onUndo={() => setPendingRunner(null)}
      />
    ) : chosenRunnerGone && !submissionInFlight ? (
      <PendingRunnerNotice
        runner={chosenRunner}
        unavailable
        auto
        onUndo={() => setChosenRunner(null)}
      />
    ) : null;

  const choice: ReactNode = conversation ? (
    nativeConversation ? (
      <ConversationModelChoice
        services={catalog.data ?? []}
        model={configuration.data?.selectedModel ?? null}
        thinking={undefined}
        allowedModels={configuration.data?.model}
        disabled={
          running ||
          resend.isPending ||
          stopping ||
          modelChangeBlocked ||
          // A conversation whose Chat Agent is gone stays read-only: another model does not reopen it.
          chatAgentGone ||
          catalog.isFetching ||
          !catalog.isSuccess ||
          chatController.submissions.blocked(
            conversationId,
            `registry:${source}:${conversationId ?? 'new'}`,
          )
        }
        onModelChange={(selected) => {
          const current = configuration.data?.selectedModel;
          if (
            current?.modelService === selected.modelService &&
            current.model === selected.model
          )
            return;
          // The agent switched to brings its own thinking level and web search, set by the server.
          selectModel.mutate(selected);
        }}
      />
    ) : (
      // A conversation without a model to choose names its agent here; its runtime has the options' own control.
      <div className='flex min-w-0 items-center gap-1'>
        <ConversationMetadata conversation={conversation} runner={false} />
      </div>
    )
  ) : (
    // Before the first message: who the conversation goes to.
    <NewChatChoice
      agents={agents}
      chatAgentsAvailable={chatAgentsAvailable === true}
      agent={target}
      services={catalog.data ?? []}
      model={model}
      thinking={undefined}
      modelsDisabled={
        catalog.isFetching || !catalog.isSuccess || !hasChatModels
      }
      onModelChange={(selected) => {
        setChosenSearch(false);
        setChosenThinking(newThinking(selected));
        setChosenEffort(undefined);
        setChosenRunner(null);
        setChosenModel(selected);
        // The Chat Agent of the model, so the next new chat starts with it too.
        selectConversation(
          null,
          chatAgentOf(selected)?.agent?.id ?? ONLINE_AGENT_ID,
          { preserveComposer: true },
        );
      }}
      onAgentChange={(agentId) => {
        setChosenSearch(false);
        setChosenThinking(undefined);
        // An effort or runtime chosen for one agent does not follow to another.
        setChosenEffort(undefined);
        setChosenRunner(null);
        // A model chosen for a Chat Agent does not follow to another agent.
        setChosenModel(null);
        selectConversation(null, agentId, {
          preserveComposer: true,
        });
        focusComposer();
      }}
    />
  );
  return (
    <section
      className={cn(
        'relative flex h-full min-h-0 min-w-0 flex-col',
        page ? 'gap-0' : 'gap-3',
        className,
      )}
      aria-label={conversation?.title ?? t('chat.newConversation')}
      data-testid='chat-conversation'
      onDragEnter={(event) => {
        if (!carriesFiles(event)) return;
        dragDepthRef.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={(event) => {
        if (!carriesFiles(event)) return;
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setDragging(false);
      }}
      onDrop={(event) => {
        dragDepthRef.current = 0;
        setDragging(false);
        if (!carriesFiles(event)) return;
        event.preventDefault();
        addFilesRef.current?.(Array.from(event.dataTransfer.files));
      }}
    >
      {resendNotice ? (
        <p
          role='alert'
          // Above the list, the notice takes the top space the list would otherwise start with.
          className={cn(
            'px-3 py-2 text-sm text-destructive',
            inset && cn(inset, 'mt-3'),
          )}
        >
          {t(`chat.resend.${resendNotice}`)}
        </p>
      ) : null}
      {dragging ? (
        <div
          className='pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-lg border-2 border-dashed border-primary/50 bg-background/80'
          data-testid='chat-drop-zone'
        >
          <p className='flex items-center gap-2 text-sm font-medium'>
            <PaperclipIcon className='size-4' aria-hidden='true' />
            {t('chat.attachments.drop')}
          </p>
        </div>
      ) : null}
      {/* Positioned so absolutely placed content (sr-only text, live regions) stays inside the scroller instead of growing the page. */}
      <div
        ref={listRef}
        className='relative min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto'
        data-testid='chat-message-scroll'
      >
        <div
          className={cn(
            'flex min-h-full min-w-0 flex-col',
            page
              ? cn(PAGE_COLUMN, 'py-6')
              : cn('px-4', !resendNotice && 'pt-3'),
          )}
        >
          {empty && emptyScope !== undefined ? (
            <div
              className='flex flex-1 flex-col justify-center gap-3 py-6'
              data-testid='chat-scoped-empty-state'
            >
              <AgentSlotOutlet
                name='emptyState'
                scope={emptyScope}
                props={emptyStateProps}
              />
            </div>
          ) : empty && panel.emptyIntroHidden ? (
            <div className='flex-1' />
          ) : empty ? (
            <div className='flex flex-1 flex-col items-center justify-center gap-2 px-6 py-10 text-center'>
              <span aria-hidden='true' className='contents'>
                <ChatIcon className='size-8 text-muted-foreground' />
              </span>
              <p className='text-sm font-medium'>
                {t('chat.emptyTitle', { name: currentName })}
              </p>
              <p className='text-sm text-muted-foreground'>
                {newChatAgent?.agent?.description ||
                  // A full-page conversation has no page behind it to take as context.
                  t(
                    panel.onChatPage
                      ? 'chat.emptyDescriptionPage'
                      : 'chat.emptyDescription',
                  )}
              </p>
              <AgentSlotOutlet name='emptyState' props={emptyStateProps} />
            </div>
          ) : (
            <>
              {messages.hasMore ? (
                <div className='flex justify-center pb-2'>
                  <Button
                    variant='ghost'
                    size='xs'
                    disabled={messages.loadingOlder}
                    onClick={messages.loadOlder}
                  >
                    {t('chat.olderMessages')}
                  </Button>
                </div>
              ) : null}
              <ol
                role='log'
                aria-label={t('chat.messages')}
                className='flex min-w-0 flex-col gap-[16px] py-1'
              >
                {entries.map((entry) => entry.node)}
                {messages.pending.map((message) => (
                  <PendingItem
                    key={message.clientId}
                    message={message}
                    onContinue={
                      chatController.submissions
                        .snapshot()
                        .some(
                          (record) =>
                            record.clientId === message.clientId &&
                            record.status === 'unknown' &&
                            !record.released,
                        )
                        ? () => {
                            chatController.submissions.releaseUnknown(
                              message.clientId,
                            );
                            focusComposer();
                          }
                        : undefined
                    }
                    onCheck={() => {
                      if (conversationId)
                        void chatController.resume(conversationId);
                    }}
                    onDiscard={() => {
                      messages.dispatch({
                        type: 'discard',
                        clientId: message.clientId,
                      });
                      for (const file of message.attachments ?? [])
                        files.discard(file);
                    }}
                    onRetry={() => {
                      // A runtime no longer offered is chosen again (or undone) first, as for a new message.
                      if (runnerGone) return;
                      void send({
                        content: message.content,
                        context: message.context,
                        ...(message.attachments
                          ? { attachments: message.attachments }
                          : {}),
                        clientId: message.clientId,
                      });
                    }}
                  />
                ))}
                {run && !conversation?.execution ? (
                  <li>
                    <LiveSteps
                      key={run.id}
                      run={run}
                      agentName={currentName}
                      mode={conversation?.mode ?? 'runner'}
                    />
                  </li>
                ) : null}
                {/* Waiting belongs where the next reply will appear, not beside the composer. */}
                {/* One status at a time: once the reply shows its stage or its process, it says where it stands. */}
                {busyFeedback && !replyShowing ? (
                  <li>{feedbackNotice}</li>
                ) : null}
                {endedCard}
              </ol>
            </>
          )}
        </div>
      </div>
      <TurnAnnouncer running={running} />
      <div className={page ? cn(PAGE_COLUMN, 'pt-2 pb-4') : 'px-4 pb-3'}>
        {nativeConversation && (configuration.error || selectModel.error) ? (
          <LoadError
            title={t(
              selectModel.error
                ? 'chat.agents.modelChangeFailed'
                : 'chat.agents.modelLoadFailed',
            )}
            error={selectModel.error ?? configuration.error}
            onRetry={() => {
              selectModel.reset();
              void configuration.refetch();
            }}
          />
        ) : null}
        <Composer
          variant={variant}
          disabled={sendBlocked || runnerGone}
          running={running}
          stopping={stopping}
          onStop={() => {
            if (conversationId) actions.stop.mutate(conversationId);
          }}
          onSend={(content, context, attachments) => {
            if (modelChangeBlocked || resend.isPending) return false;
            if (!conversation && chatTarget && !nativeReady) return false;
            // A runtime chosen but no longer offered is chosen again first, not replaced.
            if (runnerGone) return false;
            const accepted = send({ content, context, attachments });
            if (accepted) {
              // The next new conversation starts with the agent this one went to.
              if (target) remember(target.id);
              focusComposer();
            }
            return accepted;
          }}
          registerAddFiles={registerAddFiles}
          registerInsert={registerInsert}
          conversationId={conversationId}
          agentId={conversation ? conversation.agent.id : (target?.id ?? null)}
          toolbar={
            <div className='flex min-w-0 items-center gap-1'>
              {nativeConversation || chatTarget ? (
                <Button
                  type='button'
                  size='icon-sm'
                  className={cn(
                    // Narrow, it moves into the conversation options.
                    'hidden shrink-0 rounded-full @md:inline-flex',
                    searchEnabled
                      ? 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
                      : 'text-muted-foreground',
                  )}
                  aria-label={t('chat.webSearch.toggle')}
                  variant='ghost'
                  aria-pressed={searchEnabled}
                  title={
                    searchSupported
                      ? t('chat.webSearch.toggle')
                      : t('chat.webSearch.unsupported')
                  }
                  disabled={
                    !searchSupported ||
                    running ||
                    resend.isPending ||
                    stopping ||
                    modelChangeBlocked ||
                    catalog.isFetching ||
                    !catalog.isSuccess ||
                    chatController.submissions.blocked(
                      conversationId,
                      `registry:${source}:${conversationId ?? 'new'}`,
                    )
                  }
                  onClick={() => {
                    if (nativeConversation)
                      selectModel.mutate({ webSearch: !searchEnabled });
                    else setChosenSearch(!searchEnabled);
                  }}
                  data-testid='chat-web-search-toggle'
                >
                  <GlobeIcon aria-hidden='true' />
                </Button>
              ) : null}
              {choice}
              <ComposerOptions
                {...(effortChoice ? { effort: effortChoice } : {})}
                {...(runnerChoice ? { runner: runnerChoice } : {})}
                {...(searchChoice ? { search: searchChoice } : {})}
              />
            </div>
          }
          notice={
            conversation ? (
              <>
                {runnerNotice}
                <AgentNotice
                  conversation={conversation}
                  chatAgentGone={chatAgentGone}
                />
              </>
            ) : runnerNotice ? (
              runnerNotice
            ) : target === null && agentsReady ? (
              agents.length > 0 ? (
                <p
                  className='text-xs text-muted-foreground'
                  data-testid='chat-choose-agent'
                >
                  {t('chat.chooseAgent')}
                </p>
              ) : (
                <NoAgentNotice />
              )
            ) : null
          }
        />
      </div>
    </section>
  );
}

const AGENTS_SETTINGS_ROUTE_ID = '@nocobase/app-plugin-agents:agents';

function NoAgentNotice(): ReactElement {
  const { t } = useChatTranslation();
  const app = useContext(ClientApplicationContext);
  // The link's target can be off with system settings or excluded by the application.
  const hasSettings =
    !app ||
    app.runtime.routes.some(function visit(route): boolean {
      return (
        route.id === AGENTS_SETTINGS_ROUTE_ID || !!route.children?.some(visit)
      );
    });
  const { can: canReadSettings } = useCan(pageAccess('settings.agents'));
  return (
    <p className='text-xs text-destructive' data-testid='chat-no-agent'>
      {t('chat.noAgent')}
      {hasSettings && canReadSettings ? (
        <Link
          className='ms-1 font-medium text-destructive underline underline-offset-2'
          to='/settings/agents'
        >
          {t('openAgentSettings')}
        </Link>
      ) : null}
    </p>
  );
}

/** The chat's icon, `agents({ icon })`. */
function ChatIcon({
  className,
}: {
  readonly className?: string;
}): ReactElement {
  const { icon: Icon } = useContext(AgentsOptionsContext);
  return <Icon className={className} />;
}
