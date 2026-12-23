import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  getRules,
  translateDefaultAccessError,
  DEFAULT_ACCESS_SETTINGS,
} from '@nocobase/app-plugin-authz-default-access/server/route-kit';
import {
  cliRoute,
  apiErrorResponses,
  dataResponse,
  describeRoute,
  defineApiRoutes,
} from '@nocobase/app-server/router';
import { AUTHORIZATION_API_TAGS as tags } from '@nocobase/app-plugin-authorization/server/extension';
import {
  authorizationOptions,
  AuthorizationOptionsSchema,
  authorizationToken,
  requireRuleAccess,
  settingsRouteError,
} from '@nocobase/app-plugin-authorization/server/route-kit';
import { Hono } from 'hono';

const authorizationListDefaultAccessRuleOptions: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    if (!container.has(authorizationToken)) return new Hono();
    const host = container.resolve(authorizationToken);
    const api = getRules(host);
    if (!api) return new Hono();

    return new Hono()
      .onError(settingsRouteError(translateDefaultAccessError))
      .get(
        '/authorization/defaultAccess/options',
        requireRuleAccess(container, DEFAULT_ACCESS_SETTINGS, 'view'),
        describeRoute({
          security: credentialRouteSecurity,
          ...cliRoute({ action: `${DEFAULT_ACCESS_SETTINGS}/view` }),
          tags,
          summary: `List what a default access rule can target`,
          operationId: 'authorizationListDefaultAccessRuleOptions',
          description: `The workspace catalogue narrowed to resources with data scopes, which is all a rule can target, with the subject types, record access definitions and collections the settings page offers. Requires \`resource:authorization.defaultAccess\` \`view\`.`,
          responses: {
            200: dataResponse(AuthorizationOptionsSchema),
            ...apiErrorResponses,
          },
        }),
        async (context) =>
          context.json({
            data: await authorizationOptions(host, { rules: true }),
          }),
      );
  });

export default authorizationListDefaultAccessRuleOptions;
