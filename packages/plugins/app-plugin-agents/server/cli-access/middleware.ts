/**
 * Defense-in-depth runtime middleware for `/api/*`: enforces `agents.cli` (`enabled`, `readOnly`, `excludedModules`,
 * and `agents.cli/use`) on direct API calls coming from external CLI sessions, even if the client holds a cached
 * manifest or invokes a route directly.
 *
 * An external CLI call carries `Authorization: Bearer` (the sign-in of `<bin> login`) or `X-Nocobase-Client: cli`. A
 * request with neither passes straight through: browser sessions, direct API key integrations and MCP. Of the others,
 * only what the request really authenticated as is exempt, never a header's mere presence:
 * - an issued credential, such as a hosted run's or an online agent's token, which the authentication verified;
 * - an API key without the CLI tag, which remains governed by its own grants whatever else the request carries.
 *
 * Non-CLI routes (such as `/api/mcp`, `/api/auth/*`, `/api/knowledge/tickets/*`, webhooks) are untouched because
 * enforcement only applies when `(method, path)` matches a command in the CLI catalog.
 */
import { HEADERS } from '@nocobase/agent-protocol';
import type { Auth, AuthSession } from '@nocobase/app-plugin-authentication';
import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';

import { agentsApiError } from '../kernel/http.js';
import { isCliModuleOpen } from './catalog.js';
import type { CliAccessService } from './service.js';

export interface CliAccessMiddlewareOptions {
  readonly cliAccess: () => CliAccessService | undefined;
  readonly auth: () => Pick<Auth, 'getSession'> | undefined;
  /** Whether `session` holds `agents.cli/use`, within the scope of the key it was made from. */
  readonly canUse: (
    context: Context,
    session: NonNullable<AuthSession>,
  ) => Promise<boolean>;
}

const BEARER_PATTERN = /^Bearer\s+\S+/iu;

/** Enforces external CLI access settings on CLI Bearer sessions and CLI-tagged API calls matching a CLI command. */
export function createCliAccessMiddleware(
  options: CliAccessMiddlewareOptions,
): MiddlewareHandler {
  return async (context, next) => {
    const isBearer = BEARER_PATTERN.test(
      context.req.header('authorization') ?? '',
    );
    const isTaggedCli =
      context.req.header('x-nocobase-client')?.toLowerCase() === 'cli';
    if (!isBearer && !isTaggedCli) return next();

    const cliAccess = options.cliAccess();
    // Only enforce on documented CLI commands; leaves `/api/mcp`, `/api/auth/*`, ticket uploads, webhooks untouched.
    const command = await cliAccess?.matchCommand(
      context.req.method,
      context.req.path,
    );
    if (!cliAccess || !command) return next();

    const { headers } = context.req.raw;
    let session: AuthSession = null;
    try {
      session =
        (await options.auth()?.getSession(headers, { disableRefresh: true })) ??
        null;
    } catch (error) {
      // An issued credential that is not valid (any more), such as an expired run token: its own refusal, as the
      // route would answer it. Anything else authenticated nobody, which exempts nothing.
      if (error instanceof ApiError) return apiErrorHandler(error, context);
    }
    if (session?.credential) return next();
    // Better Auth's key session carries the key as its token.
    if (
      !isTaggedCli &&
      session &&
      session.session.token === headers.get(HEADERS.apiKey)
    )
      return next();

    const refuse = (reason: string, message: string) =>
      apiErrorHandler(
        agentsApiError({ status: 'PERMISSION_DENIED', reason, message }),
        context,
      );
    const current = cliAccess.settings();
    if (!current.enabled)
      return refuse(
        'CLI_DISABLED',
        'CLI access is disabled. Ask an administrator to enable it in System settings > AI > CLI.',
      );
    if (!isCliModuleOpen(current, command.module))
      return refuse(
        'CLI_MODULE_CLOSED',
        `The module ${command.module} is not open to CLI clients.`,
      );
    if (current.readOnly && !command.readOnly)
      return refuse(
        'CLI_READ_ONLY',
        'CLI access is in read-only mode; write commands are blocked.',
      );
    // Checked on every call, so revoking the permission takes effect immediately.
    if (session && !(await options.canUse(context, session)))
      return refuse('CLI_FORBIDDEN', 'This needs agents.cli/use permission.');
    return next();
  };
}
