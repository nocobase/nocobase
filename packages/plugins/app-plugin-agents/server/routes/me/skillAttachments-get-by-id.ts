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
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { tags, SkillAttachmentsSchema } = adminRoutes;

/** GET /api/me/agents/skillAttachments/:scopeKind/:scopeId. */
const agentsPersonalGetSkillAttachments: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { ownScope, scopeParam, noScope } = adminRoutes.adminRequestHelpers(
      services,
      container,
    );

    return new Hono().onError(errorHandler).get(
      '/me/agents/skillAttachments/:scopeKind/:scopeId',
      agentsGuards(container).personal,
      ownScope(false),
      describeRoute({
        tags,
        summary: "Personal: Get a scope's default skills",
        operationId: 'agentsPersonalGetSkillAttachments',
        ...cliRoute(false),
        description:
          'Only a personal scope authorized for this user. Team defaults are excluded.',
        responses: {
          200: dataResponse(SkillAttachmentsSchema.clone()),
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

export default agentsPersonalGetSkillAttachments;
