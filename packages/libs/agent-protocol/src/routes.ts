/**
 * Where each message is sent. Paths are relative to the application's origin (including any base path the
 * application is served under). `:runId`, `:jobId` and the like are path parameters; fill them with `routePath`.
 *
 * The agents plugin's endpoints are under its namespace `/api/agents`: the runner
 * protocol under `/api/agents/runners` (a run's own endpoints, skills and mounts there too, served under the runner's
 * key), the distribution under `/api/agents/dist`, the run's own under `/api/agents/runs/current`, and the CLI's custom
 * commands under `/api/agents/cli`; the CLI's manifest is the application's, `GET /api/cli/manifest`.
 *
 * Every JSON answer is `{ data }` (`{ data, meta }` for a list); a failure is the standard error body (`errors.ts`).
 *
 * Headers:
 *
 * - Every request sends `content-type: application/json` (except a multipart command upload).
 * - Runner endpoints send `HEADERS.protocol` with `PROTOCOL_VERSION` and authenticate with `HEADERS.runnerKey`, except
 *   `register`, which carries its one-time registration token in the body.
 * - Run endpoints authenticate with `HEADERS.runToken`; they are what the CLI calls during a run.
 * - CLI endpoints accept `HEADERS.runToken` during a run, or a personal API key (`x-api-key`) for a person; so does every
 *   API route whose security lists the run token.
 *
 * No other header is required, and credentials never travel in a query string.
 */
export const RUNNER_BASE = '/api/agents/runners';
export const RUN_BASE = '/api/agents/runs/current';
export const CLI_BASE = '/api/agents/cli';

export const RUNNER_ROUTES = {
  /** POST gzip NDJSON DiagnosticsRecord stream; runner-key authenticated, one-use request. */
  diagnostics: '/api/agents/runners/diagnostics/:requestId',
  /** `POST` `RegisterRequest` → `RegisterResponse`. */
  register: '/api/agents/runners/register',
  /** `POST` `HeartbeatRequest` → `HeartbeatResponse`. */
  heartbeat: '/api/agents/runners/heartbeat',
  /** `POST` `ClaimRequest` → `ClaimResponse`; `?wait=true` holds the request up to `pollTimeoutMs` when there is no work. */
  claim: '/api/agents/runners/claim',
  /** `POST` `LeaseRequest` → `LeaseResponse`. */
  lease: '/api/agents/runners/runs/:runId/lease',
  /** `POST` `StartRequest` → `StartResponse`. */
  start: '/api/agents/runners/runs/:runId/start',
  /** `POST` `EventsRequest` → `EventsResponse`. */
  events: '/api/agents/runners/runs/:runId/events',
  /** `GET` → `StatusResponse`. */
  status: '/api/agents/runners/runs/:runId/status',
  /** `POST` `CompleteRequest` → `FinishResponse`. */
  complete: '/api/agents/runners/runs/:runId/complete',
  /** `POST` `FailRequest` → `FinishResponse`. */
  fail: '/api/agents/runners/runs/:runId/fail',
  /** `POST` `CancelAckRequest` → `FinishResponse`. */
  cancelAck: '/api/agents/runners/runs/:runId/cancelAck',
  /** `GET` → `SkillBundle`: one of the run's skills (`RunSkill.bundleUrl`), while the runner holds the run. */
  skill: '/api/agents/runners/runs/:runId/skills/:slug',
  /** `GET` → `MountBundle`: one of the run's mounts (`RunMount.bundleUrl`), while the runner holds the run. */
  mount: '/api/agents/runners/runs/:runId/mounts/:name',
  /**
   * `POST` `GitCredentialRequest` → `GitCredential`: one of the run's `RunGit.onDemand` repositories' credential, while
   * the runner holds that attempt of the run (`gitCredentials` feature). Fails `REPO_ACCESS_UNAVAILABLE` (try again
   * later) or `REPO_ACCESS_DENIED` (the application will not issue one), and `LEASE_LOST`, `RUN_NOT_ACTIVE` or
   * `RUN_NOT_OWNED` once the run is not this runner's.
   */
  gitCredential: '/api/agents/runners/runs/:runId/gitCredentials',
  /**
   * `POST` `NpmCredentialRequest` → `NpmCredential`: the token for NocoBase's private npm registry
   * (`NOCOBASE_NPM_REGISTRY`), or null when the application has none, while the runner holds that attempt of the run
   * (`npmCredentials` feature). Fails `LEASE_LOST`, `RUN_NOT_ACTIVE` or `RUN_NOT_OWNED` once the run is not this
   * runner's.
   */
  npmCredential: '/api/agents/runners/runs/:runId/npmCredentials',
  /** `POST` `{}` → `JobLeaseResponse`: renews a job's lease. Jobs (`jobs.ts`) are claimed through `claim`. */
  jobLease: '/api/agents/runners/jobs/:jobId/lease',
  /** `POST` `JobStartRequest` → `JobLeaseResponse`. */
  jobStart: '/api/agents/runners/jobs/:jobId/start',
  /** `POST` `JobEventsRequest` → `EventsResponse`. */
  jobEvents: '/api/agents/runners/jobs/:jobId/events',
  /** `GET` → `JobStatusResponse`. */
  jobStatus: '/api/agents/runners/jobs/:jobId/status',
  /** `POST` `JobCompleteRequest` → `JobFinishResponse`. */
  jobComplete: '/api/agents/runners/jobs/:jobId/complete',
  /** `POST` `JobFailRequest` → `JobFinishResponse`. */
  jobFail: '/api/agents/runners/jobs/:jobId/fail',
  /** `POST` `{}` → `JobFinishResponse`. */
  jobCancelAck: '/api/agents/runners/jobs/:jobId/cancelAck',
  /**
   * `POST` `WorkspacesRequest` → `WorkspacesResponse`: the runner's working directories, and which of them may go
   * (`workspaces.ts`). Only to an application whose heartbeat answer carries `workspaces`.
   */
  workspaces: '/api/agents/runners/workspaces',
} as const;

/**
 * Distribution (`dist.ts`): the runner and the application's CLI as standalone tarballs, and the install script.
 * The script itself needs no credential; everything else accepts a runner key, an unused registration token
 * (`HEADERS.registrationToken`, so the install script can download before it registers), a download token
 * (`HEADERS.downloadToken`, the CLI alone for one platform), or a signed-in person.
 */
export const DIST_BASE = '/api/agents/dist';

export interface DistRoutes<Base extends string = string> {
  /** `GET` → the installer (`text/x-shellscript`); no credential. */
  readonly installScript: `${Base}/installScript`;
  /** `GET` → `DistManifest`. */
  readonly manifest: `${Base}/manifest`;
  /**
   * `GET` → `DistArtifact`: the current version of `:product` for `:target`, or 404 `PLATFORM_UNSUPPORTED`.
   * `?format=env` answers `key=value` lines (`version`, `url`, `sha256`, `size`) for a shell to read.
   */
  readonly resolve: `${Base}/products/:product/targets/:target`;
  /** `GET` → the tarball bytes, with `x-checksum-sha256`. An artifact's `url` names it. */
  readonly file: `${Base}/products/:product/versions/:version/files/:file`;
  /** `POST` → a short-lived token a signed-in person hands to the installer (`HEADERS.downloadToken`). */
  readonly downloadTokens: `${Base}/downloadTokens`;
}

function distRoutesAt<Base extends string>(prefix: Base): DistRoutes<Base> {
  return {
    installScript: `${prefix}/installScript`,
    manifest: `${prefix}/manifest`,
    resolve: `${prefix}/products/:product/targets/:target`,
    file: `${prefix}/products/:product/versions/:version/files/:file`,
    downloadTokens: `${prefix}/downloadTokens`,
  };
}

export const DIST_ROUTES: DistRoutes<typeof DIST_BASE> =
  distRoutesAt(DIST_BASE);

/** Distribution paths relative to the application URL. The base excludes the application's own mount path. */
export function distRoutes(base: string = DIST_BASE): DistRoutes {
  if (base === DIST_BASE) return DIST_ROUTES;
  const prefix = base.replace(/\/+$/u, '');
  if (
    !/^(?:\/[A-Za-z0-9._~-]+)+$/u.test(prefix) ||
    prefix.split('/').some((segment) => segment === '.' || segment === '..')
  )
    throw new Error(
      'The distribution base must be an application-relative path such as /api/agents/dist.',
    );

  return distRoutesAt(prefix);
}

export const RUN_ROUTES = {
  /** `GET` → `RunSelf`: the run the token belongs to, with its pending input. */
  self: '/api/agents/runs/current',
  /** `GET` → what the application knows about the run's subject, as it chooses to describe it. */
  context: '/api/agents/runs/current/context',
} as const;

export const CLI_ROUTES = {
  /**
   * `GET` → the application's command manifest for the caller (`CliManifest` of `@nocobase/app-server/router`): every
   * command its API document describes, each an API route.
   */
  manifest: '/api/cli/manifest',
} as const;

/** `path` with its `:name` parameters replaced, URI-encoded. */
export function routePath(
  path: string,
  params: Readonly<Record<string, string>>,
): string {
  return path.replace(/:([A-Za-z]+)/gu, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : encodeURIComponent(value);
  });
}
