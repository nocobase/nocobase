import type { ConfigValue } from '@nocobase/config';
import { isConfigPath } from '@nocobase/config/yaml-editor';

import { nocobaseCommand } from '../command/invocation.ts';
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
  readonly source: 'defaults' | 'file' | 'env';
  readonly variable?: string;
  readonly secret?: true;
}

export interface ConfigGetResult {
  readonly items: readonly ConfigGetItem[];
  readonly missing: readonly string[];
  readonly revision: string;
}

export async function runConfigGet(
  options: ConfigFileOptions & { readonly paths: readonly string[] },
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

  const items = new Map<string, ConfigGetItem>();
  const missing = new Set<string>();
  const visit = (key: string, value: ConfigValue): void => {
    const secret = sensitivePath(key, config);
    if (isMapping(value) && !secret) {
      for (const [part, child] of Object.entries(value))
        visit(key ? `${key}.${part}` : part, child);
      return;
    }
    if (value === undefined || items.has(key)) return;
    const variable = variableFor(config, key);
    items.set(key, {
      path: key,
      value: jsonValue(config, key, value),
      source: variable
        ? 'env'
        : valueAt(config.overrides, key) === undefined
          ? 'defaults'
          : 'file',
      ...(variable ? { variable } : {}),
      ...(secret ? { secret: true } : {}),
    });
  };
  if (options.paths.length === 0) {
    visit('', config.effective);
  } else {
    for (const key of options.paths) {
      const value = valueAt(config.effective, key);
      if (value === undefined) missing.add(key);
      else visit(key, value);
    }
  }
  return { items: [...items.values()], missing: [...missing], revision };
}

// Lists are returned as a single leaf. Redact their members too, without invoking a custom object's toJSON.
function jsonValue(
  config: ConfigSnapshot,
  key: string,
  value: ConfigValue,
): unknown {
  if (sensitivePath(key, config)) return '[redacted]';
  if (Array.isArray(value)) {
    return (value as readonly ConfigValue[]).map((child, index) =>
      jsonValue(config, `${key}.${index}`, child),
    );
  }
  if (isMapping(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([part, child]) => [
        part,
        jsonValue(config, `${key}.${part}`, child),
      ]),
    );
  }
  return value !== undefined &&
    typeof value !== 'object' &&
    typeof value !== 'function'
    ? value
    : null;
}
