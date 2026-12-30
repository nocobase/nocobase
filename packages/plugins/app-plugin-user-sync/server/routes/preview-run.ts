import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  runServiceToken,
  USER_SYNC_MANAGE,
  userSyncCli,
  userSyncDescription,
  userSyncErrorHandler,
  userSyncSecurity,
  type UserSyncEnv,
  RunParamsSchema,
  PreviewInputSchema,
  PreviewSchema,
  requestText,
  actorOf,
  previewLimit,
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

const userSyncPreviewRun: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const runs = container.resolve(runServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .post(
        '/userSync/runs/:runId/preview',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...userSyncCli,
          operationId: 'userSyncPreviewRun',
          summary: 'Preview a sync',
          description: `Works out what the sync would do with these choices and replaces the preview before. No account is changed. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,

          responses: {
            200: dataResponse(PreviewSchema),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'A choice cannot be made (`USER_SYNC_CHOICE_INVALID`, with `metadata.kind` and `metadata.items`).',
            ),
            409: apiErrorResponse(
              409,
              'The sync was replaced or is no longer a draft (`USER_SYNC_RUN_SUPERSEDED`), its source changed (`USER_SYNC_RUN_SOURCE_CHANGED`), or its preview kept changing (`USER_SYNC_PLAN_OUTDATED`).',
            ),
            413: apiErrorResponse(
              413,
              'The choices take more than 8 MB (`BODY_TOO_LARGE`).',
            ),
          },
        }),
        describeAudit(false),
        previewLimit,
        apiValidator('param', RunParamsSchema),
        apiValidator('json', PreviewInputSchema),
        async (context) => {
          const data = await runs.preview(
            requestText(context),
            context.req.valid('param').runId,
            context.req.valid('json'),
            actorOf(context),
          );
          return context.json({ data });
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncPreviewRun;
