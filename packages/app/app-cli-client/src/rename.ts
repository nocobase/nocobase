// Following the name the application serves its CLI under: an administrator renames the command (or its display name) at
// runtime, without a new version, and `<old> update` switches an installation to it. The packaged command stays what
// it is; `<prefix>/brand.json` says what it is called, and links give it the name.
import { lstat, readFile, readlink, symlink, unlink } from 'node:fs/promises';
import path from 'node:path';

import { z } from 'zod';

import type { AppCliBrandOverride } from './brand.ts';
import type { AppCliConfig } from './config.ts';
import {
  BRAND_OVERRIDE_FILENAME,
  launcherOf,
  linkCommand,
  type Installation,
} from './install.ts';
import { UsageError } from './lib/command.ts';
import { writeJsonAtomic } from './lib/files.ts';
import { AppApiError, type ApiClient } from './lib/http.ts';
import { keychainService } from './lib/secrets/index.ts';
import type { SkillsEnvironment } from './skills.ts';

/** The name and brand the server serves the CLI under. */
export interface ServedBrand {
  readonly bin: string;
  readonly displayName: string;
  readonly envPrefix?: string;
}

const InfoSchema = z.object({
  bin: z.unknown(),
  displayName: z.unknown(),
  envPrefix: z.unknown(),
});
const COMMAND_NAME = /^[a-z][a-z0-9-]{0,63}$/u;
const ENV_PREFIX = /^[A-Z][A-Z0-9_]{0,63}$/u;

/**
 * What the server now calls the CLI, when that is not what `config` runs with. Undefined when nothing changed, and when
 * the server does not say: an older one, or one that could not answer, which never fails the update itself.
 */
export async function changedBrand(
  client: ApiClient,
  config: AppCliConfig | undefined,
  log?: (line: string) => void,
): Promise<ServedBrand | undefined> {
  if (config === undefined) return undefined;
  let info: z.infer<typeof InfoSchema>;
  try {
    info = await client.get('/api/agents/cli/info', InfoSchema);
  } catch (error) {
    if (!(error instanceof AppApiError && error.status === 404))
      log?.(
        `Could not check the command's name: ${error instanceof Error ? error.message : String(error)}`,
      );
    return undefined;
  }
  const { bin, displayName, envPrefix } = info;
  if (typeof bin !== 'string' || !COMMAND_NAME.test(bin)) return undefined;
  const brand: ServedBrand = {
    bin,
    displayName:
      typeof displayName === 'string' && displayName.trim() !== ''
        ? displayName.trim()
        : config.displayName,
    ...(typeof envPrefix === 'string' && ENV_PREFIX.test(envPrefix)
      ? { envPrefix }
      : config.envPrefix === undefined
        ? {}
        : { envPrefix: config.envPrefix }),
  };
  return brand.bin === config.bin &&
    brand.displayName === config.displayName &&
    brand.envPrefix === config.envPrefix
    ? undefined
    : brand;
}

/** Where the command link of `name` goes: beside the one the install script made. */
function binLinkOf(
  installation: Installation,
  name: string,
): string | undefined {
  return installation.binLink === undefined
    ? undefined
    : path.join(path.dirname(installation.binLink), name);
}

/** Refuses a new name that is already some other command where the CLI is linked. */
export async function requireFreeCommand(
  installation: Installation,
  name: string,
): Promise<void> {
  const link = binLinkOf(installation, name);
  if (link === undefined) return;
  if ((await lstat(link).catch(() => undefined)) === undefined) return;
  const target = await readlink(link).catch(() => undefined);
  if (target !== launcherOf(installation, name))
    throw new UsageError(
      `This CLI is now called ${name}, but ${link} is another command. Move it away, then run the update again.`,
    );
}

export interface ApplyBrandOptions {
  readonly installation: Installation;
  /** The version the new name starts, `<prefix>/versions/<version>`. */
  readonly versionDir: string;
  /** The packaged command, `bin/<command>` of every version. */
  readonly command: string;
  /** What the CLI ran with so far. */
  readonly config: AppCliConfig;
  readonly brand: ServedBrand;
  readonly log?: (line: string) => void;
}

/**
 * Switches the installation to `brand`. The state directory and the keychain entry stay those of the earlier name, so
 * everyone stays signed in; the earlier command stays linked, so scripts and services that call it keep working.
 */
export async function applyBrand(options: ApplyBrandOptions): Promise<void> {
  const { installation, config, brand } = options;
  await linkCommand(options.versionDir, options.command, brand.bin);
  const link = binLinkOf(installation, brand.bin);
  if (link !== undefined && brand.bin !== config.bin) {
    await unlink(link).catch(() => undefined);
    await symlink(launcherOf(installation, brand.bin), link);
    const file = path.join(installation.prefix, 'install.json');
    const info = JSON.parse(await readFile(file, 'utf8')) as object;
    await writeJsonAtomic(file, { ...info, binLink: link }, 0o644);
  }
  const override: AppCliBrandOverride = {
    ...brand,
    product: config.selfUpdate?.product ?? options.command,
    stateDir: config.stateDir,
    runCredentialsFile: config.runCredentialsFile,
    keychainService: keychainService(config),
    ...(config.homeEnv === undefined ? {} : { homeEnv: config.homeEnv }),
    ...(config.keychainEnv === undefined
      ? {}
      : { keychainEnv: config.keychainEnv }),
  };
  await writeJsonAtomic(
    path.join(installation.prefix, BRAND_OVERRIDE_FILENAME),
    override,
    0o644,
  );
  if (brand.bin === config.bin) {
    options.log?.(`${brand.bin} now shows as ${brand.displayName}.`);
    return;
  }
  options.log?.(
    `Renamed ${config.bin} to ${brand.bin}. You stay signed in${link === undefined ? `; start it with ${launcherOf(installation, brand.bin)}` : `, and ${config.bin} keeps working`}.`,
  );
  if (config.envPrefix !== undefined && brand.envPrefix !== config.envPrefix)
    options.log?.(
      `Its environment variables now start with ${brand.envPrefix}_ instead of ${config.envPrefix}_.`,
    );
}

/** `environment` once the CLI is called `brand.bin`. */
export function brandedSkills(
  environment: SkillsEnvironment,
  brand: ServedBrand,
): SkillsEnvironment {
  const { sourceBin, sourceEnvPrefix, envPrefix, ...rest } = environment;
  const packaged = sourceBin ?? environment.bin;
  const packagedPrefix = sourceEnvPrefix ?? envPrefix;
  return {
    ...rest,
    bin: brand.bin,
    ...(brand.envPrefix === undefined ? {} : { envPrefix: brand.envPrefix }),
    ...(packaged === brand.bin
      ? {}
      : {
          sourceBin: packaged,
          ...(packagedPrefix === undefined
            ? {}
            : { sourceEnvPrefix: packagedPrefix }),
        }),
  };
}
