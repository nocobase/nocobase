import { HEADERS, ProtocolError } from '@nocobase/agent-protocol';
import {
  authenticationToken,
  type Auth,
  type AuthEnv,
  type AuthSession,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import { createAppPaths } from '@nocobase/app-server/config';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import type {
  AuthorizationIdentity,
  AuthorizationRequest,
} from '@nocobase/authorization/core';
import { ServiceContainer } from '@nocobase/service-provider';
import { Hono, type MiddlewareHandler } from 'hono';
import { runCredentialResolver, routes } from '../../server/testing.js';
import type { Agents } from '../../server/composition.js';
import {
  agentsAccessToken,
  agentsToken,
  cliAccessServiceToken,
  mcpServiceToken,
  skillPolicyToken,
  usagePolicyToken,
  type CliAccessConfig,
  type SkillPolicy,
  type UsagePolicy,
} from '../../server/tokens.js';
import type { Scope } from '../../shared/access.js';
import { createCliAccessService } from '../../server/cli-access/service.js';
import { createMcpService } from '../../server/mcp/service.js';

/** A disabled MCP Server with nothing to offer; its routes are covered in tests/mcp.test.ts. */
function disabledMcpService(app: AppPluginApplication) {
  return createMcpService({
    config: () => undefined,
    document: () =>
      Promise.resolve({
        openapi: '3.1.0',
        info: { title: 'Test', version: '0.0.0' },
      }),
    commandsOf: () => [],
    offeredTo: () => [],
    callerOf: () => Promise.resolve(undefined),
    dispatch: () => Promise.resolve(new Response(null, { status: 404 })),
    basePath: app.publicBasePath ?? '',
  });
}

/** A CLI access service for test routers that do not bind `AgentsProvider`; defaults enabled for distribution tests. */
function defaultTestCliAccessService(
  app: AppPluginApplication,
  cliConfig: CliAccessConfig = { enabled: true },
) {
  return createCliAccessService({
    config: () => cliConfig,
    agents: () => app.container.resolve(agentsToken),
    document: () =>
      Promise.resolve({
        openapi: '3.1.0',
        info: { title: 'Test', version: '0.0.0' },
      }),
    commandsOf: () => [],
    basePath: app.publicBasePath ?? '',
  });
}

export async function createAgentsRouter(
  app: AppPluginApplication,
  contributions = routes,
  router = new Hono(),
): Promise<Hono> {
  if (!app.container.has(mcpServiceToken))
    app.container.instance(mcpServiceToken, disabledMcpService(app));
  if (!app.container.has(cliAccessServiceToken))
    app.container.instance(
      cliAccessServiceToken,
      defaultTestCliAccessService(app),
    );
  for (const contribution of contributions)
    router.route('/', await contribution.createRouter(app));
  return router;
}

/** Mount the same endpoint contributions as the plugin, under the router's API prefix. */
export const apiRoutes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) => createAgentsRouter(app));

/** Supply the host services for the API fixture. The Agents guards still run on each production route. */
export function createAgentsTestApplication(
  agents: Agents,
  options: {
    readonly defaultUser?: string;
    readonly allowAllChats?: boolean;
    readonly publicBasePath?: string;
    readonly publicOrigin?: string;
    readonly skillPolicy?: SkillPolicy;
    readonly usagePolicy?: UsagePolicy;
  } = {},
): AppPluginApplication {
  const config = {
    get: (key: string) =>
      key === 'app' ? { publicOrigin: options.publicOrigin } : undefined,
  } as AppPluginApplication['config'];
  const container = new ServiceContainer();
  const fields = (request: Request, header: string) =>
    (request.headers.get(header) ?? '').split(',').filter(Boolean);
  const requests = new WeakMap<AuthorizationIdentity, Request>();
  const unrestricted = 'test-unrestricted';
  const resolveRun = runCredentialResolver(agents);
  container.instance(authenticationToken, {
    required:
      ({ scopedKeys = false } = {}): MiddlewareHandler<AuthEnv> =>
      async (context, next) => {
        const request = context.req.raw;
        const credential = scopedKeys
          ? await resolveRun(request.headers)
          : undefined;
        const id =
          credential?.userId ??
          request.headers.get('x-test-user') ??
          options.defaultUser;
        if (!id) throw new ProtocolError('UNAUTHORIZED', 'Sign in first.');
        context.set('auth', {
          user: { id },
          ...(credential ? { credential } : {}),
        } as AuthSession);
        await next();
      },
    isScopedSession: async (auth: AuthSession) => Boolean(auth?.credential),
    credentialRouteDecision: async () => undefined,
  } satisfies Partial<
    Pick<Auth, 'required' | 'isScopedSession' | 'credentialRouteDecision'>
  > as Auth);
  container.instance(authorizationToken, {
    middleware: (): MiddlewareHandler<AuthEnv> => async (context, next) => {
      const auth = context.get('auth')!;
      const request = context.req.raw;
      const roles = fields(request, 'x-test-roles');
      if (
        options.allowAllChats ||
        request.headers.get('x-test-unrestricted') === 'yes'
      )
        roles.push(unrestricted);
      const identity: AuthorizationIdentity = {
        principal: { type: 'user', id: auth.user.id },
        subjects: roles.map((id) => ({ type: 'role', id })),
      };
      requests.set(identity, request);
      const grants = auth.credential ? [] : fields(request, 'x-test-can');
      context.set(
        'authz' as never,
        {
          identity,
          can: async ({ resource, action }: AuthorizationRequest) =>
            grants.includes(`${resource.id}/${action}`) ||
            (action === 'read' && grants.includes(`${resource.id}/manage`)),
        } as never,
      );
      await next();
    },
    permissionSets: {
      list: async () => [{ key: 'staff' }, { key: 'internal' }],
      getEffective: async ({ subjects }: AuthorizationIdentity) =>
        (subjects ?? []).map(({ id: key }) => ({ key })),
      protection: (key: string) => ({
        hidden: key === 'internal',
        unrestricted: key === unrestricted,
      }),
    },
  } as unknown as AppAuthorization);
  container.instance(agentsAccessToken, {
    scopeOf: async (identity, key) => {
      const request = requests.get(identity)!;
      if (request.headers.has(HEADERS.runToken)) return 'none';
      const entry = fields(request, 'x-test-scope').find((entry) =>
        entry.startsWith(`${key}=`),
      );
      const level = entry?.slice(key.length + 1) ?? 'none';
      return level === 'related'
        ? { users: [identity.principal.id] }
        : (level as Scope);
    },
  });
  container.instance(agentsToken, agents);
  if (options.skillPolicy)
    container.instance(skillPolicyToken, options.skillPolicy);
  if (options.usagePolicy)
    container.instance(usagePolicyToken, options.usagePolicy);

  return {
    appName: 'test',
    publicBasePath: options.publicBasePath ?? '',
    config,
    paths: createAppPaths({ rootDir: import.meta.dirname }),
    router: new Hono(),
    container,
  };
}
