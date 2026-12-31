import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { ChatAgentCreateSchema, tags, AgentSchema, caller } = adminRoutes;

/** POST /api/agents/chatAgents. */
const agentsCreateChatAgents: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/chatAgents',
      agentsGuards(container).personOrScopedKey,
      can('agents.agents', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Add Chat Agents from a model service's chat models",
        operationId: 'agentsCreateChatAgents',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'agent create-chat',
          bodyFile: 'input',
          examples: ['agent create-chat --input agents.json'],
        }),
        description:
          "Adds a Chat Agent for each listed chat model of a model service: it answers through the service's API, in the application. A model that already has one returns `AGENT_EXISTS`. Needs `agents.agents` manage.",
        responses: {
          201: listResponse(AgentSchema),
          400: apiErrorResponse(
            400,
            'The service does not exist or is off (`SERVICE_UNAVAILABLE`), a model is not one of its chat models (`MODEL_UNAVAILABLE`), is listed twice (`MODEL_DUPLICATE`) or already has a Chat Agent (`AGENT_EXISTS`).',
          ),
          ...apiErrorResponses,
        },
      }),
      apiValidator('json', ChatAgentCreateSchema),
      async (context) => {
        const input = context.req.valid('json');
        const requestedActions = input.agents.flatMap(
          (item) => item.actions ?? [],
        );
        if (requestedActions.length) {
          const keys = new Set(services.actions.keys());
          if (requestedActions.some((key) => !keys.has(key)))
            throw adminRoutes.forbidden(
              'This action cannot be granted to an agent.',
            );
        }
        const data = await services.agents.createChatAgents(
          input,
          caller(context).userId,
        );
        context.status(201);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsCreateChatAgents;
