import { Hono, type MiddlewareHandler } from 'hono';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiValidator,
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
  ClaimRequestSchema,
  ClaimResponseSchema,
  TIMINGS,
  createClaimScan,
  pause,
  ClaimQuery,
  jsonRequestBody,
  protocolHeader,
  runnerKeyErrors,
  runnerKeySecurity,
  tags,
  CLAIM_MARGIN_MS,
  jsonOf,
} = runnerRoutes;

type ClaimRequest = runnerRoutes.ClaimRequest;
type ClaimResponse = runnerRoutes.ClaimResponse;
type Runner = runnerRoutes.Runner;

type ClaimScan = runnerRoutes.ClaimScan;
type RunnerEnv = runnerRoutes.RunnerEnv;

/** POST /api/agents/runners/claim. */
const agentsRunnerClaimWork: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    const { authenticate, authenticated } =
      runnerRoutes.runnerRequestHelpers(services);
    const pollTimeoutMs = TIMINGS.pollTimeoutMs;
    // Runs and jobs share the runner's slots: jobs first (they are short and people wait on them), then runs. Jobs run
    // no coding tool, so only runs are bounded by the runner's room per tool. One run per request: the runner asks
    // again at once, and each claim waits by how busy the runner already is with the run's tool, so idler runners
    // take the next run first (`ClaimService.claim`). A request that goes away while it waits takes nothing. A request
    // that took jobs takes no run, so its jobs are not held by a run's wait: the runner asks again at once for the run.
    const claimWork = async (
      runner: Runner,
      request: ClaimRequest,
      scan: ClaimScan,
      signal: AbortSignal,
    ) => {
      if (signal.aborted) return { runs: [], jobs: [] };
      const { free } = request;
      const jobs = await services.jobs.runner.claim(runner, free);
      const runs =
        jobs.length === 0 && free > 0
          ? await services.claims.claim(runner, 1, request.tools, scan, signal)
          : [];
      return { runs, jobs };
    };
    const setClaimBudget: MiddlewareHandler<RunnerEnv> = async (
      context,
      next,
    ) => {
      const budget = pollTimeoutMs + CLAIM_MARGIN_MS;
      context.set('claimBudget', {
        deadline: performance.now() + budget,
        signal: AbortSignal.any([
          context.req.raw.signal,
          AbortSignal.timeout(budget),
        ]),
      });
      await next();
    };
    return new Hono().onError(errorHandler).post(
      '/agents/runners/claim',
      setClaimBudget,
      authenticated,
      describeRoute({
        tags,
        summary: 'Claim work for a runner',
        operationId: 'agentsRunnerClaimWork',
        // Runner protocol: only a runner calls it.
        ...cliRoute(false),
        description: [
          "Hands the runner work for its free slots: jobs first, up to `free`, or, when there is no job to hand out, at most one agent run. A run is handed out after a wait of up to one second after it entered the queue, longer the more of the run's coding tool the runner already holds against its limit for that tool, so the idlest runners take queued runs first; the runner asks again at once for the next. A run whose actor prefers personal or shared runners waits one second more for a runner of the other kind. A request that ends while it waits takes nothing. With `wait=true` and nothing to hand out, the request is held as a long poll for up to `pollTimeoutMs` (25 seconds by default) until work arrives, and then answers what it found, possibly nothing; the runner asks again at once. Without `wait`, it answers immediately.",
          '',
          'A runner of a protocol this application does not serve is given no work (its poll is still held). `jobs` is present only when jobs are handed out.',
        ].join('\n'),
        security: runnerKeySecurity,
        parameters: [protocolHeader],
        requestBody: jsonRequestBody(ClaimRequestSchema),
        responses: {
          200: dataResponse(ClaimResponseSchema),
          400: apiErrorResponse(
            400,
            'The body is not a claim (`INVALID_ARGUMENT`).',
          ),
          ...runnerKeyErrors,
        },
      }),
      apiValidator('query', ClaimQuery),
      async (context) => {
        const { deadline, signal } = context.get('claimBudget')!;
        const runner = context.get('runner');
        const wait = context.req.valid('query').wait === true;
        if (runner.status === 'upgrade_required') {
          // No work until it is upgraded; hold the poll as for an empty queue, so it does not ask again at once.
          if (wait) await pause(pollTimeoutMs, signal);
          return context.json({ data: { runs: [] } satisfies ClaimResponse });
        }
        const request = parseApiInput(
          ClaimRequestSchema,
          await jsonOf(context),
        );
        const { free } = request;
        const scan = createClaimScan();
        let work = await claimWork(runner, request, scan, signal);
        if (
          work.runs.length === 0 &&
          work.jobs.length === 0 &&
          free > 0 &&
          wait &&
          !signal.aborted
        ) {
          const remaining = Math.max(
            0,
            Math.floor(deadline - performance.now() - CLAIM_MARGIN_MS),
          );
          const outcome =
            remaining > 0
              ? await services.signal.wait(remaining, signal)
              : 'timeout';
          if (outcome !== 'aborted' && !signal.aborted)
            // Recheck the runner's authorization before claiming work after the wait.
            work = await claimWork(
              await authenticate(context, false),
              request,
              scan,
              signal,
            );
        }
        // A runner of protocol 3 is never handed a job (it announces no job feature), so `jobs` stays out of its answer.
        const response: ClaimResponse =
          work.jobs.length > 0 ? work : { runs: work.runs };
        return context.json({ data: response });
      },
    );
  });

export default agentsRunnerClaimWork;
