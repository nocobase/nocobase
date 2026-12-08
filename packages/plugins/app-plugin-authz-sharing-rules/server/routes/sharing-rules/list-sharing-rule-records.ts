import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  getRules,
  SHARING_RULES_SETTINGS,
} from '@nocobase/app-plugin-authz-sharing-rules/server/route-kit';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { AUTHORIZATION_API_TAGS as tags } from '@nocobase/app-plugin-authorization/server/extension';
import {
  PageMetaSchema,
  RecordOptionSchema,
  RecordsParams,
  RecordsQuery,
  authorizationToken,
  requireAuthorization,
  settingsGuard,
  settingsRouteError,
  ruleRecords,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationListSharingRuleRecords: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/sharingRules/records/:collection',
      requireAuthorization(container),

      settingsGuard(SHARING_RULES_SETTINGS, 'read'),
      describeRoute({
        tags,
        summary: `List a collection's records for the sharing rule record picker`,
        operationId: 'authorizationListSharingRuleRecords',
        description: `A page of the collection's records, each with its id and a label read from the first of \`title\`, \`name\`, \`orderNumber\`, \`username\` and \`email\` it has. Requires \`settings:authorization.sharing-rules\` \`read\`.`,
        responses: {
          200: listResponse(RecordOptionSchema, PageMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No collection of this name exists (`COLLECTION_NOT_FOUND`).',
          ),
        },
      }),
      apiValidator('param', RecordsParams),
      apiValidator('query', RecordsQuery),
      async (context) => {
        const { collection } = context.req.valid('param');
        const { page, pageSize } = context.req.valid('query');
        const result = await ruleRecords(host, collection, { page, pageSize });
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default authorizationListSharingRuleRecords;
