import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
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
  userId,
  findUsers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  OrganizationIndex,
  requireDepartment,
  removeMember,
} from '@nocobase/app-plugin-organization/shared';

export function deleteMemberRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.delete(
    '/departments/:departmentId/members/:userId',
    kit.authorize('manage'),
    kit.describe('DeleteMember', 'manage', {
      summary: 'Remove a department member',
      responses: {
        204: emptyResponse(),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(400, 'Organization validation failed.'),
          404: apiErrorResponse(404),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId, userId })),
    async (context) => {
      const { departmentId, userId } = context.req.valid('param');
      await kit.change(context, async (model, { connection }, actor) => {
        const department = requireDepartment(
          new OrganizationIndex(model),
          departmentId,
        );
        const [user] = await findUsers(kit.users(connection), [userId]);
        removeMember(model, departmentId, userId, actor.today);
        return {
          data: undefined,
          summary: actor.summaries.removeMember(
            department.name,
            user?.nickname ?? userId,
          ),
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
      deleteMemberRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
