/**
 * How the designer draws a step (ui.md 5.5): a coloured chip per node type, and people as initials with their names.
 */
import { useApprovalSlots } from '../../extensions/slots.js';
import { cn } from 'cn';
import {
  ClipboardCheck,
  GitBranch,
  Play,
  Send,
  Stamp,
  type LucideIcon,
} from 'lucide-react';
import type { ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import type { ApprovalUserRef } from '../../../shared/views.js';

export type StepType = 'start' | 'approve' | 'handle' | 'branch' | 'cc';

const TYPES: Readonly<Record<StepType, { icon: LucideIcon; tone: string }>> = {
  start: { icon: Play, tone: 'bg-foreground text-background' },
  approve: { icon: Stamp, tone: 'bg-accent text-accent-foreground' },
  handle: {
    icon: ClipboardCheck,
    tone: 'bg-(--status-success-background) text-(--status-success)',
  },
  branch: {
    icon: GitBranch,
    tone: 'bg-chart-3/10 text-chart-3',
  },
  cc: { icon: Send, tone: 'bg-muted text-muted-foreground' },
};

/** The step icon and colour, with an optional type label for panel headings. */
export function TypeChip({
  type,
  size = 'md',
  className,
  label,
}: {
  type: string;
  size?: 'sm' | 'md';
  className?: string;
  label?: string;
}): ReactElement {
  const plugin = useApprovalSlots().nodeTypes.find(
    (item) => item.type === type,
  );
  const { icon: Icon, tone } = Object.hasOwn(TYPES, type)
    ? TYPES[type as StepType]
    : {
        icon: plugin?.icon ?? ClipboardCheck,
        tone: plugin?.tone ?? 'bg-accent text-accent-foreground',
      };
  if (label)
    return (
      <Badge
        variant='secondary'
        data-type={type}
        className={cn(tone, className)}
      >
        <Icon aria-hidden data-icon='inline-start' />
        {plugin?.name ?? label}
      </Badge>
    );
  return (
    <span
      aria-hidden
      data-type={type}
      className={cn(
        'grid shrink-0 place-items-center',
        size === 'sm' ? 'size-5 rounded-sm' : 'size-6 rounded-md',
        tone,
        className,
      )}
    >
      <Icon className={size === 'sm' ? 'size-3' : 'size-3.5'} />
    </span>
  );
}

const initial = (person: ApprovalUserRef): string =>
  Array.from(person.nickname.trim())[0]?.toUpperCase() ?? '?';

/** Up to `max` people as overlapping initials. */
export function Avatars({
  people,
  max = 3,
  className,
}: {
  people: readonly ApprovalUserRef[];
  max?: number;
  className?: string;
}): ReactElement | null {
  if (people.length === 0) return null;
  return (
    <span aria-hidden className={cn('flex shrink-0', className)}>
      {people.slice(0, max).map((person, index) => (
        <span
          key={person.id}
          className={cn(
            'grid size-6 place-items-center rounded-full border-2 border-card bg-muted text-xs font-medium text-foreground',
            index > 0 && '-ml-1.5',
          )}
        >
          {initial(person)}
        </span>
      ))}
    </span>
  );
}

/** One person's initial, for the chips of chosen people. */
export function Avatar({
  person,
  className,
}: {
  person: ApprovalUserRef;
  className?: string;
}): ReactElement {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-5 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-medium',
        className,
      )}
    >
      {initial(person)}
    </span>
  );
}
