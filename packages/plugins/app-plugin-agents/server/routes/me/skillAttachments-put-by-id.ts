import type { AppPluginApplication } from '@nocobase/app-server/plugins';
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
import { Hono } from 'hono';

import {
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
const { SkillIdsSchema, tags, SkillAttachmentsSchema } = adminRoutes;

/** PUT /api/me/agents/skillAttachments/:scopeKind/:scopeId. */
const agentsPersonalReplaceSkillAttachments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { protectedSkill, ownScope, scopeParam, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).put(
      '/me/agents/skillAttachments/:scopeKind/:scopeId',
      agentsGuards(container).personal,
      ownScope(true),
      describeRoute({
        tags,
        summary: "Personal: Replace a scope's default skills",
        operationId: 'agentsPersonalReplaceSkillAttachments',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Team defaults are excluded.',
        responses: {
          200: dataResponse(SkillAttachmentsSchema.clone()),
          400: apiErrorResponse(
            400,
            'A skill id is unknown (`INVALID_ARGUMENT`).',
          ),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      apiValidator('json', SkillIdsSchema.clone()),
      async (context) => {
        const target = context.get('target');
        const { skillIds } = context.req.valid('json');
        const canAttach = container.has(skillPolicyToken)
          ? container.resolve(skillPolicyToken).canAttach
          : undefined;
        if (canAttach) {
          const before = new Set(await services.skills.attached(target));
          const added = new Set(skillIds.filter((id) => !before.has(id)));
          // Only the newly attached skills are read, whatever the library's size.
          for (const skill of await services.skills.list([...added]))
            if (!(await canAttach(skill, target)))
              throw protectedSkill(`attached here (${skill.slug})`);
        }
        return context.json({
          data: { skillIds: await services.skills.attach(target, skillIds) },
        });
      },
    );
  });

export default agentsPersonalReplaceSkillAttachments;
