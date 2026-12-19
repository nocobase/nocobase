import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  dataResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  departmentSchema,
  departmentName,
  departmentId,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import { createDepartment } from '@nocobase/app-plugin-organization/shared';

export function createDepartmentRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.post(
    '/departments',
    kit.authorize('manage'),
    kit.describe('CreateDepartment', 'manage', {
      summary: 'Create a department',
      responses: {
        201: dataResponse(kit.response('CreateDepartment', departmentSchema)),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'Invalid parent or organization validation failed.',
          ),
          409: apiErrorResponse(
            409,
            'A root or sibling department with this name already exists.',
          ),
        },
      },
    }),
    apiValidator('param', kit.params({})),
    apiValidator(
      'json',
      kit.body('CreateDepartment', {
        name: departmentName,
        parentId: departmentId.nullable(),
      }),
    ),
    async (context) => {
      const input = context.req.valid('json');
      const data = await kit.change(
        context,
        (model, _change, actor) => {
          const department = createDepartment(model, input, {
            ...actor.locale,
            newId: () => actor.newId(),
          });
          return {
            data: department,
            summary: actor.summaries.createDepartment(department.name),
          };
        },
        { operation: 'CreateDepartment', input },
      );
      return context.json({ data }, 201);
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      createDepartmentRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
