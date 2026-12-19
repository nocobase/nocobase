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
  BatchDecideBody,
  BatchDecisionSchema,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
  decide,
  inspectorQueries,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationBatchDecideAccess: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const { contextFor } = inspectorQueries(host);
    return new Hono().onError(settingsRouteError()).post(
      '/authorization/inspector/batchDecide',
      requireAuthorization(container),

      describeAudit(false),
      inspectorGuard,
      describeRoute({
        tags,
        summary: 'Decide up to 100 actions for a subject',
        operationId: 'authorizationBatchDecideAccess',
        description:
          'One decision per check, in the order of `checks`. Requires an unrestricted role.',
        responses: {
          200: dataResponse(z.array(BatchDecisionSchema)),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', BatchDecideBody),
      async (context) => {
        const { subject, checks } = context.req.valid('json');
        const inspected = await contextFor(subject);
        const results = [];
        // Bounded concurrency; the context shares one grant and rule cache.
        for (let offset = 0; offset < checks.length; offset += 4)
          results.push(
            ...(await Promise.all(
              checks.slice(offset, offset + 4).map(async (check) => ({
                resource: check.resource,
                action: check.action,
                decision: await decide(inspected, check.resource, check.action),
              })),
            )),
          );
        return context.json({ data: results });
      },
    );
  });

export default authorizationBatchDecideAccess;
