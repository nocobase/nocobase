import { cn } from 'cn';
import type { ComponentProps, ReactElement } from 'react';

export type PageContainerProps = ComponentProps<'section'>;

/** The frame of the page: the full width, the responsive padding and the spacing between its sections. */
export function PageContainer({
  className,
  ...props
}: PageContainerProps): ReactElement {
  return (
    <section
      className={cn('w-full space-y-6 p-4 sm:p-6 md:p-8', className)}
      {...props}
    />
  );
}
