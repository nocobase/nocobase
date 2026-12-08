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
  SkillFileQuery,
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

  const { can, versionParam } = adminRoutes.adminRequestHelpers(
    services,
    skillPolicy,
    usagePolicy,
  );

  return router.get(
    '/agents/skills/:skillId/versions/:version/file',
    scoped,
    can('agents.skills', 'read'),
    describeRoute({
      tags,
      summary: 'Download a skill file',
      operationId: 'agentsGetSkillFile',
      ...cliRoute({
        command: 'skill file get',
        args: ['skillId', 'version'],
        flags: { skillId: { name: 'skill' } },
        examples: ['skill file get <skill> 3 --path assets/logo.png --out .'],
      }),
      description:
        "One file of a version, as it is stored, named by its path's last part. Needs `agents.skills` read.",
      responses: {
        200: {
          description: 'The file.',
          content: {
            'application/octet-stream': {
              schema: { type: 'string', format: 'binary' },
            },
          },
        },
        404: notFoundAs('The skill, version or file'),
        ...apiErrorResponses,
      },
    }),
    versionParam,
    apiValidator('query', SkillFileQuery),
    async (context) => {
      const { skillId, version } = context.req.valid('param');
      const file = await services.skills.file(
        skillId,
        version,
        context.req.valid('query').path,
      );
      return new Response(Buffer.from(file.bytes), {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(file.bytes.length),
          'Content-Disposition': attachmentDisposition(
            file.path.split('/').pop() ?? 'file',
          ),
        },
      });
    },
  );
}
/** GET /api/agents/skills/:skillId/versions/:version/file. */
const agentsGetSkillFile: AppApiRouteContribution<AppPluginApplication> =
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
export default agentsGetSkillFile;
