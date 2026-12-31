import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { AgentPatchSchema, tags, AgentSchema, caller } = adminRoutes;

/** PATCH /api/agents/:agentId. */
const agentsUpdateAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, agentParam, noAgent } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).patch(
      '/agents/:agentId',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Update an agent',
        operationId: 'agentsUpdateAgent',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'agent update',
          args: ['agentId'],
          flags: {
            agentId: { name: 'agent' },
            description: { name: 'good-at', contentFile: true },
          },
          examples: [
            'agent update <agent> --good-at "Code review" --enabled --expected-revision 2',
            'agent update <agent> --no-enabled --expected-revision 3',
          ],
        }),
        description:
          "Writes what an agent discovered from runners is good at, its default reasoning effort, and enables or disables it, against the revision the edit was made from. An agent is enabled only with a description. Disabling withdraws its queued runs. An application's own agent is changed through the application. Needs `agents.agents` manage.",
        responses: {
          200: dataResponse(AgentSchema),
          400: apiErrorResponse(
            400,
            'An effort its tool does not take (`EFFORT_UNSUPPORTED`), or an application’s own agent (`AGENT_MANAGED`).',
          ),
          404: noAgent,
          409: apiErrorResponse(
            409,
            'Someone changed the agent since the revision named (`REVISION_CONFLICT`, `metadata.revision`).',
          ),
          ...apiErrorResponses,
        },
      }),
      agentParam,
      apiValidator('json', AgentPatchSchema),
      async (context) => {
        const patch = context.req.valid('json');
        if (patch.actions) {
          const keys = new Set(services.actions.keys());
          if (patch.actions.some((key) => !keys.has(key)))
            throw adminRoutes.forbidden(
              'This action cannot be granted to an agent.',
            );
        }
        return context.json({
          data: await services.agents.update(
            context.req.valid('param').agentId,
            caller(context).userId,
            patch,
          ),
        });
      },
    );
  });

export default agentsUpdateAgent;
