import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from 'cn';
import {
  CHAT_MOBILE_QUERY,
  useChatPanel,
} from '@nocobase/app-plugin-agents/client/chat';
import { Drawer, DrawerContent, DrawerTitle } from '#components/ui/drawer';
import { useChatTranslation } from './chat-i18n.js';
import { usePanelNavigation } from './panel-navigation.js';
import { useMediaQuery } from './use-media-query.js';

/** List and conversation retain their identity when the panel changes size or returns to its list. */
export function ConversationPanelBody({
  history,
  conversation,
  historyHeader,
  historyClassName,
}: {
  readonly history: ReactNode;
  readonly conversation: ReactNode;
  readonly historyHeader?: ReactNode;
  readonly historyClassName?: string;
}): ReactElement {
  const panel = useChatPanel();
  const nav = usePanelNavigation();
  const { t } = useChatTranslation();
  const phone = useMediaQuery(CHAT_MOBILE_QUERY);
  const [bodyContainer, setBodyContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const conversationDrawerRef = useRef<HTMLDivElement>(null);
  const expanded =
    !phone && panel.mode === 'expanded' && panel.view !== 'history';
  const stacked = phone && Boolean(nav?.stacked);
  const historyOccluded = stacked && panel.view === 'chat';
  const showHistory = expanded || panel.view === 'history' || stacked;
  const [historyMounted, setHistoryMounted] = useState(showHistory);
  if (showHistory && !historyMounted) setHistoryMounted(true);
  const [conversationMounted, setConversationMounted] = useState(
    panel.view !== 'history',
  );
  if (panel.view !== 'history' && !conversationMounted)
    setConversationMounted(true);
  return (
    <div
      ref={setBodyContainer}
      className={
        expanded
          ? 'relative grid min-h-0 min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] overflow-hidden'
          : 'relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
      }
    >
      <div
        className={
          expanded
            ? cn('flex min-h-0 w-[264px] flex-col border-r', historyClassName)
            : showHistory
              ? 'flex min-h-0 flex-1 flex-col'
              : 'hidden'
        }
        hidden={!showHistory}
        inert={historyOccluded}
        aria-hidden={historyOccluded || undefined}
        data-panel-history=''
      >
        {historyMounted && (
          <>
            {historyHeader}
            {history}
          </>
        )}
      </div>
      {stacked ? (
        <Drawer
          modal={false}
          swipeDirection='right'
          backDismiss={false}
          open={panel.view === 'chat'}
          onOpenChange={(next) => {
            if (!next) nav?.returnToHistory();
          }}
        >
          <DrawerContent
            ref={conversationDrawerRef}
            container={bodyContainer ?? undefined}
            side='right'
            showCloseButton={false}
            initialFocus={() => conversationDrawerRef.current}
            className='w-full gap-0 border-l-0 bg-background text-foreground shadow-none max-md:pb-0'
            data-testid='chat-panel-conversation-drawer'
          >
            <DrawerTitle className='sr-only'>{t('chat.title')}</DrawerTitle>
            {conversationMounted && conversation}
          </DrawerContent>
        </Drawer>
      ) : (
        <div
          key='conversation'
          hidden={!expanded && panel.view === 'history'}
          className={
            expanded || panel.view !== 'history'
              ? 'flex min-h-0 min-w-0 flex-1 flex-col'
              : 'hidden'
          }
        >
          {conversationMounted && conversation}
        </div>
      )}
    </div>
  );
}
