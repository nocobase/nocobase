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
const { tags, SkillSchema } = adminRoutes;

/** GET /api/agents/skills. */
const agentsListSkills: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono()
      .onError(errorHandler)
      .get(
        '/agents/skills',
        agentsGuards(container).personOrScopedKey,
        can('agents.skills', 'read'),
        describeRoute({
          security: personOrRunSecurity,
          tags,
          summary: 'List skills',
          operationId: 'agentsListSkills',
          ...cliRoute({
            action: 'agents.skills/read',
            command: 'skill list',
            columns: ['id', 'name', 'version', 'updatedAt'],
          }),
          description: 'The skill library. Needs `agents.skills` read.',
          responses: { 200: listResponse(SkillSchema), ...apiErrorResponses },
        }),
        async (context) => {
          const data = await services.skills.list();
          return context.json({ data, meta: { total: data.length } });
        },
      );
  });

export default agentsListSkills;
