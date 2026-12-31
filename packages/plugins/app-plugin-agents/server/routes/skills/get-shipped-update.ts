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
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillShippedUpdateSchema, notFoundAs } = adminRoutes;

/** GET /api/agents/skills/:skillId/shippedUpdate. */
const agentsGetSkillShippedUpdate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, skillParam } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId/shippedUpdate',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Get the newer content an application ships for a skill',
        operationId: 'agentsGetSkillShippedUpdate',
        ...cliRoute({
          action: 'agents.skills/read',
          command: 'skill shipped-update get',
          args: ['skillId'],
          flags: { skillId: { name: 'skill' } },
        }),
        description:
          'For a skill an application ships and someone changed: the content its current release ships, to compare before taking it. Needs `agents.skills` read.',
        responses: {
          200: dataResponse(SkillShippedUpdateSchema),
          404: notFoundAs('The skill, or newer content for it'),
          ...apiErrorResponses,
        },
      }),
      skillParam,
      async (context) =>
        context.json({
          data: await services.skills.shippedUpdate(
            context.req.valid('param').skillId,
          ),
        }),
    );
  });

export default agentsGetSkillShippedUpdate;
