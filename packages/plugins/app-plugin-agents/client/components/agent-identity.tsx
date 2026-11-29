/**
 * The parts of the agent picker (`agent-picker.tsx`) that name an agent: its words (`AgentPickerLabels`, English by
 * default), its tags, its availability dot and why it cannot answer, and `AgentIdentity`, the avatar, dot and name on
 * their own for a picker that lists agents among other things.
 */
import type { ComponentProps, ReactElement } from 'react';

import { AgentAvatar } from './agent-avatar.js';
import type {
  ChatAgent,
  ChatAvailability,
  OfflineReason,
} from '../../shared/conversations.js';
import { Badge } from './ui/badge.js';
import { cn } from 'cn';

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

export type AgentTagTone = 'grey' | 'blue' | 'violet' | 'amber';

const TONE: Readonly<Record<AgentTagTone, string>> = {
  grey: 'bg-muted text-muted-foreground',
  blue: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  violet: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

/** A small rounded tag in a tint of its hue. */
export function AgentTag({
  tone,
  className,
  ...props
}: ComponentProps<'span'> & { readonly tone: AgentTagTone }): ReactElement {
  return (
    <Badge
      data-size='sm'
      variant='secondary'
      data-tone={tone}
      className={cn('font-normal', TONE[tone], className)}
      {...props}
    />
  );
}

export interface AvailabilityDotProps {
  readonly availability: ChatAvailability;
  readonly className?: string;
  readonly labels?: Partial<AgentPickerLabels>;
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

/** A green or grey dot with its meaning for screen readers. */
export function AvailabilityDot({
  availability,
  className,
  labels,
}: AvailabilityDotProps): ReactElement {
  const label = availabilityText(availability, labelsOf(labels));
  return (
    <span
      role='img'
      aria-label={label}
      title={label}
      data-online={availability.online ? 'true' : 'false'}
      className={cn(
        'inline-block size-2 shrink-0 rounded-full',
        availability.online ? 'bg-green-500' : 'bg-muted-foreground/40',
        className,
      )}
    />
  );
}

/** An agent's tags: the viewer's default or the system default, and one only personal runners have. */
export function AgentTags({
  agent,
  labels,
}: {
  readonly agent: ChatAgent;
  readonly labels?: Partial<AgentPickerLabels>;
}): ReactElement {
  const words = labelsOf(labels);
  return (
    <>
      {agent.isMyDefault ? (
        <AgentTag tone='blue'>{words.myDefault}</AgentTag>
      ) : agent.isSystemDefault ? (
        <AgentTag tone='grey'>{words.systemDefault}</AgentTag>
      ) : null}
      {agent.personalOnly ? (
        <AgentTag tone='violet'>{words.personal}</AgentTag>
      ) : null}
    </>
  );
}

export interface AgentIdentityProps {
  /** The name the avatar is drawn from; null draws a generic avatar. */
  readonly name: string | null;
  /** The text shown; `name` by default. */
  readonly label?: string;
  /** Its availability, as a dot on the avatar's corner; none when unknown. */
  readonly availability?: ChatAvailability | null;
  readonly labels?: Partial<AgentPickerLabels>;
  readonly className?: string;
  readonly nameClassName?: string;
  /** The ring that cuts the dot out of the avatar, in the colour of what is behind it. */
  readonly ringClassName?: string;
}

/** An agent as one row: its avatar with the availability dot on the corner, then its name. */
export function AgentIdentity({
  name,
  label,
  availability,
  labels,
  className,
  nameClassName,
  ringClassName = 'ring-background',
}: AgentIdentityProps): ReactElement {
  const text = label ?? name ?? '';
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-1.5', className)}>
      <span className='relative inline-flex shrink-0'>
        <AgentAvatar name={name} size='xs' />
        {availability ? (
          <AvailabilityDot
            availability={availability}
            {...(labels ? { labels } : {})}
            className={cn(
              'absolute -right-0.5 -bottom-0.5 ring-2',
              ringClassName,
            )}
          />
        ) : null}
      </span>
      <span className={cn('truncate', nameClassName)} title={text}>
        {text}
      </span>
    </span>
  );
}
