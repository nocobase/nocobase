import { useContext, useRef, useSyncExternalStore } from 'react';
import { overlayEntryDepth } from '@nocobase/app-client';
import { useLocation, useNavigate } from 'react-router';
import { ShareConversation } from './share-conversation.js';
import { useState, type ComponentType, type ReactElement } from 'react';
import {
  AgentsOptionsContext,
  PageDraftStoreContext,
  CHAT_MOBILE_QUERY,
  useChatPanel,
  useConversation,
  useConversationActions,
  useChatPages,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ConversationDetail } from '@nocobase/app-plugin-agents/shared/conversations';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  FullscreenIcon,
  PlusIcon,
  Share2Icon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { DropdownMenuItem } from '#components/ui/dropdown-menu';
import { Button } from '#components/ui/button';
import {
  ConversationHeader,
  ConversationHeading,
} from './conversation-header.js';
import { DeleteConversationDialog } from './delete-conversation.js';
import { usePanelNavigation } from './panel-navigation.js';
import { useMediaQuery } from './use-media-query.js';
import { useChatTranslation } from './chat-i18n.js';
import { replaceable } from '@nocobase/app-plugin-agents/client/chat';

/**
 * The panel's header over a conversation, on one row: its title, then the conversation list, a new conversation, the
 * full-page view, the panel's size, the conversation's menu and close; replaceable as `PanelHeader`. The
 * conversation's agent, model and thinking choices stay in the composer's toolbar, as on the full-page view.
 */
export type PanelHeaderProps = Record<string, never>;

function subscribeNothing(): () => void {
  return () => {};
}

/** The panel's default header. */
export function DefaultPanelHeader(): ReactElement {
  const panel = useChatPanel();
  const nav = usePanelNavigation();
  const conversation = useConversation(panel.conversationId, {
    passive: true,
  }).data;
  const actions = useConversationActions();
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const stacked = phone && Boolean(nav?.stacked);
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const store = useContext(PageDraftStoreContext);
  const { chatPath } = useContext(AgentsOptionsContext);
  // The draft opens the conversation list, which the application may have left out.
  const { list: hasChatList } = useChatPages(chatPath);
  const location = useLocation();
  const navigate = useNavigate();
  const openingRef = useRef(false);
  // A failure to move the draft belongs to the conversation it was tried from, and to this opening of the panel.
  const [openError, setOpenError] = useState<string | null>(null);
  const errorKey = `${panel.conversationId ?? ''}:${panel.open}`;
  const failed = openError === errorKey;
  // A message on its way cannot move to the full page: its button waits, disabled, until it is sent.
  const sending = useSyncExternalStore(
    store?.subscribe ?? subscribeNothing,
    () => store?.sending ?? false,
  );
  async function openSessions(): Promise<void> {
    if (!store || openingRef.current) return;
    openingRef.current = true;
    setOpenError(null);
    try {
      const context = await store.readers.context?.();
      const editor = store.readers.editor?.();
      if (editor === null) return;
      const key = store.save({
        id: panel.conversationId,
        agent: panel.newAgentId,
        model: null,
        thinking: undefined,
        search: false,
        ...store.readers.choices?.(),
        text: editor?.text ?? '',
        files: editor?.files ?? [],
        ...(editor?.uploaded ? { uploaded: editor.uploaded } : {}),
        ...(context ? { context } : {}),
      });
      const search = new URLSearchParams(
        panel.conversationId
          ? { conversation: panel.conversationId }
          : { draft: '1' },
      );
      if (phone && overlayEntryDepth(location.state) > 0) {
        // Replace the panel's overlay entry with the list before opening the conversation, so Back steps
        // conversation -> list -> the page underneath instead of skipping the list or hitting a stale overlay entry.
        void navigate(chatPath, { replace: true });
      }
      await navigate(
        { pathname: chatPath, search: search.toString() },
        { state: { agentDraft: key } },
      );
      // The draft moved with its uploads: the panel starts afresh without discarding them.
      panel.closeChat();
      panel.selectConversation(null);
    } catch {
      setOpenError(errorKey);
    } finally {
      openingRef.current = false;
    }
  }
  return (
    <>
      <ConversationHeader
        title={conversation?.title?.trim() || t('chat.newConversation')}
        onRename={
          conversation && !conversation.snapshot
            ? (title) => actions.rename.mutate({ id: conversation.id, title })
            : undefined
        }
        onBack={stacked ? nav?.returnToHistory : undefined}
        onHistory={stacked ? undefined : () => panel.setView('history')}
        onOpenPage={
          store
            ? hasChatList
              ? () => void openSessions()
              : undefined
            : conversation && !conversation.snapshot && panel.openPage
              ? () => panel.openPage?.(conversation.id)
              : undefined
        }
        openPageBlocked={Boolean(store) && sending}
        onNew={() => panel.selectConversation(null)}
        onExpand={
          // With the full-page view, the panel does not expand itself; one expanded by a link
          // (`?chatMode=expanded`) still offers Restore.
          !phone && (!store || panel.mode === 'expanded')
            ? () =>
                panel.setMode(panel.mode === 'expanded' ? 'docked' : 'expanded')
            : undefined
        }
        expanded={panel.mode === 'expanded'}
        onClose={panel.closeChat}
        menuItems={
          conversation && !conversation.snapshot ? (
            <>
              <DropdownMenuItem onClick={() => setSharing(true)}>
                <Share2Icon />
                {t('chat.sharing.share')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  actions.archive.mutate({
                    id: conversation.id,
                    archived: !conversation.archivedAt,
                  })
                }
              >
                {conversation.archivedAt ? (
                  <ArchiveRestoreIcon />
                ) : (
                  <ArchiveIcon />
                )}
                {t(conversation.archivedAt ? 'chat.unarchive' : 'chat.archive')}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant='destructive'
                onClick={() => setDeleting(true)}
              >
                <Trash2Icon />
                {t('chat.delete')}
              </DropdownMenuItem>
            </>
          ) : null
        }
      />
      {failed && (
        <p
          role='alert'
          className='border-b px-4 py-2 text-sm text-destructive'
          data-testid='chat-open-page-error'
        >
          {t('chat.contextFailed')}
        </p>
      )}
      {conversation && (
        <ShareConversation
          conversationId={conversation.id}
          open={sharing}
          onOpenChange={setSharing}
        />
      )}
      {conversation && (
        <DeleteConversationDialog
          conversation={conversation}
          open={deleting}
          onOpenChange={setDeleting}
          onDeleted={() => panel.selectConversation(null)}
        />
      )}
    </>
  );
}
// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const PanelHeader: ComponentType<PanelHeaderProps> = replaceable(
  'PanelHeader',
  DefaultPanelHeader,
);

/**
 * The panel's header over the conversation list: its label, a new conversation, the full-page list when the
 * application has one, and close; replaceable as `PanelHistoryHeader`.
 */
export type PanelHistoryHeaderProps = Record<string, never>;

/** The panel's default header over the conversation list. */
export function DefaultPanelHistoryHeader(): ReactElement {
  const panel = useChatPanel();
  const nav = usePanelNavigation();
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const { chatPath } = useContext(AgentsOptionsContext);
  const { list: hasChatList } = useChatPages(chatPath);
  const location = useLocation();
  const navigate = useNavigate();
  const split = !phone && panel.mode === 'expanded' && panel.view !== 'history';
  return (
    <header
      data-testid='chat-history-header'
      className='flex items-center gap-1 border-b px-4 py-2'
    >
      {!split && (
        <Button
          data-testid='chat-history-back'
          variant='ghost'
          size='icon-sm'
          className='shrink-0'
          aria-label={t('chat.backToConversation')}
          title={t('chat.backToConversation')}
          onClick={() =>
            nav ? nav.returnToConversation() : panel.setView('chat')
          }
        >
          <ArrowLeftIcon />
        </Button>
      )}
      <h2 className='min-w-0 flex-1 truncate text-sm font-semibold'>
        {t('chat.list.label')}
      </h2>
      <NewConversationButton />
      {hasChatList && (
        <Button
          data-testid='chat-history-open-page'
          variant='ghost'
          size='icon-sm'
          aria-label={t('chat.openPage')}
          title={t('chat.openPage')}
          onClick={() => {
            void navigate(chatPath, {
              replace: phone && overlayEntryDepth(location.state) > 0,
            });
            panel.closeChat();
          }}
        >
          <FullscreenIcon />
        </Button>
      )}
      {!split && (
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label={t('chat.close')}
          onClick={panel.closeChat}
        >
          <XIcon />
        </Button>
      )}
    </header>
  );
}
// eslint-disable-next-line react-refresh/only-export-components -- wrapped once at load, so replacements follow it
export const PanelHistoryHeader: ComponentType<PanelHistoryHeaderProps> =
  replaceable('PanelHistoryHeader', DefaultPanelHistoryHeader);

/** Compatibility for page titles; all editing UI lives in ConversationHeading. */
export function ConversationTitle({
  conversation,
  shown,
  level = 2,
  className,
}: {
  readonly conversation: ConversationDetail | null;
  readonly shown: string;
  readonly level?: 1 | 2;
  readonly className?: string;
}): ReactElement {
  const actions = useConversationActions();
  return (
    <ConversationHeading
      title={shown}
      level={level}
      className={className}
      onRename={
        conversation
          ? (title) => actions.rename.mutate({ id: conversation.id, title })
          : undefined
      }
    />
  );
}

/** Public list action retained for applications that compose their own list heading. */
export function NewConversationButton(): ReactElement {
  const panel = useChatPanel();
  const nav = usePanelNavigation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const { t } = useChatTranslation();
  return (
    <Button
      data-testid='chat-new-conversation'
      variant='ghost'
      size='icon-sm'
      aria-label={t('chat.newConversation')}
      title={t('chat.newConversation')}
      onClick={() => {
        if (phone && nav) nav.openNewFromHistory();
        else {
          panel.selectConversation(null);
          panel.focusComposer();
        }
      }}
    >
      <PlusIcon />
    </Button>
  );
}
