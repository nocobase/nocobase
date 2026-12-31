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
  SubjectListQuery,
  SubjectOptionSchema,
  SubjectTypeParams,
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
  subjectDirectory,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationListRestrictionRuleSubjects: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono().onError(settingsRouteError()).get(
      '/authorization/restrictionRules/subjects/:type',
      requireRuleAccess(container, RESTRICTION_RULES_SETTINGS, 'view'),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({ action: `${RESTRICTION_RULES_SETTINGS}/view` }),
        tags,
        summary: `List the subjects of one type for restriction rule settings`,
        operationId: 'authorizationListRestrictionRuleSubjects',
        description: `A page of the subjects of \`type\` an administrator can pick, such as users. \`q\` searches them. Requires \`resource:authorization.restrictionRules\` \`view\`.`,
        responses: {
          200: listResponse(SubjectOptionSchema, PageMetaSchema),
          ...apiErrorResponses,
          404: apiErrorResponse(
            404,
            'No subject directory is registered for this subject type (`UNKNOWN_SUBJECT_TYPE`).',
          ),
        },
      }),
      apiValidator('param', SubjectTypeParams),
      apiValidator('query', SubjectListQuery),
      async (context) => {
        const selection = subjectDirectory(
          host,
          context.req.valid('param').type,
        );
        const { q, page, pageSize } = context.req.valid('query');
        const result = await selection.list(
          { ...(q === undefined ? {} : { search: q }), page, pageSize },
          { authz: context.var.authz },
        );
        return context.json({
          data: result.items,
          meta: { page, pageSize, total: result.total },
        });
      },
    );
  });

export default authorizationListRestrictionRuleSubjects;
