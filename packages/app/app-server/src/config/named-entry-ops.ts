import { isDeepStrictEqual } from 'node:util';
import {
  Config,
  ConfigStoreError,
  checkConfigStorePath,
  type ConfigChange,
  type ConfigMap,
  type ConfigValue,
} from '@nocobase/config';
import type {
  AppConfigAccessor,
  AppConfigItem,
  AppConfigLayers,
  AppConfigUpdateOptions,
  AppConfigUpdateResult,
} from './app-config-types.js';
import {
  configValueAt,
  isConfigMapping,
  matchesConfigPath,
  own,
  type ConfigReadonlyReason,
} from './config-rules.js';
import { mergedConfig } from './config-sources.js';

export interface NamedEntryInspection {
  readonly name: string;
  readonly path: string;
  readonly variant?: string;
  readonly inDeployment: boolean;
  readonly stored: boolean;
  readonly protected: boolean;
  readonly editable: boolean;
  readonly readonlyReason?: ConfigReadonlyReason;
  readonly deletable: boolean;
  readonly readonlyFields: readonly string[];
  readonly pendingRestart: boolean;
}

export interface NamedEntryChangePlan {
  readonly changes: readonly ConfigChange[];
  readonly shadowed: AppConfigUpdateResult['shadowed'];
}
export interface NamedEntryDeleteRefusal {
  readonly ok: false;
  readonly reason: 'notFound' | 'inDeployment' | 'protected' | 'readonly';
}

type DeletePlan =
  ({ readonly ok: true } & NamedEntryChangePlan) | NamedEntryDeleteRefusal;
export interface NamedEntryConfigOps {
  inspect(): readonly NamedEntryInspection[];
  inspectOne(name: string): NamedEntryInspection | undefined;
  planCreate(name: string, values: object): NamedEntryChangePlan;
  planPatch(name: string, values: object): NamedEntryChangePlan;
  planDelete(name: string): DeletePlan;
  commit(
    plan: NamedEntryChangePlan,
    options: AppConfigUpdateOptions,
  ): Promise<AppConfigUpdateResult>;
}

function baseline(layers: AppConfigLayers): ConfigMap {
  return mergedConfig(
    new Config({}, layers.defaults),
    ...(layers.deployment?.map((source) => source.values) ?? [
      layers.file ?? {},
    ]),
  ).raw();
}

/** For server-side comparison only. This includes credentials and must never be sent to a client. */
export function unredactedDeploymentLayer(
  config: AppConfigAccessor,
): ConfigMap {
  return baseline(config.layers!({ redacted: false }));
}

/**
 * The entries of a group as they would be once `plan` is saved, by name, to check a change before writing it. For
 * server-side use only. This includes credentials and must never be sent to a client.
 */
export function previewNamedEntries(
  config: AppConfigAccessor,
  groupPath: string,
  plan: Pick<NamedEntryChangePlan, 'changes'>,
): ConfigMap {
  const layers = config.layers!({ redacted: false });
  const store = new Config({}, layers.store);
  for (const change of plan.changes) {
    store.delete(change.path);
    if (change.op === 'set') store.set(change.path, change.value);
  }
  const entries = configValueAt(
    mergedConfig(
      new Config({}, baseline(layers)),
      store.raw(),
      layers.env ?? {},
    ).raw(),
    groupPath,
  );
  return isConfigMapping(entries) ? entries : {};
}

/**
 * The `provider` leaf `normalizeNotificationChannelAliases` derives from a channel's `type` exists in no source, so it
 * would read as a code default and make a channel saved in the store look like part of the deployment.
 */
function dropDerivedChannelAlias(
  groupPath: string,
  items: Map<string, AppConfigItem>,
): void {
  if (groupPath !== 'notification.channels') return;
  const alias = items.get('provider');
  const type = items.get('type');
  if (
    alias &&
    type &&
    alias.source === 'defaults' &&
    !alias.stored &&
    alias.baseValue === undefined &&
    type.source !== 'defaults'
  )
    items.delete('provider');
}

export function inspectNamedEntries(
  config: AppConfigAccessor,
  groupPath: string,
): readonly NamedEntryInspection[] {
  const group = config.namedEntries?.().find((item) => item.path === groupPath);
  if (!group) return [];
  const status = config.status?.();
  const locks = config.get<readonly string[]>('config.locked') ?? [];
  const locked = (path: string) =>
    locks.some(
      (pattern) =>
        matchesConfigPath(pattern, path) ||
        matchesConfigPath(pattern + '.**', path),
    );
  const pending = new Set([
    ...(status?.pendingRestart ?? []),
    ...(status?.pendingRestartAll ?? []),
  ]);
  const pattern = group.keyPattern && new RegExp(group.keyPattern, 'u');
  const entries = new Map<string, Map<string, AppConfigItem>>();
  for (const item of config.items?.() ?? []) {
    if (!item.path.startsWith(groupPath + '.')) continue;
    const [name, ...field] = item.path.slice(groupPath.length + 1).split('.');
    if (
      !field.length ||
      group.reserved.includes(name) ||
      (pattern && !pattern.test(name))
    )
      continue;
    const items = entries.get(name) ?? new Map<string, AppConfigItem>();
    items.set(field.join('.'), item);
    entries.set(name, items);
  }
  return Array.from(entries, ([name, items]) => {
    dropDerivedChannelAlias(groupPath, items);
    const path = groupPath + '.' + name;
    const selector = items.get(group.discriminator);
    const raw = selector?.pendingValue ?? selector?.value;
    const variant = typeof raw === 'string' ? raw : undefined;
    const fields = variant ? own(group.variants, variant)?.fields : undefined;
    const leaves = [...items.values()];
    const inDeployment = leaves.some(
      (item) =>
        item.baseValue !== undefined ||
        item.source === 'defaults' ||
        item.source === 'deployment',
    );
    const stored = leaves.some((item) => item.stored);
    const protectedEntry = group.protected.includes(name);
    const reason =
      group.readonlyReason ??
      (!status || status.store.name === 'none'
        ? 'storeDisabled'
        : locked(path) || locked(path + '.' + group.discriminator)
          ? 'locked'
          : !group.writable || !fields
            ? 'notWritable'
            : undefined);
    const readonlyFields = (fields ?? [])
      .filter(
        (field) =>
          reason ||
          field.writable === false ||
          (protectedEntry &&
            group.protectedWritable?.includes(field.path) === false) ||
          items.get(field.path)?.editable === false ||
          locked(path + '.' + field.path),
      )
      .map((field) => field.path);
    const editable =
      !reason && !!fields && readonlyFields.length < fields.length;
    const deletable =
      editable &&
      stored &&
      !protectedEntry &&
      !inDeployment &&
      leaves.every(
        (item) =>
          item.source === 'store' &&
          item.readonlyReason !== 'locked' &&
          !locked(item.path),
      );
    return {
      name,
      path,
      variant,
      inDeployment,
      stored,
      protected: protectedEntry,
      editable,
      ...(!editable && {
        readonlyReason:
          reason ??
          (readonlyFields.some((field) => locked(path + '.' + field))
            ? ('locked' as const)
            : ('notWritable' as const)),
      }),
      deletable,
      readonlyFields,
      pendingRestart: leaves.some(
        (item) => pending.has(item.path) || item.status === 'pendingRestart',
      ),
    };
  });
}

export function inspectNamedEntry(
  config: AppConfigAccessor,
  groupPath: string,
  name: string,
): NamedEntryInspection | undefined {
  return inspectNamedEntries(config, groupPath).find(
    (entry) => entry.name === name,
  );
}

function childPath(parent: string, name: string): string {
  if (name.includes('.'))
    throw new ConfigStoreError(
      'CONFIG_PATH_INVALID',
      'Expected a single configuration path segment.',
    );
  const path = parent + '.' + name;
  checkConfigStorePath(path);
  return path;
}

function entryPath(
  config: AppConfigAccessor,
  groupPath: string,
  name: string,
): string {
  const group = config.namedEntries?.().find((item) => item.path === groupPath);
  if (
    !group?.keyPattern ||
    group.reserved.includes(name) ||
    !new RegExp(group.keyPattern, 'u').test(name)
  )
    throw new ConfigStoreError(
      'CONFIG_PATH_INVALID',
      'Invalid named configuration entry.',
    );
  return childPath(groupPath, name);
}

function withoutEmpty(values: object): ConfigMap {
  const entries: [string, ConfigValue][] = [];
  for (const [key, value] of Object.entries(values) as [
    string,
    ConfigValue,
  ][]) {
    if (value === null || value === undefined) continue;
    const next = isConfigMapping(value) ? withoutEmpty(value) : value;
    if (!isConfigMapping(next) || Object.keys(next).length)
      entries.push([key, next]);
  }
  return Object.fromEntries(entries);
}

export function planNamedEntryCreate(
  config: AppConfigAccessor,
  groupPath: string,
  name: string,
  values: object,
): NamedEntryChangePlan {
  return {
    changes: [
      {
        op: 'set',
        path: entryPath(config, groupPath, name),
        value: withoutEmpty(values),
      },
    ],
    shadowed: [],
  };
}

export function planLeafPatch(
  config: AppConfigAccessor,
  path: string,
  values: object,
): NamedEntryChangePlan {
  const layers = config.layers!({ redacted: false });
  const deployment = baseline(layers);
  const changes: ConfigChange[] = [];
  const shadowed: { path: string; variable?: string }[] = [];
  const visit = (parent: string, object: object) => {
    for (const [key, next] of Object.entries(object) as [
      string,
      ConfigValue,
    ][]) {
      if (next === undefined) continue;
      const child = childPath(parent, key);
      if (next === '[redacted]' && (config.isSensitive?.(child) ?? true))
        continue;
      if (isConfigMapping(next)) {
        visit(child, next);
        continue;
      }
      const current = config.get(child);
      if (
        next === null ||
        isDeepStrictEqual(next, configValueAt(deployment, child))
      ) {
        if (config.isStored!(child)) changes.push({ op: 'unset', path: child });
        else {
          const source = config.provenance?.(child);
          if (
            (source?.source === 'env' || source?.source === 'runtime') &&
            !isDeepStrictEqual(current, next)
          )
            shadowed.push({
              path: config.publicPath?.(child) ?? child,
              ...(source.source === 'env' &&
                source.variable && { variable: source.variable }),
            });
        }
        continue;
      }
      const saved = configValueAt(layers.store, child);
      if (
        isDeepStrictEqual(current, next) &&
        (saved === undefined || isDeepStrictEqual(saved, next))
      )
        continue;
      changes.push({ op: 'set', path: child, value: next });
    }
  };
  visit(path, values);
  return { changes, shadowed };
}

export function planNamedEntryPatch(
  config: AppConfigAccessor,
  groupPath: string,
  name: string,
  values: object,
): NamedEntryChangePlan {
  return planLeafPatch(config, entryPath(config, groupPath, name), values);
}

export function planNamedEntryDelete(
  config: AppConfigAccessor,
  groupPath: string,
  name: string,
): DeletePlan {
  const entry = inspectNamedEntry(config, groupPath, name);
  if (!entry) return { ok: false, reason: 'notFound' };
  if (entry.protected) return { ok: false, reason: 'protected' };
  if (entry.inDeployment) return { ok: false, reason: 'inDeployment' };
  if (!entry.deletable) return { ok: false, reason: 'readonly' };
  return {
    ok: true,
    changes: [{ op: 'unset', path: entry.path }],
    shadowed: [],
  };
}

export async function commitNamedEntryChanges(
  config: AppConfigAccessor,
  plan: NamedEntryChangePlan,
  options: AppConfigUpdateOptions,
): Promise<AppConfigUpdateResult> {
  // Even an empty patch must check the revision and the availability of the store.
  const result = await config.update!(plan.changes, options);
  if (!plan.shadowed.length)
    return plan.changes.length
      ? result
      : { ...result, hint: 'Nothing changed.' };
  const shadowed = [...result.shadowed, ...plan.shadowed];
  const names = shadowed.map(({ path, variable }) =>
    variable ? `${path} (${variable})` : path,
  );
  return {
    ...result,
    shadowed,
    takesEffect: 'shadowed',
    hint: `A higher layer keeps the value in use: ${names.join(', ')}. Remove that override to change it.`,
  };
}

export function namedEntryConfig(
  config: AppConfigAccessor,
  groupPath: string,
): NamedEntryConfigOps {
  return {
    inspect: () => inspectNamedEntries(config, groupPath),
    inspectOne: (name) => inspectNamedEntry(config, groupPath, name),
    planCreate: (name, values) =>
      planNamedEntryCreate(config, groupPath, name, values),
    planPatch: (name, values) =>
      planNamedEntryPatch(config, groupPath, name, values),
    planDelete: (name) => planNamedEntryDelete(config, groupPath, name),
    commit: (plan, options) => commitNamedEntryChanges(config, plan, options),
  };
}
