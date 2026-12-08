import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  cleanTitle,
  CONVERSATION_TITLE_MAX,
  PANEL_CHAT_SOURCES,
  isReasoningLevel,
  CHAT_AGENT_SCOPE,
  invalid,
  domainRouter,
  tags,
  ConversationDetailSchema,
  conversationConflict,
  CreateSchema,
} = chatRoutes;

type Agents = chatRoutes.Agents;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, chat, me, trusted, mayChatWith, chatAgentFor } =
    chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations',
    guard,
    describeRoute({
      tags,
      summary: 'Create a conversation',
      operationId: 'agentsCreateConversation',
      ...cliRoute({
        command: 'conversation create',
        flags: {
          agentId: { name: 'agent' },
          showInChatList: { name: 'show-in-chat-list' },
        },
      }),
      description:
        'Creates an OnlineAgent session without sending input. Configuration defaults are resolved once; original model columns remain authoritative. 403 when the agent (named, or the default it goes to) is limited to roles the caller has none of.',
      responses: {
        201: dataResponse(ConversationDetailSchema, 'Created.'),
        400: conversationConflict('No chat agent is available'),
        404: apiErrorResponse(
          404,
          'The agent does not exist (`AGENT_NOT_FOUND`).',
        ),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', CreateSchema),
    async (context) =>
      context.json(
        {
          data: await (async () => {
            const request = context.req.valid('json');
            const title =
              request.title === undefined
                ? undefined
                : cleanTitle(request.title);
            if (title && title.length > CONVERSATION_TITLE_MAX)
              throw invalid('The conversation title is too long.');
            if (
              request.source &&
              request.source !== 'panel' &&
              !conversations.sources.has(request.source)
            )
              throw invalid('Unknown conversation source.');
            if (
              request.projectId &&
              (request.agentId ?? request.config?.agentId ?? 'online') ===
                'online'
            )
              throw invalid('Only Runner conversations can select a project.');
            const requested = request.agentId ?? request.config?.agentId;
            if (requested) await mayChatWith(context, requested);
            else {
              // The default it will go to: the caller's own, else the team's.
              const own = await chat.preferences(me(context));
              await mayChatWith(
                context,
                own.defaultAgentId ?? (await chat.settings()).defaultAgentId,
              );
            }
            const source = request.source ?? 'panel';
            const online =
              (request.agentId ?? request.config?.agentId ?? 'online') ===
              'online';
            // A chat-panel chat answers with a Chat Agent: its model, thinking level, web search and the default
            // skills. An application's own chats (other sources) and a chat whose scope gives its models pick their
            // models themselves, as they continue.
            const chatAgent =
              online &&
              PANEL_CHAT_SOURCES.has(source) &&
              !(await services.onlineAgent.scopesModel(
                trusted(context),
                { ...request.config, source },
                'http',
              ))
                ? await chatAgentFor(context, request.selectedModel)
                : null;
            const chatConfig = chatAgent?.chat
              ? {
                  ...(request.config?.thinking === undefined &&
                  isReasoningLevel(chatAgent.chat.effort)
                    ? { thinking: chatAgent.chat.effort }
                    : {}),
                  ...(chatAgent.chat.webSearch ? {} : { webSearch: false }),
                  // The team's default skills, through a scope: a request cannot name skills itself.
                  extraScope: [CHAT_AGENT_SCOPE],
                }
              : {};
            const agent = await services.onlineAgent.realtime(
              trusted(context),
              {
                ...request.config,
                ...chatConfig,
                ...(request.agentId ? { agentId: request.agentId } : {}),
                selectedModel: chatAgent?.chat
                  ? {
                      modelService: chatAgent.chat.modelService,
                      model: chatAgent.chat.model,
                    }
                  : request.selectedModel,
                projectId: request.projectId,
                effort: request.effort,
                source: request.source ?? 'panel',
                title: title?.text || undefined,
                showInChatList: request.showInChatList,
              },
              'http',
            );
            return conversations.get(me(context), agent.sessionId);
          })(),
        },
        201,
      ),
  );
}
/** POST /api/agents/conversations. */
const agentsCreateConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsCreateConversation;
