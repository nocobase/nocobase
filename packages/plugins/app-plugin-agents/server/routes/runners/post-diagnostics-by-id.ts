import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  ApiError,
  apiErrorResponse,
  dataResponse,
  cliRoute,
  describeRoute,
} from '@nocobase/app-server/router';
import { Readable } from 'node:stream';

import { z } from 'zod';
import {
  errorHandler,
  runnerRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const { protocolHeader, runnerKeyErrors, runnerKeySecurity, tags } =
  runnerRoutes;

/** POST /api/agents/runners/diagnostics/:requestId. */
const agentsRunnerDiagnostics: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated, served } =
      runnerRoutes.runnerRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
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
            'application/gzip': {
              schema: { type: 'string', format: 'binary' },
            },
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
  });

export default agentsRunnerDiagnostics;
