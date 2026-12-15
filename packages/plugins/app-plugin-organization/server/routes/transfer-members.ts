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
  transferMembersSchema,
  describeTransfer,
  requireUsers,
  type OrganizationRouteKit,
  type OrganizationRouteEnv,
} from '@nocobase/app-plugin-organization/server/route-kit';
import {
  captureMemberships,
  OrganizationIndex,
  requireDepartment,
  transferMembers,
} from '@nocobase/app-plugin-organization/shared';

/** Moves several people's primary department to one department as one change, or previews it with `dryRun`. */
export function transferMembersRoute(
  kit: OrganizationRouteKit,
): Hono<OrganizationRouteEnv> {
  return kit.router.post(
    '/members/transfer',
    kit.authorize('manage'),
    kit.describe('TransferMembers', 'manage', {
      summary: 'Move people’s primary department',
      description:
        'Makes one active department the primary department of every listed person. Their previous primary department is left (`end`) or kept as another department (`keep`); people already primary there are skipped. With `dryRun`, nothing is saved.',
      responses: {
        200: dataResponse(
          kit.response('TransferMembers', transferMembersSchema),
        ),
        ...apiErrorResponses,
        ...{
          400: apiErrorResponse(
            400,
            'The member position is missing or organization validation failed.',
          ),
          404: apiErrorResponse(
            404,
            'A user or the active department was not found.',
          ),
        },
      },
    }),
    apiValidator(
      'json',
      kit.body('TransferMembers', {
        userIds: z
          .array(userId)
          .min(1)
          .max(500)
          .meta({ description: 'Existing user IDs to move.' }),
        departmentId: departmentId.meta({
          description: 'The new primary department.',
        }),
        previousMain: z.enum(['end', 'keep']).meta({
          description:
            'Leave the previous primary department (`end`) or keep it as another department (`keep`).',
        }),
        dryRun: z.boolean().optional().meta({
          description: 'Return the result without saving it.',
        }),
      }),
    ),
    async (context) => {
      const input = context.req.valid('json');
      const data = await kit.change(
        context,
        async (model, { connection }, actor) => {
          const users = kit.users(connection);
          const department = requireDepartment(
            new OrganizationIndex(model),
            input.departmentId,
          );
          await requireUsers(users, input.userIds);
          const before = captureMemberships(model, input.userIds);
          const result = transferMembers(
            model,
            input.userIds,
            input.departmentId,
            input.previousMain,
            actor,
          );
          return {
            data: {
              ...result,
              ...(await describeTransfer(before, model, users, actor.texts, {
                userIds: input.userIds,
                departmentId: input.departmentId,
                previousMain: input.previousMain,
                skipped: result.skipped,
              })),
            },
            summary: actor.texts.transferSummary(
              department.name,
              result.done.length,
            ),
          };
        },
        { operation: 'TransferMembers', input },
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
      transferMembersRoute(createOrganizationRouteKit(app)),
    ),
  );
export default contribution;
