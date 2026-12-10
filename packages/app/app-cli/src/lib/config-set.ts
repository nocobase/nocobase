import { isDeepStrictEqual } from 'node:util';

import { Config, type ConfigChange } from '@nocobase/config';
import {
  variantOf,
  type ConfigVariantMatch,
} from '@nocobase/app-server/config';
import { isConfigPath } from '@nocobase/config/yaml-editor';
import { isScalar, parseDocument } from 'yaml';

import {
  ConfigFileError,
  assertRevision,
  editConfigFile,
  isMapping,
  loadConfigSnapshot,
  readConfigFile,
  sensitivePath,
  valueAt,
  variableFor,
  type ConfigSnapshot,
  type ConfigWriteOptions,
  type PlannedChange,
  type ShadowedPath,
} from './config-edit.ts';
import { closestKey, exampleSections } from './config-keys.ts';

export { ConfigFileError as ConfigSetError } from './config-edit.ts';

export interface ConfigSetOptions extends ConfigWriteOptions {
  readonly assignments: readonly string[];
  readonly fromEnv?: boolean;
}

export interface ConfigSetResult {
  readonly configFile: string;
  readonly revision: string;
  readonly changed: readonly string[];
  readonly created: readonly string[];
  readonly unchanged: readonly string[];
  readonly unknownToDefaults: readonly string[];
  readonly shadowed: readonly ShadowedPath[];
  readonly unconfirmed: readonly string[];
  readonly planned?: readonly PlannedChange[];
  readonly warnings: readonly string[];
}

type Assignment = Extract<ConfigChange, { op: 'set' }>;

export async function runConfigSet(
  options: ConfigSetOptions,
): Promise<ConfigSetResult> {
  const changes = options.assignments.map((raw) =>
    parseAssignment(
      raw,
      options.fromEnv === true,
      options.environment ?? process.env,
    ),
  );
  if (changes.length === 0) {
    throw new ConfigFileError(
      'invalid-assignment',
      'Nothing to set. Pass one or more key=value assignments.',
    );
  }

  const file = await readConfigFile(options, true);
  assertRevision(options.ifRevision, file.revision);
  const known = new Set([
    ...Object.keys(file.config?.defaults ?? {}),
    ...Object.keys(file.config?.effective ?? {}),
    ...(await exampleSections(file.deploymentRootDir)),
  ]);
  const warnings: string[] = [];
  const assignments = new Map(changes.map((change) => [change.path, change]));
  for (const key of assignments.keys()) {
    if (!options.fromEnv && sensitivePath(key, file.config)) {
      warnings.push(
        `${key} looks like a secret and was given on the command line, where it stays in the shell history. Prefer --from-env.`,
      );
    }
    const section = key.split('.')[0];
    if (known.has(section)) continue;
    if (!file.config) {
      warnings.push(
        `"${section}" could not be confirmed as a configuration section, because the configuration does not load.`,
      );
      continue;
    }
    const suggestion = closestKey(section, known);
    throw new ConfigFileError(
      'unknown-key',
      `"${section}" is not a configuration section this application knows, so nothing would read ${key}.${suggestion ? ` Did you mean "${suggestion}"?` : ''}`,
      undefined,
      { key, ...(suggestion ? { suggestion } : {}) },
    );
  }

  const { missing: _missing, ...edit } = await editConfigFile(
    file,
    changes,
    options,
  );
  const wrote = !options.dryRun && edit.changed.length > 0;
  const config = wrote
    ? await loadConfigSnapshot(options.loadRuntime, options.createApp)
    : file.config;
  const proposed =
    wrote && config
      ? config
      : previewVariantSelectors(file.config, assignments.values());
  const unknownToDefaults: string[] = [];
  if (proposed) {
    const created = new Set(edit.created);
    for (const key of assignments.keys()) {
      const variant = findVariant(proposed, key);
      if (variant?.status === 'residual') {
        warnings.push(
          `${key} does not belong to ${variant.by}=${variant.value}.`,
        );
      } else if (
        !variant &&
        created.has(key) &&
        file.config &&
        !isKnownPath(file.config, key)
      ) {
        unknownToDefaults.push(key);
        warnings.push(
          `${key} is a new configuration key the application does not recognize.`,
        );
      }
    }
  }

  const unconfirmed = config ? [] : [...assignments.keys()];
  if (!config) {
    warnings.push(
      'The configuration does not load. Run pnpm nocobase config check for details.',
    );
  }
  const shadowed: ShadowedPath[] = [];
  for (const { path, value } of assignments.values()) {
    if (config?.provenance?.[path]?.source === 'store') {
      shadowed.push({ path, by: 'store' });
      warnings.push(
        `${path} is overridden by the application configuration store.`,
      );
      continue;
    }
    const variable = variableFor(config, path);
    const different =
      config && !isDeepStrictEqual(valueAt(config.effective, path), value);
    if (!variable && (!different || options.dryRun)) continue;
    shadowed.push({ path, ...(variable ? { variable } : {}) });
    if (!options.dryRun && different && wrote) {
      warnings.push(
        `${path} was written, but the application still reads a different value: an environment variable overrides it, or this is not the file the application loads.`,
      );
    } else if (variable) {
      warnings.push(`${path} is supplied by an environment variable.`);
    }
  }

  return {
    configFile: file.configFile,
    ...edit,
    unknownToDefaults,
    shadowed,
    unconfirmed,
    warnings,
  };
}

function findVariant(
  config: ConfigSnapshot,
  key: string,
): ConfigVariantMatch | undefined {
  const [section, ...parts] = key.split('.');
  const rules = config.rules.get(section);
  return (
    rules &&
    variantOf(rules, valueAt(config.effective, section), parts.join('.'))
  );
}

function previewVariantSelectors(
  config: ConfigSnapshot | undefined,
  assignments: Iterable<Assignment>,
): ConfigSnapshot | undefined {
  if (!config) return undefined;
  const next = new Config({}, config.effective);
  for (const { path, value } of assignments) {
    if (
      !variableFor(config, path) &&
      findVariant(config, path)?.status === 'selector'
    )
      next.set(path, value);
  }
  return { ...config, effective: next.raw() };
}

function isKnownPath(config: ConfigSnapshot, key: string): boolean {
  if (
    valueAt(config.effective, key) !== undefined ||
    valueAt(config.defaults, key) !== undefined
  )
    return true;
  const parts = key.split('.');
  return parts.slice(0, -1).some((_part, index) => {
    const parent = valueAt(
      config.defaults,
      parts.slice(0, index + 1).join('.'),
    );
    return isMapping(parent) && Object.keys(parent).length === 0;
  });
}

export function parseAssignment(
  raw: string,
  fromEnv: boolean,
  environment: NodeJS.ProcessEnv,
): Assignment {
  const separator = raw.indexOf('=');
  const key = separator === -1 ? '' : raw.slice(0, separator).trim();
  if (!isConfigPath(key)) {
    throw new ConfigFileError(
      'invalid-assignment',
      'Write each assignment as key=value, for example database.connections.main.host=db.internal.',
    );
  }
  const text = raw.slice(separator + 1);
  if (fromEnv) {
    const name = text.trim();
    const value = Object.hasOwn(environment, name)
      ? environment[name]
      : undefined;
    if (name === '' || value === undefined) {
      const variable = /^[A-Za-z_][A-Za-z0-9_]*$/u.test(name)
        ? name
        : undefined;
      throw new ConfigFileError(
        'environment-variable-missing',
        variable
          ? `The environment variable "${variable}" for ${key} is not set.`
          : `The environment variable for ${key} is not set.`,
        undefined,
        { key, ...(variable ? { variable } : {}) },
      );
    }
    return { op: 'set', path: key, value };
  }

  const document = parseDocument(text);
  if (document.errors.length > 0) {
    throw new ConfigFileError(
      'invalid-assignment',
      `${key} must be a valid YAML scalar.`,
      undefined,
      { key },
    );
  }
  const node = document.contents;
  const value: unknown =
    text.trim() === ''
      ? ''
      : node === null
        ? null
        : isScalar(node)
          ? node.value
          : undefined;
  if (!(
    value === null ||
    typeof value === 'string' ||
    typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value))
  )) {
    throw new ConfigFileError(
      'invalid-assignment',
      `${key} would be set to a list, map or unsupported value. Set one scalar at a time, or edit the file directly.`,
      undefined,
      { key },
    );
  }
  return { op: 'set', path: key, value };
}
