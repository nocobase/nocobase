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
import { z } from 'zod';
import {
  createOrganizationRouteKit,
  departmentId,
  userId,
  addMembersSchema,
  requireUsers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  addMembers,
  OrganizationIndex,
  requireDepartment,
} from '@nocobase/app-plugin-organization/shared';

export function addMembersRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.post(
    '/departments/:departmentId/members',
    kit.authorize('manage'),
    kit.describe('AddMembers', 'manage', {
      summary: 'Add members to a department',
      responses: {
        200: dataResponse(addMembersSchema),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The member position is missing or organization validation failed.',
          ),
          404: apiErrorResponse(404),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId })),
    apiValidator(
      'json',
      kit.body('AddMembers', {
        userIds: z
          .array(userId)
          .min(1)
          .max(500)
          .meta({ description: 'Existing user IDs to add.' }),
      }),
    ),
    async (context) => {
      const { departmentId } = context.req.valid('param');
      const input = context.req.valid('json');
      const data = await kit.change(
        context,
        async (model, { connection }, actor) => {
          const department = requireDepartment(
            new OrganizationIndex(model),
            departmentId,
          );
          await requireUsers(connection, input.userIds, {
            excludeDeleted: true,
          });
          const added = addMembers(model, departmentId, input.userIds, actor);
          return {
            data: added,
            summary: actor.summaries.addMembers(
              department.name,
              added.added.length,
            ),
          };
        },
        { operation: 'AddMembers', input },
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      addMembersRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
