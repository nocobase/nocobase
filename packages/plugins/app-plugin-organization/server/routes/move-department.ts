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
  departmentId,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  moveDepartment,
  OrganizationIndex,
  requireDepartment,
} from '@nocobase/app-plugin-organization/shared';

export function moveDepartmentRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.post(
    '/departments/:departmentId/move',
    kit.authorize('manage'),
    kit.describe('MoveDepartment', 'manage', {
      summary: 'Move a department',
      responses: {
        200: dataResponse(kit.response('MoveDepartment', departmentSchema)),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The root is locked, the parent is invalid or organization validation failed.',
          ),
          404: apiErrorResponse(404),
          409: apiErrorResponse(
            409,
            'The target parent already has a department with this name.',
          ),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    apiValidator(
      'json',
      kit.body('MoveDepartment', { parentId: departmentId }),
    ),
    async (context) => {
      const input = context.req.valid('json');
      const { departmentId } = context.req.valid('param');
      const data = await kit.change(
        context,
        (model, _change, actor) => {
          const department = moveDepartment(
            model,
            departmentId,
            input.parentId,
          );
          const parent = requireDepartment(
            new OrganizationIndex(model),
            input.parentId,
          );
          return {
            data: department,
            summary: actor.summaries.moveDepartment(
              department.name,
              parent.name,
            ),
          };
        },
        { operation: 'MoveDepartment', input },
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      moveDepartmentRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
