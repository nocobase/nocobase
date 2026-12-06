/**
 * A reply's process as the transcript shows it, between its texts: consecutive reasoning and tool calls fold into one
 * line that says what the agent did ("Thought 2 times · Ran 2 commands · Read 1 file"); open, each step is one row
 * titled by its kind and what it ran or touched, with its state on the right, and a row opens to its output, the
 * lines an edit changed, or the whole thought. A live group stays open on its current step, and a group with a
 * failed step opens by itself; finished, the rest fold away. Around the groups: the agent's todo list as a card with
 * its progress, a sub-agent's card, where a reply stands before its first output, and the thin line a finished turn
 * closes with.
 */
import { useTranslation } from '@nocobase/i18n/client';
import {
  BookOpenIcon,
  BrainIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleIcon,
  FileTextIcon,
  GlobeIcon,
  LinkIcon,
  ListChecksIcon,
  LoaderIcon,
  PencilIcon,
  SearchIcon,
  TerminalIcon,
  UsersIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import type {
  AIToolPart,
  AppUIData,
  RunToolCall,
} from '@nocobase/app-plugin-agents/client/chat';
import { useSavedToolOutput } from '@nocobase/app-plugin-agents/client/chat';
import { Button } from '#components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import { cn } from 'cn';

import { ChatMarkdown } from './chat-markdown.js';
import { useChatTranslation } from './chat-i18n.js';
import {
  diffStat,
  durationText,
  stepOf,
  lineDiff,
  OUTPUT_TAIL_LINES,
  outputTail,
  outputText,
  patchLines,
  stepSummary,
  tokens,
  toolChanges,
  toolResult,
  webSources,
  type DiffLine,
  type PlanEntry,
  type ProcessStep,
  type StepKind,
  type WebSource,
} from './process-steps.js';

const KIND_ICON: Readonly<Record<StepKind, typeof FileTextIcon>> = {
  think: BrainIcon,
  execute: TerminalIcon,
  read: FileTextIcon,
  skill: BookOpenIcon,
  edit: PencilIcon,
  search: SearchIcon,
  fetch: GlobeIcon,
  other: WrenchIcon,
};

/** A terminal's colors, for what a tool printed; the same in light and dark. */
export const TERMINAL =
  'bg-[oklch(0.23_0.02_264)] text-[oklch(0.9_0.01_264)] dark:bg-[oklch(0.17_0.015_264)]';

const ROW_TRIGGER =
  'w-full rounded px-1 text-left hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none';

/** A line that opens to more: icons and a label followed by a chevron shown on hover, keyboard focus or when open. */
export function Folded({
  icons,
  label,
  extra,
  children,
  part,
  open,
  onOpenChange,
  live,
}: {
  readonly icons: ReactNode;
  readonly label: ReactNode;
  /** After the label: a failure mark. */
  readonly extra?: ReactNode;
  readonly children: ReactNode;
  /** `data-chat-part`. */
  readonly part: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly live?: boolean;
}): ReactElement {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      className='min-w-0 max-w-full'
      data-chat-part={part}
      data-process-live={live ? 'true' : undefined}
    >
      <CollapsibleTrigger className='group/fold flex min-h-7 w-full min-w-0 items-center gap-2 rounded-md text-left text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none'>
        <span className='inline-flex shrink-0 gap-1' aria-hidden='true'>
          {icons}
        </span>
        <span className='min-w-0 truncate'>{label}</span>
        {extra}
        <ChevronRightIcon
          aria-hidden='true'
          className={cn(
            'size-3.5 shrink-0 opacity-0 transition-[opacity,transform] group-hover/fold:opacity-100 group-focus-visible/fold:opacity-100 motion-reduce:transition-none',
            open && 'rotate-90 opacity-100',
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className='mt-1 mb-1 min-w-0'>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

function Spin({ className }: { readonly className?: string }): ReactElement {
  return (
    <LoaderIcon
      aria-hidden='true'
      className={cn('size-3.5 shrink-0 motion-safe:animate-spin', className)}
    />
  );
}

export function DiffBlock({
  path,
  lines,
}: {
  readonly path: string;
  readonly lines: readonly DiffLine[];
}): ReactElement {
  const { added, removed } = diffStat(lines);
  return (
    <div className='overflow-hidden rounded-lg border bg-card'>
      <div className='flex min-w-0 items-center gap-2 border-b bg-muted px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground'>
        <span className='min-w-0 flex-1 truncate'>{path}</span>
        <span className='shrink-0 tabular-nums'>{`+${added} −${removed}`}</span>
      </div>
      <pre
        className='max-h-80 overflow-auto py-1 font-mono text-[11px] leading-relaxed'
        data-chat-diff
      >
        {lines.map((line) => (
          <span
            key={line.key}
            className={cn(
              'block px-2.5 whitespace-pre',
              line.type === 'added' &&
                'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
              line.type === 'removed' &&
                'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-300',
            )}
          >
            {line.type === 'added'
              ? '+ '
              : line.type === 'removed'
                ? '- '
                : '  '}
            {line.text}
          </span>
        ))}
      </pre>
    </div>
  );
}

/** What a tool printed, as a terminal shows it: at most its last lines, scrolling inside a bounded height. */
export function TerminalOutput({
  output,
  failed,
}: {
  readonly output: string;
  readonly failed?: boolean;
}): ReactElement {
  const { t } = useChatTranslation();
  const tail = outputTail(output);
  return (
    <div className='min-w-0'>
      <pre
        className={cn(
          'max-h-52 overflow-auto rounded-lg px-2.5 py-2 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap',
          TERMINAL,
        )}
        data-chat-output={failed ? 'failed' : 'done'}
      >
        {tail.omitted ? (
          <span className='block opacity-60'>
            {t('chat.process.output.omitted', { count: tail.omitted })}
          </span>
        ) : null}
        <span className={cn(failed && 'text-red-300')}>{tail.text}</span>
      </pre>
      {tail.omitted ? (
        <p
          className='px-0.5 pt-1 text-[11px] text-muted-foreground'
          data-chat-output-tail
        >
          {t('chat.process.output.tail', {
            total: tail.total,
            shown: OUTPUT_TAIL_LINES,
          })}
        </p>
      ) : null}
    </div>
  );
}

function CompleteOutput({
  output,
  truncated = false,
}: {
  readonly output: string;
  readonly truncated?: boolean;
}): ReactElement {
  const { t } = useChatTranslation();
  return (
    <pre
      aria-label={t('chat.process.output.full')}
      tabIndex={0}
      className={cn(
        'max-h-64 overflow-auto rounded-lg px-2.5 py-2 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap',
        TERMINAL,
      )}
      data-chat-full-output
    >
      {truncated ? (
        <span className='block opacity-70'>
          {t('chat.process.output.truncated')}
        </span>
      ) : null}
      {output}
    </pre>
  );
}

function SavedToolOutput({
  runId,
  seq,
  toolCallId,
}: {
  readonly runId: string;
  readonly seq: number;
  readonly toolCallId: string;
}): ReactElement {
  const { t } = useChatTranslation();
  const query = useSavedToolOutput(runId, seq, toolCallId);
  if (query.isError)
    return (
      <p role='alert' className='text-xs text-destructive'>
        {t('chat.process.output.unavailable')}
      </p>
    );
  if (!query.data)
    return (
      <p role='status' className='text-xs text-muted-foreground'>
        {t('chat.process.output.loading')}
      </p>
    );
  return <CompleteOutput {...query.data} />;
}

function FullOutputToggle({
  preview,
  result,
  saved,
  toolCallId,
}: {
  readonly preview: ReactNode;
  readonly result: unknown;
  readonly saved?: ProcessStep['savedOutput'];
  readonly toolCallId: string;
}): ReactElement {
  const { t } = useChatTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      {!open && preview}
      <div>
        <Button
          size='sm'
          variant='ghost'
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {t(
            open ? 'chat.process.output.hideFull' : 'chat.process.output.full',
          )}
        </Button>
        {open &&
          (saved ? (
            <SavedToolOutput {...saved} toolCallId={toolCallId} />
          ) : (
            <CompleteOutput
              output={
                typeof result === 'string'
                  ? result
                  : (JSON.stringify(result, null, 2) ?? '')
              }
            />
          ))}
      </div>
    </>
  );
}

/** The sources a web search returned, as links. */
export function WebSourceList({
  sources,
  className,
}: {
  readonly sources: readonly WebSource[];
  readonly className?: string;
}): ReactElement {
  return (
    <ul className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      {sources.map((source) => (
        <li key={source.url} className='min-w-0'>
          <a
            href={source.url}
            target='_blank'
            rel='noreferrer noopener'
            className='flex min-w-0 items-center gap-1.5 text-xs text-primary hover:underline'
          >
            <LinkIcon aria-hidden='true' className='size-3 shrink-0' />
            <span className='min-w-0 truncate'>{source.title}</span>
            <span className='shrink-0 text-muted-foreground'>
              {source.host}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** A thought's first sentence, for its row. */
function firstSentence(value: string): string {
  const line =
    value
      .split('\n')
      .find((each) => each.trim())
      ?.trim() ?? '';
  const sentence = /^.+?[。！？.!?](?=\s|$)/u.exec(line)?.[0] ?? line;
  // Markdown emphasis around a summary's title (Codex's "**Checking files**") is not part of what it says.
  return sentence.replace(/^[#>\-\s]+/u, '').replace(/\*\*|__/gu, '');
}

function ThinkRow({ step }: { readonly step: ProcessStep }): ReactElement {
  const { t } = useChatTranslation();
  const [open, setOpen] = useState(false);
  const part = step.part.type === 'reasoning' ? step.part : null;
  const content = part?.text ?? '';
  const live = step.status === 'running';
  const head = (
    <span className='flex min-w-0 items-center gap-2 py-0.5 text-xs'>
      <span className='w-14 shrink-0 text-muted-foreground'>
        {t('chat.process.kinds.think')}
      </span>
      <span
        className={cn(
          'min-w-0 flex-1 truncate text-muted-foreground',
          live && 'motion-safe:animate-pulse',
        )}
      >
        {live ? t('chat.process.thinking') : firstSentence(content)}
      </span>
    </span>
  );
  const body = (
    <div className='mt-0.5 mb-1.5 min-w-0 pl-16 text-xs text-muted-foreground'>
      <ChatMarkdown content={content} className='text-xs [&_p]:leading-5' />
    </div>
  );
  // A thought being written shows whole as it grows.
  if (live)
    return (
      <div
        className='flex min-w-0 gap-2 px-1 py-0.5'
        data-chat-step='think'
        data-step-status='running'
      >
        <span className='w-14 shrink-0 text-xs text-muted-foreground'>
          {t('chat.process.kinds.think')}
        </span>
        <div className='min-w-0 flex-1 text-xs text-muted-foreground'>
          <ChatMarkdown content={content} className='text-xs [&_p]:leading-5' />
          <span className='ml-0.5 inline-block h-3 w-1.5 animate-pulse rounded-sm bg-foreground/50 align-middle motion-reduce:animate-none' />
        </div>
      </div>
    );
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      data-chat-step='think'
      data-step-status='done'
    >
      <CollapsibleTrigger className={ROW_TRIGGER}>{head}</CollapsibleTrigger>
      <CollapsibleContent>{body}</CollapsibleContent>
    </Collapsible>
  );
}

/** Formatted JSON, for a tool the panel knows nothing about. */
function JsonBlock({
  title,
  value,
}: {
  readonly title: string;
  readonly value: unknown;
}): ReactElement {
  return (
    <div className='min-w-0'>
      <p className='px-0.5 pb-0.5 text-[11px] text-muted-foreground'>{title}</p>
      <pre className='max-h-52 overflow-auto rounded-lg bg-muted px-2.5 py-2 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap'>
        {outputText(value)}
      </pre>
    </div>
  );
}

function lineCount(output: string): number {
  return output.split('\n').filter((line) => line.trim()).length;
}

/** One tool call: its kind, what it ran or touched, its state; open, its changes and output. */
function StepRow({
  step,
  stopped,
}: {
  readonly step: ProcessStep;
  /** The reply was stopped by the person: an unfinished call reads "Stopped" rather than "Interrupted". */
  readonly stopped: boolean;
}): ReactElement {
  const { t } = useChatTranslation();
  const part = step.part as AIToolPart;
  // A failed call opens on what it printed, as its group does.
  const [open, setOpen] = useState(step.status === 'failed');
  const result = toolResult(part);
  const output = outputText(result).trimEnd();
  const changes =
    step.kind === 'edit' ? toolChanges(part) : { edits: [], patches: [] };
  const diffs = [
    ...changes.edits.map((edit) => ({
      key: `edit:${edit.path}:${edit.oldText ?? ''}:${edit.newText}`,
      path: edit.path || step.subject || '',
      lines: lineDiff(edit.oldText, edit.newText),
    })),
    ...changes.patches.map((patch) => ({
      key: `patch:${patch.path}:${patch.diff}`,
      path: patch.path || step.subject || '',
      lines: patchLines(patch.diff),
    })),
  ];
  const sources = step.kind === 'search' ? webSources(part) : [];
  const generic = step.generic;
  // An edit's diff says what it did; the tool's own "The file … has been updated" says nothing more.
  const shownOutput =
    (step.kind === 'edit' && step.status !== 'failed') || sources.length
      ? ''
      : output;
  let meta: ReactNode = null;
  if (step.status === 'running') meta = <Spin className='text-primary' />;
  else if (step.status === 'failed')
    meta = (
      <span className='inline-flex shrink-0 items-center gap-0.5 text-[11px] text-destructive'>
        <XIcon aria-hidden='true' className='size-3.5' />
        {[
          step.exitCode === null
            ? null
            : t('chat.process.status.exitCode', { code: step.exitCode }),
          durationText(step.durationMs),
        ]
          .filter(Boolean)
          .join(' · ')}
      </span>
    );
  else if (step.status === 'interrupted')
    meta = (
      <span className='shrink-0 text-[11px] text-muted-foreground'>
        {t(
          stopped
            ? 'chat.process.status.stopped'
            : 'chat.process.status.interrupted',
        )}
      </span>
    );
  else {
    let words: string | null = null;
    let tone = 'text-muted-foreground';
    if (step.kind === 'edit' && diffs.length) {
      const stat = diffs.reduce(
        (sum, diff) => {
          const each = diffStat(diff.lines);
          return {
            added: sum.added + each.added,
            removed: sum.removed + each.removed,
          };
        },
        { added: 0, removed: 0 },
      );
      words = [
        stat.added ? `+${stat.added}` : null,
        stat.removed ? `−${stat.removed}` : null,
      ]
        .filter(Boolean)
        .join(' ');
      if (stat.added) tone = 'text-emerald-600 dark:text-emerald-400';
    } else if (step.kind === 'read' && output)
      words = t('chat.process.meta.lines', { count: lineCount(output) });
    else if (step.kind === 'search' && (sources.length || output))
      words = t('chat.process.meta.results', {
        count: sources.length || lineCount(output),
      });
    else if (step.kind === 'execute' && !output)
      words = t('chat.process.status.noOutput');
    const took = durationText(step.durationMs);
    if (took) words = words ? `${words} · ${took}` : took;
    if (words)
      meta = (
        <span className={cn('shrink-0 text-[11px] tabular-nums', tone)}>
          {words}
        </span>
      );
  }
  const kindLabel =
    step.label ??
    (step.kind === 'edit' && step.action !== 'edit'
      ? t(`chat.process.actions.${step.action}`)
      : t(`chat.process.kinds.${step.kind}`));
  const row = (
    <span className='flex min-w-0 items-center gap-2 py-0.5 text-xs'>
      <span
        className={cn(
          'shrink-0 text-muted-foreground',
          // An MCP server or an application's tool keeps its whole name.
          step.label === null
            ? 'w-14 truncate'
            : 'min-w-14 max-w-[45%] truncate',
        )}
        title={kindLabel}
      >
        {kindLabel}
      </span>
      <code
        className='min-w-0 flex-1 truncate font-mono text-[11px]'
        title={step.subject ?? undefined}
      >
        {step.subject}
      </code>
      {meta}
    </span>
  );
  const body: ReactNode[] = [];
  for (const diff of diffs)
    body.push(<DiffBlock key={diff.key} path={diff.path} lines={diff.lines} />);
  if (sources.length)
    body.push(
      <WebSourceList key='sources' sources={sources} className='pl-16' />,
    );
  if (generic && part.input !== undefined)
    body.push(
      <JsonBlock
        key='input'
        title={t('chat.process.input')}
        value={part.input}
      />,
    );
  const preview = generic ? (
    result === undefined ? null : (
      <JsonBlock key='result' title={t('chat.process.result')} value={result} />
    )
  ) : shownOutput.trim() ? (
    <TerminalOutput
      key='output'
      output={shownOutput}
      failed={step.status === 'failed'}
    />
  ) : null;
  if (step.savedOutput || outputTail(output).omitted > 0)
    body.push(
      <FullOutputToggle
        key='full-output'
        preview={preview}
        result={result}
        saved={step.savedOutput}
        toolCallId={part.toolCallId}
      />,
    );
  else if (preview) body.push(preview);
  if (!body.length)
    return (
      <div
        className='px-1'
        data-chat-step={step.kind}
        data-step-status={step.status}
      >
        {row}
      </div>
    );
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      data-chat-step={step.kind}
      data-step-status={step.status}
    >
      <CollapsibleTrigger className={ROW_TRIGGER}>{row}</CollapsibleTrigger>
      <CollapsibleContent className='mt-1 mb-2 flex min-w-0 flex-col gap-2'>
        {body}
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Consecutive reasoning and tool calls as one line that opens to a row per step. Open while the reply works on it
 * (`live`) or when a step failed, until the person chooses otherwise.
 */
export function ProcessGroup({
  steps,
  live,
  stopped = false,
  onOpen,
}: {
  readonly steps: readonly ProcessStep[];
  readonly live: boolean;
  readonly stopped?: boolean;
  /** Called once the group is open, by the person or by itself: what it shows may need more data. */
  readonly onOpen?: () => void;
}): ReactElement | null {
  const { t } = useChatTranslation();
  const [manual, setManual] = useState<boolean | null>(null);
  const running = live && steps.some((step) => step.status === 'running');
  const failures = steps.filter((step) => step.status === 'failed');
  const failed = failures.length;
  const open = manual ?? (running || failed > 0);
  useEffect(() => {
    if (open) onOpen?.();
  }, [open, onOpen]);
  if (steps.length === 0) return null;
  // One failed command keeps its exit code on the folded line.
  const failedCode = failed === 1 ? failures[0].exitCode : null;
  const kinds = stepSummary(steps);
  const onlyThinking = kinds.length === 1 && kinds[0].kind === 'think';
  const label =
    running && onlyThinking
      ? t('chat.process.thinking')
      : [
          ...kinds.map(({ kind, count }) =>
            t(`chat.process.counts.${kind}`, { count }),
          ),
          ...(running ? [t('chat.process.inProgress')] : []),
        ].join(t('chat.process.separator'));
  return (
    <Folded
      part='process'
      live={running}
      open={open}
      onOpenChange={setManual}
      icons={
        running ? (
          <Spin />
        ) : (
          kinds.map(({ kind }) => {
            const Icon = KIND_ICON[kind];
            return <Icon key={kind} className='size-3.5' />;
          })
        )
      }
      label={
        <span
          className={cn(running && onlyThinking && 'motion-safe:animate-pulse')}
        >
          {label}
        </span>
      }
      extra={
        failed ? (
          <span
            className='inline-flex shrink-0 items-center gap-0.5 text-destructive'
            data-process-failed={failed}
          >
            <XIcon aria-hidden='true' className='size-3.5' />
            {t('chat.process.failed', { count: failed })}
            {failedCode === null
              ? null
              : `${t('chat.process.separator')}${t('chat.process.status.exitCode', { code: failedCode })}`}
          </span>
        ) : null
      }
    >
      <ol className='ml-1.5 flex max-h-[28rem] min-w-0 flex-col gap-px overflow-y-auto border-l-2 pl-2.5'>
        {steps.map((step) => (
          <li key={step.key} className='min-w-0'>
            {step.kind === 'think' ? (
              <ThinkRow step={step} />
            ) : (
              <StepRow step={step} stopped={stopped} />
            )}
          </li>
        ))}
      </ol>
    </Folded>
  );
}

function PlanIcon({
  status,
}: {
  readonly status: PlanEntry['status'];
}): ReactElement {
  if (status === 'completed')
    return (
      <CheckIcon
        aria-hidden='true'
        className='size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400'
      />
    );
  if (status === 'in_progress') return <Spin className='text-primary' />;
  return (
    <CircleIcon
      aria-hidden='true'
      className='size-3.5 shrink-0 text-muted-foreground'
    />
  );
}

/** The agent's todo list: each entry with where it stands, and how many are done. */
export function PlanCard({
  entries,
}: {
  readonly entries: readonly PlanEntry[];
}): ReactElement {
  const { t } = useChatTranslation();
  const done = entries.filter((entry) => entry.status === 'completed').length;
  const title = t('chat.process.plan', { done, total: entries.length });
  return (
    <div
      className='rounded-lg border bg-card px-3 py-2.5'
      data-chat-part='plan'
    >
      <div className='mb-1.5 flex items-center gap-2 text-[13px] font-medium'>
        <ListChecksIcon aria-hidden='true' className='size-4' />
        {title}
        <span
          className='h-1 w-20 overflow-hidden rounded-full bg-muted'
          role='progressbar'
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={entries.length}
          aria-valuenow={done}
        >
          <span
            className='block h-full bg-primary'
            style={{ width: `${(done / Math.max(1, entries.length)) * 100}%` }}
          />
        </span>
      </div>
      <ul className='flex flex-col gap-1 text-[13px]'>
        {entries.map((entry, index) => (
          <li
            // eslint-disable-next-line react/no-array-index-key -- entries may repeat their text; the list is replaced whole
            key={index}
            className={cn(
              'flex items-start gap-2',
              entry.status === 'completed' && 'text-muted-foreground',
            )}
            data-plan-status={entry.status}
          >
            <span className='mt-0.5'>
              <PlanIcon status={entry.status} />
            </span>
            <span className='min-w-0 wrap-anywhere'>{entry.content}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Another agent working on a task the reply gave it: the task, how it stands, and what it concluded. */
/** A call a sub-agent made, read from the run's events, as the tool part the process rows read. */
function childPart(call: RunToolCall): AIToolPart {
  const base = {
    type: 'dynamic-tool' as const,
    toolName: call.tool,
    toolCallId: call.toolUseId,
    input: call.input,
  };
  if (call.endedAt === null) return { ...base, state: 'input-available' };
  return call.isError
    ? { ...base, state: 'output-error', errorText: call.output ?? '' }
    : { ...base, state: 'output-available', output: call.output ?? '' };
}

export function SubAgentCard({
  part,
  live,
  calls = null,
  durationMs = null,
}: {
  readonly part: AIToolPart;
  readonly live: boolean;
  /** The calls it made, from the run's events; null when they are not known (not read, not reported, not allowed). */
  readonly calls?: readonly RunToolCall[] | null;
  /** How long it worked, from the run's events. */
  readonly durationMs?: number | null;
}): ReactElement {
  const { t } = useChatTranslation();
  const input = (part.input ?? {}) as Record<string, unknown>;
  const task =
    [input.description, input.title, input.prompt, input.message].find(
      (value): value is string => typeof value === 'string' && !!value.trim(),
    ) ?? '';
  const failed =
    part.state === 'output-error' || part.state === 'output-denied';
  const done = part.state === 'output-available';
  const status = failed
    ? 'failed'
    : done
      ? 'done'
      : live
        ? 'running'
        : 'interrupted';
  const conclusion = outputText(toolResult(part)).trim();
  return (
    <div
      className='rounded-lg border bg-card px-3 py-2'
      data-chat-part='sub-agent'
      data-sub-agent-status={status}
    >
      <div className='flex min-w-0 items-center gap-2 text-[13px] font-medium'>
        <UsersIcon aria-hidden='true' className='size-4 shrink-0' />
        <span className='min-w-0 flex-1 truncate'>
          {task
            ? t('chat.process.subAgent.title', {
                task: task.split('\n')[0].trim(),
              })
            : t('chat.process.subAgent.untitled')}
        </span>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 text-[11px] font-normal',
            status === 'done' && 'text-emerald-600 dark:text-emerald-400',
            status === 'failed' && 'text-destructive',
            (status === 'running' || status === 'interrupted') &&
              'text-muted-foreground',
          )}
        >
          {status === 'running' ? <Spin className='text-primary' /> : null}
          {[
            t(`chat.process.subAgent.${status}`),
            calls === null
              ? null
              : t('chat.process.subAgent.steps', { count: calls.length }),
            durationText(durationMs),
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>
      {conclusion ? (
        <p className='mt-1 line-clamp-3 text-xs whitespace-pre-line text-muted-foreground'>
          {conclusion}
        </p>
      ) : null}
      {calls?.length ? (
        <div className='mt-1'>
          <ProcessGroup
            steps={calls.map((call) =>
              stepOf(childPart(call), call.toolUseId, live, undefined, {
                durationMs: call.durationMs,
                exitCode: call.exitCode,
              }),
            )}
            live={live}
          />
        </div>
      ) : null}
    </div>
  );
}

/** The thin line a finished turn closes with: stopped or failed, how long it took, its tokens. */
export function TurnFooter({
  turn,
}: {
  readonly turn: AppUIData['turn'];
}): ReactElement | null {
  const { t } = useChatTranslation();
  const { i18n } = useTranslation();
  const seconds =
    turn.durationMs === undefined ? null : Math.round(turn.durationMs / 1000);
  const ending =
    turn.outcome === 'cancelled'
      ? t('chat.process.turn.cancelled')
      : turn.outcome === 'failed'
        ? t('chat.process.turn.failed')
        : null;
  const text = [
    seconds === null
      ? null
      : seconds < 60
        ? t('chat.process.turn.seconds', { count: seconds })
        : t('chat.process.turn.minutes', {
            minutes: Math.floor(seconds / 60),
            seconds: seconds % 60,
          }),
    turn.inputTokens === undefined
      ? null
      : t('chat.process.turn.input', {
          count: tokens(turn.inputTokens, i18n.language),
        }),
    turn.cacheReadTokens
      ? t('chat.process.turn.cached', {
          count: tokens(turn.cacheReadTokens, i18n.language),
        })
      : null,
    turn.outputTokens === undefined
      ? null
      : t('chat.process.turn.output', {
          count: tokens(turn.outputTokens, i18n.language),
        }),
  ]
    .filter(Boolean)
    .join(' · ');
  if (!text && !ending) return null;
  return (
    <div
      className='flex items-center gap-2.5 pt-1 text-[11px] text-muted-foreground tabular-nums before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border'
      data-chat-part='turn'
      data-turn-outcome={turn.outcome}
    >
      <span className='min-w-0 text-center'>
        {ending ? (
          <span className={cn(turn.outcome === 'failed' && 'text-destructive')}>
            {ending}
          </span>
        ) : null}
        {ending && text ? ' · ' : null}
        {text}
      </span>
    </div>
  );
}

const PHASES = ['waiting', 'preparing', 'starting', 'thinking'] as const;

/** Where a reply stands before its first output, and the stages before and after it. */
export function PhaseLine({
  phase,
}: {
  readonly phase: AppUIData['phase']['phase'];
}): ReactElement {
  const { t } = useChatTranslation();
  const current = PHASES.indexOf(phase);
  return (
    <div
      className='flex flex-col gap-0.5'
      data-chat-part='phase'
      data-phase={phase}
    >
      <p
        role='status'
        aria-live='polite'
        className='flex min-h-6 items-center gap-2 text-xs text-muted-foreground'
      >
        <Spin />
        {t(`chat.process.phase.${phase}`)}
      </p>
      <ol
        className='ml-5.5 flex flex-wrap items-center gap-x-1 text-[11px] text-muted-foreground'
        aria-hidden='true'
      >
        {PHASES.map((each, index) => (
          <li
            key={each}
            className={cn(
              'inline-flex items-center gap-1',
              index === current && 'text-primary',
              index > current && 'opacity-50',
            )}
            data-stage={
              index < current ? 'done' : index === current ? 'current' : 'next'
            }
          >
            {index > 0 ? <span className='opacity-60'>›</span> : null}
            {index < current ? '✓' : index === current ? '●' : '○'}{' '}
            {t(`chat.process.stages.${each}`)}
          </li>
        ))}
      </ol>
    </div>
  );
}
