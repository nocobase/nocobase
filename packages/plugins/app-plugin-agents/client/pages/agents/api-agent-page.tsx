/**
 * Routes `/agents/new` and `/agents/:agentId`: an agent answering through a model service on a page of its own, over
 * the Agent page. The form on the left, and on the right how it shows in a conversation: its name, model and what it
 * may do. An agent discovered from runners keeps its dialog on the Agent page, so its id here goes back to the list.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { BotIcon, InfoIcon } from 'lucide-react';
import { useEffect, type ReactElement } from 'react';
import {
  useNavigate,
  useParams,
  useResolvedPath,
  useSearchParams,
} from 'react-router';

import { AgListSkeleton } from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import { RouteChildPage } from '../../components/route-child-page.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import {
  apiAgentsKey,
  useApiAgentName,
  type ApiAgent,
} from './api-agent-name.js';
import { ApiAgentForm } from './api-agent-form.js';
import { ApiAgentActivity, ApiAgentHistory } from './api-agent-tabs.js';
import { RunnerAgentScreen } from './runner-agent-page.js';
import { UnusableReason } from './unusable-alert.js';
import { useApiAgentWhy } from './use-unusable.js';
import { agentsKeys } from '../../api/keys.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';

const TABS = ['settings', 'activity', 'history'] as const;
type Tab = (typeof TABS)[number];

export default function ApiAgentPage(): ReactElement {
  return (
    <RouteChildPage>
      <ApiAgentScreen />
    </RouteChildPage>
  );
}

function ApiAgentScreen(): ReactElement {
  const { agentId } = useParams();
  const api = useAgentsApi();
  const runnerAgents = useQuery({
    queryKey: agentsKeys.agents,
    queryFn: () => api.agents(),
    enabled: agentId !== undefined,
  });
  // An agent on machines has its own page; its id never names a model API agent.
  const runnerAgent =
    agentId === undefined
      ? null
      : (runnerAgents.data?.find(
          (item) => item.id === agentId && item.source !== 'online',
        ) ?? null);
  if (runnerAgent) return <RunnerAgentScreen agent={runnerAgent} />;
  return (
    <ModelApiAgentScreen
      agentId={agentId}
      runnersLoaded={agentId === undefined || runnerAgents.data !== undefined}
    />
  );
}

function ModelApiAgentScreen({
  agentId,
  runnersLoaded,
}: {
  readonly agentId: string | undefined;
  readonly runnersLoaded: boolean;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const navigate = useNavigate();
  const nameOf = useApiAgentName();
  const creating = agentId === undefined;
  const listPath = useResolvedPath(creating ? '..' : '..', {
    relative: 'path',
  }).pathname;
  const agents = useQuery({
    queryKey: apiAgentsKey,
    queryFn: () => api.onlineAgents(),
  });
  const agent = creating
    ? null
    : (agents.data?.find((item) => item.id === agentId) ?? null);
  const missing =
    !creating && runnersLoaded && agents.data !== undefined && agent === null;
  const why = useApiAgentWhy(agent);
  useEffect(() => {
    if (missing) void navigate(listPath, { replace: true });
  }, [missing, navigate, listPath]);
  const leave = () => void navigate(listPath);
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab');
  const tab: Tab = (TABS as readonly string[]).includes(asked ?? '')
    ? (asked as Tab)
    : 'settings';
  const showTab = (next: Tab) => {
    const search = new URLSearchParams(params);
    if (next === 'settings') search.delete('tab');
    else search.set('tab', next);
    setParams(search, { replace: true });
  };
  const settings = (
    <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]'>
      <div className='min-w-0 rounded-lg border p-4 sm:p-6'>
        <ApiAgentForm key={agent?.id ?? 'new'} agent={agent} onDone={leave} />
      </div>
      {agent ? <AgentPreview agent={agent} /> : <NewAgentHint />}
    </div>
  );

  return (
    <PageContainer>
      <PageHeader
        eyebrow={t('agents.title')}
        title={
          creating
            ? t('agents.api.newTitle')
            : agent
              ? nameOf(agent)
              : t('agents.api.editTitle')
        }
        description={t('agents.api.formHint')}
      />
      {agent ? <UnusableReason agentId={agent.id} why={why} /> : null}
      {agent?.builtIn ? (
        <Alert className='max-w-3xl' data-testid='agent-built-in-note'>
          <InfoIcon />
          <AlertTitle>{t('agents.api.builtInTitle')}</AlertTitle>
          <AlertDescription>{t('agents.api.builtInHint')}</AlertDescription>
        </Alert>
      ) : null}
      {!creating && !agent ? (
        <AgListSkeleton rows={3} />
      ) : creating || !agent ? (
        settings
      ) : (
        <Tabs
          value={tab}
          onValueChange={(next: string) => showTab(next as Tab)}
          className='gap-4'
        >
          <TabsList variant='line' aria-label={t('agents.api.tabs.label')}>
            <TabsTrigger value='settings' data-testid='api-agent-tab-settings'>
              {t('agents.api.tabs.settings')}
            </TabsTrigger>
            <TabsTrigger value='activity' data-testid='api-agent-tab-activity'>
              {t('agents.api.tabs.activity')}
            </TabsTrigger>
            <TabsTrigger value='history' data-testid='api-agent-tab-history'>
              {t('agents.api.tabs.history')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value='settings'>{settings}</TabsContent>
          <TabsContent value='activity'>
            {tab === 'activity' ? (
              <ApiAgentActivity agentId={agent.id} />
            ) : null}
          </TabsContent>
          <TabsContent value='history'>
            {tab === 'history' ? <ApiAgentHistory agentId={agent.id} /> : null}
          </TabsContent>
        </Tabs>
      )}
    </PageContainer>
  );
}

/** How the agent shows in a conversation's agent picker and header. */
function AgentPreview({ agent }: { readonly agent: ApiAgent }): ReactElement {
  const { t } = useTranslation();
  const nameOf = useApiAgentName();
  const capabilities = agent.capabilities;
  return (
    <aside className='h-fit space-y-3 rounded-lg border bg-card p-4'>
      <div className='text-xs font-medium text-muted-foreground'>
        {t('agents.api.preview')}
      </div>
      <div className='flex items-center gap-2'>
        <span className='flex size-9 items-center justify-center rounded-full bg-muted'>
          <BotIcon className='size-4' aria-hidden='true' />
        </span>
        <div className='min-w-0'>
          <div className='truncate font-medium'>{nameOf(agent)}</div>
          <div className='truncate text-xs text-muted-foreground'>
            {agent.model
              ? `${agent.modelService} / ${agent.model}`
              : t('agents.api.defaultModel')}
          </div>
        </div>
      </div>
      {agent.description ? (
        <p className='text-sm text-muted-foreground'>{agent.description}</p>
      ) : null}
      <div className='flex flex-wrap gap-1.5'>
        {(['webSearch', 'attachments', 'appData'] as const).map((key) =>
          capabilities?.[key] ? (
            <AgTag key={key} tone='info'>
              {t(`agents.api.capabilities.${key}`)}
            </AgTag>
          ) : null,
        )}
        <AgTag tone={agent.status === 'enabled' ? 'success' : 'neutral'}>
          {t(`agents.api.status.${agent.status}`)}
        </AgTag>
      </div>
      <p className='text-xs text-muted-foreground'>
        {agent.chatRoles?.length
          ? t('agents.api.someRoles', { count: agent.chatRoles.length })
          : t('agents.api.everyone')}
      </p>
    </aside>
  );
}

function NewAgentHint(): ReactElement {
  const { t } = useTranslation();
  return (
    <aside className='h-fit space-y-2 rounded-lg border bg-card p-4 text-sm text-muted-foreground'>
      <div className='text-xs font-medium'>{t('agents.api.preview')}</div>
      <p>{t('agents.api.newHint')}</p>
    </aside>
  );
}
