import { isDeepStrictEqual } from 'node:util';
import type { Config, ConfigMap } from '@nocobase/config';

import {
  configValueAt,
  isConfigMapping,
  matchApply,
  prefixes,
} from './config-rules.js';
import { leafEntries } from './config-sources.js';
import type { AppConfigRules } from './define-app-config.js';

export interface ConfigDiff {
  readonly current: Config;
  readonly applied: readonly string[];
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
}

interface ConfigDiffInput {
  readonly previous: Config;
  readonly desired: Config;
  readonly startupEnv: ConfigMap;
  readonly desiredEnv: ConfigMap;
  readonly sections: ReadonlyMap<string, AppConfigRules>;
  readonly hostShadows: (path: string) => boolean;
}

export function diffConfig({
  previous,
  desired,
  startupEnv,
  desiredEnv,
  sections,
  hostShadows,
}: ConfigDiffInput): ConfigDiff {
  const current = previous.copy();
  const applied: string[] = [];
  const pendingRestart: string[] = [];
  const pendingRestartAll: string[] = [];
  const before = previous.raw();
  const after = desired.raw();
  const changes = [
    ...new Set([
      ...leafEntries(before).map(([key]) => key),
      ...leafEntries(after).map(([key]) => key),
    ]),
  ].sort();
  for (const key of changes) {
    const old = previous.get(key);
    const next = desired.get(key);
    if (isDeepStrictEqual(old, next) || hostShadows(key)) continue;
    const [section, ...parts] = key.split('.');
    const rules = sections.get(section);
    const mode = rules ? matchApply(rules, parts.join('.')) : 'restart';
    if (mode === 'restart-all') pendingRestartAll.push(key);
    else if (
      mode === 'restart' ||
      rules?.bootstrap ||
      !isDeepStrictEqual(
        environmentValue(startupEnv, key),
        environmentValue(desiredEnv, key),
      ) ||
      changesStructure(key, before, after)
    )
      pendingRestart.push(key);
    else {
      if (next === undefined) current.delete(key);
      else current.set(key, next);
      applied.push(key);
    }
  }
  return { current, applied, pendingRestart, pendingRestartAll };
}

function changesStructure(
  key: string,
  before: ConfigMap,
  after: ConfigMap,
): boolean {
  return prefixes(key, true).some((ancestor) => {
    const left = configValueAt(before, ancestor);
    const right = configValueAt(after, ancestor);
    return (
      left !== undefined &&
      right !== undefined &&
      isConfigMapping(left) !== isConfigMapping(right)
    );
  });
}

function environmentValue(env: ConfigMap, key: string): unknown {
  const alias = /^(notification\.channels\.[^.]+)\.(provider|type)$/u.exec(key);
  const value = configValueAt(env, key);
  if (value !== undefined || !alias) return value;
  return configValueAt(
    env,
    `${alias[1]}.${alias[2] === 'provider' ? 'type' : 'provider'}`,
  );
}
