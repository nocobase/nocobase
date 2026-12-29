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
  SourceTestSchema,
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

const userSyncTestConnection: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/sources/testConnection',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncTestConnection',
          summary: 'Test the connection of a sync source',
          description: `Tries settings without saving them, for at most 20 seconds. Each person may run 10 tests a minute. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          responses: {
            204: emptyResponse(),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The source refused or could not be reached (`USER_SYNC_CONNECTION_FAILED`, with `metadata.code`), a setting is not valid (`USER_SYNC_SOURCE_INVALID`), or the address leads to another server and the secret has to be entered again (`USER_SYNC_SECRET_REQUIRED`).',
            ),
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
            429: apiErrorResponse(
              429,
              'Too many tests in a minute (`USER_SYNC_TEST_LIMIT`).',
            ),
          },
        }),
        describeAudit(false),
        apiValidator('json', SourceTestSchema),
        async (context) => {
          await sources.test(
            requestText(context),
            context.req.valid('json'),
            context.get('auth')!.user.id,
          );
          return context.body(null, 204);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncTestConnection;
