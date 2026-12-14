import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import { z } from 'zod';
import {
  errorHandler,
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  workspaceCategory,
  workspaceSummary,
  runnerForViewer,
  notFound,
  tags,
  RunnerWorkspaceSchema,
  RunnerWorkspacePageMetaSchema,
} = runnerAdminRoutes;

/** GET /api/me/agents/runners/:runnerId/workspaces. */
const agentsPersonalRunnerWorkspaces: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { runnerParam, runnerRights } =
      runnerAdminRoutes.runnerAdminRequestHelpers(services);

    return new Hono().onError(errorHandler).get(
      '/me/agents/runners/:runnerId/workspaces',
      requireRunnerAdmin(container, 'own'),
      describeRoute({
        tags,
        summary: 'Personal: Read runtime workspace diagnostics',
        operationId: 'agentsPersonalRunnerWorkspaces',
        ...cliRoute(false),
        description:
          'Only a runner or registration token owned by the signed-in user.',
        responses: {
          200: listResponse(
            RunnerWorkspaceSchema.clone(),
            RunnerWorkspacePageMetaSchema,
          ),
          ...apiErrorResponses,
        },
      }),
      runnerParam,
      apiValidator(
        'query',
        z.object({
          page: z.coerce
            .number()
            .int()
            .min(1)
            .default(1)
            .describe('One-based workspace page.'),
          pageSize: z.coerce
            .number()
            .int()
            .min(1)
            .max(100)
            .default(50)
            .describe('Workspace rows per page, from 1 to 100.'),
          status: z
            .enum(['all', 'active', 'retained', 'ended'])
            .default('all')
            .describe(
              'All directories, active subjects, retained directories needing verification, or ended directories eligible for cleanup.',
            ),
        }),
      ),
      async (context) => {
        const runner = await services.runners.get(
          context.req.valid('param').runnerId,
        );
        const rights = await runnerRights(context, runner);
        if (!rights.see) throw notFound('Runner');
        const visible = runnerForViewer(
          {
            ...runner,
            workspaceUsage: runner.workspaceUsage
              ? workspaceSummary(runner.workspaceUsage)
              : null,
          },
          rights.machine,
        );
        const query = context.req.valid('query');
        const usage = visible.workspaceUsage;
        const rows = (usage?.workspaces ?? []).filter(
          (workspace) =>
            query.status === 'all' ||
            workspaceCategory(workspace) === query.status,
        );
        const { workspaces: _rows, ...totals } = usage ?? { workspaces: [] };
        return context.json({
          data: rows.slice(
            (query.page - 1) * query.pageSize,
            query.page * query.pageSize,
          ),
          meta: {
            total: rows.length,
            page: query.page,
            pageSize: query.pageSize,
            usage: usage ? totals : null,
          },
        });
      },
    );
  });

export default agentsPersonalRunnerWorkspaces;
