import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  SourceParamsSchema,
  PagingQuerySchema,
  IgnoredItemSchema,
  ListMetaSchema,
  requestText,
  AGENT_READ_OPT_OUT,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const userSyncListIgnoredItems: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/sources/:sourceId/ignoredItems',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncListIgnoredItems',
          summary: 'List what a source always ignores',
          description: `The people that were set to be always ignored for the directory the source points at now. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: listResponse(IgnoredItemSchema, ListMetaSchema),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
          },
        }),
        apiValidator('param', SourceParamsSchema),
        apiValidator('query', PagingQuerySchema),
        async (context) =>
          context.json(
            await runs.ignoredItems(
              requestText(context),
              context.req.valid('param').sourceId,
              context.req.valid('query'),
            ),
          ),
      );
    return new Hono().route('/', router);
  });

export default userSyncListIgnoredItems;
