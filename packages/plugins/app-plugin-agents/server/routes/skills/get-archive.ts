import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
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
type Agents = adminRoutes.Agents;
type SkillPolicy = adminRoutes.SkillPolicy;
type UsagePolicy = adminRoutes.UsagePolicy;
const {
  domainRouter,
  tags,
  SkillArchiveQuery,
  attachmentDisposition,
  notFoundAs,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;
export function createRoute(
  services: Agents,
  scoped: MiddlewareHandler<AdminEnv>,
  skillPolicy: () => SkillPolicy | undefined = () => undefined,
  usagePolicy: () => UsagePolicy | undefined = () => undefined,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { can, skillParam } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/skills/:skillId/archive',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Export a skill',
      operationId: 'agentsExportSkill',
      ...cliRoute({
        command: 'skill export',
        args: ['skillId'],
        flags: { skillId: { name: 'skill' } },
        examples: ['skill export <skill> --version 2 --out skills/'],
      }),
      description:
        'A version (the current one by default) as a zip in the Agent Skills layout: `<slug>/SKILL.md` with its front matter, and its files, executable ones with the executable bit. Needs `agents.skills` read.',
      responses: {
        200: {
          description: 'The zip.',
          headers: {
            'Content-Disposition': {
              description: '`attachment`, named `<slug>-v<version>.zip`.',
              schema: { type: 'string' },
            },
          },
          content: {
            'application/zip': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        404: notFoundAs('The skill or version'),
        ...apiErrorResponses,
      },
    }),
    skillParam,
    apiValidator('query', SkillArchiveQuery),
    async (context) => {
      const archive = await services.skills.exportArchive(
        context.req.valid('param').skillId,
        context.req.valid('query').version,
      );
      return new Response(Buffer.from(archive.bytes), {
        headers: {
          'Content-Type': 'application/zip',
          'Content-Length': String(archive.bytes.length),
          'Content-Disposition': attachmentDisposition(archive.filename),
        },
      });
    },
  );
}
/** GET /api/agents/skills/:skillId/archive. */
const agentsExportSkill: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsExportSkill;
