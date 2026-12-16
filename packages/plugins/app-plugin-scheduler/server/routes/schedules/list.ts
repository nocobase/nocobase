import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  schedulerServiceToken,
  ScheduleNotFoundError,
  ScheduleListQuery,
  SchedulePageMeta,
  ScheduleSchema,
  tags,
  readDescription,
  requireSettings,
  scheduleNotFound,
} from '@nocobase/app-plugin-scheduler/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/scheduler/schedules`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const scheduler = container.resolve(schedulerServiceToken);
    const read = requireSettings('read');
    router
      .onError((error, context) =>
        apiErrorHandler(
          error instanceof ScheduleNotFoundError
            ? scheduleNotFound(error.scheduleId)
            : error,
          context,
        ),
      )
      .get(
        '/scheduler/schedules',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        read,
        describeRoute({
          tags,
          summary: 'List Schedules',
          operationId: 'schedulerListSchedules',
          description: `Pages by \`page\` and \`pageSize\`, ordered by title. \`meta.jobs\` describes the jobs configuration the Schedules run on, without credentials, and the Schedules removed from code that still await \`scheduler sync --finalize\`. ${readDescription}`,
          responses: {
            200: listResponse(ScheduleSchema, SchedulePageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', ScheduleListQuery),
        async (context) => {
          const { page, pageSize } = context.req.valid('query');
          const jobs = scheduler.jobs();
          // The page, the count and the Schedules removed from code are each read on their own: a page costs its rows,
          // not the whole application.
          const [items, total, removedFromCode] = await Promise.all([
            scheduler.list({ offset: (page - 1) * pageSize, limit: pageSize }),
            scheduler.count(),
            jobs ? scheduler.removedFromCode() : Promise.resolve([]),
          ]);
          return context.json({
            data: items,
            meta: {
              page,
              pageSize,
              total,
              ...(jobs ? { jobs: { ...jobs, removedFromCode } } : {}),
            },
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
