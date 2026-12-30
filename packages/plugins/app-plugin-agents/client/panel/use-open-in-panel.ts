import { useContext, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import {
  AgentsOptionsContext,
  PageDraftStoreContext,
  sidePanelTarget,
  useChatPageTracking,
  type ChatPanelValue,
} from '../chat.js';
import { DraftSurface } from '../chat/page-draft.js';

function subscribeNothing(): () => void {
  return () => {};
}

export interface OpenInPanel {
  /** The page's message box, for `CapturingPageDraftContext` around its conversation. */
  readonly surface: DraftSurface | null;
  /** A message is on its way and cannot move yet. */
  readonly blocked: boolean;
  readonly open: (conversationId: string) => void;
}

/** "Open in side panel" from a full page: the conversation moves to the panel with its unsent message. */
export function useOpenInPanel(panel: ChatPanelValue): OpenInPanel {
  const store = useContext(PageDraftStoreContext);
  // oxlint-disable-next-line react/hook-use-state -- One for this visit to the page.
  const [surface] = useState(() =>
    store ? new DraftSurface(store, 'page') : null,
  );
  const blocked = useSyncExternalStore(
    surface?.subscribe ?? subscribeNothing,
    () => surface?.sending ?? false,
  );
  const tracking = useChatPageTracking();
  const navigate = useNavigate();
  const { chatPath } = useContext(AgentsOptionsContext);
  const open = (conversationId: string): void => {
    if (surface) {
      const draft = surface.read(conversationId, 'peek');
      if (!draft) return;
      // The panel may still hold a message of its own for this conversation: an empty box does not replace it.
      const held = panel.conversationId === conversationId;
      if (!held || draft.text.trim() || draft.files.length > 0) {
        if (!surface.move('panel', conversationId)) return;
        if (held) panel.selectConversation(null);
      }
    }
    // The panel shows once this page has left, at a location outside the chat pages.
    panel.openChat({ conversationId, view: 'chat' });
    panel.setMode('docked');
    void navigate(sidePanelTarget(tracking?.returnTo(), chatPath));
  };
  return { surface, blocked, open };
}
