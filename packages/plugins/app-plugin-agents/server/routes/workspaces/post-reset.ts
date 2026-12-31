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
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, WorkspaceParams, caller } = adminRoutes;

/** POST /api/settings/agents/workspaces/:subjectKind/:subjectId/reset. */
const agentsResetWorkspace: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).post(
      '/settings/agents/workspaces/:subjectKind/:subjectId/reset',
      agentsGuards(container).settings('agents.agents', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Reset the working directory of a subject',
        operationId: 'agentsResetWorkspace',
        ...cliRoute({
          action: 'agents.agents/manage',
          command: 'run workspace reset',
          flags: {
            subjectKind: { name: 'kind' },
            subjectId: { name: 'subject' },
          },
          confirm:
            'Start the next run on this subject in a fresh working directory?',
        }),
        description:
          'The next run on the subject starts in a fresh working directory. Requires agents.agents manage.',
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
