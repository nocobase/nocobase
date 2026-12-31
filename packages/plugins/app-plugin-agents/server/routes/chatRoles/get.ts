import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  chatRolesRoutes,
  agentsGuards,
  chatRoles,
} from '@nocobase/app-plugin-agents/server/route-kit';

const { forbidden, tags, ChatRoleSchema } = chatRolesRoutes;

/** GET /api/agents/chatRoles. */
const agentsListChatRoles: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const roles = () => chatRoles(container);
    return new Hono().onError(errorHandler).get(
      '/agents/chatRoles',
      agentsGuards(container).personOrScopedKey,
      async (context, next) => {
        if (!(await context.get('caller').can('agents.agents', 'read')))
          throw forbidden('This needs agents.agents read permission.');
        await next();
      },
      describeRoute({
        tags,
        summary: 'List the roles an agent’s chat may be limited to',
        operationId: 'agentsListChatRoles',
        // UI-only: the Agent page's "Who can chat" picker.
        ...cliRoute(false),
        description:
          'Every visible permission set (role) by its key and title, for `Agent.chatRoles`. Needs `agents.agents` read.',
        responses: {
          200: listResponse(ChatRoleSchema),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await roles();
        return context.json({ data, meta: { total: data.length } });
      },
    );
  });

export default agentsListChatRoles;
