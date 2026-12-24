/**
 * The `approvals` configuration (`docs/approval/spec/versioning.md` sections 2, 3 and 7): whether the approvals
 * directory is imported at startup, whether agents may write drafts, where the approvals directory is, and which
 * environment file supplies its people (env.md section 6). Drafts always live in the database, and imported versions
 * wait for an administrator to activate them.
 * Each item may also come from an environment variable, which wins over `config.yml`.
 */
import { readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

import {
  defineAppConfig,
  envString,
  type AppConfigFactory,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';

import type { ApprovalEnvironment } from '../../shared/management-views.js';
import type { ApprovalsConfigExtension } from '../spi.js';

/**
 * Whether the application runs in development. `NODE_ENV=development` says so; an unset `NODE_ENV` does too in a source
 * checkout, because `pnpm dev` sets none while `pnpm start`, the Dockerfile and the pm2 file set `production`. A built
 * deployment, whose `package.json` carries `nocobase.buildTarget`, never counts as development without being told.
 */
export function isDevelopment(
  nodeEnv: string | undefined,
  rootDir: string,
): boolean {
  if (nodeEnv !== undefined) return nodeEnv === 'development';
  try {
    const manifest = JSON.parse(
      readFileSync(path.join(rootDir, 'package.json'), 'utf8'),
    ) as { nocobase?: { buildTarget?: unknown } };
    return manifest.nocobase?.buildTarget === undefined;
  } catch {
    return false;
  }
}

/** @deprecated Both values import changed deliveries. Retained for environment mode reporting. */
export type ImportScope = 'all' | 'new';

/** What an application may write under `approvals` in `config.yml`. */
export interface ApprovalsConfigInput {
  /** Removed: drafts always live in the database. Still read, to say so. */
  readonly draft?: unknown;
  readonly [key: string]: unknown;
  readonly import?: {
    readonly enabled?: unknown;
    /** Removed: imports always wait for an administrator to activate them. Still read, to say so. */
    readonly activate?: unknown;
    readonly only?: unknown;
  };
  /** Removed: permissions decide who may change definitions. Still read, to say so. */
  readonly editable?: unknown;
  /** Removed with `draft: fs`. Still read, to say so. */
  readonly activateOnSave?: unknown;
  readonly dir?: unknown;
  readonly overdueAfterHours?: unknown;
}

/** The resolved configuration. */
export interface ApprovalsConfig {
  readonly mode: ApprovalEnvironment['mode'];
  readonly import: {
    readonly enabled: boolean;
    /**
     * @deprecated Affects the reported mode only. Startup checks all approvals for changes.
     */
    readonly only: ImportScope;
  };
  /** Whether an agent may create approvals and write drafts. */
  readonly agent: boolean;
  /** Model steps available to a native approval conversation per turn. */
  readonly agentMaxSteps: number;
  /** The approvals directory, absolute. */
  readonly dir: string;
  /** How many hours a task may wait for its assignee before the approval center marks it overdue. */
  readonly overdueAfterHours: number;
  readonly env: {
    /** `prod` reads `env.prod.json`; unset reads `env.json`. */
    readonly file: string | undefined;
  };
  readonly ui: {
    /**
     * The npm packages step pages may import besides what the application shares (package.md 6.3): compiled into each
     * page that imports them, resolved from `rootDir`, where the application installs them in its `dependencies`.
     */
    readonly packages: readonly string[];
    /** The application root the packages resolve from. */
    readonly rootDir: string;
  };
}

/** One thing the startup check found. `error` stops the application; the others are logged. */
export interface ApprovalsConfigProblem {
  readonly level: 'error' | 'warning' | 'notice';
  readonly code:
    | 'INVALID_VALUE'
    | 'INEFFECTIVE'
    | 'REMOVED'
    | 'DIR_MISSING'
    | 'PACKAGE_MISSING'
    | 'FEATURE_UNAVAILABLE';
  /** The configuration item, as `approvals.<path>`. */
  readonly field: string;
  readonly message: string;
}

export interface DefineApprovalsConfigOptions {
  readonly extensions?: readonly ApprovalsConfigExtension[];
}

export interface ResolveApprovalsConfigOptions {
  /** The `approvals` section of the application's configuration. */
  readonly input: ApprovalsConfigInput | undefined;
  /** The environment variables; defaults to none. */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /**
   * The application's NODE_ENV: development (`development`, or unset in a source checkout, `isDevelopment`) reports the
   * `development` mode.
   */
  readonly nodeEnv?: string;
  /** The application root, which a relative `dir` resolves against. */
  readonly rootDir: string;
  /**
   * Where `ui.packages` resolve from; defaults to `rootDir`. The application passes the directory holding its deployed
   * server code, which an embedded deployment keeps in `dist/` beside the packages it ships, below `rootDir`.
   */
  readonly packagesDir?: string;
  /** The application's database directory: the approvals directory sits beside it, in `dist/` for a dist deployment. */
  readonly databaseDir: string;
  /** Explicitly composed config extensions (e.g., `approvalsProConfigExtension`). */
  readonly extensions?: readonly ApprovalsConfigExtension[];
}

export interface ResolvedApprovalsConfig {
  readonly config: ApprovalsConfig;
  readonly problems: readonly ApprovalsConfigProblem[];
}

const ENV = {
  draft: 'APPROVALS_DRAFT',
  importEnabled: 'APPROVALS_IMPORT',
  importActivate: 'APPROVALS_IMPORT_ACTIVATE',
  editable: 'APPROVALS_EDITABLE',
  importOnly: 'APPROVALS_IMPORT_ONLY',
  dir: 'APPROVALS_DIR',
  overdueAfterHours: 'APPROVALS_OVERDUE_AFTER_HOURS',
  activateOnSave: 'APPROVALS_ACTIVATE_ON_SAVE',
} as const;

export function approvalVariable(
  name: string,
  path: string,
  type: 'string' | 'boolean' | 'integer' | 'strings',
  description: string,
  parse: (value: string) => unknown = fromEnv,
): EnvironmentMapping {
  return {
    ...envString(path, { description, required: false }),
    type,
    parse: ((value: string) =>
      value.trim() === ''
        ? { [EMPTY_VARIABLE]: name }
        : parse(value)) as EnvironmentMapping['parse'],
  };
}

/**
 * Declares the `approvals` section of `config.yml` for the application's `defaultAppConfigs`, so `config check` and
 * `config set` know it and `config variables` lists its environment variables. Defaults stay empty: the plugin resolves
 * them at startup (`resolveApprovalsConfig`), because some depend on whether the application runs in development, and
 * it reads the same environment variables itself, so an application without the factory behaves the same.
 */
export function defineApprovalsConfig(
  options?: DefineApprovalsConfigOptions,
): AppConfigFactory<ApprovalsConfigInput> {
  const extensions = options?.extensions ?? [];
  const env = approvalVariable;
  return defineAppConfig<ApprovalsConfigInput>({
    defaults: {},
    // `config set` and `config check` refuse what would stop the application from starting.
    validate: (value, context) => {
      const { problems } = resolveApprovalsConfig({
        input: value,
        nodeEnv: 'production',
        rootDir: '/',
        databaseDir: '/database',
        extensions: options?.extensions,
      });
      for (const problem of problems) {
        const field = problem.field.replace(/^approvals\./, '');
        if (problem.level === 'error') context.error(field, problem.message);
        else if (problem.level === 'warning')
          context.warning(field, problem.message);
      }
    },
    fields: {
      ...Object.fromEntries(
        extensions.flatMap((ext) => Object.entries(ext.fields)),
      ),
      'import.enabled': {
        type: 'boolean',
        description:
          'Import new versions from the approvals directory at startup.',
      },
      'import.only': {
        type: 'string',
        enum: ['all', 'new'],
        description:
          'Deprecated. Both all and new check all approvals for changed deliveries.',
      },
      dir: {
        type: 'string',
        description:
          'The approvals directory, relative to the application root.',
      },
      overdueAfterHours: {
        type: 'number',
        description:
          'Hours a task may wait before the approval center marks it overdue. Defaults to 72.',
      },
    },
    env: {
      ...Object.fromEntries(
        extensions.flatMap((ext) => Object.entries(ext.env ?? {})),
      ),
      [ENV.importEnabled]: env(
        ENV.importEnabled,
        'import.enabled',
        'boolean',
        'Import the approvals directory at startup (true or false).',
      ),
      [ENV.importOnly]: env(
        ENV.importOnly,
        'import.only',
        'string',
        'Deprecated. Neither value limits startup imports.',
      ),
      [ENV.dir]: env(
        ENV.dir,
        'dir',
        'string',
        'The approvals directory, relative to the application root.',
      ),
      [ENV.overdueAfterHours]: env(
        ENV.overdueAfterHours,
        'overdueAfterHours',
        'integer',
        'Hours a task may wait before it counts as overdue.',
        (value) => (/^\d+$/.test(value.trim()) ? Number(value) : value),
      ),
    },
  });
}

/** Three days: a task that has waited longer is marked overdue unless the application says otherwise. */
export const DEFAULT_OVERDUE_AFTER_HOURS = 72;

/** The packages every page may import without configuration: compiled into the pages that use them. */
export const DEFAULT_UI_PACKAGES: readonly string[] = ['lucide-react'];

/** A copy of `input` without empty-variable markers, each reported to `report`. */
function withoutEmptyVariables(
  input: ApprovalsConfigInput,
  fields: readonly string[],
  report: (name: string, field: string) => void,
): ApprovalsConfigInput {
  let result: Record<string, unknown> = input;
  for (const field of fields) {
    const [head, leaf] = field.split('.') as [string, string | undefined];
    const parent = leaf ? result[head] : result;
    if (!parent || typeof parent !== 'object') continue;
    const name = emptyVariableOf(
      (parent as Record<string, unknown>)[leaf ?? head],
    );
    if (!name) continue;
    report(name, field);
    if (leaf) {
      const { [leaf]: _, ...rest } = parent as Record<string, unknown>;
      result = { ...result, [head]: rest };
    } else {
      const { [head]: _, ...rest } = result;
      result = rest;
    }
  }
  return result;
}

/** The environment file an `env.file` value names. */
export function envFileName(file: string | undefined): string {
  return file === undefined ? 'env.json' : `env.${file}.json`;
}

function fromEnv(value: string | undefined): string | boolean | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  const text = value.trim();
  if (text === 'true') return true;
  if (text === 'false') return false;
  return text;
}

/**
 * An approvals variable that is set but empty or blank is refused, at startup and in `config check` and `config set`
 * alike: once the section is registered it would replace the value in config.yml, and taking the default instead
 * could quietly select another people file or turn the import back on.
 */
const EMPTY_VARIABLE = 'emptyVariable';

/** The variable an empty-variable marker names, or `undefined` for any other value. */
function emptyVariableOf(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const keys = Object.keys(value);
  const name = (value as Record<string, unknown>)[EMPTY_VARIABLE];
  return keys.length === 1 && typeof name === 'string' ? name : undefined;
}

function emptyVariableMessage(name: string, path: string): string {
  return `${name} is set but empty. Remove it to use approvals.${path} from config.yml, or give it a value.`;
}

/**
 * Resolves the configuration and lists what does not take effect. It reads no file: `checkApprovalsDirectory` checks
 * the directory.
 */
export function resolveApprovalsConfig(
  options: ResolveApprovalsConfigOptions,
): ResolvedApprovalsConfig {
  const env = options.env ?? {};
  const problems: ApprovalsConfigProblem[] = [];
  const reported = new Set<string>();
  const emptyVariable = (name: string, field: string): void => {
    if (reported.has(field)) return;
    reported.add(field);
    problems.push({
      level: 'error',
      code: 'INVALID_VALUE',
      field: `approvals.${field}`,
      message: emptyVariableMessage(name, field),
    });
  };
  // A registered section holds a marker where an empty variable replaced an item: refuse it and resolve without it.
  const extensions = options.extensions ?? [];
  const mappings = extensions.flatMap((ext) => Object.entries(ext.env ?? {}));
  const input = withoutEmptyVariables(
    options.input ?? {},
    [
      'import.enabled',
      'import.only',
      'dir',
      'overdueAfterHours',
      ...mappings.map(([, mapping]) => mapping.path),
    ],
    emptyVariable,
  );
  const invalid = (field: string, expected: string): void => {
    problems.push({
      level: 'error',
      code: 'INVALID_VALUE',
      field: `approvals.${field}`,
      message: `approvals.${field} must be ${expected}.`,
    });
  };

  const blank = (envName: string): boolean => {
    const value = env[envName];
    return value !== undefined && value.trim() === '';
  };
  for (const [envName, field] of [
    [ENV.importEnabled, 'import.enabled'],
    [ENV.importOnly, 'import.only'],
    [ENV.dir, 'dir'],
    [ENV.overdueAfterHours, 'overdueAfterHours'],
    ...mappings.map(([name, mapping]) => [name, mapping.path] as const),
  ] as const)
    if (blank(envName)) emptyVariable(envName, field);
  const pick = (
    envName: string,
    raw: unknown,
  ): { readonly value: unknown; readonly set: boolean } => {
    // An empty variable is refused; the value from config.yml is kept meanwhile.
    if (blank(envName))
      return { value: raw, set: raw !== undefined && raw !== null };
    const envValue = fromEnv(env[envName]);
    if (envValue !== undefined) return { value: envValue, set: true };
    return { value: raw, set: raw !== undefined && raw !== null };
  };
  const oneOf = <T extends string>(
    field: string,
    picked: { readonly value: unknown; readonly set: boolean },
    values: readonly T[],
    fallback: T,
  ): T => {
    if (!picked.set) return fallback;
    if (values.includes(picked.value as T)) return picked.value as T;
    invalid(field, values.map((v) => `"${v}"`).join(' or '));
    return fallback;
  };
  const bool = (
    field: string,
    picked: { readonly value: unknown; readonly set: boolean },
    fallback: boolean,
  ): boolean => {
    if (!picked.set) return fallback;
    if (typeof picked.value === 'boolean') return picked.value;
    invalid(field, 'true or false');
    return fallback;
  };

  const importInput =
    input.import && typeof input.import === 'object' ? input.import : {};
  if (
    input.import !== undefined &&
    input.import !== null &&
    typeof input.import !== 'object'
  )
    invalid('import', 'an object');

  const draftPicked = pick(ENV.draft, input.draft);
  const enabledPicked = pick(ENV.importEnabled, importInput.enabled);
  const activatePicked = pick(ENV.importActivate, importInput.activate);
  const onlyPicked = pick(ENV.importOnly, importInput.only);
  const dirPicked = pick(ENV.dir, input.dir);
  const activateOnSavePicked = pick(ENV.activateOnSave, input.activateOnSave);
  const editablePicked = pick(ENV.editable, input.editable);
  const unavailable = (field: string): void => {
    problems.push({
      level: 'error',
      code: 'FEATURE_UNAVAILABLE',
      field: `approvals.${field}`,
      message: `The installed plugins do not provide "approvals.${field}".`,
    });
  };

  const development = isDevelopment(options.nodeEnv, options.rootDir);
  const supported = new Set([
    'draft',
    'activateOnSave',
    'editable',
    'import',
    'dir',
    'overdueAfterHours',
    ...extensions.flatMap((ext) =>
      Object.keys(ext.fields).map((key) => key.split('.')[0]),
    ),
  ]);
  for (const [name, value] of Object.entries(input)) {
    if (supported.has(name) || value == null || value === false) continue;
    if (typeof value === 'object' && !Array.isArray(value)) {
      for (const key of Object.keys(value)) unavailable(name + '.' + key);
    } else unavailable(name);
  }
  const extra: Partial<ApprovalsConfig> = {};
  for (const extension of extensions)
    Object.assign(
      extra,
      extension.resolve({
        input,
        env,
        development,
        rootDir: options.rootDir,
        problems,
        invalid,
        pick,
        bool,
        blank,
      }),
    );
  const enabled = bool('import.enabled', enabledPicked, true);
  const only = oneOf<ImportScope>(
    'import.only',
    onlyPicked,
    ['all', 'new'],
    development ? 'new' : 'all',
  );
  const removed = (
    field: string,
    envName: string,
    picked: { readonly set: boolean },
    reason: string,
  ): void => {
    if (!picked.set) return;
    problems.push({
      level: 'warning',
      code: 'REMOVED',
      field: `approvals.${field}`,
      message: `approvals.${field} (${envName}) is no longer supported and is ignored: ${reason}. Remove it.`,
    });
  };
  const inDatabase = 'drafts always live in the database';
  removed('draft', ENV.draft, draftPicked, inDatabase);
  removed(
    'activateOnSave',
    ENV.activateOnSave,
    activateOnSavePicked,
    inDatabase,
  );
  removed(
    'editable',
    ENV.editable,
    editablePicked,
    'imports and online editing coexist, and the flows/manage permission decides who may change definitions',
  );
  removed(
    'import.activate',
    ENV.importActivate,
    activatePicked,
    'an imported version waits until an administrator chooses Use this version',
  );

  let dir = path.join(path.dirname(options.databaseDir), 'approvals');
  if (dirPicked.set) {
    if (typeof dirPicked.value === 'string' && dirPicked.value.trim() !== '')
      dir = path.resolve(options.rootDir, dirPicked.value.trim());
    else invalid('dir', 'a path');
  }

  let overdueAfterHours = DEFAULT_OVERDUE_AFTER_HOURS;
  const overduePicked = pick(ENV.overdueAfterHours, input.overdueAfterHours);
  if (overduePicked.set) {
    const hours =
      typeof overduePicked.value === 'string'
        ? Number(overduePicked.value)
        : overduePicked.value;
    // Ten years, so the cutoff stays a date every database stores.
    if (Number.isInteger(hours) && Number(hours) > 0 && Number(hours) <= 87_600)
      overdueAfterHours = Number(hours);
    else invalid('overdueAfterHours', 'a whole number from 1 to 87600');
  }

  const ineffective = (field: string, reason: string): void => {
    problems.push({
      level: 'notice',
      code: 'INEFFECTIVE',
      field: `approvals.${field}`,
      message: `approvals.${field} does not take effect: ${reason}.`,
    });
  };
  if (!enabled && onlyPicked.set)
    ineffective('import.only', 'import is off (import.enabled: false)');

  return {
    config: {
      mode: !enabled
        ? 'online'
        : only === 'all'
          ? 'mixed'
          : development
            ? 'development'
            : 'online',
      import: { enabled, only },
      agent: false,
      agentMaxSteps: 48,
      dir,
      overdueAfterHours,
      env: { file: undefined },
      ...extra,
      ui: {
        packages: extra.ui?.packages ?? DEFAULT_UI_PACKAGES,
        rootDir: options.packagesDir ?? options.rootDir,
      },
    },
    problems,
  };
}

/** The directory and version of `name` as Node.js would find it from `from`; undefined when it is not installed. */
export async function findPackage(
  from: string,
  name: string,
): Promise<{ readonly dir: string; readonly version: string } | undefined> {
  for (let dir = path.resolve(from); ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', ...name.split('/'));
    const manifest = await readFile(
      path.join(candidate, 'package.json'),
      'utf8',
    ).then(
      (text) => JSON.parse(text) as { version?: unknown },
      () => undefined,
    );
    if (manifest)
      return {
        dir: candidate,
        version:
          typeof manifest.version === 'string' ? manifest.version : '0.0.0',
      };
    if (path.dirname(dir) === dir) return undefined;
  }
}

/**
 * The startup check on `ui.packages`: each one must be installed where the application resolves it, or pages that
 * import it do not compile. A missing one is a warning rather than an error, as only those pages fall back to the
 * default form.
 */
export async function checkUiPackages(
  config: ApprovalsConfig,
): Promise<readonly ApprovalsConfigProblem[]> {
  const problems: ApprovalsConfigProblem[] = [];
  for (const name of config.ui.packages) {
    if (DEFAULT_UI_PACKAGES.includes(name)) continue;
    if (!(await findPackage(config.ui.rootDir, name)))
      problems.push({
        level: 'warning',
        code: 'PACKAGE_MISSING',
        field: 'approvals.ui.packages',
        message: `approvals.ui.packages: ${name} is not installed in the application; pages that import it fall back to the default form. Run pnpm add ${name} in the application.`,
      });
  }
  return problems;
}

/**
 * The startup check on the approvals directory (versioning.md section 7): with import on, a missing directory is only
 * noted, as an application without approvals is valid.
 */
export async function checkApprovalsDirectory(
  config: ApprovalsConfig,
): Promise<readonly ApprovalsConfigProblem[]> {
  if (!config.import.enabled) return [];
  const isDirectory = await stat(config.dir).then(
    (info) => info.isDirectory(),
    () => false,
  );
  if (isDirectory) return [];
  return [
    {
      level: 'notice',
      code: 'DIR_MISSING',
      field: 'approvals.dir',
      message: `The approvals directory ${config.dir} does not exist; nothing is imported at startup.`,
    },
  ];
}
