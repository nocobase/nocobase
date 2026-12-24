// Who the business commands act as, and where they go. Inside a run's working directory the CLI is the run (the token
// in the run's credentials file); anywhere else it is the user who signed in. Command and manifest paths are relative
// to the server's origin (they already include any base path the application is served under).
import { EXIT_CODES, HEADERS } from '@nocobase/agent-protocol';

import {
  appCliConfig,
  appCliPaths,
  manifestPathOf,
  type AppCliConfig,
  type AppCliPaths,
} from '../config.ts';
import {
  credentialHeaders,
  findRunCredentials,
  peekUserConfig,
  readRunCredentials,
  readUserConfig,
} from '../lib/credentials.ts';
import { globalFlags } from '../lib/globals.ts';
import { UsageError } from '../lib/command.ts';

export interface Session {
  readonly kind: 'run' | 'user';
  readonly profile?: string | undefined;
  /** As configured: `https://host/app`. */
  readonly server: string;
  readonly headers: Readonly<Record<string, string>>;
  /** Where the manifest is, relative to the origin. */
  readonly manifestPath: string;
  /** Separates cached manifests: one per run, one for the user. */
  readonly cacheKey: string;
}

/** `path` (origin-relative, or relative to the server when it has no leading slash) as a URL. */
export function urlFor(server: string, path: string): URL {
  const base = new URL(server.endsWith('/') ? server : `${server}/`);
  return path.startsWith('/')
    ? new URL(path, base.origin)
    : new URL(path, base);
}

/** A route of the server (`/api/...`) below the base path its address has, such as `/app/api/...`. */
export function serverPath(server: string, route: string): string {
  const base = new URL(server).pathname.replace(/\/+$/u, '');
  return `${base}${route.startsWith('/') ? '' : '/'}${route}`;
}

/** The manifest path the server would give for a server address with a base path. */
function defaultManifestPath(server: string, config: AppCliConfig): string {
  return serverPath(server, manifestPathOf(config));
}

/** Says the request comes from the command line, which the server's CLI access settings apply to. */
const CLIENT_TAG = { 'x-nocobase-client': 'cli' } as const;

/** The session for `cwd`, or undefined when the CLI is neither in a run nor signed in. */
export async function currentSession(
  cwd: string = process.cwd(),
  paths: AppCliPaths = appCliPaths(),
  config: AppCliConfig = appCliConfig(),
): Promise<Session | undefined> {
  const sessionId = config.envPrefix
    ? process.env[`${config.envPrefix}_AGENT_SESSION`]
    : undefined;
  if (sessionId !== undefined) {
    const profile = process.env[`${config.envPrefix}_PROFILE`];
    if (
      !sessionId ||
      !profile ||
      (globalFlags().profile !== undefined && globalFlags().profile !== profile)
    )
      throw new UsageError(
        'A session agent must use the bridge-selected profile and session.',
        EXIT_CODES.auth,
      );
    const user = await readUserConfig({
      paths,
      config,
      profile,
      profileOnly: true,
    });
    if (!user)
      throw new UsageError(
        'The session profile is no longer signed in. Sign in again before continuing.',
        EXIT_CODES.auth,
      );
    return {
      kind: 'user',
      profile,
      server: user.server,
      headers: {
        ...CLIENT_TAG,
        ...credentialHeaders(user),
        'x-nb-agent-session': sessionId,
      },
      manifestPath: defaultManifestPath(user.server, config),
      cacheKey: `user:${profile}`,
    };
  }
  const runFile = findRunCredentials(cwd, config);
  if (runFile !== undefined) {
    const run = await readRunCredentials(runFile);
    return {
      kind: 'run',
      server: run.server,
      headers: { ...CLIENT_TAG, [HEADERS.runToken]: run.token },
      manifestPath: run.manifestUrl || defaultManifestPath(run.server, config),
      cacheKey: `run-${run.runId}`,
    };
  }
  const user = await readUserConfig({
    paths,
    config,
    profile: globalFlags().profile,
  });
  if (user === undefined) return undefined;
  return {
    kind: 'user',
    profile: user.profile,
    server: user.server,
    headers: { ...CLIENT_TAG, ...credentialHeaders(user) },
    manifestPath: defaultManifestPath(user.server, config),
    cacheKey: `user:${user.profile ?? 'env'}`,
  };
}

/** Where the session's manifest is cached, found without reading any key: what completion reads. */
export async function peekSession(
  cwd: string = process.cwd(),
  paths: AppCliPaths = appCliPaths(),
  config: AppCliConfig = appCliConfig(),
): Promise<Pick<Session, 'server' | 'cacheKey'> | undefined> {
  const runFile = findRunCredentials(cwd, config);
  if (runFile !== undefined) {
    const run = await readRunCredentials(runFile).catch(() => undefined);
    return run
      ? { server: run.server, cacheKey: `run-${run.runId}` }
      : undefined;
  }
  const user = await peekUserConfig({
    paths,
    config,
    profile: globalFlags().profile,
  });
  return user
    ? { server: user.server, cacheKey: `user:${user.profile ?? 'env'}` }
    : undefined;
}
