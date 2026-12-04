/**
 * A tool call that needs the person, when no renderer is registered for it (`agents.toolRenderers.add`): never folded
 * into the reply's process, it stands where it was called. While it waits, an amber card says what it will run or
 * change and offers approve and deny; once decided, a one-line receipt says so, with the reason a denial gave. Both
 * the card and its buttons are replaceable (`ToolCard`, `ConfirmationCard`).
 */
import { AlertTriangleIcon, CheckIcon, XIcon } from 'lucide-react';
import type { ComponentType, ReactElement } from 'react';
import { useState } from 'react';

import {
  APPROVAL_REASON_MAX,
  useAIToolLookup,
  type AIToolPart,
  type AIToolRendererContext,
  type AIToolRendererProps,
  type AppUIMessage,
} from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import { Textarea } from '#components/ui/textarea';
import { cn } from 'cn';
import { replaceable } from '@nocobase/app-plugin-agents/client/chat';
import { useChatTranslation } from './chat-i18n.js';
import { ProcessGroup, TERMINAL } from './process-group.js';
import { approvalOf, outputText, stepOf, toolStep } from './process-steps.js';

export interface ConfirmationCardProps {
  readonly toolName: string;
  readonly part: Readonly<AIToolPart>;
  readonly message: Readonly<AppUIMessage>;
  /** Approve or deny the call (`respond`), and whether that is possible now. */
  readonly approval: AIToolRendererContext['approval'];
}

/** What a tool call waiting for the person asks: approve or deny. */
export function DefaultConfirmationCard({
  approval,
}: ConfirmationCardProps): ReactElement {
  const { t } = useChatTranslation();
  const [denying, setDenying] = useState(false);
  const [reason, setReason] = useState('');
  if (denying)
    return (
      <div className='space-y-2' data-chat-part='confirmation'>
        <label className='block text-xs'>
          {t('chat.approval.denyReason')}
          <Textarea
            className='mt-1'
            autoFocus
            rows={2}
            maxLength={APPROVAL_REASON_MAX}
            value={reason}
            disabled={approval.disabled}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <div className='flex flex-wrap gap-2'>
          <Button
            size='sm'
            variant='destructive'
            disabled={approval.disabled}
            onClick={() =>
              void approval.respond(false, reason.trim() || undefined)
            }
          >
            {t('chat.approval.confirmDeny')}
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={approval.pending}
            onClick={() => setDenying(false)}
          >
            {t('chat.approval.cancelDeny')}
          </Button>
        </div>
      </div>
    );
  return (
    <div className='flex flex-wrap gap-2' data-chat-part='confirmation'>
      <Button
        size='sm'
        disabled={approval.disabled}
        onClick={() => void approval.respond(true)}
      >
        {t('chat.approval.approve')}
      </Button>
      <Button
        size='sm'
        variant='outline'
        disabled={approval.disabled}
        onClick={() => setDenying(true)}
      >
        {t('chat.approval.deny')}
      </Button>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const ConfirmationCard: ComponentType<ConfirmationCardProps> =
  replaceable('ConfirmationCard', DefaultConfirmationCard);

/** The props of a registered tool renderer. */
export type ToolCardProps = AIToolRendererProps;

/** One line saying how the person decided on a call: "You approved · git push …", "You denied · … · Reason: …". */
export function ApprovalReceipt({
  approved,
  subject,
  reason,
}: {
  readonly approved: boolean;
  readonly subject: string | null;
  readonly reason?: string;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <p
      className='flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground'
      data-chat-part='approval-receipt'
      data-approved={approved ? 'true' : 'false'}
    >
      {approved ? (
        <CheckIcon
          aria-hidden='true'
          className='size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400'
        />
      ) : (
        <XIcon aria-hidden='true' className='size-3.5 shrink-0' />
      )}
      <span className='shrink-0'>
        {t(approved ? 'chat.review.approved' : 'chat.review.denied')}
      </span>
      {subject ? (
        <>
          <span aria-hidden='true'>·</span>
          <code className='min-w-0 truncate font-mono text-[11px]'>
            {subject}
          </code>
        </>
      ) : null}
      {reason ? (
        <>
          <span aria-hidden='true'>·</span>
          <span className='min-w-0 wrap-anywhere'>
            {t('chat.review.reason', { reason })}
          </span>
        </>
      ) : null}
    </p>
  );
}

/**
 * A tool call with no renderer of its own that needs the person: the amber card while it waits for approval, the
 * receipt once decided. Any other state reads as the step it is.
 */
export function DefaultToolCard({
  toolName,
  part,
  message,
  context,
}: ToolCardProps): ReactElement {
  const { t } = useChatTranslation();
  const lookup = useAIToolLookup()(toolName);
  const display =
    lookup.label || lookup.summary
      ? {
          ...(lookup.label ? { label: lookup.label } : {}),
          ...(lookup.summary ? { summary: lookup.summary } : {}),
        }
      : undefined;
  const step = toolStep(part, display);
  const name = step.label ?? toolName;
  if (part.state === 'approval-requested') {
    const input = (part.input ?? {}) as Record<string, unknown>;
    const why = [input.description, input.reason, input.justification].find(
      (value): value is string => typeof value === 'string' && !!value.trim(),
    );
    const action =
      step.kind === 'execute' || step.kind === 'edit' || step.kind === 'read'
        ? t(`chat.review.actions.${step.kind}`)
        : t('chat.review.actions.other', { tool: name });
    const shown =
      step.kind === 'execute'
        ? `$ ${step.subject ?? ''}`
        : step.generic
          ? outputText(part.input)
          : step.subject;
    return (
      <div
        className='rounded-lg border border-amber-300 bg-amber-50/70 px-3 py-2.5 text-sm dark:border-amber-800/70 dark:bg-amber-950/30'
        data-chat-part='tool'
        data-tool-call={part.toolCallId}
        data-tool-state={part.state}
      >
        <p className='flex min-w-0 items-center gap-1.5 font-medium text-amber-800 dark:text-amber-300'>
          <AlertTriangleIcon aria-hidden='true' className='size-4 shrink-0' />
          <span className='min-w-0'>
            {t('chat.review.waiting', { action })}
          </span>
        </p>
        {step.generic ? (
          <p className='mt-1.5 font-mono text-xs'>{toolName}</p>
        ) : null}
        {shown?.trim() ? (
          <pre
            className={cn(
              'mt-1.5 max-h-40 overflow-auto rounded-md px-2.5 py-1.5 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap',
              TERMINAL,
            )}
          >
            {shown}
          </pre>
        ) : null}
        {why ? (
          <p className='mt-1.5 text-xs text-muted-foreground'>{why}</p>
        ) : null}
        <div className='mt-2'>
          <ConfirmationCard
            toolName={toolName}
            part={part}
            message={message}
            approval={context.approval}
          />
        </div>
      </div>
    );
  }
  const decision = approvalOf(part);
  if (decision && !decision.approved)
    return (
      <div data-chat-part='tool' data-tool-call={part.toolCallId}>
        <ApprovalReceipt
          approved={false}
          subject={null}
          {...(decision.reason ? { reason: decision.reason } : {})}
        />
      </div>
    );
  return (
    <div data-chat-part='tool' data-tool-call={part.toolCallId}>
      {decision ? (
        <ApprovalReceipt approved subject={step.subject ?? name} />
      ) : null}
      <ProcessGroup
        steps={[stepOf(part, part.toolCallId, context.streaming, display)]}
        live={context.streaming}
      />
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const ToolCard: ComponentType<ToolCardProps> = replaceable(
  'ToolCard',
  DefaultToolCard,
);
