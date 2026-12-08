import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import { runRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  ProtocolError,
  RUN_SELF_ACTION,
  domainRouter,
  runTokenSecurity,
  tags,
  ConversationTitleInput,
  RunConversationSchema,
} = runRoutes;
type Agents = runRoutes.Agents;

type RunEnv = runRoutes.RunEnv;
export function createRoute(services: Agents): Hono<RunEnv> {
  const router = domainRouter<RunEnv>();

  const { runToken, runTokenErrors } = runRoutes.runRequestHelpers(services);

  return router.patch(
    '/agents/runs/current/conversation',
    runToken,
    describeRoute({
      tags,
      summary: "Name the token's conversation",
      operationId: 'agentsSetCurrentRunConversationTitle',
      description:
        "A run on a conversation names it (at most 40 characters); `meta.message` says so. Refused once the conversation's owner renamed it (`CONVERSATION_CONFLICT`, `metadata.reason` `titleLocked`).",
      security: runTokenSecurity,
      responses: {
        200: dataResponse(RunConversationSchema),
        400: apiErrorResponse(
          400,
          'The run is not on a conversation (`INVALID_REQUEST`), or its owner named it (`CONVERSATION_CONFLICT`).',
        ),
        ...runTokenErrors,
      },
      ...cliRoute({
        command: 'conversation title set',
        args: ['title'],
        action: RUN_SELF_ACTION,
        examples: ['conversation title set "Tidy the login issues"'],
      }),
    }),
    apiValidator('json', ConversationTitleInput),
    async (context) => {
      const { run } = context.get('run');
      const target = {
        subject: { kind: run.subjectKind, id: run.subjectId },
        actorUserId: run.actorUserId,
      };
      if (!(await services.conversations.ofRun(services.tx.read(), target)))
        throw new ProtocolError(
          'INVALID_REQUEST',
          'Only a run on a conversation has a title to set.',
        );
      const conversation = await services.conversations.setTitleFromRun(
        target,
        context.req.valid('json').title,
      );
      return context.json({
        data: { id: conversation.id, title: conversation.title },
        meta: {
          message: `The conversation is called "${conversation.title ?? ''}" now.`,
        },
      });
    },
  );
}
/** PATCH /api/agents/runs/current/conversation. */
const agentsSetCurrentRunConversationTitle: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsSetCurrentRunConversationTitle;
