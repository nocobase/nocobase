/**
 * Defense-in-depth runtime middleware for `/api/*`: enforces `agents.cli` (`enabled`, `readOnly`, `excludedModules`,
 * and `agents.cli/use` for Bearer sessions) on direct API calls coming from external CLI sessions, even if the client
 * holds a cached manifest or invokes a route directly.
 *
 * Strictly scoped so that:
 * - Hosted runners (`X-Nocobase-Run-Token`, `X-Nocobase-Runner-Key`, `X-Nocobase-Registration-Token`) are untouched;
 * - Online agent sandboxes (`X-Nocobase-Run-Token`) are untouched;
 * - Browser sessions (`Cookie`) are untouched;
 * - Direct Scoped API Key HTTP integrations (`X-API-Key` without `X-Nocobase-Client: cli`) are untouched;
 * - Non-CLI routes (such as `/api/mcp`, `/api/auth/*`, `/api/knowledge/tickets/*`, webhooks) are untouched because
 *   enforcement only applies when `(method, path)` matches a command in the CLI catalog.
 */
import { HEADERS } from '@nocobase/agent-protocol';
import type { Auth } from '@nocobase/app-plugin-authentication';
import type { AppAuthorization } from '@nocobase/app-plugin-authorization';
import { apiErrorHandler } from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core';
import type { MiddlewareHandler } from 'hono';

import type { AgentsAccess } from '../tokens.js';
import { agentsApiError } from '../kernel/http.js';
import { isCliModuleOpen } from './catalog.js';
import type { CliAccessService } from './service.js';

export interface CliAccessMiddlewareOptions {
  readonly cliAccess: () => CliAccessService | undefined;
  readonly auth?: () => Auth | undefined;
  readonly authorization?: () => AppAuthorization | undefined;
  readonly agentsAccess?: () => AgentsAccess | undefined;
}

const BEARER_PATTERN = /^Bearer\s+\S+/iu;

/** Enforces external CLI access settings on CLI Bearer sessions and CLI-tagged API calls matching a CLI command. */
export function createCliAccessMiddleware(
  options: CliAccessMiddlewareOptions,
): MiddlewareHandler {
  return async (context, next) => {
    // Hosted runners, online sandboxes, and distribution/registration credentials are never subject to external CLI limits.
    if (
      context.req.header(HEADERS.runToken) ||
      context.req.header(HEADERS.runnerKey) ||
      context.req.header(HEADERS.registrationToken) ||
      context.req.header(HEADERS.downloadToken)
    ) {
      await next();
      return;
    }

    // Browser cookie sessions are never external CLI sessions.
    if (context.req.header('cookie')) {
      await next();
      return;
    }

    const authorizationHeader = context.req.header('authorization');
    const isBearer =
      Boolean(
        authorizationHeader && BEARER_PATTERN.test(authorizationHeader),
      ) && !context.req.header('x-api-key');
    const isTaggedCli =
      context.req.header('x-nocobase-client')?.toLowerCase() === 'cli';

    // Direct API key calls (without `x-nocobase-client: cli`) remain governed by the key's own grants.
    if (!isBearer && !isTaggedCli) {
      await next();
      return;
    }

    const cliAccess = options.cliAccess();
    if (!cliAccess) {
      await next();
      return;
    }
    const command = await cliAccess.matchCommand(
      context.req.method,
      context.req.path,
    );
    // Only enforce on documented CLI commands; leaves `/api/mcp`, `/api/auth/*`, ticket uploads, webhooks untouched.
    if (!command) {
      await next();
      return;
    }

    const current = cliAccess.settings();
    if (!current.enabled) {
      return apiErrorHandler(
        agentsApiError({
          status: 'PERMISSION_DENIED',
          reason: 'CLI_DISABLED',
          message:
            'CLI access is disabled. Ask an administrator to enable it in System settings > AI > CLI.',
        }),
        context,
      );
    }

    if (!isCliModuleOpen(current, command.module)) {
      return apiErrorHandler(
        agentsApiError({
          status: 'PERMISSION_DENIED',
          reason: 'CLI_MODULE_CLOSED',
          message: `The module ${command.module} is not open to CLI clients.`,
        }),
        context,
      );
    }

    if (current.readOnly && !command.readOnly) {
      return apiErrorHandler(
        agentsApiError({
          status: 'PERMISSION_DENIED',
          reason: 'CLI_READ_ONLY',
          message:
            'CLI access is in read-only mode; write commands are blocked.',
        }),
        context,
      );
    }

    // Re-check `agents.cli/use` for authenticated Bearer sessions so revoking the permission takes effect immediately.
    if (isBearer) {
      const auth = options.auth?.();
      const authz = options.authorization?.();
      if (auth && typeof auth.getSession === 'function' && authz) {
        const session = await auth
          .getSession(context.req.raw.headers, { disableRefresh: true })
          .catch(() => null);
        if (session && !session.credential) {
          const principal = { type: 'user' as const, id: session.user.id };
          const subjects = [
            { type: 'authenticated' as const, id: '*' },
            ...(await authz.subjects.resolveFor(principal)),
          ];
          const identity = { principal, subjects };
          const allowedDirect = await authz
            .for(identity)
            .can(actionAccess('agents.cli', 'use'));
          let allowed = allowedDirect;
          if (!allowed) {
            const access = options.agentsAccess?.();
            if (access) {
              allowed =
                (await access.scopeOf(identity, 'agents.cli/use')) !== 'none';
            }
          }
          if (!allowed) {
            return apiErrorHandler(
              agentsApiError({
                status: 'PERMISSION_DENIED',
                reason: 'CLI_FORBIDDEN',
                message: 'This needs agents.cli/use permission.',
              }),
              context,
            );
          }
        }
      }
    }

    await next();
  };
}
