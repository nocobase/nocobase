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
  memberSchema,
  findUsers,
  memberView,
  requireUsers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  OrganizationIndex,
  requireDepartment,
  setDepartmentHead,
  setMainDepartment,
} from '@nocobase/app-plugin-organization/shared';

export function updateMemberRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.patch(
    '/departments/:departmentId/members/:userId',
    kit.authorize('manage'),
    kit.describe('UpdateMember', 'manage', {
      summary: 'Change a department member’s responsibilities',
      responses: {
        200: dataResponse(kit.response('UpdateMember', memberSchema)),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The user is not a member, a required position is missing or organization validation failed.',
          ),
          404: apiErrorResponse(404),
        },
      },
    }),
    apiValidator('param', kit.params({ departmentId, userId })),
    apiValidator(
      'json',
      kit
        .body('UpdateMember', {
          isHead: z.boolean().optional().meta({
            description:
              'Set or remove the department head, replacing any previous head when true.',
          }),
          isMain: z.literal(true).optional().meta({
            description: 'Make this department the user’s primary department.',
          }),
        })
        .refine(
          (input) =>
            (input.isHead === undefined) !== (input.isMain === undefined),
          'Specify either isHead or isMain.',
        ),
    ),
    async (context) => {
      const { departmentId, userId } = context.req.valid('param');
      const input = context.req.valid('json');
      const data = await kit.change(
        context,
        async (model, { connection }, actor) => {
          // Clearing the department manager also cleans up after a deleted account, so it reads the assignment
          // alone; making someone department manager or setting a primary department still needs a current account.
          const user =
            input.isHead === false
              ? ((await findUsers(kit.users(connection), [userId]))[0] ?? {
                  id: userId,
                  nickname: userId,
                  username: null,
                  email: '',
                })
              : (await requireUsers(kit.users(connection), [userId])).get(
                  userId,
                )!;
          if (input.isHead === undefined)
            setMainDepartment(model, departmentId, userId);
          else
            setDepartmentHead(model, departmentId, userId, input.isHead, actor);
          const index = new OrganizationIndex(model);
          const department = requireDepartment(index, departmentId);
          const summary =
            input.isHead === undefined
              ? actor.summaries.setMain(department.name, user.nickname)
              : input.isHead
                ? actor.summaries.setHead(department.name, user.nickname)
                : actor.summaries.clearHead(department.name, user.nickname);
          return {
            data: memberView(
              index,
              user,
              index.members(departmentId).get(userId)!,
            ),
            summary,
          };
        },
        { operation: 'UpdateMember', input },
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      updateMemberRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
