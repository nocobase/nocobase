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
  encodeHistoryPageToken,
  HistoryListQuery,
  HistoryPageMeta,
  ScheduleOccurrenceSchema,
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
/** `GET /api/scheduler/occurrences`. */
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
        '/scheduler/occurrences',
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        read,
        describeRoute({
          tags,
          summary: 'List the occurrences of every Schedule',
          operationId: 'schedulerListAllOccurrences',
          description: `The firings of every Schedule of the application, including those removed from code, newest first by the time each was planned for (\`scheduledAt\`), so a firing that started late stays in its planned place. Filters by \`scheduleId\`, \`status\` and a \`from\`/\`to\` range; pages by \`pageToken\`: pass \`meta.nextPageToken\` back unchanged, with the same filters; it is absent on the last page. A firing recorded while paging never repeats or hides a row. ${readDescription}`,
          responses: {
            200: listResponse(ScheduleOccurrenceSchema, HistoryPageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', HistoryListQuery),
        async (context) => {
          const { scheduleId, status, from, to, pageSize, pageToken } =
            context.req.valid('query');
          // One row past the page tells whether another page follows without counting the whole history.
          const rows = await scheduler.listAllOccurrences({
            ...(scheduleId ? { scheduleId } : {}),
            ...(status ? { statuses: status } : {}),
            ...(from ? { from: new Date(from) } : {}),
            ...(to ? { to: new Date(to) } : {}),
            ...(pageToken ? { after: pageToken } : {}),
            limit: pageSize + 1,
          });
          const page = rows.slice(0, pageSize);
          const last = page.at(-1);
          return context.json({
            data: page,
            meta:
              rows.length > pageSize && last
                ? {
                    nextPageToken: encodeHistoryPageToken(
                      last.scheduledAt ?? last.startedAt,
                      last.id,
                    ),
                  }
                : {},
          });
        },
      );
    return new Hono().route('/', router);
  });

export default route;
