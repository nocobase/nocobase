/**
 * A run's token as a credential of the application's authentication: a request carrying `HEADERS.runToken` acts for
 * the person who woke the agent, as a scoped session the route accepts only when its security lists `runToken`. What
 * the run may do there is the application's to bound through its command policy and the running identity's permissions.
 */
import { HEADERS, ProtocolError } from '@nocobase/agent-protocol';
import type {
  AuthSession,
  CredentialResolver,
} from '@nocobase/app-plugin-authentication';

import type { Agent } from '../../shared/agents.js';
import type { Agents } from '../composition.js';
import { findAgent } from '../core/agents/index.js';
import {
  isReadingAction,
  type CallerGate,
  type CallerIdentity,
} from '../core/callers/index.js';
import type { RunTokenIdentity } from '../core/runs/index.js';
import { toApiError } from '../kernel/http.js';
import { SECURITY_SCHEMES } from '../route-support/openapi.js';
import {
  ONLINE_AGENT_CREDENTIAL,
  type OnlineAgentCredentialData,
} from './online-credential.js';

/** The `type` of a run's credential. */
export const RUN_CREDENTIAL = 'run';

/** What a run's credential keeps: the run and its token, and the agent. */
export interface RunCredentialData {
  readonly run: RunTokenIdentity;
  readonly agent: Agent;
}

/** Recognizes a run token; a token that is not valid (any more) answers 401 `RUN_TOKEN_INVALID`. */
export function runCredentialResolver(
  services: Pick<Agents, 'runs' | 'tx'>,
): CredentialResolver {
  return async (headers) => {
    const token = headers.get(HEADERS.runToken);
    if (!token?.startsWith('fgr_')) return undefined;
    try {
      const run = await services.runs.authenticateToken(token);
      const agent = await findAgent(services.tx.read(), run.run.agentId);
      if (!agent)
        throw new ProtocolError('RUN_TOKEN_INVALID', 'The agent is gone.');
      const data: RunCredentialData = { run, agent };
      return {
        type: RUN_CREDENTIAL,
        id: run.run.id,
        userId: run.run.actorUserId,
        scheme: SECURITY_SCHEMES.runToken,
        expiresAt: new Date(run.token.expiresAt),
        data,
      };
    } catch (error) {
      throw error instanceof ProtocolError ? toApiError(error) : error;
    }
  };
}

/** The run a session authenticated as, as a command identity; undefined for anyone else. */
export function runIdentityOf(
  auth: AuthSession | undefined,
): CallerIdentity | undefined {
  const credential = auth?.credential;
  if (credential?.type !== RUN_CREDENTIAL) return undefined;
  const { run, agent } = credential.data as RunCredentialData;
  return {
    kind: 'run',
    userId: run.run.actorUserId,
    displayName: agent.name,
    run,
    agent,
  };
}

/** Adds the actions a credential was given (`IssuedCredential.actions`): a sub-run only reads. */
export function withGrantedActions(
  resolve: CredentialResolver,
  gate: Pick<CallerGate, 'allowed'>,
): CredentialResolver {
  return async (headers) => {
    const credential = await resolve(headers);
    if (!credential) return undefined;
    let granted: Promise<ReadonlySet<string>> | undefined;
    return {
      ...credential,
      actions: () =>
        (granted ??= (async () => {
          const run =
            credential.type === RUN_CREDENTIAL
              ? (credential.data as RunCredentialData)
              : undefined;
          const agent = run
            ? run.agent
            : (credential.data as OnlineAgentCredentialData | undefined)?.agent;
          const actions = await gate.allowed({
            ...(run
              ? { kind: 'run', run: run.run }
              : { kind: 'user', onlineAgent: true }),
            userId: credential.userId,
            displayName: agent?.name ?? '',
            ...(agent ? { agent } : {}),
          });
          return run?.run.run.parentRunId
            ? new Set([...actions].filter(isReadingAction))
            : actions;
        })()),
    };
  };
}

/** Converts issued credentials without pretending an OnlineAgent execution is a Run. */
export function callerIdentityOf(
  auth: AuthSession | undefined,
): CallerIdentity | undefined {
  if (auth?.credential?.type === ONLINE_AGENT_CREDENTIAL) {
    const data = auth.credential.data as OnlineAgentCredentialData | undefined;
    return {
      kind: 'user',
      onlineAgent: true,
      userId: auth.user.id,
      displayName: auth.user.name || auth.user.email,
      ...(data?.agent ? { agent: data.agent } : {}),
    };
  }
  return runIdentityOf(auth);
}
