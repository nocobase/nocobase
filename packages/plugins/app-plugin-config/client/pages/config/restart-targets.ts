import type { ConfigClusterStatus, ConfigItem } from '../../lib/api.js';

/** A setting waiting for a restart, on this instance or on another online one. */
export interface RestartTarget {
  readonly path: string;
  /** Applying it restarts every instance. */
  readonly all: boolean;
  /** The local item when this instance waits for it too; its values are known only then. */
  readonly local: ConfigItem | undefined;
}

/**
 * Every setting a restart would apply, the one set the banner, the filter and the rows share:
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
