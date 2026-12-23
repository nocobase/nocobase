/**
 * Where an application's plugin comes from. `plugin inspect`, the App Foundation plugins page and `pnpm build` all
 * answer it here, so they never disagree.
 *
 * The build script imports this module from its source under plain Node, so it uses Node's own modules only.
 */
import { realpath, stat } from 'node:fs/promises';
import path from 'node:path';

/**
 * - `custom`: the package's source is in the application itself, whatever its name.
 * - `official`: a package in the `@nocobase` scope that is not the application's own.
 * - `third-party`: any other package that is not the application's own.
 * - `unknown`: only in a deployment, when its build did not record where the plugin comes from.
 */
export type PluginSource = 'official' | 'custom' | 'third-party' | 'unknown';

export const PLUGIN_SOURCES: readonly PluginSource[] = [
  'official',
  'custom',
  'third-party',
  'unknown',
];

export interface ResolvePluginSourceOptions {
  /** The directory holding the application's `package.json`. */
  readonly appRoot: string;
  /** What that `package.json` holds. */
  readonly manifest: unknown;
  readonly packageName: string;
  /** Where the package is, when the caller knows; otherwise it is looked up from `appRoot` as Node does. */
  readonly packageDirectory?: string;
}

/**
 * In a deployment, whose `package.json` records `nocobase.builtAt`, the source `pnpm build` recorded in
 * `nocobase.pluginSources`: the build vendors every workspace package, so nothing in the deployment itself can tell.
 * In a source checkout, what the files on disk say.
 */
export async function resolvePluginSource({
  appRoot,
  manifest,
  packageName,
  packageDirectory,
}: ResolvePluginSourceOptions): Promise<PluginSource> {
  const nocobase = record(record(manifest)?.nocobase);
  if (typeof nocobase?.builtAt === 'string') {
    const recorded = record(nocobase.pluginSources) ?? {};
    return (
      (Object.hasOwn(recorded, packageName) &&
        PLUGIN_SOURCES.find((source) => source === recorded[packageName])) ||
      'unknown'
    );
  }
  const root = await realpath(appRoot);
  const directories = [
    packageDirectory ?? (await installedDirectory(root, packageName)),
    declaredDirectory(root, manifest, packageName),
  ];
  for (const directory of directories)
    if (directory && (await isApplicationSource(root, directory)))
      return 'custom';
  return packageName.startsWith('@nocobase/') ? 'official' : 'third-party';
}

/** Whether `directory` is, once its links are followed, inside the application and outside `node_modules`. */
async function isApplicationSource(
  root: string,
  directory: string,
): Promise<boolean> {
  const real = await realDirectory(directory);
  if (!real) return false;
  const segments = path.relative(root, real).split(path.sep);
  return (
    segments[0] !== '' &&
    segments[0] !== '..' &&
    !path.isAbsolute(segments.join(path.sep)) &&
    !segments.includes('node_modules')
  );
}

/** The installed package, looked up in each `node_modules` from the application upwards. */
async function installedDirectory(
  root: string,
  packageName: string,
): Promise<string | undefined> {
  for (let directory = root; ;) {
    const candidate = path.join(directory, 'node_modules', packageName);
    if (await realDirectory(candidate)) return candidate;
    const parent = path.dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
}

/**
 * The directory a `file:` or `link:` dependency names. pnpm copies a `file:` directory into `node_modules`, so the
 * installed package alone does not show that it is the application's own.
 */
function declaredDirectory(
  root: string,
  manifest: unknown,
  packageName: string,
): string | undefined {
  for (const field of ['dependencies', 'devDependencies']) {
    const range = record(record(manifest)?.[field])?.[packageName];
    const target =
      typeof range === 'string' && /^(?:file|link):(.+)$/u.exec(range)?.[1];
    if (target) return path.resolve(root, target);
  }
  return undefined;
}

/** The real path of a directory, or `undefined` when there is none there, such as for a `file:` tarball. */
async function realDirectory(directory: string): Promise<string | undefined> {
  try {
    const real = await realpath(directory);
    return (await stat(real)).isDirectory() ? real : undefined;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return undefined;
    throw error;
  }
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
