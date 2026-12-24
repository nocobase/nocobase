import type {
  AuthConfig,
  AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import type { AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import { actionAccess } from '@nocobase/authorization/core/access';
import type { Context } from 'hono';
import { ApiError } from '@nocobase/app-server/router';
import { DEMO_MODE_ERROR_DOMAIN } from './errors.js';

export type ManagementContext = {
  readonly var: AuthorizationEnv['Variables'] & Partial<AuthEnv['Variables']>;
};

// Better Auth stores this opaque token and authenticates it before the routes run.
// Mark only password sign-ins, so old sessions and sessions issued by other flows
// (including device authorization) cannot inherit management access.
const PASSWORD_SESSION = 'demo-password_';

export function demoSessionHooks(
  hooks: AuthConfig['databaseHooks'],
): AuthConfig['databaseHooks'] {
  const before = hooks?.session?.create?.before;
  return {
    session: {
      create: {
        before: async (session, context) => {
          const result = await before?.(session, context);
          if (result === false) return false;
          if (
            context?.path === '/sign-in/email' ||
            context?.path === '/sign-in/username'
          ) {
            const candidate = {
              ...session,
              ...(result && typeof result === 'object' ? result.data : {}),
            };
            return {
              data: { ...candidate, token: PASSWORD_SESSION + candidate.token },
            };
          }
          return result;
        },
      },
    },
  };
}

function managementSession(context: ManagementContext): boolean {
  const auth = context.var.auth;
  return Boolean(
    auth &&
    (auth.credential ||
      context.var.authz.identity.keyScope ||
      auth.session.token.startsWith(PASSWORD_SESSION)),
  );
}

export async function canManageDemo(
  context: ManagementContext,
  resource: string,
): Promise<boolean> {
  return (
    managementSession(context) &&
    (await context.var.authz.can(actionAccess(resource, 'manage')))
  );
}

// Both resources require read access first. Each route kit owns its additional action check and denial response.
export async function requireDemoRead(
  context: Context<AuthorizationEnv>,
  resource: string,
  action: 'read' | 'manage',
): Promise<void> {
  if (action === 'manage' && !managementSession(context))
    throw new ApiError({
      status: 'PERMISSION_DENIED',
      reason: 'DEMO_PASSWORD_REQUIRED',
      domain: DEMO_MODE_ERROR_DOMAIN,
      message: 'Sign in with a password to manage demo data or configuration.',
    });
  await context.get('authz').require(actionAccess(resource, 'read'));
}
