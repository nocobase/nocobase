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
  SkillSaveSchema,
  SKILL_EDIT_ACTIONS,
  tags,
  SkillViewSchema,
  revisionConflict,
  caller,
} = adminRoutes;

/** PATCH /api/agents/skills/:skillId. */
const agentsSaveSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { editableSkill, viewOf, skillParam, noSkill } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).patch(
      '/agents/skills/:skillId',
      agentsGuards(container).personOrScopedKey,
      editableSkill,
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Save a skill',
        operationId: 'agentsSaveSkill',
        ...cliRoute({
          requiresAny: SKILL_EDIT_ACTIONS,
          command: 'skill update',
          args: ['skillId'],
          flags: {
            skillId: { name: 'skill' },
            content: { contentFile: true },
            expectedRevision: { name: 'revision' },
          },
          bodyFile: 'file',
          examples: [
            'skill update <skill> --content-file SKILL.md --revision 3',
          ],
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
  });

export default agentsSaveSkill;
