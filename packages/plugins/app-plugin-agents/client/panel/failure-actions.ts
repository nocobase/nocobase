/**
 * What the failure card of a conversation's last answer may do, given by the conversation it shows in: send the
 * person's last message again, or start a new conversation with it so another agent can answer. Left out, the card
 * only says what happened.
 */
import { createContext, useContext, type Context } from 'react';

export interface FailureActions {
  /** The conversation's last answer, the only one whose card offers them. */
  readonly messageId?: string | undefined;
  readonly retry?: (() => void) | undefined;
  readonly switchAgent?: (() => void) | undefined;
}

export const FailureActionsContext: Context<FailureActions> =
  createContext<FailureActions>({});

export function useFailureActions(): FailureActions {
  return useContext(FailureActionsContext);
}

/** Whether a notice is an answer that failed at the model service, which the failure card shows. */
export function isAnswerFailure(data: {
  readonly type?: string;
  readonly title?: string;
  readonly params?: Readonly<Record<string, string>>;
}): boolean {
  return (
    data.type === 'failed' &&
    data.title === 'Interrupted' &&
    data.params?.fileInputReason === undefined
  );
}
