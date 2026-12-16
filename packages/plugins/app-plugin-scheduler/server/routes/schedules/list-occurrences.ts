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
  encodeOccurrencePageToken,
  OccurrenceListQuery,
  ScheduleOccurrenceSchema,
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
/** `GET /api/scheduler/schedules/:scheduleId/occurrences`. */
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
        '/scheduler/schedules/:scheduleId/occurrences',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        read,
        describeRoute({
          tags,
          summary: 'List the occurrences of a Schedule',
          operationId: 'schedulerListOccurrences',
          description: `The firings of a Schedule, newest first. Pages by \`pageToken\`: pass \`meta.nextPageToken\` back unchanged; it is absent on the last page. ${readDescription}`,
          responses: {
            200: listResponse(ScheduleOccurrenceSchema),
            ...apiErrorResponses,
            404: scheduleNotFoundResponse,
          },
        }),
        scheduleParams,
        apiValidator('query', OccurrenceListQuery),
        async (context) => {
          const { scheduleId } = context.req.valid('param');
          const { pageSize, pageToken: offset } = context.req.valid('query');
          if (!(await scheduler.get(scheduleId)))
            throw scheduleNotFound(scheduleId);
          // One row past the page tells whether another page follows without counting the whole history.
          const rows = await scheduler.listOccurrences(scheduleId, {
            offset,
            limit: pageSize + 1,
          });
          const hasMore = rows.length > pageSize;
          return context.json({
            data: rows.slice(0, pageSize),
            meta: hasMore
              ? { nextPageToken: encodeOccurrencePageToken(offset + pageSize) }
              : {},
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
