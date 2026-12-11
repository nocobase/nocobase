/**
 * The Coding Agent side of "Add agent": the coding tools runtimes report as sources (`GET /api/agents/availableModels`,
 * grouped by tool). A tool that needs signing in, is too old or failed detection shows its fix on top of its models:
 * its command and a way to check again. `RuntimeForm` connects a runtime in place, as the Runtimes
 * page's "Add runtime" does (`runtimes/connect.tsx`): choose the tools, run the install command, then see what the
 * runtime found once it connects — asked every 3 seconds and at once when the server announces a runtime.
 */
import {
  AGENT_TOOLS,
  DEFAULT_AGENT_TOOLS,
  type AgentTool,
  type ToolInfo,
} from '@nocobase/agent-protocol';
import { useUnsavedChanges } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { CheckIcon, CircleAlertIcon } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from 'cn';

import type { AvailableModelGroup } from '../../../shared/agents.js';
import {
  TOOL_DISPLAY_NAMES,
  TOOL_SIGN_IN,
} from '../../../shared/model-catalog.js';
import type {
  RegistrationToken,
  RunnerTrust,
} from '../../../shared/runners.js';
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
import { errorText, useNotify } from '../../hooks/use-notify.js';
import { useRealtimeTopic } from '../../hooks/use-realtime-topic.js';
import { useServerUrl } from '../../hooks/use-server-url.js';
import { useFormatters } from '../../lib/format.js';
import {
  guessSystem,
  installCommand,
  INSTALL_SYSTEMS,
} from '../../lib/install.js';
import {
  problemLabel,
  toolProblem,
  ADD_SOURCE_ID,
  type SourceEvents,
  type ToolProblem,
} from './add-agent-sources.js';

/** How often the form asks for runtimes while it waits, besides the realtime announcement. */
const WAIT_POLL_MS = 3000;
/** The coding tools shown before "More". */
const TOOLS_SHOWN = 6;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** What fixes a tool no runtime can run now: sign in, set it up, upgrade, or look at why it failed; then detect again. */
export function ToolFix({
  group,
  events,
}: {
  readonly group: AvailableModelGroup;
  readonly events: SourceEvents;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const notify = useNotify();
  const problem = toolProblem(group.status, group.statusReason) ?? 'failed';
  const title = TOOL_DISPLAY_NAMES[group.tool];
  // Name only the machines the command applies to: online runtimes that offer this tool and, by their own report, have
  // the same problem with it. Another runtime may have it too old or failing, which signing in does not fix.
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
  });
  const candidates = (runners.data ?? []).filter(
    (runner) =>
      runner.status === 'online' &&
      (runner.enabledTools ?? [group.tool]).includes(group.tool) &&
      runner.tools.some((info) => info.kind === group.tool),
  );
  const reports = useQueries({
    queries: candidates.map((runner) => ({
      queryKey: agentsKeys.runner(runner.id),
      queryFn: () => api.runner(runner.id),
      enabled: problem === 'signIn',
    })),
  });
  const machines = candidates
    .filter((_runner, index) => {
      const info = reports[index]?.data?.tools.find(
        (item) => item.kind === group.tool,
      );
      return (
        info !== undefined &&
        toolProblem(info.status, info.statusReason, info.authenticated) ===
          problem
      );
    })
    .map((runner) => runner.name);
  return (
    <div className='space-y-2'>
      <ProblemFix
        tool={group.tool}
        problem={problem}
        detail={group.statusDetail}
        runOn={
          machines.length
            ? t('agents.add.runtime.runOn', { name: machines.join(', ') })
            : t('agents.add.fix.runOnRuntime')
        }
      />
      <RedetectTool
        tool={group.tool}
        onDone={async () => {
          // Read the tool again as the drawer lists it: once a runtime has it ready, its models can be checked.
          const answer = await queryClient.fetchQuery({
            queryKey: agentsKeys.availableModelGroups('', ''),
            queryFn: () => api.availableModelGroups({}),
            staleTime: 0,
          });
          await queryClient.invalidateQueries({
            queryKey: agentsKeys.availableModelsAll,
          });
          const now = answer.data.find((item) => item.tool === group.tool);
          if (now?.status === 'available')
            events.onReady(group.tool, t('agents.add.fixed.ready', { title }));
          else
            notify.error(
              undefined,
              t('agents.add.fix.stillUnavailable', {
                title,
                reason: t(
                  `agents.available.status.${now?.status ?? group.status}`,
                ),
              }),
            );
        }}
      />
    </div>
  );
}

/** The fix for one problem: the sign-in command, upgrade advice, or what the tool said. */
function ProblemFix({
  tool,
  problem,
  detail,
  runOn,
}: {
  readonly tool: AgentTool;
  readonly problem: ToolProblem;
  readonly detail: string | undefined;
  readonly runOn: string;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const command = TOOL_SIGN_IN[tool];
  if (problem === 'signIn')
    return command ? (
      <div className='space-y-2' data-problem='signIn'>
        <p className='text-xs text-muted-foreground'>{runOn}</p>
        <CommandLine command={command} />
      </div>
    ) : (
      <p className='text-xs text-muted-foreground' data-problem='signIn'>
        {t('agents.available.setupUnknown')}
      </p>
    );
  return (
    <p
      className='text-xs break-words whitespace-pre-wrap text-muted-foreground'
      data-problem={problem}
    >
      {problem === 'tooOld'
        ? t('agents.available.upgradeAdvice')
        : (detail ?? t('agents.available.noDetail'))}
    </p>
  );
}

/**
 * Asks the runtimes that report `tool` (or only `runnerId`), among those the viewer may manage the tools of, to detect
 * their coding tools again, as the runtime sheet does (`redetectTools`), and waits for their next report: a runtime
 * detects on the heartbeat that takes the request and reports what it found on a later one, so a report is new once
 * its tool changed or two heartbeats came after the request. Then `onDone`.
 */
export function RedetectTool({
  tool,
  also = [],
  runnerId,
  onDone,
  variant = 'button',
}: {
  readonly tool: AgentTool;
  /** More tools whose report counts as new, such as every tool chosen for a runtime that found none of them. */
  readonly also?: readonly AgentTool[];
  readonly runnerId?: string;
  readonly onDone: () => void | Promise<void>;
  readonly variant?: 'button' | 'link';
}): ReactElement | null {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const notify = useNotify();
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
  });
  const targets = (runners.data ?? []).filter(
    (runner) =>
      (runnerId
        ? runner.id === runnerId
        : runner.tools.some((info) => info.kind === tool) ||
          !!runner.enabledTools?.includes(tool)) &&
      runner.status === 'online' &&
      // Redetecting is a tool change, which the server allows only to who manages the runtime's tools.
      runner.canManageTools === true,
  );
  const [waiting, setWaiting] = useState<{
    readonly since: number;
    readonly before: ReadonlyMap<string, string>;
    readonly names: string;
  } | null>(null);
  const seen = useRef(new Map<string, Set<string>>());
  const done = useRef(false);
  const request = useMutation({
    mutationFn: async () => {
      // Each runtime as it stands before the request, read the same way as the reports after it, and heartbeats
      // counted against its own last report rather than this browser's clock.
      const current = await Promise.all(
        targets.map((runner) => api.runner(runner.id)),
      );
      await Promise.all(
        targets.map((runner) =>
          api.updateRunner(runner.id, { redetectTools: true }),
        ),
      );
      return current;
    },
    onSuccess: (current) => {
      seen.current = new Map(current.map((runner) => [runner.id, new Set()]));
      done.current = false;
      setWaiting({
        since: Math.max(
          0,
          ...current.map((runner) =>
            runner.lastSeenAt ? Date.parse(runner.lastSeenAt) : 0,
          ),
        ),
        before: new Map(
          current.map((runner) => [
            runner.id,
            signatureOf(runner.tools, [tool, ...also]),
          ]),
        ),
        names: current.map((runner) => runner.name).join(', '),
      });
    },
    onError: (error) => notify.error(error),
  });
  const since = waiting?.since ?? 0;
  const reports = useQueries({
    queries: [...(waiting?.before.keys() ?? [])].map((id) => ({
      queryKey: [...agentsKeys.runner(id), 'redetect', waiting?.since],
      queryFn: async () => {
        const runner = await api.runner(id);
        const beats = seen.current.get(id) ?? new Set<string>();
        if (runner.lastSeenAt && Date.parse(runner.lastSeenAt) > since)
          beats.add(runner.lastSeenAt);
        return { runner, beats: beats.size };
      },
      refetchInterval: WAIT_POLL_MS,
      gcTime: 0,
    })),
  });
  const reported =
    waiting !== null &&
    reports.length > 0 &&
    reports.every((query, index) => {
      const id = [...waiting.before.keys()][index];
      return (
        query.data !== undefined &&
        (signatureOf(query.data.runner.tools, [tool, ...also]) !==
          waiting.before.get(id) ||
          query.data.beats >= 2)
      );
    });
  useEffect(() => {
    if (!reported || done.current) return;
    done.current = true;
    setWaiting(null);
    void onDone();
  }, [reported, onDone]);
  if (!runners.data) return null;
  if (targets.length === 0)
    return (
      <p className='text-xs text-muted-foreground'>
        {t('agents.add.fix.askOwner')}
      </p>
    );
  if (waiting)
    return (
      <p
        role='status'
        className='flex items-center gap-2 text-xs text-muted-foreground'
        data-testid={`add-agent-redetecting-${tool}`}
      >
        <Spinner />
        {t('agents.add.fix.checkingOn', { names: waiting.names })}
      </p>
    );
  return variant === 'link' ? (
    <button
      type='button'
      className='text-primary hover:underline disabled:opacity-50'
      disabled={request.isPending}
      onClick={() => request.mutate()}
      data-testid={`add-agent-recheck-${tool}`}
    >
      {t('agents.add.fix.recheck')}
    </button>
  ) : (
    <Button
      type='button'
      size='sm'
      variant='outline'
      disabled={request.isPending}
      onClick={() => request.mutate()}
      data-testid={`add-agent-recheck-${tool}`}
    >
      {t('agents.add.fix.recheck')}
    </Button>
  );
}

/** What a runtime reports of some tools, to tell a new report from the one before. */
function signatureOf(
  tools: readonly ToolInfo[],
  kinds: readonly AgentTool[],
): string {
  return JSON.stringify(
    kinds.map((kind) => {
      const info = tools.find((item) => item.kind === kind);
      return info
        ? [
            info.version,
            info.authenticated,
            info.status,
            info.statusReason,
            info.models?.length,
          ]
        : null;
    }),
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
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const canShare = useSetting('agents.runners', 'manage');
  const [tools, setTools] = useState<readonly AgentTool[]>(DEFAULT_AGENT_TOOLS);
  const [allTools, setAllTools] = useState(false);
  const [trust, setTrust] = useState<RunnerTrust>('ownerOnly');
  const [slots, setSlots] = useState('3');
  const [step, setStep] = useState<'choose' | 'install'>('choose');
  const [before, setBefore] = useState<Before | null>(null);
  // Choices that differ from the defaults, and a registration command already made, are lost when the drawer closes.
  useUnsavedChanges(
    step === 'install' ||
      trust !== 'ownerOnly' ||
      slots !== '3' ||
      tools.join() !== DEFAULT_AGENT_TOOLS.join(),
  );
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
    <div
      className='space-y-2 px-3 py-3.5 sm:pl-9'
      data-testid='add-agent-runtime-form'
    >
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
            : `${tools.map((tool) => TOOL_DISPLAY_NAMES[tool]).join(', ')} · ${scope} · ${t('agents.add.runtime.slotsSummary', { slots })}`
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
            <FieldLabel htmlFor='add-agent-slots'>
              {t('connect.slots')}
            </FieldLabel>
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
          <Step
            n={3}
            state='locked'
            title={t('agents.add.runtime.waitTitle')}
          />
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
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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
  /** Null when it is ready. */
  readonly problem: ToolProblem | null;
  readonly detail: string | undefined;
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
        problem: toolProblem(
          info.status,
          info.statusReason,
          info.authenticated,
        ),
        detail: info.statusDetail,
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
  const { t } = useTranslation('@nocobase/app-plugin-agents');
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
  const chosen = token.enabledTools ?? AGENT_TOOLS;
  const toolsText = chosen.map((tool) => t(`tools.${tool}`)).join(', ');

  async function goToModels(): Promise<void> {
    if (!found) return;
    await queryClient.invalidateQueries({
      queryKey: agentsKeys.availableModelsAll,
    });
    const ready = found.filter((tool) => !tool.problem);
    const needs = found.filter((tool) => tool.problem);
    events.onRuntime({
      fresh: ready.filter((tool) => !tool.known).map((tool) => tool.tool),
      flash: found.map((tool) => tool.tool),
      // With none ready, the first tool that needs a fix opens, its fix on top.
      open: ready[0]?.tool ?? needs[0]?.tool ?? ADD_SOURCE_ID,
      message: ready.length
        ? t(
            needs.length
              ? 'agents.add.runtime.joinedSome'
              : 'agents.add.runtime.joined',
            {
              name,
              ready: ready
                .map((tool) => TOOL_DISPLAY_NAMES[tool.tool])
                .join(', '),
              needs: needs
                .map((tool) => TOOL_DISPLAY_NAMES[tool.tool])
                .join(', '),
            },
          )
        : needs.every((tool) => tool.problem === 'signIn')
          ? t('agents.add.runtime.joinedNone', { name })
          : t('agents.add.runtime.joinedNoneFix', {
              name,
              needs: needs
                .map((tool) => TOOL_DISPLAY_NAMES[tool.tool])
                .join(', '),
            }),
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
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={onChooseAgain}
              >
                {t('agents.add.runtime.chooseAgain')}
              </Button>
              <RedetectTool
                tool={chosen[0]}
                also={chosen.slice(1)}
                runnerId={connected.id}
                onDone={() => void detail.refetch()}
              />
            </div>
          </div>
        ) : (
          <div
            className={cn(
              'overflow-hidden rounded-lg border',
              found.some((tool) => tool.problem)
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
                runnerId={connected.id}
                onRechecked={() => void detail.refetch()}
              />
            ))}
            <div className='flex flex-wrap items-center gap-2 border-t bg-muted/30 px-3 py-2'>
              <span className='min-w-0 flex-1 text-xs text-muted-foreground'>
                {found.some((tool) => !tool.problem)
                  ? t('agents.add.runtime.readyHint')
                  : found.every((tool) => tool.problem === 'signIn')
                    ? t('agents.add.runtime.loginHint')
                    : t('agents.add.runtime.fixHint')}
              </span>
              <Button
                type='button'
                size='sm'
                variant={
                  found.some((tool) => !tool.problem) ? 'default' : 'outline'
                }
                onClick={() => void goToModels()}
                data-testid='add-agent-runtime-go'
              >
                {found.some((tool) => !tool.problem)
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
  runnerId,
  onRechecked,
}: {
  readonly tool: Found;
  readonly name: string;
  readonly runnerId: string;
  readonly onRechecked: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  return (
    <div
      className='border-t px-3 py-2 text-sm'
      data-testid={`add-agent-found-${tool.tool}`}
      data-problem={tool.problem ?? undefined}
    >
      <div className='flex flex-wrap items-center gap-2'>
        {tool.problem ? (
          <CircleAlertIcon className='size-4 text-amber-600' />
        ) : (
          <CheckIcon className='size-4 text-[oklch(0.55_0.14_150)]' />
        )}
        <span className='font-medium'>{TOOL_DISPLAY_NAMES[tool.tool]}</span>
        <span className='font-mono text-xs text-muted-foreground'>
          {tool.version}
        </span>
        <span className='flex-1' />
        {tool.problem ? (
          <>
            {tool.known?.status === 'available' ? (
              <span className='text-xs text-muted-foreground'>
                {t('agents.add.runtime.othersWork')}
              </span>
            ) : null}
            <AgTag tone='amber'>{problemLabel(t, tool.problem)}</AgTag>
          </>
        ) : (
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
        )}
      </div>
      {tool.problem ? (
        <div className='mt-2 space-y-2 sm:pl-6'>
          <ProblemFix
            tool={tool.tool}
            problem={tool.problem}
            detail={tool.detail}
            runOn={t('agents.add.runtime.runOn', { name })}
          />
          <RedetectTool
            tool={tool.tool}
            runnerId={runnerId}
            onDone={onRechecked}
          />
        </div>
      ) : null}
    </div>
  );
}
