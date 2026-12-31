/**
 * Ordered SDK parts, with source segments retaining one logical message and independent notices. An agent's reply
 * reads as a transcript across the column, not a bubble: its texts; its reasoning and tool calls folded into process
 * groups (`process-group.tsx`); what needs its own place between them — a tool's own card, a call waiting for the
 * person, a sub-agent, the agent's todo list; a failed run's card; and the line a finished turn closes with. A
 * person's message stays a bubble, and one sent while the agent worked says it is queued and can be taken back.
 */
import {
  AgentAvatar,
  chatMessageSegments,
  ChatExtensionsContext,
  modelFailureReasons,
  noticeText,
  useChatController,
  useFormatters,
  useAIToolLookup,
  useAIToolRenderer,
  useRunToolActivity,
  getAIToolSourceMessage,
  type AIToolRendererContext,
  type AIToolPart,
  type PendingMessage,
  type AppUIMessage,
  type AppUIToolApprovalInput,
  type ChatMessageSegment,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ConversationNotice } from '@nocobase/app-plugin-agents/shared/conversations';
import { useTranslation } from '@nocobase/i18n/client';
import { getToolName, isToolUIPart } from 'ai';
import { AlertCircleIcon, ClockIcon, RotateCcwIcon } from 'lucide-react';
import {
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Button } from '#components/ui/button';
import { cn } from 'cn';
import { ChatMarkdown } from './chat-markdown.js';
import { Clamped } from './clamped.js';
import { useChatTranslation } from './chat-i18n.js';
import { ConsultationCard } from './consultation-card.js';
import { SentContext } from './context-chips.js';
import { MessageAttachments } from './message-attachments.js';
import {
  PhaseLine,
  PlanCard,
  ProcessGroup,
  SubAgentCard,
  TurnFooter,
} from './process-group.js';
import {
  approvalOf,
  isSubAgentTool,
  planOf,
  processGroups,
  stepOf,
  type ToolDisplay,
} from './process-steps.js';
import {
  ProviderDetails,
  ReplyStatusCard,
  RunFailureCard,
  type ReplyStatus,
} from './run-failure-card.js';
import { ApprovalReceipt, ToolCard } from './tool-card.js';
import { WebSearchCard } from './web-search-card.js';
import { replaceable } from '@nocobase/app-plugin-agents/client/chat';
import { WEB_SEARCH_TOOL } from '@nocobase/app-plugin-agents/shared/web-search';

function Time({
  at,
  className,
}: {
  readonly at: string;
  readonly className?: string;
}): ReactElement {
  const format = useFormatters();
  return (
    <time
      dateTime={at}
      className={cn('text-xs text-muted-foreground', className)}
      title={format.dateTime(at)}
    >
      {format.relative(at)}
    </time>
  );
}
/**
 * When a message was sent, as a moment rather than an age: "7:16" today, "Oct 30, 7:16" earlier this year, with the
 * year before that; on hover, the full date with its weekday and the time to the second, in the interface's language.
 */
function SentAt({ at }: { readonly at: string }): ReactElement {
  const { i18n } = useTranslation();
  const date = new Date(at);
  // Today, as of when the row was first shown; enough to tell today's messages from earlier ones.
  // eslint-disable-next-line react/hook-use-state -- read once at mount and never changed while mounted
  const [now] = useState(() => new Date());
  const time = { hour: 'numeric', minute: '2-digit' } as const;
  const options: Intl.DateTimeFormatOptions =
    date.toDateString() === now.toDateString()
      ? time
      : date.getFullYear() === now.getFullYear()
        ? { month: 'short', day: 'numeric', ...time }
        : { year: 'numeric', month: 'short', day: 'numeric', ...time };
  return (
    <time
      dateTime={at}
      className='text-xs whitespace-nowrap text-muted-foreground/70'
      title={new Intl.DateTimeFormat(i18n.language, {
        dateStyle: 'full',
        timeStyle: 'medium',
      }).format(date)}
    >
      {new Intl.DateTimeFormat(i18n.language, options).format(date)}
    </time>
  );
}
/* eslint-disable react-hooks/static-components -- The registry selects existing component identities; it never creates a component during render. */
function ToolPart({
  part,
  message,
  context,
  fallback,
}: {
  readonly part: AIToolPart;
  readonly message: AppUIMessage;
  readonly context: AIToolRendererContext;
  readonly fallback: ReactNode;
}): ReactNode {
  const toolName = getToolName(part);
  const Renderer =
    useAIToolRenderer(toolName) ??
    (toolName === WEB_SEARCH_TOOL ? WebSearchCard : undefined);
  return Renderer ? (
    <div data-chat-part='tool' data-tool-call={part.toolCallId}>
      <Renderer
        toolName={toolName}
        part={part}
        message={message}
        context={context}
      />
    </div>
  ) : (
    fallback
  );
}
/* eslint-enable react-hooks/static-components */

/** Where a message sent while the agent worked stands, with the way to take it back while it waits. */
function QueueState({
  message,
  working,
}: {
  readonly message: AppUIMessage;
  readonly working: boolean;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const controller = useChatController();
  const [state, setState] = useState<'idle' | 'busy' | 'taken'>('idle');
  const queue = message.metadata?.queue;
  if (!queue) return null;
  const shown = queue === 'queued' && !working ? 'unanswered' : queue;
  return (
    <p
      className='mt-1 flex items-center gap-1 text-xs text-muted-foreground'
      data-chat-queue={shown}
    >
      {shown === 'queued' ? (
        <ClockIcon aria-hidden='true' className='size-3 shrink-0' />
      ) : null}
      <span>{t(`chat.queue.${shown}`)}</span>
      {shown === 'queued' && state !== 'taken' ? (
        <Button
          type='button'
          variant='ghost'
          size='xs'
          disabled={state === 'busy'}
          onClick={() => {
            const id = message.metadata?.conversationId;
            if (!id) return;
            setState('busy');
            // Only the runner having it already (`CONVERSATION_CONFLICT`) says so; any other failure leaves the
            // button to try again.
            void controller.withdraw(id, message.id).then(
              () => setState('idle'),
              (error: unknown) =>
                setState(
                  (error as { reason?: unknown } | null)?.reason ===
                    'CONVERSATION_CONFLICT'
                    ? 'taken'
                    : 'idle',
                ),
            );
          }}
        >
          {t('chat.queue.withdraw')}
        </Button>
      ) : null}
      {state === 'taken' ? <span>{t('chat.queue.taken')}</span> : null}
    </p>
  );
}

export interface MessageItemProps {
  readonly message: AppUIMessage;
  readonly segment?: ChatMessageSegment;
  readonly agentName: (agentId: string | undefined) => string;
  readonly extra?: ReactNode;
  readonly editor?: ReactNode;
  readonly actions?: ReactNode;
  readonly onApproval?: (input: AppUIToolApprovalInput) => Promise<void>;
  readonly approvalDisabled?: boolean;
  readonly readOnly?: boolean;
  /** Exact originating user message resolved from durable server metadata, never nearest-user inference. */
  readonly sourceMessage?: AppUIMessage | null;
  /** Only the message owning the current SDK response may display a writing indicator. */
  readonly streaming?: boolean;
  /** The agent is working on the conversation: a queued message still waits rather than went unanswered. */
  readonly working?: boolean;
  /**
   * An agent reply that is no longer the conversation's latest: its long answer text folds to a preview. Read when the
   * message mounts, so a reply on screen when a newer one arrives does not jump; it folds the next time it is shown.
   */
  readonly history?: boolean;
  /**
   * For a failed run's notice: how to send the person's message again (absent when that is not possible now).
   */
  readonly failure?: {
    readonly onRetry?: () => Promise<void>;
    /** The run may have had the message already, so only sending it again continues: the card says so. */
    readonly sendAgain?: boolean;
  };
  /**
   * What the person can do next when this reply ended without finishing (it failed, was cancelled or paused); given only to
   * the conversation's latest turn, so earlier cards keep their words without buttons.
   */
  readonly statusActions?: (
    status: ReplyStatus,
    allowResend?: boolean,
  ) => ReactNode;
  /**
   * The latest turn's result is not confirmed (its actions may have completed, or the connection dropped): its card
   * says this, in these words, whatever outcome the reply saved.
   */
  readonly unconfirmed?: string;
}

type Part = AppUIMessage['parts'][number];

/** An agent usually uploads a file before writing about it: its files go after what it wrote and ran, above the turn's line. */
function agentRank(part: Part): number {
  return part.type === 'file' ? 1 : part.type === 'data-turn' ? 2 : 0;
}

/** One message of the conversation; replaceable as `MessageItem` (`agents.components.replace`). */
export function DefaultMessageItem({
  message,
  segment,
  agentName,
  extra,
  editor,
  actions,
  onApproval,
  approvalDisabled,
  readOnly = false,
  sourceMessage = null,
  streaming = false,
  working = false,
  history = false,
  failure,
  statusActions,
  unconfirmed,
}: MessageItemProps): ReactElement | null {
  const { t } = useChatTranslation();
  const extensions = useContext(ChatExtensionsContext);
  const lookup = useAIToolLookup();
  // Whether this reply's long answer folds, decided once, when it mounts (see `history`).
  // eslint-disable-next-line react/hook-use-state -- read once at mount and never changed while mounted
  const [foldAnswer] = useState(history && message.role === 'assistant');
  const [approving, setApproving] = useState(false);
  const approvingRef = useRef(false);
  const origin = getAIToolSourceMessage(
    message,
    sourceMessage ? [sourceMessage] : [],
  );
  const [approvalError, setApprovalError] = useState(false);
  const fromAgent = message.role === 'assistant';
  const shownParts = (
    segment?.partIndexes ??
    chatMessageSegments([message]).flatMap((item) => item.partIndexes)
  ).map((index) => ({ part: message.parts[index], index }));
  const parts = fromAgent
    ? [...shownParts].sort((a, b) => agentRank(a.part) - agentRank(b.part))
    : shownParts;
  const writing =
    streaming &&
    parts.some(
      ({ part }) => part.type === 'text' && part.state === 'streaming',
    );
  const at = segment?.at || message.metadata?.createdAt;
  const stopped = parts.some(
    ({ part }) =>
      part.type === 'data-turn' && part.data.outcome === 'cancelled',
  );

  // A live reply says where it stands only until it has anything else to show.
  const onlyPhase = parts.every(({ part }) => part.type === 'data-phase');
  const keyOf = (index: number): string =>
    message.metadata?.sourceRecords?.find(
      (source) => source.partIndex === index,
    )?.partId ?? `${message.id}:${index}`;
  const displayOf = (part: AIToolPart): ToolDisplay | undefined => {
    const found = lookup(getToolName(part));
    return found.label || found.summary
      ? {
          ...(found.label ? { label: found.label } : {}),
          ...(found.summary ? { summary: found.summary } : {}),
        }
      : undefined;
  };
  /**
   * A call that needs the person (waiting for approval, or denied) and a tool with a card of its own go through the
   * tool renderer whatever else they are, a todo list or a sub-agent included, so the buttons and the card stay.
   */
  const ownCard = (part: AIToolPart): boolean => {
    const name = getToolName(part);
    if (name === WEB_SEARCH_TOOL || lookup(name).renderer) return true;
    if (part.state === 'approval-requested') return true;
    const decision = approvalOf(part);
    return decision !== null && !decision.approved;
  };
  // Those, and a sub-agent, stand in their own place, out of the process groups.
  const separate = (part: AIToolPart): boolean =>
    ownCard(part) || isSubAgentTool(part);
  const turnPart = fromAgent
    ? parts
        .map(({ part }) => part)
        .find(
          (part): part is Extract<Part, { type: 'data-turn' }> =>
            part.type === 'data-turn',
        )
    : undefined;
  const lastPlan = parts.reduce(
    (last, { part }, position) =>
      planOf(part) === null || (isToolUIPart(part) && ownCard(part))
        ? last
        : position,
    -1,
  );
  // The run's own events give each call's time, a command's recorded exit code and a sub-agent's steps. They are read
  // once a group of this reply is opened, or at once when it has a sub-agent.
  // A runner reply's run is its execution (`runner:<runId>`, or `runner:<runId>:<messageId>` for a turn a queued
  // message started); an online agent's execution is not a run.
  const runId = message.id.startsWith('runner:')
    ? (message.metadata?.executionId ?? null)
    : null;
  const hasSubAgent = parts.some(
    ({ part }) => isToolUIPart(part) && isSubAgentTool(part),
  );
  const [wantsActivity, setWantsActivity] = useState(false);
  const activity = useRunToolActivity(
    runId && (hasSubAgent || wantsActivity) ? runId : null,
    streaming,
  );
  const readActivity = useCallback(() => setWantsActivity(true), []);
  const observedOf = (
    part: AIToolPart,
  ): { durationMs: number | null; exitCode: number | null } | undefined => {
    const call = activity.calls[part.toolCallId];
    return call
      ? { durationMs: call.durationMs, exitCode: call.exitCode }
      : undefined;
  };
  // A sub-agent's own calls belong on its card, not among the reply's steps.
  const subAgentCalls = new Set(Object.values(activity.children).flat());
  const approve = async (approval: {
    id: string;
    approved: boolean;
    reason?: string;
  }) => {
    if (
      !onApproval ||
      !message.metadata?.executionId ||
      approvingRef.current ||
      approvalDisabled ||
      readOnly
    )
      return;
    approvingRef.current = true;
    setApproving(true);
    setApprovalError(false);
    try {
      await onApproval({
        messageId: message.id,
        executionId: message.metadata.executionId,
        approval,
      });
    } catch {
      setApprovalError(true);
    } finally {
      approvingRef.current = false;
      setApproving(false);
    }
  };
  const renderPart = (
    { part, index }: (typeof parts)[number],
    position: number,
  ): ReactNode => {
    const key = String(index);
    if (part.type === 'text' && editor) return null;
    if (part.type === 'text')
      return fromAgent ? (
        // The latest reply shows whole, also while it is written; an earlier one's long answer folds.
        foldAnswer ? (
          <Clamped key={key} previewHeight={400}>
            <ChatMarkdown content={part.text} />
          </Clamped>
        ) : (
          <ChatMarkdown key={key} content={part.text} />
        )
      ) : (
        // A person's long message (a pasted log) folds to a preview.
        <Clamped key={key} previewHeight={160}>
          <p className='whitespace-pre-wrap wrap-anywhere'>{part.text}</p>
        </Clamped>
      );
    if (part.type === 'file') {
      if (parts[position - 1]?.part.type === 'file') return null;
      const files = [];
      for (const next of parts.slice(position)) {
        if (next.part.type !== 'file') break;
        files.push(next.part);
      }
      return <MessageAttachments key={key} attachments={files} />;
    }
    if (
      part.type === 'data-notice' &&
      part.id === 'execution-status' &&
      (part.data.type === 'failed' || part.data.type === 'cancelled')
    ) {
      // How the reply ended, once, in its own place: the reason when it has one, else what to check first.
      const atStepLimit = part.data.params?.stepLimit !== undefined;
      // A turn stopped by its step limit kept every tool result; it is paused, not failed, and can go on.
      const status: ReplyStatus =
        unconfirmed !== undefined
          ? 'unknown'
          : part.data.type === 'failed' && atStepLimit
            ? 'paused'
            : part.data.type;
      const reason =
        (status === 'failed' &&
          part.data.params?.fileInputReason !== undefined) ||
        status === 'paused'
          ? noticeText(
              t,
              { ...part.data, code: 'news' },
              '',
              () => '',
              extensions.newsText,
            )
          : null;
      const modelReason =
        status === 'failed' && !reason
          ? modelFailureReasons.find(
              (reason) => reason === part.data.params?.modelFailureReason,
            )
          : undefined;
      const conversationId = message.metadata?.conversationId;
      return (
        <ReplyStatusCard
          key={part.id}
          status={status}
          description={
            unconfirmed ??
            (modelReason ? (
              t(`chat.failure.model.${modelReason}`)
            ) : status === 'paused' ? (
              reason
            ) : (
              <>
                {reason ? `${reason} ` : null}
                {t('chat.failure.check')}
              </>
            ))
          }
          actions={readOnly ? null : statusActions?.(status, !atStepLimit)}
        >
          {modelReason &&
          !readOnly &&
          conversationId &&
          part.data.params?.hasModelFailureDetails === 'true' ? (
            <ProviderDetails
              key={message.id}
              conversationId={conversationId}
              messageId={message.id}
            />
          ) : null}
        </ReplyStatusCard>
      );
    }
    if (part.type === 'data-notice') {
      const card =
        extensions.renderDataPart?.(part, message) ??
        extensions.renderNews?.(part.data, message);
      return (
        <div key={part.id ?? key} data-chat-part='notice'>
          {card ?? (
            <p className='text-xs text-muted-foreground'>
              {noticeText(
                t,
                { ...part.data, code: 'news' },
                part.data.title,
                () => '',
                extensions.newsText,
              )}
            </p>
          )}
        </div>
      );
    }
    if (part.type === 'data-business') {
      const card = extensions.renderDataPart?.(part, message);
      if (card != null)
        return (
          <div
            key={part.id ?? key}
            className='min-w-0 max-w-full overflow-x-auto'
            data-chat-part='business'
          >
            {card}
          </div>
        );
      const payload = part.data.payload;
      const notice =
        payload &&
        typeof payload === 'object' &&
        !Array.isArray(payload) &&
        payload.code === part.data.kind
          ? (payload as unknown as ConversationNotice)
          : undefined;
      if (notice?.code === 'consultation')
        return <ConsultationCard key={part.id ?? key} notice={notice} />;
      if (notice?.code === 'runFailed')
        return (
          <RunFailureCard
            key={part.id ?? key}
            runId={notice.runId}
            reason={notice.reason}
            {...(failure?.onRetry && !readOnly
              ? { onRetry: failure.onRetry }
              : {})}
            sendAgain={Boolean(failure?.sendAgain) && !readOnly}
          />
        );
      return (
        <p
          key={part.id ?? key}
          className={cn(
            'text-xs text-muted-foreground',
            // A notice of its own reads as a thin label in the middle of the conversation, apart from the replies.
            message.role === 'system' &&
              'mx-auto w-fit max-w-full rounded-full border border-dashed px-2.5 py-0.5 text-center',
          )}
        >
          {noticeText(
            t,
            notice,
            part.data.kind,
            (id) => agentName(id),
            extensions.newsText,
          )}
        </p>
      );
    }
    if (isToolUIPart(part) && ownCard(part)) return toolCard(part);
    const plan = planOf(part);
    if (plan)
      // The agent's todo list as it last reported it; earlier versions of it are not repeated.
      return position === lastPlan ? (
        <PlanCard key={key} entries={plan} />
      ) : null;
    // A reply's turn line closes it, below its actions (`turnPart`).
    if (part.type === 'data-turn')
      return fromAgent ? null : (
        <TurnFooter key={part.id ?? key} turn={part.data} />
      );
    if (part.type === 'data-phase')
      return streaming && onlyPhase ? (
        <PhaseLine key={part.id ?? key} phase={part.data.phase} />
      ) : null;
    if (isToolUIPart(part)) {
      if (isSubAgentTool(part))
        return (
          <SubAgentCard
            key={part.toolCallId}
            part={part}
            live={streaming}
            calls={
              // Only a runner that reports which calls a sub-agent made says how many steps it took.
              Object.hasOwn(activity.children, part.toolCallId)
                ? activity.children[part.toolCallId].map(
                    (id) => activity.calls[id],
                  )
                : null
            }
            durationMs={activity.calls[part.toolCallId]?.durationMs ?? null}
          />
        );
      return toolCard(part);
    }
    return null;
  };
  function toolCard(part: AIToolPart): ReactNode {
    {
      const name = getToolName(part);
      const context: AIToolRendererContext = {
        readOnly,
        streaming,
        sourceMessage: origin,
        sourceContext: origin?.metadata?.context ?? null,
        approval: {
          disabled:
            readOnly ||
            Boolean(approvalDisabled) ||
            approving ||
            !onApproval ||
            !message.metadata?.executionId ||
            part.state !== 'approval-requested',
          pending: approving,
          error: approvalError,
          respond: async (approved, reason) => {
            if (part.state !== 'approval-requested') return;
            await approve({
              id: part.approval.id,
              approved,
              ...(reason === undefined ? {} : { reason }),
            });
          },
        },
      };
      return (
        <ToolPart
          key={part.toolCallId}
          part={part}
          message={message}
          context={context}
          fallback={
            <ToolCard
              toolName={name}
              part={part}
              message={message}
              context={context}
            />
          }
        />
      );
    }
  }
  // Consecutive reasoning and tool calls fold into one group each; everything else stays in its place.
  const grouped = processGroups(
    parts.filter(
      ({ part }) => !(isToolUIPart(part) && subAgentCalls.has(part.toolCallId)),
    ),
    ({ part }) => part,
    separate,
  );
  const content = grouped.map((entry): ReactNode => {
    if (entry.type === 'part')
      return renderPart(entry.item, parts.indexOf(entry.item));
    const steps = entry.items.map(({ part, index }) => {
      if (part.type === 'reasoning')
        return stepOf(part, keyOf(index), streaming);
      const tool = part as AIToolPart;
      const step = stepOf(
        tool,
        keyOf(index),
        streaming,
        displayOf(tool),
        observedOf(tool),
      );
      const seq = message.metadata?.sourceRecords?.find(
        (source) => source.partIndex === index,
      )?.toolResultSeq;
      return runId && seq ? { ...step, savedOutput: { runId, seq } } : step;
    });
    // A call the person approved: the decision on its own line, the call among the steps.
    const receipts = steps.flatMap((step) => {
      if (step.part.type === 'reasoning') return [];
      const decision = approvalOf(step.part);
      return decision?.approved
        ? [
            <ApprovalReceipt
              key={`approved:${step.key}`}
              approved
              subject={step.subject ?? step.tool}
            />,
          ]
        : [];
    });
    const group = (
      <ProcessGroup
        key={`process:${steps[0].key}`}
        steps={steps}
        live={streaming}
        stopped={stopped}
        onOpen={readActivity}
      />
    );
    return receipts.length ? [...receipts, group] : group;
  });
  if (!editor && content.every((part) => part == null)) {
    const context = message.role === 'user' ? message.metadata?.context : null;
    if (extra == null && !context) return null;
    return (
      <li
        className='min-w-0 max-w-full overflow-x-auto wrap-anywhere empty:hidden'
        data-chat-message={message.role}
        data-message-id={message.id}
        data-seq={segment?.seq ?? message.metadata?.seq}
      >
        {context ? <SentContext context={context} /> : null}
        {extra ?? null}
      </li>
    );
  }
  if (message.role === 'system')
    return (
      <li
        className='min-w-0 max-w-full space-y-2 overflow-x-auto px-1 wrap-anywhere'
        data-chat-message='system'
        data-message-id={message.id}
        data-seq={segment?.seq ?? message.metadata?.seq}
      >
        {content}
        {extra ?? null}
      </li>
    );
  const name = fromAgent ? agentName(message.metadata?.agentId) : null;
  const cursor = writing ? (
    <span
      className='ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-foreground/60 align-middle motion-reduce:animate-none'
      role='status'
      aria-label={t('chat.reply.writing')}
    />
  ) : null;
  // A message's actions and time appear on hover and take no room of their own, so messages keep the prototype's
  // spacing; on a touch screen, where nothing hovers, they stay visible in the flow.
  // One row under a message: when it was sent, then its actions (copy, edit or regenerate), on the message's side, a
  // reply's above its turn line. On a desktop it is transparent until the message is hovered or focused but keeps its
  // 24px, so nothing moves; on a touch screen, where nothing hovers, it is always shown.
  const actionRow = (end: boolean): ReactNode => {
    const shownActions = actions && !editor ? actions : null;
    if (!shownActions && !at) return null;
    return (
      <div
        className={cn(
          'flex h-6 items-center gap-1 opacity-0 transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100',
          end ? 'mt-1 justify-end' : 'justify-start',
        )}
        data-chat-hover-row
      >
        {at ? <SentAt at={at} /> : null}
        {shownActions}
      </div>
    );
  };
  const footer = (
    <>
      {approvalError ? (
        <p role='alert' className='mt-1 text-xs text-destructive'>
          {t('chat.approval.failed')}
        </p>
      ) : null}
      {extra == null ? null : (
        <div className='min-w-0 max-w-full overflow-x-auto wrap-anywhere empty:hidden'>
          {extra}
        </div>
      )}
    </>
  );
  // The agent's reply reads across the column as a transcript; only the person's messages are bubbles.
  if (fromAgent)
    return (
      <li
        className='group/message relative flex min-w-0 max-w-full flex-col gap-1.5'
        data-chat-message={message.role}
        data-message-id={message.id}
        data-seq={segment?.seq ?? message.metadata?.seq}
        data-streaming={writing ? true : undefined}
        aria-busy={writing ? true : undefined}
      >
        <p className='flex min-w-0 items-center gap-1.5 text-xs'>
          <AgentAvatar name={name} size='sm' />
          <span
            className='min-w-0 truncate font-medium text-muted-foreground'
            title={name ?? undefined}
          >
            {name}
          </span>
          {/* Until its action row shows when it was sent (a reply at work), the header says how recent it is. */}
          {at && !(actions && !editor) ? (
            <>
              <span aria-hidden='true' className='text-muted-foreground'>
                ·
              </span>
              <Time at={at} className='shrink-0 whitespace-nowrap' />
            </>
          ) : null}
        </p>
        {/* Without a bubble's padding, a list's markers (a two-digit "10.") need room inside the column. */}
        <div
          className='flex min-w-0 max-w-full flex-col gap-2 text-sm wrap-anywhere [&_ol]:pl-2 [&_table]:wrap-normal [&_ul]:pl-1'
          data-chat-body='agent'
        >
          {editor}
          {content}
          {cursor}
        </div>
        {footer}
        {actions && !editor ? actionRow(false) : null}
        {turnPart ? <TurnFooter turn={turnPart.data} /> : null}
      </li>
    );
  return (
    <li
      className='group/message relative flex min-w-0 max-w-full justify-end gap-2'
      data-chat-message={message.role}
      data-message-id={message.id}
      data-seq={segment?.seq ?? message.metadata?.seq}
    >
      <div
        className={cn(
          'flex min-w-0 flex-col',
          editor
            ? 'w-[21.5rem] max-w-[92%] items-end'
            : 'max-w-[85%] items-end',
        )}
      >
        <span className='sr-only'>{t('chat.you')}</span>
        <div
          className={cn(
            'max-w-full min-w-0 space-y-1 text-sm wrap-anywhere [&_table]:wrap-normal',
            editor
              ? 'w-full'
              : 'overflow-x-auto rounded-lg bg-primary/10 px-3 py-2',
          )}
          data-chat-body='person'
        >
          {editor}
          {content}
        </div>
        {message.metadata?.context ? (
          <SentContext context={message.metadata.context} />
        ) : null}
        {!readOnly && message.metadata?.queue ? (
          <QueueState message={message} working={working} />
        ) : null}
        {footer}
        {actionRow(true)}
      </div>
    </li>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const MessageItem: ComponentType<MessageItemProps> = replaceable(
  'MessageItem',
  DefaultMessageItem,
);

export interface PendingItemProps {
  readonly message: PendingMessage;
  readonly onRetry: () => void;
  readonly onDiscard: () => void;
  readonly onContinue?: () => void;
  readonly onCheck?: () => void;
}

/** A message the server has not confirmed: "sending", or "not sent" with a retry. */
export function PendingItem({
  message,
  onRetry,
  onDiscard,
  onContinue,
  onCheck,
}: PendingItemProps): ReactElement {
  const { t } = useChatTranslation();
  const failed = message.status === 'failed';
  return (
    <li
      className='flex justify-end'
      data-chat-message='pending'
      data-status={message.status}
      aria-busy={message.status === 'sending' ? true : undefined}
    >
      <div className='flex max-w-[85%] min-w-0 flex-col items-end'>
        <p className='mb-1 text-xs text-muted-foreground'>
          {failed ? (
            <span className='inline-flex items-center gap-1 text-destructive'>
              <AlertCircleIcon className='size-3.5' aria-hidden='true' />
              {t('chat.pending.failed')}
            </span>
          ) : message.status === 'unknown' ? (
            t('chat.connectionUnknown')
          ) : (
            t('chat.pending.sending')
          )}
        </p>
        {message.attachments?.length ? (
          <MessageAttachments
            attachments={message.attachments}
            className={cn(
              message.content.trim() && 'mb-1',
              !failed && 'opacity-70',
            )}
          />
        ) : null}
        {message.content.trim() ? (
          <div
            className={cn(
              'max-w-full min-w-0 rounded-lg bg-primary/10 px-3 py-2 text-sm',
              !failed && 'opacity-70',
            )}
          >
            <p className='whitespace-pre-wrap wrap-anywhere'>
              {message.content}
            </p>
          </div>
        ) : null}
        {message.status === 'unknown' ? (
          <div className='mt-1 flex flex-wrap gap-1'>
            <Button variant='outline' size='xs' onClick={onCheck}>
              {t('chat.refreshHistory')}
            </Button>
            {onContinue ? (
              <Button variant='outline' size='xs' onClick={onContinue}>
                {t('chat.allowAnother')}
              </Button>
            ) : null}
          </div>
        ) : null}
        {failed && message.attachmentsGone ? (
          <p role='alert' className='mt-1 text-xs text-destructive'>
            {t('chat.pending.attachmentsGone')}
          </p>
        ) : null}
        {failed ? (
          <div className='mt-1 flex gap-1'>
            <Button variant='ghost' size='xs' onClick={onDiscard}>
              {t('chat.pending.discard')}
            </Button>
            <Button variant='outline' size='xs' onClick={onRetry}>
              <RotateCcwIcon data-icon='inline-start' />
              {t('chat.pending.retry')}
            </Button>
          </div>
        ) : null}
      </div>
    </li>
  );
}
