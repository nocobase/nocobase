import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, noConversation } = chatRoutes;

/** GET /api/agents/conversations/:conversationId/shareCandidates. */
const agentsConversationShareCandidates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/shareCandidates',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'List snapshot recipients available to the owner',
        operationId: 'agentsConversationShareCandidates',
        ...cliRoute(false),
        responses: {
          200: listResponse(z.object({ id: z.string(), name: z.string() })),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      async (c) => {
        const data = await conversations.shares.candidates(
          me(c),
          conversationId(c),
        );
        return c.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsConversationShareCandidates;
