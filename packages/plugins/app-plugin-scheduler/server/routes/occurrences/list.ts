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
  encodePageToken,
  labelTranslator,
  noStore,
  occurrenceQueryOf,
  readDescription,
  requireSettings,
  schedulerAdministrationToken,
  schedulerError,
  tags,
} from '@nocobase/app-plugin-scheduler/server/route-kit';

/** `GET /api/scheduler/occurrences`. */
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
        '/scheduler/occurrences',
        noStore,
        authentication.required({ scopedKeys: true }),
        authorization.middleware(),
        requireSettings('read'),
        describeRoute({
          tags,
          summary: 'List the runs of every Schedule',
          operationId: 'schedulerListAllOccurrences',
          description: `The runs of every Schedule of the application, archived ones included, newest planned first, each with its Schedule's title in the language of the request. Narrowed by \`scheduleId\`, \`status\`, \`triggerType\` and a \`from\`/\`to\` range (\`from\` must not be after \`to\`); paged by cursor like a Schedule's own runs. ${readDescription}`,
          responses: {
            200: listResponse(OccurrenceSchema, OccurrencePageMeta),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', OccurrenceListQuery),
        async (context) => {
          const page = await scheduler.occurrences(
            occurrenceQueryOf(context.req.valid('query')),
            labelTranslator(context, container),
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
