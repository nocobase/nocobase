// An application's CLI as its `package.json` declares it, under `nocobase.cli`: the JSON a packaged CLI carries in its
// own `package.json` (`nocobase cli build` and `nocobase cli link` of `@nocobase/app-cli` write it), which
// `runAppCliPackage` turns into the `AppCliConfig` it runs with. Only plain data: everything a function would decide
// is derived here, such as `selfUpdate`, which a packaged CLI always has.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  DEFAULT_CLI_CLIENT_ID,
  type AppCliAuth,
  type AppCliConfig,
} from './config.ts';
import { detectInstallation } from './install.ts';
import { runAppCli } from './run.ts';

/** Filename stored in `<prefix>/brand.json` by the install script when runtime branding overrides the packaged manifest. */
export const BRAND_OVERRIDE_FILENAME = 'brand.json';

/** Environment variable naming a JSON file carrying an `AppCliBrandOverride`. */
export const BRAND_OVERRIDE_ENV = 'NOCOBASE_CLI_BRAND_FILE';

const COMMAND_NAME = /^[a-z][a-z0-9-]{0,63}$/u;
const ENV_PREFIX = /^[A-Z][A-Z0-9_]{0,63}$/u;

/** Runtime brand fields written beside an installed CLI (`<prefix>/brand.json`) to decouple command naming from packaging. */
export interface AppCliBrandOverride {
  readonly bin?: string;
  readonly product?: string;
  readonly displayName?: string;
  readonly envPrefix?: string;
  readonly stateDir?: string;
  readonly homeEnv?: string;
  readonly keychainEnv?: string;
  readonly keychainService?: string;
  readonly runCredentialsFile?: string;
}

/** `nocobase.cli` in an application's `package.json`. */
export interface AppCliBrand {
  /** The command, such as `acme`. */
  readonly bin: string;
  /** The product the application serves the tarball as (`DIST_ROUTES.resolve`); `bin` when left out. */
  readonly product?: string;
  /** The packaged CLI's original `bin` before a runtime `brand.json` override. */
  readonly sourceBin?: string;
  /** The packaged CLI's original `envPrefix` before a runtime `brand.json` override. */
  readonly sourceEnvPrefix?: string;
  /** The application's name in messages, such as `Acme`; `bin` when left out. */
  readonly displayName?: string;
  /** The root help's description; the packaged CLI's `description` when left out. */
  readonly description?: string;
  /** The directory under the home directory the CLI keeps its state in; `.<bin>` when left out. */
  readonly stateDir?: string;
  /** An environment variable that moves the state directory, such as `ACME_HOME`. */
  readonly homeEnv?: string;
  /** The prefix of the environment variables that act without signing in, such as `ACME` for `ACME_SERVER`. */
  readonly envPrefix?: string;
  /** An environment variable whose value `off` turns the keychain off, such as `ACME_KEYCHAIN`. */
  readonly keychainEnv?: string;
  /** The keychain service of the person's credential; `<bin>-cli` when left out. */
  readonly keychainService?: string;
  /** Where a runner puts a run's credentials, relative to the run's directory; `<stateDir>/run.json` when left out. */
  readonly runCredentialsFile?: string;
  /** Shown as `<bin> login --server <example>`. */
  readonly exampleServer?: string;
  /** Signing in through the browser: the device authorization client id the server accepts, and its routes. */
  readonly auth?: AppCliAuth;
  /** The command manifest's path below the server's address; `CLI_ROUTES.manifest` when left out. */
  readonly manifestPath?: string;
  /**
   * Skill directories, relative to the application, that the packaged CLI ships in its `skills/` (each a directory with
   * a `SKILL.md`, or a directory of them): the runner gives them to every run whose CLI it is. Read when packaging only.
   */
  readonly skills?: readonly string[];
  /** The packaged CLI's version; the application's when left out. Read when packaging only. */
  readonly version?: string;
}

/** What a packaged CLI is, beside its brand. */
export interface AppCliPackageInfo {
  /** The root of the packaged CLI, `<prefix>/versions/<version>` once the install script installed it. */
  readonly packageRoot: string;
  readonly version: string;
  readonly description?: string;
}

/** The configuration a packaged CLI runs with. */
export function appCliConfigOf(
  brand: AppCliBrand,
  info: AppCliPackageInfo,
): AppCliConfig {
  const stateDir = brand.stateDir ?? `.${brand.bin}`;
  const description = brand.description ?? info.description;
  return {
    bin: brand.bin,
    displayName: brand.displayName ?? brand.bin,
    stateDir,
    runCredentialsFile:
      brand.runCredentialsFile ?? path.posix.join(stateDir, 'run.json'),
    ...(brand.homeEnv === undefined ? {} : { homeEnv: brand.homeEnv }),
    ...(brand.envPrefix === undefined ? {} : { envPrefix: brand.envPrefix }),
    ...(brand.keychainEnv === undefined
      ? {}
      : { keychainEnv: brand.keychainEnv }),
    ...(brand.keychainService === undefined
      ? {}
      : { keychainService: brand.keychainService }),
    ...(brand.exampleServer === undefined
      ? {}
      : { exampleServer: brand.exampleServer }),
    ...(brand.auth === undefined ? {} : { auth: brand.auth }),
    ...(brand.manifestPath === undefined
      ? {}
      : { manifestPath: brand.manifestPath }),
    ...(description === undefined ? {} : { description }),
    version: info.version,
    selfUpdate: {
      packageRoot: info.packageRoot,
      product: brand.product ?? brand.bin,
      ...(brand.sourceBin && brand.sourceBin !== brand.bin
        ? {
            sourceBin: brand.sourceBin,
            ...(brand.sourceEnvPrefix
              ? { sourceEnvPrefix: brand.sourceEnvPrefix }
              : {}),
          }
        : {}),
    },
  };
}

interface PackagedManifest {
  version?: unknown;
  description?: unknown;
  nocobase?: { cli?: unknown };
}

function safeRelativePath(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined;
  if (path.isAbsolute(value) || value.split(/[\\/]/u).includes('..'))
    return undefined;
  return value;
}

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function brandOverridePath(packageRoot: string): string | undefined {
  const fromEnv = process.env[BRAND_OVERRIDE_ENV]?.trim();
  if (fromEnv) return fromEnv;
  const installation = detectInstallation(packageRoot);
  if (!installation) return undefined;
  const candidate = path.join(installation.prefix, BRAND_OVERRIDE_FILENAME);
  return existsSync(candidate) ? candidate : undefined;
}

function readBrandOverride(file: string): AppCliBrandOverride | undefined {
  if (!existsSync(file)) return undefined;
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8')) as Record<
      string,
      unknown
    >;
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
      return undefined;
    const bin =
      typeof raw['bin'] === 'string' && COMMAND_NAME.test(raw['bin'])
        ? raw['bin']
        : undefined;
    const product =
      typeof raw['product'] === 'string' && COMMAND_NAME.test(raw['product'])
        ? raw['product']
        : undefined;
    const displayName = nonEmptyString(raw['displayName']);
    const envPrefix =
      typeof raw['envPrefix'] === 'string' && ENV_PREFIX.test(raw['envPrefix'])
        ? raw['envPrefix']
        : undefined;
    const stateDir = safeRelativePath(raw['stateDir']);
    const homeEnv = nonEmptyString(raw['homeEnv']);
    const keychainEnv = nonEmptyString(raw['keychainEnv']);
    const keychainService = nonEmptyString(raw['keychainService']);
    const runCredentialsFile = safeRelativePath(raw['runCredentialsFile']);
    return {
      ...(bin ? { bin } : {}),
      ...(product ? { product } : {}),
      ...(displayName ? { displayName } : {}),
      ...(envPrefix ? { envPrefix } : {}),
      ...(stateDir ? { stateDir } : {}),
      ...(homeEnv ? { homeEnv } : {}),
      ...(keychainEnv ? { keychainEnv } : {}),
      ...(keychainService ? { keychainService } : {}),
      ...(runCredentialsFile ? { runCredentialsFile } : {}),
    };
  } catch {
    return undefined;
  }
}

/** Merges a runtime `brand.json` override onto the packaged `nocobase.cli` brand. */
export function applyBrandOverride(
  base: AppCliBrand,
  override: AppCliBrandOverride | undefined,
): AppCliBrand {
  if (!override) return base;
  const nextBin = override.bin ?? base.bin;
  const renamed = nextBin !== base.bin;
  const product = override.product ?? base.product ?? base.bin;
  const nextEnvPrefix =
    override.envPrefix ??
    (renamed ? nextBin.toUpperCase().replaceAll('-', '_') : base.envPrefix);
  const nextDisplayName = override.displayName ?? base.displayName;
  if (!renamed) {
    return {
      ...base,
      ...(override.product ? { product } : {}),
      ...(nextDisplayName ? { displayName: nextDisplayName } : {}),
      ...(override.envPrefix ? { envPrefix: override.envPrefix } : {}),
      ...(override.stateDir ? { stateDir: override.stateDir } : {}),
      ...(override.homeEnv ? { homeEnv: override.homeEnv } : {}),
      ...(override.keychainEnv ? { keychainEnv: override.keychainEnv } : {}),
      ...(override.keychainService
        ? { keychainService: override.keychainService }
        : {}),
      ...(override.runCredentialsFile
        ? { runCredentialsFile: override.runCredentialsFile }
        : {}),
    };
  }
  const sourceEnvPrefix =
    base.envPrefix ?? base.bin.toUpperCase().replaceAll('-', '_');
  return {
    bin: nextBin,
    product,
    sourceBin: base.bin,
    sourceEnvPrefix,
    ...(nextDisplayName ? { displayName: nextDisplayName } : {}),
    ...(base.description ? { description: base.description } : {}),
    ...(nextEnvPrefix ? { envPrefix: nextEnvPrefix } : {}),
    ...(override.stateDir ? { stateDir: override.stateDir } : {}),
    ...(override.homeEnv ? { homeEnv: override.homeEnv } : {}),
    ...(override.keychainEnv ? { keychainEnv: override.keychainEnv } : {}),
    ...(override.keychainService
      ? { keychainService: override.keychainService }
      : {}),
    ...(override.runCredentialsFile
      ? { runCredentialsFile: override.runCredentialsFile }
      : {}),
    ...(base.exampleServer ? { exampleServer: base.exampleServer } : {}),
    auth: {
      ...(base.auth ?? {}),
      clientId: DEFAULT_CLI_CLIENT_ID,
    },
    ...(base.manifestPath ? { manifestPath: base.manifestPath } : {}),
  };
}

/** The brand and package information of the packaged CLI at `packageRoot`, merging any sibling `<prefix>/brand.json`. */
export function readAppCliPackage(packageRoot: string): {
  brand: AppCliBrand;
  info: AppCliPackageInfo;
} {
  const manifest = JSON.parse(
    readFileSync(path.join(packageRoot, 'package.json'), 'utf8'),
  ) as PackagedManifest;
  const baseBrand = manifest.nocobase?.cli as AppCliBrand | undefined;
  if (
    baseBrand === undefined ||
    typeof baseBrand !== 'object' ||
    typeof baseBrand.bin !== 'string'
  )
    throw new Error(
      `${path.join(packageRoot, 'package.json')} names no CLI under nocobase.cli.`,
    );
  const overrideFile = brandOverridePath(packageRoot);
  const brand = applyBrandOverride(
    baseBrand,
    overrideFile ? readBrandOverride(overrideFile) : undefined,
  );
  return {
    brand,
    info: {
      packageRoot,
      version:
        typeof manifest.version === 'string' ? manifest.version : '0.0.0',
      ...(typeof manifest.description === 'string'
        ? { description: manifest.description }
        : {}),
    },
  };
}

/** Runs the packaged CLI at `packageRoot`: the entry `nocobase cli build` and `nocobase cli link` generate. */
export async function runAppCliPackage(
  packageRoot: string,
  argv: string[] = process.argv.slice(2),
): Promise<void> {
  const { brand, info } = readAppCliPackage(packageRoot);
  await runAppCli(appCliConfigOf(brand, info), argv);
}
