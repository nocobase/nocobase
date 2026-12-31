/**
 * What an application or another plugin adds to, or replaces in, the agents' panel, conversation page and personal
 * page without copying them: `agents.toolRenderers`, `agents.slots`, `agents.components` and
 * `agents.preferenceSections` on the plugin's client entry. Each registration returns the function that removes it,
 * and the panel follows registrations made after it rendered.
 *
 * The registry is the module's own: the application registers once, at module load (its `client/plugins.ts`) or in a
 * client service provider's `boot`.
 */
import { useSyncExternalStore, type ComponentType } from 'react';

import type { ConversationAssociationSlot } from './chat/associations.js';
import type { AppUIMessage } from '../shared/online-agent.js';
import type { AIToolRendererProps } from './chat/tool-renderer.js';

type Listener = () => void;

/** A small observable map: registrations by key, a version that changes with every registration. */
class Store<V> {
  #entries = new Map<string, V>();
  #listeners = new Set<Listener>();
  #version = 0;

  readonly subscribe = (listener: Listener): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly version = (): number => this.#version;

  set(key: string, value: V): () => void {
    this.#entries.set(key, value);
    this.#changed();
    return () => {
      if (this.#entries.get(key) !== value) return;
      this.#entries.delete(key);
      this.#changed();
    };
  }

  get(key: string): V | undefined {
    return this.#entries.get(key);
  }

  has(key: string): boolean {
    return this.#entries.has(key);
  }

  values(): readonly V[] {
    return [...this.#entries.values()];
  }

  #changed(): void {
    this.#version += 1;
    for (const listener of this.#listeners) listener();
  }
}

function nonEmpty(what: string, value: unknown): string {
  if (typeof value !== 'string' || !value.trim())
    throw new Error(`${what} must be a non-empty string.`);
  return value.trim();
}

function component(what: string, value: unknown): void {
  const exotic =
    typeof value === 'object' && value !== null && '$$typeof' in value;
  if (typeof value !== 'function' && !exotic)
    throw new Error(`${what} must be a React component.`);
}

// --- Tool renderers ---------------------------------------------------------------------------------------------

/**
 * A tool's name as a person reads it: fixed text, a function called on every render (so it follows the language), or
 * a translation key, optionally with its namespace, translated in the current language.
 */
export type AgentToolLabel =
  string | (() => string) | { readonly key: string; readonly ns?: string };

/** The text of `label` in the current language (`t` from `useTranslation`); null when it gives none. */
export function resolveToolLabel(
  label: AgentToolLabel | undefined,
  t: (key: string, options?: { readonly ns?: string }) => string,
): string | null {
  let value: unknown;
  try {
    value =
      typeof label === 'function'
        ? label()
        : typeof label === 'object' && label
          ? t(label.key, label.ns ? { ns: label.ns } : undefined)
          : label;
  } catch {
    return null;
  }
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export interface AgentToolRendererRegistration {
  /** The SDK tool name the card renders (`tool-<name>` parts and dynamic tools of that name). */
  readonly name: string;
  /**
   * The tool's own card, shown in place of its calls, outside the reply's process group. Without one, the tool's calls
   * are steps of the process group, named by `label` and `summary`.
   */
  readonly component?: ComponentType<AIToolRendererProps>;
  /**
   * The tool's name as a person reads it ("Query orders"), wherever the panel names the tool: text, a function, or
   * `{ key, ns }` to translate, both following the current language.
   */
  readonly label?: AgentToolLabel;
  /**
   * One line about a call, from its input and (once it returned) its output: "ACME · this month". Without it the
   * step shows the tool's name, and opens to its input and output as formatted JSON.
   */
  readonly summary?: (input: unknown, output: unknown) => string | null;
}

/** What is registered for a tool: its card, or how its calls read as steps. */
export interface AgentToolRegistration {
  readonly component?: ComponentType<AIToolRendererProps>;
  readonly label?: AgentToolLabel;
  readonly summary?: (input: unknown, output: unknown) => string | null;
}

const toolRendererStore = new Store<AgentToolRegistration>();

export interface AgentToolRenderers {
  /**
   * Renders a tool's calls with `component`, or names them in the process with `label` and `summary`; a renderer given
   * through `AIToolRendererProvider` still wins.
   */
  add(registration: AgentToolRendererRegistration): () => void;
}

const toolRenderers: AgentToolRenderers = {
  add({ name, component: renderer, label, summary }) {
    const key = nonEmpty('A tool renderer name', name);
    if (renderer !== undefined) component(`Tool renderer "${key}"`, renderer);
    if (typeof label === 'string')
      nonEmpty(`The label of tool "${key}"`, label);
    else if (typeof label === 'object' && label !== null)
      nonEmpty(`The label key of tool "${key}"`, label.key);
    else if (label !== undefined && typeof label !== 'function')
      throw new Error(
        `The label of tool "${key}" must be text, a function or { key, ns }.`,
      );
    if (summary !== undefined && typeof summary !== 'function')
      throw new Error(`The summary of tool "${key}" must be a function.`);
    if (renderer === undefined && label === undefined && summary === undefined)
      throw new Error(`Tool "${key}" needs a component, a label or a summary.`);
    return toolRendererStore.set(key, {
      ...(renderer ? { component: renderer } : {}),
      ...(label
        ? { label: typeof label === 'string' ? label.trim() : label }
        : {}),
      ...(summary ? { summary } : {}),
    });
  },
};

function useToolRegistrations(): void {
  useSyncExternalStore(
    toolRendererStore.subscribe,
    toolRendererStore.version,
    toolRendererStore.version,
  );
}

/** The renderer registered for a tool, following registrations (`agents.toolRenderers.add`). */
export function useRegisteredToolRenderer(
  toolName: string,
): ComponentType<AIToolRendererProps> | undefined {
  useToolRegistrations();
  return toolRendererStore.get(toolName)?.component;
}

/** Every tool's registration by name, following registrations; for a view that looks up many tools at once. */
export function useRegisteredTools(): (
  toolName: string,
) => AgentToolRegistration | undefined {
  useToolRegistrations();
  return (toolName) => toolRendererStore.get(toolName);
}

// --- Slots ------------------------------------------------------------------------------------------------------

/** What each slot's components are given. */
export interface AgentSlotProps {
  /** Beside the composer's attach button: the conversation, null before its first message. */
  readonly composerActions: {
    readonly conversationId: string | null;
    readonly agentId: string | null;
    /** Puts text into the composer, never sending it. */
    readonly insertText: (text: string) => void;
  };
  /** Among a message's actions (copy, edit, regenerate). */
  readonly messageActions: {
    readonly conversationId: string;
    readonly message: Readonly<AppUIMessage>;
  };
  /**
   * Under an agent's reply once its turn has ended, above its actions: once per turn, on the turn's last message. A
   * registration with a `scope` shows only in conversations of that scope.
   */
  readonly messageFooter: {
    readonly conversationId: string;
    /** The reply; `metadata.executionId` identifies its turn. */
    readonly message: Readonly<AppUIMessage>;
  };
  /**
   * Under the empty state of a new conversation, before its first message. A registration with a `scope` takes the
   * place of the introduction instead, on a conversation opened in that scope (`openScopedChat`).
   */
  readonly emptyState: {
    readonly agentId: string | null;
    /** The conversation, null before it is created. */
    readonly conversationId: string | null;
    /** The business scope the conversation was opened in (`openScopedChat`), null for any other. */
    readonly scope: string | null;
    /** What the scoped conversation is about (`OpenScopedChatOptions.subject`), null when nothing was named. */
    readonly subject: string | null;
    /** Puts text into the composer, never sending it. */
    readonly insertText: (text: string) => void;
  };
}

export type AgentSlotName = keyof AgentSlotProps;

export interface AgentSlotRegistration<S extends AgentSlotName> {
  /** Unique within the slot; registering the same key again replaces it. */
  readonly key: string;
  readonly component: ComponentType<AgentSlotProps[S]>;
  /** Lower first; defaults to 0, ties in registration order. */
  readonly order?: number;
  /**
   * `emptyState` and `messageFooter` only: the business scope this component belongs to; it shows nowhere else. In
   * `emptyState` it replaces the panel's own introduction on an empty conversation opened in that scope, also when the
   * introduction is hidden (`hideEmptyIntro`). Left out, the component shows in every conversation.
   */
  readonly scope?: string;
}

export interface AgentSlot<S extends AgentSlotName> {
  add(registration: AgentSlotRegistration<S>): () => void;
}

export const AGENT_SLOT_NAMES: readonly AgentSlotName[] = [
  'composerActions',
  'messageActions',
  'messageFooter',
  'emptyState',
];

type AnySlotRegistration = AgentSlotRegistration<AgentSlotName> & {
  readonly sequence: number;
};

const slotStores: Record<AgentSlotName, Store<AnySlotRegistration>> = {
  composerActions: new Store(),
  messageActions: new Store(),
  messageFooter: new Store(),
  emptyState: new Store(),
};
let slotSequence = 0;

function slot<S extends AgentSlotName>(name: S): AgentSlot<S> {
  return {
    add(registration) {
      const key = nonEmpty(`A ${name} slot key`, registration.key);
      component(`Slot "${name}" component "${key}"`, registration.component);
      if (
        registration.order !== undefined &&
        !Number.isFinite(registration.order)
      )
        throw new Error(`Slot "${name}" order of "${key}" must be finite.`);
      if (registration.scope !== undefined) {
        if (name !== 'emptyState' && name !== 'messageFooter')
          throw new Error(
            `Only the emptyState and messageFooter slots take a scope ("${key}").`,
          );
        nonEmpty(
          `The scope of slot "${name}" component "${key}"`,
          registration.scope,
        );
      }
      slotSequence += 1;
      return slotStores[name].set(key, {
        ...(registration as unknown as AgentSlotRegistration<AgentSlotName>),
        key,
        ...(registration.scope !== undefined
          ? { scope: registration.scope.trim() }
          : {}),
        sequence: slotSequence,
      });
    },
  };
}

export interface AgentSlots {
  readonly composerActions: AgentSlot<'composerActions'>;
  readonly messageActions: AgentSlot<'messageActions'>;
  readonly messageFooter: AgentSlot<'messageFooter'>;
  readonly emptyState: AgentSlot<'emptyState'>;
}

const slots: AgentSlots = {
  composerActions: slot('composerActions'),
  messageActions: slot('messageActions'),
  messageFooter: slot('messageFooter'),
  emptyState: slot('emptyState'),
};

/** The components registered in a slot, in order, each with its key and its scope, if any. */
export function useAgentSlot<S extends AgentSlotName>(
  name: S,
): readonly {
  readonly key: string;
  readonly component: ComponentType<AgentSlotProps[S]>;
  readonly scope?: string;
}[] {
  const store = slotStores[name];
  useSyncExternalStore(store.subscribe, store.version, store.version);
  return store
    .values()
    .slice()
    .sort(
      (left, right) =>
        (left.order ?? 0) - (right.order ?? 0) ||
        left.sequence - right.sequence,
    )
    .map((entry) => ({
      key: entry.key,
      component: entry.component as unknown as ComponentType<AgentSlotProps[S]>,
      ...(entry.scope !== undefined ? { scope: entry.scope } : {}),
    }));
}

// --- Component replacement --------------------------------------------------------------------------------------

/**
 * The parts of the panel and the conversation page an application may replace, each given the props the plugin's own
 * component takes (`AgentReplaceableProps`) and the plugin's component as `Default`, to wrap rather than rewrite it.
 */
export type AgentComponentName =
  | 'MessageItem'
  | 'Composer'
  | 'ConversationListItem'
  | 'PanelHeader'
  | 'PanelHistoryHeader'
  | 'ToolCard'
  | 'ConfirmationCard';

export const AGENT_COMPONENT_NAMES: readonly AgentComponentName[] = [
  'MessageItem',
  'Composer',
  'ConversationListItem',
  'PanelHeader',
  'PanelHistoryHeader',
  'ToolCard',
  'ConfirmationCard',
];

/** A replacement: the plugin's props, plus `Default`, the plugin's own component. */
export type AgentComponentReplacement<P = Record<string, unknown>> =
  ComponentType<P & { readonly Default: ComponentType<P> }>;

const componentStore = new Store<AgentComponentReplacement>();

export interface AgentComponents {
  /** Renders `Component` wherever the plugin renders `name`; it receives the original props and `Default`. */
  replace<P = Record<string, unknown>>(
    name: AgentComponentName,
    Component: AgentComponentReplacement<P>,
  ): () => void;
}

const components: AgentComponents = {
  replace(name, Component) {
    if (!(AGENT_COMPONENT_NAMES as readonly string[]).includes(name))
      throw new Error(
        `"${String(name)}" is not a replaceable agents component (${AGENT_COMPONENT_NAMES.join(', ')}).`,
      );
    component(`The replacement of "${name}"`, Component);
    return componentStore.set(
      name,
      Component as unknown as AgentComponentReplacement,
    );
  },
};

/** The replacement registered for `name`, or null for the plugin's own. */
export function useAgentComponentReplacement(
  name: AgentComponentName,
): AgentComponentReplacement | null {
  useSyncExternalStore(
    componentStore.subscribe,
    componentStore.version,
    componentStore.version,
  );
  return componentStore.get(name) ?? null;
}

// --- Personal preference sections -------------------------------------------------------------------------------

export interface AgentPreferenceSectionRegistration {
  /** Unique; registering the same key again replaces it. */
  readonly key: string;
  readonly component: ComponentType;
  /**
   * Lower first; defaults to 1000, after the plugin's own: the preferences card (default agent, reasoning effort and
   * runner preference) at 0, the runtimes the person added at 200 and their usage at 300. At the same order the plugin's
   * own come first, then registrations in the order they were made.
   */
  readonly order?: number;
}

const sectionStore = new Store<
  AgentPreferenceSectionRegistration & { readonly sequence: number }
>();
let sectionSequence = 0;

export interface AgentPreferenceSections {
  /** Adds a section to Personal settings › Agent, such as a computer the person connected. */
  add(registration: AgentPreferenceSectionRegistration): () => void;
}

const preferenceSections: AgentPreferenceSections = {
  add(registration) {
    const key = nonEmpty('A preference section key', registration.key);
    component(`Preference section "${key}"`, registration.component);
    sectionSequence += 1;
    return sectionStore.set(key, {
      ...registration,
      key,
      sequence: sectionSequence,
    });
  },
};

/** The registered personal sections, in order. */
export function usePreferenceSections(): readonly AgentPreferenceSectionRegistration[] {
  useSyncExternalStore(
    sectionStore.subscribe,
    sectionStore.version,
    sectionStore.version,
  );
  return sectionStore
    .values()
    .slice()
    .sort(
      (left, right) =>
        (left.order ?? 1000) - (right.order ?? 1000) ||
        left.sequence - right.sequence,
    );
}

// --- The public surface -----------------------------------------------------------------------------------------

export interface AgentAssociations {
  registerKind(kind: string, options: ConversationAssociationSlot): () => void;
}

const associationStore = new Store<ConversationAssociationSlot>();

export function useAssociationKinds(): (
  kind: string,
) => ConversationAssociationSlot | undefined {
  useSyncExternalStore(
    associationStore.subscribe,
    associationStore.version,
    associationStore.version,
  );
  return (kind) => associationStore.get(kind);
}

const associations: AgentAssociations = {
  registerKind(kind, options) {
    return associationStore.set(nonEmpty('An association kind', kind), {
      ...options,
    });
  },
};

export interface AgentsUi {
  readonly associations: AgentAssociations;
  readonly toolRenderers: AgentToolRenderers;
  readonly slots: AgentSlots;
  readonly components: AgentComponents;
  readonly preferenceSections: AgentPreferenceSections;
}

export const agentsUi: AgentsUi = Object.freeze({
  associations,
  toolRenderers,
  slots,
  components,
  preferenceSections,
});
