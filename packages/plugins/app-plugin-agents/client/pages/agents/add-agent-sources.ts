/**
 * What the "Add agent" drawer lists, without React: the sources a kind of agent comes from (model services for a Chat
 * Agent, coding tools for a Coding Agent), each with the models that have no agent yet, the sources that cannot be used
 * now, and the agents already added. The accordion's open state follows the rules below, so that only one section is
 * open at a time unless a search is shown.
 */
import type { ReactNode } from 'react';

import type { AgentState } from './agent-state.js';

/** One model a source offers that has no agent yet: checking it adds one. */
export interface SourceModel {
  /** Unique across the drawer's sources of one kind. */
  readonly key: string;
  readonly label: string;
  /** The id shown beside the name; empty when it would only repeat the name. */
  readonly id: string;
  /** What it is good at, filled in when the agent is added; empty when nobody suggests anything. */
  readonly goodAt: string;
  readonly tags: readonly string[];
}

/** A source with models to add: a model service that can answer, or a coding tool a runtime has ready. */
export interface AvailableSource {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly models: readonly SourceModel[];
  /** What its toolbar offers besides selecting: testing a service's connection, detecting a tool again. */
  readonly actions?: ReactNode;
  /** Whether the viewer may open the Model services or Runtimes page it comes from. */
  readonly pageLink: boolean;
}

/** A source that cannot be used now, with why and what fixes it in place. */
export interface UnavailableSource {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly reason: string;
  readonly models: readonly string[];
  readonly fix: ReactNode;
}

/** An agent already added from one of the sources. */
export interface AddedAgent {
  readonly id: string;
  readonly name: string;
  readonly state: AgentState;
  readonly modelId: string;
  /** Added by the application on its own when a runtime reported it. */
  readonly auto: boolean;
}

export interface KindSources {
  /** Still loading the first time. */
  readonly loading: boolean;
  readonly error: unknown;
  readonly retry: () => void;
  readonly available: readonly AvailableSource[];
  readonly unavailable: readonly UnavailableSource[];
  readonly added: readonly AddedAgent[];
}

/** What the drawer is told when sources changed in place: which to open, flash and mark new, and what to say. */
export interface SourceEvents {
  /** A source was fixed or added: open it and flash it; `fresh` marks it new. */
  readonly onReady: (
    id: string,
    message: string,
    options?: { readonly fresh?: boolean },
  ) => void;
  /** A runtime connected and its tools were looked at: mark the new tools, flash every tool it has, open one. */
  readonly onRuntime: (result: {
    readonly fresh: readonly string[];
    readonly flash: readonly string[];
    readonly open: string;
    readonly message: string;
  }) => void;
}

/** The outcome of adding the checked models: the agents created, and the keys of the models that failed. */
export interface AddOutcome {
  readonly created: readonly { readonly id: string }[];
  readonly failed: ReadonlyMap<string, unknown>;
}

/** The section ids besides the sources. */
export const UNAVAILABLE_ID = '__unavailable';
export const ADDED_ID = '__added';
export const ADD_SOURCE_ID = '__add';

/** A source shows this many models before "Show N more". */
export const MODELS_SHOWN = 6;

export function matchesModel(model: SourceModel, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return (
    !needle ||
    `${model.label}\n${model.id}\n${model.key}`.toLowerCase().includes(needle)
  );
}

/** What opens when nothing was chosen: the first source with a model to add, else the form that adds a source. */
export function defaultOpen(sources: readonly AvailableSource[]): string {
  return (
    sources.find((source) => source.models.length > 0)?.id ?? ADD_SOURCE_ID
  );
}

/** The sources a search shows open: every one with a matching model. */
export function matchingSources(
  sources: readonly AvailableSource[],
  query: string,
): string[] {
  return sources
    .filter((source) => source.models.some((m) => matchesModel(m, query)))
    .map((source) => source.id);
}

/**
 * The sections open after `id` is clicked: without a search, only it (or none when it was open); during a search,
 * each section opens and closes on its own.
 */
export function toggleOpen(
  open: ReadonlySet<string>,
  id: string,
  searching: boolean,
): Set<string> {
  if (searching) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }
  return open.has(id) ? new Set() : new Set([id]);
}

/** What keeps a coding tool from being used, as its fix differs: sign in, set it up, upgrade it, or look at why it failed. */
export type ToolProblem = 'signIn' | 'setup' | 'tooOld' | 'failed';

/**
 * A tool's problem from a runtime's own report (`ToolInfo.status`, `statusReason`) or a tool group's
 * (`AvailableModelGroup.status`, `statusReason`); null when it is ready. Only a missing sign-in gets the sign-in
 * command: a tool without a provider or model configured needs setting up, and an older or failing one is not fixed by
 * signing in.
 */
export function toolProblem(
  status: string | undefined,
  reason: string | undefined,
  authenticated?: boolean,
): ToolProblem | null {
  if (reason === 'versionTooOld' || status === 'versionTooOld') return 'tooOld';
  if (status === 'ready' || status === 'available') return null;
  if (status === undefined) return authenticated ? null : 'signIn';
  if (reason === 'notConfigured') return 'setup';
  if (
    (status === 'needsLogin' || status === 'needsSetup') &&
    (!reason || reason === 'notLoggedIn')
  )
    return 'signIn';
  return 'failed';
}

/** The label of a tool's problem. */
export function problemLabel(
  t: (key: string) => string,
  problem: ToolProblem,
): string {
  return t(
    problem === 'signIn'
      ? 'agents.add.runtime.signIn'
      : problem === 'tooOld'
        ? 'agents.available.status.versionTooOld'
        : problem === 'setup'
          ? 'agents.available.status.needsSetup'
          : 'agents.available.status.failed',
  );
}
