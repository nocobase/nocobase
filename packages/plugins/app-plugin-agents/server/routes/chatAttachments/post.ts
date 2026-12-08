import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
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
  fileTooLarge,
  bodyLimit,
  invalid,
  domainRouter,
  tags,
  MessageAttachmentSchema,
  singleFileBody,
  ENVELOPE,
} = chatRoutes;

type Agents = chatRoutes.Agents;

type AdminEnv = chatRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  personOrRun: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { conversations, me } = chatRoutes.chatRequestHelpers(services);

  return router.post(
    '/agents/chatAttachments',
    personOrRun,
    describeRoute({
      tags,
      summary: 'Upload a file to send in chat',
      operationId: 'agentsUploadChatAttachment',
      // Hosts admit run credentials together with their upload action; keep the default personal upload policy.
      ...cliRoute({
        command: 'conversation attachment upload',
      }),
      description: `One file as the \`file\` field of a multipart body, at most ${services.chatAttachments.uploadLimit.maxFileSizeMb} MB. With an application-admitted conversation run token, immediately sends the file in that run's reply and retains it with the conversation; no Markdown link is needed. Otherwise it is the caller's alone until sent with a message (\`attachmentIds\`); one never sent is purged after a day.`,
      requestBody: singleFileBody,
      responses: {
        201: dataResponse(MessageAttachmentSchema, 'Stored.'),
        413: apiErrorResponse(
          413,
          `The file is over ${services.chatAttachments.uploadLimit.maxFileSizeMb} MB (\`FILE_TOO_LARGE\`).`,
        ),
        503: apiErrorResponse(
          503,
          'The application stores no files (`NOT_IMPLEMENTED`).',
        ),
        ...apiErrorResponses,
      },
    }),
    bodyLimit({
      maxSize: limitBytes(services.chatAttachments.uploadLimit) + ENVELOPE,
      onError: () => {
        throw fileTooLarge(services.chatAttachments.uploadLimit);
      },
    }),
    async (context) => {
      let body: Record<string, unknown>;
      try {
        body = await context.req.parseBody();
      } catch {
        throw invalid('Send one file as multipart form data, as `file`.');
      }
      const file = body.file;
      if (!(file instanceof File))
        throw invalid('Send one file as multipart form data, as `file`.');
      const attachment = await services.chatAttachments.upload(
        me(context),
        file,
      );
      const run = context.get('caller').run;
      if (run) await conversations.attachFromRun(run.id, attachment.id);
      return context.json({ data: attachment }, 201);
    },
  );
}
/** POST /api/agents/chatAttachments. */
const agentsUploadChatAttachment: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrRun,
      ) as unknown as Hono,
  );
export default agentsUploadChatAttachment;
