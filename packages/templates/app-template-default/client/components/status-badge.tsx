import type { ComponentProps, ReactElement } from 'react';
import { cn } from 'cn';
import { Badge } from '#components/ui/badge';

const tones = {
  neutral: 'bg-muted text-muted-foreground',
  info: 'bg-primary/8 text-primary dark:bg-primary/15',
  warning: 'bg-(--status-warning-background) text-(--status-warning)',
  success: 'bg-(--status-success-background) text-(--status-success)',
};

/**
 * Quiet semantic status labels, a light ground and coloured text without an outline; reserve solid primary fills for
 * actions. Every badge has one compact size (`client/styles.css`); `size='sm'` is still accepted and draws the same.
 */
export function StatusBadge({
  tone = 'neutral',
  size,
  className,
  ...props
}: Omit<ComponentProps<typeof Badge>, 'variant'> & {
  readonly tone?: keyof typeof tones;
  readonly size?: 'sm';
}): ReactElement {
  return (
    <Badge
      {...props}
      data-size={size}
      variant='secondary'
      className={cn(tones[tone], className)}
    />
  );
}
