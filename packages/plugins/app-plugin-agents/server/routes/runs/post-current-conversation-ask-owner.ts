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

import { z } from 'zod';
import { runRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  ProtocolError,
  RUN_SELF_ACTION,
  domainRouter,
  runTokenSecurity,
  tags,
  RunConversationSchema,
} = runRoutes;
type Agents = runRoutes.Agents;

type RunEnv = runRoutes.RunEnv;
export function createRoute(services: Agents): Hono<RunEnv> {
  const router = domainRouter<RunEnv>();

  const { runToken, runTokenErrors } = runRoutes.runRequestHelpers(services);

  return router.post(
    '/agents/runs/current/conversation/askOwner',
    runToken,
    describeRoute({
      tags,
      summary: "Ask the owner of the token's conversation something",
      operationId: 'agentsAskCurrentRunConversationOwner',
      description:
        'A run on a conversation marks it as waiting for its owner, with the question (at most 500 characters), until they write; their reminders say so once the turn ends.',
      security: runTokenSecurity,
      responses: {
        200: dataResponse(RunConversationSchema),
        400: apiErrorResponse(
          400,
          'The run is not on a conversation (`INVALID_REQUEST`).',
        ),
        ...runTokenErrors,
      },
      ...cliRoute({
        command: 'conversation ask-owner',
        args: ['question'],
        action: RUN_SELF_ACTION,
        examples: [
          'conversation ask-owner "Proceed with the plan?" --issue PM-721',
        ],
      }),
    }),
    apiValidator(
      'json',
      z.strictObject({
        question: z
          .string()
          .min(1)
          .max(500)
          .meta({ description: 'What the owner should answer.' }),
        issue: z.string().trim().min(1).max(255).optional().meta({
          description:
            'The identifier of the task this question concerns, for example PM-721.',
        }),
      }),
    ),
    async (context) => {
      const { run } = context.get('run');
      const target = {
        subject: { kind: run.subjectKind, id: run.subjectId },
        actorUserId: run.actorUserId,
      };
      if (!(await services.conversations.ofRun(services.tx.read(), target)))
        throw new ProtocolError(
          'INVALID_REQUEST',
          'Only a run on a conversation has an owner to ask.',
        );
      const conversation = await services.conversations.askOwnerFromRun(
        target,
        context.req.valid('json').question,
        context.req.valid('json').issue,
      );
      return context.json({
        data: { id: conversation.id, title: conversation.title },
        meta: {
          message:
            'The owner is asked; end your turn, and their answer reaches you as a new message.',
        },
      });
    },
  );
}
/** POST /api/agents/runs/current/conversation/askOwner. */
const agentsAskCurrentRunConversationOwner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsAskCurrentRunConversationOwner;
