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
import {
  useNavigationGuard,
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ChevronRightIcon,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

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
import { UnsavedChangesBoundary } from '../../components/unsaved-changes.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import { Checkbox } from '../../components/ui/checkbox.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import { DialogFooter } from '../../components/ui/dialog.js';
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
import { errorText } from '../../hooks/use-notify.js';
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

/** What the form starts with: the coding tools checked, and how many runs at once. */
const DEFAULT_TOOLS: readonly AgentTool[] = DEFAULT_AGENT_TOOLS;
const DEFAULT_SLOTS = '3';

const TRUST_LEVELS: readonly RunnerTrust[] = ['ownerOnly', 'team'];

/** Render the runtimesConnect workflow, including its data and mutations. */
export function AddRunnerSteps(): ReactElement {
  const { close } = useRouteOverlay();
  const canShare = useSetting('agents.runners', 'manage');
  const guard = useUnsavedChangesGuard();
  const [creating, setCreating] = useState(false);
  // Closing the dialog is a navigation too, so this one guard covers Cancel, ×, Escape, the backdrop, browser back and
  // links. Nothing leaves while the command is generated: a failed try still needs the form.
  useNavigationGuard(() => (creating ? false : guard.confirmDiscard()));
  return (
    <UnsavedChangesBoundary guard={guard}>
      <RunnerSetup
        personal={!canShare}
        close={() => void close()}
        onCreating={setCreating}
      />
    </UnsavedChangesBoundary>
  );
}
export function RunnerSetup({
  personal,
  close,
  onCreating,
}: {
  personal: boolean;
  close: () => void;
  /** Told when generating the command starts and ends, which keeps the dialog around it open meanwhile. */
  onCreating: (creating: boolean) => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi(personal ? 'me' : 'settings');
  const canShare = !personal;
  const [trust, setTrust] = useState<RunnerTrust>('ownerOnly');
  const [tools, setTools] = useState<readonly AgentTool[]>(DEFAULT_TOOLS);
  const [toolsMissing, setToolsMissing] = useState(false);
  const [slots, setSlots] = useState(DEFAULT_SLOTS);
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
        enabledTools: tools,
        slots: Number(slots),
        ...(limits ? { toolSlots: limits } : {}),
      });
      setKnown(new Set(before.map((runner) => runner.id)));
      return token;
    },
    onMutate: () => onCreating(true),
    onSettled: () => onCreating(false),
  });
  // The command's token cannot be shown again, but it is not input: once it is there, closing does not ask.
  useUnsavedChanges(
    !create.isSuccess &&
      (trust !== 'ownerOnly' ||
        slots !== DEFAULT_SLOTS ||
        AGENT_TOOLS.some(
          (tool) =>
            tools.includes(tool) !== DEFAULT_TOOLS.includes(tool) ||
            Boolean(toolSlots[tool]?.trim()),
        )),
  );
  // The button that sent the form is below it: bring why it failed into view, and to a screen reader.
  const failureRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (create.error) failureRef.current?.focus();
  }, [create.error]);

  if (create.data && known)
    return (
      <InstallStep
        token={create.data}
        known={known}
        personal={personal}
        onClose={() => void close()}
      />
    );

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const count = Number(slots);
    const badSlots = !(Number.isInteger(count) && count >= 1 && count <= 64);
    const badToolSlots = readToolSlots(toolSlots, tools) === undefined;
    setToolsMissing(tools.length === 0);
    setSlotsInvalid(badSlots);
    setToolSlotsInvalid(badToolSlots);
    // An invalid limit is in the advanced options: open them so it shows.
    if (badToolSlots) setAdvanced(true);
    if (tools.length === 0 || badSlots || badToolSlots) return;
    create.mutate();
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      {create.error ? (
        <Alert ref={failureRef} variant='destructive' tabIndex={-1}>
          <AlertCircleIcon />
          <AlertDescription>
            {errorText(t, create.error, t('common.requestFailed'))}
          </AlertDescription>
        </Alert>
      ) : null}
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
          {t('runtimes.trust.ownerOnlyHint')}
        </p>
      )}
      <p className='text-sm text-muted-foreground'>
        {t('runtimes.trust.isolationHint')}
      </p>
      <FieldSet data-invalid={toolsMissing ? true : undefined}>
        <FieldLegend variant='label'>{t('connect.tools')}</FieldLegend>
        {canShare && (
          <FieldDescription>{t('connect.toolsHint')}</FieldDescription>
        )}
        <div className='grid gap-2 sm:grid-cols-2'>
          {AGENT_TOOLS.map((tool) => (
            <Field key={tool} orientation='horizontal'>
              <Checkbox
                id={`ag-add-tool-${tool}`}
                checked={tools.includes(tool)}
                onCheckedChange={(checked) => {
                  setToolsMissing(false);
                  setTools(
                    AGENT_TOOLS.filter((candidate) =>
                      candidate === tool ? checked : tools.includes(candidate),
                    ),
                  );
                }}
              />
              <FieldLabel
                htmlFor={`ag-add-tool-${tool}`}
                className='font-normal'
              >
                {t(`tools.${tool}`)}
              </FieldLabel>
            </Field>
          ))}
        </div>
        {toolsMissing ? (
          <FieldError>{t('connect.toolsRequired')}</FieldError>
        ) : null}
      </FieldSet>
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
      {/* The steps scroll with the panel, so their actions are a dialog footer without the bar it draws at the edge. */}
      <DialogFooter className='mx-0 mb-0 rounded-none border-0 bg-transparent p-0'>
        <Button type='button' variant='outline' onClick={() => void close()}>
          {t('actions.cancel')}
        </Button>
        <Button type='submit' disabled={create.isPending}>
          {create.isPending ? <Spinner data-icon='inline-start' /> : null}
          {t('connect.createCredential')}
        </Button>
      </DialogFooter>
    </form>
  );
}

function InstallStep({
  personal,
  token,
  known,
  onClose,
}: {
  readonly personal: boolean;
  readonly token: RegistrationToken;
  readonly known: ReadonlySet<string>;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi(personal ? 'me' : 'settings');
  const format = useFormatters();
  const server = useServerUrl();
  const [system, setSystem] = useState(() =>
    guessSystem(typeof navigator === 'undefined' ? '' : navigator.userAgent),
  );
  // Polled while waiting, and fetched again as soon as the server announces a runner.
  const runners = useQuery({
    queryKey: personal
      ? [...agentsKeys.runners, 'personal']
      : agentsKeys.runners,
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
        {t('connect.tokenTools', {
          tools: (token.enabledTools ?? AGENT_TOOLS)
            .map((tool) => t(`tools.${tool}`))
            .join(', '),
        })}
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
            <CheckCircle2Icon className='mt-0.5 size-4 shrink-0 text-[oklch(0.5_0.12_155)]' />
            <div className='min-w-0 space-y-1.5'>
              <p className='text-sm font-medium'>
                {t('connect.connected', { name: connected.name })}
              </p>
              <RunnerToolsCell runner={connected} />
              {noCodingToolsFound(connected) ? (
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
      <DialogFooter className='mx-0 mb-0 rounded-none border-0 bg-transparent p-0'>
        <Button onClick={onClose}>
          {connected ? t('connect.done') : t('actions.close')}
        </Button>
      </DialogFooter>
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
