/**
 * What the runtimes page shows of its runtimes, worked out from the list: the totals of its stat cards, its tabs, what a
 * search finds, which coding tools a runtime has on its machine, and its fullest quota.
 */
import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';

import {
  listedTools,
  quotaCurrent,
  toolEnabled,
  type Runner,
  type RunnerListItem,
  type RunnerQuotaUsage,
} from '../../../shared/runners.js';

/** The list's tabs: every runtime, the shared ones, the personal ones. */
export const RUNTIME_TABS = ['all', 'team', 'personal'] as const;

export type RuntimeTab = (typeof RUNTIME_TABS)[number];

export function inRuntimeTab(
  runner: Pick<RunnerListItem, 'trust'>,
  tab: RuntimeTab,
): boolean {
  if (tab === 'all') return true;
  return tab === 'team'
    ? runner.trust === 'team'
    : runner.trust === 'ownerOnly';
}

/** Whether a search finds the runtime: by its name, host, owner or a coding tool's name. */
export function matchesRuntime(
  runner: Pick<
    RunnerListItem,
    'name' | 'hostname' | 'ownerName' | 'tools' | 'enabledTools'
  >,
  toolName: (tool: AgentTool) => string,
  q: string,
): boolean {
  const needle = q.trim().toLocaleLowerCase();
  if (!needle) return true;
  return [
    runner.name,
    runner.hostname ?? '',
    runner.ownerName ?? '',
    ...listedTools(runner).map(toolName),
  ]
    .join('\n')
    .toLocaleLowerCase()
    .includes(needle);
}

/** Its runs and jobs now. */
export const activeOf = (
  runner: Pick<RunnerListItem, 'activeRuns' | 'activeJobs'>,
): number => runner.activeRuns + runner.activeJobs;

export interface RuntimeStats {
  /** Runtimes connected now, of every runtime not revoked. */
  readonly online: number;
  readonly total: number;
  /** The runtimes not revoked that are offline, longest seen first. */
  readonly offline: readonly RunnerListItem[];
  /** Runs and jobs held now. */
  readonly running: number;
  /** The runtimes holding them. */
  readonly runningOn: readonly RunnerListItem[];
  /** Free slots on the runtimes that take work now: online and not paused. */
  readonly idle: number;
  /** Their slots. */
  readonly slots: number;
}

export function runtimeStats(runners: readonly RunnerListItem[]): RuntimeStats {
  const current = runners.filter((runner) => runner.status !== 'revoked');
  const online = current.filter((runner) => runner.status === 'online');
  const taking = online.filter((runner) => !runner.paused);
  return {
    online: online.length,
    total: current.length,
    offline: current
      .filter((runner) => runner.status === 'offline')
      .sort((a, b) => (b.lastSeenAt ?? '').localeCompare(a.lastSeenAt ?? '')),
    running: current.reduce((sum, runner) => sum + activeOf(runner), 0),
    runningOn: current.filter((runner) => activeOf(runner) > 0),
    idle: taking.reduce(
      (sum, runner) => sum + Math.max(0, runner.slots - activeOf(runner)),
      0,
    ),
    slots: taking.reduce((sum, runner) => sum + runner.slots, 0),
  };
}

/**
 * The coding tools found on its machine: those it reports installed, those it reports at all and those turned on for
 * it. A runner from before it reported its installed tools is taken to have every tool it reports or is turned on for.
 */
export function detectedTools(
  runner: Pick<Runner, 'tools' | 'enabledTools'> &
    Partial<Pick<Runner, 'installedTools'>>,
): AgentTool[] {
  return AGENT_TOOLS.filter(
    (tool) =>
      (runner.installedTools ?? []).includes(tool) ||
      runner.tools.some(
        (item) => item.kind === tool && item.status !== 'notInstalled',
      ) ||
      (runner.installedTools == null && toolEnabled(runner, tool)),
  );
}

/** The supported coding tools it did not find. */
export function undetectedTools(
  runner: Parameters<typeof detectedTools>[0],
): AgentTool[] {
  const found = detectedTools(runner);
  return AGENT_TOOLS.filter((tool) => !found.includes(tool));
}

/** The fullest current quota window of its tools turned on, for the list; null when none reports one. */
export function fullestQuota(
  runner: Pick<Runner, 'quotaUsage' | 'enabledTools'>,
  now: number,
): RunnerQuotaUsage | null {
  let fullest: RunnerQuotaUsage | null = null;
  for (const usage of runner.quotaUsage ?? []) {
    if (
      usage.usedPercent === undefined ||
      !toolEnabled(runner, usage.tool) ||
      !quotaCurrent(usage, now)
    )
      continue;
    if (!fullest || usage.usedPercent > (fullest.usedPercent ?? 0))
      fullest = usage;
  }
  return fullest;
}

/** The list's order: runtimes that are online first, then offline, then revoked; by name within each. */
export function sortRuntimes<T extends Pick<RunnerListItem, 'status' | 'name'>>(
  runners: readonly T[],
): T[] {
  const rank = (status: string) =>
    status === 'online' ? 0 : status === 'revoked' ? 2 : 1;
  return [...runners].sort(
    (a, b) => rank(a.status) - rank(b.status) || a.name.localeCompare(b.name),
  );
}

const OS_NAMES: Readonly<Record<string, string>> = {
  darwin: 'macOS',
  linux: 'Linux',
  win32: 'Windows',
  windows: 'Windows',
  freebsd: 'FreeBSD',
};

/** The operating system's name as people write it (`darwin` is macOS); one it does not know as reported. */
export const osName = (os: string): string => OS_NAMES[os.toLowerCase()] ?? os;

/** Conversations queued for a coding tool that only an offline runtime has turned on. */
export interface StrandedQueue {
  readonly runner: RunnerListItem;
  readonly tool: AgentTool;
  readonly count: number;
}

/**
 * The queue an offline runtime holds up: when every queued conversation waits for the same coding tool, no runtime
 * taking work now has it turned on, and an offline one does. Null otherwise, and for an empty queue.
 */
export function strandedQueue(
  runners: readonly RunnerListItem[],
  queuedTools: readonly (string | null)[],
): StrandedQueue | null {
  const [first] = queuedTools;
  const tool = AGENT_TOOLS.find((candidate) => candidate === first);
  if (!tool || queuedTools.some((queued) => queued !== tool)) return null;
  const current = runners.filter((runner) => runner.status !== 'revoked');
  if (
    current.some(
      (runner) =>
        runner.status === 'online' &&
        !runner.paused &&
        toolEnabled(runner, tool),
    )
  )
    return null;
  const runner = runtimeStats(current).offline.find((candidate) =>
    toolEnabled(candidate, tool),
  );
  return runner ? { runner, tool, count: queuedTools.length } : null;
}
