import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import {
  agentsToken,
  skillPolicyToken,
  usagePolicyToken,
} from '@nocobase/app-plugin-agents/server/tokens';
const {
  SKILL_UPLOAD_MAX_BYTES,
  SkillImportSchema,
  forbidden,
  notFound,
  domainRouter,
  tags,
  SkillViewSchema,
  revisionConflict,
  caller,
  requireCan,
  mayEdit,
} = adminRoutes;
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;

type AdminEnv = adminRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { policyAllows, protectedSkill, viewOf, noSkill } =
    adminRoutes.adminRequestHelpers(services, skillPolicy, usagePolicy);

  return router.post(
    '/agents/skills/import',
    scoped,
    describeRoute({
      tags,
      summary: 'Import a skill',
      operationId: 'agentsImportSkill',
      ...cliRoute({
        command: 'skill import',
        flags: {
          skillId: {
            name: 'skill',
            description:
              'Import as a new version of this skill instead of a new skill.',
          },
          expectedRevision: { name: 'revision' },
        },
        uploads: {
          archive: {
            upload: 'agentsUploadSkillFile',
            field: 'archive',
            maxBytes: SKILL_UPLOAD_MAX_BYTES,
            description:
              "The zip: SKILL.md (with `name` and `description` in its front matter) at its root or in a single top folder named as `name`, beside the skill's files.",
          },
        },
        examples: [
          'skill import --archive release-notes.zip',
          'skill import --archive release-notes.zip --skill <skill> --revision 3',
        ],
      }),
      description:
        'A zip in the Agent Skills layout, uploaded first (`agentsUploadSkillFile`): a new skill named by its front matter, or with `skillId` a new version of that skill, checked as a save is. Executable files stay executable. A new skill needs `agents.skills` manage; a new version, the right to edit the skill. A skill the application protects is refused with 403 `SKILL_PROTECTED`.',
      responses: {
        201: dataResponse(SkillViewSchema, 'Imported.'),
        404: noSkill,
        409: revisionConflict('skill'),
        ...apiErrorResponses,
      },
    }),
    apiValidator('json', SkillImportSchema),
    async (context) => {
      const input = context.req.valid('json');
      const who = caller(context);
      if (input.skillId) {
        const skill = await services.skills.get(input.skillId);
        if (!(await mayEdit(who, skill.createdById))) {
          if (!(await who.can('agents.skills', 'read')))
            throw notFound('Skill');
          throw forbidden(
            'Only its creator (with the related level of agents.agents edit) or a manager of skills may edit this skill.',
          );
        }
        if (!(await policyAllows('canEdit', skill)))
          throw protectedSkill('edited');
      } else await requireCan(context, 'agents.skills', 'manage');
      const imported = await services.skills.importArchive(who.userId, input);
      return context.json({ data: await viewOf(context, imported.id) }, 201);
    },
  );
}
/** POST /api/agents/skills/import. */
const agentsImportSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).personOrScopedKey,
        () =>
          container.has(skillPolicyToken)
            ? container.resolve(skillPolicyToken)
            : undefined,
        () =>
          container.has(usagePolicyToken)
            ? container.resolve(usagePolicyToken)
            : undefined,
      ) as unknown as Hono,
  );
export default agentsImportSkill;
