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
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
const { SkillIdsSchema, tags, SkillAttachmentsSchema } = adminRoutes;

/** PUT /api/settings/agents/skillAttachments/:scopeKind/:scopeId. */
const agentsReplaceSkillAttachments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { protectedSkill, scopeOf, scopeParam, noScope } =
      adminRoutes.adminRequestHelpers(services, container);

    return new Hono().onError(errorHandler).put(
      '/settings/agents/skillAttachments/:scopeKind/:scopeId',
      agentsGuards(container).settings('agents.skills', 'manage'),
      scopeOf(false, true),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Replace a scope's default skills",
        operationId: 'agentsReplaceSkillAttachments',
        ...cliRoute({
          action: 'agents.skills/manage',
          command: 'skill attachment set',
          flags: {
            scopeKind: {
              name: 'kind',
              description:
                'The scope kind: `global`, `workdir`, or one the application registers.',
            },
            scopeId: {
              name: 'scope',
              description:
                'The scope: `default` for global, a working directory id, or the id the application gives.',
            },
            skillIds: { name: 'skills' },
          },
          examples: [
            'skill attachment set global default --skills <skill>,<skill>',
            'skill attachment set global default --file empty-skills.json',
            'skill attachment set workdir <workdir> --skills <skill>,<skill>',
          ],
        }),
        description:
          'Makes `skillIds` the skills attached to the scope. Global accepts only default and requires agents.skills manage; Other scopes use personal routes. An empty skillIds array clears attachments. Agent attachments are refused. A skill the application keeps out of the scope is refused with 403 `SKILL_PROTECTED` when newly attached.',
        responses: {
          200: dataResponse(SkillAttachmentsSchema),
          400: apiErrorResponse(
            400,
            'A skill id is unknown (`INVALID_ARGUMENT`).',
          ),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      apiValidator('json', SkillIdsSchema),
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

export default agentsReplaceSkillAttachments;
