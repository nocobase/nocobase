import { cn } from 'cn';
import { useContext, useRef, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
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
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { DropdownMenuItem } from '#components/ui/dropdown-menu';
import { Button } from '#components/ui/button';
import { SquarePenIcon, XIcon } from 'lucide-react';
import {
  ConversationHeader,
  ConversationHeading,
} from './conversation-header.js';
import { ConversationMetadata } from './conversation-metadata.js';
import { DeleteConversationDialog } from './delete-conversation.js';
import { useMediaQuery } from './use-media-query.js';
import { useChatMode } from './chat-mode.js';
import { useChatTranslation } from './chat-i18n.js';
import { replaceable } from '@nocobase/app-plugin-agents/client/chat';

export interface PanelHeaderProps {
  /**
   * Receives the element the conversation renders its choices into (the agent, the model and its thinking level);
   * a replacement that leaves it out shows them in the composer's toolbar instead.
   */
  readonly choiceSlot?: ((element: HTMLElement | null) => void) | undefined;
}

/**
 * The panel's header over a conversation: its choices, the conversation list, a new conversation, the full-page view,
 * the panel's size, the conversation's menu and close, then its title; replaceable as `PanelHeader`.
 */
function subscribeNothing(): () => void {
  return () => {};
}

/**
 * The panel's default header. With `choiceSlot` (the panel passes one), the conversation's agent, model and thinking
 * choices sit in its first row, beside its controls, and the title moves to a row of its own; without it they stay in
 * the composer's toolbar.
 */
export function DefaultPanelHeader({
  choiceSlot,
}: PanelHeaderProps = {}): ReactElement {
  const panel = useChatPanel();
  const conversation = useConversation(panel.conversationId, {
    passive: true,
  }).data;
  const actions = useConversationActions();
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const store = useContext(PageDraftStoreContext);
  const chatMode = useChatMode();
  const { chatPath } = useContext(AgentsOptionsContext);
  // The draft opens the conversation list, which the application may have left out.
  const { list: hasChatList } = useChatPages(chatPath);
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
        agentMode: panel.agentMode ?? null,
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
        choiceSlot={choiceSlot}
        title={conversation?.title?.trim() || t('chat.newConversation')}
        onRename={
          conversation && !conversation.snapshot
            ? (title) => actions.rename.mutate({ id: conversation.id, title })
            : undefined
        }
        onHistory={() => panel.setView('history')}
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
        metadata={
          conversation && !conversation.snapshot ? (
            <ConversationMetadata conversation={conversation} />
          ) : !conversation && chatMode.switchable ? (
            <ModeSwitch />
          ) : null
        }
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

export function PanelHistoryHeader(): ReactElement {
  const panel = useChatPanel();
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  return (
    <header
      data-testid='chat-history-header'
      className='flex items-center gap-2 border-b px-4 py-2'
    >
      <h2 className='min-w-0 flex-1 truncate text-sm font-semibold'>
        {t('chat.list.label')}
      </h2>
      <ModeSwitch />
      <NewConversationButton />
      {!(!phone && panel.mode === 'expanded' && panel.view !== 'history') && (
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
/**
 * The switch between Chat Agents and Coding Agents, each with its own conversations: shown only when both are
 * configured. Choosing the other one opens its new conversation, or its history when the history is shown.
 */
export function ModeSwitch(): ReactElement | null {
  const chat = useChatMode();
  const { t } = useChatTranslation();
  if (!chat.switchable || !chat.mode) return null;
  return (
    <div
      role='group'
      aria-label={t('chat.modes.label')}
      data-testid='chat-mode-switch'
      data-mode={chat.mode}
      className='inline-flex shrink-0 items-center gap-1'
    >
      {chat.modes.map((mode) => {
        const current = mode === chat.mode;
        const label = t(
          mode === 'online' ? 'chat.modes.online' : 'chat.modes.runner',
        );
        return (
          <button
            key={mode}
            type='button'
            aria-pressed={current}
            title={
              current
                ? label
                : t(
                    mode === 'online'
                      ? 'chat.modes.switchToOnline'
                      : 'chat.modes.switchToRunner',
                  )
            }
            data-testid={`chat-mode-${mode}`}
            onClick={() => {
              if (!current) chat.switchTo(mode);
            }}
            className={cn(
              'h-7 rounded-full border px-2.5 text-xs whitespace-nowrap',
              current
                ? 'border-transparent bg-accent font-medium text-accent-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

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
  const mode = useChatMode();
  const { t } = useChatTranslation();
  return (
    <Button
      data-testid='chat-new-conversation'
      variant='ghost'
      size='icon-sm'
      aria-label={t('chat.newConversation')}
      onClick={mode.startNew}
    >
      <SquarePenIcon />
    </Button>
  );
}
