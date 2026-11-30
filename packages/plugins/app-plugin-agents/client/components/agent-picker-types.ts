/** What the agent picker (`agent-picker.tsx`) is given: its props and the shapes they take. */
import type { ReactElement } from 'react';

import type {
  ChatAgent,
  ChatAvailability,
} from '../../shared/conversations.js';
import type { ModelRef, ModelService } from '../../shared/models.js';
import type { AgentPickerLabels } from './agent-picker-labels.js';

/** What the trigger shows when it is not simply the chosen agent, such as a conversation whose agent is gone. */
export interface AgentPickerShown {
  readonly name: string | null;
  readonly availability?: ChatAvailability | null;
  /** The system default answers in place of the conversation's own agent. */
  readonly temporary?: boolean;
}

/** A choice of no agent at the top of the menu, checked while `value` is null. */
export interface AgentPickerNoneOption {
  readonly label: string;
  readonly onSelect: () => void;
}

/**
 * `field` looks like a form's select: as wide as its container, the chosen agent and its availability, no tags.
 * `toolbar` is sized for a composer's toolbar, which is an `@container`: model names stay complete and may wrap; Runner names keep a generous truncation limit.
 */
export type AgentPickerAppearance = 'field' | 'toolbar';

/** Offers chat models alongside Runner agents; catalog loading and online-agent filtering belong to the caller. */
export interface AgentPickerModels {
  readonly services: readonly ModelService[];
  readonly value: ModelRef | null;
  readonly onSelect: (model: ModelRef) => void;
  /** Optional inline controls for the selected model. Non-null controls keep its row open on selection. */
  readonly renderSettings?: (model: ModelRef) => ReactElement | null;
  /** A compact, accessible summary beside the selected model's name, even while the menu is closed. */
  readonly summary?: () => { text: string; label: string } | null;
  /** Blocks only model choices, never the Runner choices. */
  readonly disabled?: boolean;
}

export interface AgentPickerProps {
  /** Every agent the viewer may pick; Runner agents only when `models` is provided. */
  readonly agents: readonly ChatAgent[];
  /** The chosen agent's id; it gets a check mark unless `bound`. */
  readonly value: string | null;
  readonly onSelect: (agentId: string) => void;
  /** Opts into model-aware choices. Pass Runner agents only in `agents`; omit to keep legacy agent-only behavior. */
  readonly models?: AgentPickerModels;
  /** `field` (the default) for forms and settings, `toolbar` for a composer. */
  readonly appearance?: AgentPickerAppearance;
  /** The trigger's content; the chosen agent by default. */
  readonly shown?: AgentPickerShown;
  /** An existing conversation: picking another agent starts a new conversation, so nothing is checked. */
  readonly bound?: boolean;
  /** Show what picking means under the menu (`boundHint` or `modeHint`); by default only in a `toolbar`. */
  readonly showHint?: boolean;
  /** How an agent is named, such as in the viewer's language; `agent.name` by default. */
  readonly agentName?: (agent: ChatAgent) => string | null;
  readonly labels?: Partial<AgentPickerLabels>;
  /** Offers choosing no agent, such as "System default" for a person's own default. */
  readonly noneOption?: AgentPickerNoneOption;
  /** A `field`'s trigger while nothing is chosen; `labels.placeholder` by default. */
  readonly placeholder?: string;
  /** The trigger's id, for a form label. */
  readonly id?: string;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly align?: 'start' | 'center' | 'end';
  readonly 'data-testid'?: string;
}
