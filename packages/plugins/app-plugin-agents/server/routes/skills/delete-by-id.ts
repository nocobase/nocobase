import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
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
const { tags } = adminRoutes;

/** DELETE /api/agents/skills/:skillId. */
const agentsDeleteSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { policyAllows, protectedSkill, can, skillParam, noSkill } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).delete(
      '/agents/skills/:skillId',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Delete a skill',
        operationId: 'agentsDeleteSkill',
        ...cliRoute({
          action: 'agents.skills/manage',
          command: 'skill delete',
          args: ['skillId'],
          flags: { skillId: { name: 'skill' } },
          confirm: 'Delete this skill from the library?',
        }),
        description:
          'Needs `agents.skills` manage. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
        responses: {
          204: emptyResponse(),
          404: noSkill,
          ...apiErrorResponses,
        },
      }),
      skillParam,
      async (context) => {
        const { skillId } = context.req.valid('param');
        if (
          !(await policyAllows('canDelete', await services.skills.get(skillId)))
        )
          throw protectedSkill('deleted');
        await services.skills.remove(skillId);
        return context.body(null, 204);
      },
    );
  });

export default agentsDeleteSkill;
