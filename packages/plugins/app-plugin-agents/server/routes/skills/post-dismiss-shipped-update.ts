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
const {
  SKILL_EDIT_ACTIONS,
  tags,
  SkillViewSchema,
  SkillDismissUpdateSchema,
  revisionConflict,
} = adminRoutes;

/** POST /api/agents/skills/:skillId/dismissShippedUpdate. */
const agentsDismissSkillShippedUpdate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { editableSkill, viewOf, skillParam, noSkill } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/skills/:skillId/dismissShippedUpdate',
      agentsGuards(container).personOrScopedKey,
      editableSkill,
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Keep a changed skill instead of the shipped update',
        operationId: 'agentsDismissSkillShippedUpdate',
        ...cliRoute({
          requiresAny: SKILL_EDIT_ACTIONS,
          command: 'skill shipped-update dismiss',
          args: ['skillId'],
          flags: { skillId: { name: 'skill' } },
        }),
        description:
          'The skill stays as it is and this content (`shipped.update.hash`) is not offered again; a later release that changes the skill is. Whoever may edit the skill may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
        responses: {
          200: dataResponse(SkillViewSchema),
          404: noSkill,
          409: revisionConflict('skill'),
          ...apiErrorResponses,
        },
      }),
      skillParam,
      apiValidator('json', SkillDismissUpdateSchema),
      async (context) => {
        const { skillId } = context.req.valid('param');
        await services.skills.dismissShippedUpdate(
          skillId,
          context.req.valid('json').hash,
        );
        return context.json({ data: await viewOf(context, skillId) });
      },
    );
  });

export default agentsDismissSkillShippedUpdate;
