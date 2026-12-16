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
  ScheduleParams,
  ScheduleSchema,
  tags,
  scheduleNotFoundResponse,
  manageDescription,
  requireSettings,
  scheduleNotFound,
} from '@nocobase/app-plugin-scheduler/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
/** `POST /api/scheduler/schedules/:scheduleId/enable`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono<AuthorizationEnv>();

    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const scheduler = container.resolve(schedulerServiceToken);
    const scheduleParams = apiValidator('param', ScheduleParams);
    const manage = requireSettings('manage');
    router
      .onError((error, context) =>
        apiErrorHandler(
          error instanceof ScheduleNotFoundError
            ? scheduleNotFound(error.scheduleId)
            : error,
          context,
        ),
      )
      .post(
        '/scheduler/schedules/:scheduleId/enable',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        manage,
        describeRoute({
          tags,
          summary: 'Enable a Schedule',
          operationId: 'schedulerEnableSchedule',
          description: `Switches the Schedule on and plans its next firing when its lifecycle is active. ${manageDescription}`,
          responses: {
            200: dataResponse(ScheduleSchema, 'The Schedule after the change.'),
            ...apiErrorResponses,
            404: scheduleNotFoundResponse,
          },
        }),
        scheduleParams,
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          return context.json({
            data: await scheduler.setEnabled(scheduleId, true),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
