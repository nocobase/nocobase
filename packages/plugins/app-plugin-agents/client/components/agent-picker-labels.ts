/** The words of the agent picker (`agent-picker.tsx`), English by default, and what an agent's availability reads as. */
import type {
  ChatAvailability,
  OfflineReason,
} from '../../shared/conversations.js';

export interface AgentPickerLabels {
  /** A `toolbar` trigger's accessible name; `{name}` is the agent shown with its availability (`withStatus`). */
  readonly switch: string;
  /** A `field` trigger's accessible name, such as the field's label and the agent: `{name}` as in `switch`. */
  readonly field: string;
  /** The agent and its availability in a trigger's accessible name: `{name}`, `{status}`. */
  readonly withStatus: string;
  /** The menu's heading while choosing who a new conversation goes to. */
  readonly chooseFor: string;
  /** The menu's heading when picking starts a new conversation (`bound`). */
  readonly startWith: string;
  /** Under the menu, when the conversation stays with its agent (`bound`). */
  readonly boundHint: string;
  /** Under the menu otherwise: where answers run. */
  readonly modeHint: string;
  readonly models: string;
  readonly runnerAgents: string;
  /** The trigger while no offered model or Runner agent is selected (including catalog loading). */
  readonly modelPlaceholder: string;
  /** A chosen model's accessible name; `{name}` and `{service}` identify the offered pair. */
  readonly modelSwitch: string;
  readonly modelHint: string;
  readonly mixedHint: string;
  readonly search: string;
  readonly noResults: string;
  readonly empty: string;
  /** Shown in place of a name when there is no agent. */
  readonly none: string;
  /** A `field`'s chosen agent the list does not hold, such as one the viewer may not see. */
  readonly unknown: string;
  /** A `field`'s trigger while nothing is chosen. */
  readonly placeholder: string;
  readonly myDefault: string;
  readonly systemDefault: string;
  /** An agent only personal runners have. */
  readonly personal: string;
  /** A conversation answered by the system default in place of its own agent. */
  readonly temporary: string;
  readonly availability: Readonly<Record<'online' | OfflineReason, string>>;
}

const defaultAgentPickerLabels: AgentPickerLabels = {
  switch: 'Chatting with {name}; choose another agent',
  field: 'Agent: {name}',
  withStatus: '{name}, {status}',
  chooseFor: 'Chat with',
  startWith: 'Start a new conversation with',
  boundHint:
    'A conversation stays with its agent; choosing another starts a new conversation.',
  modeHint:
    'Lists the enabled agents and says why one cannot answer you now. Answers run on a runner: the first reply waits for one to take it, usually a few seconds.',
  models: 'Models',
  runnerAgents: 'Agents',
  modelPlaceholder: 'Choose a model',
  modelSwitch: 'Chatting with {name} ({service}); choose a model or agent',
  modelHint: 'Choose an online model to chat with.',
  mixedHint: 'Choose an online model or an Agent on a runner to chat with.',
  search: 'Search models or agents…',
  noResults: 'No matches found',
  empty: 'No agent you may chat with',
  none: 'No agent',
  unknown: 'Unknown agent',
  placeholder: 'Choose an agent',
  myDefault: 'My default',
  systemDefault: 'System default',
  personal: 'Personal runners only',
  temporary: 'Temporary',
  availability: {
    online: 'Online',
    agentMissing: 'Deleted',
    agentArchived: 'Not enabled',
    forbidden: 'Not available to you',
    noModel: 'Configure a chat model first',
    noRunner: 'No runner online, cannot be chosen',
    othersPersonal: "Only others' personal runners have it",
  },
};

export function labelsOf(
  labels?: Partial<AgentPickerLabels>,
): AgentPickerLabels {
  return labels
    ? { ...defaultAgentPickerLabels, ...labels }
    : defaultAgentPickerLabels;
}

/** What an availability means in words, such as "Online" or "No runner online". */
export function availabilityText(
  availability: ChatAvailability,
  words: AgentPickerLabels,
): string {
  return availability.online
    ? words.availability.online
    : words.availability[availability.reason ?? 'noRunner'];
}
