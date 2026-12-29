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
  SourceParamsSchema,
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

const userSyncDeleteSource: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .delete(
        '/userSync/sources/:sourceId',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncDeleteSource',
          summary: 'Delete a sync source',
          description: `Deletes the settings of the source and the links to its records. Synced users, departments and the history are kept. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          responses: {
            204: emptyResponse(),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The deployment defines the source, or the application cannot save settings (`USER_SYNC_SETTINGS_READ_ONLY`, `CONFIG_STORE_DISABLED`).',
            ),
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'The source is being written (`USER_SYNC_WRITING`) or was changed meanwhile (`USER_SYNC_SOURCE_CHANGED`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Delete a sync source',
          action: 'delete',
          resource: 'resource:userSync',
          target: (context) => ({
            collection: 'userSync.sources',
            key: context.req.param('sourceId'),
          }),
        }),
        apiValidator('param', SourceParamsSchema),
        async (context) => {
          await sources.remove(
            requestText(context),
            context.req.valid('param').sourceId,
            context.get('auth')!.user.id,
          );
          return context.body(null, 204);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncDeleteSource;
