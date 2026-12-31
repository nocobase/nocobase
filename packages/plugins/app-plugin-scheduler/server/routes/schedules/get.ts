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
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  ScheduleDetailSchema,
  ScheduleParams,
  labelTranslator,
  noStore,
  readDescription,
  requireSettings,
  scheduleNotFoundResponse,
  schedulerAdministrationToken,
  schedulerError,
  tags,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `GET /api/scheduler/schedules/:scheduleId`. */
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
        '/scheduler/schedules/:scheduleId',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('read'),
        describeRoute({
          tags,
          summary: 'Get a Schedule',
          operationId: 'schedulerGetSchedule',
          description: `The Schedule with its next planned runs in \`upcomingRuns\`, at most three. ${readDescription}`,
          responses: {
            200: dataResponse(ScheduleDetailSchema),
            ...apiErrorResponses,
            404: scheduleNotFoundResponse,
          },
        }),
        apiValidator('param', ScheduleParams),
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          return context.json({
            data: await scheduler.detail(
              scheduleId,
              labelTranslator(context, container),
            ),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
