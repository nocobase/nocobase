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
  RestoreIgnoredSchema,
  requestText,
  actorOf,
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
  emptyResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncRestoreIgnored: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/sources/:sourceId/restoreIgnored',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncRestoreIgnored',
          summary: 'Stop ignoring people of a source',
          description: `The next sync asks about them again. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            204: emptyResponse(),
            ...apiErrorResponses,
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Stop ignoring people of a source',
          action: 'update',
          resource: 'resource:userSync',
          target: (context) => ({
            collection: 'userSync.sources',
            key: context.req.param('sourceId'),
          }),
        }),
        apiValidator('param', SourceParamsSchema),
        apiValidator('json', RestoreIgnoredSchema),
        async (context) => {
          await runs.restoreIgnored(
            requestText(context),
            context.req.valid('param').sourceId,
            context.req.valid('json'),
            actorOf(context),
          );
          return context.body(null, 204);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncRestoreIgnored;
