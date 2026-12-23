import type {
  AuthSession,
  IssuedCredential,
} from '@nocobase/app-plugin-authentication';
import { ACTION_LEVELS, type ActionLevel } from '../../shared/access.js';
import {
  DOC_NEEDS,
  type DocNeed,
  type KnowledgeActorGrant,
  type KnowledgeReader,
} from '../services/access.js';
import type { ServiceContainer } from '@nocobase/service-provider';
import type { Agents } from '@nocobase/app-plugin-agents/server/tokens';

export interface KnowledgeOnlineAgentIntegration {
  readonly onlineAgent: Agents['onlineAgent'];
  readonly credentialType: string;
  readerOf(session: NonNullable<AuthSession>): KnowledgeReader;
  /**
   * The Knowledge actions the credential's agent was ticked for and its person still holds; none for an agent that
   * follows its person's business permissions, which nobody decided to let edit.
   */
  grantedTo(
    credential: IssuedCredential,
  ): Promise<ReadonlySet<`${DocNeed}.${ActionLevel}`>>;
}

/** What a set of explicitly ticked actions lets an actor do beyond proposing. */
export function actorGrants(
  granted: ReadonlySet<string>,
): readonly KnowledgeActorGrant[] {
  return (['edit', 'manage'] as const)
    .filter(
      (action) =>
        granted.has(`${action}.all`) || granted.has(`${action}.related`),
    )
    .map((action) => ({ action, related: !granted.has(`${action}.all`) }));
}

/** Resolve the host's original token, never a second service or a process-wide cache. */
export async function knowledgeOnlineAgent(
  container: ServiceContainer,
): Promise<KnowledgeOnlineAgentIntegration | null> {
  let entry: typeof import('@nocobase/app-plugin-agents/server/tokens');
  try {
    entry = await import('@nocobase/app-plugin-agents/server/tokens');
  } catch (error) {
    const failure =
      error instanceof Error && error.cause instanceof Error
        ? error.cause
        : error;
    if (
      failure instanceof Error &&
      'code' in failure &&
      (failure.code === 'MODULE_NOT_FOUND' ||
        failure.code === 'ERR_MODULE_NOT_FOUND') &&
      /Cannot find (?:package|module) ['"]@nocobase\/app-plugin-agents(?:\/server\/tokens)?['"]/u.test(
        failure.message,
      )
    )
      return null;
    throw error;
  }
  if (!container.has(entry.agentsToken)) return null;
  return {
    onlineAgent: container.resolve(entry.agentsToken).onlineAgent,
    credentialType: entry.ONLINE_AGENT_CREDENTIAL,
    readerOf(session) {
      const run = entry.runIdentityOf(session);
      return {
        userId: session.user.id,
        ...(run?.agent && run.run
          ? {
              actor: { kind: 'agent', id: run.agent.id, runId: run.run.run.id },
            }
          : session.credential?.type === entry.ONLINE_AGENT_CREDENTIAL
            ? { actor: { kind: 'online-agent', id: session.credential.id } }
            : {}),
      };
    },
    async grantedTo(credential) {
      const agent = (
        credential.data as
          | {
              readonly agent?: Pick<
                NonNullable<
                  ReturnType<typeof entry.runIdentityOf>
                >['agent'] & {},
                'actionScope'
              >;
            }
          | undefined
      )?.agent;
      if (!agent || agent.actionScope === 'caller_business') return new Set();
      const held = await credential.actions?.();
      return new Set(
        DOC_NEEDS.flatMap((action) =>
          ACTION_LEVELS.map((level) => `${action}.${level}` as const),
        ).filter((name) => held?.has(`kb.knowledge/${name}`)),
      );
    },
  };
}
