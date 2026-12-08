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
const {
  SkillSaveSchema,
  domainRouter,
  tags,
  SkillViewSchema,
  revisionConflict,
  caller,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { editableSkill, viewOf, skillParam, noSkill } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.patch(
    '/agents/skills/:skillId',
    scoped,
    editableSkill,
    describeRoute({
      tags,
      summary: 'Save a skill',
      operationId: 'agentsSaveSkill',
      ...cliRoute({
        command: 'skill update',
        args: ['skillId'],
        flags: {
          skillId: { name: 'skill' },
          content: { contentFile: true },
          expectedRevision: { name: 'revision' },
        },
        bodyFile: 'file',
        examples: ['skill update <skill> --content-file SKILL.md --revision 3'],
      }),
      description:
        "Saves a new version with everything it holds, its SKILL.md checked as a new skill's is; a new front matter `name` renames the skill. Its creator (at the related level of `agents.agents` edit) or a manager of skills may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.",
      responses: {
        200: dataResponse(SkillViewSchema),
        404: noSkill,
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    skillParam,
    apiValidator('json', SkillSaveSchema),
    async (context) => {
      const saved = await services.skills.save(
        context.req.valid('param').skillId,
        caller(context).userId,
        context.req.valid('json'),
      );
      return context.json({ data: await viewOf(context, saved.id) });
    },
  );
}
/** PATCH /api/agents/skills/:skillId. */
const agentsSaveSkill: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsSaveSkill;
