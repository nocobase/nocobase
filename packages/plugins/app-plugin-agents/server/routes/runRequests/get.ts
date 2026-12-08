import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import type { Hono, MiddlewareHandler } from 'hono';

import {
  runRequestsRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runRequestsRoutes.Agents;
const {
  decodePageToken,
  domainRouter,
  encodePageToken,
  tags,
  PageTokenMetaSchema,
  RunRequestItemSchema,
  RunRequestListQuery,
  RequestPosition,
} = runRequestsRoutes;

type AdminEnv = runRequestsRoutes.AdminEnv;

export function createRoute(
  services: Agents,
  guard: MiddlewareHandler<AdminEnv>,
): Hono<AdminEnv> {
  const router = domainRouter<AdminEnv>();

  const { requests } = runRequestsRoutes.runRequestsRequestHelpers(services);

  return router.get(
    '/agents/runRequests',
    guard,
    describeRoute({
      tags,
      summary: 'List run requests',
      operationId: 'agentsListRunRequests',
      description:
        'The run requests the caller answers for or asked, newest first, a page at a time: an inbox of work waiting for the caller to confirm (`role=responsible&status=pending`), or of what the caller asked of others.',
      ...cliRoute({
        command: 'run request list',
        flags: {
          subjectId: { name: 'subject' },
          agentId: { name: 'agent' },
          pageSize: { name: 'limit' },
        },
        columns: [
          'id',
          'agentName',
          'subject.kind',
          'subject.id',
          'requestedByName',
          'responsibleName',
          'status',
          'createdAt',
        ],
        examples: [
          'run request list --role responsible --status pending',
          'run request list --role requester',
        ],
      }),
      responses: {
        200: listResponse(RunRequestItemSchema, PageTokenMetaSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', RunRequestListQuery),
    async (context) => {
      const query = context.req.valid('query');
      const found = await requests.list({
        userId: context.get('caller').userId,
        ...(query.role ? { role: query.role } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.subjectKind
          ? {
              subject: {
                kind: query.subjectKind,
                ...(query.subjectId ? { id: query.subjectId } : {}),
              },
            }
          : {}),
        ...(query.agentId ? { agentId: query.agentId } : {}),
        limit: query.pageSize + 1,
        ...(query.pageToken === undefined
          ? {}
          : { cursor: decodePageToken(query.pageToken, RequestPosition) }),
      });
      const page = found.slice(0, query.pageSize);
      const last = page.at(-1);
      return context.json({
        data: page,
        meta:
          found.length > query.pageSize && last
            ? {
                nextPageToken: encodePageToken({
                  createdAt: last.createdAt,
                  id: last.id,
                }),
              }
            : {},
      });
    },
  );
}
/** GET /api/agents/runRequests. */
const agentsListRunRequests: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(
        container.resolve(agentsToken),
        agentsGuards(container).person,
      ) as unknown as Hono,
  );
export default agentsListRunRequests;
