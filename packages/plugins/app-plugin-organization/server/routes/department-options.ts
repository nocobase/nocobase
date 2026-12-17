import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  businessDepartmentsToken,
  type AuthorizedDepartments,
  departmentSourceParams,
  departmentOptionsQuery,
  departmentOptionSchema,
  departmentOptionsMeta,
} from '@nocobase/app-plugin-organization/server/business';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorHandler,
  apiErrorResponses,
  apiErrorResponse,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

type Env = {
  Variables: AuthEnv['Variables'] &
    AuthorizationEnv['Variables'] & { departments: AuthorizedDepartments };
};

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().route(
      '/',
      new Hono<Env>().onError(apiErrorHandler).get(
        '/organization/departmentSources/:source/options',
        container.resolve(authenticationToken).required(),
        container.resolve(authorizationToken).middleware(),
        async (c, next) => {
          c.header('Cache-Control', 'private, no-store');
          c.set(
            'departments',
            await container
              .resolve(businessDepartmentsToken)
              .authorize(c.var.authz, c.req.param('source')),
          );
          await next();
        },
        describeRoute({
          tags: ['Organization'],
          operationId: 'organizationListDepartmentOptions',
          summary: 'List selectable departments for a business operation',
          description:
            'Requires a user with the business action registered by the application for this source. Assemble the tree from the visible parent IDs.',
          ...cliRoute(false),
          'x-agent-read-opt-out':
            'The business action and personal membership scope depend on the application source.',
          responses: {
            200: listResponse(departmentOptionSchema, departmentOptionsMeta),
            ...apiErrorResponses,
            409: apiErrorResponse(
              409,
              'The organization is busy. Retry the query.',
            ),
          },
        }),
        apiValidator('param', departmentSourceParams),
        apiValidator('query', departmentOptionsQuery),
        async (c) =>
          c.json(await c.var.departments.options(c.req.valid('query'))),
      ),
    ),
  );
export default contribution;
