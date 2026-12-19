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
  ScheduleParams,
  ScheduleSchema,
  auditOperationName,
  labelTranslator,
  manageDescription,
  noStore,
  requireSettings,
  scheduleNotFoundResponse,
  schedulerAdministrationToken,
  schedulerError,
  tags,
  unavailableResponse,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `POST /api/scheduler/schedules/:scheduleId/disable`. */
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
        '/scheduler/schedules/:scheduleId/disable',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('manage'),
        describeAudit({
          operationName: auditOperationName('disableSchedule'),
          resource: 'scheduleDefinitions',
          target: (context) => ({
            collection: 'scheduleDefinitions',
            key: context.req.param('scheduleId') ?? '',
          }),
        }),
        describeRoute({
          tags,
          summary: 'Disable a Schedule',
          operationId: 'schedulerDisableSchedule',
          description: `Switches the Schedule off: it plans no run until it is enabled again, across restarts. A run in progress finishes. Only a Schedule whose code sets \`meta.pausable: true\` can be switched; any other answers 403 \`SCHEDULE_OPERATION_DISABLED\`. ${manageDescription}`,
          responses: {
            200: dataResponse(ScheduleSchema, 'The Schedule after the change.'),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The Schedule is archived: its code no longer registers it (`SCHEDULE_INACTIVE`).',
            ),
            404: scheduleNotFoundResponse,
            503: unavailableResponse,
          },
        }),
        apiValidator('param', ScheduleParams),
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          return context.json({
            data: await scheduler.setEnabled(
              scheduleId,
              false,
              labelTranslator(context, container),
            ),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
