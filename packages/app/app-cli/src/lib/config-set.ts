import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { text } from 'node:stream/consumers';

import { Config, type ConfigChange, type ConfigValue } from '@nocobase/config';
import {
  AppConfigInvalidError,
  resolveConfigStoreType,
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
  readConfigFileFromRuntime,
  tryLoadRuntime,
  sensitivePath,
  valueAt,
  variableFor,
  type ConfigFile,
  type ConfigFileWriteOutcome,
  type ConfigSnapshot,
  type ConfigWriteOptions,
  type PlannedChange,
  type ShadowedPath,
} from './config-edit.ts';
import type { AppCommandRuntime } from '../context.ts';
import { configStoreCommandError } from './config-runtime.ts';
import { fileShadows, fileWriteOutcome } from './config-write.ts';
import { closestKey, exampleSections } from './config-keys.ts';

export { ConfigFileError as ConfigSetError } from './config-edit.ts';

export interface ConfigSetOptions extends ConfigWriteOptions {
  readonly assignments: readonly string[];
  readonly fromEnv?: boolean;
  readonly literal?: boolean;
  readonly jsonValue?: boolean;
  readonly fromFile?: string;
  readonly stdin?: boolean;
}

export interface ConfigSetResult extends ConfigFileWriteOutcome {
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
type SetInput = Pick<
  ConfigSetOptions,
  | 'assignments'
  | 'fromEnv'
  | 'literal'
  | 'jsonValue'
  | 'fromFile'
  | 'stdin'
  | 'environment'
>;

export async function runConfigSet(
  options: ConfigSetOptions,
): Promise<ConfigSetResult> {
  const changes = await readConfigAssignments(options);
  const runtime = await tryLoadRuntime(options.loadRuntime);
  try {
    checkSecretAssignments(changes, options, runtime);
    const file = await readConfigFileFromRuntime(options, true, runtime, true);
    return await setConfigFile(
      file,
      changes,
      options,
      runtime,
      runtime ? resolveConfigStoreType(runtime.config) : 'none',
    );
  } finally {
    await runtime?.scope.destroy();
  }
}

export async function setConfigFile(
  file: ConfigFile,
  changes: readonly Assignment[],
  options: SetInput & Pick<ConfigWriteOptions, 'dryRun' | 'ifRevision'>,
  runtime: AppCommandRuntime | undefined,
  storeName: string,
): Promise<ConfigSetResult> {
  assertRevision(options.ifRevision, file.revision);
  const known = new Set([
    ...Object.keys(file.config?.defaults ?? {}),
    ...Object.keys(file.config?.effective ?? {}),
    ...(await exampleSections(file.deploymentRootDir)),
  ]);
  let proposed = previewVariantSelectors(file.config, changes);
  const warnings: string[] = [];
  const assignments = new Map(changes.map((change) => [change.path, change]));
  for (const [key, { value }] of assignments) {
    if (
      !options.fromEnv &&
      !options.fromFile &&
      !options.stdin &&
      containsSensitiveAssignment(key, value, proposed)
    ) {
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

  const requiresValidation =
    options.jsonValue || options.fromFile !== undefined || options.stdin;
  const publicPath = (key: string) => runtime?.config.publicPath(key) ?? key;
  const { missing: _missing, ...edit } = await editConfigFile(file, changes, {
    ...options,
    ...(runtime || requiresValidation
      ? {
          preview: async (text: string) => {
            if (!runtime)
              throw new ConfigFileError(
                'config-not-loadable',
                'The application configuration could not be loaded to validate the JSON edit. Run config check first.',
              );
            const { desired, issues } = await runtime.config.preview(
              file.configFile,
              text,
            );
            if (requiresValidation && file.config)
              proposed = { ...file.config, effective: desired };
            if (issues.some(({ level }) => level === 'error'))
              throw configStoreCommandError(
                new AppConfigInvalidError(issues),
                publicPath,
              );
          },
        }
      : {}),
  });
  const config = file.config;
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
  const shadowed = [...assignments.keys()]
    .flatMap((key) => fileShadows(config, key))
    .map((shadow) => ({ ...shadow, path: publicPath(shadow.path) }));
  const storeAssignments = new Map<string, string>();
  // Only replay declared enum values that the runtime confirms are safe to show. Other values stay out of suggestions.
  if (runtime && !options.fromEnv) {
    for (const { path, by } of shadowed) {
      const [section, ...parts] = path.split('.');
      const allowed =
        config?.rules.get(section)?.fields?.[parts.join('.')]?.enum;
      const value = assignments.get(path)?.value;
      if (
        by === 'store' &&
        allowed?.some((choice) => Object.is(choice, value)) &&
        !sensitivePath(path, config) &&
        !runtime.config.conceals(path, value)
      )
        storeAssignments.set(path, path + '=' + JSON.stringify(value));
    }
  }
  const outcome = fileWriteOutcome(
    edit.changed,
    shadowed,
    storeName,
    'set',
    options.dryRun,
    config,
    storeAssignments,
  );
  warnings.push(
    ...(config?.warnings ?? []).map(({ message }) => message),
    ...outcome.suggestions.map(({ message }) => message),
  );

  return {
    configFile: file.configFile,
    ...edit,
    ...outcome,
    unknownToDefaults,
    shadowed,
    unconfirmed,
    warnings,
  };
}

type VariantSnapshot = Pick<ConfigSnapshot, 'rules' | 'effective'> &
  Partial<Pick<ConfigSnapshot, 'variables' | 'provenance'>>;

function findVariant(
  config: VariantSnapshot,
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
  config: VariantSnapshot | undefined,
  assignments: Iterable<Assignment>,
): VariantSnapshot | undefined {
  if (!config) return undefined;
  const next = new Config({}, config.effective);
  for (const { path, value } of assignments) {
    const variant = findVariant(config, path);
    let key = path;
    let selector = value;
    if (variant?.status === 'entry' && isMapping(value)) {
      if (!Object.hasOwn(value, variant.by)) continue;
      key += '.' + variant.by;
      selector = value[variant.by];
    } else if (variant?.status !== 'selector') continue;
    if (config.variables && variableFor(config, key)) continue;
    next.set(key, selector);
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
  jsonValue: boolean = false,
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

  if (jsonValue) return { op: 'set', path: key, value: parseJson(text) };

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
      `${key} would be set to a list, map or unsupported value. Use --json-value for a JSON array or object.`,
      undefined,
      { key },
    );
  }
  return { op: 'set', path: key, value };
}

export async function readConfigAssignments(
  options: SetInput,
  rootDir: string = process.cwd(),
): Promise<readonly Assignment[]> {
  const batch = options.fromFile !== undefined || options.stdin;
  if (
    (options.fromFile !== undefined && options.stdin) ||
    (batch &&
      (options.assignments.length || options.jsonValue || options.fromEnv)) ||
    (options.fromEnv && (options.jsonValue || options.literal))
  ) {
    throw new ConfigFileError(
      'invalid-assignment',
      'Choose one input format: key=value assignments (optionally --json-value or --from-env), --from-file, or --stdin. --literal cannot be combined with --from-env.',
    );
  }
  const [path, json] = options.assignments;
  const assignments =
    options.jsonValue && options.assignments.length === 2 && !path.includes('=')
      ? [path + '=' + json]
      : options.assignments;
  const changes = batch
    ? await readJsonBatch(options, rootDir)
    : assignments.map((raw) =>
        parseAssignment(
          raw,
          options.fromEnv === true,
          options.environment ?? process.env,
          options.jsonValue,
        ),
      );
  if (!changes.length)
    throw new ConfigFileError(
      'invalid-assignment',
      'Nothing to set. Pass one or more key=value assignments or a non-empty JSON batch.',
    );
  return changes;
}

async function readJsonBatch(
  options: SetInput,
  rootDir: string,
): Promise<Assignment[]> {
  if (options.stdin && process.stdin.isTTY)
    throw new ConfigFileError(
      'invalid-assignment',
      'Pipe a JSON batch into config set --stdin.',
    );
  let raw: string;
  try {
    raw =
      options.fromFile !== undefined
        ? await readFile(path.resolve(rootDir, options.fromFile), 'utf8')
        : await text(process.stdin);
  } catch {
    throw new ConfigFileError(
      'invalid-assignment',
      'Could not read the JSON batch input.',
    );
  }
  const input = parseJson(raw);
  const entries: unknown[] = isMapping(input)
    ? Object.entries(input).map(([path, value]) => ({ path, value }))
    : Array.isArray(input)
      ? input
      : [];
  return entries.map((entry, index) => {
    if (
      !isMapping(entry) ||
      typeof entry.path !== 'string' ||
      !isConfigPath(entry.path) ||
      !Object.hasOwn(entry, 'value') ||
      Object.keys(entry).length !== 2
    )
      throw new ConfigFileError(
        'invalid-assignment',
        `JSON assignment ${index + 1} must contain a valid dotted path and a value.`,
      );
    return { op: 'set', path: entry.path, value: entry.value };
  });
}

function parseJson(raw: string): ConfigValue {
  let value: ConfigValue;
  try {
    value = JSON.parse(raw, (key, value: ConfigValue) => {
      if (
        ['__proto__', 'constructor', 'prototype'].includes(key) ||
        (typeof value === 'number' && !Number.isFinite(value))
      )
        throw new Error('Unsupported JSON value.');
      return value;
    }) as ConfigValue;
  } catch {
    // Node can include part of the input in its JSON syntax errors.
    throw new ConfigFileError(
      'invalid-assignment',
      'Pass valid JSON, for example config set --json-value \'config.locked=["logging.level"]\', or pipe \'{"logging.level":"debug"}\' to config set --stdin.',
    );
  }
  return value;
}

function containsSensitiveAssignment(
  key: string,
  value: ConfigValue,
  config:
    | (Pick<ConfigSnapshot, 'rules'> &
        Partial<Pick<ConfigSnapshot, 'effective'>>)
    | undefined,
): boolean {
  if (sensitivePath(key, config, isMapping(value) ? value : undefined))
    return true;
  if (Array.isArray(value))
    return value.some((item: ConfigValue) =>
      containsSensitiveAssignment(key, item, config),
    );
  return (
    isMapping(value) &&
    Object.entries(value).some(([part, child]) =>
      containsSensitiveAssignment(key + '.' + part, child, config),
    )
  );
}

export function checkSecretAssignments(
  changes: readonly Assignment[],
  options: SetInput,
  runtime: AppCommandRuntime | undefined,
): void {
  if (options.fromEnv || options.literal) return;
  const environment = options.environment ?? process.env;
  const config = runtime
    ? previewVariantSelectors(
        {
          rules: runtime.config.sectionRules(),
          effective: runtime.config.raw(),
        },
        changes,
      )
    : undefined;
  function matchesVariable(key: string, value: ConfigValue): boolean {
    if (typeof value === 'string')
      return (
        /^[A-Z][A-Z0-9_]{2,}$/u.test(value) &&
        Object.hasOwn(environment, value) &&
        sensitivePath(key, config)
      );
    if (Array.isArray(value))
      return value.some((item: ConfigValue) => matchesVariable(key, item));
    return (
      isMapping(value) &&
      Object.entries(value).some(([part, child]) =>
        matchesVariable(key + '.' + part, child),
      )
    );
  }
  for (const { path, value } of changes) {
    if (!matchesVariable(path, value)) continue;
    const subject =
      typeof value === 'string'
        ? JSON.stringify(value)
        : 'A sensitive value in ' + (runtime?.config.publicPath(path) ?? path);
    throw new ConfigFileError(
      'invalid-assignment',
      subject +
        ' matches an existing environment variable name. Pass --from-env with a key=ENV_NAME assignment to read its value, or pass --literal to store that text.',
    );
  }
}
