import type { ComponentProps, ReactElement } from 'react';
import { cn } from 'cn';

import { Badge } from './ui/badge.js';

/** The Default template's status tones, read from the same semantic variables, plus `danger` for failures. */
const tones = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-primary/8 text-primary dark:bg-primary/15',
  warning: 'bg-(--status-warning-background) text-(--status-warning)',
  success: 'bg-(--status-success-background) text-(--status-success)',
  danger: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
};

export type StatusTone = keyof typeof tones;

/** A quiet semantic status label: a light ground and coloured text, never colour alone. */
export function StatusBadge({
  tone = 'neutral',
  className,
  ...props
}: Omit<ComponentProps<typeof Badge>, 'variant'> & {
  readonly tone?: StatusTone;
}): ReactElement {
  return (
    <Badge
      {...props}
      data-tone={tone}
      variant='secondary'
      className={cn(tones[tone], className)}
    />
  );
}
