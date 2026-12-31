import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

export type BadgeTone =
  'success' | 'danger' | 'warning' | 'info' | 'muted' | 'business';

const TONES: Readonly<Record<BadgeTone, string>> = {
  success:
    'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  danger: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
  warning:
    'bg-amber-500/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  info: 'bg-sky-500/10 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
  business:
    'bg-indigo-500/10 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
  muted: 'bg-muted text-muted-foreground',
};

/** A small coloured label for a state, a type or a source; `dot` marks a live state. */
export function StatusBadge({
  tone,
  dot = false,
  children,
  className,
  title,
}: {
  readonly tone: BadgeTone;
  readonly dot?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
  readonly title?: string;
}): ReactElement {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      {dot ? (
        <span aria-hidden className='size-1.5 rounded-full bg-current' />
      ) : null}
      {children}
    </span>
  );
}
