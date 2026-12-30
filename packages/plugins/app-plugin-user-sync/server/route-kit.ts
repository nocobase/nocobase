/** What the `/api/userSync` routes are made of, for an application that takes one over. */
import type { AuthEnv } from '@nocobase/app-plugin-authentication/server';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  cliRoute,
  type CliRouteExtension,
} from '@nocobase/app-server/router';
import type { Context, ErrorHandler, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';

import { USER_SYNC_RESOURCE } from '../shared/access.js';
import type { Actor } from './sync/service.js';

export * from './run-schemas.js';
export * from './schemas.js';
export { USER_SYNC_MANAGE } from '../shared/access.js';
export { sourceServiceToken } from './sources/service.js';
export { runServiceToken } from './sync/service.js';
export { requestText } from './text.js';

export interface UserSyncEnv {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
}

/** Every credential kind may be granted `userSync.manage`; none has it by default. */
export const userSyncSecurity: Record<string, string[]>[] = [
  { cookieAuth: [] },
  { apiKeyAuth: [] },
  { runToken: [] },
];

/** Says what an agent needs to call a route, and keeps it off the command line: a person decides in the pages. */
export const userSyncCli: CliRouteExtension = cliRoute({
  action: `${USER_SYNC_RESOURCE}/manage`,
  hidden: true,
});

export const AGENT_READ_OPT_OUT =
  'It exposes the names, accounts and connection settings of a whole directory.';

export const userSyncDescription =
  'Requires the `resource:userSync` `manage` permission.';

/** Answers a refusal of the configuration (a locked setting, a store without encryption) in the standard body. */
export function userSyncErrorHandler(
  config: AppPluginApplication['config'],
): ErrorHandler {
  return async (error, context) =>
    apiErrorHandler((await config.toApiError?.(error)) ?? error, context);
}

/** Who a sync and its choices are recorded for. */
export function actorOf(context: Context<UserSyncEnv>): Actor {
  const { id, name } = context.get('auth')!.user;
  return { id, name };
}

/** Room for a choice about each user and department one sync reads at most. */
export const previewLimit: MiddlewareHandler = bodyLimit({
  maxSize: 8 * 1024 * 1024,
  onError: () => {
    throw new ApiError({
      status: 'OUT_OF_RANGE',
      httpStatus: 413,
      reason: 'BODY_TOO_LARGE',
      domain: 'userSync',
      message: 'The choices take more than 8 MB.',
    });
  },
});
