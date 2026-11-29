/**
 * Route `/runtimes/connect` ("Add runtime"): choose which coding tools the runtime may run (Codex and Claude Code by default) and how many
 * runs it takes at once (3 by default), get a
 * one-line install command carrying a one-time token, run it on the host, and watch it show up connected with the
 * coding tools it found and whether each is on and signed in. The tool choice and the concurrency travel with the
 * token, so the command stays one line, and both can be changed on the runtimes page afterwards. A runtime added this way is personal (it runs
 * only its owner's work); someone who manages runners may add one shared with all users instead.
 *
 * Installing the runner, creating its credential and starting it at login are one command here.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2Icon, ChevronRightIcon } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';

import {
  AGENT_TOOLS,
  DEFAULT_AGENT_TOOLS,
  type AgentTool,
} from '@nocobase/agent-protocol';

import type {
  RegistrationToken,
  RunnerListItem,
  RunnerTrust,
} from '../../../shared/runners.js';
import { RUNNERS_TOPIC } from '../../../shared/realtime.js';
import { agentsKeys } from '../../api/keys.js';
import { AgentPromptCallout } from '../../components/agent-prompt-callout.js';
import { CommandLine } from '../../components/command-line.js';
import { RouteDialog } from '../../components/route-dialog.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Switch } from '../../components/ui/switch.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../../components/ui/tabs.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { useRealtimeTopic } from '../../hooks/use-realtime-topic.js';
import { useServerUrl } from '../../hooks/use-server-url.js';
import { noCodingToolsFound } from '../../lib/runner-tools.js';
import { useFormatters } from '../../lib/format.js';
import {
  guessSystem,
  installCommand,
  INSTALL_SYSTEMS,
} from '../../lib/install.js';
import { RunnerToolsCell } from './runner-cells.js';
import { readToolSlots, type ToolSlotsDraft } from '../../lib/tool-slots.js';
import { ToolSlotsFields } from './tool-slots-fields.js';

/** How often the dialog asks for runners while it waits, besides the realtime announcement. */
const WAIT_POLL_MS = 3000;

const TRUST_LEVELS: readonly RunnerTrust[] = ['ownerOnly', 'team'];

export default function ConnectRuntimePage(): ReactElement {
  const { t } = useTranslation();
  return (
    <RouteDialog
      title={t('connect.title')}
      description={t('connect.description')}
      className='sm:max-w-3xl'
    >
      <AddRunnerSteps />
    </RouteDialog>
  );
}

function AddRunnerSteps(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const { close } = useRouteOverlay();
  const canShare = useSetting('agents.runners', 'manage');
  const [trust, setTrust] = useState<RunnerTrust>('ownerOnly');
  // Tools are chosen once the runtime connected and said which it has; the limits per tool may name any.
  const tools: readonly AgentTool[] = AGENT_TOOLS;
  const [slots, setSlots] = useState('3');
  const [slotsInvalid, setSlotsInvalid] = useState(false);
  const [toolSlots, setToolSlots] = useState<ToolSlotsDraft>({});
  const [toolSlotsInvalid, setToolSlotsInvalid] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  // The runners that existed when the token was made: a runner not among them is the one that just registered.
  const [known, setKnown] = useState<ReadonlySet<string>>();

  const create = useMutation({
    mutationFn: async () => {
      const limits = readToolSlots(toolSlots, tools);
      const before = await api.runners();
      const token = await api.createRegistrationToken({
        trust: canShare ? trust : 'ownerOnly',
        // Connect first, enable nothing yet: the last step enables what the runtime found (an empty list).
        enabledTools: [],
        slots: Number(slots),
        ...(limits ? { toolSlots: limits } : {}),
      });
      setKnown(new Set(before.map((runner) => runner.id)));
      return token;
    },
    onError: (error) => notify.error(error),
  });

  if (create.data && known)
    return (
      <InstallStep
        token={create.data}
        known={known}
        onClose={() => void close()}
      />
    );

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const count = Number(slots);
    const badSlots = !(Number.isInteger(count) && count >= 1 && count <= 64);
    const badToolSlots = readToolSlots(toolSlots, tools) === undefined;
    setSlotsInvalid(badSlots);
    setToolSlotsInvalid(badToolSlots);
    // An invalid limit is in the advanced options: open them so it shows.
    if (badToolSlots) setAdvanced(true);
    if (badSlots || badToolSlots) return;
    create.mutate();
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      <ConnectSteps current={1} />
      <Alert>
        <AlertDescription>{t('connect.riskHint')}</AlertDescription>
      </Alert>
      {canShare ? (
        <FieldSet>
          <FieldLegend variant='label'>{t('runtimes.trust.label')}</FieldLegend>
          <RadioGroup
            value={trust}
            onValueChange={(value) => {
              const next = TRUST_LEVELS.find((level) => level === value);
              if (next) setTrust(next);
            }}
          >
            {TRUST_LEVELS.map((level) => (
              <Field key={level} orientation='horizontal'>
                <RadioGroupItem value={level} id={`ag-add-trust-${level}`} />
                <FieldContent>
                  <FieldLabel htmlFor={`ag-add-trust-${level}`}>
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
      ) : (
        <p className='text-sm text-muted-foreground'>
          {t('runtimes.trust.personalOnly')}
        </p>
      )}
      <p className='text-sm text-muted-foreground'>
        {t('runtimes.trust.isolationHint')}
      </p>
      <Field data-invalid={slotsInvalid ? true : undefined}>
        <FieldLabel htmlFor='ag-add-slots'>{t('connect.slots')}</FieldLabel>
        <Input
          id='ag-add-slots'
          inputMode='numeric'
          className='w-24'
          value={slots}
          aria-invalid={slotsInvalid ? true : undefined}
          onChange={(event) => {
            setSlotsInvalid(false);
            setSlots(event.target.value);
          }}
        />
        {slotsInvalid ? (
          <FieldError>{t('runtimes.edit.slotsInvalid')}</FieldError>
        ) : (
          <FieldDescription>{t('connect.slotsHint')}</FieldDescription>
        )}
      </Field>
      <Collapsible open={advanced} onOpenChange={setAdvanced}>
        <CollapsibleTrigger className='group flex items-center gap-1 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring'>
          <ChevronRightIcon
            className='size-4 transition-transform group-data-panel-open:rotate-90'
            aria-hidden='true'
          />
          {t('connect.advanced')}
        </CollapsibleTrigger>
        <CollapsibleContent className='pt-3'>
          <ToolSlotsFields
            idPrefix='ag-add-tool-slots'
            tools={tools}
            draft={toolSlots}
            total={slots}
            invalid={toolSlotsInvalid}
            onChange={(draft) => {
              setToolSlotsInvalid(false);
              setToolSlots(draft);
            }}
          />
        </CollapsibleContent>
      </Collapsible>
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' onClick={() => void close()}>
          {t('actions.cancel')}
        </Button>
        <Button type='submit' disabled={create.isPending}>
          {create.isPending ? <Spinner data-icon='inline-start' /> : null}
          {t('connect.createCredential')}
        </Button>
      </div>
    </form>
  );
}

function InstallStep({
  token,
  known,
  onClose,
}: {
  readonly token: RegistrationToken;
  readonly known: ReadonlySet<string>;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const format = useFormatters();
  const server = useServerUrl();
  const [system, setSystem] = useState(() =>
    guessSystem(typeof navigator === 'undefined' ? '' : navigator.userAgent),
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

  return (
    <div className='space-y-4'>
      <ConnectSteps current={connected ? 3 : 2} />
      <Tabs
        value={system}
        onValueChange={(value) => {
          const next = INSTALL_SYSTEMS.find((candidate) => candidate === value);
          if (next) setSystem(next);
        }}
      >
        <TabsList variant='line'>
          {INSTALL_SYSTEMS.map((candidate) => (
            <TabsTrigger key={candidate} value={candidate}>
              {t(`connect.system.${candidate}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {INSTALL_SYSTEMS.map((candidate) => {
          const command = installCommand(candidate, server, token.token);
          return (
            <TabsContent key={candidate} value={candidate} className='pt-3'>
              <div className='space-y-4'>
                <AgentPromptCallout
                  title={t('connect.promptTitle')}
                  description={t('connect.promptHint')}
                  prompt={
                    (candidate === 'windows'
                      ? t('connect.promptWindows')
                      : '') +
                    t('connect.promptBody', {
                      tools: (token.enabledTools ?? AGENT_TOOLS)
                        .map((tool) => t(`tools.${tool}`))
                        .join(', '),
                      command,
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
                <section className='space-y-3' data-install-manual=''>
                  <h3 className='text-sm font-medium'>{t('connect.manual')}</h3>
                  {candidate === 'windows' ? (
                    <>
                      <p className='text-sm'>
                        {t('connect.windowsPowerShell')}
                      </p>
                      <CommandLine command='wsl --install' />
                      <p className='text-sm'>{t('connect.windowsUbuntu')}</p>
                      <p className='text-xs text-muted-foreground'>
                        {t('connect.windowsNetwork')}
                      </p>
                    </>
                  ) : (
                    <p className='text-sm'>{t('connect.run')}</p>
                  )}
                  <CommandLine command={command} />
                  <p className='text-xs text-muted-foreground'>
                    {t('connect.nodeRequired')}
                  </p>
                </section>
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
      <p className='text-xs text-muted-foreground'>
        {t('connect.tokenOnce', {
          trust: t(`runtimes.trust.${token.trust}`),
          time: format.dateTime(token.expiresAt),
        })}{' '}
        {token.slots
          ? ` ${t('connect.tokenSlots', { slots: token.slots })}`
          : null}
        {token.toolSlots
          ? ` ${t('connect.tokenToolSlots', {
              limits: AGENT_TOOLS.filter(
                (tool) => token.toolSlots?.[tool] !== undefined,
              )
                .map(
                  (tool) => `${t(`tools.${tool}`)} ${token.toolSlots?.[tool]}`,
                )
                .join(', '),
            })}`
          : null}
      </p>
      <div
        role='status'
        aria-live='polite'
        className='flex min-h-12 items-start gap-2 rounded-lg border p-3'
      >
        {connected ? (
          <>
            <CheckCircle2Icon className='mt-0.5 size-4 shrink-0 text-(--status-success)' />
            <div className='min-w-0 space-y-1.5'>
              <p className='text-sm font-medium'>
                {t('connect.connected', { name: connected.name })}
              </p>
              {(connected.enabledTools?.length ?? 0) > 0 ? (
                <RunnerToolsCell runner={connected} />
              ) : null}
              {noCodingToolsFound(connected) &&
              (connected.enabledTools?.length ?? 0) > 0 ? (
                <p className='text-sm text-muted-foreground'>
                  {t('runtimes.pathHint')}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <Spinner className='mt-0.5' />
            <p className='text-sm text-muted-foreground'>
              {t('connect.after')}
            </p>
          </>
        )}
      </div>
      {connected ? (
        <ConfirmTools runner={connected} onDone={onClose} />
      ) : (
        <div className='flex justify-end'>
          <Button onClick={onClose}>{t('actions.close')}</Button>
        </div>
      )}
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

/**
 * The last step: which coding tools the new runtime runs. A runtime that reports what is installed has those ticked
 * (a newer runner); one that does not (an older runner) offers every tool, Codex and Claude Code ticked. Nothing is
 * enabled until Done; closing the dialog instead leaves it marked "Tools to confirm" on the list.
 */
function ConfirmTools({
  runner,
  onDone,
}: {
  readonly runner: RunnerListItem;
  readonly onDone: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const notify = useNotify();
  const installed = runner.installedTools ?? null;
  const offered: readonly AgentTool[] =
    installed && installed.length > 0 ? installed : AGENT_TOOLS;
  const [chosen, setChosen] = useState<readonly AgentTool[]>(() =>
    installed && installed.length > 0
      ? installed
      : DEFAULT_AGENT_TOOLS.filter((tool) => offered.includes(tool)),
  );
  const save = useMutation({
    mutationFn: () =>
      api.updateRunner(runner.id, {
        enabledTools: AGENT_TOOLS.filter((tool) => chosen.includes(tool)),
      }),
    onSuccess: () => onDone(),
    onError: (error) => notify.error(error),
  });
  return (
    <div className='space-y-3'>
      <FieldSet>
        <FieldLegend variant='label'>{t('connect.tools')}</FieldLegend>
        <FieldDescription>
          {installed && installed.length > 0
            ? t('connect.toolsDetected')
            : t('connect.toolsManual')}
        </FieldDescription>
        <div className='grid gap-2 sm:grid-cols-2'>
          {offered.map((tool) => (
            <Field key={tool} orientation='horizontal'>
              <Switch
                id={`ag-confirm-tool-${tool}`}
                checked={chosen.includes(tool)}
                onCheckedChange={(checked) =>
                  setChosen(
                    offered.filter((candidate) =>
                      candidate === tool ? checked : chosen.includes(candidate),
                    ),
                  )
                }
              />
              <FieldLabel
                htmlFor={`ag-confirm-tool-${tool}`}
                className='font-normal'
              >
                {t(`tools.${tool}`)}
              </FieldLabel>
            </Field>
          ))}
        </div>
      </FieldSet>
      <div className='flex justify-end gap-2'>
        <Button variant='outline' onClick={onDone}>
          {t('connect.later')}
        </Button>
        <Button
          disabled={chosen.length === 0 || save.isPending}
          onClick={() => save.mutate()}
        >
          {save.isPending ? <Spinner data-icon='inline-start' /> : null}
          {t('connect.done')}
        </Button>
      </div>
    </div>
  );
}

/** Where "Add runtime" is: its purpose, installing it, then confirming the tools it found. */
function ConnectSteps({
  current,
}: {
  readonly current: 1 | 2 | 3;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <ol
      className='flex flex-wrap items-center gap-2 text-xs'
      aria-label={t('connect.steps.label')}
    >
      {([1, 2, 3] as const).map((step) => (
        <li
          key={step}
          aria-current={step === current ? 'step' : undefined}
          className={
            step === current
              ? 'flex items-center gap-1.5 font-medium text-foreground'
              : 'flex items-center gap-1.5 text-muted-foreground'
          }
        >
          <span
            className={
              step <= current
                ? 'flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground'
                : 'flex size-5 items-center justify-center rounded-full border'
            }
          >
            {step}
          </span>
          {t(`connect.steps.s${step}`)}
          {step < 3 ? (
            <span aria-hidden='true' className='px-1'>
              ›
            </span>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
