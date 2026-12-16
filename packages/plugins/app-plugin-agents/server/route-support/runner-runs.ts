/** Shared schemas and request helpers for the Agents runnerRuns API. */
import { apiValidator } from '@nocobase/app-server/router';
import { RunParams } from './schemas.js';

/** Shared request helpers for runnerRuns endpoints. */
export function runnerRunsRequestHelpers(): {
  runParam: ReturnType<typeof apiValidator<typeof RunParams, 'param'>>;
} {
  const runParam = apiValidator('param', RunParams);
  return { runParam };
}

export { requestToolDetection } from '../runners/tool-detection.js';
export { CancelAckRequestSchema } from '@nocobase/agent-protocol';
export { CompleteRequestSchema } from '@nocobase/agent-protocol';
export { EventsRequestSchema } from '@nocobase/agent-protocol';
export { EventsResponseSchema } from '@nocobase/agent-protocol';
export { FailRequestSchema } from '@nocobase/agent-protocol';
export { FinishResponseSchema } from '@nocobase/agent-protocol';
export { GitCredentialRequestSchema } from '@nocobase/agent-protocol';
export { GitCredentialSchema } from '@nocobase/agent-protocol';
export { LeaseRequestSchema } from '@nocobase/agent-protocol';
export { LeaseResponseSchema } from '@nocobase/agent-protocol';
export { MountBundleSchema } from '@nocobase/agent-protocol';
export { NpmCredentialRequestSchema } from '@nocobase/agent-protocol';
export { NpmCredentialSchema } from '@nocobase/agent-protocol';
export { SkillBundleSchema } from '@nocobase/agent-protocol';
export { StartRequestSchema } from '@nocobase/agent-protocol';
export { StartResponseSchema } from '@nocobase/agent-protocol';
export { StatusResponseSchema } from '@nocobase/agent-protocol';
export type { Agents } from '../composition.js';
export { notFound } from '../kernel/errors.js';
export type { RunnerEnv } from '../runners/index.js';
export { heldWorkErrors } from './openapi.js';
export { protocolHeader } from './openapi.js';
export { runnerKeySecurity } from './openapi.js';
export { tags } from './openapi.js';
export { RunMountParams } from './schemas.js';
export { RunSkillParams } from './schemas.js';
export { decodeGzipReport } from './report-body.js';
export { describeRunnerReport as report } from './report-body.js';
export { domainRouter } from '../kernel/http.js';
