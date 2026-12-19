import {
  HUMAN_ONLY_SETTINGS,
  MCP_USE_ACTION,
  type SettingsItem,
  type SettingsAction,
} from '../../shared/access.js';
import { actionAccess } from '@nocobase/authorization/core';
import type { AdminAuditLogger } from './runner-admin.js';
import type { ModelRoutesOptions } from './models.js';
import type { ChatRole } from '../../shared/agents.js';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { AuthEnv } from '@nocobase/app-plugin-authentication';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';

import { ApiError } from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';
import { every } from 'hono/combine';

import { type ChatAudience, chatAudienceOf } from '../../shared/agents.js';
import { agentsToken, agentsAccessToken } from '../tokens.js';

import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { callerIdentityOf, runIdentityOf } from '../cli/run-credential.js';
import { ONLINE_AGENT_CREDENTIAL } from '../cli/online-credential.js';
import { forbidden, ProtocolError } from '../kernel/errors.js';
import type { AdminEnv } from './admin.js';

type Container = AppPluginApplication['container'];

/** Authentication and caller context for the person-facing Agents API. */
export function agentsGuards(container: Container): {
  person: MiddlewareHandler<AdminEnv>;
  personal: MiddlewareHandler<AdminEnv>;
  settings: (
    item: SettingsItem,
    action: SettingsAction,
  ) => MiddlewareHandler<AdminEnv>;
  personOrScopedKey: MiddlewareHandler<AdminEnv>;
  personOrRun: MiddlewareHandler<AdminEnv>;
  personOrOnlineAgent: MiddlewareHandler<AdminEnv>;
} {
  const authentication = container.resolve(authenticationToken);
  const authorization = container.resolve(authorizationToken);
  type GuardEnv = AdminEnv & {
    Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
  };
  const caller: MiddlewareHandler<GuardEnv> = async (context, next) => {
    const auth = context.get('auth');
    if (!auth) throw new ProtocolError('UNAUTHORIZED', 'Sign in first.');
    const authz = context.get('authz');
    const runIdentity = runIdentityOf(auth);
    const credentialIdentity = callerIdentityOf(auth);
    const run = runIdentity?.run?.run;
    let held: Promise<ReadonlySet<string>> | undefined;
    let audience: Promise<ChatAudience> | undefined;
    context.set('caller', {
      userId: auth.user.id,
      onlineContext: {
        user: { id: auth.user.id },
        authorization: authz,
        credentials: auth,
      },
      ...(authz.identity.keyScope ? { keyScope: authz.identity.keyScope } : {}),
      run: run
        ? {
            id: run.id,
            subjectKind: run.subjectKind,
            subjectId: run.subjectId,
          }
        : null,
      can: async (item, action) => {
        if (HUMAN_ONLY_SETTINGS[item]?.[action] && authz.identity.keyScope)
          return false;
        if (auth.credential) {
          if (!credentialIdentity || HUMAN_ONLY_SETTINGS[item]?.[action])
            return false;
          held ??= container
            .resolve(agentsToken)
            .gate.allowed(credentialIdentity);
          if (!(await held).has(item + '/' + action)) return false;
        }
        return authz.can(actionAccess(item, action));
      },
      // Read once per request, and only when an agent limits who may chat with it: a holder of an unrestricted set
      // (root) chats with every agent, everyone else, managers of agents included, with those open to all or to one
      // of their permission sets.
      chatAudience: () =>
        (audience ??= (async (): Promise<ChatAudience> => {
          const sets = await authorization.permissionSets.getEffective({
            principal: authz.identity.principal,
            ...(authz.identity.subjects
              ? { subjects: authz.identity.subjects }
              : {}),
          });
          return chatAudienceOf(
            sets,
            (key) =>
              authorization.permissionSets.protection(key)?.unrestricted ===
              true,
          );
        })()),
      // A host may supply additional relations for the related level.
      scope: async (key) => {
        // MCP admission must honor the key's scope even when the host supplies workspace relations.
        if (key === MCP_USE_ACTION)
          return (await authz.can(actionAccess('agents.mcpClient', 'use')))
            ? 'all'
            : 'none';
        if (key === 'agents.cli/use') {
          if (await authz.can(actionAccess('agents.cli', 'use'))) return 'all';
          if (container.has(agentsAccessToken))
            return container
              .resolve(agentsAccessToken)
              .scopeOf(authz.identity, key);
          return 'none';
        }
        if (container.has(agentsAccessToken))
          return container
            .resolve(agentsAccessToken)
            .scopeOf(authz.identity, key);
        if (await authz.can(actionAccess('agents.workspace', 'edit.all')))
          return 'all';
        return (await authz.can(
          actionAccess('agents.workspace', 'edit.related'),
        ))
          ? { users: [auth.user.id] }
          : 'none';
      },
    });
    await next();
  };
  const guard = (scopedKeys: boolean): MiddlewareHandler<AdminEnv> =>
    every(
      authentication.required({ scopedKeys }),
      authorization.middleware(),
      caller,
    );
  // A person; scoped API keys and service-account keys are refused (`SCOPED_KEY_FORBIDDEN`).
  const person = guard(false);
  // A person, or a scoped key: only where every operation is a settings check the key's scope narrows.
  const personOrScopedKey = guard(true);
  // A person, or a run by its token (`caller.run`); other scoped keys are refused, as by `person`.
  const personOrRun: MiddlewareHandler<AdminEnv> = every(
    authentication.required({ scopedKeys: true }),
    (async (context, next) => {
      const auth = context.get('auth');
      if (
        auth &&
        !runIdentityOf(auth) &&
        (await authentication.isScopedSession(auth, context.req.raw))
      )
        throw new ProtocolError(
          'SCOPED_KEY_FORBIDDEN',
          'This endpoint does not accept scoped API keys or service-account keys.',
        );
      await next();
    }) as MiddlewareHandler<GuardEnv>,
    authorization.middleware(),
    caller,
  );

  // Owner checks remain required when the application admits another issued credential.
  const personOrOnlineAgent: MiddlewareHandler<AdminEnv> = every(
    authentication.required({ scopedKeys: true }),
    (async (context, next) => {
      const auth = context.get('auth');
      if (
        auth &&
        auth.credential?.type !== ONLINE_AGENT_CREDENTIAL &&
        !(
          auth.credential &&
          (await authentication.credentialRouteDecision(
            context,
            auth.credential,
          )) === true
        ) &&
        (await authentication.isScopedSession(auth, context.req.raw))
      )
        throw new ApiError({
          status: 'PERMISSION_DENIED',
          reason: 'SCOPED_KEY_FORBIDDEN',
          domain: 'authentication',
          message:
            'This endpoint does not accept scoped API keys or service-account keys.',
        });
      await next();
    }) as MiddlewareHandler<GuardEnv>,
    authorization.middleware(),
    caller,
  );

  // The personal routes never inherit administrative visibility, even for a root user.
  const ownOnly: MiddlewareHandler<GuardEnv> = async (context, next) => {
    // Authorization identifies even an unrestricted personal key, regardless of its header.
    const who = context.get('caller');
    if (
      context.req.method !== 'GET' &&
      (who.keyScope || context.get('auth')?.credential)
    )
      throw forbidden('Sign in to change personal settings.');
    context.set('caller', {
      ...who,
      can: async () => false,
      scope: async () => 'none',
    });
    await next();
  };
  const personal: MiddlewareHandler<AdminEnv> = every(person, ownOnly);
  const settings = (
    item: SettingsItem,
    action: SettingsAction,
  ): MiddlewareHandler<AdminEnv> =>
    every(
      HUMAN_ONLY_SETTINGS[item]?.[action] ? person : personOrScopedKey,
      async (context: Context<AdminEnv>, next) => {
        if (!(await context.get('caller').can(item, action)))
          throw forbidden('This needs ' + item + ' ' + action + ' permission.');
        await next();
      },
    );
  return {
    person,
    personal,
    settings,
    personOrScopedKey,
    personOrRun,
    personOrOnlineAgent,
  };
}

/** Read the host's optional security logger for runner administration. */
export function runnerAdminOptions(container: Container): {
  readonly logger?: AdminAuditLogger;
} {
  return container.has(loggingToken)
    ? { logger: container.resolve(loggingToken).getLogger('security') }
    : {};
}

/** Read the host's optional logger for model service operations. */
export function modelRoutesOptions(container: Container): {
  readonly logger?: NonNullable<ModelRoutesOptions['logger']>;
} {
  return container.has(loggingToken)
    ? { logger: container.resolve(loggingToken).getLogger('agents') }
    : {};
}

/** The host's permission set names and titles used for chat audiences. */
export async function chatRoles(
  container: Container,
): Promise<readonly ChatRole[]> {
  const authorization = container.resolve(authorizationToken);
  return (await authorization.permissionSets.list()).map((set) => ({
    key: set.key,
    title: set.title ?? null,
  }));
}

import { loggingToken } from '@nocobase/app-server/logging';
import type { AdminEnv as RunnerAdminEnv } from './runner-admin.js';

/** Whether the signed-in person may download and connect the application CLI. */
export async function canUseAppCli(
  caller: AdminEnv['Variables']['caller'],
): Promise<boolean> {
  return (await caller.scope('agents.cli/use')) !== 'none';
}

/**
 * Signed-in person with `agents.cli/use`, refusing any API key or issued credential.
 */
export function requireCliUse(
  container: Container,
): MiddlewareHandler<AdminEnv> {
  const { person } = agentsGuards(container);
  return every(person, async (context: Context<AdminEnv>, next) => {
    const who = context.get('caller');
    if (
      who.keyScope ||
      (context as unknown as Context<AuthEnv>).get('auth')?.credential
    )
      throw forbidden('Sign in to download the application CLI.');
    if (!(await canUseAppCli(who)))
      throw forbidden('This needs agents.cli use permission.');
    await next();
  });
}

/**
 * Session fallback for artifact distribution routes (`manifest`, `resolve`, `file`): allows signed-in humans with
 * `agents.cli/use` or `agents.runners/manage` while rejecting unprivileged sessions and scoped API keys.
 */
export function requireDistributionSession(
  container: Container,
): MiddlewareHandler<AdminEnv> {
  const { person } = agentsGuards(container);
  return every(person, async (context: Context<AdminEnv>, next) => {
    const who = context.get('caller');
    if (
      who.keyScope ||
      (context as unknown as Context<AuthEnv>).get('auth')?.credential
    )
      throw forbidden('Sign in to download distribution artifacts.');
    if (
      !(await canUseAppCli(who)) &&
      !(await who.can('agents.runners', 'manage'))
    )
      throw forbidden('This needs agents.cli use permission.');
    await next();
  });
}

/** Older ejected routes check runner rights after sign-in. New routes specify their boundary here. */
export function requireRunnerAdmin(
  container: Container,
  access?: 'own' | 'read' | 'manage',
): MiddlewareHandler<RunnerAdminEnv> {
  const guards = agentsGuards(container);
  if (access === undefined)
    return guards.person as unknown as MiddlewareHandler<RunnerAdminEnv>;
  return (access === 'own'
    ? guards.personal
    : guards.settings(
        'agents.runners',
        access,
      )) as unknown as MiddlewareHandler<RunnerAdminEnv>;
}
