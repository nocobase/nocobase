import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';

import type { RunView } from '../../shared/runs.js';

const WATCH_INTERVAL_MS = 5_000;

export interface WatchedRun {
  readonly runId: string;
  /** Reads the sync again. */
  readonly read: () => Promise<RunView>;
  /** Runs once, when the sync has finished. */
  readonly onFinished: (run: RunView) => void;
}

/**
 * Follows syncs whose page was left while they were being written, to say once that they have finished. It knows only
 * what this browser tab started: after a reload the list tells.
 */
export interface RunWatcher {
  watch(run: WatchedRun): void;
  /** The page shows the sync again, so there is nothing to report. */
  forget(runId: string): void;
  stop(): void;
}

export const runWatcherToken: ServiceToken<RunWatcher> =
  createServiceToken<RunWatcher>(
    '@nocobase/app-plugin-user-sync/client/run-watcher',
  );

export function createRunWatcher(): RunWatcher {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const forget = (runId: string) => {
    clearTimeout(timers.get(runId));
    timers.delete(runId);
  };
  const follow = (run: WatchedRun) => {
    const timer = setTimeout(() => {
      const current = () => timers.get(run.runId) === timer;
      run.read().then(
        (view) => {
          if (!current()) return;
          if (view.status !== 'finished') return follow(run);
          forget(run.runId);
          run.onFinished(view);
        },
        (error: unknown) => {
          if (!current()) return;
          // Without access, or without the sync, there is nothing left to wait for.
          if (isGone(error)) forget(run.runId);
          else follow(run);
        },
      );
    }, WATCH_INTERVAL_MS);
    timers.set(run.runId, timer);
  };
  return {
    watch: (run) => {
      forget(run.runId);
      follow(run);
    },
    forget,
    stop: () => {
      for (const runId of [...timers.keys()]) forget(runId);
    },
  };
}

function isGone(error: unknown): boolean {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? error.status
      : undefined;
  return status === 401 || status === 403 || status === 404;
}
