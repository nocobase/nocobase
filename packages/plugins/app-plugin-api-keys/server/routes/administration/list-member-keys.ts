import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  type ApiKeysConfig,
  memberApiKeysToken,
  access,
  handleApiKeysRouteError,
  keyAdministrationGuards,
  keyManagementSecurity,
  tags,
  readAccess,
  MemberKeySchema,
  ListMemberKeysQuery,
  TotalMeta,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListMemberKeys: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container, config }) => {
    const router = new Hono();
    if (
      !container.has(authenticationToken) ||
      !container.has(authorizationToken) ||
      !container.has(memberApiKeysToken) ||
      config.get<ApiKeysConfig>('apiKeys')?.keyAdministrationRoutes === false
    )
      return router;
    const members = container.resolve(memberApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys/members',
      keyAdministrationGuards(container),
      access('read'),
      describeRoute({
        security: keyManagementSecurity,
        ...cliRoute({
          command: 'api-key member list',
          action: 'apiKeys/read',
        }),
        tags,
        summary: "List members' personal keys",
        operationId: 'apiKeysListMemberKeys',
        description: `${readAccess} Every member's personal keys, newest first, never a secret: \`sameAsMember\` keeps those that act as their member in full, \`idleDays\` those unused for that long.`,
        responses: {
          200: listResponse(MemberKeySchema, TotalMeta),
          ...apiErrorResponses,
        },
      }),
      apiValidator('query', ListMemberKeysQuery),
      async (context) => {
        const query = context.req.valid('query');
        const { data, total } = await members.list({
          ...(query.q ? { search: query.q } : {}),
          sameAsMember: query.sameAsMember,
          ...(query.idleDays ? { idleDays: query.idleDays } : {}),
          ...(query.keyId ? { keyId: query.keyId } : {}),
          ...(query.page ? { page: query.page } : {}),
          ...(query.pageSize ? { pageSize: query.pageSize } : {}),
        });
        return context.json({ data, meta: { total } });
      },
    );
  });

export default apiKeysListMemberKeys;
