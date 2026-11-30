/**
 * Route `/runtimes/connect` ("Add runtime"), in three steps. Purpose: whose work the machine runs (personal, or shared
 * with the team for someone who manages runtimes) and how many runs it takes at once. Install: a one-line command
 * carrying a one-time token, while the dialog waits for the runner to connect; no coding tool is chosen in advance.
 * Confirm tools: the runtime as it connected and the coding tools it found on its machine, each turned on or off on
 * the spot, or detected again after signing in.
 *
 * A runner from before it reported its installed tools gets every supported tool to turn on, as the old dialog's
 * checkboxes offered them.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeftIcon,
  BotIcon,
  CheckIcon,
  CircleCheckIcon,
  ChevronRightIcon,
  InfoIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { cn } from 'cn';

import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';

import { RUNNERS_TOPIC } from '../../../shared/realtime.js';
import {
  RUNNER_TRUST,
  toolEnabled,
  toolState,
  type RegistrationToken,
  type RunnerListItem,
  type RunnerTrust,
} from '../../../shared/runners.js';
import { agentsKeys } from '../../api/keys.js';
import { AgentPromptCallout } from '../../components/agent-prompt-callout.js';
import { CommandLine } from '../../components/command-line.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import { Input } from '../../components/ui/input.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { Spinner } from '../../components/ui/spinner.js';
import { Switch } from '../../components/ui/switch.js';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useRealtimeTopic } from '../../hooks/use-realtime-topic.js';
import { useServerUrl } from '../../hooks/use-server-url.js';
import { useFormatters } from '../../lib/format.js';
import { guessSystem, installCommand } from '../../lib/install.js';
import { osName } from './model.js';
import { ToolStateTag } from './runner-cells.js';
import { switchTool } from './runner-draft.js';

/** How often the dialog asks for runners while it waits, besides the realtime announcement. */
const WAIT_POLL_MS = 3000;

const STEPS = ['purpose', 'install', 'tools'] as const;

type Step = (typeof STEPS)[number];

/** The install tabs: one command serves macOS and Linux; Windows runs it inside WSL. */
const SYSTEMS = ['unix', 'wsl'] as const;

type System = (typeof SYSTEMS)[number];

export default function ConnectRuntimePage(): ReactElement {
  const { t } = useTranslation();
  return (
    <RouteDialog
      title={t('runtimesPage.connect.title')}
      className='sm:max-w-xl'
    >
      <AddRunnerSteps />
    </RouteDialog>
  );
}

function Stepper({ step }: { readonly step: Step }): ReactElement {
  const { t } = useTranslation();
  const index = STEPS.indexOf(step);
  return (
    <ol className='mb-4 flex items-center gap-2' data-testid='connect-steps'>
      {STEPS.map((item, at) => (
        <li
          key={item}
          aria-current={at === index ? 'step' : undefined}
          className={cn(
            'flex min-w-0 items-center gap-2 text-sm',
            at < STEPS.length - 1 && 'flex-1',
          )}
        >
          <span
            className={cn(
              'inline-flex size-5 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums',
              at === index &&
                'border-primary bg-primary text-primary-foreground',
              at < index && 'border-primary/30 bg-primary/10 text-primary',
            )}
          >
            {at < index ? <CheckIcon className='size-3' /> : at + 1}
          </span>
          <span
            className={
              at === index ? 'shrink-0' : 'shrink-0 text-muted-foreground'
            }
          >
            {t(`runtimesPage.connect.steps.${item}`)}
          </span>
          {at < STEPS.length - 1 ? (
            <span aria-hidden='true' className='h-px flex-1 bg-border' />
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function AddRunnerSteps(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const { close } = useRouteOverlay();
  const canShare = useSetting('agents.runners', 'manage');
  const [step, setStep] = useState<Step>('purpose');
  const [trust, setTrust] = useState<RunnerTrust>('ownerOnly');
  const [slots, setSlots] = useState('3');
  const [slotsInvalid, setSlotsInvalid] = useState(false);
  // The runners that existed when the token was made: a runner not among them is the one that just registered.
  const [known, setKnown] = useState<ReadonlySet<string>>();
  const [connectedId, setConnectedId] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: async () => {
      const before = await api.runners();
      const token = await api.createRegistrationToken({
        trust: canShare ? trust : 'ownerOnly',
        slots: Number(slots),
      });
      setKnown(new Set(before.map((runner) => runner.id)));
      return token;
    },
    onSuccess: () => setStep('install'),
    onError: (error) => notify.error(error),
  });

  function next(): void {
    const count = Number(slots);
    const bad = !(Number.isInteger(count) && count >= 1 && count <= 64);
    setSlotsInvalid(bad);
    if (bad) return;
    // Going back and on again keeps the token already made for the same choice.
    if (
      create.data &&
      create.data.trust === (canShare ? trust : 'ownerOnly') &&
      create.data.slots === count
    )
      setStep('install');
    else create.mutate();
  }

  return (
    <div>
      <Stepper step={step} />
      {step === 'purpose' ? (
        <div className='space-y-4'>
          <fieldset className='space-y-2'>
            <legend className='mb-2 text-sm font-medium'>
              {t('runtimesPage.connect.who')}
            </legend>
            <RadioGroup
              value={trust}
              onValueChange={(value: unknown) => {
                const next = RUNNER_TRUST.find((level) => level === value);
                if (next) setTrust(next);
              }}
            >
              {(['ownerOnly', 'team'] as const).map((level) => {
                const disabled = level === 'team' && !canShare;
                const key = level === 'team' ? 'team' : 'personal';
                return (
                  <label
                    key={level}
                    htmlFor={`ag-add-trust-${level}`}
                    data-disabled={disabled ? true : undefined}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-lg border p-3 data-disabled:cursor-not-allowed data-disabled:opacity-60',
                      trust === level && 'border-primary bg-primary/5',
                    )}
                  >
                    <RadioGroupItem
                      value={level}
                      id={`ag-add-trust-${level}`}
                      disabled={disabled}
                      className='mt-0.5'
                    />
                    <span className='min-w-0'>
                      <span className='block text-sm font-medium'>
                        {t(`runtimesPage.connect.${key}`)}
                      </span>
                      <span className='block text-xs text-muted-foreground'>
                        {disabled
                          ? t('runtimesPage.connect.teamNotAllowed')
                          : t(`runtimesPage.connect.${key}Hint`)}
                      </span>
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          </fieldset>
          <div className='space-y-1.5'>
            <label htmlFor='ag-add-slots' className='text-sm font-medium'>
              {t('runtimesPage.connect.slots')}
            </label>
            <div className='flex flex-wrap items-center gap-2'>
              <Input
                id='ag-add-slots'
                inputMode='numeric'
                className='w-20'
                value={slots}
                aria-invalid={slotsInvalid ? true : undefined}
                onChange={(event) => {
                  setSlotsInvalid(false);
                  setSlots(event.target.value);
                }}
              />
              <span className='text-xs text-muted-foreground'>
                {t('runtimesPage.connect.slotsHint')}
              </span>
            </div>
            {slotsInvalid ? (
              <p className='text-xs text-destructive' role='alert'>
                {t('runtimes.edit.slotsInvalid')}
              </p>
            ) : null}
          </div>
          <div className='flex gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200'>
            <TriangleAlertIcon
              aria-hidden='true'
              className='mt-0.5 size-4 shrink-0'
            />
            <div className='min-w-0 text-sm'>
              <p className='font-medium'>
                {t('runtimesPage.connect.riskTitle')}
              </p>
              <p className='text-xs'>{t('runtimesPage.connect.riskHint')}</p>
            </div>
          </div>
          <div className='flex justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => void close()}
            >
              {t('actions.cancel')}
            </Button>
            <Button type='button' disabled={create.isPending} onClick={next}>
              {create.isPending ? <Spinner data-icon='inline-start' /> : null}
              {t('runtimesPage.connect.next')}
            </Button>
          </div>
        </div>
      ) : null}
      {step === 'install' && create.data && known ? (
        <InstallStep
          token={create.data}
          known={known}
          onBack={() => setStep('purpose')}
          onLater={() => void close()}
          onConnected={(runner) => {
            setConnectedId(runner.id);
            setStep('tools');
          }}
        />
      ) : null}
      {step === 'tools' && connectedId ? (
        <ToolsStep runnerId={connectedId} onDone={() => void close()} />
      ) : null}
    </div>
  );
}

function InstallStep({
  token,
  known,
  onBack,
  onLater,
  onConnected,
}: {
  readonly token: RegistrationToken;
  readonly known: ReadonlySet<string>;
  readonly onBack: () => void;
  readonly onLater: () => void;
  readonly onConnected: (runner: RunnerListItem) => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const format = useFormatters();
  const server = useServerUrl();
  const [system, setSystem] = useState<System>(() =>
    guessSystem(typeof navigator === 'undefined' ? '' : navigator.userAgent) ===
    'windows'
      ? 'wsl'
      : 'unix',
  );
  // Polled while waiting, and fetched again as soon as the server announces a runner.
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
    refetchInterval: (query) =>
      connectedRunner(query.state.data, known) ? false : WAIT_POLL_MS,
  });
  const connected = connectedRunner(runners.data, known);
  useRealtimeTopic(connected ? null : RUNNERS_TOPIC, () => {
    void runners.refetch();
  });
  // It moves on by itself as soon as the runner shows up.
  const connectedId = connected?.id;
  useEffect(() => {
    if (connected) onConnected(connected);
    // Only a newly connected runner moves on, not each refetch of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectedId]);
  const command = installCommand(
    system === 'wsl' ? 'windows' : 'linux',
    server,
    token.token,
  );
  const tools = AGENT_TOOLS.map((tool) => t(`tools.${tool}`)).join(', ');

  return (
    <div className='space-y-4'>
      <Tabs
        value={system}
        onValueChange={(value) => {
          const next = SYSTEMS.find((candidate) => candidate === value);
          if (next) setSystem(next);
        }}
      >
        <TabsList>
          {SYSTEMS.map((candidate) => (
            <TabsTrigger key={candidate} value={candidate}>
              {t(`runtimesPage.connect.system.${candidate}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <section className='space-y-2' data-install-manual=''>
        {system === 'wsl' ? (
          <>
            <p className='text-sm'>{t('connect.windowsPowerShell')}</p>
            <CommandLine command='wsl --install' />
            <p className='text-sm'>{t('connect.windowsUbuntu')}</p>
          </>
        ) : (
          <p className='text-sm font-medium'>{t('runtimesPage.connect.run')}</p>
        )}
        <CommandLine command={command} />
        <p className='text-xs text-muted-foreground'>
          {t('connect.nodeRequired')}
          {system === 'wsl' ? ` ${t('connect.windowsNetwork')}` : null}
        </p>
      </section>
      <div
        role='status'
        aria-live='polite'
        className='flex items-start gap-3 rounded-lg border p-3'
      >
        <Spinner className='mt-0.5' />
        <div className='min-w-0'>
          <p className='text-sm font-medium'>
            {t('runtimesPage.connect.waiting')}
          </p>
          <p className='text-xs text-muted-foreground'>
            {t('runtimesPage.connect.waitingHint', {
              time: format.dateTime(token.expiresAt),
            })}
          </p>
        </div>
      </div>
      <div className='flex items-start gap-3 rounded-lg border p-3'>
        <InfoIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
        <div className='min-w-0'>
          <p className='text-sm font-medium'>
            {t('runtimesPage.connect.noToolChoice')}
          </p>
          <p className='text-xs text-muted-foreground'>
            {t('runtimesPage.connect.noToolChoiceHint')}
          </p>
        </div>
      </div>
      <Collapsible>
        <CollapsibleTrigger className='group flex items-center gap-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'>
          <ChevronRightIcon
            aria-hidden='true'
            className='size-4 transition-transform group-data-panel-open:rotate-90'
          />
          {t('runtimesPage.connect.agentInstall')}
        </CollapsibleTrigger>
        <CollapsibleContent className='pt-3'>
          <AgentPromptCallout
            title={t('connect.promptTitle')}
            description={t('connect.promptHint')}
            prompt={
              (system === 'wsl' ? t('connect.promptWindows') : '') +
              t('connect.promptBody', { tools, command })
            }
            labels={{
              copy: t('connect.promptCopy'),
              copied: t('command.copied'),
              copyFailed: t('command.copyFailed'),
              show: t('connect.promptShow'),
              hide: t('connect.promptHide'),
            }}
          />
        </CollapsibleContent>
      </Collapsible>
      <div className='flex flex-wrap items-center gap-2'>
        <Button type='button' variant='ghost' onClick={onBack}>
          <ArrowLeftIcon data-icon='inline-start' />
          {t('runtimesPage.connect.back')}
        </Button>
        <span className='flex-1' />
        <Button type='button' variant='outline' onClick={onLater}>
          {t('runtimesPage.connect.later')}
        </Button>
        <Button
          type='button'
          disabled={!connected}
          onClick={() => {
            if (connected) onConnected(connected);
          }}
        >
          {t('runtimesPage.connect.check')}
        </Button>
      </div>
    </div>
  );
}

function ToolsStep({
  runnerId,
  onDone,
}: {
  readonly runnerId: string;
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const query = useQueryClient();
  const runner = useQuery({
    queryKey: agentsKeys.runner(runnerId),
    queryFn: () => api.runner(runnerId),
  });
  useRealtimeTopic(RUNNERS_TOPIC, () => {
    void runner.refetch();
  });
  const update = useMutation({
    mutationFn: (patch: {
      readonly enabledTools?: AgentTool[];
      readonly redetectTools?: true;
    }) => api.updateRunner(runnerId, patch),
    onError: (error) => notify.error(error),
    onSettled: () => {
      void query.invalidateQueries({ queryKey: agentsKeys.runners });
      void query.invalidateQueries({ queryKey: agentsKeys.agents });
    },
  });
  if (!runner.data)
    return (
      <div className='p-4'>
        <Spinner />
      </div>
    );
  const data = runner.data;
  const reported = data.installedTools != null;
  const tools = reported
    ? AGENT_TOOLS.filter(
        (tool) =>
          (data.installedTools ?? []).includes(tool) ||
          data.tools.some(
            (item) => item.kind === tool && item.status !== 'notInstalled',
          ),
      )
    : [...AGENT_TOOLS];
  const enabled = AGENT_TOOLS.filter((tool) => toolEnabled(data, tool));
  const purpose =
    data.trust === 'team'
      ? t('runtimesPage.shared')
      : t('runtimesPage.personal');
  return (
    <div className='space-y-4'>
      <div className='flex items-start gap-3 rounded-lg border p-3'>
        <span className='inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-[var(--status-success-background,var(--muted))] text-[var(--status-success,var(--foreground))]'>
          <CircleCheckIcon aria-hidden='true' className='size-4' />
        </span>
        <div className='min-w-0'>
          <p className='text-sm font-medium'>
            {t('runtimesPage.connect.connectedTitle', { name: data.name })}
          </p>
          <p className='text-xs text-muted-foreground'>
            {t('runtimesPage.connect.connectedMeta', {
              system: `${osName(data.os)} ${data.arch}`,
              version: data.version || '—',
              purpose,
              slots: data.slots,
            })}
          </p>
        </div>
      </div>
      <div className='space-y-2'>
        <p className='text-sm font-medium'>
          {reported
            ? t('runtimesPage.connect.detected', { count: tools.length })
            : t('runtimesPage.connect.oldRunner')}
        </p>
        {tools.length === 0 ? (
          <p className='text-sm text-muted-foreground'>
            {t('runtimesPage.connect.noneDetected')}
          </p>
        ) : (
          <ul
            className='divide-y rounded-lg border'
            data-testid='connect-tools'
          >
            {tools.map((tool) => {
              const state = toolState(data, tool);
              const info = data.tools.find((item) => item.kind === tool);
              const needsAction =
                state === 'signedOut' ||
                state === 'notInstalled' ||
                state === 'failed';
              return (
                <li
                  key={tool}
                  data-testid={`connect-tool-${tool}`}
                  className='flex items-center gap-3 p-3'
                >
                  <div className='min-w-0 flex-1'>
                    <div className='flex flex-wrap items-center gap-2'>
                      <span className='text-sm font-medium'>
                        {t(`tools.${tool}`)}
                      </span>
                      {state === 'off' ? null : <ToolStateTag state={state} />}
                    </div>
                    <p className='truncate text-xs text-muted-foreground'>
                      {state === 'signedOut'
                        ? t('runtimesPage.connect.signIn', { name: data.name })
                        : state === 'notInstalled'
                          ? t('runtimesPage.connect.notInstalledHint', {
                              name: data.name,
                            })
                          : [
                              info?.version,
                              ...(info?.models ?? [])
                                .slice(0, 3)
                                .map((model) => model.id),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                    </p>
                  </div>
                  {needsAction ? (
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      disabled={update.isPending}
                      onClick={() => update.mutate({ redetectTools: true })}
                    >
                      <RefreshCwIcon data-icon='inline-start' />
                      {t('runtimesPage.connect.redetect')}
                    </Button>
                  ) : (
                    <Switch
                      checked={enabled.includes(tool)}
                      disabled={update.isPending || !data.canManage}
                      aria-label={t('runtimes.tool.enableLabel', {
                        tool: t(`tools.${tool}`),
                        name: data.name,
                      })}
                      onCheckedChange={(on) =>
                        update.mutate({
                          enabledTools: switchTool(enabled, tool, on),
                        })
                      }
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className='flex items-start gap-3 rounded-lg border p-3'>
        <BotIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
        <div className='min-w-0 text-sm'>
          <p className='font-medium'>{t('runtimesPage.connect.addAgent')}</p>
          <p className='text-xs text-muted-foreground'>
            {t('runtimesPage.connect.addAgentHint')}{' '}
            <Link
              to='../../agents'
              relative='path'
              className='text-primary underline-offset-4 hover:underline'
            >
              {t('runtimesPage.connect.addAgentLink')}
            </Link>
          </p>
        </div>
      </div>
      <div className='flex justify-end'>
        <Button type='button' onClick={onDone}>
          {t('runtimesPage.connect.done')}
        </Button>
      </div>
    </div>
  );
}

/** The runner that registered after the token was made, if one has. */
function connectedRunner(
  runners: readonly RunnerListItem[] | undefined,
  known: ReadonlySet<string>,
): RunnerListItem | undefined {
  return runners?.find((runner) => !known.has(runner.id));
}
