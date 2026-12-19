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
  OccurrenceParams,
  RunReceiptSchema,
  auditOperationName,
  manageDescription,
  noStore,
  occurrenceNotFoundResponse,
  requireSettings,
  schedulerAdministrationToken,
  schedulerError,
  tags,
  unavailableResponse,
  userIdOf,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `POST /api/scheduler/occurrences/:occurrenceId/retry`. */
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
        '/scheduler/occurrences/:occurrenceId/retry',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('manage'),
        describeAudit({
          operationName: auditOperationName('retryOccurrence'),
          resource: 'scheduleOccurrences',
          target: (context) => ({
            collection: 'scheduleOccurrences',
            key: context.req.param('occurrenceId') ?? '',
          }),
        }),
        describeRoute({
          tags,
          summary: 'Retry a run',
          operationId: 'schedulerRetryOccurrence',
          description: `Runs a failed or interrupted run's Schedule again, as a new \`manual\` run; a run still marked running whose lease expired is closed as \`interrupted\` first. Only runs of a Schedule whose code sets \`meta.manualTrigger: true\` can be retried (403 \`SCHEDULE_OPERATION_DISABLED\`); any other state answers 409 \`OCCURRENCE_NOT_RETRYABLE\`. ${manageDescription}`,
          responses: {
            200: dataResponse(
              RunReceiptSchema,
              'The new run that was enqueued.',
            ),
            ...apiErrorResponses,
            400: apiErrorResponse(
              400,
              'The Schedule is archived: its code no longer registers it (`SCHEDULE_INACTIVE`).',
            ),
            404: occurrenceNotFoundResponse,
            409: apiErrorResponse(
              409,
              'The run is neither failed nor interrupted (`OCCURRENCE_NOT_RETRYABLE`), or a run holds its Schedule (`SCHEDULE_ALREADY_RUNNING`).',
            ),
            503: unavailableResponse,
          },
        }),
        apiValidator('param', OccurrenceParams),
        async (context) => {
          const { occurrenceId } = context.req.valid('param');
          return context.json({
            data: await scheduler.retry(occurrenceId, userIdOf(context)),
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
