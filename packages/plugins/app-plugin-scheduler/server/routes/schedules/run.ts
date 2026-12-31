import { authenticationToken } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { describeAudit } from '@nocobase/audit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiErrorResponse,
  apiValidator,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  RunReceiptSchema,
  ScheduleParams,
  auditOperationName,
  manageDescription,
  noStore,
  requireSettings,
  scheduleNotFoundResponse,
  schedulerAdministrationToken,
  schedulerError,
  tags,
  unavailableResponse,
  userIdOf,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `POST /api/scheduler/schedules/:scheduleId/run`. */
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
      .post(
        '/scheduler/schedules/:scheduleId/run',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('manage'),
        describeAudit({
          operationName: auditOperationName('runSchedule'),
          resource: 'scheduleDefinitions',
          target: (context) => ({
            collection: 'scheduleDefinitions',
            key: context.req.param('scheduleId') ?? '',
          }),
        }),
        describeRoute({
          tags,
          summary: 'Run a Schedule now',
          operationId: 'schedulerRunSchedule',
          description: `Enqueues one run now, recorded as \`manual\` with the caller as the user who triggered it, without moving the planned runs. Only a Schedule whose code sets \`meta.manualTrigger: true\` can be run; any other answers 403 \`SCHEDULE_OPERATION_DISABLED\`. A Schedule that does not allow overlapping runs answers 409 \`SCHEDULE_ALREADY_RUNNING\` while a run holds it. ${manageDescription}`,
          responses: {
            200: dataResponse(RunReceiptSchema, 'The run that was enqueued.'),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The Schedule is archived: its code no longer registers it (`SCHEDULE_INACTIVE`).',
            ),
            404: scheduleNotFoundResponse,
            409: apiErrorResponse(
              409,
              'A run holds the Schedule and it does not allow overlapping runs (`SCHEDULE_ALREADY_RUNNING`).',
            ),
            503: unavailableResponse,
          },
        }),
        apiValidator('param', ScheduleParams),
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          return context.json({
            data: await scheduler.run(scheduleId, userIdOf(context)),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
