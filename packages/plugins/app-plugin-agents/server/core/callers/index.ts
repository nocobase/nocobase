/**
 * Who calls the application's API from outside its pages — a person on the CLI (a session or an API key) or an
 * agent's run (its run token) — and the business actions each holds now. The application that assembles the plugin
 * sets the gate (`CallerGate.set`); the command manifest offers a caller only the commands whose action it holds, and
 * the application bounds a run's requests by the same answer.
 *
 * A run's effective actions come from the host gate and its running identity's permissions; a person holds their
 * own, kept to the scope of the API key they call with. Without a gate, a caller holds only the plugin's own
 * universal actions: `AGENTS_VIEW_ACTION`, and `RUN_SELF_ACTION` for a run.
 *
 * A consultation's run (`Run.parentRunId`, an agent another one asked a question) only reads: of what its gate allows,
 * it keeps the reading actions (`isReadingAction`) and those the gate marks as safe for it (`ActionGate.consultable`,
 * such as proposing a plan the person confirms).
 */
import type { KeyScope } from '@nocobase/authorization/core';

import type { Agent } from '../../../shared/agents.js';
import type { RunTokenIdentity } from '../runs/index.js';

export type CallerKind = 'run' | 'user';

/** Held by every run: the routes about the run itself (`run self`, `run context`, naming its conversation). */
export const RUN_SELF_ACTION = 'agents.runs/self';

/** Held by every caller: seeing which agents one may give work to (`agent list`). */
export const AGENTS_VIEW_ACTION = 'agents.agents/view';

/** Who calls. */
export interface CallerIdentity {
  readonly kind: CallerKind;
  /** The person whose permissions bound the caller: the caller, or for a run the person who woke the agent. */
  readonly userId: string;
  readonly displayName: string;
  /** For a run. */
  readonly run?: RunTokenIdentity;
  readonly agent?: Agent;
  /**
   * The scope of the API key a person called with, when it has one (or the key is a service account's). The gate
   * must narrow what it allows by it; a run never carries one.
   */
  readonly keyScope?: KeyScope;
}

export interface ActionGate {
  /** Optional manifest-only display snapshot, reusing the permission read for actions. */
  manifestPermissions?(identity: CallerIdentity): Promise<ManifestPermissions>;
  /** The business actions `identity` may perform now. */
  allowed(identity: CallerIdentity): Promise<ReadonlySet<string>>;
  /**
   * Whether a consultation's run, which only reads, keeps an action that is not a reading one (`isReadingAction`):
   * proposing something the person confirms, say. None when absent.
   */
  consultable?(action: string): boolean;
}

/** Whether an action only reads: its verb is `view`, `read` or `read-…` (`pm.issues/view`, `rel.apps/read-logs`). */
export function isReadingAction(action: string): boolean {
  const verb = action.slice(action.lastIndexOf('/') + 1);
  return verb === 'view' || verb === 'read' || verb.startsWith('read-');
}

/** Whether the caller is a consultation's run, which only reads. */
export function isConsultation(identity: CallerIdentity): boolean {
  return identity.kind === 'run' && Boolean(identity.run?.run.parentRunId);
}

export interface CallerGate {
  /** The manifest's actions and optional settings display, without another permission read. */
  manifestPermissions?(identity: CallerIdentity): Promise<ManifestPermissions>;
  /** Sets who may do what; returns what removes it. */
  set(gate: ActionGate): () => void;
  /** Contribute actions owned by one resource group. The application's gate still decides other resource groups. */
  add(group: string, gate: Pick<ActionGate, 'allowed'>): () => void;
  /** The business actions `identity` holds now: the gate's, and the plugin's universal ones. */
  allowed(identity: CallerIdentity): Promise<ReadonlySet<string>>;
  /**
   * What `identity` could do were it not a consultation kept to reading: the reach of a plan a consulted agent proposes,
   * which the person confirms. The same as `allowed` for every other caller.
   */
  reach(identity: CallerIdentity): Promise<ReadonlySet<string>>;
}

export function createCallerGate(): CallerGate {
  let current: ActionGate | undefined;
  const contributions = new Map<string, Pick<ActionGate, 'allowed'>>();
  async function held(identity: CallerIdentity, primary: ReadonlySet<string>) {
    const result = new Set(primary);
    await Promise.all(
      Array.from(contributions, async ([group, gate]) => {
        const prefix = group + '/';
        for (const action of await gate.allowed(identity))
          if (
            action.startsWith(prefix) &&
            action.indexOf('/', prefix.length) === -1
          )
            result.add(action);
      }),
    );
    return result;
  }
  const universal = (identity: CallerIdentity, held: Set<string>) => {
    held.add(AGENTS_VIEW_ACTION);
    if (identity.kind === 'run') held.add(RUN_SELF_ACTION);
    return held;
  };
  const allowedOf = (
    identity: CallerIdentity,
    actions: ReadonlySet<string>,
    gate: ActionGate | undefined,
  ) =>
    universal(
      identity,
      new Set(
        [...actions].filter(
          (action) =>
            !isConsultation(identity) ||
            isReadingAction(action) ||
            gate?.consultable?.(action) === true,
        ),
      ),
    );
  return {
    async manifestPermissions(identity) {
      const gate = current;
      const snapshot = gate?.manifestPermissions
        ? await gate.manifestPermissions(identity)
        : { actions: gate ? await gate.allowed(identity) : new Set<string>() };
      return {
        actions: allowedOf(
          identity,
          await held(identity, snapshot.actions),
          gate,
        ),
        ...(snapshot.settings === undefined
          ? {}
          : { settings: identity.kind === 'run' ? [] : snapshot.settings }),
      };
    },
    add(group, gate) {
      if (!group || group.includes('/') || contributions.has(group))
        throw new Error('Invalid or duplicate agent action group: ' + group);
      contributions.set(group, gate);
      return () => {
        if (contributions.get(group) === gate) contributions.delete(group);
      };
    },
    set(gate) {
      current = gate;
      return () => {
        if (current === gate) current = undefined;
      };
    },
    async allowed(identity) {
      const gate = current;
      return allowedOf(
        identity,
        await held(identity, gate ? await gate.allowed(identity) : new Set()),
        gate,
      );
    },
    async reach(identity) {
      return universal(
        identity,
        await held(
          identity,
          current ? await current.allowed(identity) : new Set(),
        ),
      );
    },
  };
}

/** Settings are display metadata and never participate in the action gate. */
export interface ManifestPermissions {
  readonly actions: ReadonlySet<string>;
  readonly settings?: readonly string[];
}
