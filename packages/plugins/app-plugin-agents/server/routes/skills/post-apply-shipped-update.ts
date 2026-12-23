import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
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
  SkillApplyUpdateSchema,
  revisionConflict,
  caller,
} = adminRoutes;

/** POST /api/agents/skills/:skillId/applyShippedUpdate. */
const agentsApplySkillShippedUpdate: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { editableSkill, viewOf, skillParam, noSkill } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/skills/:skillId/applyShippedUpdate',
      agentsGuards(container).personOrScopedKey,
      editableSkill,
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Update a skill to what its application ships',
        operationId: 'agentsApplySkillShippedUpdate',
        ...cliRoute({
          requiresAny: SKILL_EDIT_ACTIONS,
          command: 'skill shipped-update apply',
          args: ['skillId'],
          flags: {
            skillId: { name: 'skill' },
            expectedRevision: { name: 'revision' },
          },
          confirm: 'Replace this skill with the version its application ships?',
        }),
        description:
          'The reviewed content (`shipped.update.hash`) becomes the current version, its name included; the changed version stays in the history. When the skill was renamed and another skill has its shipped name by now, the update answers 400 and changes nothing: rename or delete that skill first, or keep the changed version with `dismissShippedUpdate`. Whoever may edit the skill may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
        responses: {
          200: dataResponse(SkillViewSchema),
          400: apiErrorResponse(
            400,
            'The input is not valid, or another skill has the shipped name (`metadata.problems` holds `field` `name` with `reason` `taken`).',
          ),
          404: noSkill,
          409: revisionConflict('skill'),
          ...apiErrorResponses,
        },
      }),
      skillParam,
      apiValidator('json', SkillApplyUpdateSchema),
      async (context) => {
        const { skillId } = context.req.valid('param');
        await services.skills.applyShippedUpdate(
          skillId,
          caller(context).userId,
          context.req.valid('json'),
        );
        return context.json({ data: await viewOf(context, skillId) });
      },
    );
  });

export default agentsApplySkillShippedUpdate;
