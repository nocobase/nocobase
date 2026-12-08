import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  limitBytes,
  createUIMessageStreamResponse,
  jsonSafe,
  MESSAGE_CONTENT_MAX,
  invalid,
  domainRouter,
  tags,
  noConversation,
  SendSchema,
} = chatRoutes;
type UserModelMessage = chatRoutes.UserModelMessage;

type Agents = chatRoutes.Agents;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const {
    conversations,
    me,
    trusted,
    mayChatWith,
    requireConversationChatAgent,
    conversationAgentId,
    conversationParam,
  } = chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/conversations/:conversationId/messages',
    guard,
    describeRoute({
      tags,
      summary: 'Send a message',
      operationId: 'agentsSendConversationMessage',
      ...cliRoute({
        command: 'conversation message send',
        bodyFile: 'file',
        args: ['conversationId'],
        flags: {
          conversationId: { name: 'conversation' },
          message: { alias: 'm' },
          context: { hidden: true },
          selectedModel: { hidden: true },
        },
        uploads: {
          attach: {
            upload: 'agentsUploadChatAttachment',
            field: 'attachmentIds',
            multiple: true,
            maxBytes: limitBytes(services.chatAttachments.uploadLimit),
            description: 'A file to send with the message (repeatable).',
          },
        },
        examples: [
          'conversation message send <conversation> --file current-user-message.json',
          'conversation message send <conversation> --file current-user-message.json --attach build.log',
        ],
      }),
      description:
        'Native input accepts only the current SDK user message with text parts and authorized attachmentIds, returning a standard UI message stream. 403 when the conversation’s agent is limited to roles the caller has none of. Server metadata, history, tools and config are not writable here. Runner uses the same input and standard stream; only saved source records are projected. Busy input is refused. A timeout means outcome unknown: reconcile history and execution, never automatically resend.',
      responses: {
        200: {
          description:
            'Native AI SDK UI message stream. Finish closes this response; query execution for durable business state.',
          content: { 'text/event-stream': { schema: { type: 'string' } } },
        },
        404: noConversation,
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', SendSchema),
    async (context) => {
      const id = context.req.valid('param').conversationId;
      const request = context.req.valid('json');
      const text = request.message.parts.map((part) => part.text).join('\n');
      if ([...text].length > MESSAGE_CONTENT_MAX)
        throw invalid('The message is too long.');
      if (!text.trim() && !request.attachmentIds?.length)
        throw invalid('A message or attachment is required.');
      const workContext = request.context
        ? await conversations.contextKinds.resolve(
            services.tx.read(),
            me(context),
            request.context,
          )
        : undefined;
      const actor = trusted(context);
      const agent = await services.onlineAgent.realtime(
        {
          ...actor,
          ...(workContext ? { business: jsonSafe(workContext) } : {}),
        },
        { sessionId: id },
      );
      const parts: Exclude<UserModelMessage['content'], string> =
        request.message.parts;
      if (request.runnerId && agent.backend !== 'runner')
        throw invalid(
          'Only Runner conversations can select a runtime when sending.',
        );
      if (request.agentId && agent.backend !== 'runner')
        throw invalid(
          'Only Runner conversations can select an agent when sending.',
        );
      if (request.effort !== undefined && agent.backend !== 'runner')
        throw invalid(
          'Chat Agents do not support conversation reasoning effort.',
          { reason: 'EFFORT_UNSUPPORTED' },
        );
      await mayChatWith(
        context,
        request.agentId ?? (await conversationAgentId(id)),
      );
      const chatAgentConfig = await requireConversationChatAgent(
        context,
        id,
        request.selectedModel,
      );
      await agent.send([{ role: 'user', content: parts }], {
        ...(chatAgentConfig && Object.keys(chatAgentConfig).length
          ? { overrides: chatAgentConfig }
          : {}),
        agentId: request.agentId,
        runnerId: request.runnerId,
        effort: request.effort,
        attachmentIds: [[...(request.attachmentIds ?? [])]],
        clientId: request.message.id,
        messageId: request.message.id,
        selectedModel: request.selectedModel,
        workContext,
      });
      const stream = await agent.receive();
      if (!stream)
        throw invalid('The accepted response requires history reconciliation.');
      return createUIMessageStreamResponse({
        stream,
        headers: {
          'Cache-Control': 'private, no-store',
          'x-online-agent-recovery': services.onlineAgent.recovery,
        },
      });
    },
  );
}
/** POST /api/agents/conversations/:conversationId/messages. */
const agentsSendConversationMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsSendConversationMessage;
