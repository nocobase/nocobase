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
  runnerAdminRoutes,
  requireRunnerAdmin,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  requestToolDetection,
  runnerPublicData,
  forbidden,
  domainRouter,
  tags,
  RunnerPatchInput,
  RunnerSchema,
  caller,
} = runnerAdminRoutes;
type Agents = runnerAdminRoutes.Agents;

type AdminEnv = runnerAdminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { runnerParam, notVisible, can, runnerRights, visibleRunner } =
    runnerAdminRoutes.runnerAdminRequestHelpers(services);
  const editErrors = {
    ...apiErrorResponses,
    403: apiErrorResponse(
      403,
      'Only the owner may edit personal tools. A manager of runners (`agents.runners` manage) may edit shared tools, and other settings only once the owner can no longer act.',
    ),
    404: notVisible,
  };
  return router.patch(
    '/agents/runners/:runnerId',
    guard,
    describeRoute({
      tags,
      summary: 'Update a runner',
      operationId: 'agentsUpdateRunner',
      ...cliRoute({
        command: 'runtime update',
        args: ['runnerId'],
        flags: { runnerId: { name: 'runtime' } },
      }),
      description:
        'Owners may change their runners. Managers of runners (`agents.runners` manage) may change shared tool selections and request detection, but cannot change personal tools or other settings of a runner with an active owner.',
      responses: { 200: dataResponse(RunnerSchema), ...editErrors },
    }),
    runnerParam,
    apiValidator('json', RunnerPatchInput),
    async (context) => {
      const runner = await visibleRunner(context);
      const patch = context.req.valid('json');
      const rights = await runnerRights(context, runner);
      const toolsOnly = Object.keys(patch).every(
        (key) => key === 'enabledTools' || key === 'redetectTools',
      );
      const owner = runner.ownerUserId === caller(context).userId;
      const toolsAllowed =
        owner ||
        (runner.trust === 'team' &&
          (await can(caller(context), 'agents.runners', 'manage')));
      if (
        !(toolsOnly ? toolsAllowed : rights.edit) ||
        ((patch.enabledTools !== undefined || patch.redetectTools) &&
          !toolsAllowed)
      )
        throw forbidden(
          'Only the owner may edit personal tools; shared tools may also be edited by runner managers.',
        );
      const { redetectTools, ...settings } = patch;
      const saved = Object.keys(settings).length
        ? await services.runners.update(runner.id, settings)
        : runner;
      if (redetectTools) requestToolDetection(runner.id);
      return context.json({ data: runnerPublicData(saved) });
    },
  );
}
/** PATCH /api/agents/runners/:runnerId. */
const agentsUpdateRunner: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        requireRunnerAdmin(container),
      ) as unknown as Hono,
  );
export default agentsUpdateRunner;
