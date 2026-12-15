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
  departmentNamesBody,
  departmentLabelSchema,
  departmentNamesMeta,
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
      new Hono<Env>().onError(apiErrorHandler).post(
        '/organization/departmentSources/:source/resolveNames',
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
          operationId: 'organizationResolveDepartmentNames',
          summary: 'Resolve authorized department names and paths in one batch',
          description:
            'Requires a user with the business action registered by the application for this source. Missing and inaccessible IDs are omitted.',
          ...cliRoute(false),

          responses: {
            200: listResponse(departmentLabelSchema, departmentNamesMeta),
            ...apiErrorResponses,
            409: apiErrorResponse(
              409,
              'The organization is busy. Retry the query.',
            ),
          },
        }),
        apiValidator('param', departmentSourceParams),
        apiValidator('json', departmentNamesBody),
        async (c) => c.json(await c.var.departments.names(c.req.valid('json'))),
      ),
    ),
  );
export default contribution;
