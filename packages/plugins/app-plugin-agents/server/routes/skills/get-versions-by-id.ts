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
const { tags, SkillVersionDetailSchema, notFoundAs } = adminRoutes;

/** GET /api/agents/skills/:skillId/versions/:version. */
const agentsGetSkillVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, versionParam } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId/versions/:version',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get a skill version',
        operationId: 'agentsGetSkillVersion',
        ...cliRoute({
          action: 'agents.skills/read',
          command: 'skill version get',
          args: ['skillId', 'version'],
          flags: { skillId: { name: 'skill' } },
        }),
        description: 'Needs `agents.skills` read.',
        responses: {
          200: dataResponse(SkillVersionDetailSchema),
          404: notFoundAs('The skill or version'),
          ...apiErrorResponses,
        },
      }),
      versionParam,
      async (context) => {
        const { skillId, version } = context.req.valid('param');
        return context.json({
          data: await services.skills.version(skillId, version),
        });
      },
    );
  });

export default agentsGetSkillVersion;
