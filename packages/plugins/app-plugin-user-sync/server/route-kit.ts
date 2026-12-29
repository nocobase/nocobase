/** What the `/api/userSync` routes are made of, for an application that takes one over. */
import type { AuthEnv } from '@nocobase/app-plugin-authentication/server';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { apiErrorHandler } from '@nocobase/app-server/router';
import type { ErrorHandler } from 'hono';

export * from './schemas.js';
export { USER_SYNC_MANAGE } from '../shared/access.js';
export { sourceServiceToken } from './sources/service.js';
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
