import type { ComponentProps, ReactElement, ReactNode } from 'react';

import { cn } from 'cn';

import { TONE_CLASS, type Tone } from './ag-tag-tones.js';
import { Badge } from './ui/badge.js';

export type { Tone } from './ag-tag-tones.js';

/** A status or label `Badge` in the tint of its tone; a status adds a leading dot. */
export function AgTag({
  tone,
  dot = false,
  children,
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'children'> & {
  readonly tone: Tone;
  readonly dot?: boolean;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Badge
      variant='outline'
      data-tone={tone}
      className={cn(TONE_CLASS[tone], className)}
      {...props}
    >
      {dot ? (
        <span
          aria-hidden='true'
          className='size-1.5 shrink-0 rounded-full bg-current'
        />
      ) : null}
      {children}
    </Badge>
  );
}
