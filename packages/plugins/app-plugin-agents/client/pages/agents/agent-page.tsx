import { usePageBreadcrumb } from '@nocobase/app-client';
/**
 * Route `/agents/:agentId`: one agent's own page over the list. The header names it with its status and how it is
 * reached, with its switch, "Try in a conversation" and a menu (restoring the built-in assistant, deleting another
 * online agent). Three tabs: its settings (an online agent's form beside a preview, or an agent on machines' settings),
 * its conversations, and its change history. A bar at the bottom saves or discards the changes.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CircleAlertIcon,
  CloudIcon,
  InfoIcon,
  MessagesSquareIcon,
  MoreHorizontalIcon,
  RotateCcwIcon,
  SparklesIcon,
  TerminalIcon,
  Trash2Icon,
} from 'lucide-react';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useResolvedPath } from 'react-router';

import type { AgentView } from '../../../shared/agents.js';
import { agentsKeys } from '../../api/keys.js';
import { chatKeys } from '../../chat/keys.js';
import { useChatPanel } from '../../chat/provider.js';
import { AgentAvatar } from '../../components/agent-avatar.js';
import { AgTag } from '../../components/ag-tag.js';
import { AgLoadError } from '../../components/ag-states.js';
import { PageContainer } from '../../components/page-container.js';
import { RouteChildPage } from '../../components/route-child-page.js';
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
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { useFormatters } from '../../lib/format.js';
import { AgentPreview } from './agent-preview.js';
import { AgentHistoryTab, AgentUsageTab } from './agent-tabs.js';
import { isBuiltin, kindOf, modelLabelOf, statusOf } from './model.js';
import {
  draftOf,
  patchOf,
  problemsOf,
  runnerDraftOf,
  runnerPatchOf,
  runnerProblemsOf,
  sameDraft,
  type OnlineDraft,
  type RunnerDraft,
} from './drafts.js';
import { OnlineAgentForm } from './online-agent-form.js';
import { RemoveAgentDialog } from './remove-agent-dialog.js';
import { RunnerAgentForm } from './runner-agent-form.js';
import {
  useAgentHistory,
  useAgentsListPath,
  useChatSettings,
} from './hooks.js';

export default function AgentPage(): ReactElement {
  return (
    <RouteChildPage>
      <AgentDetail />
    </RouteChildPage>
  );
}

function AgentDetail(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const text = useText();
  const agentId = useParams().agentId ?? '';
  const listPath = useAgentsListPath();
  const agent = useQuery({
    queryKey: agentsKeys.agent(agentId),
    queryFn: () => api.agent(agentId),
  });
  usePageBreadcrumb([
    { label: t('agentPage.title'), to: listPath },
    {
      label: agent.data ? text(agent.data.nameText, agent.data.name) : agentId,
    },
  ]);
  if (agent.isError && !agent.data)
    return (
      <PageContainer>
        <AgLoadError
          title={t('agentPage.detail.notFound')}
          error={agent.error}
          onRetry={() => void agent.refetch()}
        />
        <Link className='text-sm text-primary hover:underline' to={listPath}>
          {t('agentPage.detail.back')}
        </Link>
      </PageContainer>
    );
  if (!agent.data)
    return (
      <PageContainer>
        <Skeleton className='h-16' />
        <Skeleton className='h-96' />
      </PageContainer>
    );
  return <Loaded agent={agent.data} />;
}

const TABS = ['settings', 'usage', 'history'] as const;

function Loaded({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation();
  const [tab, setTab] = useState<string>('settings');
  return (
    <PageContainer className='pb-0'>
      <AgentHeader agent={agent} />
      <Tabs value={tab} onValueChange={setTab} className='gap-6'>
        <div className='overflow-x-auto border-b'>
          <TabsList variant='line' className='w-max'>
            {TABS.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                data-testid={`agent-tab-${value}`}
              >
                {t(`agentPage.detail.tabs.${value}`)}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value='settings' keepMounted>
          {kindOf(agent) === 'online' ? (
            <OnlineSettings key={agent.revision} agent={agent} />
          ) : (
            <RunnerSettings key={agent.revision} agent={agent} />
          )}
        </TabsContent>
        <TabsContent value='usage' className='pb-8'>
          <AgentUsageTab agent={agent} />
        </TabsContent>
        <TabsContent value='history' className='pb-8'>
          <AgentHistoryTab agentId={agent.id} />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}

function AgentHeader({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const panel = useChatPanel();
  const queryClient = useQueryClient();
  const listPath = useAgentsListPath();
  const settings = useChatSettings();
  const services = useQuery({
    queryKey: agentsKeys.services,
    queryFn: () => api.services(),
    enabled: kindOf(agent) === 'online',
  });
  const defaults = useQuery({
    queryKey: agentsKeys.defaultModels,
    queryFn: () => api.defaultModels(),
    enabled: kindOf(agent) === 'online',
  });
  const [removing, setRemoving] = useState(false);
  const name = text(agent.nameText, agent.name);
  const kind = kindOf(agent);
  const status = statusOf(agent);
  const model = modelLabelOf(agent, services.data, defaults.data);
  const refresh = async (saved?: AgentView) => {
    if (saved) queryClient.setQueryData(agentsKeys.agent(agent.id), saved);
    await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
    void queryClient.invalidateQueries({
      queryKey: agentsKeys.agent(agent.id),
    });
    void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
  };
  const power = useMutation({
    mutationFn: (enabled: boolean) =>
      api.updateAgent(agent.id, { enabled, expectedRevision: agent.revision }),
    onSuccess: async (_, enabled) => {
      await refresh();
      notify.success(
        t(enabled ? 'agentPage.turnedOn' : 'agentPage.turnedOff', { name }),
      );
    },
    onError: (error) => notify.error(error),
  });
  const reset = useMutation({
    mutationFn: () => api.resetAgent(agent.id, agent.revision),
    onSuccess: async () => {
      await refresh();
      notify.success(t('agentPage.detail.resetDone'));
    },
    onError: (error) => notify.error(error),
  });
  const canRemove = agent.canEdit && kind === 'online' && !isBuiltin(agent);
  return (
    <div className='flex flex-wrap items-start gap-4'>
      {isBuiltin(agent) ? (
        <span
          aria-hidden='true'
          className='inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary'
        >
          <SparklesIcon className='size-5' />
        </span>
      ) : kind === 'runner' ? (
        <span
          aria-hidden='true'
          className='inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-muted'
        >
          <TerminalIcon className='size-5' />
        </span>
      ) : (
        <AgentAvatar name={name} className='size-10 rounded-full' />
      )}
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='text-xl font-semibold'>{name}</h1>
          <AgTag tone={status.tone} dot={status.key !== 'disabled'}>
            {t(`agentPage.status.${status.key}`, { count: status.count ?? 0 })}
          </AgTag>
        </div>
        <div className='mt-1 flex flex-wrap items-center gap-1 text-sm text-muted-foreground'>
          {kind === 'online' ? (
            <CloudIcon className='size-3.5' />
          ) : (
            <TerminalIcon className='size-3.5' />
          )}
          <span>{t(`agentPage.kind.${kind}`)}</span>
          <span>·</span>
          <span className='font-mono text-xs'>{model.label ?? '—'}</span>
        </div>
      </div>
      <div className='flex flex-wrap items-center gap-2'>
        <label className='flex items-center gap-2 text-sm'>
          <Switch
            checked={agent.status === 'enabled'}
            disabled={!agent.canEdit || power.isPending}
            aria-label={t('agentPage.toggle', { name })}
            onCheckedChange={(on: boolean) => power.mutate(on)}
          />
          {agent.status === 'enabled'
            ? t('agentPage.detail.enabled')
            : t('agentPage.detail.disabled')}
        </label>
        {panel.available ? (
          <Button
            variant='outline'
            disabled={agent.status !== 'enabled'}
            onClick={() =>
              panel.openChat({ conversationId: null, agentId: agent.id })
            }
          >
            <MessagesSquareIcon data-icon='inline-start' />
            {t('agentPage.detail.tryInChat')}
          </Button>
        ) : null}
        {agent.canEdit && (isBuiltin(agent) || canRemove) ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='outline'
                  size='icon'
                  aria-label={t('agentPage.detail.more')}
                />
              }
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-auto min-w-44'>
              {isBuiltin(agent) ? (
                <DropdownMenuItem
                  disabled={reset.isPending}
                  onClick={() => reset.mutate()}
                >
                  <RotateCcwIcon />
                  {t('agentPage.detail.reset')}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  variant='destructive'
                  onClick={() => setRemoving(true)}
                >
                  <Trash2Icon />
                  {t('agentPage.menu.remove')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <RemoveAgentDialog
        agent={removing ? agent : null}
        name={name}
        isDefault={settings.data?.defaultAgentId === agent.id}
        onOpenChange={setRemoving}
        onRemoved={() => void navigate(listPath, { replace: true })}
      />
    </div>
  );
}

/** Why an enabled agent cannot chat now, and where to fix it. */
function UnavailableAlert({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement | null {
  const { t } = useTranslation();
  const models = useResolvedPath('../../models', { relative: 'path' });
  const runtimes = useResolvedPath('../../runtimes', { relative: 'path' });
  if (agent.status !== 'enabled' || !agent.unusable) return null;
  const online = kindOf(agent) === 'online';
  return (
    <Alert variant='destructive' data-testid='agent-unavailable'>
      <CircleAlertIcon />
      <AlertTitle>{t('agentPage.detail.unavailableTitle')}</AlertTitle>
      <AlertDescription>
        <p>
          {t(`agentPage.reasons.${agent.unusable}`)}
          {'。'}
          <Link
            className='ml-1 text-primary hover:underline'
            to={online ? models.pathname : runtimes.pathname}
          >
            {online
              ? t('agentPage.detail.fixModels')
              : t('agentPage.detail.fixRuntimes')}
          </Link>
        </p>
      </AlertDescription>
    </Alert>
  );
}

function OnlineSettings({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  // Keyed by revision, so the saved draft is the one this revision loaded.
  const saved = useMemo<OnlineDraft>(
    () =>
      draftOf(
        agent,
        text(agent.nameText, agent.name),
        agent.descriptionText
          ? text(agent.descriptionText, agent.description ?? '')
          : (agent.description ?? ''),
      ),
    [agent, text],
  );
  const [draft, setDraft] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const dirty = !sameDraft(draft, saved);
  const save = useMutation({
    mutationFn: () =>
      api.updateAgent(agent.id, patchOf(draft, saved, agent.revision)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      await queryClient.invalidateQueries({
        queryKey: agentsKeys.agent(agent.id),
      });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.agentHistory(agent.id),
      });
      void queryClient.invalidateQueries({ queryKey: chatKeys.agents });
      notify.success(t('agentPage.form.saved', { name: draft.name }));
    },
    onError: (error) => notify.error(error),
  });
  return (
    <EditorLayout
      aside={<AgentPreview draft={draft} />}
      bar={
        agent.canEdit ? (
          <SaveBar agentId={agent.id}>
            <Button
              variant='outline'
              disabled={!dirty || save.isPending}
              onClick={() => {
                setDraft(saved);
                setSubmitted(false);
              }}
            >
              {t('agentPage.form.discard')}
            </Button>
            <Button
              disabled={!dirty || save.isPending}
              onClick={() => {
                setSubmitted(true);
                if (Object.keys(problemsOf(draft)).length === 0) save.mutate();
              }}
              data-testid='agent-save'
            >
              {t('agentPage.form.save')}
            </Button>
          </SaveBar>
        ) : null
      }
    >
      <UnavailableAlert agent={agent} />
      {isBuiltin(agent) ? (
        <Alert>
          <InfoIcon />
          <AlertDescription>
            {t('agentPage.detail.builtinNote')}
          </AlertDescription>
        </Alert>
      ) : null}
      {agent.canEdit ? null : <ReadOnlyNote />}
      <OnlineAgentForm
        draft={draft}
        onChange={setDraft}
        disabled={!agent.canEdit || save.isPending}
        submitted={submitted}
      />
    </EditorLayout>
  );
}

function RunnerSettings({
  agent,
}: {
  readonly agent: AgentView;
}): ReactElement {
  const { t } = useTranslation();
  const text = useText();
  const api = useAgentsApi();
  const notify = useNotify();
  const queryClient = useQueryClient();
  const saved = useMemo<RunnerDraft>(() => runnerDraftOf(agent), [agent]);
  const [draft, setDraft] = useState(saved);
  const [submitted, setSubmitted] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const name = text(agent.nameText, agent.name);
  const save = useMutation({
    mutationFn: () => api.updateAgent(agent.id, runnerPatchOf(agent, draft)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
      await queryClient.invalidateQueries({
        queryKey: agentsKeys.agent(agent.id),
      });
      void queryClient.invalidateQueries({
        queryKey: agentsKeys.agentHistory(agent.id),
      });
      notify.success(t('agentPage.form.saved', { name }));
    },
    onError: (error) => notify.error(error),
  });
  return (
    <EditorLayout
      bar={
        agent.canEdit ? (
          <SaveBar agentId={agent.id}>
            <Button
              variant='outline'
              disabled={!dirty || save.isPending}
              onClick={() => {
                setDraft(saved);
                setSubmitted(false);
              }}
            >
              {t('agentPage.form.discard')}
            </Button>
            <Button
              disabled={!dirty || save.isPending}
              onClick={() => {
                setSubmitted(true);
                if (Object.keys(runnerProblemsOf(agent, draft)).length === 0)
                  save.mutate();
              }}
              data-testid='agent-save'
            >
              {t('agentPage.form.save')}
            </Button>
          </SaveBar>
        ) : null
      }
    >
      <UnavailableAlert agent={agent} />
      {agent.canEdit ? null : <ReadOnlyNote />}
      <RunnerAgentForm
        agent={agent}
        name={name}
        draft={draft}
        onChange={setDraft}
        disabled={!agent.canEdit || save.isPending}
        submitted={submitted}
      />
    </EditorLayout>
  );
}

function ReadOnlyNote(): ReactElement {
  const { t } = useTranslation();
  return (
    <p className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'>
      {t('agentPage.detail.readOnly')}
    </p>
  );
}

/** The form on the left, an optional preview on the right, and the bar fixed at the bottom of the page. */
export function EditorLayout({
  aside,
  bar,
  children,
}: {
  readonly aside?: ReactNode;
  readonly bar: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <>
      <div
        className={
          aside
            ? 'grid items-start gap-8 pb-8 lg:grid-cols-[minmax(0,42rem)_minmax(18rem,1fr)]'
            : 'grid max-w-2xl gap-6 pb-8'
        }
      >
        <div className='min-w-0 space-y-6'>{children}</div>
        {aside}
      </div>
      {bar}
    </>
  );
}

/** Who changed the agent last and when, beside what saves or discards the changes. */
export function SaveBar({
  agentId,
  children,
}: {
  readonly agentId: string | null;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t bg-background px-4 py-3 sm:-mx-6 sm:px-6 md:-mx-8 md:px-8'>
      {agentId ? <LastChanged agentId={agentId} /> : null}
      <div className='ml-auto flex gap-2'>{children}</div>
    </div>
  );
}

function LastChanged({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement | null {
  const { t } = useTranslation();
  const format = useFormatters();
  const history = useAgentHistory(agentId);
  const last = history.data?.[0];
  if (!last) return null;
  return (
    <span className='text-sm text-muted-foreground'>
      {last.actorName
        ? t('agentPage.form.lastChanged', {
            name: last.actorName,
            when: format.dateTime(last.createdAt),
          })
        : t('agentPage.form.lastChangedAt', {
            when: format.dateTime(last.createdAt),
          })}
    </span>
  );
}
