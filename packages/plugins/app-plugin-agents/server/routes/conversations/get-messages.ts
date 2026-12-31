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
  invalid,
  decodePageToken,
  encodePageToken,
  tags,
  MessageListQuerySchema,
  SeqPageMetaSchema,
  noConversation,
  MessagePosition,
  NativeMessageSchema,
} = chatRoutes;

/** GET /api/agents/conversations/:conversationId/messages. */
const agentsListConversationMessages: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, me, trusted, conversationParam, conversationId } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/agents/conversations/:conversationId/messages',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: "List a conversation's messages",
        operationId: 'agentsListConversationMessages',
        ...cliRoute({
          command: 'conversation message list',
          args: ['conversationId'],
          flags: {
            conversationId: { name: 'conversation' },
            pageSize: { name: 'limit' },
          },
          columns: ['metadata.seq', 'role', 'parts', 'metadata.createdAt'],
        }),
        description:
          'Newest page first, each page in order; after reads newly inserted sequences and pageToken reads older pages. Native ids rereads current messages after revision notifications, including updates at unchanged sequences.',
        responses: {
          200: listResponse(NativeMessageSchema, SeqPageMetaSchema),
          404: noConversation,
          ...apiErrorResponses,
        },
      }),
      conversationParam,
      apiValidator('query', MessageListQuerySchema),
      async (context) => {
        const { after, pageSize, pageToken, ids } = context.req.valid('query');
        const before =
          pageToken === undefined
            ? undefined
            : decodePageToken(pageToken, MessagePosition).before;
        const wanted = ids?.split(',');
        if (
          wanted &&
          (wanted.length > 100 || wanted.some((id) => !id || id.length > 100))
        )
          throw invalid('Select at most 100 valid message IDs.');
        const query = {
          ids: wanted,
          before,
          after: before === undefined ? after : undefined,
          limit: pageSize,
        };
        const snapshot = await conversations.snapshotMessages(
          me(context),
          conversationId(context),
          query,
        );
        const page =
          snapshot ??
          (await (
            await services.onlineAgent.realtime(trusted(context), {
              sessionId: conversationId(context),
            })
          ).messages(query));
        context.header('Cache-Control', 'private, no-store');
        return context.json({
          data: page.items,
          meta: {
            lastSeq: page.lastSeq,
            ...(page.nextAfter !== undefined
              ? { nextAfter: page.nextAfter }
              : {}),
            ...(page.hasMore && after === undefined && page.items[0]
              ? {
                  nextPageToken: encodePageToken({
                    before: page.items[0].metadata!.seq!,
                  }),
                }
              : {}),
          },
        });
      },
    );
  });

export default agentsListConversationMessages;
