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
  OccurrenceListQuery,
  OccurrencePageMeta,
  OccurrenceSchema,
  ScheduleParams,
  encodePageToken,
  noStore,
  occurrenceQueryOf,
  readDescription,
  requireSettings,
  scheduleNotFoundResponse,
  schedulerAdministrationToken,
  schedulerError,
  tags,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `GET /api/scheduler/schedules/:scheduleId/occurrences`. */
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
        '/scheduler/schedules/:scheduleId/occurrences',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('read'),
        describeRoute({
          tags,
          summary: "List a Schedule's runs",
          operationId: 'schedulerListOccurrences',
          description: `The runs of one Schedule, newest planned first, narrowed by \`status\`, \`triggerType\` and a \`from\`/\`to\` range of planned times. Pages by a \`(scheduledAt, id)\` cursor: pass \`meta.nextPageToken\` back unchanged as \`pageToken\` with the same filters; a run recorded while paging neither repeats nor hides a row. A run still marked running whose lease expired reads as \`interrupted\`. ${readDescription}`,
          responses: {
            200: listResponse(OccurrenceSchema, OccurrencePageMeta),
            ...apiErrorResponses,
            404: scheduleNotFoundResponse,
          },
        }),
        apiValidator('param', ScheduleParams),
        apiValidator('query', OccurrenceListQuery),
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          const page = await scheduler.occurrences(
            occurrenceQueryOf(context.req.valid('query'), scheduleId),
          );
          return context.json({
            data: page.data,
            meta: page.next
              ? { nextPageToken: encodePageToken(page.next) }
              : {},
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
