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
  SourceCreateSchema,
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
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { Hono } from 'hono';

const userSyncCreateSource: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/sources',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncCreateSource',
          summary: 'Add a sync source',
          description: `Checks every setting and saves the source, and creates the department its settings ask for. It starts no sync. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          responses: {
            201: dataResponse(SourceDetailSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A setting breaks a rule (`USER_SYNC_SOURCE_INVALID`, with `metadata.path`), or the application cannot save settings (`USER_SYNC_SETTINGS_READ_ONLY`, `CONFIG_STORE_DISABLED`) or secrets (`CONFIG_SECRET_REQUIRES_SEALED_STORE`).',
            ),
            409: apiErrorResponse(
              409,
              'Another source has the name (`USER_SYNC_SOURCE_NAME_TAKEN`) or uses the authenticator (`USER_SYNC_AUTHENTICATOR_TAKEN`), the parent has another department with the name of the one to create (`USER_SYNC_DEPARTMENT_NAME_TAKEN`), or other settings kept changing (`USER_SYNC_SOURCE_CHANGED`).',
            ),
          },
        }),
        describeAudit({
          operationName: 'Add a sync source',
          action: 'create',
          resource: 'resource:userSync',
          resolveTargets: ({ response }) => ({
            targets: [
              {
                collection: 'userSync.sources',
                key: auditRecordKey(response, 'data', 'id'),
              },
            ],
          }),
        }),
        apiValidator('json', SourceCreateSchema),
        async (context) => {
          const data = await sources.create(
            requestText(context),
            context.req.valid('json'),
            context.get('auth')!.user.id,
          );
          return context.json({ data }, 201);
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncCreateSource;
