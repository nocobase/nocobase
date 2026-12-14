import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillViewSchema } = adminRoutes;

/** GET /api/agents/skills/:skillId. */
const agentsGetSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, viewOf, skillParam, noSkill } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get a skill',
        operationId: 'agentsGetSkill',
        ...cliRoute({
          action: 'agents.skills/read',
          command: 'skill get',
          args: ['skillId'],
          flags: { skillId: { name: 'skill' } },
        }),
        description:
          'Its body, files and where it is attached, with whether the caller may edit it. Needs `agents.skills` read.',
        responses: {
          200: dataResponse(SkillViewSchema),
          404: noSkill,
          ...apiErrorResponses,
        },
      }),
      skillParam,
      async (context) =>
        context.json({
          data: await viewOf(context, context.req.valid('param').skillId),
        }),
    );
  });

export default agentsGetSkill;
