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
  SourceParamsSchema,
  SourceUpdateSchema,
  SourceDetailSchema,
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

const userSyncUpdateSource: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .patch(
        '/userSync/sources/:sourceId',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncUpdateSource',
          summary: 'Change a sync source',
          description: `Changes only the settings given, and creates the department they ask for unless it was created before. A secret that is empty or left out keeps the saved one, which an address on another server does not allow. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          responses: {
            200: dataResponse(SourceDetailSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A setting breaks a rule (`USER_SYNC_SOURCE_INVALID`, with `metadata.path`), the source would point at another directory although data was written (`USER_SYNC_SOURCE_IDENTITY_LOCKED`), an address changes to another server without its secret being entered again (`USER_SYNC_SECRET_REQUIRED`, with `metadata.fields`), or the application cannot save settings (`USER_SYNC_SETTINGS_READ_ONLY`, `CONFIG_STORE_DISABLED`).',
            ),
            404: apiErrorResponse(
              404,
              'No source has this ID (`USER_SYNC_SOURCE_NOT_FOUND`).',
            ),
            409: apiErrorResponse(
              409,
              'The source changed since `version` was read (`USER_SYNC_SOURCE_CHANGED`), is being written (`USER_SYNC_WRITING`), or its name, its authenticator or the name of the department to create is taken (`USER_SYNC_SOURCE_NAME_TAKEN`, `USER_SYNC_AUTHENTICATOR_TAKEN`, `USER_SYNC_DEPARTMENT_NAME_TAKEN`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Change a sync source',
          action: 'update',
          resource: 'resource:userSync',
          target: (context) => ({
            collection: 'userSync.sources',
            key: context.req.param('sourceId'),
          }),
        }),
        apiValidator('param', SourceParamsSchema),
        apiValidator('json', SourceUpdateSchema),
        async (context) =>
          context.json({
            data: await sources.update(
              requestText(context),
              context.req.valid('param').sourceId,
              context.req.valid('json'),
              context.get('auth')!.user.id,
            ),
          }),
      );
    return new Hono().route('/', router);
  });

export default userSyncUpdateSource;
