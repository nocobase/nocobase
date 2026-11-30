/**
 * The card a tool call shows when no renderer is registered for it (`agents.toolRenderers.add`): its name, input and
 * output, and, while it waits for the person, the confirmation. Both are replaceable (`ToolCard`, `ConfirmationCard`).
 */
import { CheckIcon, CircleHelpIcon, XIcon } from 'lucide-react';
import type { ComponentType, ReactElement } from 'react';

import type {
  AIToolPart,
  AIToolRendererContext,
  AIToolRendererProps,
  AppUIMessage,
} from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import { replaceable } from '@nocobase/app-plugin-agents/client/chat';
import { useChatTranslation } from './chat-i18n.js';

export interface ConfirmationCardProps {
  readonly toolName: string;
  readonly part: Readonly<AIToolPart>;
  readonly message: Readonly<AppUIMessage>;
  /** Approve or deny the call (`respond`), and whether that is possible now. */
  readonly approval: AIToolRendererContext['approval'];
}

/** What a tool call waiting for the person asks, as a card headed "Needs your decision": approve or deny, nothing else. */
export function DefaultConfirmationCard({
  approval,
}: ConfirmationCardProps): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div
      className='flex flex-col gap-2 rounded-lg border border-[var(--status-warning,var(--border))]/40 bg-[var(--status-warning-background,var(--muted))]/40 p-3'
      data-chat-part='confirmation'
    >
      <p className='flex items-center gap-2 font-medium text-[var(--status-warning,var(--foreground))]'>
        <CircleHelpIcon className='size-4 shrink-0' aria-hidden='true' />
        {t('chat.panel.decide.title')}
      </p>
      <p className='text-foreground'>{t('chat.approval.request')}</p>
      <div className='flex flex-wrap items-center gap-2'>
        <Button
          size='sm'
          disabled={approval.disabled}
          onClick={() => void approval.respond(true)}
        >
          <CheckIcon data-icon='inline-start' />
          {t('chat.approval.approve')}
        </Button>
        <Button
          size='sm'
          variant='outline'
          disabled={approval.disabled}
          onClick={() => void approval.respond(false)}
        >
          <XIcon data-icon='inline-start' />
          {t('chat.approval.deny')}
        </Button>
        <span className='text-xs text-muted-foreground'>
          {t('chat.panel.decide.hint')}
        </span>
      </div>
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const ConfirmationCard: ComponentType<ConfirmationCardProps> =
  replaceable('ConfirmationCard', DefaultConfirmationCard);

/** The props of a registered tool renderer. */
export type ToolCardProps = AIToolRendererProps;

/** A tool call with no renderer of its own: name, input, output or error, and the confirmation while it waits. */
export function DefaultToolCard({
  toolName,
  part,
  message,
  context,
}: ToolCardProps): ReactElement {
  const { t } = useChatTranslation();
  return (
    <div
      className='my-1 space-y-2 rounded-md border bg-background/60 p-3 text-sm'
      data-chat-part='tool'
      data-tool-call={part.toolCallId}
    >
      <p className='font-medium'>{toolName}</p>
      {part.input !== undefined ? (
        <pre className='overflow-auto whitespace-pre-wrap text-xs'>
          {JSON.stringify(part.input, null, 2)}
        </pre>
      ) : null}
      {part.state === 'approval-requested' ? (
        <ConfirmationCard
          toolName={toolName}
          part={part}
          message={message}
          approval={context.approval}
        />
      ) : null}
      {part.state === 'output-available' ? (
        <pre className='overflow-auto whitespace-pre-wrap text-xs'>
          {JSON.stringify(part.output, null, 2)}
        </pre>
      ) : null}
      {part.state === 'output-denied' ? (
        <p>{t('chat.approval.denied')}</p>
      ) : null}
      {part.state === 'output-error' ? (
        <p role='alert'>{part.errorText}</p>
      ) : null}
    </div>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const ToolCard: ComponentType<ToolCardProps> = replaceable(
  'ToolCard',
  DefaultToolCard,
);
