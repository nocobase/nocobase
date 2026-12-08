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
  limitBytes,
  jsonSafe,
  MESSAGE_CONTENT_MAX,
  invalid,
  domainRouter,
  tags,
  noConversation,
  NativeSendSchema,
  NativeMessageSchema,
} = chatRoutes;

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
    '/agents/conversations/:conversationId/queue',
    guard,
    describeRoute({
      tags,
      summary: 'Queue a message while the agent works',
      operationId: 'agentsQueueConversationMessage',
      ...cliRoute({
        command: 'conversation message queue',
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
      }),
      description:
        'Runner only. The same input as sending a message, while the agent is working on the conversation: the message joins that work, the runner steering it into the running turn when its tool can and taking it as the next turn otherwise. Answers the saved user message; the current response keeps streaming. Refused (`409`) when the agent is not working on the conversation: send it instead.',
      responses: {
        200: dataResponse(NativeMessageSchema),
        404: noConversation,
        409: apiErrorResponse(
          409,
          'The agent is not working on the conversation.',
        ),
        ...apiErrorResponses,
      },
    }),
    conversationParam,
    apiValidator('json', NativeSendSchema),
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
      await mayChatWith(context, await conversationAgentId(id));
      await requireConversationChatAgent(context, id, request.selectedModel);
      const seq = await agent.queue(
        [{ role: 'user', content: request.message.parts }],
        {
          attachmentIds: [[...(request.attachmentIds ?? [])]],
          clientId: request.message.id,
          messageId: request.message.id,
          selectedModel: request.selectedModel,
          workContext,
        },
      );
      const page = await agent.messages({ after: seq - 1, limit: 1 });
      const message = page.items.find(
        (item) => item.role === 'user' && item.metadata?.seq === seq,
      );
      // Saved but not readable now: the server's fault, not the request's; history has it once readable.
      if (!message)
        throw new Error(
          'The queued message was saved but could not be read back.',
        );
      return context.json({ data: message });
    },
  );
}
/** POST /api/agents/conversations/:conversationId/queue. */
const agentsQueueConversationMessage: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsQueueConversationMessage;
