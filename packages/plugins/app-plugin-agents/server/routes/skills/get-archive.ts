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
const { tags, SkillArchiveQuery, attachmentDisposition, notFoundAs } =
  adminRoutes;

/** GET /api/agents/skills/:skillId/archive. */
const agentsExportSkill: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { can, skillParam } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/agents/skills/:skillId/archive',
      agentsGuards(container).personOrScopedKey,
      can('agents.skills', 'read'),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Export a skill',
        operationId: 'agentsExportSkill',
        ...cliRoute({
          action: 'agents.skills/read',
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
  });

export default agentsExportSkill;
