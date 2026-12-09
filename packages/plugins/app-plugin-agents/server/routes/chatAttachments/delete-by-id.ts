import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  emptyResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, ChatAttachmentParams, noAttachment } = chatRoutes;

/** DELETE /api/agents/chatAttachments/:attachmentId. */
const agentsDeleteChatAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { me } = chatRoutes.chatRequestHelpers(services);

    return new Hono().onError(errorHandler).delete(
      '/agents/chatAttachments/:attachmentId',
      agentsGuards(container).person,
      describeRoute({
        tags,
        summary: 'Discard a file not sent yet',
        operationId: 'agentsDeleteChatAttachment',
        // The composer removes a file before sending; a file sent with a message stays with it.
        ...cliRoute(false),
        description:
          "The caller's own upload that was not sent with a message; any other file answers 404.",
        responses: {
          204: emptyResponse(),
          404: noAttachment,
          ...apiErrorResponses,
        },
      }),
      apiValidator('param', ChatAttachmentParams),
      async (context) => {
        await services.chatAttachments.remove(
          me(context),
          context.req.valid('param').attachmentId,
        );
        return context.body(null, 204);
      },
    );
  });

export default agentsDeleteChatAttachment;
