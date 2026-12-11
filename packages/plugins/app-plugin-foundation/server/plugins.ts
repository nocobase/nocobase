import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

import {
  classifyPluginRegistration,
  findPluginSourceReferences,
  readCliPluginRegistrations,
} from '@nocobase/app-server/plugins';

import {
  FOUNDATION_PLUGIN_EDITIONS,
  FOUNDATION_PLUGIN_POLICIES,
  isPluginPackageName,
  pluginCommandName,
  type FoundationLocalizedText,
  type FoundationPackageManager,
  type FoundationPluginMetadata,
  type FoundationPluginView,
  type FoundationPluginsMeta,
} from '../shared/plugins.js';

interface ApplicationManifest {
  readonly declarations: ReadonlyMap<
    string,
    'dependencies' | 'devDependencies'
  >;
  /** What a deployment's build recorded about each development plugin; `null` for one it could not resolve. */
  readonly developmentPlugins: Readonly<Record<string, unknown>>;
  readonly deployed: boolean;
  readonly packageManager: FoundationPackageManager;
  /**
   * The packages the application's `cli/plugins` registers; `undefined` when a deployment was built before
   * `pnpm build` recorded them, so they cannot be told.
   */
  readonly cliPlugins: ReadonlySet<string> | undefined;
  /**
   * The application files that import each plugin, as a deployment's build recorded them; `undefined` in a source
   * checkout, which reads its source instead, and in a deployment built before the build recorded them.
   */
  readonly pluginReferences: ReadonlyMap<string, string[]> | undefined;
}

interface InstalledPlugin extends FoundationPluginMetadata {
  readonly version?: string;
  readonly entries: { client: boolean; server: boolean; cli: boolean };
  readonly requires: readonly string[];
  /** Those of `requires` declared optional: needed for all of the plugin's features, not for it to start. */
  readonly optionalRequires: readonly string[];
}

export interface FoundationPluginCatalogOptions {
  /** The directory holding the application's `package.json`, where plugin packages are resolved from. */
  readonly rootDir: string;
  /** The server registrations of the running application, in registration order. */
  readonly serverPlugins: () =>
    | readonly { readonly packageName: string; readonly version?: string }[]
    | undefined;
}

/**
 * The plugins an application declares and registers, classified the way `pnpm nocobase plugin inspect` classifies
 * them. A deployment's installed packages do not change while it runs, so its manifests are read once per process; a
 * source checkout changes under `pnpm dev`, so it is read again on every call. A read that fails for any reason other
 * than the file not existing fails the call and is never cached, so the next call reads it again.
 */
export class FoundationPluginCatalog {
  private application?: Promise<ApplicationManifest>;
  private readonly installed = new Map<
    string,
    Promise<InstalledPlugin | undefined>
  >();
  /** Where looking for an installed package stops: the application's workspace root, or the application itself. */
  private boundary?: Promise<string>;

  public constructor(
    private readonly options: FoundationPluginCatalogOptions,
  ) {}

  /**
   * `clientPlugins` are the packages the browser's application registers, which only the browser knows. Without
   * them, a plugin with a page is taken as registered on its client side exactly when it is on its server side.
   *
   * They come from the request, so they only answer whether a plugin the application already declares or the server
   * registers is registered in the browser: a name outside that set is ignored and never looked up or cached.
   */
  public async list(clientPlugins?: readonly string[]): Promise<{
    readonly data: FoundationPluginView[];
    readonly meta: FoundationPluginsMeta;
  }> {
    const application = await this.readApplication();
    const serverPlugins = (this.options.serverPlugins() ?? []).filter(
      ({ packageName }) => isPluginPackageName(packageName),
    );
    const server = new Set(serverPlugins.map(({ packageName }) => packageName));
    const names = [
      ...new Set([
        ...server,
        ...[...application.declarations.keys()]
          .filter(isPluginPackageName)
          .sort(),
      ]),
    ];
    const client = clientPlugins ? new Set(clientPlugins) : undefined;
    const serverVersions = new Map(
      serverPlugins.map(({ packageName, version }) => [packageName, version]),
    );
    // A source checkout is read as it stands; a deployment has compiled code only, so its build recorded the answer.
    const references = application.deployed
      ? (application.pluginReferences ?? new Map<string, string[]>())
      : await findPluginSourceReferences(this.options.rootDir, names);
    const referencesKnown =
      !application.deployed || application.pluginReferences !== undefined;

    const classified = await Promise.all(
      names.map(async (packageName) => {
        const installed = Object.hasOwn(
          application.developmentPlugins,
          packageName,
        )
          ? // `null`: the build could not resolve it, so the deployment has nothing installed for it.
            installedPlugin(record(application.developmentPlugins[packageName]))
          : await this.readInstalled(packageName, application.deployed);
        const entries = installed?.entries ?? {
          client: false,
          server: false,
          cli: false,
        };
        const dependencyField = application.declarations.get(packageName);
        const registeredServer = server.has(packageName);
        const registeredClient = client
          ? client.has(packageName)
          : entries.client && entries.server && registeredServer;
        const registration = classifyPluginRegistration({
          dependencyField,
          installed: installed !== undefined,
          entries,
          registered: {
            server: registeredServer,
            client: registeredClient,
            // Unknown CLI registrations are taken to match the rest, so an old deployment is not reported as only
            // partly registered for the one thing it cannot tell.
            cli:
              application.cliPlugins?.has(packageName) ??
              (entries.cli && (registeredServer || registeredClient)),
          },
        });
        // Only the CLI could register it, and the CLI's registrations are unknown here: neither enabled nor not.
        const registrationUnknown =
          application.cliPlugins === undefined &&
          entries.cli &&
          !registration.enabled &&
          !registration.skillsOnly;
        return {
          packageName,
          installed,
          dependencyField,
          registration,
          registrationUnknown,
        };
      }),
    );
    // A plugin whose registration cannot be told is neither missing nor enabled: no dependent is flagged for it and
    // no command registers it, since its own row already asks for a rebuild.
    const unknown = new Set(
      classified
        .filter(({ registrationUnknown }) => registrationUnknown)
        .map(({ packageName }) => packageName),
    );
    const enabled = new Set(
      classified
        .filter(
          ({ registration }) =>
            registration.enabled || registration.state === 'registered',
        )
        .map(({ packageName }) => packageName),
    );

    const data = classified.map(
      ({
        packageName,
        installed,
        dependencyField,
        registration,
        registrationUnknown,
      }) => {
        const requires = installed?.requires ?? [];
        const optionalRequires = installed?.optionalRequires ?? [];
        const optional = new Set(optionalRequires);
        const version = installed?.version ?? serverVersions.get(packageName);
        return {
          packageName,
          name: pluginCommandName(packageName),
          ...(version ? { version } : {}),
          ...metadataOf(installed),
          ...(dependencyField ? { dependencyField } : {}),
          enabled: enabled.has(packageName),
          state: registration.state,
          skillsOnly: registration.skillsOnly,
          registrationUnknown,
          issues: registration.issues.map(({ code }) => code),
          unregisteredEntries: registration.unregisteredEntries,
          requires,
          optionalRequires,
          // Only what it cannot work without: an optional plugin adds features and is never a prerequisite.
          missingRequires: requires.filter(
            (name) =>
              !optional.has(name) && !enabled.has(name) && !unknown.has(name),
          ),
          referencedBy: references.get(packageName) ?? [],
        } satisfies FoundationPluginView;
      },
    );
    return {
      data,
      meta: {
        deployed: application.deployed,
        packageManager: application.packageManager,
        referencesKnown,
      },
    };
  }

  private readApplication(): Promise<ApplicationManifest> {
    if (this.application) return this.application;
    const pending = Promise.all([
      readJson(path.join(this.options.rootDir, 'package.json')),
      readCliPlugins(this.options.rootDir),
      this.workspaceBoundary().then((boundary) =>
        detectPackageManager(this.options.rootDir, boundary),
      ),
    ]).then(([manifest, cliPlugins, lockfileManager]) => {
      const nocobase = record(manifest?.nocobase);
      const deployed = typeof nocobase?.builtAt === 'string';
      const developmentPlugins =
        (deployed && record(nocobase?.developmentPlugins)) || {};
      const declarations = new Map<
        string,
        'dependencies' | 'devDependencies'
      >();
      for (const name of Object.keys(stringRecord(manifest?.devDependencies)))
        declarations.set(name, 'devDependencies');
      for (const name of Object.keys(stringRecord(manifest?.dependencies)))
        declarations.set(name, 'dependencies');
      // Vendoring can also list a development plugin as a transitive production dependency.
      for (const name of Object.keys(developmentPlugins))
        declarations.set(name, 'devDependencies');
      const recorded = deployed
        ? record(nocobase?.pluginReferences)
        : undefined;
      return {
        declarations,
        developmentPlugins,
        deployed,
        pluginReferences:
          recorded &&
          new Map(
            Object.entries(recorded).map(([name, files]) => [
              name,
              Array.isArray(files)
                ? files.filter(
                    (file): file is string => typeof file === 'string',
                  )
                : [],
            ]),
          ),
        packageManager:
          packageManagerOf(manifest?.packageManager) ?? lockfileManager,
        cliPlugins,
      };
    });
    this.application = pending;
    pending.then(
      ({ deployed }) => {
        // A source checkout changes while it runs: read it again next time.
        if (!deployed && this.application === pending)
          this.application = undefined;
      },
      // A failure, such as an unreadable manifest, is reported to this request and retried by the next.
      () => {
        if (this.application === pending) this.application = undefined;
      },
    );
    return pending;
  }

  private readInstalled(
    packageName: string,
    cache: boolean,
  ): Promise<InstalledPlugin | undefined> {
    if (!cache) return this.findInstalled(packageName);
    let pending = this.installed.get(packageName);
    if (!pending) {
      const found = this.findInstalled(packageName);
      pending = found;
      this.installed.set(packageName, found);
      found.catch(() => {
        if (this.installed.get(packageName) === found)
          this.installed.delete(packageName);
      });
    }
    return pending;
  }

  /** The workspace root, looked up once; a failed lookup is not kept, so the next call looks again. */
  private workspaceBoundary(): Promise<string> {
    if (this.boundary) return this.boundary;
    const pending = workspaceRoot(this.options.rootDir);
    this.boundary = pending;
    pending.catch(() => {
      if (this.boundary === pending) this.boundary = undefined;
    });
    return pending;
  }

  /**
   * Resolves the package the way Node resolves a bare specifier from the application's root, looking no further up
   * than the workspace the application belongs to: a package above it belongs to whatever else the machine hosts.
   */
  private async findInstalled(
    packageName: string,
  ): Promise<InstalledPlugin | undefined> {
    const boundary = await this.workspaceBoundary();
    for (let directory = this.options.rootDir; ;) {
      const manifest = await readJson(
        path.join(directory, 'node_modules', packageName, 'package.json'),
      );
      if (manifest?.name === packageName) return installedPlugin(manifest);
      const parent = path.dirname(directory);
      if (directory === boundary || parent === directory) return undefined;
      directory = parent;
    }
  }
}

function metadataOf(
  installed: InstalledPlugin | undefined,
): FoundationPluginMetadata {
  if (!installed) return {};
  const { title, description, docs, edition, pluginPolicy } = installed;
  return {
    ...(title !== undefined ? { title } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(docs !== undefined ? { docs } : {}),
    ...(edition !== undefined ? { edition } : {}),
    ...(pluginPolicy !== undefined ? { pluginPolicy } : {}),
  };
}

function installedPlugin(
  manifest: Record<string, unknown> | undefined,
): InstalledPlugin | undefined {
  if (!manifest) return undefined;
  const exports = record(manifest.exports) ?? {};
  const peers = stringRecord(manifest.peerDependencies);
  const peersMeta = record(manifest.peerDependenciesMeta) ?? {};
  const nocobase = record(manifest.nocobase) ?? {};
  // The same rule plugin unregister applies to the plugins that block it: a dependency and a non-optional peer are
  // both required, an optional peer is not.
  const optionalRequires = Object.keys(peers)
    .filter(
      (name) =>
        isPluginPackageName(name) && record(peersMeta[name])?.optional === true,
    )
    .sort();
  const requires = [
    ...new Set([
      ...Object.keys(stringRecord(manifest.dependencies)),
      ...Object.keys(peers),
    ]),
  ]
    .filter(isPluginPackageName)
    .sort();
  const title = localizedText(nocobase.title);
  const description = localizedText(nocobase.description);
  const docs = localizedText(nocobase.docs, isWebAddress);
  const edition = FOUNDATION_PLUGIN_EDITIONS.find(
    (value) => value === nocobase.edition,
  );
  const pluginPolicy = FOUNDATION_PLUGIN_POLICIES.find(
    (value) => value === nocobase.pluginPolicy,
  );
  return {
    ...(typeof manifest.version === 'string'
      ? { version: manifest.version }
      : {}),
    entries: {
      // `null` excludes a subpath from a package's exports.
      client: exports['./client'] != null,
      server: exports['./server'] != null,
      cli: exports['./cli'] != null,
    },
    requires,
    optionalRequires: optionalRequires.filter(
      // A plugin it also depends on directly is required, whatever its peer entry says.
      (name) => !Object.hasOwn(stringRecord(manifest.dependencies), name),
    ),
    ...(title !== undefined ? { title } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(docs !== undefined ? { docs } : {}),
    ...(edition !== undefined ? { edition } : {}),
    ...(pluginPolicy !== undefined ? { pluginPolicy } : {}),
  };
}

/**
 * The packages the application's CLI composition root registers, read the way `plugin inspect` reads them: parsed from
 * `cli/plugins.ts` in a source checkout, and from the `cli/plugins.json` `pnpm build` writes in a deployment. The
 * running server never loads the CLI. `undefined` for a deployment built before that file existed.
 */
async function readCliPlugins(
  rootDir: string,
): Promise<ReadonlySet<string> | undefined> {
  const registered = await readCliPluginRegistrations(rootDir);
  return registered && new Set(registered.filter(isPluginPackageName));
}

function packageManagerOf(
  value: unknown,
): FoundationPackageManager | undefined {
  if (typeof value !== 'string') return undefined;
  const name = value.split('@')[0];
  return name === 'pnpm' || name === 'npm' || name === 'yarn'
    ? name
    : undefined;
}

const LOCKFILES: readonly (readonly [string, FoundationPackageManager])[] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['yarn.lock', 'yarn'],
  ['package-lock.json', 'npm'],
];

/** The package manager whose lockfile is nearest the application, up to its workspace root; pnpm without one. */
async function detectPackageManager(
  rootDir: string,
  boundary: string,
): Promise<FoundationPackageManager> {
  for (let directory = rootDir; ;) {
    for (const [file, manager] of LOCKFILES)
      if (await exists(path.join(directory, file))) return manager;
    const parent = path.dirname(directory);
    if (directory === boundary || parent === directory) return 'pnpm';
    directory = parent;
  }
}

/**
 * The root of the workspace the application at `rootDir` belongs to: the nearest directory, from `rootDir` up, with a
 * `pnpm-workspace.yaml` or a `package.json` declaring `workspaces`, or `rootDir` itself when there is none.
 */
async function workspaceRoot(rootDir: string): Promise<string> {
  for (let directory = rootDir; ;) {
    if (await exists(path.join(directory, 'pnpm-workspace.yaml')))
      return directory;
    const manifest = await readJson(path.join(directory, 'package.json'));
    if (manifest?.workspaces !== undefined) return directory;
    const parent = path.dirname(directory);
    if (parent === directory) return rootDir;
    directory = parent;
  }
}

function isWebAddress(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function localizedText(
  value: unknown,
  accept: (text: string) => boolean = () => true,
): FoundationLocalizedText | undefined {
  const usable = (text: unknown): text is string =>
    typeof text === 'string' && text !== '' && accept(text);
  if (typeof value === 'string') return usable(value) ? value : undefined;
  const entries = Object.entries(record(value) ?? {}).filter(
    (entry): entry is [string, string] => usable(entry[1]),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function stringRecord(value: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(record(value) ?? {}).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

function isMissing(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

async function exists(file: string): Promise<boolean> {
  try {
    await access(file);
    return true;
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

/**
 * A JSON file's object, or `undefined` when the file does not exist. Anything else — a permission error, too many
 * open files, a file that is not valid JSON — is thrown, so it is never taken, and cached, as the file being absent.
 */
async function readJson(
  file: string,
): Promise<Record<string, unknown> | undefined> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
  return record(JSON.parse(text));
}
