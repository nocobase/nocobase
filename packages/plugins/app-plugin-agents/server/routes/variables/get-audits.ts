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
  personOrRunSecurity,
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

/** GET /api/settings/agents/variables/:scopeKind/:scopeId/audits. */
const agentsListVariableAudits: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, scopeParam, scopeAccess, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/settings/agents/variables/:scopeKind/:scopeId/audits',
      agentsGuards(container).settings('agents.agents', 'manage'),
      scopeOf(true, true),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List a scope's variable audit",
        operationId: 'agentsListVariableAudits',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'variable audit list',
          flags: {
            scopeKind: {
              name: 'kind',
              description:
                'The scope kind: `agent`, `workdir`, or one the application registers.',
            },
            scopeId: {
              name: 'scope',
              description:
                'The scope: an agent id, a working directory id, or the id the application gives.',
            },
            pageSize: { name: 'limit' },
          },
          columns: ['at', 'action', 'names', 'userName', 'runId'],
        }),
        description: `Who set, deleted, revealed or received the scope's variables, newest first. Needs the right to change the scope. ${scopeAccess}`,
        responses: {
          200: listResponse(VariableAuditSchema, PageTokenMetaSchema),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      apiValidator('query', AuditListQuery),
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

export default agentsListVariableAudits;
