import {
  useCallback,
  useEffect,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useLocation, useSearchParams } from 'react-router';
import {
  AgentsOptionsContext,
  CHAT_MOBILE_QUERY,
  CapturingPageDraftContext,
  ChatPanelScope,
  PageDraftStoreContext,
  RestoredPageDraftContext,
  useChatPageTracking,
  useChatPanel,
  useConversation,
  type ChatPanelValue,
} from '../../chat.js';
import { ConversationView } from '../../panel/conversation-view.js';
import { useMediaQuery } from '../../panel/use-media-query.js';
import { useOpenInPanel } from '../../panel/use-open-in-panel.js';
import { ChatWorkspace } from '../../panel/workspace.js';
import type { WorkspaceLayout } from '../../panel/workspace-layout.js';
import type { ReactNode } from 'react';
import { Skeleton } from '../../components/ui/skeleton.js';
import { useDefaultConversation } from './default-conversation.js';

/**
 * The full-page conversations workspace at the chat path: the list, the conversation (`?conversation=<id>`, or
 * `?draft=1` for a new one) and its details, including draft handoffs from the panel. `/chat/:conversationId` leads
 * here too. Where the list and the conversation show side by side, an address that names neither opens one: the latest
 * that needs the viewer, else the latest, else a new one. While it shows, the panel stays closed and the Agent button and ⌘J / Ctrl+J focus its composer; "Open in
 * side panel" moves the conversation to the panel and goes back to where the person was before.
 */
export function ConversationWorkspace({
  heading,
}: {
  readonly heading: ReactNode;
}): ReactElement {
  const panel = useChatPanel();
  const tracking = useChatPageTracking();
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const { chatPath } = useContext(AgentsOptionsContext);
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const [query, setQuery] = useSearchParams();
  const id = query.get('conversation');
  const detail = useConversation(id, { passive: true }).data;
  // The trail names the open conversation under the list; the route's own trail shows the list alone.
  usePageBreadcrumb(
    id
      ? [
          { label: t('myConversations'), to: chatPath },
          {
            label:
              detail === undefined
                ? '…'
                : detail.title?.trim() || t('chat.untitled'),
          },
        ]
      : null,
  );
  const store = useContext(PageDraftStoreContext);
  const location = useLocation();
  const state: unknown = location.state;
  const transferKey =
    state && typeof state === 'object' && 'agentDraft' in state
      ? state.agentDraft
      : null;
  const [handoff, setHandoff] = useState(() => {
    const pending = store?.pending;
    return pending && pending.key === transferKey && pending.draft.id === id
      ? pending
      : null;
  });
  useEffect(() => {
    if (handoff) store?.release(handoff.key);
  }, [store, handoff]);
  const restored =
    handoff && transferKey === handoff.key && handoff.draft.id === id
      ? handoff.draft
      : null;
  const [agentId, setAgentId] = useState<string | null>(
    restored?.agent ?? null,
  );
  const [revision, setRevision] = useState(0);
  const focusRef = useRef<(() => void) | null>(null);
  // The Agent button asked for the composer before it was shown: it takes the focus once it is.
  const focusWantedRef = useRef(false);
  const registerComposer = useCallback((callback: () => void) => {
    focusRef.current = callback;
    if (focusWantedRef.current) {
      focusWantedRef.current = false;
      callback();
    }
    return () => {
      if (focusRef.current === callback) focusRef.current = null;
    };
  }, []);
  const focusComposer = useCallback(() => focusRef.current?.(), []);
  // The list alone: a narrow workspace (by its own measured width, as it lays itself out) at the chat path. Wider,
  // the conversation's composer shows beside the list, and the button only focuses it.
  const [layout, setLayout] = useState<WorkspaceLayout | null>(null);
  const unnamed = !id && !query.has('draft');
  const listOnly = layout === 'narrow' && unnamed;
  const listOnlyRef = useRef(listOnly);
  const setQueryRef = useRef(setQuery);
  useLayoutEffect(() => {
    listOnlyRef.current = listOnly;
    setQueryRef.current = setQuery;
  });
  useEffect(() => {
    if (listOnly || !focusWantedRef.current || !focusRef.current) return;
    focusWantedRef.current = false;
    focusRef.current();
  }, [listOnly]);
  const fallback = useDefaultConversation(
    unnamed && layout !== null && layout !== 'narrow',
  );
  const choosing = unnamed && layout !== 'narrow' && fallback !== null;
  const fallbackId = fallback?.id;
  useEffect(() => {
    if (!choosing || fallbackId === undefined) return;
    // In place of the bare address, so Back leaves the page.
    setQueryRef.current(
      fallbackId ? { conversation: fallbackId } : { draft: '1' },
      { replace: true },
    );
  }, [choosing, fallbackId, query]);
  // The Agent button and ⌘J / Ctrl+J: the composer, opening a new conversation first when only the list shows.
  const bringComposer = useCallback(() => {
    if (!listOnlyRef.current) {
      focusRef.current?.();
      return;
    }
    focusWantedRef.current = true;
    setQueryRef.current({ draft: '1' });
  }, []);
  // A shared conversation's snapshot has no composer: the Agent button is disabled meanwhile.
  const readOnly = Boolean(detail?.snapshot);
  // The panel stays closed while the page shows.
  useEffect(() => tracking?.enter(), [tracking]);
  useEffect(() => {
    tracking?.composer({ focus: bringComposer, readOnly });
  }, [tracking, bringComposer, readOnly]);
  useEffect(() => () => tracking?.composer(null), [tracking]);
  const openInPanel = useOpenInPanel(panel);
  // The conversation last shown, still the same one after going back to the list: opening it again keeps its message.
  const [lastId, setLastId] = useState(id);
  if (!unnamed && lastId !== id) setLastId(id);

  const select: ChatPanelValue['selectConversation'] = (
    next,
    agent,
    options,
  ) => {
    if (next === null && agent !== undefined) setAgentId(agent);
    if (!options?.preserveComposer && (next === null || next !== lastId)) {
      setHandoff(null);
      setRevision((value) => value + 1);
      if (!agent) setAgentId(null);
    }
    const params: Record<string, string> = next
      ? { conversation: next }
      : { draft: '1' };
    if (next !== id || (!next && !query.has('draft'))) {
      setQuery(params, { replace: Boolean(next && options?.preserveComposer) });
    }
  };
  return (
    <ChatPanelScope
      value={{
        ...panel,
        open: true,
        conversationId: id,
        newAgentId: agentId,
        selectConversation: select,
        pinned: [],
        draft: null,
        // A new conversation here always shows its introduction, whatever the panel was last opened with.
        emptyIntroHidden: false,
        composerRevision: revision,
        source: 'panel',
        registerComposer,
        focusComposer,
      }}
    >
      <RestoredPageDraftContext.Provider value={restored}>
        <ChatWorkspace
          list={{ heading }}
          conversationId={id}
          view={id || query.has('draft') ? 'conversation' : 'list'}
          onOpen={select}
          onNew={() => select(null)}
          onBack={() => setQuery({})}
          onDeleted={() => setQuery({})}
          onLayoutChange={setLayout}
          onOpenInPanel={phone ? undefined : openInPanel.open}
          openInPanelBlocked={openInPanel.blocked}
          storageKey={`agents:chat-workspace:${panel.memoryKey ?? ''}`}
          scope={({ children }) =>
            choosing ? (
              <div
                role='status'
                aria-label={t('chat.loading')}
                className='flex min-w-0 flex-1 flex-col gap-4 p-4'
              >
                <Skeleton className='h-8 w-1/3' />
                <Skeleton className='h-24' />
              </div>
            ) : (
              children
            )
          }
          renderBody={(conversationId) =>
            // Behind the list alone there is no conversation, rather than an empty new one.
            listOnly ? null : (
              <CapturingPageDraftContext.Provider value={openInPanel.surface}>
                <ConversationView
                  conversationId={conversationId}
                  variant='page'
                />
              </CapturingPageDraftContext.Provider>
            )
          }
        />
      </RestoredPageDraftContext.Provider>
    </ChatPanelScope>
  );
}
