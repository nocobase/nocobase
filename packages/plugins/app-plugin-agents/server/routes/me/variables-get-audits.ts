import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, PageTokenMetaSchema, VariableAuditSchema, AuditListQuery } =
  adminRoutes;

/** GET /api/me/agents/variables/:scopeKind/:scopeId/audits. */
const agentsPersonalListVariableAudits: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, variableAudits, scopeParam, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/me/agents/variables/:scopeKind/:scopeId/audits',
      agentsGuards(container).personal,
      ownScope(true),
      describeRoute({
        tags,
        summary: "Personal: List a scope's variable audit",
        operationId: 'agentsPersonalListVariableAudits',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Agent and global scopes are excluded.',
        responses: {
          200: listResponse(VariableAuditSchema.clone(), PageTokenMetaSchema),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      apiValidator('query', AuditListQuery.clone()),
      async (context) => {
        return context.json(
          await variableAudits(
            context.get('target'),
            context.req.valid('query'),
          ),
        );
      },
    );
  });

export default agentsPersonalListVariableAudits;
