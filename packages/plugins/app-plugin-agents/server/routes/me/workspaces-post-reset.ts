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

/** POST /api/me/agents/workspaces/:subjectKind/:subjectId/reset. */
const agentsPersonalResetWorkspace: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).post(
      '/me/agents/workspaces/:subjectKind/:subjectId/reset',
      agentsGuards(container).personal,
      async (context, next) => {
        const who = caller(context);
        {
          const mine = await services.runs.list({
            subjectKind: context.req.param('subjectKind') ?? '',
            subjectId: context.req.param('subjectId') ?? '',
            involvingUserId: who.userId,
            limit: 1,
          });
          if (mine.length === 0)
            throw forbidden(
              'Only someone who started work on it may reset its working directory.',
            );
        }
        await next();
      },
      describeRoute({
        tags,
        summary: 'Personal: Reset the working directory of a subject',
        operationId: 'agentsPersonalResetWorkspace',
        ...cliRoute(false),
        description: 'Only runs started or owned by the signed-in user.',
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

export default agentsPersonalResetWorkspace;
