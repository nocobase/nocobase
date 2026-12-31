import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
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
const { SkillInputSchema, tags, SkillDetailSchema, caller } = adminRoutes;

/** POST /api/agents/skills. */
const agentsCreateSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can } = adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/skills',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'manage'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Create a skill',
        operationId: 'agentsCreateSkill',
        ...cliRoute({
          action: 'agents.skills/manage',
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
  });

export default agentsCreateSkill;
