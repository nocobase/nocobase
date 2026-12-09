import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

export interface IntegrationsPageCardProps {
  /** The mark in the square at its start, such as an integration's logo at `size-5`. */
  readonly icon: ReactNode;
  readonly title: ReactNode;
  /** At the top right, beside the title: an integration's purpose tags, or a state. */
  readonly aside?: ReactNode;
  /** Dashed, as an integration not connected yet is drawn. */
  readonly dashed?: boolean;
  /** Its lines, and a full-width button with `mt-auto` at its foot. */
  readonly children?: ReactNode;
}

/**
 * One card on the Connections page, as every connection's is drawn: a mark, a title and what stands beside it, then its
 * lines. It renders an `<li>`, for the page's list. An application draws the cards it adds to a group with it, so they
 * read like the connections around them.
 */
export function IntegrationsPageCard({
  icon,
  title,
  aside,
  dashed = false,
  children,
}: IntegrationsPageCardProps): ReactElement {
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-4 text-card-foreground',
        dashed && 'border-dashed',
      )}
    >
      <div className='flex items-start gap-3'>
        <span
          aria-hidden
          className='flex size-9 shrink-0 items-center justify-center rounded-md border bg-background text-sm font-medium text-foreground'
        >
          {icon}
        </span>
        <span className='flex min-h-9 min-w-0 flex-1 items-center'>
          <span className='max-w-full truncate font-medium'>{title}</span>
        </span>
        {aside}
      </div>
      {children}
    </li>
  );
}
