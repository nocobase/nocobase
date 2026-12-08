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
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { forbidden, tags, WorkspaceParams, caller } = adminRoutes;

/** POST /api/agents/workspaces/:subjectKind/:subjectId/reset. */
const agentsResetWorkspace: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).post(
      '/agents/workspaces/:subjectKind/:subjectId/reset',
      agentsGuards(container).person,
      async (context, next) => {
        const who = caller(context);
        if (!(await who.can('agents.agents', 'manage'))) {
          const mine = await services.runs.list({
            subjectKind: context.req.param('subjectKind') ?? '',
            subjectId: context.req.param('subjectId') ?? '',
            involvingUserId: who.userId,
            limit: 1,
          });
          if (mine.length === 0)
            throw forbidden(
              'Only someone who started work on it, or a manager of agents, may reset its working directory.',
            );
        }
        await next();
      },
      describeRoute({
        tags,
        summary: 'Reset the working directory of a subject',
        operationId: 'agentsResetWorkspace',
        ...cliRoute({
          command: 'run workspace reset',
          flags: {
            subjectKind: { name: 'kind' },
            subjectId: { name: 'subject' },
          },
          confirm:
            'Start the next run on this subject in a fresh working directory?',
        }),
        description:
          'The next run on the subject starts in a fresh working directory. Whoever started work on it, or a manager of agents, may.',
        responses: { 204: emptyResponse(), ...apiErrorResponses },
      }),
      apiValidator('param', WorkspaceParams),
      async (context) => {
        const { subjectKind, subjectId } = context.req.valid('param');
        await services.runs.resetWorkspace(
          { kind: subjectKind, id: subjectId },
          caller(context).userId,
        );
        return context.body(null, 204);
      },
    );
  });

export default agentsResetWorkspace;
