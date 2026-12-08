import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  personOrRunSecurity,
  tags,
  ConversationListQuerySchema,
  ConversationSummarySchema,
  PageTokenMetaSchema,
} = chatRoutes;

/** GET /api/agents/conversations. */
const agentsListConversations: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations',
      agentsGuards(container).personOrOnlineAgent,
      describeRoute({
        tags,
        security: personOrRunSecurity,
        summary: "List the caller's conversations",
        operationId: 'agentsListConversations',
        ...cliRoute({
          command: 'conversation list',
          identities: ['person'],
          flags: {
            q: { name: 'query' },
            agentId: { name: 'agent' },
            pageSize: { name: 'limit' },
          },
          columns: ['id', 'title', 'agent.name', 'lastMessageAt', 'read'],
        }),
        description:
          "The conversations the caller started, newest message first, a page at a time; a conversation is its owner's alone. The runToken scheme accepts OnlineAgent execution credentials, or other issued credentials admitted by the application. Other scoped credentials are refused.",
        responses: {
          200: listResponse(ConversationSummarySchema, PageTokenMetaSchema),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ConversationListQuerySchema),
      async (context) => {
        const query = context.req.valid('query');
        const page = await conversations.list(me(context), {
          archived:
            query.archived === 'all' ? 'all' : query.archived === 'true',
          ...(query.q ? { q: query.q } : {}),
          ...(query.agentId ? { agentId: query.agentId } : {}),
          ...(query.mode ? { mode: query.mode } : {}),
          ...(query.source ? { source: query.source } : {}),
          ...(query.linkKind ? { linkKind: query.linkKind } : {}),
          ...(query.linkTargetId ? { linkTargetId: query.linkTargetId } : {}),
          ...(query.pageToken ? { pageToken: query.pageToken } : {}),
          pageSize: query.pageSize,
        });
        return context.json({
          data: page.items,
          meta: page.nextCursor ? { nextPageToken: page.nextCursor } : {},
        });
      },
    );
  });

export default agentsListConversations;
