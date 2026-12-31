import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import { describeAudit } from '@nocobase/audit';
import {
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import {
  AUTHORIZATION_API_TAGS as tags,
  InspectRecordsBody,
  authorizationToken,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
  reachedRecords,
  inspectorQueries,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationInspectRecords: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);

    const { contextFor } = inspectorQueries(host);
    return new Hono().onError(settingsRouteError()).post(
      '/authorization/inspector/records',
      requireAuthorization(container),

      describeAudit(false),
      inspectorGuard,
      describeRoute({
        tags,
        summary: 'Find which records a composite action reaches for a subject',
        operationId: 'authorizationInspectRecords',
        description:
          "Of `ids`, the records of a composite action's data scope the subject reaches as decided now: its grants, a credential's scope and every data rule. For showing which of the records a key keeps it still reaches. At most 100 ids. Requires an unrestricted role.",
        responses: {
          200: dataResponse(
            z.object({
              reached: z.array(z.string()).meta({
                description: 'The ids of `ids` the subject reaches.',
              }),
            }),
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', InspectRecordsBody),
      async (context) => {
        const input = context.req.valid('json');
        const inspected = await contextFor(input.subject);
        return context.json({
          data: {
            reached: await reachedRecords(host, inspected, input),
          },
        });
      },
    );
  });

export default authorizationInspectRecords;
