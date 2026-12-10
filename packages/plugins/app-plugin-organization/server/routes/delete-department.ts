import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  defineApiRoutes,
  type AppApiRouteContribution,
  emptyResponse,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  createOrganizationRouteKit,
  departmentId,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import { removeDepartment } from '@nocobase/app-plugin-organization/shared';

export function deleteDepartmentRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.delete(
    '/departments/:departmentId',
    kit.authorize('manage'),
    kit.describe('DeleteDepartment', 'manage', {
      summary: 'Delete an empty department',
      responses: {
        204: emptyResponse(),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The department is locked or has members or children, or organization validation failed.',
          ),
          404: apiErrorResponse(404),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    async (context) => {
      const { departmentId } = context.req.valid('param');
      await kit.change(context, (model, _change, actor) => {
        if (kit.preserveAssignmentHistory) {
          const positions = new Set(
            model.positions
              .filter((row) => row.departmentId === departmentId)
              .map((row) => row.id),
          );
          if (model.assignments.some((row) => positions.has(row.positionId))) {
            throw new ApiError({
              status: 'INVALID_ARGUMENT',
              domain: 'organization',
              reason: 'DEPARTMENT_HAS_HISTORY',
              message: 'The department has assignment history.',
            });
          }
        }
        const department = removeDepartment(model, departmentId);
        return {
          data: undefined,
          summary: actor.summaries.deleteDepartment(department.name),
        };
      });
      return context.body(null, 204);
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      deleteDepartmentRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
