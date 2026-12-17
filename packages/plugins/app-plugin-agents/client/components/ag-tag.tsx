import type { ComponentProps, ReactElement, ReactNode } from 'react';

import { cn } from 'cn';

import { TONE_CLASS, type Tone } from './ag-tag-tones.js';
import { Badge } from './ui/badge.js';

export type { Tone } from './ag-tag-tones.js';

/** The standard `Badge` in a light tint of its hue; a status adds a leading dot. */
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
      variant='secondary'
      data-tone={tone}
      className={cn(
        '[&_svg]:size-3 [&_svg]:shrink-0',
        TONE_CLASS[tone],
        className,
      )}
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
