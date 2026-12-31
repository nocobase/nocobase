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
const { tags, AgentSchema, RunnerAgentCreateInputSchema, caller } = adminRoutes;

/** POST /api/agents/runnerAgents. */
const agentsCreateRunnerAgent: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/runnerAgents',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Create an agent from an available model',
        operationId: 'agentsCreateRunnerAgent',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'agent create',
          bodyFile: 'input',
          flags: { description: { name: 'good-at', contentFile: true } },
          examples: [
            'agent create --tool gemini --model gemini-2.5-pro --good-at "..."',
          ],
        }),
        description:
          'Creates and enables an agent for an available model. An existing agent for the same tool and model returns `AGENT_EXISTS` and can be enabled from the agent list. Needs `agents.agents` manage.',
        responses: {
          201: dataResponse(AgentSchema),
          400: apiErrorResponse(
            400,
            'An agent for this tool and model already exists (`AGENT_EXISTS`), or the effort is not one its tool takes (`EFFORT_UNSUPPORTED`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', RunnerAgentCreateInputSchema),
      async (context) => {
        const input = context.req.valid('json');
        if (input.actions?.length) {
          const keys = new Set(services.actions.keys());
          if (input.actions.some((key) => !keys.has(key)))
            throw adminRoutes.forbidden(
              'This action cannot be granted to an agent.',
            );
        }
        const data = await services.agents.createFromAvailable(
          input,
          caller(context).userId,
        );
        context.status(201);
        return context.json({ data });
      },
    );
  });

export default agentsCreateRunnerAgent;
