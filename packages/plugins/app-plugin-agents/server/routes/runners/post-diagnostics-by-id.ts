import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  ApiError,
  apiErrorResponse,
  dataResponse,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import type { Hono } from 'hono';
import { Readable } from 'node:stream';

import { z } from 'zod';
import { runnerRoutes } from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
type Agents = runnerRoutes.Agents;
const {
  domainRouter,
  protocolHeader,
  runnerKeyErrors,
  runnerKeySecurity,
  tags,
} = runnerRoutes;
type RunnerEnv = runnerRoutes.RunnerEnv;

export function createRoute(services: Agents): Hono<RunnerEnv> {
  const router = domainRouter<RunnerEnv>();

  const { authenticated, served } = runnerRoutes.runnerRequestHelpers(services);

  return router.post(
    '/agents/runners/diagnostics/:requestId',
    authenticated,
    served,
    describeRoute({
      tags,
      summary: 'Upload requested runner diagnostics',
      operationId: 'agentsRunnerDiagnostics',
      ...cliRoute(false),
      security: runnerKeySecurity,
      parameters: [
        protocolHeader,
        {
          name: 'requestId',
          in: 'path',
          required: true,
          schema: { type: 'string', format: 'uuid' },
        },
      ],
      requestBody: {
        required: true,
        content: {
          'application/gzip': { schema: { type: 'string', format: 'binary' } },
        },
      },
      responses: {
        200: dataResponse(z.object({ ok: z.literal(true) })),
        400: apiErrorResponse(400),
        413: apiErrorResponse(413),
        429: apiErrorResponse(429),
        ...runnerKeyErrors,
      },
    }),
    async (context) => {
      if (
        context.req.header('content-type') !== 'application/gzip' ||
        !context.req.raw.body
      )
        throw new ApiError({
          domain: 'agents',
          status: 'INVALID_ARGUMENT',
          reason: 'INVALID_ARGUMENT',
          message: 'Expected gzip diagnostics records',
        });
      await services.diagnostics.accept(
        context.get('runner').id,
        context.req.param('requestId'),
        Readable.fromWeb(
          context.req.raw
            .body as import('node:stream/web').ReadableStream<Uint8Array>,
        ),
      );
      return context.json({ data: { ok: true } });
    },
  );
}
/** POST /api/agents/runners/diagnostics/:requestId. */
const agentsRunnerDiagnostics: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(
    ({ container }) =>
      createRoute(container.resolve(agentsToken)) as unknown as Hono,
  );
export default agentsRunnerDiagnostics;
