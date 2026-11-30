import { createContext, type Context } from 'react';

export interface FailureActions {
  /** The message whose failure the actions are for: the latest one. */
  readonly messageId: string | null;
  readonly onResend?: () => void;
  /** Starts a new conversation with the failed message in the composer, to send to another agent. */
  readonly onSwitchAgent?: () => void;
  /** Where a manager of model services checks them; the card shows it to such a manager only. */
  readonly servicesHref?: string;
}

export const FailureActionsContext: Context<FailureActions> =
  createContext<FailureActions>({ messageId: null });
