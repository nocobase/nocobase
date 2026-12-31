import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { runnerList, tags, RunnerListItemSchema } = runnerAdminRoutes;
/** GET /api/me/agents/runners. */
const agentsPersonalListRunners: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    return new Hono().onError(errorHandler).get(
      '/me/agents/runners',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: List runners',
        operationId: 'agentsPersonalListRunners',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(RunnerListItemSchema.clone()),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const runners = await services.runners.list({
          workspaceDetails: false,
          ownerUserId: context.get('caller').userId,
        });
        const data = await runnerList(services, context, runners);
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsPersonalListRunners;
