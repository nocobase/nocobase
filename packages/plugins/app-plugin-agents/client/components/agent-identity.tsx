/**
 * The parts of the agent picker (`agent-picker.tsx`) that name an agent, in its words (`agent-picker-labels.ts`): its tags, its availability dot and why it cannot answer, and `AgentIdentity`, the avatar, dot and name on
 * their own for a picker that lists agents among other things.
 */
import type { ComponentProps, ReactElement } from 'react';

import { AgentAvatar } from './agent-avatar.js';
import type {
  ChatAgent,
  ChatAvailability,
} from '../../shared/conversations.js';
import {
  availabilityText,
  labelsOf,
  type AgentPickerLabels,
} from './agent-picker-labels.js';
import { Badge } from './ui/badge.js';
import { cn } from 'cn';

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
