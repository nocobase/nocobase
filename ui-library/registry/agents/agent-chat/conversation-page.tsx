import { usePageBreadcrumb } from '@nocobase/app-client';
import { ShareConversation } from './share-conversation.js';
import { ConversationHeader } from './conversation-header.js';
/**
 * One conversation as a page of its own, for an application that gives it a route (for example, `/chat/:conversationId`,
 * where a conversation started from the home page lands). It is the panel's conversation view in its page form: the
 * messages centred at a readable width, the composer under them, and a header with the title (click to rename), the
 * agent with its availability and the conversation's mode, then new conversation, history, "Open in side panel" and a
 * menu (archive).
 *
 * The page puts its own value over the panel's (`ChatPanelScope`), so the view, the composer and the application's
 * extensions work here unchanged: selecting another conversation moves to its page, a new
 * conversation goes to `newConversationPath` (the application's place to start one), and nothing pinned to the panel
 * or drafted for it lands here. While the page shows, the panel stays closed (`ChatPageTracking.enter`), so the same
 * conversation is never shown twice with two composers; "Open in side panel" opens it there and goes back to where the
 * person was before the chat pages, or to the home page.
 *
 * It needs `ChatProvider` with `conversationPath` above it.
 */
import {
  AgentsOptionsContext,
  CHAT_MOBILE_QUERY,
  CHAT_PANEL_ATTRIBUTE,
  CapturingPageDraftContext,
  ChatPanelScope,
  useChatPages,
  useChatPageTracking,
  useChatPanel,
  useConversation,
  useConversationActions,
  type ChatPanelValue,
} from '@nocobase/app-plugin-agents/client/chat';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  HistoryIcon,
  MoreHorizontalIcon,
  Share2Icon,
  PanelRightIcon,
  PlusIcon,
} from 'lucide-react';
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useNavigate } from 'react-router';

import { Button } from '#components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { cn } from 'cn';

import { AgentLine } from './agent-status.js';
import { useChatTranslation } from './chat-i18n.js';
import { ConversationView, PAGE_COLUMN } from './conversation-view.js';
import { ChatHistoryDialog } from './history-list.js';
import { ConversationTitle } from './panel-header.js';
import { useMediaQuery } from './use-media-query.js';
import { useOpenInPanel } from './use-open-in-panel.js';

function noop(): void {}

/** Only where a pointer can aim: on a phone, focusing the box on arrival would raise the keyboard over the reply. */
function finePointer(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: fine)').matches
  );
}

export interface ChatConversationPageProps {
  readonly conversationId: string;
  /** Where a new conversation starts (for example, its home page, whose composer picks the agent). */
  readonly newConversationPath: string;
}

export function ChatConversationPage({
  conversationId,
  newConversationPath,
}: ChatConversationPageProps): ReactElement {
  const outer = useChatPanel();
  const tracking = useChatPageTracking();
  const navigate = useNavigate();
  const pathOf = outer.conversationPath;
  const { chatPath } = useContext(AgentsOptionsContext);
  // Back from a shared snapshot: the conversation list, or the home page where the application has none.
  const { list: hasList } = useChatPages(chatPath);

  const focusRef = useRef<(() => void) | null>(null);
  const registerComposer = useCallback((focus: () => void) => {
    focusRef.current = focus;
    if (finePointer()) focus();
    return () => {
      if (focusRef.current === focus) focusRef.current = null;
    };
  }, []);
  const focusComposer = useCallback(() => focusRef.current?.(), []);
  // The panel stays closed while the page shows; the Agent button and ⌘J / Ctrl+J come to this composer, and are
  // disabled on a shared conversation's snapshot, which has none.
  const readOnly = Boolean(
    useConversation(conversationId, { passive: true }).data?.snapshot,
  );
  useEffect(() => tracking?.enter(), [tracking]);
  useEffect(() => {
    tracking?.composer({ focus: focusComposer, readOnly });
  }, [tracking, focusComposer, readOnly]);
  useEffect(() => () => tracking?.composer(null), [tracking]);

  const select = useCallback(
    (id: string | null) => {
      if (id === null) void navigate(newConversationPath);
      else if (id !== conversationId && pathOf) void navigate(pathOf(id));
    },
    [navigate, newConversationPath, conversationId, pathOf],
  );

  const scoped = useMemo<ChatPanelValue>(
    () => ({
      ...outer,
      open: true,
      mode: 'docked',
      view: 'chat',
      conversationId,
      newAgentId: null,
      setMode: noop,
      setView: noop,
      selectConversation: select,
      pinned: [],
      clearPinned: noop,
      draft: null,
      emptyIntroHidden: false,
      composerRevision: 0,
      source: 'panel',
      resetSource: noop,
      registerComposer,
      focusComposer,
    }),
    [outer, conversationId, select, registerComposer, focusComposer],
  );

  const openInPanel = useOpenInPanel(outer);

  return (
    <ChatPanelScope value={scoped}>
      <div
        className='flex h-full min-h-0 flex-col'
        {...{ [CHAT_PANEL_ATTRIBUTE]: '' }}
        data-testid='chat-page'
        data-conversation={conversationId}
      >
        <PageBar
          conversationId={conversationId}
          onNew={() => select(null)}
          onList={() => void navigate(hasList ? chatPath : '/')}
          onOpen={select}
          onDock={() => openInPanel.open(conversationId)}
          dockBlocked={openInPanel.blocked}
        />
        <CapturingPageDraftContext.Provider value={openInPanel.surface}>
          <ConversationView
            conversationId={conversationId}
            variant='page'
            className='flex-1'
          />
        </CapturingPageDraftContext.Provider>
      </div>
    </ChatPanelScope>
  );
}

function PageBar({
  conversationId,
  onNew,
  onList,
  onOpen,
  onDock,
  dockBlocked,
}: {
  readonly conversationId: string;
  readonly onNew: () => void;
  /** Back from a shared conversation's snapshot: the person's conversation list. */
  readonly onList: () => void;
  readonly onOpen: (conversationId: string) => void;
  readonly onDock: () => void;
  readonly dockBlocked: boolean;
}): ReactElement {
  const { t } = useChatTranslation();
  const detail = useConversation(conversationId);
  const conversation = detail.data ?? null;
  const actions = useConversationActions();
  const mobile = useMediaQuery(CHAT_MOBILE_QUERY);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const shown = conversation
    ? conversation.title?.trim() || t('chat.untitled')
    : '';
  // The page's own trail: the conversation's title, once it has loaded.
  usePageBreadcrumb(conversation ? [{ label: shown }] : null);

  if (conversation?.snapshot)
    return (
      <ConversationHeader title={shown} onBack={onList} onClose={undefined} />
    );
  return (
    // The header lines up with the messages' column, as the title of what is under it.
    <header
      className={cn(PAGE_COLUMN, 'flex shrink-0 items-center gap-1 pt-4 pb-1')}
    >
      <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <ConversationTitle
          conversation={conversation}
          shown={shown}
          level={1}
          className='text-base font-semibold'
        />
        {conversation ? (
          <AgentLine
            conversation={conversation}
            data-testid='chat-page-agent'
          />
        ) : null}
      </div>
      <Button
        variant='ghost'
        size='icon'
        aria-label={t('chat.newConversation')}
        title={t('chat.newConversation')}
        onClick={onNew}
        data-testid='chat-page-new'
      >
        <PlusIcon />
      </Button>
      <Button
        variant='ghost'
        size='icon'
        aria-label={t('chat.history.title')}
        title={t('chat.history.title')}
        onClick={() => setHistoryOpen(true)}
        data-testid='chat-page-history'
      >
        <HistoryIcon />
      </Button>
      {mobile ? null : (
        <Button
          variant='ghost'
          size='icon'
          aria-label={t('chat.openInPanel')}
          title={t(
            dockBlocked ? 'chat.openInPanelSending' : 'chat.openInPanel',
          )}
          disabled={dockBlocked}
          onClick={onDock}
          data-testid='chat-page-dock'
        >
          <PanelRightIcon />
        </Button>
      )}
      {conversation ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant='ghost' size='icon' aria-label={t('chat.more')} />
            }
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-auto min-w-40'>
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => setSharing(true)}>
                <Share2Icon />
                {t('chat.sharing.share')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  const archiving = !conversation.archivedAt;
                  actions.archive.mutate({
                    id: conversation.id,
                    archived: archiving,
                  });
                  // An archived conversation leaves for a new one; a restored one stays open.
                  if (archiving) onNew();
                }}
              >
                {conversation.archivedAt ? (
                  <ArchiveRestoreIcon />
                ) : (
                  <ArchiveIcon />
                )}
                {t(conversation.archivedAt ? 'chat.unarchive' : 'chat.archive')}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      {conversation && (
        <ShareConversation
          conversationId={conversation.id}
          open={sharing}
          onOpenChange={setSharing}
        />
      )}
      <ChatHistoryDialog
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        activeId={conversationId}
        onOpen={onOpen}
      />
    </header>
  );
}
