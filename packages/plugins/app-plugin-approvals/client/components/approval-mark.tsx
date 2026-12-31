import { cn } from 'cn';
import { createElement, type ReactElement } from 'react';

import { approvalIcon } from '#lib/approval-icons';

/** The approval's mark: its icon when it is one of the bundled ones, otherwise its first letter, on a tinted square. */
export function ApprovalMark({
  name,
  icon,
  size = 'md',
}: {
  name: string;
  icon?: string;
  size?: 'sm' | 'md' | 'lg';
}): ReactElement {
  const Icon = approvalIcon(icon);
  return (
    <span
      aria-hidden
      data-icon={Icon ? icon : undefined}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md bg-accent font-semibold text-accent-foreground',
        size === 'lg'
          ? 'size-12 rounded-lg text-lg'
          : size === 'sm'
            ? 'size-6 text-xs'
            : 'size-9 text-sm',
      )}
    >
      {Icon
        ? createElement(Icon, {
            className:
              size === 'lg' ? 'size-6' : size === 'sm' ? 'size-3.5' : 'size-5',
          })
        : (Array.from(name.trim())[0] ?? '—')}
    </span>
  );
}
