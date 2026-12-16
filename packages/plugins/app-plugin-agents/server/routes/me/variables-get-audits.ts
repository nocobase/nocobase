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
const {
  decodePageToken,
  encodePageToken,
  tags,
  PageTokenMetaSchema,
  VariableAuditSchema,
  AuditListQuery,
  AuditPosition,
} = adminRoutes;

/** GET /api/me/agents/variables/:scopeKind/:scopeId/audits. */
const agentsPersonalListVariableAudits: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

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
        const { pageSize, pageToken } = context.req.valid('query');
        const rows = await services.variables.audits(
          context.get('target'),
          pageSize + 1,
          pageToken === undefined
            ? undefined
            : decodePageToken(pageToken, AuditPosition),
        );
        const data = rows.slice(0, pageSize);
        const last = data.at(-1);
        return context.json({
          data,
          meta:
            rows.length > pageSize && last
              ? { nextPageToken: encodePageToken({ at: last.at, id: last.id }) }
              : {},
        });
      },
    );
  });

export default agentsPersonalListVariableAudits;
