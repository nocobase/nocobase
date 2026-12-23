/**
 * The agents, Chat Agents and Coding Agents in one table, below the team default Agent (`team-default.tsx`): a search
 * box, the type filter (all, Chat Agent, Coding Agent), the state filter (enabled or disabled), and "Add agent"
 * (`add-agent.tsx`) among the page's actions. A row shows the agent's name with its kind badge, a "Team default" tag
 * on the team default, and its model id, its source (the model service, or the coding tool and where it can run now),
 * its default reasoning effort and its state. Clicking a row opens its settings; managers also act from the row menu.
 */
import { AgentQuotaHint, QuotaLabel } from '../../components/quota-status.js';

import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { BotIcon, PlusIcon, SearchIcon } from 'lucide-react';
import { Fragment, useState, type ReactElement } from 'react';
import { Outlet, useNavigate } from 'react-router';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { AgTag, type Tone } from '../../components/ag-tag.js';
import {
  MobileFilterField,
  MobileFilterSheet,
} from '../../components/mobile-filter-sheet.js';
import { RefreshButton } from '../../components/refresh-button.js';
import { cn } from 'cn';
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
import { useSetting } from '../../hooks/use-access.js';
import { useIsPhone } from '../../hooks/use-is-phone.js';
import { useQuotaExpiry } from '../../hooks/use-quota-expiry.js';
import { AddAgent } from './add-agent.js';
import { AgentRowMenu } from './agent-row-menu.js';
import { PROVIDER_DEFAULT_EFFORT } from './agent-settings.js';
import { AgentSource, KindBadge } from './agent-kind.js';
import {
  kindOf,
  modelIdOf,
  sourceTitle,
  type AgentKindName,
} from './agent-kind-utils.js';
import { ordered, stateOf, type AgentState } from './agent-state.js';
import { UnavailableTag } from './unavailable-tag.js';
import { TeamDefaultBar } from './team-default.js';
import { useTeamDefaultAgentId } from './team-default-state.js';
import type { PageLayoutComponent, PageLayoutProps } from '../page-layout.js';

const NAMESPACE = '@nocobase/app-plugin-agents';

const PHONE_ICON =
  'max-sm:size-8 max-sm:px-0 max-sm:has-data-[icon=inline-start]:pl-0 max-sm:has-data-[icon=inline-end]:pr-0';

/** For a copy of the page from before it passed a layout: the actions above the list. */
function InlineLayout({ actions, children }: PageLayoutProps): ReactElement {
  return (
    <Fragment>
      {actions ? (
        <div className='flex flex-wrap justify-end gap-2'>{actions}</div>
      ) : null}
      {children}
    </Fragment>
  );
}

const STATE_TONE: Readonly<Record<AgentState, Tone>> = {
  enabled: 'green',
  disabled: 'grey',
  unreported: 'slate',
};

type KindFilter = 'all' | AgentKindName;

export function RunnerAgentsSection({
  layout: Layout = InlineLayout,
}: {
  /** The page frame, given "Add agent" for its header. */
  readonly layout?: PageLayoutComponent;
} = {}): ReactElement {
  const { t } = useTranslation(NAMESPACE);
  const api = useAgentsApi();
  const navigate = useNavigate();
  const isPhone = useIsPhone();
  const canManage = useSetting('agents.agents', 'manage');
  const [shown, setShown] = useState<'enabled' | 'disabled'>('enabled');
  const [kind, setKind] = useState<KindFilter>('all');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const openAgent = (agent: AgentView) => {
    void navigate(encodeURIComponent(agent.id));
  };
  const agents = useQuery({
    queryKey: agentsKeys.agents,
    queryFn: () => api.agents(),
  });
  useQuotaExpiry(agents.data ?? []);
  const teamDefaultId = useTeamDefaultAgentId() ?? null;
  const needle = query.trim().toLowerCase();
  const filterCount = (kind !== 'all' ? 1 : 0) + (shown !== 'enabled' ? 1 : 0);
  const filtered = needle !== '' || kind !== 'all';
  const visible = (agents.data ?? []).filter(
    (agent) =>
      agent.status === shown &&
      (kind === 'all' || kindOf(agent) === kind) &&
      (!needle ||
        [agent.name, modelIdOf(agent) ?? '', sourceTitle(agent)]
          .join('\n')
          .toLowerCase()
          .includes(needle)),
  );
  const addButton = (compact = false) =>
    canManage ? (
      <Button
        className={compact ? PHONE_ICON : undefined}
        aria-label={compact ? t('agents.available.open') : undefined}
        onClick={() => setAdding(true)}
        data-testid='agents-available-open'
      >
        <PlusIcon data-icon='inline-start' />
        <span className={compact ? 'max-sm:sr-only' : undefined}>
          {t('agents.available.open')}
        </span>
      </Button>
    ) : null;
  const empty = agents.data?.length === 0;
  return (
    <Layout
      actions={
        <>
          {empty ? null : addButton(true)}
          <RefreshButton
            refreshing={agents.isFetching}
            onRefresh={() => agents.refetch()}
          />
        </>
      }
    >
      <section className='min-w-0 space-y-3' aria-label={t('agents.title')}>
        {agents.data && !empty ? <TeamDefaultBar agents={agents.data} /> : null}
        {empty ? null : isPhone ? (
          <div className='flex items-center gap-2'>
            <InputGroup className='h-9 min-w-0 flex-1'>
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
            <MobileFilterSheet
              title={t('common.filters')}
              count={filterCount}
              clearLabel={t('agents.clearFilters')}
              onClear={() => {
                setKind('all');
                setShown('enabled');
              }}
            >
              <MobileFilterField label={t('agents.kinds.filterLabel')}>
                <Tabs
                  value={kind}
                  onValueChange={(value) =>
                    setKind(
                      value === 'chat'
                        ? 'chat'
                        : value === 'coding'
                          ? 'coding'
                          : 'all',
                    )
                  }
                >
                  <TabsList
                    className='w-full'
                    aria-label={t('agents.kinds.filterLabel')}
                  >
                    {(['all', 'chat', 'coding'] as const).map((value) => (
                      <TabsTrigger
                        key={value}
                        value={value}
                        className='flex-1'
                        data-testid={`agents-kind-${value}`}
                      >
                        {t(`agents.kinds.${value}`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </MobileFilterField>
              <MobileFilterField label={t('agents.filterLabel')}>
                <Tabs
                  value={shown}
                  onValueChange={(value) =>
                    setShown(value === 'disabled' ? 'disabled' : 'enabled')
                  }
                >
                  <TabsList
                    className='w-full'
                    aria-label={t('agents.filterLabel')}
                  >
                    <TabsTrigger
                      value='enabled'
                      className='flex-1'
                      data-testid='agents-filter-enabled'
                    >
                      {t('agents.filters.enabledOnly')}
                    </TabsTrigger>
                    <TabsTrigger
                      value='disabled'
                      className='flex-1'
                      data-testid='agents-filter-disabled'
                    >
                      {t('agents.filters.disabled')}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </MobileFilterField>
            </MobileFilterSheet>
          </div>
        ) : (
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
                  value === 'chat'
                    ? 'chat'
                    : value === 'coding'
                      ? 'coding'
                      : 'all',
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
                  <TabsTrigger
                    value='enabled'
                    data-testid='agents-filter-enabled'
                  >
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
            </div>
          </div>
        )}
        {agents.isError && !agents.data ? (
          <AgLoadError
            title={t('agents.loadFailed')}
            error={agents.error}
            onRetry={() => void agents.refetch()}
          />
        ) : !agents.data ? (
          <AgListSkeleton />
        ) : empty ? (
          <AgEmpty
            icon={<BotIcon />}
            title={t('agents.emptyTitle')}
            description={
              canManage
                ? t('agents.emptyDescription')
                : t('agents.emptyReadOnly')
            }
            action={addButton(false)}
          />
        ) : visible.length === 0 ? (
          <div
            className='flex flex-col items-center gap-3 rounded-lg border px-4 py-8 text-center text-sm text-muted-foreground'
            data-testid='agents-none'
          >
            <p>{filtered ? t('agents.noMatch') : t('agents.noneInFilter')}</p>
            {filtered ? (
              <Button
                variant='outline'
                size='sm'
                onClick={() => {
                  setQuery('');
                  setKind('all');
                }}
              >
                {t('agents.clearFilters')}
              </Button>
            ) : null}
          </div>
        ) : (
          <AgentTable
            agents={ordered(visible)}
            teamDefaultId={teamDefaultId}
            onEdit={openAgent}
          />
        )}
        {canManage ? (
          <AddAgent
            open={adding}
            onClose={() => setAdding(false)}
            agents={agents.data ?? []}
            onEdit={openAgent}
          />
        ) : null}
      </section>
      <Outlet />
    </Layout>
  );
}

function AgentTable({
  agents,
  teamDefaultId,
  onEdit,
}: {
  readonly agents: readonly AgentView[];
  readonly teamDefaultId: string | null;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation(NAMESPACE);
  return (
    <div className='min-w-0 max-w-full overflow-x-auto rounded-lg border'>
      <Table className='sm:min-w-[40rem]'>
        <TableHeader>
          <TableRow>
            <TableHead>{t('agents.columns.agent')}</TableHead>
            <TableHead className='hidden sm:table-cell'>
              {t('agents.source.label')}
            </TableHead>
            <TableHead className='hidden sm:table-cell'>
              {t('agents.columns.effort')}
            </TableHead>
            <TableHead>{t('agents.columns.state')}</TableHead>
            <TableHead>
              <span className='sr-only'>{t('agents.menu.label')}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {agents.map((agent) => (
            <AgentRow
              key={agent.id}
              agent={agent}
              teamDefault={agent.id === teamDefaultId}
              onEdit={onEdit}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** What a row says of its reasoning effort: the level, or the model's or the tool's own default. */
function useEffortLabel(): (agent: AgentView) => string {
  const { t } = useTranslation(NAMESPACE);
  return (agent) =>
    agent.effort && agent.effort !== PROVIDER_DEFAULT_EFFORT
      ? t(`agents.effort.${agent.effort}`, { defaultValue: agent.effort })
      : agent.chat
        ? t('agents.effortModelDefault')
        : t('agents.effort.default');
}

function AgentRow({
  agent,
  teamDefault,
  onEdit,
}: {
  readonly agent: AgentView;
  readonly teamDefault: boolean;
  readonly onEdit: (agent: AgentView) => void;
}): ReactElement {
  const { t } = useTranslation(NAMESPACE);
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
      className={cn('cursor-pointer', quotaBlocked && 'bg-destructive/5')}
      onClick={(event) => {
        // A button or link inside the row (the unavailable reason, a source link) does its own thing.
        if (
          event.target instanceof Element &&
          event.target.closest('button, a') &&
          event.currentTarget.contains(event.target.closest('button, a'))
        )
          return;
        onEdit(agent);
      }}
    >
      <TableCell className='w-full max-w-0 sm:w-auto sm:max-w-none'>
        <div className='min-w-0 leading-tight'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5'>
            <span className='max-w-full truncate font-medium'>
              {agent.name}
            </span>
            <KindBadge kind={kind} />
            {teamDefault ? (
              <AgTag tone='violet' data-testid='agent-team-default'>
                {t('agents.teamDefault.badge')}
              </AgTag>
            ) : null}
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
      <TableCell className='hidden max-w-72 sm:table-cell'>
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
      <TableCell className='hidden sm:table-cell'>
        {effortLabel(agent)}
      </TableCell>
      <TableCell>
        <div className='flex flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-2'>
          {quotaBlocked ? (
            <QuotaLabel />
          ) : (
            <AgTag tone={STATE_TONE[state]} dot>
              {t(`agents.state.${state}`)}
            </AgTag>
          )}
          {agent.status === 'enabled' && agent.unusable && !quotaBlocked ? (
            <UnavailableTag agent={agent} />
          ) : null}
        </div>
      </TableCell>
      {/* The menu and its confirmation are portalled, but their clicks still bubble to the row through React. */}
      <TableCell
        className='text-right'
        onClick={(event) => event.stopPropagation()}
      >
        {agent.canEdit ? (
          <AgentRowMenu agent={agent} onEdit={() => onEdit(agent)} />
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
