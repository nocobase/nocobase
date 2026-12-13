import { actionAccess } from '@nocobase/authorization/core';
import type { Application } from '@nocobase/app-server/application';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { ServiceProvider } from '@nocobase/service-provider';

/**
 * The business actions the application's commands name (`x-cli.action`), each with the permission that grants it.
 * The command line offers a command only to a caller holding its action, so an action listed here is offered to
 * exactly those its permission admits; add an entry when a command this application registers names a new one.
 */
const CLI_ACTIONS: Readonly<
  Record<
    string,
    { readonly resource: { type: string; id: string }; readonly action: string }
  >
> = {
  'mail.workspace/use': actionAccess('mail.workspace', 'use'),
  'mail.workspace/send': actionAccess('mail.workspace', 'send'),
  'mail.team/view': actionAccess('mail.team', 'view'),
  'mail.team/process': actionAccess('mail.team', 'process'),
  'mail.admin/read': actionAccess('mail.admin', 'read'),
  // The Users plugin's user scope commands (`user scope types`, `candidates`, `resolve`): Users · View.
  'users/view': { resource: { type: 'resource', id: 'users' }, action: 'view' },
};

/**
 * Tells the agents plugin which business actions a command-line caller holds (`gate.set`), from that person's own
 * permissions and the scope of the API key they call with. An agent's run holds only those of the waking person's
 * actions its agent is configured with.
 */
export default class CliActionGateProvider extends ServiceProvider<Application> {
  public readonly name = 'app/cli-action-gate';
  private release?: () => void;

  public override boot(): Promise<void> {
    const { container } = this.app;
    // A composition without the agents or authorization plugin has no command line to gate.
    if (!container.has(agentsToken) || !container.has(authorizationToken))
      return Promise.resolve();
    const authorization = container.resolve(authorizationToken);
    this.release = container.resolve(agentsToken).gate.set({
      async allowed(identity) {
        const principal = { type: 'user', id: identity.userId };
        const subjects = [
          { type: 'authenticated', id: '*' },
          ...(await authorization.subjects.resolveFor(principal)),
        ];
        const access = authorization.for({
          principal,
          subjects,
          ...(identity.keyScope ? { keyScope: identity.keyScope } : {}),
        });
        const configured =
          identity.kind === 'run'
            ? new Set(identity.agent?.actions ?? [])
            : undefined;
        const held = new Set<string>();
        for (const [key, request] of Object.entries(CLI_ACTIONS)) {
          if (configured && !configured.has(key)) continue;
          if (await access.can(request)) held.add(key);
        }
        return held;
      },
    });
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    this.release = undefined;
    return Promise.resolve();
  }
}
