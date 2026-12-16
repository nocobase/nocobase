/**
 * A reply's process — its reasoning and the tool calls its agent made — as steps a person reads: what kind each is
 * (ran a command, read a file, edited one…), what it was about and what came back, the same for Claude Code, Codex,
 * ACP agents and the online agent, whose tools are named differently. Consecutive reasoning and tool calls form one
 * group (`processGroups`); what needs its own place — a tool with a card of its own, a call waiting for the person, a
 * sub-agent, the agent's todo list (`planOf`) — breaks the group and stands between them.
 */
import { getToolName } from 'ai';

import type {
  AIToolPart,
  AppUIMessage,
} from '@nocobase/app-plugin-agents/client/chat';

export type StepKind =
  | 'think'
  | 'execute'
  | 'read'
  | 'skill'
  | 'edit'
  | 'search'
  | 'fetch'
  | 'other';

/** `interrupted`: the call never returned because the reply ended (stopped, or its run failed). */
export type StepStatus = 'running' | 'done' | 'failed' | 'interrupted';

/** What an edit did to its file, when the tool says so; `edit` otherwise. */
export type EditAction = 'edit' | 'write' | 'create' | 'delete' | 'move';

type Part = AppUIMessage['parts'][number];
export type ReasoningPart = Extract<Part, { type: 'reasoning' }>;

/** How an application names a tool of its own in the process (`agents.toolRenderers.add`'s `label` and `summary`). */
export interface ToolDisplay {
  readonly label?: string;
  readonly summary?: (input: unknown, output: unknown) => string | null;
}

export interface ProcessStep {
  readonly key: string;
  readonly kind: StepKind;
  /** What the type column says in place of the kind: an MCP server, an application tool's label. */
  readonly label: string | null;
  /** What it was about: the command, the file, the pattern; null for reasoning. */
  readonly subject: string | null;
  /** The tool's own name; null for reasoning. */
  readonly tool: string | null;
  readonly status: StepStatus;
  readonly action: EditAction;
  /** A command's exit code, when it reported one other than 0. */
  readonly exitCode: number | null;
  /** How long the call took, from the run's own events; null when they say nothing or could not be read. */
  readonly durationMs: number | null;
  readonly savedOutput?: { readonly runId: string; readonly seq: number };
  /** A tool the panel knows nothing about (no MCP server, no application label or summary): opens to its JSON. */
  readonly generic: boolean;
  readonly part: AIToolPart | ReasoningPart;
}

const KIND_OF_TOOL: Readonly<Record<string, StepKind>> = {
  bash: 'execute',
  shell: 'execute',
  commandexecution: 'execute',
  exec: 'execute',
  exec_command: 'execute',
  local_shell: 'execute',
  killshell: 'execute',
  bashoutput: 'execute',
  read: 'read',
  view: 'read',
  view_image: 'read',
  read_file: 'read',
  notebookread: 'read',
  skill: 'skill',
  edit: 'edit',
  multiedit: 'edit',
  write: 'edit',
  write_file: 'edit',
  notebookedit: 'edit',
  apply_patch: 'edit',
  filechange: 'edit',
  grep: 'search',
  glob: 'search',
  ls: 'search',
  list_dir: 'search',
  websearch: 'search',
  web_search: 'search',
  toolsearch: 'search',
  webfetch: 'fetch',
  web_fetch: 'fetch',
  fetch: 'fetch',
};

const ACP_KINDS: Readonly<Record<string, StepKind>> = {
  execute: 'execute',
  read: 'read',
  edit: 'edit',
  delete: 'edit',
  move: 'edit',
  search: 'search',
  fetch: 'fetch',
};

/** Tools that run another agent on a task of its own: shown as a card of their own (`SubAgentCard`). */
const SUB_AGENT_TOOLS = new Set(['task', 'agent', 'spawn_agent']);

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (Array.isArray(value) && value.every((item) => typeof item === 'string'))
    return value.join(' ').trim() || null;
  return null;
}

/** A shell command as a person reads it: without a `bash -lc` wrapper and a leading `cd <dir> &&`. */
export function commandText(command: string): string {
  let shown = command.trim();
  const wrapped = /^(?:\/bin\/)?(?:ba|z)?sh\s+-l?c\s+(['"])([\s\S]*)\1$/u.exec(
    shown,
  );
  if (wrapped) shown = wrapped[2].trim();
  return shown.replace(/^cd\s+\S+\s*&&\s*/u, '');
}

function firstLine(value: string): string {
  const line = value.split('\n').find((each) => each.trim()) ?? value;
  return line.trim();
}

/** The files a patch (`*** Begin Patch`) touches, and what it did to the first. */
function patchFiles(patch: string): {
  readonly paths: readonly string[];
  readonly action: EditAction;
} {
  const paths: string[] = [];
  let action: EditAction | null = null;
  for (const match of patch.matchAll(
    /^\*\*\* (Update|Add|Delete) File: (.+)$|^\*\*\* Move to: (.+)$/gmu,
  )) {
    if (match[3]) {
      const from = paths.pop();
      paths.push(from ? `${from} → ${match[3].trim()}` : match[3].trim());
      action ??= 'move';
      if (action === 'edit') action = 'move';
      continue;
    }
    paths.push(match[2].trim());
    action ??=
      match[1] === 'Add' ? 'create' : match[1] === 'Delete' ? 'delete' : 'edit';
  }
  return { paths, action: action ?? 'edit' };
}

/** Codex's file changes: `[{ path, kind: { type, move_path } }]` or `{ [path]: { type, … } }`. */
function changeEntries(changes: unknown): [string, Record<string, unknown>][] {
  if (Array.isArray(changes))
    return changes.map((change) => [
      text(record(change).path) ?? '',
      record(change),
    ]);
  if (changes && typeof changes === 'object')
    return Object.entries(changes).map(([path, change]) => [
      path,
      record(change),
    ]);
  return [];
}

function changeAction(change: Record<string, unknown>): EditAction {
  const kind = record(change.kind);
  const type = text(kind.type) ?? text(change.type) ?? text(change.kind);
  if (text(kind.move_path) ?? text(change.move_path)) return 'move';
  return type === 'add' ? 'create' : type === 'delete' ? 'delete' : 'edit';
}

function pathOf(input: Record<string, unknown>): string | null {
  for (const key of ['file_path', 'path', 'notebook_path', 'filePath', 'file'])
    if (text(input[key])) return text(input[key]);
  const entries = changeEntries(input.changes);
  if (entries.length)
    return (
      entries
        .map(([path, change]) => {
          const to =
            text(record(change.kind).move_path) ?? text(change.move_path);
          return to ? `${path} → ${to}` : path;
        })
        .filter(Boolean)
        .join(', ') || null
    );
  const patch = text(input.patch) ?? text(input.input);
  if (patch) return patchFiles(patch).paths.join(', ') || null;
  return null;
}

function editAction(name: string, input: Record<string, unknown>): EditAction {
  if (input.kind === 'delete') return 'delete';
  if (input.kind === 'move') return 'move';
  const entries = changeEntries(input.changes);
  if (entries.length) return changeAction(entries[0][1]);
  const patch = text(input.patch) ?? text(input.input);
  if (patch && /^\*\*\* Begin Patch/mu.test(patch))
    return patchFiles(patch).action;
  return name === 'write' || name === 'write_file' ? 'write' : 'edit';
}

/** The first short value of an input, for a one-line subject: an MCP tool's `PM-15`. */
function firstValue(input: Record<string, unknown>): string | null {
  for (const value of Object.values(input)) {
    if (typeof value === 'number' || typeof value === 'boolean')
      return String(value);
    const shown = text(value);
    if (shown) return firstLine(shown);
  }
  return null;
}

/** The tool's name for an SDK tool part, static (`tool-<name>`) or dynamic. */
export function toolNameOf(part: AIToolPart): string {
  return getToolName(part);
}

/** Whether the tool runs another agent (Claude Code's Task): shown as a card, not as a step. */
export function isSubAgentTool(part: AIToolPart): boolean {
  return SUB_AGENT_TOOLS.has(toolNameOf(part).toLowerCase());
}

/** What the call returned, or the error it failed with; undefined until it did. */
export function toolResult(part: AIToolPart): unknown {
  if (part.state === 'output-available') return part.output;
  if (part.state === 'output-error') return part.errorText;
  return undefined;
}

/** The text a tool returned, out of the envelope it came in: `{stdout, stderr}`, MCP's `[{type: 'text', text}]`. */
function structuredText(value: unknown): string | null {
  const items = Array.isArray(value)
    ? value
    : Array.isArray(record(value).content)
      ? (record(value).content as unknown[])
      : null;
  if (
    items?.length &&
    items.every(
      (item) =>
        record(item).type === 'text' && typeof record(item).text === 'string',
    )
  )
    return items.map((item) => pretty(record(item).text as string)).join('\n');
  const object = record(value);
  if (typeof object.stdout === 'string' || typeof object.stderr === 'string')
    return [object.stdout, object.stderr]
      .filter((each): each is string => typeof each === 'string' && !!each)
      .map((each) => each.replace(/\n$/u, ''))
      .join('\n');
  return null;
}

/** JSON text indented, anything else as it is. */
function pretty(value: string): string {
  const trimmed = value.trim();
  if (!/^[[{]/u.test(trimmed)) return value;
  try {
    return JSON.stringify(JSON.parse(trimmed) as unknown, null, 2);
  } catch {
    return value;
  }
}

/**
 * What a tool returned as text a person reads: the text out of its envelope (`{stdout, stderr}`, MCP's text items,
 * either also when the runner saved them as JSON text), JSON indented, never a JSON-quoted string with literal `\n`.
 */
export function outputText(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^[[{"]/u.test(trimmed))
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        if (typeof parsed === 'string') return parsed;
        return structuredText(parsed) ?? JSON.stringify(parsed, null, 2);
      } catch {
        return value;
      }
    return value;
  }
  const extracted = structuredText(value);
  if (extracted !== null) return extracted;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return '';
  }
}

/** The exit code a command reported, when it is not 0: `{exitCode}`, or "Exit code 2" in what it printed. */
/**
 * A command's exit code when it was not 0: the `exitCode` its result carries (the online agent's `bash`), the one the
 * run recorded for the call (`observed`, Codex), or "Exit code N" leading the error a failed call returned (Claude
 * Code). Only commands have one: another tool's `{code: 200}` or a file that mentions an exit code says nothing.
 */
function exitCodeOf(part: AIToolPart, observed?: number | null): number | null {
  const object = record(toolResult(part));
  for (const key of ['exitCode', 'exit_code'])
    if (typeof object[key] === 'number')
      return object[key] === 0 ? null : object[key];
  if (typeof observed === 'number') return observed === 0 ? null : observed;
  if (part.state === 'output-error') {
    const match = /^\s*exit code:?\s*(-?\d+)/iu.exec(part.errorText);
    if (match && Number(match[1]) !== 0) return Number(match[1]);
  }
  return null;
}

/** The kind and subject of one tool call, from its name and input; `display` is the application's for its tool. */
export function toolStep(
  part: AIToolPart,
  display?: ToolDisplay,
): Pick<
  ProcessStep,
  'kind' | 'label' | 'subject' | 'tool' | 'action' | 'generic'
> {
  const name = toolNameOf(part);
  const lower = name.toLowerCase();
  const input = record(part.input);
  const mcp = /^mcp(?:__|\.)(.+?)(?:__|\.)(.+)$/u.exec(name);
  const kind: StepKind =
    KIND_OF_TOOL[lower] ??
    (typeof input.kind === 'string' ? ACP_KINDS[input.kind] : undefined) ??
    'other';
  let subject: string | null = null;
  let label: string | null = null;
  if (kind === 'execute') {
    const argv = Array.isArray(input.command) ? input.command : null;
    // `["bash", "-lc", "<script>"]`, as Codex reports a command, reads as its script.
    const script =
      argv?.length === 3 && /^-l?c$/u.test(String(argv[1]))
        ? text(argv[2])
        : null;
    const command = script ?? text(input.command) ?? text(input.cmd);
    subject = command ? firstLine(commandText(command)) : null;
  } else if (kind === 'read' || kind === 'edit') {
    subject = pathOf(input);
    const lines = [input.offset, input.limit].every(
      (value) => typeof value === 'number',
    )
      ? `:${Number(input.offset)}-${Number(input.offset) + Number(input.limit) - 1}`
      : '';
    if (subject && kind === 'read') subject += lines;
  } else if (kind === 'skill')
    subject = text(input.name) ?? text(input.skill) ?? text(input.command);
  else if (kind === 'search') {
    const pattern = text(input.pattern) ?? text(input.query);
    const where = text(input.path) ?? text(input.glob);
    subject = pattern && where ? `${pattern} · ${where}` : (pattern ?? where);
  } else if (kind === 'fetch') subject = text(input.url);
  else if (mcp) {
    label = mcp[1];
    const value = firstValue(input);
    subject = value ? `${mcp[2]} · ${value}` : mcp[2];
  } else if (display) {
    label = display.label?.trim() || null;
    try {
      subject = display.summary?.(part.input, toolResult(part))?.trim() || null;
    } catch {
      subject = null;
    }
    subject ??= label ? null : name;
  }
  subject ??= text(input.title) ?? text(input.description) ?? null;
  return {
    kind,
    label,
    // A registered label names the step; the raw tool name only stands in when nothing else does.
    subject: subject
      ? firstLine(subject)
      : kind === 'other' && !label
        ? name
        : null,
    tool: name,
    action: kind === 'edit' ? editAction(lower, input) : 'edit',
    generic: kind === 'other' && !mcp && !display,
  };
}

/** One part of the process as a step; `live` while the reply it belongs to is being received. */
export function stepOf(
  part: AIToolPart | ReasoningPart,
  key: string,
  live: boolean,
  display?: ToolDisplay,
  /** What the run's own events say about the call (`runToolActivity`), when they could be read. */
  observed?: {
    readonly durationMs: number | null;
    readonly exitCode: number | null;
  },
): ProcessStep {
  if (part.type === 'reasoning')
    return {
      key,
      kind: 'think',
      label: null,
      subject: null,
      tool: null,
      status: live && part.state === 'streaming' ? 'running' : 'done',
      action: 'edit',
      exitCode: null,
      durationMs: null,
      generic: false,
      part,
    };
  const step = toolStep(part, display);
  const exitCode =
    step.kind === 'execute' ? exitCodeOf(part, observed?.exitCode) : null;
  return {
    key,
    ...step,
    status:
      part.state === 'output-error' ||
      part.state === 'output-denied' ||
      exitCode !== null
        ? 'failed'
        : part.state === 'output-available'
          ? 'done'
          : live
            ? 'running'
            : 'interrupted',
    exitCode,
    durationMs: observed?.durationMs ?? null,
    part,
  };
}

/** The person's decision on a call, once made: approved, or denied with the reason given. */
export function approvalOf(
  part: AIToolPart,
): { readonly approved: boolean; readonly reason?: string } | null {
  if (part.state === 'approval-requested' || !('approval' in part)) return null;
  const approval = part.approval as
    { approved?: boolean; reason?: string } | undefined;
  if (!approval || typeof approval.approved !== 'boolean')
    return part.state === 'output-denied' ? { approved: false } : null;
  return {
    approved: approval.approved,
    ...(approval.reason?.trim() ? { reason: approval.reason.trim() } : {}),
  };
}

export type ProcessItem<T> =
  | { readonly type: 'part'; readonly item: T }
  | { readonly type: 'process'; readonly items: readonly T[] };

/**
 * Consecutive reasoning and tool calls folded into one group each, everything else left as it is, in order. A tool
 * call `separate` says needs its own place (a card of its own, a person's decision) stays out of the groups and ends
 * the one before it.
 */
export function processGroups<T>(
  items: readonly T[],
  partOf: (item: T) => Part,
  separate: (part: AIToolPart) => boolean,
): ProcessItem<T>[] {
  const grouped: ProcessItem<T>[] = [];
  for (const item of items) {
    const part = partOf(item);
    if (part.type === 'reasoning' && !part.text.trim()) continue;
    const inProcess =
      part.type === 'reasoning' ||
      (isToolPart(part) && !isPlanTool(part) && !separate(part));
    if (!inProcess) {
      grouped.push({ type: 'part', item });
      continue;
    }
    const last = grouped.at(-1);
    if (last?.type === 'process')
      grouped[grouped.length - 1] = {
        type: 'process',
        items: [...last.items, item],
      };
    else grouped.push({ type: 'process', items: [item] });
  }
  return grouped;
}

export function isToolPart(part: Part): part is AIToolPart {
  return part.type === 'dynamic-tool' || part.type.startsWith('tool-');
}

/** How many steps of each kind, in the order each kind first appears, for a group's one-line summary. */
export function stepSummary(
  steps: readonly ProcessStep[],
): { readonly kind: StepKind; readonly count: number }[] {
  const counts = new Map<StepKind, number>();
  for (const step of steps)
    counts.set(step.kind, (counts.get(step.kind) ?? 0) + 1);
  return [...counts].map(([kind, count]) => ({ kind, count }));
}

/** One entry of the agent's todo list. */
export interface PlanEntry {
  readonly content: string;
  readonly status: 'pending' | 'in_progress' | 'completed';
}

/** Claude Code's todo list tool: its calls show as the plan, not as tool calls. */
function isPlanTool(part: Part): part is AIToolPart {
  return isToolPart(part) && toolNameOf(part).toLowerCase() === 'todowrite';
}

/** The plan a part carries: the runner's `data-plan` (Codex, ACP agents), or a Claude Code todo list call. */
export function planOf(part: Part): readonly PlanEntry[] | null {
  if (part.type === 'data-plan') return part.data.entries;
  if (!isPlanTool(part)) return null;
  const todos = record(part.input).todos;
  if (!Array.isArray(todos)) return null;
  return todos.flatMap((todo) => {
    const { content, status } = record(todo);
    return typeof content === 'string' && content.trim()
      ? [
          {
            content: content.trim(),
            status:
              status === 'completed' || status === 'in_progress'
                ? status
                : 'pending',
          },
        ]
      : [];
  });
}

/** What an edit changed in one file: its text before (null for a new file) and after. */
interface FileEdit {
  readonly path: string;
  readonly oldText: string | null;
  readonly newText: string;
}

/** A file's change as the tool reported it, already a unified diff (Codex). */
interface FilePatch {
  readonly path: string;
  readonly diff: string;
}

/**
 * What an edit tool call changed, from its input: Claude Code's Edit, MultiEdit and Write as before and after texts,
 * Codex's file changes and patches as the diff they carry.
 */
export function toolChanges(part: AIToolPart): {
  readonly edits: readonly FileEdit[];
  readonly patches: readonly FilePatch[];
} {
  const input = record(part.input);
  const name = toolNameOf(part).toLowerCase();
  const path = text(input.file_path) ?? text(input.path) ?? '';
  const edits: FileEdit[] = [];
  const patches: FilePatch[] = [];
  if (typeof input.new_string === 'string')
    edits.push({
      path,
      oldText: typeof input.old_string === 'string' ? input.old_string : null,
      newText: input.new_string,
    });
  if (Array.isArray(input.edits))
    for (const edit of input.edits) {
      const { old_string: before, new_string: after } = record(edit);
      if (typeof after === 'string')
        edits.push({
          path,
          oldText: typeof before === 'string' ? before : null,
          newText: after,
        });
    }
  if (
    typeof input.content === 'string' &&
    (name === 'write' || name === 'write_file')
  )
    edits.push({ path, oldText: null, newText: input.content });
  for (const [file, change] of changeEntries(input.changes)) {
    const diff =
      text(change.diff) ?? text(change.unified_diff) ?? text(change.content);
    if (diff) patches.push({ path: file, diff });
  }
  const patch = text(input.patch) ?? text(input.input);
  if (patch && /^\*\*\* Begin Patch/mu.test(patch))
    patches.push({ path: '', diff: patch });
  return { edits, patches };
}

export interface DiffLine {
  /** Unique within the diff: the side and the line number there. */
  readonly key: string;
  readonly type: 'same' | 'removed' | 'added';
  readonly text: string;
}

/**
 * The lines an edit changed, with a few unchanged lines around them: the common start and end of both texts are kept
 * as context and the rest is shown as removed, then added. Enough for the small edits agents make, without a diff
 * algorithm's cost on large files.
 */
export function lineDiff(
  oldText: string | null,
  newText: string,
  context = 3,
): DiffLine[] {
  const before = oldText === null || oldText === '' ? [] : oldText.split('\n');
  // An empty text has no lines: deleting a whole file's only line is -1 +0, not a removed line and an empty added one.
  const after = newText === '' ? [] : newText.split('\n');
  let start = 0;
  while (
    start < before.length &&
    start < after.length &&
    before[start] === after[start]
  )
    start += 1;
  let end = 0;
  while (
    end < before.length - start &&
    end < after.length - start &&
    before[before.length - 1 - end] === after[after.length - 1 - end]
  )
    end += 1;
  const lines = (
    type: DiffLine['type'],
    side: readonly string[],
    from: number,
    to: number,
    prefix: string,
  ): DiffLine[] =>
    side.slice(from, to).map((line, offset) => ({
      key: `${prefix}${from + offset}`,
      type,
      text: line,
    }));
  return [
    ...lines('same', before, Math.max(0, start - context), start, 'b'),
    ...lines('removed', before, start, before.length - end, 'b'),
    ...lines('added', after, start, after.length - end, 'a'),
    ...lines(
      'same',
      after,
      after.length - end,
      after.length - end + context,
      'a',
    ),
  ];
}

/** A unified diff's lines, each marked by its leading `+` or `-`; patch headers are left out. */
export function patchLines(diff: string): DiffLine[] {
  return diff
    .split('\n')
    .filter((line) => !/^\*\*\* (?:Begin|End) Patch/u.test(line))
    .map((line, index) => ({
      key: `p${index}`,
      type:
        line.startsWith('+') && !line.startsWith('+++')
          ? 'added'
          : line.startsWith('-') && !line.startsWith('---')
            ? 'removed'
            : 'same',
      text:
        (line.startsWith('+') && !line.startsWith('+++')) ||
        (line.startsWith('-') && !line.startsWith('---'))
          ? line.slice(1)
          : line,
    }));
}

/** How many lines an edit added and removed. */
export function diffStat(lines: readonly DiffLine[]): {
  readonly added: number;
  readonly removed: number;
} {
  return {
    added: lines.filter((line) => line.type === 'added').length,
    removed: lines.filter((line) => line.type === 'removed').length,
  };
}

/** How long a call took, short: 0.4s, 8s, 1m12s; null when unknown. */
export function durationText(ms: number | null): string | null {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return null;
  if (ms < 10_000) return `${Math.round(ms / 100) / 10}s`;
  const seconds = Math.round(ms / 1000);
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m${String(seconds % 60).padStart(2, '0')}s`;
}

/** The most lines of a tool's output shown; the rest is counted above them. */
export const OUTPUT_TAIL_LINES = 200;

/** The last `limit` lines of `output`, and how many lines it has in all. */
export function outputTail(
  output: string,
  limit: number = OUTPUT_TAIL_LINES,
): { readonly text: string; readonly total: number; readonly omitted: number } {
  const lines = output.split('\n');
  if (lines.length <= limit)
    return { text: output, total: lines.length, omitted: 0 };
  return {
    text: lines.slice(-limit).join('\n'),
    total: lines.length,
    omitted: lines.length - limit,
  };
}

/** One source a web search returned. */
export interface WebSource {
  readonly title: string;
  readonly url: string;
  readonly host: string;
}

function source(value: unknown): WebSource | null {
  const { title, url } = record(value);
  if (typeof url !== 'string') return null;
  let host: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')
      return null;
    host = parsed.hostname.replace(/^www\./u, '');
  } catch {
    return null;
  }
  return {
    title: typeof title === 'string' && title.trim() ? title.trim() : host,
    url,
    host,
  };
}

/** The `[…]` JSON array starting at `from` in `value`, the shortest that parses. */
function arrayAt(value: string, from: number): unknown[] | null {
  for (
    let end = value.indexOf(']', from);
    end !== -1;
    end = value.indexOf(']', end + 1)
  )
    try {
      const parsed = JSON.parse(value.slice(from, end + 1)) as unknown;
      if (Array.isArray(parsed)) return parsed as unknown[];
    } catch {
      // Not the end of the array yet.
    }
  return null;
}

/**
 * The sources a web search call returned, as links: a list of `{title, url}` (or `{results: […]}`), or Claude Code's
 * WebSearch text, whose `Links: [{"title", "url"}, …]` lines carry them. Empty for anything else.
 */
export function webSources(part: AIToolPart): readonly WebSource[] {
  if (part.state !== 'output-available') return [];
  let value: unknown = part.output;
  const found: unknown[] = [];
  if (typeof value === 'string') {
    for (const match of value.matchAll(/Links:\s*\[/gu)) {
      const array = arrayAt(value, match.index + match[0].length - 1);
      if (array) found.push(...array);
    }
    if (!found.length)
      try {
        value = JSON.parse(value) as unknown;
      } catch {
        return [];
      }
  }
  if (!found.length) {
    const list = Array.isArray(value) ? value : record(value).results;
    if (Array.isArray(list)) found.push(...(list as unknown[]));
  }
  const seen = new Set<string>();
  return found.flatMap((item) => {
    const each = source(item);
    if (!each || seen.has(each.url)) return [];
    seen.add(each.url);
    return [each];
  });
}

/** Tokens as a person reads them: 1.2K, 3.4M. */
export function tokens(count: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count);
}
