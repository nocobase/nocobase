import { useCallback, useEffect, useRef, useState } from 'react';

import type { CheckResult, FileStorageView } from './data.js';

type Translate = (key: string, options?: Record<string, unknown>) => string;
export type RunCheck = (disk: string) => Promise<CheckResult>;
type CheckOutcome = 'ok' | 'failed' | 'error';

/** The checks of the list of disks. */
export interface FileStorageChecks {
  /** The disks being checked now. */
  readonly running: ReadonlySet<string>;
  /** The disks whose latest check could not be run. */
  readonly failed: ReadonlySet<string>;
  /** What a screen reader reads once the checks answered. */
  readonly announcement: string;
  readonly run: (disk: string) => Promise<void>;
  readonly runAll: (disks: readonly string[]) => Promise<void>;
  /** Drops a disk's failure, once its details check it again. */
  readonly forget: (disk: string) => void;
}

/**
 * The state of the checks started from the list, by disk name, so one disk's answer never shows on another. A check
 * that fails to run marks only its own disk; an answer arriving after the list left the page is dropped. Each answer
 * is announced in a status region: a single check by its disk and result, a batch by a summary once every disk answered.
 *
 * Given the page's `view`, its first answer also starts one check of every complete disk without a result, for someone
 * who may check. It happens once per mounted page: neither a refresh nor a failure starts another.
 */
export function useFileStorageChecks(
  check: RunCheck | undefined,
  t: Translate,
  view?: FileStorageView,
): FileStorageChecks {
  const [running, setRunning] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const [announcement, setAnnouncement] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const runOne = useCallback(
    async (disk: string): Promise<CheckOutcome | undefined> => {
      if (!check) return undefined;
      setRunning((set) => withItem(set, disk, true));
      setFailed((set) => withItem(set, disk, false));
      let outcome: CheckOutcome;
      try {
        outcome = (await check(disk)).ok ? 'ok' : 'failed';
      } catch {
        outcome = 'error';
      }
      if (!mounted.current) return undefined;
      setRunning((set) => withItem(set, disk, false));
      if (outcome === 'error') setFailed((set) => withItem(set, disk, true));
      return outcome;
    },
    [check],
  );
  const run = useCallback(
    async (disk: string) => {
      if (!check) return;
      // Clear the last message first, so the same result announced again is still a change a screen reader reads.
      setAnnouncement('');
      const outcome = await runOne(disk);
      if (!outcome) return;
      setAnnouncement(
        t('storage.check.announce', {
          disk,
          result: t(
            outcome === 'ok'
              ? 'storage.status.ok'
              : outcome === 'failed'
                ? 'storage.status.failed'
                : 'storage.check.failed',
          ),
        }),
      );
    },
    [check, runOne, t],
  );
  const runAll = useCallback(
    async (disks: readonly string[]) => {
      if (!check || disks.length === 0) return;
      setAnnouncement('');
      // Every disk is checked on its own: one failing does not stop the others.
      const outcomes = await Promise.all(disks.map((disk) => runOne(disk)));
      if (!mounted.current) return;
      const ok = outcomes.filter((outcome) => outcome === 'ok').length;
      setAnnouncement(
        t('storage.check.announceAll', { ok, failed: disks.length - ok }),
      );
    },
    [check, runOne, t],
  );
  const started = useRef(false);
  useEffect(() => {
    if (!view || started.current) return;
    started.current = true;
    if (!view.canCheck) return;
    const unchecked = view.disks
      .filter((disk) => disk.complete && disk.lastCheck === null)
      .map((disk) => disk.name);
    queueMicrotask(() => void runAll(unchecked));
  }, [view, runAll]);
  const forget = useCallback(
    (disk: string) => setFailed((set) => withItem(set, disk, false)),
    [],
  );
  return { running, failed, announcement, run, runAll, forget };
}

function withItem(
  set: ReadonlySet<string>,
  item: string,
  present: boolean,
): ReadonlySet<string> {
  if (set.has(item) === present) return set;
  const next = new Set(set);
  if (present) next.add(item);
  else next.delete(item);
  return next;
}
