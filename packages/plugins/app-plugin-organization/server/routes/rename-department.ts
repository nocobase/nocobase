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
import { renameDepartment } from '@nocobase/app-plugin-organization/shared';

export function renameDepartmentRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.patch(
    '/departments/:departmentId',
    kit.authorize('manage'),
    kit.describe('RenameDepartment', 'manage', {
      summary: 'Rename a department',
      responses: {
        200: dataResponse(kit.response('RenameDepartment', departmentSchema)),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(400, 'Organization validation failed.'),
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'A sibling department already has this name.',
          ),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    apiValidator(
      'json',
      kit.body('RenameDepartment', { name: departmentName }),
    ),
    async (context) => {
      const input = context.req.valid('json');
      const { departmentId } = context.req.valid('param');
      const data = await kit.change(
        context,
        (model, _change, actor) => {
          const department = renameDepartment(model, departmentId, input.name);
          return {
            data: department,
            summary: actor.summaries.renameDepartment(department.name),
          };
        },
        { operation: 'RenameDepartment', input },
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      renameDepartmentRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
