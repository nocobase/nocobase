import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  dataResponse,
  cliRoute,
  describeRoute,
  parseApiInput,
} from '@nocobase/app-server/router';

import {
  errorHandler,
  runnerRoutes,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  takeToolDetection,
  HeartbeatRequestSchema,
  HeartbeatResponseSchema,
  PROTOCOL_VERSION,
  upgradeFields,
  upgradeFor,
  upgradeRequiredOf,
  jsonRequestBody,
  protocolHeader,
  runnerKeyErrors,
  runnerKeySecurity,
  tags,
  LenientHeartbeatSchema,
  jsonOf,
} = runnerRoutes;

type HeartbeatResponse = runnerRoutes.HeartbeatResponse;

/** POST /api/agents/runners/heartbeat. */
const agentsRunnerHeartbeat: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticated } = runnerRoutes.runnerRequestHelpers(services);

    return new Hono().onError(errorHandler).post(
      '/agents/runners/heartbeat',
      authenticated,
      describeRoute({
        tags,
        summary: 'Send a runner heartbeat',
        operationId: 'agentsRunnerHeartbeat',
        // Runner protocol: only a runner calls it.
        ...cliRoute(false),
        description:
          "Reports what the runner holds and its load, every `heartbeatIntervalMs`, and answers which runs and jobs to cancel or release, and whether an upgrade is available: a tarball in `upgrade`, or, only to a runner with the `npm` feature when the application has no tarball of its product, a package to install from npm in `npmUpgrade`. The `gzipRequests` capability announces support for compressed run and job reports. A runner of a protocol this application does not serve is answered with `compatibility` and told to release everything it holds. The body is validated in the handler, against what the runner's protocol allows.",
        security: runnerKeySecurity,
        parameters: [protocolHeader],
        requestBody: jsonRequestBody(HeartbeatRequestSchema),
        responses: {
          200: dataResponse(HeartbeatResponseSchema),
          400: apiErrorResponse(
            400,
            'The body is not a heartbeat (`INVALID_ARGUMENT`).',
          ),
          ...runnerKeyErrors,
        },
      }),
      async (context) => {
        const current = context.get('runner');
        if (current.status === 'upgrade_required') {
          const request = parseApiInput(
            LenientHeartbeatSchema,
            await jsonOf(context),
          );
          const runner = await services.runners.heartbeat(current, request);
          const upgrade = await upgradeFor(services.dist, runner);
          // It holds nothing this application can let it finish: the sweeper gives its runs and jobs back to the queue.
          const response: HeartbeatResponse = {
            ok: true,
            serverTime: services.clock.now().toISOString(),
            protocolVersion: PROTOCOL_VERSION,
            capacity: {
              slots: runner.slots,
              toolSlots: runner.toolSlots ?? {},
            },
            ...upgradeFields(upgrade),
            compatibility: upgradeRequiredOf(runner.protocolVersion),
            cancelRequested: [],
            release: request.active.map((run) => run.runId),
            ...(request.jobs
              ? {
                  jobs: {
                    cancelRequested: [],
                    release: request.jobs.map((job) => job.jobId),
                  },
                }
              : {}),
          };
          return context.json({ data: response });
        }
        const request = parseApiInput(
          HeartbeatRequestSchema,
          await jsonOf(context),
        );
        const runner = await services.runners.heartbeat(current, request);
        const { cancelRequested, release } = await services.reports.reconcile(
          runner,
          request.active,
        );
        const jobs = request.jobs
          ? await services.jobs.runner.reconcile(runner, request.jobs)
          : undefined;
        const upgrade = await upgradeFor(services.dist, runner);
        const response: HeartbeatResponse = {
          ok: true,
          gzipRequests: true,
          serverTime: services.clock.now().toISOString(),
          protocolVersion: PROTOCOL_VERSION,
          enabledTools: runner.enabledTools ?? [],
          detectTools: takeToolDetection(runner.id),
          ...(runner.features.includes('diagnostics')
            ? { diagnostics: services.diagnostics.take(runner.id) }
            : {}),
          capacity: { slots: runner.slots, toolSlots: runner.toolSlots ?? {} },
          ...upgradeFields(upgrade),
          cancelRequested,
          release,
          ...(jobs ? { jobs } : {}),
          workspaces: services.workspaces.reporting,
        };
        return context.json({ data: response });
      },
    );
  });

export default agentsRunnerHeartbeat;
