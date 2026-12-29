import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  RunParamsSchema,
  RunItemQuerySchema,
  RunItemSchema,
  RunItemListMetaSchema,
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

const userSyncListRunItems: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/runs/:runId/items',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncListRunItems',
          summary: 'List what a sync does',
          description: `What the preview expects, or what happened once the sync finished. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: listResponse(RunItemSchema, RunItemListMetaSchema),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No sync has this ID, or it was discarded (`USER_SYNC_RUN_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'The preview was replaced by another one (`USER_SYNC_PLAN_OUTDATED`).',
            ),
          },
        }),
        apiValidator('param', RunParamsSchema),
        apiValidator('query', RunItemQuerySchema),
        async (context) =>
          context.json(
            await runs.items(
              requestText(context),
              context.req.valid('param').runId,
              context.req.valid('query'),
            ),
          ),
      );
    return new Hono().route('/', router);
  });

export default userSyncListRunItems;
