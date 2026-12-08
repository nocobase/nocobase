import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  scopedApiKeysToken,
  OwnApiKeysListMeta,
  ApiKeyViewSchema,
  handleApiKeysRouteError,
  keyRouteGuards,
  tags,
  signInOnly,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponses,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysListKeys: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).get(
      '/apiKeys',
      keyRouteGuards(container),
      describeRoute({
        tags,
        summary: 'List my API keys',
        operationId: 'apiKeysListKeys',
        ...cliRoute({
          command: 'api-key list',
          columns: [
            'id',
            'name',
            'start',
            'enabled',
            'expiresAt',
            'lastUsedAt',
          ],
        }),
        description: `${signInOnly} Never returns a key's secret. \`meta\` says whether the caller may create keys, and keys that act as them in full.`,
        responses: {
          200: listResponse(ApiKeyViewSchema, OwnApiKeysListMeta),
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const data = await keys.list(userId(context));
        return context.json({
          data,
          meta: {
            total: data.length,
            mayCreate: await keys.mayCreateOwn(userId(context)),
            allowSameAsMe: (await keys.rules()).allowSameAsMe,
          },
        });
      },
    );
  });

export default apiKeysListKeys;
