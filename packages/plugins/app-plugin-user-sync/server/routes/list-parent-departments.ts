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
  ParentDepartmentQuerySchema,
  ParentDepartmentSchema,
  TotalMetaSchema,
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

const userSyncListParentDepartments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/parentDepartments',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncListParentDepartments',
          summary: 'List the departments a source can sync into',
          description: `Every department, with the reason why the source cannot use it. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: listResponse(ParentDepartmentSchema, TotalMetaSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ParentDepartmentQuerySchema),
        async (context) => {
          const data = await sources.parentDepartments(
            requestText(context),
            context.req.valid('query').sourceId,
          );
          return context.json({ data, meta: { total: data.length } });
        },
      );
    return new Hono().route('/', router);
  });

export default userSyncListParentDepartments;
