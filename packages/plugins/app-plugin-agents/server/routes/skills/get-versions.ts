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
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillVersionSchema } = adminRoutes;

/** GET /api/agents/skills/:skillId/versions. */
const agentsListSkillVersions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, skillParam, noSkill } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId/versions',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "List a skill's versions",
        operationId: 'agentsListSkillVersions',
        ...cliRoute({
          action: 'agents.skills/read',
          command: 'skill version list',
          args: ['skillId'],
          flags: { skillId: { name: 'skill' } },
          columns: ['version', 'name', 'note', 'createdByName', 'createdAt'],
        }),
        description: 'Newest first. Needs `agents.skills` read.',
        responses: {
          200: listResponse(SkillVersionSchema),
          404: noSkill,
          ...apiErrorResponses,
        },
      }),
      skillParam,
      async (context) => {
        const data = await services.skills.versions(
          context.req.valid('param').skillId,
        );
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListSkillVersions;
