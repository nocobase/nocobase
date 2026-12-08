import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiValidator,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';

import {
  runnerRunsRoutes,
  runnerAuthentication,
  requireServedRunner,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { SkillBundleSchema, notFound, RunSkillParams, report, domainRouter } =
  runnerRunsRoutes;
type Agents = runnerRunsRoutes.Agents;

type RunnerEnv = runnerRunsRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  return router.get(
    '/agents/runners/runs/:runId/skills/:slug',
    runnerAuthentication(services),
    requireServedRunner,
    report(
      'agentsRunnerGetRunSkill',
      "Download one of a run's skills",
      SkillBundleSchema,
      {
        description:
          'The files of a skill the run gets, while the runner holds the run; any other skill is not found.',
      },
    ),
    apiValidator('param', RunSkillParams),
    async (context) => {
      const runner = context.get('runner');
      const { runId, slug } = context.req.valid('param');
      await services.reports.holds(runner, runId);
      const skills = await services.claims.runSkills(runner, runId);
      if (!skills.some((skill) => skill.slug === slug)) throw notFound('Skill');
      return context.json({
        data: await services.skills.bundle(services.tx.read(), slug),
      });
    },
  );
}
/** GET /api/agents/runners/runs/:runId/skills/:slug. */
const agentsRunnerGetRunSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerGetRunSkill;
