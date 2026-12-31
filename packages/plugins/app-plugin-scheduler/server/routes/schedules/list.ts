import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  listResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  ScheduleListQuery,
  SchedulePageMeta,
  ScheduleSchema,
  canManageSchedules,
  labelTranslator,
  noStore,
  readDescription,
  requireSettings,
  schedulerAdministrationToken,
  schedulerError,
  tags,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `GET /api/scheduler/schedules`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>(({ container }) => {
    const router = new Hono<AuthorizationEnv>();
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const scheduler = container.resolve(schedulerAdministrationToken);
    router
      .onError(async (error, context) =>
        apiErrorHandler(schedulerError(error), context),
      )
      .get(
        '/scheduler/schedules',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('read'),
        describeRoute({
          tags,
          summary: 'List Schedules',
          operationId: 'schedulerListSchedules',
          description: `Every Schedule a plugin registered with \`meta.visibility\` \`system\` or \`business\`, active first, then by title; pages by \`page\` and \`pageSize\`, narrowed by \`visibility\`. Titles are in the language of the request. \`meta.counts\` counts them by visibility and state, \`meta.canManage\` says whether the caller may change them, and \`meta.jobs\` describes the jobs configuration (without credentials), its queues and the history retention settings with where each comes from. ${readDescription}`,
          responses: {
            200: listResponse(ScheduleSchema, SchedulePageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ScheduleListQuery),
        async (context) => {
          const query = context.req.valid('query');
          return context.json(
            await scheduler.list(
              query,
              labelTranslator(context, container),
              await canManageSchedules(context),
            ),
          );
        },
      );
    return new Hono().route('/', router);
  });

export default route;
