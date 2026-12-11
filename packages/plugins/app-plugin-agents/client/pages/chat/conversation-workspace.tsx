import {
  useCallback,
  useEffect,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  PageDraftStoreContext,
  RestoredPageDraftContext,
} from '../../chat/page-draft.js';
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  AgentsOptionsContext,
  CHAT_MOBILE_QUERY,
  ChatPanelScope,
  sidePanelTarget,
  useChatPageTracking,
  useChatPanel,
  useConversation,
  type ChatPanelValue,
} from '../../chat.js';
import { ConversationView } from '../../panel/conversation-view.js';
import { useMediaQuery } from '../../panel/use-media-query.js';
import {
  ChatWorkspace,
  type ChatWorkspaceProps,
} from '../../panel/workspace.js';
import type { WorkspaceLayout } from '../../panel/workspace-layout.js';
import { useChatMode } from '../../panel/chat-mode.js';
import { ModeSwitch } from '../../panel/panel-header.js';
import type { ConversationMode } from '../../../shared/conversations.js';
import type { ReactNode } from 'react';

/**
 * The full-page conversations workspace at the chat path: the list, the conversation (`?conversation=<id>`, or
 * `?draft=1` for a new one) and its details, including draft handoffs from the panel. `/chat/:conversationId` leads
 * here too. While it shows, the panel stays closed and the Agent button and ⌘J / Ctrl+J focus its composer; "Open in
 * side panel" moves the conversation to the panel and goes back to where the person was before.
 */
export function ConversationWorkspace({
  heading,
}: {
  readonly heading: ReactNode;
}): ReactElement {
  const panel = useChatPanel();
  const tracking = useChatPageTracking();
  const navigate = useNavigate();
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
  // The kind of agent the panel was switched to comes along with its draft.
  const [agentMode, setAgentMode] = useState<ConversationMode | null>(
    restored?.agentMode ?? null,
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
  const listOnly = layout === 'narrow' && !id && !query.has('draft');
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
  const dock = (conversationId: string): void => {
    // The panel shows once this page has left, at a location outside the chat pages.
    panel.openChat({ conversationId, view: 'chat' });
    panel.setMode('docked');
    void navigate(sidePanelTarget(tracking?.returnTo(), chatPath));
  };

  const select: ChatPanelValue['selectConversation'] = (
    next,
    agent,
    options,
  ) => {
    if (next === null && agent !== undefined) setAgentId(agent);
    if (!options?.preserveComposer) {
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
        agentMode,
        setAgentMode,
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
        <ScopedWorkspace
          heading={heading}
          conversationId={id}
          view={id || query.has('draft') ? 'conversation' : 'list'}
          onOpen={select}
          onNew={() => select(null)}
          onBack={() => setQuery({})}
          onDeleted={() => setQuery({})}
          onLayoutChange={setLayout}
          onOpenInPanel={phone ? undefined : dock}
          storageKey={`agents:chat-workspace:${panel.memoryKey ?? ''}`}
          renderBody={(conversationId) => (
            <ConversationView conversationId={conversationId} variant='page' />
          )}
        />
      </RestoredPageDraftContext.Provider>
    </ChatPanelScope>
  );
}

/**
 * The workspace under the page's own panel value: with both Chat Agents and Coding Agents configured, the list shows
 * one kind's conversations with the switch between them above, as the panel does.
 */
function ScopedWorkspace({
  heading,
  ...props
}: Omit<ChatWorkspaceProps, 'list'> & {
  readonly heading: ReactNode;
}): ReactElement {
  const chatMode = useChatMode();
  return (
    <ChatWorkspace
      {...props}
      list={{
        heading: chatMode.switchable ? (
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <div className='min-w-0 flex-1'>{heading}</div>
            <ModeSwitch />
          </div>
        ) : (
          heading
        ),
        mode: chatMode.switchable ? chatMode.mode : null,
      }}
    />
  );
}
