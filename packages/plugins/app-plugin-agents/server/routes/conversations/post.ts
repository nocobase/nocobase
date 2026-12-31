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
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  cleanTitle,
  CONVERSATION_TITLE_MAX,
  PANEL_CHAT_SOURCES,
  chatAgentOptions,
  invalid,
  tags,
  ConversationDetailSchema,
  conversationConflict,
  CreateSchema,
} = chatRoutes;

/** POST /api/agents/conversations. */
const agentsCreateConversation: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { conversations, chat, me, trusted, mayChatWith, chatAgentFor } =
      chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/conversations',
      agentsGuards(container).person,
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
          'Creates an OnlineAgent session without sending input. Pass a Chat Agent ID to use its native model and defaults, or online with selectedModel. A conflicting selectedModel or a project on a Chat Agent returns 400. Configuration defaults are resolved once; original model columns remain authoritative. 403 when the agent (named, or the default it goes to) is limited to roles the caller has none of.',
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
              const requested = request.agentId ?? request.config?.agentId;
              const online = !requested || requested === 'online';
              if (request.projectId && online)
                throw invalid(
                  'Only Runner conversations can select a project.',
                );
              const named = await mayChatWith(context, requested);
              if (!requested) {
                // The default it will go to: the caller's own, else the team's.
                const own = await chat.preferences(me(context));
                await mayChatWith(
                  context,
                  own.defaultAgentId ?? (await chat.settings()).defaultAgentId,
                );
              }
              const source = request.source ?? 'panel';
              // A named Chat Agent chooses its own model even outside the panel. Other application
              // sources and model-scoped chats retain their own selection.
              const direct = named?.source === 'service' && named.chat;
              const chatAgent = direct
                ? await chatAgentFor(context, direct)
                : online &&
                    PANEL_CHAT_SOURCES.has(source) &&
                    !(await services.onlineAgent.scopesModel(
                      trusted(context),
                      { ...request.config, source },
                      'http',
                    ))
                  ? await chatAgentFor(context, request.selectedModel)
                  : null;
              const options = {
                ...request.config,
                ...(request.agentId ? { agentId: request.agentId } : {}),
                selectedModel: request.selectedModel,
                projectId: request.projectId,
                effort: request.effort,
                source,
                title: title?.text || undefined,
                showInChatList: request.showInChatList,
              };
              const agent = await services.onlineAgent.realtime(
                trusted(context),
                chatAgent?.chat
                  ? chatAgentOptions(options, chatAgent.chat)
                  : options,
                'http',
              );
              return conversations.get(me(context), agent.sessionId);
            })(),
          },
          201,
        ),
    );
  });

export default agentsCreateConversation;
