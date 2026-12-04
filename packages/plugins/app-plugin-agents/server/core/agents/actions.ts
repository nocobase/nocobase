/**
 * The business actions an agent may be configured with: whatever the application offers (the actions its commands
 * name), with their titles and which ones a new agent starts with, and those it lists only to show what is never
 * granted to an agent. The application that assembles the plugin may provide them (`provide`); otherwise the plugin
 * reads what the other plugins register with the authorization plugin (`fallback`). Without either, there are none.
 */
import type { AgentActionOption } from '../../../shared/agents.js';

export interface AgentActionCatalog {
  /** Sets where the actions come from; returns what removes it. */
  provide(source: () => readonly AgentActionOption[]): () => void;
  /** Where the actions come from while nothing is provided; returns what removes it. */
  fallback(source: () => readonly AgentActionOption[]): () => void;
  /** Whether the application provides the actions itself, rather than the fallback answering. */
  provided(): boolean;
  /** The actions, each key once, in the source's order. */
  list(): readonly AgentActionOption[];
  /** The keys of those that may be granted (not `grantable: false`). */
  keys(): readonly string[];
  /** The keys every agent has: offered by default (`defaultOn`) and grantable. */
  defaults(): readonly string[];
}

export function createAgentActionCatalog(): AgentActionCatalog {
  let source: (() => readonly AgentActionOption[]) | undefined;
  let fallback: (() => readonly AgentActionOption[]) | undefined;
  const list = (): AgentActionOption[] => {
    const seen = new Set<string>();
    return ((source ?? fallback)?.() ?? []).filter((option) => {
      if (seen.has(option.key)) return false;
      seen.add(option.key);
      return true;
    });
  };
  return {
    provide(next) {
      source = next;
      return () => {
        if (source === next) source = undefined;
      };
    },
    fallback(next) {
      fallback = next;
      return () => {
        if (fallback === next) fallback = undefined;
      };
    },
    provided: () => source !== undefined,
    list,
    keys: () =>
      list()
        .filter((option) => option.grantable !== false)
        .map((option) => option.key),
    defaults: () =>
      list()
        .filter(
          (option) => option.defaultOn === true && option.grantable !== false,
        )
        .map((option) => option.key),
  };
}
