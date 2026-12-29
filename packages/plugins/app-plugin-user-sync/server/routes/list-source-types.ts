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
  SourceTypeSchema,
  SourceTypeListMetaSchema,
  AGENT_READ_OPT_OUT,
} from '@nocobase/app-plugin-user-sync/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const userSyncListSourceTypes: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const authz = container.resolve(authorizationToken);
    const sources = container.resolve(sourceServiceToken);
    const router = new Hono<UserSyncEnv>()
      .onError(userSyncErrorHandler(config))
      .get(
        '/userSync/sourceTypes',
        container.resolve(authenticationToken).required({ scopedKeys: true }),
        authz.middleware(),
        authz.guard(USER_SYNC_MANAGE),
        describeRoute({
          ...cliRoute(false),
          operationId: 'userSyncListSourceTypes',
          summary: 'List the kinds of sync source',
          description: `What the enabled source plugins offer, with their fields and the authenticators to choose from. ${userSyncDescription}`,
          tags: ['UserSync'],
          security: userSyncSecurity,
          'x-agent-read-opt-out': AGENT_READ_OPT_OUT,
          responses: {
            200: listResponse(SourceTypeSchema, SourceTypeListMetaSchema),
            ...apiErrorResponses,
          },
        }),
        (context) => context.json(sources.listTypes(requestText(context))),
      );
    return new Hono().route('/', router);
  });

export default userSyncListSourceTypes;
