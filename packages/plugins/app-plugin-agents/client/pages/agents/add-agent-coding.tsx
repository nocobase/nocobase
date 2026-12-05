/**
 * The Coding Agent side of "Add agent": the coding tools runtimes report as sources (`GET /api/agents/availableModels`,
 * grouped by tool). A tool a runtime has ready lists the models that have no agent yet, each with what the application
 * or the model catalog suggests it is good at; a tool that needs signing in, is too old or failed detection is
 * unavailable, with its command and a way to check again. `RuntimeForm` connects a runtime in place, as the Runtimes
 * page's "Add runtime" does (`runtimes/connect.tsx`): choose the tools, run the install command, then see what the
 * runtime found once it connects — asked every 3 seconds and at once when the server announces a runtime.
 */
import {
  AGENT_TOOLS,
  DEFAULT_AGENT_TOOLS,
  type AgentTool,
  type ToolInfo,
} from '@nocobase/agent-protocol';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { cn } from 'cn';

import type {
  AgentView,
  AvailableModel,
  AvailableModelGroup,
} from '../../../shared/agents.js';
import {
  agentNameOf,
  modelLabel,
  normalizeModel,
  providerQualified,
  TOOL_LABELS,
  TOOL_SIGN_IN,
} from '../../../shared/model-catalog.js';
import type { RegistrationToken, RunnerTrust } from '../../../shared/runners.js';
import { RUNNERS_TOPIC } from '../../../shared/realtime.js';
import { agentsKeys } from '../../api/keys.js';
import { AgTag } from '../../components/ag-tag.js';
import { AgentPromptCallout } from '../../components/agent-prompt-callout.js';
import { CommandLine } from '../../components/command-line.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { Spinner } from '../../components/ui/spinner.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { errorText } from '../../hooks/use-notify.js';
import { useRealtimeTopic } from '../../hooks/use-realtime-topic.js';
import { useServerUrl } from '../../hooks/use-server-url.js';
import { useFormatters } from '../../lib/format.js';
import { guessSystem, installCommand, INSTALL_SYSTEMS } from '../../lib/install.js';
import { modelSuggestion } from '../../model-suggestion.js';
import { stateOf } from './agent-state.js';
import {
  UNAVAILABLE_ID,
  type AddedAgent,
  type AddOutcome,
  type AvailableSource,
  type KindSources,
  type SourceEvents,
  type SourceModel,
  type UnavailableSource,
} from './add-agent-sources.js';

/** How often the form asks for runtimes while it waits, besides the realtime announcement. */
const WAIT_POLL_MS = 3000;
/** One page holds every model of a tool the drawer lists. */
const ROWS_PAGE_SIZE = 200;
/** The coding tools shown before "More". */
const TOOLS_SHOWN = 6;

const keyOf = (tool: AgentTool, model: string) => `${tool}\u0000${model}`;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

function rowName(row: AvailableModel): { label: string; id: string } {
  if (providerQualified(row.tool))
    return {
      label: modelLabel(row.tool, row.model),
      id: normalizeModel(row.tool, row.model),
    };
  const label = agentNameOf(row.tool, row.model, row.displayModel).replace(
    `${TOOL_LABELS[row.tool]} · `,
    '',
  );
  return { label, id: label === row.model ? '' : row.model };
}

export function useCodingSources({
  agents,
  active,
}: {
  readonly agents: readonly AgentView[];
  readonly active: boolean;
}): KindSources & {
  readonly canAddSource: boolean;
  readonly groups: readonly AvailableModelGroup[];
  readonly add: (keys: readonly string[]) => Promise<AddOutcome>;
} {
  const { t, i18n } = useTranslation();
  const api = useAgentsApi();
  const canManage = useSetting('agents.runners', 'manage');
  const groupsQuery = useQuery({
    queryKey: agentsKeys.availableModelGroups('', ''),
    queryFn: () => api.availableModelGroups({}),
    enabled: active,
  });
  const groups = groupsQuery.data?.data ?? [];
  const rowQueries = useQueries({
    queries: groups.map((group) => ({
      queryKey: agentsKeys.availableModelRows(group.tool, '', ''),
      queryFn: () =>
        api.availableModelRows(group.tool, {
          page: 1,
          pageSize: ROWS_PAGE_SIZE,
        }),
      enabled: active && group.modelCount > 0,
    })),
  });
  const rowsOf = (index: number): readonly AvailableModel[] =>
    rowQueries[index]?.data?.data ?? [];
  const recheck = () => {
    void groupsQuery.refetch();
    for (const query of rowQueries) void query.refetch();
  };

  const available: AvailableSource[] = [];
  const unavailable: UnavailableSource[] = [];
  const added: AddedAgent[] = [];
  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  groups.forEach((group, index) => {
    const rows = rowsOf(index);
    for (const row of rows) {
      const agent = row.agentId ? byId.get(row.agentId) : undefined;
      if (agent)
        added.push({
          id: agent.id,
          name: agent.name,
          state: stateOf(agent),
          modelId: row.model,
          auto: row.recommended,
        });
    }
    const runners = t('agents.available.runners', {
      count: group.runnerCount,
    });
    if (group.status === 'available') {
      available.push({
        id: group.tool,
        title: TOOL_LABELS[group.tool],
        subtitle: runners,
        models: rows
          .filter((row) => !row.agentId && row.availability === 'available')
          .map((row): SourceModel => {
            const name = rowName(row);
            return {
              key: keyOf(row.tool, row.model),
              label: name.label,
              id: name.id,
              goodAt: modelSuggestion(row, i18n.language, t),
              tags: [],
            };
          }),
      });
      return;
    }
    unavailable.push({
      id: group.tool,
      title: TOOL_LABELS[group.tool],
      subtitle: runners,
      reason: t(`agents.available.status.${group.status}`),
      models: rows.map((row) => rowName(row).label),
      fix: <ToolFix group={group} onRecheck={recheck} />,
    });
  });

  async function add(keys: readonly string[]): Promise<AddOutcome> {
    const rows = new Map(
      groups.flatMap((_group, index) =>
        rowsOf(index).map((row) => [keyOf(row.tool, row.model), row] as const),
      ),
    );
    type Result =
      | { readonly key: string; readonly agent: { readonly id: string } }
      | { readonly key: string; readonly error: unknown };
    const results = await Promise.all(
      keys.map(async (key): Promise<Result> => {
        const row = rows.get(key);
        try {
          if (!row) throw new Error(key);
          const goodAt = modelSuggestion(row, i18n.language, t).trim();
          const agent = await api.createRunnerAgent({
            tool: row.tool,
            model: row.model,
            ...(row.displayModel ? { displayModel: row.displayModel } : {}),
            description: goodAt || null,
            effort: null,
          });
          return { key, agent };
        } catch (error) {
          return { key, error };
        }
      }),
    );
    return {
      created: results.flatMap((result) =>
        'agent' in result ? [result.agent] : [],
      ),
      failed: new Map(
        results.flatMap((result) =>
          'error' in result ? [[result.key, result.error] as const] : [],
        ),
      ),
    };
  }

  const firstRowsLoading = rowQueries.some(
    (query) => query.isPending && query.fetchStatus !== 'idle',
  );
  return {
    loading:
      active &&
      ((!groupsQuery.data && !groupsQuery.isError) || firstRowsLoading),
    error:
      groupsQuery.isError && !groupsQuery.data ? groupsQuery.error : null,
    retry: () => void groupsQuery.refetch(),
    available,
    unavailable,
    added,
    canAddSource: canManage,
    groups,
    add,
  };
}

/** What fixes a tool no runtime can run now: sign in, upgrade, or look at what failed; then check again. */
function ToolFix({
  group,
  onRecheck,
}: {
  readonly group: AvailableModelGroup;
  readonly onRecheck: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const command = TOOL_SIGN_IN[group.tool];
  const recheck = (
    <Button
      type='button'
      size='sm'
      variant='outline'
      onClick={onRecheck}
      data-testid={`add-agent-recheck-${group.tool}`}
    >
      {t('agents.add.fix.recheck')}
    </Button>
  );
  if (group.status === 'needsSetup' && command)
    return (
      <div className='space-y-2'>
        <p className='text-xs text-muted-foreground'>
          {t('agents.add.fix.runOnRuntime')}
        </p>
        <CommandLine command={command} />
        {recheck}
      </div>
    );
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <span className='text-xs text-muted-foreground'>
        {group.status === 'versionTooOld'
          ? t('agents.available.upgradeAdvice')
          : (group.statusDetail ?? t('agents.available.noDetail'))}
      </span>
      {recheck}
    </div>
  );
}

/** What the drawer knew of the tools when the install command was made, to tell new tools from known ones. */
interface Before {
  readonly runners: ReadonlySet<string>;
  readonly groups: ReadonlyMap<AgentTool, AvailableModelGroup>;
}

/**
 * Connects a runtime in place, in three steps: the coding tools and usage scope, the install command, then the
 * connection's result — each tool it found as new, already listed (one more runtime), or needing sign-in.
 */
export function RuntimeForm({
  first,
  groups,
  events,
}: {
  readonly first: boolean;
  readonly groups: readonly AvailableModelGroup[];
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const canShare = useSetting('agents.runners', 'manage');
  const [tools, setTools] = useState<readonly AgentTool[]>(DEFAULT_AGENT_TOOLS);
  const [allTools, setAllTools] = useState(false);
  const [trust, setTrust] = useState<RunnerTrust>('ownerOnly');
  const [slots, setSlots] = useState('3');
  const [step, setStep] = useState<'choose' | 'install'>('choose');
  const [before, setBefore] = useState<Before | null>(null);
  const slotsInvalid = !(
    Number.isInteger(Number(slots)) &&
    Number(slots) >= 1 &&
    Number(slots) <= 64
  );
  const create = useMutation({
    mutationFn: async () => {
      const runners = await api.runners();
      const token = await api.createRegistrationToken({
        trust: canShare ? trust : 'ownerOnly',
        enabledTools: tools,
        slots: Number(slots),
      });
      setBefore({
        runners: new Set(runners.map((runner) => runner.id)),
        groups: new Map(groups.map((group) => [group.tool, group])),
      });
      return token;
    },
    onSuccess: () => setStep('install'),
  });
  const shownTools = allTools ? AGENT_TOOLS : AGENT_TOOLS.slice(0, TOOLS_SHOWN);
  const scope = t(`runtimes.trust.${canShare ? trust : 'ownerOnly'}`);
  return (
    <div className='space-y-2 px-3 py-3.5 sm:pl-9' data-testid='add-agent-runtime-form'>
      {first ? (
        <p className='pb-1 text-xs text-muted-foreground'>
          {t('agents.add.runtime.intro')}
        </p>
      ) : null}
      <Step
        n={1}
        state={step === 'choose' ? 'current' : 'done'}
        title={t('agents.add.runtime.chooseTitle')}
        summary={
          step === 'choose'
            ? ''
            : `${tools.map((tool) => TOOL_LABELS[tool]).join(', ')} · ${scope} · ${t('agents.add.runtime.slotsSummary', { slots })}`
        }
        onEdit={
          step === 'choose'
            ? undefined
            : () => {
                setStep('choose');
                create.reset();
              }
        }
      >
        <div className='space-y-4'>
          <Field data-invalid={tools.length === 0 || undefined}>
            <FieldLabel>{t('connect.tools')}</FieldLabel>
            <div className='flex flex-wrap gap-1.5'>
              {shownTools.map((tool) => {
                const on = tools.includes(tool);
                return (
                  <button
                    key={tool}
                    type='button'
                    aria-pressed={on}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm transition-colors',
                      on
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'hover:bg-muted/50',
                    )}
                    onClick={() =>
                      setTools(
                        AGENT_TOOLS.filter((candidate) =>
                          candidate === tool ? !on : tools.includes(candidate),
                        ),
                      )
                    }
                    data-testid={`add-agent-tool-${tool}`}
                  >
                    {on ? <CheckIcon className='size-3.5' /> : null}
                    {t(`tools.${tool}`)}
                  </button>
                );
              })}
              {allTools ? null : (
                <button
                  type='button'
                  className='rounded-md border border-dashed px-2.5 py-1 text-sm text-muted-foreground'
                  onClick={() => setAllTools(true)}
                >
                  {t('agents.add.runtime.moreTools', {
                    count: AGENT_TOOLS.length - TOOLS_SHOWN,
                  })}
                </button>
              )}
            </div>
            {tools.length === 0 ? (
              <FieldError>{t('connect.toolsRequired')}</FieldError>
            ) : (
              <FieldDescription>{t('connect.toolsHint')}</FieldDescription>
            )}
          </Field>
          {canShare ? (
            <FieldSet>
              <FieldLegend variant='label'>
                {t('runtimes.trust.label')}
              </FieldLegend>
              <RadioGroup
                value={trust}
                onValueChange={(value) =>
                  setTrust(value === 'team' ? 'team' : 'ownerOnly')
                }
              >
                {(['ownerOnly', 'team'] as const).map((level) => (
                  <Field key={level} orientation='horizontal'>
                    <RadioGroupItem
                      value={level}
                      id={`add-agent-trust-${level}`}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={`add-agent-trust-${level}`}>
                        {t(`runtimes.trust.${level}`)}
                      </FieldLabel>
                      <FieldDescription>
                        {t(`runtimes.trust.${level}Hint`)}
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                ))}
              </RadioGroup>
            </FieldSet>
          ) : null}
          <Field data-invalid={slotsInvalid || undefined} className='max-w-52'>
            <FieldLabel htmlFor='add-agent-slots'>{t('connect.slots')}</FieldLabel>
            <Input
              id='add-agent-slots'
              inputMode='numeric'
              className='w-24'
              value={slots}
              aria-invalid={slotsInvalid || undefined}
              onChange={(event) => setSlots(event.target.value)}
            />
          </Field>
          <p className='text-xs text-muted-foreground'>
            {t('runtimes.trust.isolationHint')}
          </p>
          {create.isError ? (
            <p role='alert' className='text-xs text-destructive'>
              {errorText(t, create.error, messageOf(create.error))}
            </p>
          ) : null}
          <Button
            type='button'
            size='sm'
            disabled={tools.length === 0 || slotsInvalid || create.isPending}
            onClick={() => create.mutate()}
            data-testid='add-agent-runtime-generate'
          >
            {create.isPending ? <Spinner data-icon='inline-start' /> : null}
            {t('connect.createCredential')}
          </Button>
        </div>
      </Step>
      {step === 'install' && create.data && before ? (
        <Connection
          token={create.data}
          before={before}
          events={events}
          onChooseAgain={() => {
            setStep('choose');
            create.reset();
          }}
        />
      ) : (
        <>
          <Step
            n={2}
            state='locked'
            title={t('agents.add.runtime.installTitle')}
            summary={t('agents.add.runtime.installLocked')}
          />
          <Step n={3} state='locked' title={t('agents.add.runtime.waitTitle')} />
        </>
      )}
    </div>
  );
}

function Step({
  n,
  state,
  title,
  summary = '',
  onEdit,
  children,
}: {
  readonly n: number;
  readonly state: 'current' | 'done' | 'locked';
  readonly title: string;
  readonly summary?: string;
  readonly onEdit?: () => void;
  readonly children?: ReactNode;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <section
      className='overflow-hidden rounded-lg border'
      data-step={n}
      data-state={state}
    >
      <div
        className={cn(
          'flex min-w-0 items-center gap-2.5 px-3 py-2 text-sm',
          state === 'locked' && 'text-muted-foreground',
        )}
      >
        <span
          className={cn(
            'flex size-5 shrink-0 items-center justify-center rounded-full text-xs',
            state === 'current'
              ? 'bg-primary text-primary-foreground'
              : state === 'done'
                ? 'bg-[oklch(0.6_0.15_150)] text-white'
                : 'bg-muted',
          )}
        >
          {state === 'done' ? <CheckIcon className='size-3' /> : n}
        </span>
        <span className='shrink-0 font-medium'>{title}</span>
        <span className='min-w-0 flex-1 truncate text-xs text-muted-foreground'>
          {summary}
        </span>
        {onEdit ? (
          <Button
            type='button'
            variant='link'
            size='sm'
            className='h-auto p-0 text-xs'
            onClick={onEdit}
          >
            {t('agents.add.runtime.change')}
          </Button>
        ) : null}
      </div>
      {state === 'current' && children ? (
        <div className='border-t px-3 py-3 sm:pl-10'>{children}</div>
      ) : null}
    </section>
  );
}

/** What one tool of the runtime that connected turned out to be. */
interface Found {
  readonly tool: AgentTool;
  readonly version: string;
  readonly ready: boolean;
  /** Already a source before the runtime connected. */
  readonly known: AvailableModelGroup | undefined;
  readonly models: number;
}

function foundTools(
  token: RegistrationToken,
  tools: readonly ToolInfo[],
  before: Before,
): Found[] {
  return (token.enabledTools ?? AGENT_TOOLS).flatMap((tool) => {
    const info = tools.find((item) => item.kind === tool);
    if (!info || info.status === 'notInstalled') return [];
    if (!info.status && !info.version && !info.authenticated) return [];
    return [
      {
        tool,
        version: info.version ?? '',
        ready: info.status ? info.status === 'ready' : info.authenticated,
        known: before.groups.get(tool),
        models: info.models?.length ?? 0,
      },
    ];
  });
}

/** Steps 2 and 3: the install command, then waiting for the runtime and what it found. */
function Connection({
  token,
  before,
  events,
  onChooseAgain,
}: {
  readonly token: RegistrationToken;
  readonly before: Before;
  readonly events: SourceEvents;
  readonly onChooseAgain: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const format = useFormatters();
  const server = useServerUrl();
  const [system, setSystem] = useState(() =>
    guessSystem(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  );
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
    refetchInterval: (query) =>
      query.state.data?.some((runner) => !before.runners.has(runner.id))
        ? false
        : WAIT_POLL_MS,
  });
  const connected = runners.data?.find(
    (runner) => !before.runners.has(runner.id),
  );
  useRealtimeTopic(connected ? null : RUNNERS_TOPIC, () => {
    void runners.refetch();
  });
  // Its tools are read from the runtime itself, again while it is still checking them.
  const detail = useQuery({
    queryKey: agentsKeys.runner(connected?.id ?? ''),
    queryFn: () => api.runner(connected!.id),
    enabled: connected !== undefined,
    refetchInterval: (query) => {
      const tools = query.state.data?.tools;
      return !tools ||
        tools.length === 0 ||
        tools.some((tool) => tool.status === 'checking')
        ? WAIT_POLL_MS
        : false;
    },
  });
  const tools = detail.data?.tools;
  const checking =
    !tools ||
    tools.length === 0 ||
    tools.some((tool) => tool.status === 'checking');
  const found = tools && !checking ? foundTools(token, tools, before) : null;
  const name = connected?.name ?? '';
  const toolsText = (token.enabledTools ?? AGENT_TOOLS)
    .map((tool) => t(`tools.${tool}`))
    .join(', ');

  async function goToModels(): Promise<void> {
    if (!found) return;
    await queryClient.invalidateQueries({
      queryKey: agentsKeys.availableModelsAll,
    });
    const ready = found.filter((tool) => tool.ready);
    const needs = found.filter((tool) => !tool.ready);
    events.onRuntime({
      fresh: ready.filter((tool) => !tool.known).map((tool) => tool.tool),
      flash: found.map((tool) => tool.tool),
      open: ready[0]?.tool ?? UNAVAILABLE_ID,
      message: ready.length
        ? t(
            needs.length
              ? 'agents.add.runtime.joinedSome'
              : 'agents.add.runtime.joined',
            {
              name,
              ready: ready.map((tool) => TOOL_LABELS[tool.tool]).join(', '),
              needs: needs.map((tool) => TOOL_LABELS[tool.tool]).join(', '),
            },
          )
        : t('agents.add.runtime.joinedNone', { name }),
    });
  }

  return (
    <>
      <Step
        n={2}
        state={connected ? 'done' : 'current'}
        title={t('agents.add.runtime.installTitle')}
        summary={connected ? t('agents.add.runtime.installDone') : ''}
      >
        <div className='space-y-3'>
          <Tabs
            value={system}
            onValueChange={(value) => {
              const next = INSTALL_SYSTEMS.find((item) => item === value);
              if (next) setSystem(next);
            }}
          >
            <TabsList variant='line'>
              {INSTALL_SYSTEMS.map((item) => (
                <TabsTrigger key={item} value={item}>
                  {t(`connect.system.${item}`)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <AgentPromptCallout
            title={t('connect.promptTitle')}
            description={t('connect.promptHint')}
            prompt={
              (system === 'windows' ? t('connect.promptWindows') : '') +
              t('connect.promptBody', {
                tools: toolsText,
                command: installCommand(system, server, token.token),
              })
            }
            labels={{
              copy: t('connect.promptCopy'),
              copied: t('command.copied'),
              copyFailed: t('command.copyFailed'),
              show: t('connect.promptShow'),
              hide: t('connect.promptHide'),
            }}
          />
          {system === 'windows' ? (
            <>
              <p className='text-sm'>{t('connect.windowsPowerShell')}</p>
              <CommandLine command='wsl --install' />
              <p className='text-sm'>{t('connect.windowsUbuntu')}</p>
            </>
          ) : (
            <p className='text-sm'>{t('agents.add.runtime.orRun')}</p>
          )}
          <CommandLine command={installCommand(system, server, token.token)} />
          <p className='text-xs text-muted-foreground'>
            {t('connect.nodeRequired')}{' '}
            {t('connect.tokenOnce', {
              trust: t(`runtimes.trust.${token.trust}`),
              time: format.dateTime(token.expiresAt),
            })}
          </p>
        </div>
      </Step>
      <Step
        n={3}
        state='current'
        title={t(
          found
            ? 'agents.add.runtime.resultTitle'
            : 'agents.add.runtime.waitTitle',
        )}
        summary={connected ? t('connect.connected', { name }) : ''}
      >
        {!connected || !found ? (
          <div role='status' aria-live='polite' className='space-y-1.5'>
            <p className='flex items-center gap-2 text-sm text-muted-foreground'>
              <Spinner />
              {connected
                ? t('agents.add.runtime.checking', { name })
                : t('agents.add.runtime.waiting')}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('agents.add.runtime.closeHint')}
            </p>
          </div>
        ) : found.length === 0 ? (
          <div
            className='space-y-3 rounded-lg border border-amber-300 bg-amber-50/60 p-3 dark:bg-amber-950/20'
            data-testid='add-agent-runtime-none'
          >
            <p className='text-sm'>
              {t('agents.add.runtime.noneFound', { name, tools: toolsText })}
            </p>
            <p className='text-xs text-muted-foreground'>
              {t('agents.add.runtime.noneHint')}
            </p>
            <div className='flex flex-wrap justify-end gap-2'>
              <Button type='button' size='sm' variant='outline' onClick={onChooseAgain}>
                {t('agents.add.runtime.chooseAgain')}
              </Button>
              <Button type='button' size='sm' onClick={() => void detail.refetch()}>
                {t('agents.add.fix.recheck')}
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={cn(
              'overflow-hidden rounded-lg border',
              found.some((tool) => !tool.ready)
                ? 'border-amber-300'
                : 'border-[oklch(0.85_0.08_150)]',
            )}
            data-testid='add-agent-runtime-result'
          >
            <p className='bg-muted/40 px-3 py-2 text-sm'>
              {t('agents.add.runtime.found', { name, count: found.length })}
            </p>
            {found.map((tool) => (
              <FoundRow
                key={tool.tool}
                tool={tool}
                name={name}
                onRecheck={() => void detail.refetch()}
              />
            ))}
            <div className='flex flex-wrap items-center gap-2 border-t bg-muted/30 px-3 py-2'>
              <span className='min-w-0 flex-1 text-xs text-muted-foreground'>
                {found.some((tool) => tool.ready)
                  ? t('agents.add.runtime.readyHint')
                  : t('agents.add.runtime.loginHint')}
              </span>
              <Button
                type='button'
                size='sm'
                variant={found.some((tool) => tool.ready) ? 'default' : 'outline'}
                onClick={() => void goToModels()}
                data-testid='add-agent-runtime-go'
              >
                {found.some((tool) => tool.ready)
                  ? t('agents.add.runtime.goToModels')
                  : t('agents.add.runtime.later')}
              </Button>
            </div>
          </div>
        )}
      </Step>
    </>
  );
}

function FoundRow({
  tool,
  name,
  onRecheck,
}: {
  readonly tool: Found;
  readonly name: string;
  readonly onRecheck: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const command = TOOL_SIGN_IN[tool.tool];
  return (
    <div className='border-t px-3 py-2 text-sm' data-testid={`add-agent-found-${tool.tool}`}>
      <div className='flex flex-wrap items-center gap-2'>
        {tool.ready ? (
          <CheckIcon className='size-4 text-[oklch(0.55_0.14_150)]' />
        ) : (
          <CircleAlertIcon className='size-4 text-amber-600' />
        )}
        <span className='font-medium'>{TOOL_LABELS[tool.tool]}</span>
        <span className='font-mono text-xs text-muted-foreground'>
          {tool.version}
        </span>
        <span className='flex-1' />
        {tool.ready ? (
          <>
            <span className='text-xs text-muted-foreground'>
              {tool.known
                ? t('agents.add.runtime.known', {
                    from: tool.known.runnerCount,
                    to: tool.known.runnerCount + 1,
                  })
                : t('agents.add.runtime.newTool', { count: tool.models })}
            </span>
            {tool.known ? null : (
              <AgTag tone='blue'>{t('agents.add.new')}</AgTag>
            )}
          </>
        ) : (
          <>
            {tool.known?.status === 'available' ? (
              <span className='text-xs text-muted-foreground'>
                {t('agents.add.runtime.othersWork')}
              </span>
            ) : null}
            <AgTag tone='amber'>{t('agents.available.status.needsSetup')}</AgTag>
          </>
        )}
      </div>
      {tool.ready ? null : (
        <div className='mt-2 space-y-2 sm:pl-6'>
          <p className='text-xs text-muted-foreground'>
            {command
              ? t('agents.add.runtime.runOn', { name })
              : t('agents.available.setupUnknown')}
          </p>
          {command ? <CommandLine command={command} /> : null}
          <Button type='button' size='sm' variant='outline' onClick={onRecheck}>
            {t('agents.add.fix.recheck')}
          </Button>
        </div>
      )}
    </div>
  );
}
