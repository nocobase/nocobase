import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const { SkillInputSchema, domainRouter, tags, SkillDetailSchema, caller } =
  adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.post(
    '/agents/skills',
    scoped,
    can('agents.skills', 'manage'),
    describeRoute({
      tags,
      summary: 'Create a skill',
      operationId: 'agentsCreateSkill',
      ...cliRoute({
        command: 'skill create',
        bodyFile: 'file',
        flags: { content: { contentFile: true } },
        examples: ['skill create --content-file SKILL.md'],
      }),
      description:
        "Named and described by its SKILL.md front matter, checked against the Agent Skills specification: a problem answers 400 with each one's `field` and `reason` in `metadata.problems` (`taken` when another skill has the name). Needs `agents.skills` manage.",
      responses: {
        201: dataResponse(SkillDetailSchema, 'Created.'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', SkillInputSchema),
    async (context) =>
      context.json(
        {
          data: await services.skills.create(
            caller(context).userId,
            context.req.valid('json'),
          ),
        },
        201,
      ),
  );
}
/** POST /api/agents/skills. */
const agentsCreateSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        () =>
          container.has(skillPolicyToken)
            ? container.resolve(skillPolicyToken)
            : undefined,
        () =>
          container.has(usagePolicyToken)
            ? container.resolve(usagePolicyToken)
            : undefined,
      ) as unknown as Hono,
  );
export default agentsCreateSkill;
