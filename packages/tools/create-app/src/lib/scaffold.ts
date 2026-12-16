import {
  cp,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

/**
 * pnpm version a generated app pins.
 *
 * The exact version matters: `packageManager` only accepts one, and a range like `pnpm@11` is silently ignored rather
 * than rejected, leaving the project on whatever pnpm the machine already had. It must stay on pnpm 11 or newer,
 * because `allowBuilds` — which lets the database driver compile its native addon — did not exist before then.
 * Version 11.28.5 fixes lockfile tarball URL validation (GHSA-vhr2-359g-qgjm) and retains the remote tarball
 * integrity support required by SheetJS.
 */
export const REQUIRED_PACKAGE_MANAGER = 'pnpm@11.28.5';

async function isEmptyDirectory(directory: string): Promise<boolean> {
  try {
    const entries = await readdir(directory);
    return entries.length === 0;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return true;
    }

    throw error;
  }
}

export async function assertTargetIsUsable(directory: string): Promise<void> {
  if (!(await isEmptyDirectory(directory))) {
    throw new Error(
      `The directory "${directory}" already exists and is not empty. Choose another name, or remove it first.`,
    );
  }
}

/**
 * How a generated project ignores `.agents/`: `nocobase skills sync` writes `skills/` and its ownership file there, while
 * `rules/` holds guidance the application owns and commits. Order matters, see `normalizeAgentsEntries`.
 */
const AGENTS_GITIGNORE_ENTRIES = ['/.agents/*', '!/.agents/rules/'] as const;

/**
 * Lines that ignore the whole `.agents/` directory, as templates and fallbacks wrote before `rules/` was committed.
 * Left in place they would exclude the directory itself and make the `rules/` negation unreachable.
 */
const LEGACY_AGENTS_GITIGNORE_ENTRIES = new Set(['/.agents/', '.agents/']);

/**
 * The minimum a generated project must ignore. `config.yml` carries the `secrets.keys` that `config init` generates
 * and `.env` carries local settings, so committing either would publish local configuration; the rest are build
 * output and local state.
 */
const FALLBACK_GITIGNORE = [
  'node_modules/',
  'dist/',
  'coverage/',
  '',
  '# Local configuration, including the generated secrets key.',
  '/config.yml',
  '/config.toml',
  '/.env',
  '/.env.local',
  '',
  '# Local application state.',
  '/storage/',
  '/database.sqlite',
  '/database.sqlite-journal',
  '/database.sqlite-wal',
  '/database.sqlite-shm',
  // Written by `pnpm nocobase collections generate`: a cache of what this machine's database resolves every Collection
  // to, for every connection, regenerated rather than committed. Hand-written metadata lives in
  // `database/<connection>/metadata/` instead, so the whole collections directory can be ignored.
  '/database/*/collections/',
  // Everything under `.agents/` is generated except `rules/`, the application's own agent guidance that `AGENTS.md`
  // links to. Git cannot re-include a path whose parent directory is excluded, so the directory's contents are ignored
  // with `/*` rather than the directory itself, and the negation has to come after that line.
  ...AGENTS_GITIGNORE_ENTRIES,
  '/.claude/skills/',
  '/.agent-annotations/',
  '*.log',
  '',
].join('\n');

/**
 * Entries added even to a `.gitignore` the template shipped itself.
 *
 * These cover generated files shared by applications, including those written by the CLI and by agent workflows.
 */
const REQUIRED_GITIGNORE_ENTRIES = [
  '/.env',
  ...AGENTS_GITIGNORE_ENTRIES,
  '/.claude/skills/',
  '/.agent-annotations/',
  '/output/screenshots/',
] as const;

/**
 * Ensures the generated project has a `.gitignore`.
 *
 * npm refuses to publish a file by that name, so templates ship it as `.npmignore` or `gitignore` and it has to be
 * renamed on the way out. A template may ship neither — the published `@nocobase/app-template-default` currently does
 * not — and in that case a fallback is written rather than leaving the project with no ignore rules at all, which
 * would put `node_modules` and the secret-bearing `config.yml` on the first commit.
 */
async function restoreGitignore(directory: string): Promise<void> {
  const target = path.join(directory, '.gitignore');
  let restored = false;

  for (const candidate of ['gitignore', '.npmignore']) {
    try {
      await rename(path.join(directory, candidate), target);
      restored = true;
      break;
    } catch {
      // Try the next candidate.
    }
  }

  if (!restored) {
    // `wx` leaves an existing file alone, so a template that ships a real `.gitignore` keeps it.
    try {
      await writeFile(target, FALLBACK_GITIGNORE, {
        encoding: 'utf8',
        flag: 'wx',
      });
    } catch {
      // The file already exists, which is the outcome this function is for.
    }
  }

  const contents = await readFile(target, 'utf8');
  const normalized = normalizeGitignore(contents);
  if (normalized !== contents) {
    await writeFile(target, normalized, 'utf8');
  }
}

/**
 * Rewrites the `.agents/` entries so that `rules/` is committed while the rest of the directory stays ignored.
 *
 * A legacy line ignoring the whole directory is replaced in place by the two current lines rather than left beside
 * them, because git never looks inside an excluded directory and the negation would match nothing. A negation that
 * precedes `/.agents/*` is moved after it, since the later of two matching lines wins; when `/.agents/*` is absent the
 * negation is dropped here and appended together with it.
 */
function normalizeAgentsEntries(lines: string[]): string[] {
  const [ignoreAll, keepRules] = AGENTS_GITIGNORE_ENTRIES;
  const result: string[] = [];
  let replacedLegacy = false;

  for (const line of lines) {
    if (LEGACY_AGENTS_GITIGNORE_ENTRIES.has(line)) {
      if (!replacedLegacy && !lines.includes(ignoreAll)) {
        result.push(ignoreAll, keepRules);
      }
      replacedLegacy = true;
      continue;
    }
    result.push(line);
  }

  // Keep the first negation that follows `/.agents/*`, drop every other one, and insert it when none follows.
  const ignoreIndex = result.indexOf(ignoreAll);
  const keptIndex =
    ignoreIndex === -1 ? -1 : result.indexOf(keepRules, ignoreIndex);
  const reordered = result.filter(
    (line, index) => line !== keepRules || index === keptIndex,
  );

  if (ignoreIndex !== -1 && keptIndex === -1) {
    reordered.splice(reordered.indexOf(ignoreAll) + 1, 0, keepRules);
  }

  return reordered;
}

/**
 * Brings an existing `.gitignore` up to what a generated project needs: the `.agents/` entries in their current form,
 * then any required entry still missing, appended under a comment. Applying it to its own output changes nothing.
 */
export function normalizeGitignore(contents: string): string {
  const eol = contents.includes('\r\n') ? '\r\n' : '\n';
  const original = contents.split(/\r?\n/u);
  const lines = normalizeAgentsEntries(original);
  let normalized =
    lines.length === original.length &&
    lines.every((line, index) => line === original[index])
      ? contents
      : lines.join(eol);

  const missing = REQUIRED_GITIGNORE_ENTRIES.filter(
    (entry) => !lines.includes(entry),
  );
  if (missing.length > 0) {
    const separator = normalized === '' || normalized.endsWith('\n') ? '' : eol;
    normalized = `${normalized}${separator}${eol}# Written when this project was generated.${eol}${missing.join(eol)}${eol}`;
  }

  return normalized;
}

/**
 * Source files carrying the template's own package name, which has to become the application's.
 *
 * The name is not decoration in any of these: `client/runtime.ts` declares the `packageName` that becomes the
 * application's i18n namespace on the browser side, while the server derives the same namespace from `package.json`.
 * Left unrewritten the two disagree, so `APP_NS` resolves to a different namespace in each half of the application.
 *
 * `server/providers/app-example.ts` names a service token, and a token's identity is its name.
 *
 * Documentation is deliberately absent. Where it names a template package, it refers to the upstream template, which
 * stays correct and would be made wrong by rewriting it.
 */
const PACKAGE_NAME_SOURCES = [
  'client/runtime.ts',
  'client/service-provider.ts',
  'server/providers/app-example.ts',
] as const;

/**
 * Replaces the template's package name with the application's in the few sources that embed it.
 *
 * A missing file is skipped rather than treated as an error: the list covers every template, and none is
 * required to keep a file another has.
 */
async function rewritePackageName(
  directory: string,
  templateName: string,
  appName: string,
): Promise<void> {
  if (templateName === '' || templateName === appName) {
    return;
  }

  await Promise.all(
    PACKAGE_NAME_SOURCES.map(async (relative) => {
      const target = path.join(directory, relative);
      let contents: string;

      try {
        contents = await readFile(target, 'utf8');
      } catch {
        return;
      }

      const rewritten = contents.split(templateName).join(appName);

      if (rewritten !== contents) {
        await writeFile(target, rewritten, 'utf8');
      }
    }),
  );
}

export interface ScaffoldOptions {
  templateDirectory: string;
  targetDirectory: string;
  name: string;
  /** Extra files to write once the template is in place, keyed by path relative to the target. */
  extraFiles?: Record<string, string>;
}

/**
 * Copies an extracted template into its final location and rewrites what identifies it as the template.
 *
 * The manifest name and display name become the app's, the publish metadata is dropped so a generated app is not
 * pointed at the template's own release, and the few sources that embed the template's package name are rewritten —
 * see `PACKAGE_NAME_SOURCES` for why each one matters. Everything else is kept as packed, including the version,
 * which leaves a record of the template version the app came from, and the dependency ranges pnpm already resolved
 * from `workspace:` and `catalog:` when it built the tarball.
 */
export async function scaffoldFromTemplate(
  options: ScaffoldOptions,
): Promise<void> {
  const { extraFiles, name, targetDirectory, templateDirectory } = options;
  await mkdir(targetDirectory, { recursive: true });
  await cp(templateDirectory, targetDirectory, { recursive: true });
  await restoreGitignore(targetDirectory);
  await rewriteManifest(targetDirectory, name);
  for (const [relative, contents] of Object.entries(extraFiles ?? {})) {
    const target = path.join(targetDirectory, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, contents, 'utf8');
  }
}

const RESERVED_CLI_BINS = new Set(['nocobase', 'nocobase-runner', 'node']);
const DEFAULT_TEMPLATE_CLI_BIN = 'nocobase-app';
const DEFAULT_TEMPLATE_CLI_ENV_PREFIX = 'NOCOBASE_APP';

export interface DerivedCliBrand {
  readonly bin: string;
  readonly displayName: string;
  readonly stateDir: string;
  readonly homeEnv: string;
  readonly envPrefix: string;
  readonly auth: { readonly clientId: string };
}

/**
 * Derives a valid, conflict-free `nocobase.cli` brand from the application name so multiple generated NocoBase
 * applications can be installed on the same workstation without colliding on `~/.local/bin` or skill directories.
 */
export function deriveCliBrand(appName: string): DerivedCliBrand {
  let slug = appName
    .toLowerCase()
    .replaceAll(/[._]+/gu, '-')
    .replaceAll(/-+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '');
  if (!slug) slug = DEFAULT_TEMPLATE_CLI_BIN;
  if (!/^[a-z]/u.test(slug) || RESERVED_CLI_BINS.has(slug)) {
    slug = `app-${slug}`;
  }
  const bin =
    slug.slice(0, 64).replaceAll(/-+$/gu, '') || DEFAULT_TEMPLATE_CLI_BIN;
  const envPrefix = bin.toUpperCase().replaceAll('-', '_');
  return {
    bin,
    displayName: appName,
    stateDir: `.${bin}`,
    homeEnv: `${envPrefix}_HOME`,
    envPrefix,
    auth: { clientId: bin },
  };
}

/** Rewrites package identity, never persisted business, migration or permission identifiers. */
async function rewriteManifest(directory: string, name: string): Promise<void> {
  const manifestPath = path.join(directory, 'package.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<
    string,
    unknown
  >;
  const templateName = typeof manifest.name === 'string' ? manifest.name : '';
  manifest.name = name;
  let brandedCli: {
    readonly previousBin: string;
    readonly previousEnvPrefix: string;
    readonly brand: DerivedCliBrand;
  } | null = null;
  if (templateName !== '') {
    const nocobase =
      typeof manifest.nocobase === 'object' && manifest.nocobase !== null
        ? (manifest.nocobase as Record<string, unknown>)
        : {};
    nocobase.templatePackage = templateName;
    if (typeof nocobase.cli === 'object' && nocobase.cli !== null) {
      const existingCli = nocobase.cli as Record<string, unknown>;
      const previousBin =
        typeof existingCli.bin === 'string' && existingCli.bin.trim()
          ? existingCli.bin.trim()
          : DEFAULT_TEMPLATE_CLI_BIN;
      const previousEnvPrefix =
        typeof existingCli.envPrefix === 'string' &&
        existingCli.envPrefix.trim()
          ? existingCli.envPrefix.trim()
          : DEFAULT_TEMPLATE_CLI_ENV_PREFIX;
      const brand = deriveCliBrand(name);
      const nextCli: Record<string, unknown> = {
        ...existingCli,
        ...brand,
      };
      if (Array.isArray(existingCli.skills)) {
        const defaultSkillDir = `ai/skills/${previousBin}-cli`;
        const nextSkillDir = `ai/skills/${brand.bin}-cli`;
        nextCli.skills = (existingCli.skills as readonly unknown[]).map(
          (entry): unknown =>
            entry === defaultSkillDir ? nextSkillDir : entry,
        );
      }
      nocobase.cli = nextCli;
      brandedCli = { previousBin, previousEnvPrefix, brand };
    }
    manifest.nocobase = nocobase;
  }
  manifest.displayName = name;
  delete manifest.description;
  delete manifest.publishConfig;
  delete manifest.repository;
  manifest.packageManager ??= REQUIRED_PACKAGE_MANAGER;
  await writeFile(
    manifestPath,
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  await rewritePackageName(directory, templateName, name);
  if (brandedCli) {
    await rewriteBundledCliSkill(
      directory,
      brandedCli.previousBin,
      brandedCli.previousEnvPrefix,
      brandedCli.brand,
    );
  }
}

function escapeRegExp(value: string): string {
  return value.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function replaceIdentifier(
  contents: string,
  previous: string,
  next: string,
): string {
  if (!previous || previous === next) return contents;
  const pattern = new RegExp(
    `(?<![A-Za-z0-9_-])${escapeRegExp(previous)}(?![A-Za-z0-9_-])`,
    'gu',
  );
  return contents.replaceAll(pattern, next);
}

async function rewriteBundledCliSkill(
  directory: string,
  previousBin: string,
  previousEnvPrefix: string,
  brand: DerivedCliBrand,
): Promise<void> {
  const sourceDir = path.join(directory, 'ai', 'skills', `${previousBin}-cli`);
  const targetDir = path.join(directory, 'ai', 'skills', `${brand.bin}-cli`);
  const sourceSkill = path.join(sourceDir, 'SKILL.md');
  let contents: string;
  try {
    contents = await readFile(sourceSkill, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  const updated = contents
    .replaceAll(`${previousBin}-cli`, `${brand.bin}-cli`)
    .replaceAll(`${previousEnvPrefix}_`, `${brand.envPrefix}_`);
  const finalContents = replaceIdentifier(
    replaceIdentifier(updated, previousBin, brand.bin),
    previousEnvPrefix,
    brand.envPrefix,
  );
  await writeFile(sourceSkill, finalContents, 'utf8');
  if (sourceDir !== targetDir) {
    await rename(sourceDir, targetDir);
  }
}

export async function removeDirectory(directory: string): Promise<void> {
  await rm(directory, { force: true, recursive: true });
}

/**
 * Validates an app name against what npm accepts for an unscoped package, since the name is written straight into the
 * generated `package.json`. Directory separators are rejected too: the name is also used as the default directory.
 */
export function assertValidAppName(name: string): void {
  if (name.trim() === '') {
    throw new Error('The app name cannot be empty.');
  }

  if (name.includes('/') || name.includes('\\')) {
    throw new Error(
      `"${name}" cannot be used as an app name because it contains a path separator.`,
    );
  }

  if (!/^[a-z0-9][a-z0-9._-]*$/u.test(name)) {
    throw new Error(
      `"${name}" is not a valid app name. Use lowercase letters, digits, dashes, dots, and underscores, starting with a letter or digit.`,
    );
  }
}
