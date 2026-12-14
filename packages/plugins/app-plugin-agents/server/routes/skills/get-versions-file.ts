import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillFileQuery, attachmentDisposition, notFoundAs } = adminRoutes;

/** GET /api/agents/skills/:skillId/versions/:version/file. */
const agentsGetSkillFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, versionParam } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId/versions/:version/file',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Download a skill file',
        operationId: 'agentsGetSkillFile',
        ...cliRoute({
          action: 'agents.skills/read',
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
  });

export default agentsGetSkillFile;
