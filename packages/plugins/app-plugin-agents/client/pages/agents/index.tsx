/**
 * Route `/agents`: the agents members choose in conversations, in one table: the built-in assistant and the agents
 * reached over a model API, and the agents on machines (a coding tool on a runtime). From the top: the header with "Add
 * agent", an alert naming each enabled agent that cannot chat now, a toolbar (tabs by how an agent is reached, a search,
 * the default for new conversations), the table, and the count. A row opens the agent's own page (`agent-page.tsx`,
 * child routes `new` and `:agentId`); its switch turns it on or off and its menu tries it in a conversation or deletes
 * an online agent. Who only reads sees the same page, unchangeable.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BotIcon,
  CloudIcon,
  MessagesSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  TerminalIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Outlet, useNavigate } from 'react-router';

import type { AgentView } from '../../../shared/agents.js';
import type {
  DefaultModels,
  ModelServiceView,
} from '../../../shared/models.js';
import { agentsKeys } from '../../api/keys.js';
import { useChatPanel } from '../../chat/provider.js';
import { AgentAvatar } from '../../components/agent-avatar.js';
import { AgTag } from '../../components/ag-tag.js';
import {
  AgEmpty,
  AgListSkeleton,
  AgLoadError,
} from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { PageHeader } from '../../components/page-header.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '../../components/ui/input-group.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { useQuotaExpiry } from '../../hooks/use-quota-expiry.js';
import { AddAgentDialog } from './add-agent-dialog.js';
import { AvailableModelsDrawer } from './available-models-drawer.js';
import { useChatRoles, useRoleTitle } from './chat-roles.js';
import {
  AGENT_TABS,
  inTab,
  isBuiltin,
  kindOf,
  matchesSearch,
  modelLabelOf,
  ordered,
  problemOf,
  statusOf,
  type AgentTab,
} from './model.js';
import { RemoveAgentDialog } from './remove-agent-dialog.js';
import { useChatSettings } from './hooks.js';
import { TeamDefaultSelect } from './team-default.js';

export default function AgentsPage(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const text = useText();
  const navigate = useNavigate();
  const canManage = useSetting('agents.agents', 'manage');
  const agents = useQuery({
    queryKey: agentsKeys.allAgents,
    queryFn: () => api.agents({ include: 'online' }),
  });
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
  });
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
  });
  const settings = useChatSettings();
  useQuotaExpiry(agents.data ?? []);
  const [tab, setTab] = useState<AgentTab>('all');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [addingRunner, setAddingRunner] = useState(false);
  const [removing, setRemoving] = useState<AgentView | null>(null);

  const all = ordered(agents.data ?? []);
  const nameOf = (agent: AgentView) => text(agent.nameText, agent.name);
  const modelOf = (agent: AgentView) =>
    modelLabelOf(agent, services.data, defaults.data);
  const shown = all.filter(
    (agent) =>
      inTab(agent, tab) &&
      matchesSearch(agent, nameOf(agent), modelOf(agent).label, q),
  );
  const problems = all.filter((agent) => problemOf(agent));
  const open = (agent: AgentView) =>
    void navigate(encodeURIComponent(agent.id));

  const addButton = canManage ? (
    <Button
      className='max-sm:w-full'
      onClick={() => setAdding(true)}
      data-testid='agents-add'
    >
      <PlusIcon data-icon='inline-start' />
      {t('agentPage.add')}
    </Button>
  ) : null;

  let content: ReactElement;
  if (agents.isError && !agents.data)
    content = (
      <AgLoadError
        title={t('agentPage.loadFailed')}
        error={agents.error}
        onRetry={() => void agents.refetch()}
      />
    );
  else if (!agents.data) content = <AgListSkeleton rows={5} />;
  else
    content = (
      <>
        {problems.length > 0 ? (
          <Alert
            className='border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
            data-testid='agents-unavailable'
          >
            <TriangleAlertIcon />
            <AlertTitle>
              {t('agentPage.unavailable.title', { count: problems.length })}
            </AlertTitle>
            <AlertDescription className='text-amber-800 dark:text-amber-300'>
              <p>
                {problems
                  .map((agent) =>
                    t('agentPage.unavailable.item', {
                      name: nameOf(agent),
                      reason: t(`agentPage.reasons.${agent.unusable ?? ''}`),
                    }),
                  )
                  .join('；')}
                <Button
                  variant='link'
                  size='sm'
                  className='ml-1 h-auto p-0 align-baseline'
                  onClick={() => {
                    const [first] = problems;
                    if (problems.length === 1 && first) open(first);
                    else setTab('all');
                  }}
                >
                  {t('agentPage.unavailable.view')}
                </Button>
              </p>
            </AlertDescription>
          </Alert>
        ) : null}
        <div className='flex flex-wrap items-center gap-2'>
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as AgentTab)}
            className='max-sm:w-full'
          >
            <TabsList
              aria-label={t('agentPage.tabs.label')}
              className='max-sm:w-full max-sm:overflow-x-auto'
            >
              {AGENT_TABS.map((value) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  data-testid={`agents-tab-${value}`}
                >
                  {t(`agentPage.tabs.${value}`)}
                  <span className='text-xs text-muted-foreground tabular-nums'>
                    {all.filter((agent) => inTab(agent, value)).length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <InputGroup className='w-full sm:w-60'>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={t('agentPage.search')}
              aria-label={t('agentPage.search')}
            />
          </InputGroup>
          <div className='flex items-center gap-2 max-sm:w-full sm:ml-auto'>
            <span className='shrink-0 text-sm text-muted-foreground'>
              {t('agentPage.teamDefault.label')}
            </span>
            <TeamDefaultSelect
              agents={all}
              settings={settings}
              canManage={canManage}
            />
          </div>
        </div>
        <div className='space-y-2'>
          <div className='overflow-hidden rounded-lg border bg-card'>
            {shown.length === 0 ? (
              <AgEmpty icon={<BotIcon />} title={t('agentPage.noMatch')} />
            ) : (
              <Table aria-label={t('agentPage.title')}>
                <TableHeader className='bg-muted/50 max-sm:hidden'>
                  <TableRow>
                    <TableHead className='w-[28%]'>
                      {t('agentPage.columns.agent')}
                    </TableHead>
                    <TableHead className='hidden lg:table-cell'>
                      {t('agentPage.columns.kind')}
                    </TableHead>
                    <TableHead>{t('agentPage.columns.model')}</TableHead>
                    <TableHead className='hidden md:table-cell'>
                      {t('agentPage.columns.chatRoles')}
                    </TableHead>
                    <TableHead className='w-28'>
                      {t('agentPage.columns.status')}
                    </TableHead>
                    <TableHead className='w-16'>
                      {t('agentPage.columns.enabled')}
                    </TableHead>
                    <TableHead className='w-12' />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((agent) => (
                    <AgentRow
                      key={agent.id}
                      agent={agent}
                      name={nameOf(agent)}
                      services={services.data}
                      defaults={defaults.data}
                      isDefault={
                        settings.data?.defaultAgentId === agent.id ||
                        (!settings.data?.defaultAgentId && isBuiltin(agent))
                      }
                      canManage={canManage}
                      onOpen={() => open(agent)}
                      onRemove={() => setRemoving(agent)}
                    />
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
          <div className='flex flex-wrap justify-between gap-2 text-sm text-muted-foreground'>
            <span>{t('agentPage.count', { count: shown.length })}</span>
            <span>{t('agentPage.disabledNote')}</span>
          </div>
        </div>
      </>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('agentPage.title')}
        description={t('agentPage.description')}
        actions={addButton}
      />
      {content}
      <AddAgentDialog
        open={adding}
        onOpenChange={setAdding}
        onOnline={() => {
          setAdding(false);
          void navigate('new');
        }}
        onRunner={() => {
          setAdding(false);
          setAddingRunner(true);
        }}
      />
      <AvailableModelsDrawer
        open={addingRunner}
        onClose={() => setAddingRunner(false)}
      />
      <RemoveAgentDialog
        agent={removing}
        name={removing ? nameOf(removing) : ''}
        isDefault={!!removing && settings.data?.defaultAgentId === removing.id}
        onOpenChange={(next) => {
          if (!next) setRemoving(null);
        }}
      />
      <Outlet />
    </PageContainer>
  );
}

/** One agent: its name and purpose, how it is reached, its model, who may chat, status, switch and menu. */
function AgentRow({
  agent,
  name,
  services,
  defaults,
  isDefault,
  canManage,
  onOpen,
  onRemove,
}: {
  readonly agent: AgentView;
  readonly name: string;
  readonly services: readonly ModelServiceView[] | undefined;
  readonly defaults: DefaultModels | undefined;
  readonly isDefault: boolean;
  readonly canManage: boolean;
  readonly onOpen: () => void;
  readonly onRemove: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const api = useAgentsApi();
  const notify = useNotify();
  const panel = useChatPanel();
  const queryClient = useQueryClient();
  const roles = useChatRoles();
  const roleTitle = useRoleTitle(roles.data);
  const kind = kindOf(agent);
  const status = statusOf(agent);
  const model = modelLabelOf(agent, services, defaults);
  const muted = agent.status === 'disabled';
  const power = useMutation({
    mutationFn: (enabled: boolean) =>
      api.updateAgent(agent.id, {
        enabled,
        expectedRevision: agent.revision,
      }),
    onSuccess: async (_, enabled) => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      void queryClient.invalidateQueries({ queryKey: agentsKeys.chatAgents });
      notify.success(
        t(enabled ? 'agentPage.turnedOn' : 'agentPage.turnedOff', { name }),
      );
    },
    onError: (error) => notify.error(error),
  });
  const description = agent.descriptionText
    ? text(agent.descriptionText, agent.description ?? '')
    : agent.description;
  const where =
    kind === 'runner'
      ? agent.personalOnly
        ? t('agentPage.model.personalOnly')
        : agent.runners.names.length > 0 && agent.runners.team === 0
          ? agent.runners.names.join('、')
          : t('agentPage.model.anyRuntime')
      : null;
  return (
    <TableRow
      aria-label={name}
      data-testid={`agent-${agent.id}`}
      className={
        muted
          ? 'cursor-pointer text-muted-foreground max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] max-sm:items-start max-sm:py-1'
          : 'cursor-pointer max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] max-sm:items-start max-sm:py-1'
      }
      onClick={onOpen}
    >
      <TableCell className='max-sm:order-1 max-sm:pb-0'>
        <div className='flex min-w-0 items-center gap-3'>
          {isBuiltin(agent) ? (
            <span
              aria-hidden='true'
              className='inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary'
            >
              <SparklesIcon className='size-4' />
            </span>
          ) : kind === 'runner' ? (
            <span
              aria-hidden='true'
              className='inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-foreground'
            >
              <TerminalIcon className='size-4' />
            </span>
          ) : (
            <AgentAvatar
              name={name}
              className={
                muted ? 'size-8 rounded-full opacity-50' : 'size-8 rounded-full'
              }
            />
          )}
          <div className='min-w-0'>
            <div className='flex min-w-0 flex-wrap items-center gap-1.5'>
              <span
                className={
                  muted
                    ? 'truncate font-medium'
                    : 'truncate font-medium text-foreground'
                }
              >
                {name}
              </span>
              {isDefault ? (
                <AgTag tone='blue'>{t('agentPage.tags.default')}</AgTag>
              ) : null}
              {isBuiltin(agent) ? (
                <AgTag tone='grey'>{t('agentPage.tags.builtin')}</AgTag>
              ) : null}
            </div>
            <div className='truncate text-xs text-muted-foreground'>
              {description || (
                <span className='italic'>{t('agentPage.noPurpose')}</span>
              )}
            </div>
          </div>
        </div>
      </TableCell>
      <TableCell className='hidden text-muted-foreground lg:table-cell'>
        <span className='inline-flex items-center gap-1.5'>
          {kind === 'online' ? (
            <CloudIcon className='size-3.5' />
          ) : (
            <TerminalIcon className='size-3.5' />
          )}
          {t(`agentPage.kind.${kind}`)}
        </span>
      </TableCell>
      <TableCell className='max-sm:order-5 max-sm:col-span-full max-sm:pl-13 max-sm:whitespace-normal'>
        <div
          className={
            muted
              ? 'truncate font-mono text-xs'
              : 'truncate font-mono text-xs text-foreground'
          }
          title={model.label ?? undefined}
          data-testid='agent-model'
        >
          {model.label ?? '—'}
        </div>
        {model.followsDefault ? (
          <div className='text-xs text-muted-foreground'>
            {t('agentPage.model.followDefault')}
          </div>
        ) : where ? (
          <div className='truncate text-xs text-muted-foreground'>{where}</div>
        ) : null}
      </TableCell>
      <TableCell className='hidden md:table-cell'>
        <span className='line-clamp-2'>
          {agent.chatRoles?.length
            ? agent.chatRoles.map(roleTitle).join(' · ')
            : t('agentPage.everyone')}
        </span>
      </TableCell>
      <TableCell className='max-sm:order-2'>
        <AgTag tone={status.tone} dot={status.key !== 'disabled'}>
          {t(`agentPage.status.${status.key}`, { count: status.count ?? 0 })}
        </AgTag>
      </TableCell>
      <TableCell
        className='max-sm:order-3'
        onClick={(event) => event.stopPropagation()}
      >
        <Switch
          checked={agent.status === 'enabled'}
          disabled={!canManage || !agent.canEdit || power.isPending}
          aria-label={t('agentPage.toggle', { name })}
          onCheckedChange={(on: boolean) => power.mutate(on)}
        />
      </TableCell>
      <TableCell
        className='text-right max-sm:order-4'
        onClick={(event) => event.stopPropagation()}
      >
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='ghost'
                size='icon-sm'
                aria-label={t('agentPage.menu.actions', { name })}
              />
            }
          >
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-auto min-w-40'>
            <DropdownMenuItem onClick={onOpen}>
              <PencilIcon />
              {t('agentPage.menu.edit')}
            </DropdownMenuItem>
            {panel.available && agent.status === 'enabled' ? (
              <DropdownMenuItem
                onClick={() =>
                  panel.openChat({ conversationId: null, agentId: agent.id })
                }
              >
                <MessagesSquareIcon />
                {t('agentPage.menu.tryInChat')}
              </DropdownMenuItem>
            ) : null}
            {canManage && kind === 'online' && !isBuiltin(agent) ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant='destructive' onClick={onRemove}>
                  <Trash2Icon />
                  {t('agentPage.menu.remove')}
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}
