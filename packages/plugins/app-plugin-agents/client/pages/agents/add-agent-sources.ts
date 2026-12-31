/**
 * What the "Add agent" drawer lists, without React: every source a kind of agent comes from (each model service for a
 * Chat Agent, each coding tool for a Coding Agent), in the order the Model services page or the tool list shows them,
 * each with all its models. A model whose agent is enabled stays in its source, checked and locked; one whose agent was
 * disabled can be checked to enable that agent again, its settings kept, instead of adding another. A source that cannot
 * be used now says why and fixes it in place, its models listed but not checkable. The accordion's open state
 * follows the rules below, so that only one source is open at a time unless a search is shown.
 */
import type { ReactNode } from 'react';

/** One model a source offers. */
export interface SourceModel {
  /** Unique across the drawer's sources of one kind. */
  readonly key: string;
  readonly label: string;
  /** The id shown beside the name; empty when it would only repeat the name. */
  readonly id: string;
  /** What it is good at, filled in when the agent is added; empty when nobody suggests anything. */
  readonly goodAt: string;
  readonly tags: readonly string[];
  /** Added by its id in this drawer: not in the service's models until it is checked and added. */
  readonly byId?: boolean;
  /**
   * No runtime offers it now, though its tool is ready elsewhere: listed for its agent, but not checkable, so a
   * disabled agent is not enabled where nothing can run it.
   */
  readonly unavailable?: boolean;
  /**
   * The agent it already has, linked to. Enabled, it is listed checked and locked; disabled, it can be checked, and
   * adding enables that agent rather than creating one.
   */
  readonly agent?: {
    readonly id: string;
    readonly name: string;
    /** Added by the application on its own when a runtime reported it. */
    readonly auto: boolean;
    readonly enabled: boolean;
  };
}

/** Why a source cannot be used now, and what fixes it in place. */
export interface SourceProblem {
  /** The status in its header, such as "No API key". */
  readonly label: string;
  /** One sentence above the fix. */
  readonly why: string;
  readonly fix: ReactNode;
}

/** A model service or a coding tool, with its models. */
export interface Source {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly models: readonly SourceModel[];
  /** Null when its models can be added. */
  readonly problem: SourceProblem | null;
  /** What its toolbar offers besides selecting: testing a service's connection, detecting a tool again. */
  readonly actions?: ReactNode;
  /** Whether the viewer may open the Model services or Runtimes page it comes from. */
  readonly pageLink: boolean;
  /**
   * Adding a chat model by its id, for who manages model services: `add` lists it in this source and answers its key,
   * `remove` takes back one added so. Absent where models cannot be added by id.
   */
  readonly byId?: {
    readonly add: (id: string) => string;
    readonly remove: (key: string) => void;
  };
}

export interface KindSources {
  /** Still loading the first time. */
  readonly loading: boolean;
  readonly error: unknown;
  readonly retry: () => void;
  readonly sources: readonly Source[];
}

/** What the drawer is told when sources changed in place: which to open, flash and mark new, and what to say. */
export interface SourceEvents {
  /**
   * A source was fixed or added: open it and flash it; `fresh` marks it new, and `byId` lists that model in it by its
   * id, checked, as a service connected through a model id rather than its provider's list.
   */
  readonly onReady: (
    id: string,
    message: string,
    options?: { readonly fresh?: boolean; readonly byId?: string },
  ) => void;
  /** A runtime connected and its tools were looked at: mark the new tools, flash every tool it has, open one. */
  readonly onRuntime: (result: {
    readonly fresh: readonly string[];
    readonly flash: readonly string[];
    readonly open: string;
    readonly message: string;
  }) => void;
}

/** The outcome of adding the checked models: the agents created or enabled again, and the keys of the models that failed. */
export interface AddOutcome {
  readonly created: readonly { readonly id: string }[];
  readonly enabled: readonly { readonly id: string }[];
  readonly failed: ReadonlyMap<string, unknown>;
}

/** A checked model no runtime offers any more, found when adding: it is left as it was. */
export class NotOfferedNow extends Error {
  public constructor(key: string) {
    super(key);
    this.name = 'NotOfferedNow';
  }
}

/** A chat model its service does not offer yet, checked by someone who may not change the service to offer it. */
export class ServiceManageRequired extends Error {
  public constructor(model: string) {
    super(model);
    this.name = 'ServiceManageRequired';
  }
}

/** The section that adds a source. */
export const ADD_SOURCE_ID = '__add';

/** A source shows this many models before "Show N more". */
export const MODELS_SHOWN = 6;

export function matchesModel(model: SourceModel, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return (
    !needle ||
    `${model.label}\n${model.id}\n${model.key}\n${model.agent?.name ?? ''}`
      .toLowerCase()
      .includes(needle)
  );
}

/**
 * The models of a source that can be checked: none while it cannot be used, else those without an enabled agent that a
 * runtime offers now.
 */
export function addableModels(source: Source): readonly SourceModel[] {
  return source.problem
    ? []
    : source.models.filter(
        (model) => !model.agent?.enabled && !model.unavailable,
      );
}

/** A model's id, the part of its key after the source. */
export function modelIdOf(model: SourceModel): string {
  return model.key.split('\u0000')[1] ?? '';
}

/**
 * What adding `id` to a source by hand does: nothing when it is empty; nothing but naming the agent when the model is
 * listed with an enabled agent; checking the listed row when it is listed otherwise; else listing it as a new model.
 * Ids are matched exactly, case included, as providers treat them.
 */
export type ByIdMatch =
  | { readonly kind: 'empty' }
  | { readonly kind: 'added'; readonly agent: string }
  | { readonly kind: 'listed'; readonly key: string }
  | { readonly kind: 'new'; readonly id: string };

export function matchById(source: Source, raw: string): ByIdMatch {
  const id = raw.trim();
  if (!id) return { kind: 'empty' };
  const listed = source.models.find((model) => modelIdOf(model) === id);
  if (!listed) return { kind: 'new', id };
  if (listed.agent?.enabled) return { kind: 'added', agent: listed.agent.name };
  return { kind: 'listed', key: listed.key };
}

/** Whether checking the model enables its disabled agent rather than adding one. */
export function enablesAgent(model: SourceModel): boolean {
  return model.agent !== undefined && !model.agent.enabled;
}

/** What opens when nothing was chosen: the first source with a model to add, else the form that adds a source. */
export function defaultOpen(sources: readonly Source[]): string {
  return (
    sources.find((source) => addableModels(source).length > 0)?.id ??
    ADD_SOURCE_ID
  );
}

/** The sources a search shows open: every one with a matching model, added ones included. */
export function matchingSources(
  sources: readonly Source[],
  query: string,
): string[] {
  return sources
    .filter((source) => source.models.some((m) => matchesModel(m, query)))
    .map((source) => source.id);
}

/** The sections open after `id` is clicked outside a search: only it, or none when it was open. */
export function toggleOpen(open: ReadonlySet<string>, id: string): Set<string> {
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
