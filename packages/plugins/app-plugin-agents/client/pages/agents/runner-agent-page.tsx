/**
 * An agent on machines on a page of its own (`/agents/:agentId`): why it cannot take work now with a link to the
 * runtimes, its settings (what it is good at, reasoning effort, who may chat, enabled), its tool and model, which are
 * fixed, and, folded under "Advanced", where it runs: any runtime that has its tool and model signed in, with the ones
 * online now. Its business actions, the team's default skills and its recent runs are tabs beside the settings.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon, LockIcon, ServerIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { useNavigate, useResolvedPath, useSearchParams } from 'react-router';

import type { AgentView } from '../../../shared/agents.js';
import { agentModelOf } from '../../../shared/model-catalog.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import {
  AgentActionsTab,
  AgentRunsTab,
  AgentSkillsTab,
  AgentSummary,
} from './agent-detail-tabs.js';
import { AgentForm } from './agent-dialog.js';
import { runnerWhy } from './unusable.js';
import { UnusableReason } from './unusable-alert.js';

const TABS = ['settings', 'actions', 'skills', 'runs'] as const;
type Tab = (typeof TABS)[number];

export function RunnerAgentScreen({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const listPath = useResolvedPath('..', { relative: 'path' }).pathname;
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
  const model = agentModelOf(agent).model ?? null;
  return (
    <PageContainer>
      <PageHeader
        eyebrow={t('agents.title')}
        title={agent.name}
        description={t('agents.machine.description')}
      />
      <UnusableReason agentId={agent.id} why={runnerWhy(agent)} />
      <Tabs
        value={tab}
        onValueChange={(next: string) => showTab(next as Tab)}
        className='gap-4'
      >
        <TabsList variant='line' aria-label={t('agents.api.tabs.label')}>
          {TABS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              data-testid={`runner-agent-tab-${value}`}
            >
              {t(`agents.detail.tabs.${value}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value='settings'>
          <div className='flex max-w-3xl flex-col gap-4'>
            <div className='flex items-center gap-2 rounded-lg border bg-muted/40 px-4 py-3 text-sm'>
              <LockIcon
                className='size-4 shrink-0 text-muted-foreground'
                aria-hidden='true'
              />
              <div className='min-w-0'>
                <div className='font-medium'>
                  {t('agents.machine.toolModel')}
                </div>
                <div className='font-mono text-xs break-words text-muted-foreground'>
                  {model ?? '—'}
                </div>
                <div className='text-xs text-muted-foreground'>
                  {t('agents.machine.toolModelHint')}
                </div>
              </div>
            </div>
            <div className='flex flex-col rounded-lg border'>
              {agent.canEdit ? (
                <AgentForm
                  agent={agent}
                  onClose={() => void navigate(listPath)}
                />
              ) : (
                <div className='p-4'>
                  <AgentSummary agent={agent} />
                </div>
              )}
            </div>
            <WhereItRuns agent={agent} />
          </div>
        </TabsContent>
        <TabsContent value='actions'>
          <AgentActionsTab agent={agent} />
        </TabsContent>
        <TabsContent value='skills'>
          <AgentSkillsTab />
        </TabsContent>
        <TabsContent value='runs'>
          {tab === 'runs' ? <AgentRunsTab agentId={agent.id} /> : null}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}

/** "Advanced": where the agent runs — any runtime with its tool and model, and those online now. */
function WhereItRuns({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { runners } = agent;
  const online = runners.team + runners.personal;
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className='rounded-lg border'
      data-testid='runner-agent-advanced'
    >
      <CollapsibleTrigger className='group/adv flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50'>
        <ChevronRightIcon
          className='size-4 text-muted-foreground transition-transform group-data-[panel-open]/adv:rotate-90'
          aria-hidden='true'
        />
        {t('agents.machine.advanced')}
      </CollapsibleTrigger>
      <CollapsibleContent className='flex flex-col gap-3 border-t px-4 py-3 text-sm'>
        <div>
          <div className='font-medium'>{t('agents.machine.whereTitle')}</div>
          <p className='text-muted-foreground'>
            {t('agents.machine.whereAny')}
          </p>
        </div>
        {online === 0 ? (
          <p className='text-muted-foreground'>
            {t('agents.machine.noneOnline')}
          </p>
        ) : (
          <ul className='flex flex-col gap-1.5'>
            {runners.names.map((name) => (
              <li key={name} className='flex items-center gap-2'>
                <ServerIcon
                  className='size-4 text-muted-foreground'
                  aria-hidden='true'
                />
                <span>{name}</span>
                <span className='size-1.5 rounded-full bg-[color:var(--status-success)]' />
              </li>
            ))}
            {online > runners.names.length ? (
              <li className='text-muted-foreground'>
                {t('agents.machine.more', {
                  count: online - runners.names.length,
                })}
              </li>
            ) : null}
          </ul>
        )}
        {agent.personalOnly ? (
          <p className='text-muted-foreground'>
            {t('agents.enable.personalOnly')}
          </p>
        ) : null}
      </CollapsibleContent>
    </Collapsible>
  );
}
