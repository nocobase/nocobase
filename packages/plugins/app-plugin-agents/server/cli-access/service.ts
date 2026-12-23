/**
 * Runtime CLI access service: resolves live CLI access settings (`agents.cli`), effective branding (`bin`,
 * `displayName`, `envPrefix`, `product`), distributable artifact availability, and the CLI module/command catalog.
 */
import type { ApiDocument, CliCommand } from '@nocobase/app-server/router';

import { cliEnvPrefixOf } from '../../shared/cli-access.js';
import type { Agents } from '../composition.js';
import {
  buildCliCatalog,
  matchCliCatalogCommand,
  type CliCatalog,
  type CliCatalogCommand,
} from './catalog.js';
import {
  cliAccessSettingsOf,
  type CliAccessConfig,
  type CliAccessSettings,
} from './config.js';

export interface ResolvedCliBrand {
  /** Active CLI command name (override if set and editable, otherwise default). */
  readonly bin: string;
  /** Stored `agents.cli.bin` override, or `''` when using default. */
  readonly configuredBin: string;
  /** Packaged or deployment default command name. */
  readonly defaultBin: string;
  /** Underlying distribution product name served by `/api/agents/dist`. */
  readonly product: string;
  /** Active display name. */
  readonly displayName: string;
  /** Stored `agents.cli.displayName` override, or `''` when inheriting default. */
  readonly configuredDisplayName: string;
  /** Inherited display name (`client.app.title` -> packaged `cliBrand.displayName`). */
  readonly defaultDisplayName: string;
  /** Derived or packaged environment variable prefix (such as `ACME_CLI`). */
  readonly envPrefix: string;
  readonly hasSkills: boolean;
}

export interface CliArtifactInfo {
  readonly available: boolean;
  readonly source: 'tarball' | 'npm' | null;
  readonly version: string | null;
  readonly binEditable: boolean;
}

export interface CliAccessServiceOptions {
  /** `agents.cli` as configured now. */
  readonly config: () => CliAccessConfig | undefined;
  /** Live `client.app.title`, if configured. */
  readonly appTitle?: () => string | undefined;
  /** The plugin's agents services (for packaged `cli`, `cliBrand`, and `dist`). */
  readonly agents: () => Pick<Agents, 'cli' | 'cliBrand' | 'dist'>;
  readonly document: () => Promise<ApiDocument>;
  readonly commandsOf: (document: ApiDocument) => readonly CliCommand[];
  /** The application's base path, such as `/main`, or `''`. */
  readonly basePath: string;
}

export interface CliAccessService {
  settings(): CliAccessSettings;
  brand(): ResolvedCliBrand;
  artifactInfo(): Promise<CliArtifactInfo>;
  catalog(): Promise<CliCatalog>;
  matchCommand(
    method: string,
    requestPath: string,
  ): Promise<CliCatalogCommand | undefined>;
}

export function createCliAccessService(
  options: CliAccessServiceOptions,
): CliAccessService {
  const catalogs = new WeakMap<ApiDocument, CliCatalog>();
  const basePath = options.basePath.replace(/\/+$/u, '');

  const settings = (): CliAccessSettings =>
    cliAccessSettingsOf(options.config());

  const brand = (): ResolvedCliBrand => {
    const current = settings();
    const { cli, cliBrand } = options.agents();
    const product = cli.name;
    const defaultBin = cliBrand.bin || product;
    const isExternalNpm = cli.package.kind === 'npm';
    const configuredBin = !isExternalNpm && current.bin ? current.bin : '';
    const bin = configuredBin || defaultBin;
    const liveTitle = options.appTitle?.()?.trim() || undefined;
    const defaultDisplayName = liveTitle || cliBrand.displayName || defaultBin;
    const configuredDisplayName = current.displayName ?? '';
    const displayName = configuredDisplayName || defaultDisplayName;
    const envPrefix = configuredBin
      ? cliEnvPrefixOf(bin)
      : cliBrand.envPrefix || cliEnvPrefixOf(bin);
    return {
      bin,
      configuredBin,
      defaultBin,
      product,
      displayName,
      configuredDisplayName,
      defaultDisplayName,
      envPrefix,
      hasSkills: cliBrand.hasSkills,
    };
  };

  async function artifactInfo(): Promise<CliArtifactInfo> {
    const { cli, dist } = options.agents();
    const product = cli.name;
    const manifest = await dist.manifest();
    const tarball = manifest.products[product];
    if (tarball) {
      return {
        available: true,
        source: 'tarball',
        version: tarball.version,
        binEditable: cli.package.kind !== 'npm',
      };
    }
    const npm = await dist.npmPackage(product);
    if (npm) {
      return {
        available: true,
        source: 'npm',
        version: npm.version,
        binEditable: false,
      };
    }
    return {
      available: false,
      source: null,
      version: null,
      binEditable: cli.package.kind !== 'npm',
    };
  }

  async function catalog(): Promise<CliCatalog> {
    const document = await options.document();
    let built = catalogs.get(document);
    if (!built) {
      built = buildCliCatalog(document, options.commandsOf(document), basePath);
      catalogs.set(document, built);
    }
    return built;
  }

  async function matchCommand(
    method: string,
    requestPath: string,
  ): Promise<CliCatalogCommand | undefined> {
    return matchCliCatalogCommand(
      await catalog(),
      method,
      requestPath,
      basePath,
    );
  }

  return { settings, brand, artifactInfo, catalog, matchCommand };
}
