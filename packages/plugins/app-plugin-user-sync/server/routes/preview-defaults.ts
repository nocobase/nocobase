import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  requestText,
  sourceServiceToken,
  USER_SYNC_MANAGE,
  userSyncCli,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  SourceTypeParamsSchema,
  DefaultsPreviewInputSchema,
  DefaultsPreviewSchema,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  dataResponse,
} from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncPreviewDefaults: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/sourceTypes/:type/previewDefaults',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncPreviewDefaults',
          summary: 'Preview the default options of a sync source',
          description: `Works the defaults out from a connection or an authenticator, without connecting to the source or saving anything. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          responses: {
            200: dataResponse(DefaultsPreviewSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The type or authenticator does not exist (`USER_SYNC_SOURCE_INVALID`), or its settings are incomplete (`USER_SYNC_CONNECTION_FAILED`).',
            ),
          },
        }),
        describeAudit(false),
        apiValidator('param', SourceTypeParamsSchema),
        apiValidator('json', DefaultsPreviewInputSchema),
        async (context) =>
          context.json({
            data: await sources.previewDefaults(
              requestText(context),
              context.req.valid('param').type,
              context.req.valid('json'),
            ),
          }),
      );
    return new Hono().route('/', router);
  });

export default userSyncPreviewDefaults;
