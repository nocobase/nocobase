import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import type { FoundationPluginView } from '@nocobase/app-plugin-foundation/server';

/** Text a manifest declares: one string, or one per locale. */
export type LocalizedText = string | Readonly<Record<string, string>>;

/** One integration card a plugin declares under `nocobase.integrations`, as the page shows it. */
export interface IntegrationCatalogEntry {
  readonly id: string;
  readonly packageName: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText | null;
  /** The SVG the manifest points to, shown only as an image. */
  readonly icon: string | null;
  readonly purposes: readonly string[];
  /** Whether the application registers the plugin that declares it. */
  readonly enabled: boolean;
  /** The plugin's registration cannot be told in this deployment, so no command is offered. */
  readonly registrationUnknown: boolean;
  /** The packages `pnpm nocobase plugin register` takes to enable it, the ones it needs first. */
  readonly register: readonly string[];
  /** The prompt for a development agent, by locale, when enabling it takes code. */
  readonly prompt: Readonly<Record<string, string>> | null;
}

export interface IntegrationCatalogMeta {
  /** The application runs from a build, which installs only `dependencies`. */
  readonly deployed: boolean;
}

/** The plugin catalog the Plugins page reads: which plugins the application declares, and which it registers. */
export interface PluginCatalog {
  list(clientPlugins?: readonly string[]): Promise<{
    readonly data: readonly FoundationPluginView[];
    readonly meta: { readonly deployed: boolean };
  }>;
}

export interface IntegrationCatalogOptions {
  /** The directory holding the application's `package.json`. */
  readonly rootDir: string;
  readonly plugins: PluginCatalog;
}

/** The largest icon or prompt file read from a plugin package. */
export const INTEGRATION_FILE_LIMIT: number = 64 * 1024;
const INTEGRATION_ID = /^[a-z][a-z0-9-]{0,63}$/u;

interface DeclaredEntry {
  readonly id: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText | null;
  readonly icon: string | null;
  readonly purposes: readonly string[];
  readonly prompt: Readonly<Record<string, string>> | null;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function localized(value: unknown): LocalizedText | null {
  if (typeof value === 'string') return value.trim() ? value : null;
  const entries = Object.entries(record(value) ?? {}).filter(
    (entry): entry is [string, string] =>
      typeof entry[1] === 'string' && entry[1] !== '',
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

async function readJson(
  file: string,
): Promise<Record<string, unknown> | undefined> {
  try {
    return record(JSON.parse(await readFile(file, 'utf8')));
  } catch {
    return undefined;
  }
}

/**
 * A file the manifest points to, read only when it resolves inside the package directory, after links, and is no
 * larger than the limit.
 */
export async function readPackageFile(
  packageDir: string,
  relative: unknown,
): Promise<string | undefined> {
  if (typeof relative !== 'string' || relative === '') return undefined;
  try {
    const root = await realpath(packageDir);
    const file = await realpath(path.resolve(root, relative));
    if (!file.startsWith(root + path.sep)) return undefined;
    if ((await stat(file)).size > INTEGRATION_FILE_LIMIT) return undefined;
    return await readFile(file, 'utf8');
  } catch {
    return undefined;
  }
}

/** Whether text is an SVG document; anything else is not shown. */
function svg(text: string | undefined): string | null {
  return text !== undefined && /^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/iu.test(text)
    ? text
    : null;
}

/**
 * The integration cards every plugin the application declares or registers puts in its manifest, read the way the
 * Plugins page reads plugins: from the installed packages in a source checkout, and from the snapshot `pnpm build`
 * keeps of development plugins in a deployment. Each card says whether its plugin is registered and, when it is not,
 * what registers it. Manifests are read once per process, since installed packages do not change while it runs.
 */
export class IntegrationCatalog {
  private application?: Promise<Record<string, unknown>>;
  private readonly declared = new Map<
    string,
    Promise<readonly DeclaredEntry[]>
  >();

  public constructor(private readonly options: IntegrationCatalogOptions) {}

  public async list(clientPlugins?: readonly string[]): Promise<{
    readonly data: IntegrationCatalogEntry[];
    readonly meta: IntegrationCatalogMeta;
  }> {
    const plugins = await this.options.plugins.list(clientPlugins);
    const byName = new Map(
      plugins.data.map((plugin) => [plugin.packageName, plugin]),
    );
    const data: IntegrationCatalogEntry[] = [];
    for (const plugin of plugins.data) {
      for (const entry of await this.entriesOf(plugin.packageName)) {
        data.push({
          ...entry,
          packageName: plugin.packageName,
          enabled: plugin.enabled,
          registrationUnknown: plugin.registrationUnknown,
          register: plugin.enabled
            ? []
            : registrationOrder(plugin.packageName, byName),
        });
      }
    }
    return { data, meta: { deployed: plugins.meta.deployed } };
  }

  private entriesOf(packageName: string): Promise<readonly DeclaredEntry[]> {
    let pending = this.declared.get(packageName);
    if (!pending) {
      pending = this.readEntries(packageName);
      this.declared.set(packageName, pending);
    }
    return pending;
  }

  private async readEntries(
    packageName: string,
  ): Promise<readonly DeclaredEntry[]> {
    const application = await this.readApplication();
    const snapshot = record(
      record(record(application.nocobase)?.developmentPlugins)?.[packageName],
    );
    if (snapshot) return this.parse(snapshot, undefined);
    const installed = await this.findInstalled(packageName);
    return installed ? this.parse(installed.manifest, installed.directory) : [];
  }

  /** The entries a manifest declares; a deployment snapshot carries the icon and prompts already read. */
  private async parse(
    manifest: Record<string, unknown>,
    packageDir: string | undefined,
  ): Promise<readonly DeclaredEntry[]> {
    const declared = record(manifest.nocobase)?.integrations;
    if (!Array.isArray(declared)) return [];
    const entries: DeclaredEntry[] = [];
    for (const item of declared) {
      const entry = record(item);
      const id = entry?.id;
      const title = localized(entry?.title);
      if (typeof id !== 'string' || !INTEGRATION_ID.test(id) || !title)
        continue;
      const enable = record(entry?.enable);
      const prompt: Record<string, string> = {};
      if (packageDir) {
        for (const [locale, file] of Object.entries(
          record(enable?.prompt) ?? {},
        )) {
          const text = await readPackageFile(packageDir, file);
          if (text !== undefined) prompt[locale] = text;
        }
      } else {
        for (const [locale, text] of Object.entries(
          record(enable?.promptText) ?? {},
        ))
          if (typeof text === 'string') prompt[locale] = text;
      }
      entries.push({
        id,
        title,
        description: localized(entry?.description),
        icon: packageDir
          ? svg(await readPackageFile(packageDir, entry?.icon))
          : svg(typeof entry?.iconSvg === 'string' ? entry.iconSvg : undefined),
        purposes: Array.isArray(entry?.purposes)
          ? entry.purposes.filter(
              (purpose): purpose is string => typeof purpose === 'string',
            )
          : [],
        prompt: Object.keys(prompt).length > 0 ? prompt : null,
      });
    }
    return entries;
  }

  private readApplication(): Promise<Record<string, unknown>> {
    this.application ??= readJson(
      path.join(this.options.rootDir, 'package.json'),
    ).then((manifest) => manifest ?? {});
    return this.application;
  }

  /** Resolves the package the way Node resolves a bare specifier from the application's root. */
  private async findInstalled(packageName: string): Promise<
    | {
        readonly manifest: Record<string, unknown>;
        readonly directory: string;
      }
    | undefined
  > {
    for (let directory = this.options.rootDir; ;) {
      const packageDir = path.join(directory, 'node_modules', packageName);
      const manifest = await readJson(path.join(packageDir, 'package.json'));
      if (manifest?.name === packageName)
        return { manifest, directory: packageDir };
      const parent = path.dirname(directory);
      if (parent === directory) return undefined;
      directory = parent;
    }
  }
}

/**
 * The packages to register for `packageName`, the plugins it needs and the application has not enabled first, as the
 * Plugins page orders its enable command.
 */
export function registrationOrder(
  packageName: string,
  plugins: ReadonlyMap<string, FoundationPluginView>,
): string[] {
  const order: string[] = [];
  const visiting = new Set<string>();
  const visit = (name: string) => {
    if (order.includes(name) || visiting.has(name)) return;
    visiting.add(name);
    for (const required of plugins.get(name)?.missingRequires ?? [])
      visit(required);
    order.push(name);
  };
  visit(packageName);
  return order;
}
