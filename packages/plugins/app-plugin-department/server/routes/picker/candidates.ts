import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import {
  guardUsers,
  requireSignIn,
} from '@nocobase/app-plugin-users/server/route-kit';
import { Hono } from 'hono';
import {
  CandidatesMeta,
  CandidatesQuery,
  DepartmentCandidateSchema,
  departmentCandidates,
  departmentQueryServiceToken,
} from '@nocobase/app-plugin-department/server/picker-kit';

/** `GET /api/departments/candidates`: the people a business people picker offers, read with the caller's `users.view`. */
const departmentListPeopleCandidates: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) =>
    new Hono().get(
      '/departments/candidates',
      requireSignIn(container, { scopedKeys: false }),
      guardUsers(container, 'view'),
      describeRoute({
        tags: ['Department'],
        operationId: 'departmentListPeopleCandidates',
        summary: 'List the enabled people you may choose, by department',
        description:
          'Requires a signed-in session or an unrestricted personal API key, and users.view; no department permission is required. Lists only enabled people your users.view policy shows, ordered by name, with the total counted under the same condition. `ids` names a saved selection instead, leaving out people you may not view.',
        security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
        ...cliRoute({ hidden: true, action: 'users/view' }),
        'x-agent-read-opt-out':
          'Returns people picker data for signed-in people. Agents use the Users scope candidates API.',
        responses: {
          200: listResponse(DepartmentCandidateSchema, CandidatesMeta),
          ...apiErrorResponses,
          404: apiErrorResponse(404),
        },
      }),
      apiValidator('query', CandidatesQuery),
      async (c) =>
        c.json(
          await departmentCandidates(
            container.resolve(departmentQueryServiceToken),
            container.resolve(userAdministrationServiceToken),
            c.get('userPolicies')[0],
            c.req.valid('query'),
          ),
        ),
    ),
  );
export default departmentListPeopleCandidates;
