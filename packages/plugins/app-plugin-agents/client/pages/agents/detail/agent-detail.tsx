/**
 * Route `/agents/:agentId` (and `/settings/agents/:agentId`): an agent's configuration as a full child page with two
 * tabs — Basic settings (name, good-at, read-only source, effort, who can chat, web search or local coding tool mode,
 * status) and Action permissions (`caller_business` vs `custom`, reusing `@nocobase/app-plugin-authorization`'s
 * permission editor in actions-only mode). Viewers can read both tabs.
 */
import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeftIcon } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { Link, useNavigate, useResolvedPath } from 'react-router';

import {
  DEFAULT_TOOL_POLICY,
  type AgentActionScope,
  type AgentView,
} from '../../../../shared/agents.js';
import type { ModelCheck } from '../../../../shared/models.js';
import { agentsKeys } from '../../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../../components/ag-states.js';
import { AgTag, type Tone } from '../../../components/ag-tag.js';
import { PageContainer } from '../../../components/page-container.js';
import { Button } from '../../../components/ui/button.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../../components/ui/field.js';
import { Input } from '../../../components/ui/input.js';
import { Switch } from '../../../components/ui/switch.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../../components/ui/tabs.js';
import { Textarea } from '../../../components/ui/textarea.js';
import { useSetting } from '../../../hooks/use-access.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { errorText, useNotify } from '../../../hooks/use-notify.js';
import { useAgentActions } from '../../../lib/action-catalog.js';
import { AgentActionEditor } from '../agent-action-editor.js';
import { ChatRolesField, EffortField } from '../agent-fields.js';
import { KindBadge } from '../agent-kind.js';
import {
  kindOf,
  modelIdOf,
  sourceTitle,
  useWhere,
} from '../agent-kind-utils.js';
import {
  chatRolesMissing,
  chatRolesValue,
  DEFAULT_EFFORT,
  type ChatRolesValue,
} from '../agent-settings.js';
import { stateOf, type AgentState } from '../agent-state.js';
import { GoodAtTemplates } from '../good-at-templates.js';
import { useLeaveGuard } from '../../skills/leave-guard.js';
import { unusableReasonText } from '../unusable-reason.js';

const STATE_TONE: Readonly<Record<AgentState, Tone>> = {
  enabled: 'green',
  disabled: 'grey',
  unreported: 'slate',
};

type PermissionMode = 'plan' | 'acceptEdits' | 'bypass';
const PERMISSION_MODES: readonly PermissionMode[] = [
  'plan',
  'acceptEdits',
  'bypass',
];

type DetailTab = 'basic' | 'permissions';

function permissionOf(agent: AgentView): PermissionMode {
  const mode: string =
    agent.toolPolicy?.permissionMode ?? DEFAULT_TOOL_POLICY.permissionMode;
  return PERMISSION_MODES.find((item) => item === mode) ?? 'acceptEdits';
}

/** Render the agentsDetail child page, loading the agent and setting the header breadcrumb. */
export function AgentDetailView({
  agentId,
}: {
  readonly agentId: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const listPath = useResolvedPath('..', { relative: 'path' }).pathname;
  const cached = queryClient
    .getQueryData<AgentView[]>(agentsKeys.agents)
    ?.find((item) => item.id === agentId);
  const detail = useQuery({
    queryKey: agentsKeys.agent(agentId),
    queryFn: () => api.agent(agentId),
    ...(cached
      ? {
          initialData: cached,
          initialDataUpdatedAt: () =>
            queryClient.getQueryState(agentsKeys.agents)?.dataUpdatedAt,
          staleTime: 30_000,
        }
      : {}),
  });

  usePageBreadcrumb([
    { label: t('agents.title'), to: listPath },
    { label: detail.data?.name ?? t('agents.title') },
  ]);

  if (detail.isError && !detail.data)
    return (
      <PageContainer>
        <AgLoadError
          title={t('agents.loadFailed')}
          error={detail.error}
          onRetry={() => void detail.refetch()}
        />
        <Button
          variant='outline'
          size='sm'
          nativeButton={false}
          render={<Link to={listPath} />}
        >
          {t('actions.back')}
        </Button>
      </PageContainer>
    );

  if (!detail.data)
    return (
      <PageContainer>
        <AgListSkeleton rows={6} />
      </PageContainer>
    );

  return (
    <AgentDetailBody
      key={detail.data.id}
      agent={detail.data}
      listPath={listPath}
    />
  );
}

function AgentDetailBody({
  agent,
  listPath,
}: {
  readonly agent: AgentView;
  readonly listPath: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const kind = kindOf(agent);
  const readOnly = !agent.canEdit;

  const initialScope: AgentActionScope = agent.actionScope ?? 'custom';
  const [tab, setTab] = useState<DetailTab>('basic');
  const [actionScope, setActionScope] =
    useState<AgentActionScope>(initialScope);
  const [actions, setActions] = useState<readonly string[]>(agent.actions);
  const [name, setName] = useState(agent.name);
  const [goodAt, setGoodAt] = useState(() => agent.description ?? '');
  const [effort, setEffort] = useState<string>(agent.effort ?? DEFAULT_EFFORT);
  const [enabled, setEnabled] = useState(agent.status !== 'disabled');
  const [roles, setRoles] = useState<ChatRolesValue>(() =>
    chatRolesValue(agent.chatRoles),
  );
  const [webSearch, setWebSearch] = useState(agent.chat?.webSearch ?? true);
  const [permission, setPermission] = useState<PermissionMode>(() =>
    permissionOf(agent),
  );
  const [submitted, setSubmitted] = useState(false);
  const webSearchSupported = useWebSearchSupport(agent);
  const actionOptions = useAgentActions();

  const syncDraft = (next: AgentView) => {
    setActionScope(next.actionScope ?? 'custom');
    setActions(next.actions);
    setName(next.name);
    setGoodAt(next.description ?? '');
    setEffort(next.effort ?? DEFAULT_EFFORT);
    setEnabled(next.status !== 'disabled');
    setRoles(chatRolesValue(next.chatRoles));
    setWebSearch(next.chat?.webSearch ?? true);
    setPermission(permissionOf(next));
    setSubmitted(false);
  };

  const scopeChanged = actionScope !== initialScope;
  const actionsChanged =
    actions.length !== agent.actions.length ||
    actions.some((key) => !agent.actions.includes(key));
  const dirty =
    !readOnly &&
    (scopeChanged ||
      actionsChanged ||
      name !== agent.name ||
      goodAt !== (agent.description ?? '') ||
      effort !== (agent.effort ?? DEFAULT_EFFORT) ||
      enabled !== (agent.status !== 'disabled') ||
      JSON.stringify(roles) !==
        JSON.stringify(chatRolesValue(agent.chatRoles)) ||
      (kind === 'chat'
        ? webSearch !== (agent.chat?.webSearch ?? true)
        : permission !== permissionOf(agent)));

  const hasRiskyPermissionChange = useMemo(() => {
    if (
      readOnly ||
      actionScope !== 'custom' ||
      (!scopeChanged && !actionsChanged) ||
      !actionOptions
    )
      return false;
    const baseline =
      initialScope === 'custom' ? new Set(agent.actions) : new Set<string>();
    const optionByKey = new Map(
      actionOptions.map((option) => [option.key, option]),
    );
    return actions.some((key) => {
      if (baseline.has(key)) return false;
      const option = optionByKey.get(key);
      return option?.risk === 'high' || option?.surface === 'settings';
    });
  }, [
    readOnly,
    actionScope,
    scopeChanged,
    actionsChanged,
    actionOptions,
    initialScope,
    agent.actions,
    actions,
  ]);

  const guard = useLeaveGuard(dirty);
  const nameMissing = name.trim() === '';
  const rolesMissing = chatRolesMissing(roles);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: agentsKeys.agents });
    void queryClient.invalidateQueries({
      queryKey: agentsKeys.availableModelsAll,
    });
    void queryClient.invalidateQueries({ queryKey: ['agents', 'chat'] });
  };

  const save = useMutation({
    mutationFn: (target: AgentView) =>
      api.updateAgent(target.id, {
        ...(name.trim() !== target.name ? { name: name.trim() } : {}),
        ...(scopeChanged ? { actionScope } : {}),
        ...(actionsChanged ? { actions } : {}),
        description: goodAt.trim() || null,
        effort: effort === DEFAULT_EFFORT ? null : effort,
        enabled,
        chatRoles: roles.audience === 'roles' ? [...roles.roles] : null,
        ...(kind === 'chat'
          ? { webSearch: webSearchSupported && webSearch }
          : permission !== permissionOf(target)
            ? { permissionMode: permission }
            : {}),
        expectedRevision: target.revision,
      }),
    onSuccess: async (saved) => {
      const merged: AgentView = {
        ...agent,
        ...saved,
        ...(saved.chat && agent.chat
          ? { chat: { ...agent.chat, ...saved.chat } }
          : {}),
      };
      await queryClient.cancelQueries({ queryKey: agentsKeys.agents });
      await queryClient.cancelQueries({
        queryKey: agentsKeys.agent(saved.id),
      });
      queryClient.setQueryData<AgentView[]>(agentsKeys.agents, (current) =>
        current?.map((item) =>
          item.id === saved.id ? { ...item, ...merged } : item,
        ),
      );
      queryClient.setQueryData<AgentView>(agentsKeys.agent(saved.id), (prev) =>
        prev ? { ...prev, ...merged } : merged,
      );
      syncDraft(merged);
      notify.success(t('agents.edit.done', { name: merged.name }));
      void refresh();
    },
    onError: (error) => notify.error(error),
  });

  const discard = () => {
    syncDraft(agent);
  };

  const leave = () => {
    void navigate(listPath);
  };

  const state = stateOf(agent);
  const modelId = modelIdOf(agent);
  const subtitle =
    kind === 'chat'
      ? t('agents.source.chatSubtitle', { service: sourceTitle(agent) })
      : t('agents.source.codingSubtitle', { tool: sourceTitle(agent) });

  return (
    <PageContainer data-testid='agent-detail-page' className='gap-4'>
      <header className='flex flex-wrap items-start justify-between gap-3'>
        <div className='min-w-0 space-y-1'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
            <h1 className='min-w-0 text-xl font-semibold tracking-tight break-words'>
              {agent.name}
            </h1>
            <KindBadge kind={kind} />
            {modelId ? (
              <code className='max-w-full truncate rounded bg-muted px-1.5 py-0.5 font-mono text-xs whitespace-nowrap text-muted-foreground'>
                {modelId}
              </code>
            ) : null}
            <AgTag tone={STATE_TONE[state]} dot>
              {t(`agents.state.${state}`)}
            </AgTag>
          </div>
          <p className='text-sm text-muted-foreground'>{subtitle}</p>
        </div>
        <Button
          variant='outline'
          size='sm'
          type='button'
          disabled={save.isPending}
          onClick={leave}
          data-testid='agent-detail-back'
        >
          <ArrowLeftIcon data-icon='inline-start' />
          {t('actions.back')}
        </Button>
      </header>

      <form
        id='agent-detail-form'
        className='min-w-0 space-y-6'
        onSubmit={(event) => {
          event.preventDefault();
          if (readOnly) return;
          setSubmitted(true);
          if (rolesMissing || nameMissing) {
            setTab('basic');
            return;
          }
          save.mutate(agent);
        }}
      >
        <Tabs
          value={tab}
          onValueChange={(value) =>
            setTab(value === 'permissions' ? 'permissions' : 'basic')
          }
        >
          <TabsList variant='line' className='w-full justify-start border-b'>
            <TabsTrigger value='basic' data-testid='agent-tab-basic'>
              {t('agents.detail.tabs.basic')}
            </TabsTrigger>
            <TabsTrigger
              value='permissions'
              data-testid='agent-tab-permissions'
            >
              {t('agents.detail.tabs.permissions')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value='basic' className='pt-5'>
            <fieldset disabled={readOnly} className='contents'>
              <FieldGroup className='max-w-2xl'>
                {readOnly ? (
                  <p
                    className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'
                    data-testid='agent-summary'
                  >
                    {t('agents.detail.readOnly')}
                  </p>
                ) : null}
                <Field
                  data-invalid={submitted && nameMissing ? true : undefined}
                >
                  <FieldLabel htmlFor='agent-name'>
                    {t('agents.settings.name')}
                  </FieldLabel>
                  <Input
                    id='agent-name'
                    value={name}
                    maxLength={200}
                    required
                    aria-invalid={submitted && nameMissing ? true : undefined}
                    aria-describedby={
                      submitted && nameMissing ? 'agent-name-error' : undefined
                    }
                    onChange={(event) => setName(event.target.value)}
                    data-testid='agent-name'
                  />
                  {submitted && nameMissing ? (
                    <FieldError id='agent-name-error'>
                      {t('agents.settings.nameRequired')}
                    </FieldError>
                  ) : null}
                </Field>
                <Field>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <FieldLabel htmlFor='agent-good-at'>
                      {t('agents.columns.goodAt')}
                    </FieldLabel>
                    {kind === 'coding' && !readOnly ? (
                      <GoodAtTemplates
                        value={goodAt}
                        onChange={setGoodAt}
                        disabled={save.isPending}
                      />
                    ) : null}
                  </div>
                  <Textarea
                    id='agent-good-at'
                    rows={3}
                    value={goodAt}
                    onChange={(event) => setGoodAt(event.target.value)}
                    data-testid='agent-good-at'
                  />
                  <FieldDescription>{t('agents.goodAtHint')}</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel>{t('agents.source.label')}</FieldLabel>
                  {kind === 'chat' ? (
                    <ChatSource agent={agent} />
                  ) : (
                    <CodingSource agent={agent} />
                  )}
                  <FieldDescription>
                    {t('agents.source.readOnly')}
                  </FieldDescription>
                </Field>
                <div className='grid gap-4 sm:grid-cols-2'>
                  {agent.efforts.length > 0 ? (
                    <EffortField
                      id='agent-effort'
                      efforts={agent.efforts}
                      value={effort}
                      onChange={setEffort}
                      defaultLabel={
                        kind === 'chat'
                          ? t('agents.effortModelDefault')
                          : t('agents.effort.default')
                      }
                      disabled={readOnly}
                    />
                  ) : null}
                  <ChatRolesField
                    id='agent-chat-roles-select'
                    value={roles}
                    onChange={setRoles}
                    showError={submitted}
                    disabled={readOnly}
                  />
                </div>
                {kind === 'chat' ? (
                  <Field>
                    <FieldLabel>{t('agents.settings.capabilities')}</FieldLabel>
                    <div className='divide-y rounded-lg border'>
                      <label className='flex items-center gap-3 px-3 py-2.5'>
                        <span className='min-w-0 flex-1'>
                          <span className='block'>
                            {t('agents.settings.webSearch')}
                          </span>
                          <span
                            className='block text-xs text-muted-foreground'
                            data-testid='agent-web-search-hint'
                          >
                            {webSearchSupported
                              ? t('agents.settings.webSearchHint')
                              : t('agents.settings.webSearchUnsupported')}
                          </span>
                        </span>
                        <Switch
                          checked={webSearchSupported && webSearch}
                          disabled={readOnly || !webSearchSupported}
                          onCheckedChange={(checked: boolean) =>
                            setWebSearch(checked)
                          }
                          aria-label={t('agents.settings.webSearch')}
                          data-testid='agent-web-search'
                        />
                      </label>
                      <div className='px-3 py-2.5'>
                        <span className='block'>
                          {t('agents.settings.sandbox')}
                        </span>
                        <span className='block text-xs text-muted-foreground'>
                          {t('agents.settings.sandboxHint')}
                        </span>
                      </div>
                    </div>
                  </Field>
                ) : (
                  <Field>
                    <FieldLabel id='agent-permission-label'>
                      {t('agents.settings.permission')}
                    </FieldLabel>
                    <Tabs
                      value={permission}
                      onValueChange={(value) => {
                        if (
                          !readOnly &&
                          PERMISSION_MODES.includes(value as PermissionMode)
                        )
                          setPermission(value as PermissionMode);
                      }}
                    >
                      <TabsList aria-labelledby='agent-permission-label'>
                        {PERMISSION_MODES.map((mode) => (
                          <TabsTrigger
                            key={mode}
                            value={mode}
                            disabled={readOnly}
                            data-testid={`agent-permission-${mode}`}
                          >
                            {t(`agents.settings.permissions.${mode}`)}
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </Tabs>
                    <FieldDescription>
                      {t(`agents.settings.permissionHints.${permission}`)}
                    </FieldDescription>
                  </Field>
                )}
                <Field className='gap-2'>
                  <div className='flex items-center gap-2'>
                    <Switch
                      id='agent-enabled'
                      checked={enabled}
                      disabled={readOnly}
                      aria-describedby={
                        readOnly ? undefined : 'agent-enabled-hint'
                      }
                      onCheckedChange={(checked: boolean) =>
                        setEnabled(checked)
                      }
                    />
                    <FieldLabel htmlFor='agent-enabled'>
                      {t('agents.edit.enabled')}
                    </FieldLabel>
                  </div>
                  {readOnly ? null : (
                    <FieldDescription id='agent-enabled-hint'>
                      {t('agents.menu.statusHint')}
                    </FieldDescription>
                  )}
                </Field>
                {agent.personalOnly ? (
                  <p className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'>
                    {t('agents.enable.personalOnly')}
                  </p>
                ) : null}
              </FieldGroup>
            </fieldset>
          </TabsContent>

          <TabsContent value='permissions' className='pt-5'>
            <AgentActionEditor
              scope={actionScope}
              onScopeChange={setActionScope}
              value={actions}
              onChange={setActions}
              disabled={readOnly}
            />
          </TabsContent>
        </Tabs>

        {dirty && !readOnly ? (
          <div
            data-testid='agent-detail-save-bar'
            className='sticky bottom-3 z-10 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-card-foreground shadow-sm'
          >
            <span
              role='status'
              className='mr-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground'
            >
              <span
                aria-hidden='true'
                className={
                  hasRiskyPermissionChange
                    ? 'size-1.5 rounded-full bg-destructive'
                    : 'size-1.5 rounded-full bg-amber-500'
                }
              />
              {hasRiskyPermissionChange
                ? t('agents.detail.unsavedRisky')
                : t('agents.detail.unsaved')}
            </span>
            <div className='flex flex-wrap items-center gap-2'>
              <Button
                variant='ghost'
                type='button'
                disabled={save.isPending}
                onClick={discard}
                data-testid='agent-detail-discard'
              >
                {t('agents.detail.discard')}
              </Button>
              <Button
                type='submit'
                disabled={save.isPending}
                data-testid='agent-detail-save'
              >
                {t('actions.save')}
              </Button>
            </div>
          </div>
        ) : null}
      </form>
      {guard.dialog}
    </PageContainer>
  );
}

function SourceBox({
  label,
  title,
  model,
  children,
}: {
  readonly label: string;
  readonly title: string;
  readonly model: string | null;
  readonly children?: ReactElement | null;
}): ReactElement {
  return (
    <div
      className='divide-y rounded-lg border bg-muted/30'
      data-testid='agent-detail-source'
    >
      <div className='flex min-w-0 flex-wrap items-baseline gap-x-4 gap-y-1 px-3 py-2.5'>
        <span className='text-muted-foreground'>{label}</span>
        <span className='font-medium'>{title}</span>
        {model ? (
          <span
            className='font-mono text-sm break-all text-muted-foreground'
            data-testid='agent-detail-model'
          >
            {model}
          </span>
        ) : null}
      </div>
      {children}
    </div>
  );
}

function useWebSearchSupport(agent: AgentView): boolean {
  const api = useAgentsApi();
  const catalog = useQuery({
    queryKey: agentsKeys.models,
    queryFn: () => api.models(),
    enabled: !!agent.chat,
    retry: false,
  });
  if (!agent.chat) return true;
  const capabilities = catalog.data?.services
    .find((service) => service.name === agent.chat?.modelService)
    ?.models.find((model) => model.value === agent.chat?.model)?.capabilities;
  return capabilities?.webSearch !== false;
}

function ChatSource({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const canTest = useSetting('agents.services', 'manage');
  const [result, setResult] = useState<ModelCheck | null>(null);
  const check = useMutation({
    mutationFn: () =>
      api.checkConnection({
        service: agent.chat?.modelService ?? '',
        model: agent.chat?.model ?? '',
        kind: 'chat',
      }),
    onSuccess: setResult,
    onError: (error) =>
      setResult({
        ok: false,
        message: errorText(t, error, t('common.requestFailed')),
      }),
  });
  const unavailable = unusableReasonText(agent, sourceTitle(agent))?.short;
  const state = result
    ? result.ok
      ? { ok: true, text: t('agents.source.testOk') }
      : {
          ok: false,
          text: t('agents.source.testFailed', {
            message: result.message ?? '',
          }),
        }
    : unavailable
      ? { ok: false, text: t(unavailable.key, unavailable.values) }
      : { ok: true, text: t('agents.source.keySet') };
  return (
    <SourceBox
      label={t('agents.source.service')}
      title={sourceTitle(agent)}
      model={agent.chat?.model ?? null}
    >
      <div className='flex flex-wrap items-center gap-3 px-3 py-2'>
        <span className='flex min-w-0 flex-1 items-center gap-2 text-sm'>
          <span
            aria-hidden='true'
            className={
              state.ok
                ? 'size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.16_150)]'
                : 'size-1.5 shrink-0 rounded-full bg-orange-500'
            }
          />
          <span className='break-words' data-testid='agent-connection'>
            {state.text}
          </span>
        </span>
        {canTest ? (
          <Button
            variant='outline'
            size='sm'
            type='button'
            disabled={check.isPending || agent.serviceTitle === null}
            onClick={() => check.mutate()}
            data-testid='agent-test-connection'
          >
            {t('agents.source.test')}
          </Button>
        ) : null}
      </div>
    </SourceBox>
  );
}

function CodingSource({ agent }: { readonly agent: AgentView }): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const where = useWhere();
  const { runners } = agent;
  const online = runners.team + runners.personal > 0;
  return (
    <SourceBox
      label={t('agents.source.tool')}
      title={sourceTitle(agent)}
      model={modelIdOf(agent)}
    >
      <div className='flex flex-wrap items-center gap-2 px-3 py-2 text-sm'>
        <span
          aria-hidden='true'
          className={
            online
              ? 'size-1.5 shrink-0 rounded-full bg-[oklch(0.65_0.16_150)]'
              : 'size-1.5 shrink-0 rounded-full bg-muted-foreground/50'
          }
        />
        <span className='text-muted-foreground'>
          {t('agents.source.runners')}
        </span>
        <span>{where(agent)}</span>
        {runners.names.length ? (
          <span className='min-w-0 break-words text-muted-foreground'>
            {runners.names.join(', ')}
          </span>
        ) : null}
      </div>
    </SourceBox>
  );
}
