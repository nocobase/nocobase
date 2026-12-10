/** Shared schemas and request helpers for the Agents runner API. */
import {
  HEADERS,
  HeartbeatRequestSchema,
  ActiveJobSchema,
  ActiveRunSchema,
  isProtocolSupported,
  MIN_PROTOCOL_VERSION,
  PROTOCOL_VERSION,
  ProtocolError,
  RegisterRequestSchema,
  RunnerFeatureSchema,
  RunnerPolicySchema,
  ReportedToolInfoSchema,
  type HeartbeatRequest,
  type RegisterRequest,
} from '@nocobase/agent-protocol';
import { type Context, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { type Agents } from '../composition.js';
import { upgradeRequiredOf, type RunnerEnv } from '../runners/index.js';
export interface RunnerRoutesOptions {
  /** How long a `claim?wait=true` is held without work; `TIMINGS.pollTimeoutMs` by default. */
  readonly pollTimeoutMs?: number;
}

/** runnerKey shared by the Agents HTTP routes. */
export function runnerKey(context: Context): string {
  return context.req.header(HEADERS.runnerKey) ?? '';
}

/** The protocol the request says it speaks; undefined when it says none (a runner from before the header). */
export function protocolOf(context: Context): number | undefined {
  const header = context.req.header(HEADERS.protocol);
  if (header === undefined || header.trim() === '') return undefined;
  const version = Number(header);
  return Number.isInteger(version) ? version : 0;
}

/** unsupported shared by the Agents HTTP routes. */
export function unsupported(protocolVersion: number): ProtocolError {
  return new ProtocolError(
    'PROTOCOL_UNSUPPORTED',
    upgradeRequiredOf(protocolVersion).message,
    {
      protocolVersion: PROTOCOL_VERSION,
      minProtocolVersion: MIN_PROTOCOL_VERSION,
    },
  );
}

/** isRecord shared by the Agents HTTP routes. */
export const isRecord: (value: unknown) => value is Record<string, unknown> = (
  value: unknown,
): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The entries of `value` that `schema` reads. */
export function known<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * A registration from a runner of a protocol this application does not serve: its features and tools are read as far
 * as this application knows them, so it can still register and be shown as needing an upgrade.
 */
export const LenientRegisterSchema: z.ZodType<RegisterRequest> = z.preprocess(
  (raw) =>
    isRecord(raw) &&
    typeof raw.protocolVersion === 'number' &&
    !isProtocolSupported(raw.protocolVersion)
      ? {
          ...raw,
          features: known(raw.features, RunnerFeatureSchema),
          tools: known(raw.tools, ReportedToolInfoSchema),
        }
      : raw,
  RegisterRequestSchema,
);

/** A heartbeat from a runner that needs an upgrade: whatever of it this application can read. */
export const LenientHeartbeatSchema: z.ZodType<HeartbeatRequest> = z.preprocess(
  (raw) => {
    const body = isRecord(raw) ? raw : {};
    const load = isRecord(body.load) ? body.load : {};
    const count = (value: unknown) =>
      typeof value === 'number' && Number.isInteger(value) && value >= 0
        ? value
        : 0;
    return {
      version:
        typeof body.version === 'string' ? body.version.slice(0, 64) : '',
      features: known(body.features, RunnerFeatureSchema),
      tools: known(body.tools, ReportedToolInfoSchema),
      active: known(body.active, ActiveRunSchema),
      ...(Array.isArray(body.jobs)
        ? { jobs: known(body.jobs, ActiveJobSchema) }
        : {}),
      load: { slots: count(load.slots), free: count(load.free) },
      ...(RunnerPolicySchema.safeParse(body.policy).success
        ? { policy: RunnerPolicySchema.parse(body.policy) }
        : {}),
    };
  },
  HeartbeatRequestSchema,
);

/** CLAIM_MARGIN_MS shared by the Agents HTTP routes. */
export const CLAIM_MARGIN_MS = 5_000;

/** The JSON body of a request whose schema depends on the runner's state; `{}` when empty. */
export async function jsonOf(context: Context): Promise<unknown> {
  const text = await context.req.text();
  if (text === '') return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ProtocolError('INVALID_REQUEST', 'The body must be JSON.');
  }
}
/** Shared request helpers for runner endpoints. */
export function runnerRequestHelpers(services: Agents): {
  authenticate: (
    context: Context<RunnerEnv>,
    touch: boolean,
  ) => Promise<import('../../shared/runners.js').Runner>;
  authenticated: MiddlewareHandler<RunnerEnv>;
  served: MiddlewareHandler<RunnerEnv>;
} {
  const authenticate = (context: Context<RunnerEnv>, touch: boolean) => {
    const protocolVersion = protocolOf(context);
    return services.runners.authenticate(runnerKey(context), {
      ...(protocolVersion === undefined ? {} : { protocolVersion }),
      touch,
    });
  };
  const authenticated: MiddlewareHandler<RunnerEnv> = async (context, next) => {
    context.set(
      'runner',
      await authenticate(context, context.req.method !== 'GET'),
    );
    await next();
  };
  return { authenticate, authenticated, served: requireServedRunner };
}

/** Authenticate a protocol request with its runner key. */
export function runnerAuthentication(
  services: Agents,
): MiddlewareHandler<RunnerEnv> {
  return runnerRequestHelpers(services).authenticated;
}

/** Require a supported protocol before handling a report. */
export const requireServedRunner: MiddlewareHandler<RunnerEnv> = async (
  context,
  next,
) => {
  const runner = context.get('runner');
  if (runner.status === 'upgrade_required')
    throw unsupported(runner.protocolVersion);
  await next();
};

export { takeToolDetection } from '../runners/tool-detection.js';
export { ClaimRequestSchema } from '@nocobase/agent-protocol';
export { ClaimResponseSchema } from '@nocobase/agent-protocol';
export { EventsResponseSchema } from '@nocobase/agent-protocol';
export { HeartbeatRequestSchema } from '@nocobase/agent-protocol';
export { HeartbeatResponseSchema } from '@nocobase/agent-protocol';
export { JobFinishResponseSchema } from '@nocobase/agent-protocol';
export { JobLeaseResponseSchema } from '@nocobase/agent-protocol';
export { JobStatusResponseSchema } from '@nocobase/agent-protocol';
export { JobCancelAckRequestSchema } from '@nocobase/agent-protocol';
export { JobCompleteRequestSchema } from '@nocobase/agent-protocol';
export { JobEventsRequestSchema } from '@nocobase/agent-protocol';
export { JobFailRequestSchema } from '@nocobase/agent-protocol';
export { JobStartRequestSchema } from '@nocobase/agent-protocol';
export { LeaseRequestSchema } from '@nocobase/agent-protocol';
export { PROTOCOL_VERSION } from '@nocobase/agent-protocol';
export { RegisterResponseSchema } from '@nocobase/agent-protocol';
export { TIMINGS } from '@nocobase/agent-protocol';
export { WorkspacesRequestSchema } from '@nocobase/agent-protocol';
export { WorkspacesResponseSchema } from '@nocobase/agent-protocol';
export type { ClaimRequest } from '@nocobase/agent-protocol';
export type { ClaimResponse } from '@nocobase/agent-protocol';
export type { HeartbeatResponse } from '@nocobase/agent-protocol';
export type { Runner } from '../../shared/runners.js';
export type { Agents } from '../composition.js';
export { createClaimScan } from '../core/runs/claim.js';
export type { ClaimScan } from '../core/runs/claim.js';
export { upgradeFields } from '../distribution/index.js';
export { upgradeFor } from '../distribution/index.js';
export { pause } from '../kernel/clock.js';
export { domainRouter } from '../kernel/http.js';
export { upgradeRequiredOf } from '../runners/index.js';
export type { RunnerEnv } from '../runners/index.js';
export { ClaimQuery } from './schemas.js';
export { JobParams } from './schemas.js';
export { jsonRequestBody } from './openapi.js';
export { protocolHeader } from './openapi.js';
export { runnerKeyErrors } from './openapi.js';
export { runnerKeySecurity } from './openapi.js';
export { tags } from './openapi.js';
export { decodeGzipReport } from './report-body.js';
export { describeRunnerReport as job } from './report-body.js';
