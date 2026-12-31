import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  getRules,
  RESTRICTION_RULES_SETTINGS,
} from '@nocobase/app-plugin-authz-restriction-rules/server/route-kit';
import {
  cliRoute,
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
  requireRuleAccess,
  settingsRouteError,
  ruleRecords,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationListRestrictionRuleRecords: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/restrictionRules/records/:collection',
      requireRuleAccess(container, RESTRICTION_RULES_SETTINGS, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${RESTRICTION_RULES_SETTINGS}/view` }),
        tags,
        summary: `List a collection's records for the restriction rule record picker`,
        operationId: 'authorizationListRestrictionRuleRecords',
        description: `A page of the collection's records, each with its id and a label read from the first of \`title\`, \`name\`, \`orderNumber\`, \`username\` and \`email\` it has. Requires \`resource:authorization.restrictionRules\` \`view\`.`,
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
        const result = await ruleRecords(host, context.var.authz, collection, {
          page,
          pageSize,
        });
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default authorizationListRestrictionRuleRecords;
