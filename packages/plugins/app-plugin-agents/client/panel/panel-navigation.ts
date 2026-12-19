import { createContext, useContext, type Context } from 'react';

export interface PanelNavigationValue {
  /** Whether the conversation was opened from the panel's history list (mobile nested drawer layer). */
  readonly stacked: boolean;
  /** Opens a conversation from the history list, pushing the nested drawer layer on mobile. */
  readonly openFromHistory: (conversationId: string) => void;
  /** Starts a new conversation from the history list, pushing the nested drawer layer on mobile. */
  readonly openNewFromHistory: () => void;
  /** Leaves the history list back to the active conversation without pushing a stacked layer. */
  readonly returnToConversation: () => void;
  /** Returns from a stacked conversation back to the history list. */
  readonly returnToHistory: () => void;
  /** Clears stacked navigation state once the panel finishes closing. */
  readonly reset: () => void;
}

export const PanelNavigationContext: Context<PanelNavigationValue | null> =
  createContext<PanelNavigationValue | null>(null);

export function usePanelNavigation(): PanelNavigationValue | null {
  return useContext(PanelNavigationContext);
}
