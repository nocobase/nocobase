import type { ReactElement, ReactNode } from 'react';

/** Settings side by side, stacked on a phone. */
export function Pair({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='grid items-start gap-5 md:grid-cols-2'>{children}</div>
  );
}

export function Messages({
  id,
  hint,
  problem,
}: {
  readonly id: string;
  readonly hint?: string;
  readonly problem?: string;
}): ReactElement {
  return (
    <>
      {problem ? (
        <p
          id={`${id}-problem`}
          role='alert'
          className='text-sm text-destructive'
        >
          {problem}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className='text-sm text-muted-foreground'>
          {hint}
        </p>
      ) : null}
    </>
  );
}
