import { useContext, useRef } from 'react';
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
import {
  CONVERSATION_TITLE_MAX,
  type ConversationDetail,
} from '@nocobase/app-plugin-agents/shared/conversations';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  HistoryIcon,
  InfoIcon,
  Maximize2Icon,
  Minimize2Icon,
  PencilIcon,
  Share2Icon,
  SquarePenIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { ConversationHeading } from './conversation-header.js';
import { ConversationDetails } from './conversation-details.js';
import { ConversationMetadata } from './conversation-metadata.js';
import { DeleteConversationDialog } from './delete-conversation.js';
import { conversationStatus } from './history-groups.js';
import { StatusDot } from './status-dot.js';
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

/** An icon button of the panel's header, named and with its name in a tooltip. */
function HeaderButton({
  label,
  onClick,
  children,
  ...props
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly children: ReactElement;
  readonly 'data-testid'?: string;
  readonly 'aria-pressed'?: boolean;
}): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='ghost'
            size='icon-sm'
            aria-label={label}
            onClick={onClick}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}

/** The conversation's title as a menu (rename, details, the chat page, share, archive, delete), or an input renaming it. */
function TitleMenu({
  conversation,
  title,
  onDetails,
  onOpenPage,
  onShare,
  onDelete,
}: {
  readonly conversation: ConversationDetail;
  readonly title: string;
  readonly onDetails: () => void;
  readonly onOpenPage: (() => void) | undefined;
  readonly onShare: () => void;
  readonly onDelete: () => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const actions = useConversationActions();
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(title);
  const status = conversationStatus(conversation);
  const save = () => {
    setRenaming(false);
    const next = draft.trim().slice(0, CONVERSATION_TITLE_MAX);
    if (next && next !== title)
      actions.rename.mutate({ id: conversation.id, title: next });
  };
  if (renaming)
    return (
      <Input
        autoFocus
        value={draft}
        maxLength={CONVERSATION_TITLE_MAX}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
            event.preventDefault();
            save();
          } else if (event.key === 'Escape') {
            event.stopPropagation();
            setRenaming(false);
          }
        }}
        aria-label={t('chat.rename')}
        className='h-8 min-w-0 flex-1'
      />
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant='ghost'
            size='sm'
            className='-ml-1.5 h-8 min-w-0 flex-1 justify-start gap-1.5 px-1.5'
            aria-label={t('chat.panel.titleMenu', { title })}
            data-testid='chat-title'
          />
        }
      >
        <h2 className='min-w-0 truncate text-sm font-semibold'>{title}</h2>
        <StatusDot status={status} />
        <ChevronDownIcon
          className='size-3.5 shrink-0 text-muted-foreground'
          aria-hidden='true'
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='w-auto min-w-44'>
        <DropdownMenuItem
          onClick={() => {
            setDraft(title);
            setRenaming(true);
          }}
        >
          <PencilIcon />
          {t('chat.panel.rename')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDetails}>
          <InfoIcon />
          {t('chat.panel.details')}
        </DropdownMenuItem>
        {onOpenPage ? (
          <DropdownMenuItem onClick={onOpenPage}>
            <ExternalLinkIcon />
            {t('chat.panel.openPage')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onShare}>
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
          {conversation.archivedAt ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
          {t(conversation.archivedAt ? 'chat.unarchive' : 'chat.archive')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive' onClick={onDelete}>
          <Trash2Icon />
          {t('chat.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The panel's header over a conversation: its title, which opens the conversation's menu (rename, details, the chat
 * page, share, archive, delete) and shows its status, then the history, a new conversation, the chat page (or, where
 * the application has none, the panel's size) and close, each an icon with its name in a tooltip; replaceable as
 * `PanelHeader`.
 */
export function DefaultPanelHeader(): ReactElement {
  const panel = useChatPanel();
  const conversation = useConversation(panel.conversationId, {
    passive: true,
  }).data;
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const [deleting, setDeleting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [details, setDetails] = useState(false);
  const store = useContext(PageDraftStoreContext);
  const { chatPath } = useContext(AgentsOptionsContext);
  // The draft opens the conversation list, which the application may have left out.
  const { list: hasChatList } = useChatPages(chatPath);
  const navigate = useNavigate();
  const openingRef = useRef(false);
  const [openError, setOpenError] = useState(false);
  async function openSessions(): Promise<void> {
    if (!store || openingRef.current) return;
    openingRef.current = true;
    setOpenError(false);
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
      panel.closeChat();
      panel.selectConversation(null);
    } catch {
      setOpenError(true);
    } finally {
      openingRef.current = false;
    }
  }
  const shared = conversation && !conversation.snapshot ? conversation : null;
  const title = conversation?.title?.trim() || t('chat.newConversation');
  const canOpenPage = store ? hasChatList : !!(shared && panel.openPage);
  function openPageNow(): void {
    if (store) void openSessions();
    else if (shared) panel.openPage?.(shared.id);
  }
  const expand =
    !store && !phone
      ? () => panel.setMode(panel.mode === 'expanded' ? 'docked' : 'expanded')
      : undefined;
  return (
    <>
      <header
        className='flex shrink-0 items-center gap-1 border-b px-3 py-2'
        data-testid='conversation-header'
      >
        {shared ? (
          <TitleMenu
            conversation={shared}
            title={title}
            onDetails={() => setDetails(true)}
            onOpenPage={canOpenPage ? () => openPageNow() : undefined}
            onShare={() => setSharing(true)}
            onDelete={() => setDeleting(true)}
          />
        ) : (
          <ConversationHeading title={title} className='text-sm' />
        )}
        <HeaderButton
          label={t('chat.panel.history')}
          onClick={() => panel.setView('history')}
          data-testid='chat-history-button'
        >
          <HistoryIcon />
        </HeaderButton>
        <HeaderButton
          label={t('chat.newConversation')}
          onClick={() => panel.selectConversation(null)}
          data-testid='chat-new-conversation'
        >
          <SquarePenIcon />
        </HeaderButton>
        {canOpenPage ? (
          <HeaderButton
            label={t('chat.panel.openPage')}
            onClick={() => openPageNow()}
            data-testid='chat-open-page'
          >
            <Maximize2Icon />
          </HeaderButton>
        ) : expand ? (
          <HeaderButton
            label={t(
              panel.mode === 'expanded'
                ? 'chat.restorePanel'
                : 'chat.expandPanel',
            )}
            onClick={expand}
            data-testid='chat-expand'
          >
            {panel.mode === 'expanded' ? <Minimize2Icon /> : <Maximize2Icon />}
          </HeaderButton>
        ) : null}
        <HeaderButton label={t('chat.close')} onClick={panel.closeChat}>
          <XIcon />
        </HeaderButton>
      </header>
      {openError && <p role='alert'>{t('chat.contextFailed')}</p>}
      {shared && (
        <ConversationDetails
          open={details}
          conversation={shared}
          onClose={() => setDetails(false)}
          metadata={<ConversationMetadata conversation={shared} />}
        />
      )}
      {shared && (
        <ShareConversation
          conversationId={shared.id}
          open={sharing}
          onOpenChange={setSharing}
        />
      )}
      {shared && (
        <DeleteConversationDialog
          conversation={shared}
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
  const beside =
    !phone && panel.mode === 'expanded' && panel.view !== 'history';
  return (
    <header
      data-testid='chat-history-header'
      className='flex shrink-0 items-center gap-1 border-b px-3 py-2'
    >
      {beside ? null : (
        <HeaderButton
          label={t('chat.panel.back')}
          onClick={() => panel.setView('chat')}
          data-testid='chat-history-back'
        >
          <ArrowLeftIcon />
        </HeaderButton>
      )}
      <h2 className='min-w-0 flex-1 truncate px-1 text-sm font-semibold'>
        {t('chat.panel.history')}
      </h2>
      <NewConversationButton />
      {beside ? null : (
        <HeaderButton label={t('chat.close')} onClick={panel.closeChat}>
          <XIcon />
        </HeaderButton>
      )}
    </header>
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
