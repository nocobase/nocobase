/**
 * The agents, Chat Agents and Coding Agents in one table: a search box, the type filter (all, Chat Agent, Coding
 * Agent), the state filter (enabled or disabled) and "Add agent" (`add-agent.tsx`). A row shows the agent's name with
 * its kind badge and model id, what it is good at, its source (the model service, or the coding tool and where it can
 * run now), its default reasoning effort and its state; "Edit" opens its settings (`agent-dialog.tsx`), only read by
 * who does not manage agents.
 */
import { AgentQuotaHint, QuotaLabel } from '../../components/quota-status.js';

import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { SearchIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import { AgTag, type Tone } from '../../components/ag-tag.js';
import { Button } from '../../components/ui/button.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useQuotaExpiry } from '../../hooks/use-quota-expiry.js';
import { AddAgent } from './add-agent.js';
import { AgentDialog } from './agent-dialog.js';
import { AgentSource, KindBadge } from './agent-kind.js';
import {
  kindOf,
  modelIdOf,
  sourceTitle,
  type AgentKindName,
} from './agent-kind-utils.js';
import { ordered, stateOf, type AgentState } from './agent-state.js';

const STATE_TONE: Readonly<Record<AgentState, Tone>> = {
  enabled: 'green',
  disabled: 'grey',
  unreported: 'slate',
};

type KindFilter = 'all' | AgentKindName;

export function RunnerAgentsSection(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const [shown, setShown] = useState<'enabled' | 'disabled'>('enabled');
  const [kind, setKind] = useState<KindFilter>('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AgentView | null>(null);
  const [adding, setAdding] = useState(false);
  const agents = useQuery({
    queryKey: agentsKeys.agents,
    queryFn: () => api.agents(),
  });
  useQuotaExpiry(agents.data ?? []);
  const needle = query.trim().toLowerCase();
  const visible = (agents.data ?? []).filter(
    (agent) =>
      agent.status === shown &&
      (kind === 'all' || kindOf(agent) === kind) &&
      (!needle ||
        [
          agent.name,
          agent.description ?? '',
          modelIdOf(agent) ?? '',
          sourceTitle(agent),
        ]
          .join('\n')
          .toLowerCase()
          .includes(needle)),
  );
  return (
    <section className='min-w-0 space-y-3' aria-label={t('agents.title')}>
      <div className='flex flex-wrap items-center gap-2'>
        <InputGroup className='h-9 w-full sm:w-64'>
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('agents.search')}
            aria-label={t('agents.search')}
            data-testid='agents-search'
          />
        </InputGroup>
        <Tabs
          value={kind}
          onValueChange={(value) =>
            setKind(
              value === 'chat' ? 'chat' : value === 'coding' ? 'coding' : 'all',
            )
          }
        >
          <TabsList aria-label={t('agents.kinds.filterLabel')}>
            {(['all', 'chat', 'coding'] as const).map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                data-testid={`agents-kind-${value}`}
              >
                {t(`agents.kinds.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className='ml-auto flex flex-wrap items-center gap-2'>
          <Tabs
            value={shown}
            onValueChange={(value) =>
              setShown(value === 'disabled' ? 'disabled' : 'enabled')
            }
          >
            <TabsList aria-label={t('agents.filterLabel')}>
              <TabsTrigger value='enabled' data-testid='agents-filter-enabled'>
                {t('agents.filters.enabledOnly')}
              </TabsTrigger>
              <TabsTrigger
                value='disabled'
                data-testid='agents-filter-disabled'
              >
                {t('agents.filters.disabled')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button
            onClick={() => setAdding(true)}
            data-testid='agents-available-open'
          >
            {t('agents.available.open')}
          </Button>
        </div>
      </div>
      {agents.isError && !agents.data ? (
        <AgLoadError
          title={t('agents.loadFailed')}
          error={agents.error}
          onRetry={() => void agents.refetch()}
        />
      ) : !agents.data ? (
        <AgListSkeleton />
      ) : visible.length === 0 ? (
        <p
          className='rounded-lg border px-4 py-8 text-center text-sm text-muted-foreground'
          data-testid='agents-none'
        >
          {t('agents.noneInFilter')}
        </p>
      ) : (
        <AgentTable agents={ordered(visible)} onEdit={setEditing} />
      )}
      <AgentDialog agent={editing} onClose={() => setEditing(null)} />
      <AddAgent
        open={adding}
        onClose={() => setAdding(false)}
        agents={agents.data ?? []}
        onEdit={setEditing}
      />
    </section>
  );
}

function AgentTable({
  agents,
  onEdit,
}: {
  readonly agents: readonly AgentView[];
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='min-w-0 max-w-full overflow-x-auto rounded-lg border'>
      <Table className='min-w-[48rem]'>
        <TableHeader>
          <TableRow>
            <TableHead>{t('agents.columns.agent')}</TableHead>
            <TableHead>{t('agents.columns.goodAt')}</TableHead>
            <TableHead>{t('agents.source.label')}</TableHead>
            <TableHead>{t('agents.columns.effort')}</TableHead>
            <TableHead>{t('agents.columns.state')}</TableHead>
            <TableHead>
              <span className='sr-only'>{t('agents.edit.button')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {agents.map((agent) => (
            <AgentRow key={agent.id} agent={agent} onEdit={onEdit} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** What a row says of its reasoning effort: the level, or the model's or the tool's own default. */
function useEffortLabel(): (agent: AgentView) => string {
  const { t } = useTranslation();
  return (agent) =>
    agent.effort
      ? t(`agents.effort.${agent.effort}`, { defaultValue: agent.effort })
      : agent.chat
        ? t('agents.effortModelDefault')
        : t('agents.effort.default');
}

function AgentRow({
  agent,
  onEdit,
}: {
  readonly agent: AgentView;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation();
  const effortLabel = useEffortLabel();
  const state = stateOf(agent);
  const kind = kindOf(agent);
  const quotaBlocked =
    agent.status === 'enabled' &&
    !!agent.quota?.length &&
    ['noRunner', 'othersPersonal'].includes(agent.unusable ?? '');
  const modelId = modelIdOf(agent);
  return (
    <TableRow
      data-testid={`agent-${agent.id}`}
      data-state={state}
      data-kind={kind}
      className={quotaBlocked ? 'bg-destructive/5' : undefined}
    >
      <TableCell>
        <div className='min-w-0 leading-tight'>
          <div className='flex min-w-0 items-center gap-2'>
            <span className='truncate font-medium'>{agent.name}</span>
            <KindBadge kind={kind} />
          </div>
          {modelId ? (
            <div
              className='truncate font-mono text-xs text-muted-foreground'
              title={modelId}
              data-testid='agent-model'
            >
              {modelId}
            </div>
          ) : null}
        </div>
      </TableCell>
      <TableCell className='max-w-80 whitespace-normal'>
        {agent.description ? (
          <span className='line-clamp-2'>{agent.description}</span>
        ) : (
          <span
            className='text-muted-foreground'
            aria-label={t('agents.goodAtMissing')}
          >
            —
          </span>
        )}
      </TableCell>
      <TableCell className='max-w-72'>
        {quotaBlocked ? (
          <div className='leading-tight'>
            <div>{agent.quota?.map((q) => q.runnerName).join(', ')}</div>
            <AgentQuotaHint
              quota={agent.quota}
              online={false}
              names={agent.runners.names}
            />
          </div>
        ) : (
          <AgentSource agent={agent} />
        )}
      </TableCell>
      <TableCell>{effortLabel(agent)}</TableCell>
      <TableCell>
        <div className='flex items-center gap-2'>
          {quotaBlocked ? (
            <QuotaLabel />
          ) : (
            <AgTag tone={STATE_TONE[state]} dot>
              {t(`agents.state.${state}`)}
            </AgTag>
          )}
          {agent.status === 'enabled' && agent.unusable && !quotaBlocked ? (
            <AgTag
              tone='red'
              title={
                agent.chat
                  ? undefined
                  : t(
                      agent.unusable === 'othersPersonal'
                        ? 'agents.where.personalOnly'
                        : 'agents.where.noneOnline',
                    )
              }
            >
              {t('agents.unavailableNow')}
            </AgTag>
          ) : null}
        </div>
      </TableCell>
      <TableCell className='text-right'>
        {agent.canEdit ? (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => onEdit(agent)}
            aria-label={t('agents.edit.buttonFor', { name: agent.name })}
            data-testid={`agent-edit-${agent.id}`}
          >
            {t('agents.edit.button')}
          </Button>
        ) : (
          <Button
            variant='ghost'
            size='sm'
            onClick={() => onEdit(agent)}
            aria-label={t('agents.detail.viewFor', { name: agent.name })}
            data-testid={`agent-view-${agent.id}`}
          >
            {t('agents.detail.view')}
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}
