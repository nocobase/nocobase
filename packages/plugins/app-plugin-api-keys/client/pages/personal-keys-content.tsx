import { type ReactElement, type ReactNode } from 'react';

/** A cell that names its column on a phone, where the header row is hidden. */
export function KeyListCell({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div role='cell' className='flex min-w-0 items-center gap-2'>
      <span className='w-20 shrink-0 text-xs text-muted-foreground md:hidden'>
        {label}
      </span>
      {children}
    </div>
  );
}
