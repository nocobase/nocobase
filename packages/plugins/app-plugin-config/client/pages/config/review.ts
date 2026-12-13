import type {
  ConfigChange,
  ConfigClusterStatus,
  ConfigItem,
  ConfigUpdateResult,
  TakesEffect,
} from '../../lib/api.js';
import { currentValue } from '../../lib/format.js';
import type { Draft } from './item-row.js';

/** One change as the review dialog shows it, fixed when the dry run was asked for. */
export interface ReviewEntry {
  readonly change: ConfigChange;
  /** Shown only as dots: the setting is secret now, was secret when the value was typed, or is no longer listed. */
  readonly secret: boolean;
  /** The value the write replaces: the stored value while an environment variable hides it, else the value in use. */
  readonly before: unknown;
  /** The value after the write; for a reset, the value without the store. */
  readonly after: unknown;
  readonly apply: ConfigItem['apply'] | undefined;
}

/** What a dry run checked: the exact changes and the store revision they were checked against. */
export interface Review {
  readonly revision: string;
  readonly key: string;
  readonly entries: readonly ReviewEntry[];
}

/** Identifies a set of drafts at a revision, so a review can tell whether it still describes them. */
export function draftKey(
  drafts: Readonly<Record<string, Draft>>,
  revision: string,
): string {
  return JSON.stringify([
    revision,
    Object.entries(drafts).map(([path, draft]) => [
      path,
      draft.op,
      draft.op === 'set' ? draft.value : null,
    ]),
  ]);
}

/**
 * Drafts the current list no longer accepts: the setting disappeared, stopped offering the operation, or changed
 * whether it is secret or its type. They are never sent; the person undoes them.
 */
export function staleDrafts(
  drafts: Readonly<Record<string, Draft>>,
  items: ReadonlyMap<string, ConfigItem>,
): string[] {
  return Object.entries(drafts)
    .filter(([path, draft]) => {
      const item = items.get(path);
      if (!item) return true;
      if (!item.actions.includes(draft.op === 'unset' ? 'reset' : 'set'))
        return true;
      return (draft.secret ?? false) !== item.secret;
    })
    .map(([path]) => path);
}

export function buildReview(
  drafts: Readonly<Record<string, Draft>>,
  items: ReadonlyMap<string, ConfigItem>,
  revision: string,
): Review {
  return {
    revision,
    key: draftKey(drafts, revision),
    entries: Object.entries(drafts).map(([path, draft]) => {
      const item = items.get(path);
      return {
        change:
          draft.op === 'unset'
            ? { op: 'unset', path }
            : { op: 'set', path, value: draft.value },
        secret: !item || item.secret || draft.secret === true,
        before: item ? currentValue(item) : undefined,
        after: draft.op === 'unset' ? item?.baseValue : draft.value,
        apply: item?.apply,
      };
    }),
  };
}

/**
 * When one change takes effect, as the dry run reports it. A path the result does not list follows the overall
 * answer when that is `now` (such as a waiting value set back to the one in use), else how the setting applies.
 */
export function verdictOf(
  entry: ReviewEntry,
  result: ConfigUpdateResult,
): TakesEffect {
  const path = entry.change.path;
  if (result.shadowed.some((shadowed) => shadowed.path === path))
    return 'shadowed';
  if (result.pendingRestartAll.includes(path)) return 'restartAll';
  if (result.pendingRestart.includes(path)) return 'restart';
  if (result.applied.includes(path) || result.takesEffect === 'now')
    return 'now';
  if (entry.apply === 'restart-all') return 'restartAll';
  if (entry.apply === 'restart') return 'restart';
  return 'now';
}

/** The overall answer, recomputed from the per-change verdicts so the banner never contradicts a row. */
export function overallOf(
  entries: readonly ReviewEntry[],
  result: ConfigUpdateResult,
): TakesEffect {
  const verdicts = entries.map((entry) => verdictOf(entry, result));
  if (verdicts.includes('restartAll')) return 'restartAll';
  if (verdicts.includes('restart')) return 'restart';
  if (verdicts.includes('shadowed')) return 'shadowed';
  return 'now';
}

/** A setting waiting for a restart, on this instance or on another online one. */
export interface RestartTarget {
  readonly path: string;
  /** Applying it restarts every instance. */
  readonly all: boolean;
  /** The local item when this instance waits for it too; its values are known only then. */
  readonly local: ConfigItem | undefined;
}

/**
 * Every setting a restart would apply: this instance's waiting items, and the paths online instances report. Offline
 * instances are left out, since a restart does not reach them.
 */
export function restartTargets(
  items: readonly ConfigItem[],
  localAll: readonly string[],
  status: ConfigClusterStatus | undefined,
): RestartTarget[] {
  const targets = new Map<string, RestartTarget>();
  const byPath = new Map(items.map((item) => [item.path, item] as const));
  for (const item of items)
    if (item.status === 'pendingRestart')
      targets.set(item.path, {
        path: item.path,
        all: item.apply === 'restart-all' || localAll.includes(item.path),
        local: item,
      });
  for (const node of status?.items ?? []) {
    if (!node.online) continue;
    for (const [paths, all] of [
      [node.pendingRestartAll, true],
      [node.pendingRestart, false],
    ] as const)
      for (const path of paths) {
        const known = targets.get(path);
        const item = byPath.get(path);
        targets.set(path, {
          path,
          all: all || known?.all === true || item?.apply === 'restart-all',
          local: known?.local,
        });
      }
  }
  return [...targets.values()];
}
