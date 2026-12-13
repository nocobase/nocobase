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

/** Why a draft can no longer be sent as it is. */
export type StaleReason =
  'missing' | 'action' | 'secret' | 'type' | 'permission';

/** Whether the drafts can be checked and saved now, and which ones stop them. */
export interface DraftEvaluation {
  /** Drafts the current list or the caller's permission no longer accepts; they are never shown in an editor or sent. */
  readonly staleByPath: ReadonlyMap<string, StaleReason>;
  /** Drafts whose input is not a valid value, such as an array field holding text that is not a JSON array. */
  readonly invalidPaths: readonly string[];
  /** Every draft can be sent: the one gate for the dry run, the recheck, the save button and the write itself. */
  readonly canCheck: boolean;
}

/**
 * The single check of the drafts against the current list: the setting is still listed, still offers the
 * operation, is as secret and of the same type as when the draft was made, and the caller may still edit.
 */
export function evaluateDrafts(
  drafts: Readonly<Record<string, Draft>>,
  items: ReadonlyMap<string, ConfigItem>,
  canEdit: boolean,
): DraftEvaluation {
  const staleByPath = new Map<string, StaleReason>();
  const invalidPaths: string[] = [];
  for (const [path, draft] of Object.entries(drafts)) {
    const item = items.get(path);
    const reason: StaleReason | undefined = !item
      ? 'missing'
      : !canEdit
        ? 'permission'
        : !item.actions.includes(draft.op === 'unset' ? 'reset' : 'set')
          ? 'action'
          : draft.originSecret !== item.secret
            ? 'secret'
            : draft.originType !== item.type
              ? 'type'
              : undefined;
    if (reason) staleByPath.set(path, reason);
    else if (draft.op === 'set' && draft.invalid === true)
      invalidPaths.push(path);
  }
  return {
    staleByPath,
    invalidPaths,
    canCheck:
      canEdit &&
      Object.keys(drafts).length > 0 &&
      staleByPath.size === 0 &&
      invalidPaths.length === 0,
  };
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
        secret: !item || item.secret || draft.originSecret,
        before: item ? currentValue(item) : undefined,
        after: draft.op === 'unset' ? item?.baseValue : draft.value,
      };
    }),
  };
}

/**
 * When one change takes effect, exactly as the dry run reports it: overridden, waiting for every instance, waiting
 * for this one, and otherwise now. The overall answer is the result's own `takesEffect`.
 */
export function verdictOf(
  path: string,
  result: ConfigUpdateResult,
): TakesEffect {
  if (result.shadowed.some((shadowed) => shadowed.path === path))
    return 'shadowed';
  if (result.pendingRestartAll.includes(path)) return 'restartAll';
  if (result.pendingRestart.includes(path)) return 'restart';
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
 * Every setting a restart would apply, the one set the banner, the filter, the rows and the restart dialog share:
 * this instance's waiting items and the paths its metadata lists, and the paths online instances report. Offline
 * instances are left out, since a restart does not reach them.
 */
export function restartTargets(
  items: readonly ConfigItem[],
  local: {
    readonly pendingRestart: readonly string[];
    readonly pendingRestartAll: readonly string[];
  },
  status: ConfigClusterStatus | undefined,
): RestartTarget[] {
  const targets = new Map<string, RestartTarget>();
  const byPath = new Map(items.map((item) => [item.path, item] as const));
  const add = (path: string, all: boolean, here: boolean) => {
    const known = targets.get(path);
    const item = byPath.get(path);
    targets.set(path, {
      path,
      all: all || known?.all === true || item?.apply === 'restart-all',
      local: known?.local ?? (here ? item : undefined),
    });
  };
  for (const item of items)
    if (item.status === 'pendingRestart') add(item.path, false, true);
  for (const path of local.pendingRestart) add(path, false, true);
  for (const path of local.pendingRestartAll) add(path, true, true);
  for (const node of status?.items ?? []) {
    if (!node.online) continue;
    for (const path of node.pendingRestart) add(path, false, false);
    for (const path of node.pendingRestartAll) add(path, true, false);
  }
  return [...targets.values()];
}
