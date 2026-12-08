import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  chatRolesRoutes,
  agentsGuards,
  chatRoles,
} from '@nocobase/app-plugin-agents/server/route-kit';

type ChatRole = chatRolesRoutes.ChatRole;
const { forbidden, domainRouter, tags, ChatRoleSchema } = chatRolesRoutes;

type AdminEnv = chatRolesRoutes.AdminEnv;

export function createRoute(
  roles: () => Promise<readonly ChatRole[]>,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  return router.get(
    '/agents/chatRoles',
    guard,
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
        'Every permission set (role) by its key and title, for `Agent.chatRoles`. Needs `agents.agents` read.',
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
}
/** GET /api/agents/chatRoles. */
const agentsListChatRoles: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        () => chatRoles(container),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListChatRoles;
