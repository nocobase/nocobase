import type { AppConfig } from '@nocobase/app-server/config';

/** A configuration map, as `app.config` holds it. */
export type ConfigTree = Readonly<Record<string, unknown>>;

/**
 * What the integrations page saved, laid over one application's configuration files. The plugin fills it from the
 * database once it boots and after every change; the configuration source `attachIntegrationsConfig()` adds reads it
 * on every load and reload.
 */
export class IntegrationsConfigOverlay {
  private value: ConfigTree = {};
  private below: ConfigTree = {};

  /** What the overlay holds now. */
  public snapshot(): ConfigTree {
    return structuredClone<ConfigTree>(this.value);
  }

  public set(value: ConfigTree): void {
    this.value = structuredClone<ConfigTree>(value);
  }

  /**
   * What the application's own sources loaded before this one supplied at the last load, which are its configuration
   * files: the entries the page shows as read-only. Environment variables load after it and are not included.
   */
  public files(): ConfigTree {
    return this.below;
  }

  /** @internal Called by the configuration source as it is merged. */
  public merge(destination: ConfigTree, source: ConfigTree): ConfigTree {
    this.below = structuredClone<ConfigTree>(destination);
    return mergeTrees(destination, source);
  }
}

const overlays = new WeakMap<object, IntegrationsConfigOverlay>();

type ConfigSource = Parameters<AppConfig['load']>[0];
type ConfigSourceResult = Awaited<ReturnType<ConfigSource['read']>>;
type ConfigLoadOptions = NonNullable<Parameters<AppConfig['load']>[2]>;
type ConfigMerged = Awaited<
  ReturnType<NonNullable<ConfigLoadOptions['merge']>>
>;

/**
 * Adds the integrations page to an application's configuration sources, above what was loaded before it, such as
 * `config.yml`, and below the environment variables the configuration sections declare, which are loaded last. Call it
 * in `server/config.ts` right after `config.loadFile(...)`. Each `AppConfig` gets its own overlay, so applications
 * sharing a process never see each other's connections.
 */
export function attachIntegrationsConfig(config: AppConfig): AppConfig {
  if (overlays.has(config)) return config;
  const overlay = new IntegrationsConfigOverlay();
  overlays.set(config, overlay);
  config.load(
    {
      name: 'integrations',
      read: () =>
        Promise.resolve({
          kind: 'map',
          value: overlay.snapshot(),
        } as ConfigSourceResult),
    },
    undefined,
    {
      merge: ({ source, destination }) =>
        overlay.merge(destination, source) as ConfigMerged,
    },
  );
  return config;
}

/** The overlay `attachIntegrationsConfig()` added to this configuration, if it did. */
export function integrationsConfigOverlayOf(
  config: object,
): IntegrationsConfigOverlay | undefined {
  return overlays.get(config);
}

function isTree(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** `source` over `destination`, maps merged key by key and anything else replaced, as the configuration merges. */
export function mergeTrees(
  destination: ConfigTree,
  source: ConfigTree,
): ConfigTree {
  const output: Record<string, unknown> = structuredClone(
    destination,
  ) as Record<string, unknown>;
  for (const [key, next] of Object.entries(source)) {
    const current = output[key];
    output[key] =
      isTree(current) && isTree(next)
        ? mergeTrees(current, next)
        : structuredClone(next);
  }
  return output;
}

/** The value at a dot-separated path, such as `mail.providers`. */
export function readTree(tree: ConfigTree | undefined, path: string): unknown {
  let current: unknown = tree;
  for (const segment of path.split('.')) {
    if (!isTree(current)) return undefined;
    current = current[segment];
  }
  return current;
}

/** Sets the value at a dot-separated path, creating the maps on the way. */
export function writeTree(
  tree: Record<string, unknown>,
  path: string,
  value: unknown,
): void {
  const segments = path.split('.');
  let current = tree;
  for (const segment of segments.slice(0, -1)) {
    const next = current[segment];
    if (!isTree(next)) current[segment] = {};
    current = current[segment] as Record<string, unknown>;
  }
  current[segments.at(-1) ?? ''] = value;
}
