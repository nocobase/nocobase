import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import {
  AUTH_LDAP_TAGS,
  authenticationToken,
  authLdapServiceToken,
  CONNECTION_TEST_AUDIT,
  handleAuthLdapRouteError,
  LDAP_DIRECTORY_SETTINGS,
  LDAP_TEST_CONNECTION_ACTION,
  LdapConnectionTestInputSchema,
  LdapConnectionTestResultSchema,
  limitConnectionTests,
  requireConnectionTest,
} from '@nocobase/app-plugin-auth-ldap/server/route-kit';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { describeAudit } from '@nocobase/audit';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const authLdapTestConnection: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const auth = container.resolve(authenticationToken);
    return new Hono().onError(handleAuthLdapRouteError).post(
      '/authLdap/connection/test',
      auth.required({ scopedKeys: true }),
      requireConnectionTest(container),
      limitConnectionTests(container),
      describeAudit(CONNECTION_TEST_AUDIT),
      describeRoute({
        security: credentialRouteSecurity,
        ...cliRoute({
          action: `${LDAP_DIRECTORY_SETTINGS}/${LDAP_TEST_CONNECTION_ACTION}`,
        }),
        operationId: 'authLdapTestConnection',
        summary: 'Test the connection to the LDAP directory',
        description: `Resolves the host names, connects with the configured TLS, binds the service account, reads the user search base and, when \`username\` is given, finds that user (with \`userDnTemplate\`, reads the entry it names instead) and returns the DNs of their groups with the permission sets each would give, failing when a mapping by name matches two of them. Stops at the first step that fails and reports each step as a code. Signs nobody in and never returns the bind password. Requires the \`settings:${LDAP_DIRECTORY_SETTINGS}\` \`${LDAP_TEST_CONNECTION_ACTION}\` permission; a person may run six tests in a fixed one-minute window starting with their first, counted in the application's caching service so that instances sharing its store share the limit (\`429\` with \`Retry-After: 60\` beyond), and each is recorded in the audit log without the user name or the result.`,
        tags: AUTH_LDAP_TAGS,
        responses: {
          200: dataResponse(
            LdapConnectionTestResultSchema,
            'Each step of the test, in order.',
          ),
          ...apiErrorResponses,
          429: apiErrorResponse(
            429,
            'More connection tests than the per-minute limit.',
          ),
        },
      }),
      apiValidator('json', LdapConnectionTestInputSchema),
      async (context) => {
        const { username } = context.req.valid('json');
        return context.json({
          data: await container
            .resolve(authLdapServiceToken)
            .testConnection(username || undefined),
        });
      },
    );
  });

export default authLdapTestConnection;
