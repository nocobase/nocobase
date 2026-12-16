import type {
  AppConfigBaseSource,
  AppConfigItem,
  AppConfigItemStatus,
  AppConfigProvenance,
  AppConfigWarning,
} from '@nocobase/app-server/config';
import {
  matchesConfigPath,
  configItemActions,
  redactConnection,
} from '@nocobase/app-server/config';
import type { ConfigValue } from '@nocobase/config';
import { isConfigPath } from '@nocobase/config/yaml-editor';

import { nocobaseCommand } from '../command/invocation.ts';
import { explainPath, type ConfigExplanation } from './config-runtime.ts';
import {
  ConfigFileError,
  isMapping,
  readConfigFile,
  sensitivePath,
  valueAt,
  variableFor,
  type ConfigFileOptions,
  type ConfigSnapshot,
} from './config-edit.ts';

export interface ConfigGetItem {
  readonly path: string;
  readonly value: unknown;
  /** A deployment source names itself in `sourceName`, such as `config.yml`. */
  readonly source: 'defaults' | 'deployment' | 'env' | 'store' | 'runtime';
  readonly sourceName?: string;
  readonly provenance?: AppConfigProvenance;
  readonly variable?: string;
  readonly secret?: true;
  /** The value without the store, which `config unset --target store` returns to. */
  readonly baseValue?: unknown;
  readonly baseSource?: AppConfigBaseSource;
  readonly storeValue?: unknown;
  readonly shadowedBy?: string;
  readonly status?: AppConfigItemStatus;
  /** Whether a Store edit can change the effective value. */
  readonly editable?: boolean;
  /** Whether the Store accepts a write, even if an environment variable currently wins. */
  readonly storeWritable?: boolean;
  readonly apply?: AppConfigItem['apply'];
  readonly recommendedTarget?: 'file' | 'store' | 'env';
  /** Store operations allowed on this item. */
  readonly actions?: readonly ('set' | 'reset')[];
  readonly readonlyReason?: string;
}

export interface ConfigEntryProbe {
  readonly path: string;
  readonly recommendedTarget: 'store' | 'file';
  readonly keyPattern: string;
  readonly discriminator: string;
  readonly variants: readonly string[];
  readonly locked: boolean;
}

function probeEntry(
  config: ConfigSnapshot,
  path: string,
  missing: boolean,
): ConfigEntryProbe | undefined {
  const locks = valueAt(config.effective, 'config.locked');
  for (const group of config.namedEntries ?? []) {
    if (!group.keyPattern) continue;
    const root = path === group.path;
    if (!root) {
      if (!missing || !path.startsWith(group.path + '.')) continue;
      const name = path.slice(group.path.length + 1);
      if (
        name.includes('.') ||
        group.reserved.includes(name) ||
        !new RegExp(group.keyPattern, 'u').test(name)
      )
        continue;
    }
    const locked =
      group.readonlyReason === 'locked' ||
      (Array.isArray(locks) &&
        locks.some(
          (pattern) =>
            typeof pattern === 'string' &&
            [path, path + '.' + group.discriminator].some(
              (key) =>
                matchesConfigPath(pattern, key) ||
                matchesConfigPath(pattern + '.**', key),
            ),
        ));
    const writable =
      group.writable &&
      !locked &&
      (root || !group.protected.includes(path.slice(group.path.length + 1)));
    return {
      path,
      recommendedTarget: writable ? 'store' : 'file',
      keyPattern: group.keyPattern,
      discriminator: group.discriminator,
      variants: Object.keys(group.variants),
      locked,
    };
  }
  return undefined;
}

export interface ConfigGetResult {
  /** With --explain, policies for requested groups and names that have no values yet. */
  readonly namedEntries?: readonly ConfigEntryProbe[];
  readonly items: readonly ConfigGetItem[];
  readonly missing: readonly string[];
  /** With --explain: each requested leaf's value in every layer and the layer that wins. */
  readonly explain?: readonly ConfigExplanation[];
  /** Compatibility alias for the deployment file revision. */
  readonly revision: string;
  readonly revisions: { readonly file: string; readonly store?: string };
  readonly store: ConfigSnapshot['store'];
  readonly warnings?: readonly AppConfigWarning[];
}

export async function runConfigGet(
  options: ConfigFileOptions & {
    readonly paths: readonly string[];
    readonly explain?: boolean;
  },
): Promise<ConfigGetResult> {
  if (options.paths.some((key) => !isConfigPath(key))) {
    throw new ConfigFileError(
      'invalid-path',
      'Pass valid dotted configuration paths.',
    );
  }
  const { config, revision } = await readConfigFile(options, false);
  if (!config) {
    throw new ConfigFileError(
      'config-not-loadable',
      'The configuration could not be loaded.',
      {
        message: 'Check the configuration:',
        run: nocobaseCommand(['config', 'check']),
      },
      { revision },
    );
  }

  const { sensitiveValues, connections } = collectRedactions(config);
  const described = new Map(
    (config.items ?? []).map((item) => [item.path, item]),
  );
  const items = new Map<string, ConfigGetItem>();
  const missing = new Set<string>();
  const namedEntries: ConfigEntryProbe[] = [];
  const maskedGroups = new Set<string>();
  const isSecret = (key: string, value: ConfigValue): boolean =>
    sensitivePath(key, config, value) ||
    (typeof value === 'string' &&
      (sensitiveValues.has(value) || connections.get(value) === REDACTED));
  const visit = (key: string, value: ConfigValue): void => {
    const secret = isSecret(key, value);
    if (isMapping(value) && !secret) {
      for (const [part, child] of Object.entries(value))
        visit(key ? `${key}.${part}` : part, child);
      return;
    }
    if (isMapping(value) && secret) maskedGroups.add(key);
    if (value === undefined || items.has(key)) return;
    const provenance = Object.hasOwn(config.provenance ?? {}, key)
      ? config.provenance?.[key]
      : undefined;
    const variable =
      provenance?.source === 'env'
        ? provenance.variable
        : variableFor(config, key);
    const source = variable
      ? 'env'
      : (provenance?.source ??
        (valueAt(config.overrides, key) === undefined
          ? 'defaults'
          : 'deployment'));
    const policy = describedFields(described.get(key), (shown) =>
      jsonValue(key, shown as ConfigValue, isSecret, connections),
    );
    items.set(key, {
      path: key,
      value: jsonValue(key, value, isSecret, connections),
      source,
      ...(provenance?.source === 'deployment'
        ? { sourceName: provenance.sourceName }
        : {}),
      ...(provenance ? { provenance } : {}),
      ...(variable ? { variable } : {}),
      ...(secret ? { secret: true } : {}),
      ...policy,
      recommendedTarget:
        source === 'env' ? 'env' : policy.editable ? 'store' : 'file',
    });
  };
  if (options.paths.length === 0) {
    visit('', config.effective);
  } else {
    for (const key of options.paths) {
      const value = valueAt(config.effective, key);
      const probe =
        options.explain && probeEntry(config, key, value === undefined);
      if (probe) {
        namedEntries.push(probe);
        if (value === undefined) continue;
      }
      if (value === undefined && !described.has(key)) missing.add(key);
      else visit(key, value ?? null);
    }
  }
  // Optional leaves can be absent from the effective tree. A secret-looking parent can also hide
  // declared leaves. Expand those from the runtime's safe items without enumerating raw keys.
  for (const [key, item] of described) {
    if (maskedGroups.size && !item.secret && !sensitivePath(key, config)) {
      for (
        let end = key.indexOf('.');
        end !== -1;
        end = key.indexOf('.', end + 1)
      ) {
        const parent = key.slice(0, end);
        if (maskedGroups.has(parent)) {
          items.delete(parent);
          visit(key, item.value as ConfigValue);
          break;
        }
      }
    }
    if (item.value !== null || items.has(key)) continue;
    if (
      !options.paths.length ||
      options.paths.some((path) => key === path || key.startsWith(path + '.'))
    )
      visit(key, null);
  }
  const explain =
    options.explain && config.layers
      ? [...items.keys()].flatMap((key) => {
          const item = described.get(key);
          if (!item) return [];
          const explained = explainPath(config.layers!, {
            ...item,
            secret: item.secret || Boolean(items.get(key)?.secret),
          });
          // Mask each layer the way values are masked, connection strings included.
          return [
            {
              ...explained,
              layers: explained.layers.map((layer) => ({
                ...layer,
                value: jsonValue(
                  key,
                  layer.value as ConfigValue,
                  isSecret,
                  connections,
                ),
              })),
              effective: {
                ...explained.effective,
                value: items.get(key)?.value,
              },
            },
          ];
        })
      : undefined;
  return {
    items: [...items.values()],
    missing: [...missing],
    ...(namedEntries.length && { namedEntries }),
    ...(explain ? { explain } : {}),
    revision,
    revisions: {
      file: revision,
      ...(config.storeRevision === undefined
        ? {}
        : { store: config.storeRevision }),
    },
    store: config.store,
    ...(config.warnings?.length ? { warnings: config.warnings } : {}),
  };
}

const REDACTED = '[redacted]';

/** Adds the item's default, stored value and state, masked the same way as its value. */
function describedFields(
  item: NonNullable<ConfigSnapshot['items']>[number] | undefined,
  shown: (value: unknown) => unknown,
): Partial<ConfigGetItem> {
  if (!item) return {};
  return {
    ...(item.baseValue !== undefined
      ? { baseValue: shown(item.baseValue), baseSource: item.baseSource }
      : {}),
    ...(item.storeValue !== undefined
      ? { storeValue: shown(item.storeValue), shadowedBy: item.shadowedBy }
      : {}),
    status: item.status,
    editable: item.editable,
    storeWritable: item.storeWritable,
    apply: item.apply,
    ...(item.readonlyReason ? { readonlyReason: item.readonlyReason } : {}),
    actions: configItemActions(item),
  };
}

function collectRedactions(config: ConfigSnapshot) {
  const sensitiveValues = new Set<string>();
  const connections = new Map<string, string>();
  const remember = (value: string): void => {
    if (value !== '') sensitiveValues.add(value);
  };
  const scan = (key: string, value: ConfigValue): void => {
    if (Array.isArray(value) || isMapping(value)) {
      for (const [part, child] of Object.entries<ConfigValue>(value)) {
        scan(key ? key + '.' + part : part, child);
      }
      return;
    }
    if (typeof value !== 'string') return;
    if (sensitivePath(key, config)) remember(value);
    if (connections.has(value)) return;
    const redacted = redactConnection(value, remember);
    if (redacted !== value) connections.set(value, redacted);
  };
  // Every layer is scanned, so a credential that only a hidden layer holds, such as a stored value an environment
  // variable overrides, is still protected wherever it is shown or copied.
  scan('', config.defaults);
  scan('', config.overrides);
  scan('', config.effective);
  for (const layer of [
    config.layers?.defaults,
    ...(config.layers?.deployment ?? []).map(({ values }) => values),
    config.layers?.store,
    config.layers?.env,
    // The redacted layers no longer hold a secret an environment variable overrides; the hidden layers still do.
    ...(config.hiddenLayers ?? []),
  ])
    if (layer) scan('', layer);
  return { sensitiveValues, connections };
}

// Lists are returned as a single leaf. Redact their members too, without invoking a custom object's toJSON.
function jsonValue(
  key: string,
  value: ConfigValue,
  isSecret: (key: string, value: ConfigValue) => boolean,
  connections: ReadonlyMap<string, string>,
): unknown {
  if (isSecret(key, value)) return REDACTED;
  // Any string shown, whichever layer it came from, passes the connection-string redaction.
  if (typeof value === 'string')
    return connections.get(value) ?? redactConnection(value);
  if (Array.isArray(value)) {
    return (value as readonly ConfigValue[]).map((child, index) =>
      jsonValue(`${key}.${index}`, child, isSecret, connections),
    );
  }
  if (isMapping(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([part, child]) => [
        part,
        jsonValue(`${key}.${part}`, child, isSecret, connections),
      ]),
    );
  }
  return value !== undefined &&
    typeof value !== 'object' &&
    typeof value !== 'function'
    ? value
    : null;
}
