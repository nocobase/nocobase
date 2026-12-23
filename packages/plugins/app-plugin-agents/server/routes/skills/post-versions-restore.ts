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
  SkillRestoreInput,
  notFoundAs,
  revisionConflict,
  caller,
} = adminRoutes;

/** POST /api/agents/skills/:skillId/versions/:version/restore. */
const agentsRestoreSkillVersion: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { editableSkill, viewOf, versionParam } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).post(
      '/agents/skills/:skillId/versions/:version/restore',
      agentsGuards(container).personOrScopedKey,
      editableSkill,
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Restore a skill version',
        operationId: 'agentsRestoreSkillVersion',
        ...cliRoute({
          requiresAny: SKILL_EDIT_ACTIONS,
          command: 'skill version restore',
          args: ['skillId', 'version'],
          flags: {
            skillId: { name: 'skill' },
            expectedRevision: { name: 'revision' },
          },
          confirm: 'Make this version the current one?',
        }),
        description:
          'The version becomes current again, as a new version. Its creator (at the related level of `agents.agents` edit) or a manager of skills may. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
        responses: {
          200: dataResponse(SkillViewSchema),
          400: apiErrorResponse(
            400,
            'The version is the current one (`SKILL_VERSION_CURRENT`).',
          ),
          404: notFoundAs('The skill or version'),
          409: revisionConflict('skill'),
          ...apiErrorResponses,
        },
      }),
      versionParam,
      apiValidator('json', SkillRestoreInput),
      async (context) => {
        const { skillId, version } = context.req.valid('param');
        const restored = await services.skills.restore(
          skillId,
          version,
          caller(context).userId,
          context.req.valid('json').expectedRevision,
        );
        return context.json({ data: await viewOf(context, restored.id) });
      },
    );
  });

export default agentsRestoreSkillVersion;
