import { pruneRunnerLogs } from '../lib/journal.ts';
import { Flags, type Interfaces } from '@oclif/core';

import { gcRunTemps } from '../core/run-temp.ts';
import { RunnerCommand } from '../lib/command.ts';
import {
  minFreeDisk,
  readConnections,
  readSettings,
  runnerClient,
} from '../lib/config.ts';
import {
  formatFreeSpace,
  formatSize,
  minFreeBytes,
  parseAge,
} from '../lib/size.ts';
import { RUNNER_ROUTES, WorkspacesResponseSchema } from '../protocol/index.ts';
import {
  applyDecisions,
  lowDiskWarning,
  planRemovals,
  readDisk,
  removePlanned,
  scanWorkspaces,
  workspaceDisk,
  workspacesRequest,
  type WorkspaceFilters,
  type WorkspaceStatus,
} from '../core/workspaces.ts';

interface GcWorkspace {
  workDir: string;
  app: string;
  subject: string;
  lastRunId: string | null;
  status: WorkspaceStatus;
  diagnostic: string | null;
  discardsUntracked: boolean;
  unpushed: boolean;
  inUse: boolean;
  lastUsedAt: string;
  /** What this command does, or would do, with it. */
  action: 'remove' | 'keep';
  /** Why: its work is over, or picked by the filters; or kept because a run holds it or it has unpushed work. */
  reason: string | null;
  /** With `--apply`: whether it was removed. */
  removed?: boolean;
}

interface GcResult {
  applied: boolean;
  temporaryDirectories: { dir: string; removed: boolean }[];
  /** The disk holding the working directories; null when the file system cannot say. */
  disk: { freeBytes: number; totalBytes: number } | null;
  /** What the runner keeps free on it (`min-free-disk`); null for nothing. */
  minFreeBytes: number | null;
  /** Less than that is free, once the removals are done (with `--apply`) or now. */
  low: boolean;
  /** Applications that could not say which work is over, with why. */
  unreachable: { app: string; error: string }[];
  workspaces: GcWorkspace[];
}

export default class Gc extends RunnerCommand {
  static override summary: string =
    'List the working directories, and remove the ones that may go.';
  static override description: string =
    'Lists every working directory with its application, subject, whether the application says its work is over, ' +
    'whether it holds unpushed work (changes not committed, or commits the remote lacks), and when it was last used, ' +
    'with the free space on the disk holding them and what the runner keeps free (min-free-disk). Without filters, the ' +
    'directories whose work is over may go; pushed ones whose work goes on only when picked, also while the disk is low. ' +
    'With filters, the directories every filter matches. Nothing is removed without --apply, a directory a run holds ' +
    'never is. A directory whose work the application says is over is removed with its session directories, whatever ' +
    'it holds: untracked files, uncommitted changes and unpushed commits go with it. Other directories with unpushed ' +
    'work require --force. Manual gc --apply uses one directory decision report, with no second confirmation before removal.';
  static override examples: string[] = [
    '<%= config.bin %> gc',
    '<%= config.bin %> gc --apply',
    '<%= config.bin %> gc --older-than 14d --apply',
    '<%= config.bin %> gc --subject TASK-42 --apply --force',
  ];
  static override flags: {
    apply: Interfaces.BooleanFlag<boolean>;
    ended: Interfaces.BooleanFlag<boolean>;
    'older-than': Interfaces.OptionFlag<string | undefined>;
    subject: Interfaces.OptionFlag<string | undefined>;
    force: Interfaces.BooleanFlag<boolean>;
  } = {
    apply: Flags.boolean({
      description:
        'Remove what the rules or filters pick; without it, only show it. Uses one directory decision report, with no second confirmation before removal.',
    }),
    ended: Flags.boolean({
      description:
        'Pick the directories whose work the application says is over.',
    }),
    'older-than': Flags.string({
      description:
        'Pick the directories not used for this long (14d, 12h, 30m).',
    }),
    subject: Flags.string({
      description: 'Pick the directories of this subject (TASK-42).',
    }),
    force: Flags.boolean({
      description:
        'Also remove picked directories with unpushed work whose work is not over; those whose work is over need no flag.',
    }),
  };

  async run(): Promise<GcResult> {
    const { flags } = await this.parse(Gc);
    const apply = flags.apply === true;
    const force = flags.force === true;
    const settings = await readSettings(this.paths);
    if (apply) await pruneRunnerLogs(this.paths, settings);
    const threshold = minFreeDisk(settings);
    const entries = await scanWorkspaces(this.paths);
    const before = await readDisk(this.paths.workRoot);
    const disk =
      before === undefined ? undefined : workspaceDisk(before, threshold);
    const unreachable: GcResult['unreachable'] = [];
    for (const connection of await readConnections(this.paths)) {
      const key = connection.registration.key;
      if (!entries.some((entry) => entry.appKey === key)) continue;
      try {
        const client = runnerClient(connection);
        let response = await client.post(
          RUNNER_ROUTES.workspaces,
          { ...workspacesRequest(entries, key, disk), diagnostics: true },
          WorkspacesResponseSchema,
          { timeoutMs: 60_000 },
        );
        if (response.reporting?.decisions === true) {
          response = await client.post(
            RUNNER_ROUTES.workspaces,
            workspacesRequest(entries, key, disk, true),
            WorkspacesResponseSchema,
            { timeoutMs: 60_000 },
          );
        }
        await applyDecisions(this.paths, entries, key, response);
      } catch (error) {
        unreachable.push({
          app: key,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    const filters: WorkspaceFilters = {
      ...(flags.ended ? { ended: true } : {}),
      ...(flags['older-than'] === undefined
        ? {}
        : { olderThanMs: parseAge(flags['older-than'], '--older-than') }),
      ...(flags.subject === undefined ? {} : { subject: flags.subject }),
    };
    const plan = planRemovals(entries, { filters, force });
    const decided = new Map<
      string,
      { action: GcWorkspace['action']; reason: string }
    >();
    for (const { entry, reason } of plan.remove)
      decided.set(entry.workDir, { action: 'remove', reason });
    for (const { entry, reason } of plan.kept)
      decided.set(entry.workDir, { action: 'keep', reason });
    const removed = new Map<string, boolean>();
    let after = before;
    if (apply) {
      for (const { entry } of plan.remove) {
        const kept = await removePlanned(this.paths, entry, { force }).catch(
          (error: unknown) => {
            this.log(`could not remove ${entry.workDir}: ${String(error)}`);
            return 'cleanupFailed' as const;
          },
        );
        removed.set(entry.workDir, kept === undefined);
        if (kept !== undefined)
          decided.set(entry.workDir, { action: 'keep', reason: kept });
      }
      after = await readDisk(this.paths.workRoot);
    }
    const temporaryDirectories = await gcRunTemps(
      this.paths,
      apply,
      (message) => this.log(message),
    );
    for (const item of temporaryDirectories)
      this.log(
        `${item.removed ? 'removed' : 'would remove'} run temporary directory: ${item.dir}`,
      );
    const workspaces: GcWorkspace[] = entries
      .sort((a, b) => Date.parse(a.lastUsedAt) - Date.parse(b.lastUsedAt))
      .map((entry) => ({
        workDir: entry.workDir,
        app: entry.appKey,
        subject: entry.subjectKey,
        lastRunId: entry.lastRunId ?? null,
        status: entry.status,
        diagnostic: entry.cleanup?.reason ?? entry.decision?.reason ?? null,
        discardsUntracked:
          entry.cleanup?.reason === 'allowed' &&
          entry.cleanup.discardsUntracked,
        unpushed: entry.unpushed,
        inUse: entry.inUse,
        lastUsedAt: entry.lastUsedAt,
        action: decided.get(entry.workDir)?.action ?? 'keep',
        reason: decided.get(entry.workDir)?.reason ?? null,
        ...(removed.has(entry.workDir)
          ? { removed: removed.get(entry.workDir) }
          : {}),
      }));
    for (const item of workspaces)
      this.log(
        [
          item.app,
          item.subject,
          item.diagnostic,
          item.discardsUntracked
            ? 'cleanup will discard work never pushed'
            : null,
          item.status,
          item.unpushed ? 'unpushed' : 'pushed',
          item.inUse ? 'in use' : `used ${item.lastUsedAt}`,
          item.action === 'remove'
            ? apply
              ? `removed (${item.reason})`
              : `would remove (${item.reason})`
            : item.reason === null
              ? ''
              : `kept (${item.reason})`,
        ]
          .filter((part) => part !== '')
          .join('  '),
      );
    for (const item of unreachable)
      this.log(`${item.app}: could not ask which work is over: ${item.error}`);
    const warning = lowDiskWarning(
      entries.filter((entry) => removed.get(entry.workDir) !== true),
      after,
      threshold,
    );
    const low = warning !== undefined;
    const keep =
      threshold === null
        ? 'no free space is kept (min-free-disk off)'
        : `${formatFreeSpace(threshold)} is kept free (min-free-disk)`;
    this.log(
      after === undefined
        ? `The free space on the disk is unknown; ${keep}.${apply ? '' : ' Nothing was removed; add --apply.'}`
        : `${formatSize(after.freeBytes)} free of ${formatSize(after.totalBytes)}; ${keep}${low ? ', and less than that is free' : ''}.${apply ? '' : ' Nothing was removed; add --apply.'}`,
    );
    if (warning !== undefined)
      this.log(`${warning.charAt(0).toUpperCase()}${warning.slice(1)}`);
    return {
      applied: apply,
      temporaryDirectories,
      disk:
        after === undefined
          ? null
          : { freeBytes: after.freeBytes, totalBytes: after.totalBytes },
      minFreeBytes:
        after === undefined || threshold === null
          ? null
          : minFreeBytes(threshold, after.totalBytes),
      low,
      unreachable,
      workspaces,
    };
  }
}
