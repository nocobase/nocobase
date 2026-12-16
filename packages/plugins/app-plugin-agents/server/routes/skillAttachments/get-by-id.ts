import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import {
  errorHandler,
  personOrRunSecurity,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillAttachmentsSchema } = adminRoutes;

/** GET /api/settings/agents/skillAttachments/:scopeKind/:scopeId. */
const agentsGetSkillAttachments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { scopeOf, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/settings/agents/skillAttachments/:scopeKind/:scopeId',
      agentsGuards(container).settings('agents.skills', 'read'),
      scopeOf(false, false),
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: "Get a scope's default skills",
        operationId: 'agentsGetSkillAttachments',
        ...cliRoute({
          action: 'agents.skills/read',
          command: 'skill attachment get',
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
          },
        }),
        description:
          'The skills every run gets: global default, then application scopes, then working directories; later scopes override the same slug. Requires agents.skills read.',
        responses: {
          200: dataResponse(SkillAttachmentsSchema),
          404: noScope,
          ...apiErrorResponses,
        },
      }),
      scopeParam,
      async (context) =>
        context.json({
          data: {
            skillIds: await services.skills.attached(context.get('target')),
          },
        }),
    );
  });

export default agentsGetSkillAttachments;
