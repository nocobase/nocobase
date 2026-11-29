import { createContext, type Context } from 'react';

export interface FailureActions {
  /** The message whose failure the actions are for: the latest one. */
  readonly messageId: string | null;
  readonly onResend?: () => void;
  /** Where a manager of model services checks them; absent for anyone else. */
  readonly servicesHref?: string;
}

export const FailureActionsContext: Context<FailureActions> =
  createContext<FailureActions>({ messageId: null });
