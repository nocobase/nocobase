/**
 * A new conversation before its first message: the agent it goes to and what it is good at, the page it will read
 * (the first object or filter the page registered), the agent's opening examples (an online agent's `openers`), which
 * put their text into the composer, and the viewer's latest conversations with their status, "All" opening the
 * history. `NoAgentsGuide` takes its place when the viewer has no agent to chat with: an administrator is shown where
 * to set up a model service and add an agent, a member who to ask.
 */
import {
  AgentAvatar,
  useAgentText,
  useChatPanel,
  useChatSources,
  useConversationList,
} from '@nocobase/app-plugin-agents/client/chat';
import type { ChatAgent } from '@nocobase/app-plugin-agents/shared/conversations';
import { ClientApplicationContext } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import {
  BotIcon,
  DatabaseIcon,
  MessageSquareIcon,
  PlusIcon,
  SparklesIcon,
} from 'lucide-react';
import { useContext, type ReactElement, type ReactNode } from 'react';
import { Link } from 'react-router';

import { Button, buttonVariants } from '#components/ui/button';

import { useChatTranslation } from './chat-i18n.js';
import { conversationStatus } from './history-groups.js';
import { StatusDot, StatusTag } from './status-dot.js';

export interface NewChatIntroProps {
  readonly agent: ChatAgent | null;
  /** Puts an opening example into the composer. */
  readonly onOpener: (text: string) => void;
  /** What the application adds below, such as its own examples (`emptyState`). */
  readonly children?: ReactNode;
}

export function NewChatIntro({
  agent,
  onOpener,
  children,
}: NewChatIntroProps): ReactElement {
  const { t } = useChatTranslation();
  const text = useAgentText();
  const name = agent ? text.name(agent) : t('chat.anyAgent');
  const description = agent ? text.description(agent) : null;
  const sources = useChatSources();
  const page =
    sources.items[0]?.label ??
    sources.uiSources[0]?.label ??
    sources.filter?.label ??
    null;
  const openers = agent?.openers ?? [];
  return (
    <div
      className='flex w-full flex-col items-center gap-1.5 px-1 pt-8 pb-4 text-center'
      data-testid='chat-intro'
    >
      <AgentAvatar name={agent ? name : null} size='lg' />
      <p className='mt-1.5 text-base font-semibold'>
        {t('chat.panel.intro.title', { name })}
      </p>
      <p className='max-w-80 text-sm text-muted-foreground'>
        {description ? <>{description} </> : null}
        {page ? (
          <>
            {t('chat.panel.intro.page')}
            <span
              className='ms-1 inline-flex h-6 max-w-full items-center gap-1 rounded-full border bg-card px-2 align-middle text-xs text-foreground'
              data-testid='chat-intro-page'
            >
              <DatabaseIcon className='size-3.5 shrink-0' aria-hidden='true' />
              <span className='truncate'>{page}</span>
            </span>
          </>
        ) : null}
      </p>
      {openers.length ? (
        <div className='mt-4 flex w-full flex-col gap-2'>
          {openers.map((opener) => (
            <Button
              key={opener}
              variant='outline'
              className='h-auto justify-start px-3 py-2 text-left font-normal whitespace-normal'
              onClick={() => onOpener(opener)}
              data-testid='chat-opener'
            >
              <SparklesIcon data-icon='inline-start' />
              {opener}
            </Button>
          ))}
        </div>
      ) : null}
      {children}
      <RecentConversations />
    </div>
  );
}

function RecentConversations(): ReactElement | null {
  const { t } = useChatTranslation();
  const panel = useChatPanel();
  const pages = useConversationList({ archived: false }, panel.open);
  const items = pages.data?.pages[0]?.items.slice(0, 3) ?? [];
  if (!items.length) return null;
  return (
    <section
      className='mt-6 flex w-full flex-col text-left'
      aria-labelledby='chat-intro-recent'
      data-testid='chat-intro-recent'
    >
      <div className='flex items-center'>
        <h3
          id='chat-intro-recent'
          className='flex-1 text-xs font-medium text-muted-foreground'
        >
          {t('chat.panel.intro.recent')}
        </h3>
        <Button
          variant='link'
          size='xs'
          className='h-auto px-0'
          onClick={() => panel.setView('history')}
        >
          {t('chat.panel.intro.all')}
        </Button>
      </div>
      <ul className='flex flex-col'>
        {items.map((item) => {
          const status = conversationStatus(item);
          const title = item.title?.trim() ? item.title : t('chat.untitled');
          return (
            <li key={item.id}>
              <button
                type='button'
                className='flex w-full min-w-0 items-center gap-2 rounded-md py-1.5 text-left text-sm hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'
                onClick={() => panel.selectConversation(item.id)}
              >
                {status ? (
                  <span className='flex size-4 shrink-0 items-center justify-center'>
                    <StatusDot status={status} />
                  </span>
                ) : (
                  <MessageSquareIcon
                    className='size-4 shrink-0 text-muted-foreground'
                    aria-hidden='true'
                  />
                )}
                <span className='min-w-0 flex-1 truncate'>{title}</span>
                <StatusTag status={status} />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const MODELS_ROUTE_ID = '@nocobase/app-plugin-agents:models';
const AGENTS_ROUTE_ID = '@nocobase/app-plugin-agents:agents';

/** Whether the application registered the page `id` (it can leave the settings pages out). */
function useHasPage(id: string): boolean {
  const app = useContext(ClientApplicationContext);
  return (
    !app ||
    app.runtime.routes.some(function visit(route): boolean {
      return route.id === id || !!route.children?.some(visit);
    })
  );
}

export function NoAgentsGuide(): ReactElement {
  const { t } = useChatTranslation();
  const services = useCan({
    resource: { type: 'settings', id: 'agents.services' },
    action: 'manage',
  }).can;
  const agents = useCan({
    resource: { type: 'settings', id: 'agents.agents' },
    action: 'manage',
  }).can;
  const modelsPage = useHasPage(MODELS_ROUTE_ID);
  const agentsPage = useHasPage(AGENTS_ROUTE_ID);
  const admin = services || agents;
  return (
    <div
      className='flex w-full flex-col items-center gap-2 px-4 pt-20 text-center'
      data-testid='chat-no-agent'
    >
      <span className='flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
        <BotIcon className='size-6' aria-hidden='true' />
      </span>
      <p className='mt-1.5 text-base font-semibold'>
        {t('chat.panel.noAgents.title')}
      </p>
      <p className='max-w-80 text-sm text-muted-foreground'>
        {t(admin ? 'chat.panel.noAgents.admin' : 'chat.panel.noAgents.member')}
      </p>
      {admin ? (
        <div className='mt-2.5 flex flex-wrap justify-center gap-2'>
          {services && modelsPage ? (
            <Link to='/settings/models' className={buttonVariants()}>
              <PlusIcon data-icon='inline-start' />
              {t('chat.panel.noAgents.models')}
            </Link>
          ) : null}
          {agents && agentsPage ? (
            <Link
              to='/settings/agents/new'
              className={buttonVariants({ variant: 'outline' })}
            >
              {t('chat.panel.noAgents.add')}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
