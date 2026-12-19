import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  schedulerServiceToken,
  ScheduleNotFoundError,
  ScheduleDetailSchema,
  ScheduleParams,
  tags,
  scheduleNotFoundResponse,
  readDescription,
  requireSettings,
  scheduleNotFound,
} from '@nocobase/app-plugin-scheduler/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `GET /api/scheduler/schedules/:scheduleId`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const scheduler = container.resolve(schedulerServiceToken);
    const scheduleParams = apiValidator('param', ScheduleParams);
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
        '/scheduler/schedules/:scheduleId',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        read,
        describeRoute({
          tags,
          summary: 'Get a Schedule',
          operationId: 'schedulerGetSchedule',
          description: `The Schedule with its next firings in \`upcomingRuns\`. ${readDescription}`,
          responses: {
            200: dataResponse(ScheduleDetailSchema),
            ...apiErrorResponses,
            404: scheduleNotFoundResponse,
          },
        }),
        scheduleParams,
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          const item = await scheduler.detail(scheduleId);
          if (!item) throw scheduleNotFound(scheduleId);
          return context.json({ data: item });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
