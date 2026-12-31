import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { Config, type ConfigMap } from '@nocobase/config';

import type {
  AppConfigDeploymentLayer,
  AppConfigProvenance,
  AppConfigSource,
} from './app-config-types.js';
import { configValueAt, prefixes } from './config-rules.js';
import { configEntries } from './declaration-issues.js';

export interface LoadedConfigSources {
  readonly deployment: readonly AppConfigDeploymentLayer[];
  readonly deployed: ConfigMap;
  readonly file: ConfigMap;
  readonly env: ConfigMap;
  readonly variables: ReadonlyMap<string, string>;
}

export async function loadConfigSources(
  sources: readonly AppConfigSource[],
): Promise<LoadedConfigSources> {
  const deployment: AppConfigDeploymentLayer[] = [];
  const deployed = new Config();
  const file = new Config();
  const env = new Config();
  const variables = new Map<string, string>();
  for (const source of sources) {
    const { provider, parser, options } = source;
    const values = new Config();
    const metadata = await values.loadWithMetadata(provider, parser, {
      mountAt: options?.mountAt,
    });
    if (provider.kind === 'environment') {
      await mergeSource(env, values, options?.merge);
      for (const [key, variable] of Object.entries(
        metadata?.environmentVariables ?? {},
      )) {
        variables.set(
          options?.mountAt ? `${options.mountAt}.${key}` : key,
          variable,
        );
      }
      continue;
    }
    const previous = options?.merge ? deployed.raw() : undefined;
    await mergeSource(deployed, values, options?.merge);
    const info = source.deployment ?? { kind: 'provider', name: provider.name };
    const loaded = previous
      ? mergedContribution(previous, deployed, values)
      : values.raw();
    deployment.push({ ...info, values: loaded });
    if (info.kind === 'file') file.merge(new Config({}, loaded));
  }
  return {
    deployment,
    deployed: deployed.raw(),
    file: file.raw(),
    env: env.raw(),
    variables,
  };
}

async function mergeSource(
  destination: Config,
  values: Config,
  merge: NonNullable<AppConfigSource['options']>['merge'],
): Promise<void> {
  if (merge) {
    await destination.load(
      {
        name: 'configuration-source',
        read: async () => ({ kind: 'map', value: values.raw() }),
      },
      undefined,
      { merge },
    );
  } else {
    destination.merge(values);
  }
}

function mergedContribution(
  previous: ConfigMap,
  deployed: Config,
  source: Config,
): ConfigMap {
  const contribution = new Config();
  for (const [key] of leafEntries(deployed.raw())) {
    const value = deployed.get(key);
    if (
      !isDeepStrictEqual(configValueAt(previous, key), value) ||
      (source.has(key) && isDeepStrictEqual(source.get(key), value))
    ) {
      contribution.set(key, value);
    }
  }
  return contribution.raw();
}

export function provenanceFor(
  key: string,
  sources: LoadedConfigSources,
  store: ConfigMap,
): AppConfigProvenance {
  if (configValueAt(sources.env, key) !== undefined) {
    const variable = prefixes(key, true)
      .reverse()
      .map((part) => sources.variables.get(part))
      .find(Boolean);
    return { source: 'env', ...(variable ? { variable } : {}) };
  }
  if (configValueAt(store, key) !== undefined) return { source: 'store' };
  if (configValueAt(sources.deployed, key) === undefined)
    return { source: 'defaults' };
  const deployment = [...sources.deployment]
    .reverse()
    .find(({ values }) => configValueAt(values, key) !== undefined);
  return deployment
    ? { source: 'deployment', sourceName: deployment.name }
    : { source: 'defaults' };
}

export function deploymentFile(
  filePath: string,
): AppConfigSource['deployment'] {
  return { name: path.basename(filePath), kind: 'file' };
}

export function mergedConfig(
  defaults: Config,
  ...overrides: readonly ConfigMap[]
): Config {
  const result = defaults.copy();
  for (const values of overrides) result.merge(new Config({}, values));
  return result;
}

export function leafEntries(value: ConfigMap): [string, unknown][] {
  return [...configEntries(value)]
    .filter(([, entry]) => {
      if (typeof entry === 'function' || entry === undefined) return false;
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry))
        return true;
      return false;
    })
    .map(([key, entry]) => [key, entry]);
}
