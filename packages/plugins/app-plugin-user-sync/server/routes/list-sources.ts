import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  requestText,
  sourceServiceToken,
  USER_SYNC_MANAGE,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  SourceListQuerySchema,
  SourceSummarySchema,
  SourceListMetaSchema,
  AGENT_READ_OPT_OUT,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiValidator,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const userSyncListSources: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/sources',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncListSources',
          summary: 'List sync sources',
          description: userSyncDescription,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: listResponse(SourceSummarySchema, SourceListMetaSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', SourceListQuerySchema),
        async (context) => {
          const { data, meta } = await sources.list(
            requestText(context),
            context.req.valid('query'),
          );
          return context.json({ data, meta });
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncListSources;
