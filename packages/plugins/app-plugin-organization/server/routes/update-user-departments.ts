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
  userDepartmentsChangeSchema,
  describeUserDepartmentsChange,
  requireUsers,
  userDepartments,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  captureMemberships,
  OrganizationIndex,
  setUserDepartments,
} from '@nocobase/app-plugin-organization/shared';

/** Saves one person's whole list of departments as one change, or previews it with `dryRun`. */
export function updateUserDepartmentsRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.put(
    '/users/:userId/departments',
    kit.authorize('manage'),
    kit.describe('UpdateUserDepartments', 'manage', {
      summary: 'Replace a user’s departments',
      description:
        'Saves the person’s departments, department manager flags and primary department in one change. Departments left out are left; a department manager flag replaces another department manager. With `dryRun`, nothing is saved.',
      responses: {
        200: dataResponse(
          kit.response('UpdateUserDepartments', userDepartmentsChangeSchema),
        ),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The rows do not have exactly one primary department, a required position is missing or organization validation failed.',
          ),
          404: apiErrorResponse(
            404,
            'The user or an active department was not found.',
          ),
        },
      },
    }),
    apiValidator('param', kit.params({ userId })),
    apiValidator(
      'json',
      kit.body('UpdateUserDepartments', {
        rows: z
          .array(
            z.strictObject({
              departmentId,
              isMain: z.boolean().meta({
                description: 'Whether this is the primary department.',
              }),
              isHead: z.boolean().meta({
                description:
                  'Whether the person is the department manager of this department.',
              }),
            }),
          )
          .max(200)
          .refine(
            (rows) =>
              new Set(rows.map((row) => row.departmentId)).size === rows.length,
            'Each department may appear only once.',
          )
          .meta({
            description:
              'All of the person’s departments after the change; an empty list removes them from every department.',
          }),
        dryRun: z.boolean().optional().meta({
          description: 'Return the result without saving it.',
        }),
      }),
    ),
    async (context) => {
      const { userId } = context.req.valid('param');
      const input = context.req.valid('json');
      const data = await kit.change(
        context,
        async (model, { connection }, actor) => {
          const users = kit.users(connection);
          const user = (await requireUsers(users, [userId])).get(userId)!;
          const before = captureMemberships(model, [userId]);
          setUserDepartments(model, userId, input.rows, actor);
          return {
            data: {
              ...(await describeUserDepartmentsChange(
                before,
                model,
                users,
                actor.texts,
              )),
              departments: userDepartments(
                new OrganizationIndex(model),
                userId,
              ),
            },
            summary: actor.texts.summary(user.nickname),
          };
        },
        { operation: 'UpdateUserDepartments', input },
        { dryRun: input.dryRun ?? false },
      );
      return context.json({ data });
    },
  );
}

const contribution: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes((app) =>
    new Hono().route(
      '/organization',
      updateUserDepartmentsRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
