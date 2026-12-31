import { useContext, useMemo, useState, type ReactElement } from 'react';
import {
  CapturingPageDraftContext,
  PageDraftStoreContext,
  useChatPanel,
} from '@nocobase/app-plugin-agents/client/chat';
import { ConversationPanelFrame } from './panel-frame.js';
import {
  PanelNavigationContext,
  type PanelNavigationValue,
} from './panel-navigation.js';
import { ConversationPanelBody } from './panel-body.js';
import { ConversationView } from './conversation-view.js';
import { HistoryList } from './history-list.js';
import { PanelHeader, PanelHistoryHeader } from './panel-header.js';
import { useChatTranslation } from './chat-i18n.js';

export interface ChatPanelProps {
  /** The docked panel's width in pixels; 420 by default. Below `md` the panel fills the screen. */
  readonly width?: number;
}

/**
 * The agents' side panel: render it as a sibling of `<main>` inside a `relative flex` row, where it docks beside the
 * content (which narrows); below `md` it is a full-screen dialog. It has no association data, controller or service
 * registration requirement.
 */
export function ChatPanel({ width }: ChatPanelProps = {}): ReactElement | null {
  const store = useContext(PageDraftStoreContext);
  const panel = useChatPanel();
  const { t } = useChatTranslation();
  const { selectConversation, focusComposer, setView } = panel;
  const [stacked, setStacked] = useState(false);
  const [wasOpen, setWasOpen] = useState(panel.open);
  if (panel.open !== wasOpen) {
    setWasOpen(panel.open);
    if (panel.open) setStacked(false);
  }
  const navigation = useMemo<PanelNavigationValue>(
    () => ({
      stacked,
      openFromHistory: (conversationId) => {
        setStacked(true);
        selectConversation(conversationId);
      },
      openNewFromHistory: () => {
        setStacked(true);
        selectConversation(null);
        focusComposer();
      },
      returnToConversation: () => {
        setStacked(false);
        setView('chat');
      },
      returnToHistory: () => {
        setView('history');
      },
      reset: () => {
        setStacked(false);
      },
    }),
    [stacked, selectConversation, focusComposer, setView],
  );
  if (!panel.available) return null;
  return (
    <PanelNavigationContext.Provider value={navigation}>
      <ConversationPanelFrame
        title={t('chat.title')}
        {...(width === undefined ? {} : { width })}
      >
        <ConversationPanelBody
          historyHeader={<PanelHistoryHeader />}
          history={
            <HistoryList
              activeId={panel.conversationId}
              onOpen={navigation.openFromHistory}
              onOpenPage={panel.openPage}
              header={null}
            />
          }
          conversation={
            <CapturingPageDraftContext.Provider value={store?.panel ?? null}>
              <PanelHeader />
              <ConversationView conversationId={panel.conversationId} />
            </CapturingPageDraftContext.Provider>
          }
        />
      </ConversationPanelFrame>
    </PanelNavigationContext.Provider>
  );
}
