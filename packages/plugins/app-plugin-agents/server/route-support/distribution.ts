/** Agents keeps credential precedence and its original API document while sharing the distribution implementation. */
import {
  downloadTokenAdmission,
  type Admission,
} from '@nocobase/app-cli-distribution';
import { HEADERS, ProtocolError } from '@nocobase/agent-protocol';
import type { MiddlewareHandler } from 'hono';
import type { Agents } from '../composition.js';
import { agentsApiError } from '../kernel/http.js';
import type { AdminEnv } from './runner-admin.js';
import { distributionOpenapi } from './dist.openapi.js';
export {
  artifactEnv,
  npmPackageEnv,
  resolutionEnv,
} from '@nocobase/app-cli-distribution';
export interface DistRoutesOptions {
  readonly authenticatePerson?: MiddlewareHandler;
  readonly person?: MiddlewareHandler<AdminEnv>;
}

export interface DistributionAccessOptions {
  /** When `false`, refuses external CLI download tokens while keeping runner keys and registration tokens open. */
  readonly isCliEnabled?: () => boolean;
}

/** Admit downloads by runner key, download token, registration token, or the host's sign-in guard. */
export function requireDistributionAccess(
  services: Pick<Agents, 'runners' | 'dist' | 'downloadTokens'>,
  fallback?: MiddlewareHandler,
  options?: DistributionAccessOptions,
): MiddlewareHandler {
  const admitDownloadToken = downloadTokenAdmission(
    services.downloadTokens,
    services.dist,
  );
  const admissions: Admission[] = [
    async (context) => {
      const key = context.req.header(HEADERS.runnerKey);
      if (!key) return false;
      await services.runners.authenticate(key, { touch: false });
      return true;
    },
    async (context) => {
      const token = context.req.header(HEADERS.downloadToken);
      if (!token) return false;
      if (options?.isCliEnabled && !options.isCliEnabled()) {
        throw agentsApiError({
          status: 'PERMISSION_DENIED',
          reason: 'CLI_DISABLED',
          message:
            'CLI access is disabled. Ask an administrator to enable it in System settings > AI > CLI.',
        });
      }
      return admitDownloadToken(context);
    },
    async (context) => {
      const token = context.req.header(HEADERS.registrationToken);
      if (!token) return false;
      if (!(await services.runners.isRegistrationTokenUsable(token)))
        throw new ProtocolError(
          'REGISTRATION_TOKEN_INVALID',
          'The registration token is unknown, used or expired. Create a new one with "Add runtime".',
        );
      return true;
    },
  ];
  return async (context, next) => {
    for (const admit of admissions) {
      if (await admit(context)) return next();
    }
    if (fallback) return fallback(context, next);
    throw new ProtocolError(
      'UNAUTHORIZED',
      'Send a runner key, a registration token, a download token, or sign in.',
    );
  };
}
export { distributionOpenapi };

/** Distribution resolution parameters and shell-compatible response formatting used by ejected routes. */
export {
  DistFileParams,
  DistTargetParams,
  DistTargetQuery,
} from '@nocobase/app-cli-distribution';

/** The distribution protocol values used to negotiate an npm response. */
export {
  DIST_ACCEPT_NPM,
  DIST_TARGET_PATTERN,
  distAccepts,
  type DistResolution,
} from '@nocobase/agent-protocol';
