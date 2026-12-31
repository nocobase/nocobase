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
import {
  AUTHORIZATION_API_TAGS as tags,
  AuthorizationDecisionSchema,
  DecideBody,
  requireAuthorization,
  inspectorGuard,
  settingsRouteError,
  decide,
  inspectorQueries,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationDecideAccess: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const host = container.resolve(authorizationToken);
    const { contextFor } = inspectorQueries(host);
    return new Hono().onError(settingsRouteError()).post(
      '/authorization/inspector/decide',
      requireAuthorization(container),

      describeAudit(false),
      inspectorGuard,
      describeRoute({
        tags,
        summary: 'Decide one action for a subject',
        operationId: 'authorizationDecideAccess',
        description:
          'The decision the application would reach if `subject` asked to perform `action` on `resource`, with the subjects the request middleware would add for it. Nothing is performed. Requires an unrestricted role.',
        responses: {
          200: dataResponse(AuthorizationDecisionSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', DecideBody),
      async (context) => {
        const input = context.req.valid('json');
        const inspected = await contextFor(input.subject);
        return context.json({
          data: await decide(inspected, input.resource, input.action),
        });
      },
    );
  });

export default authorizationDecideAccess;
