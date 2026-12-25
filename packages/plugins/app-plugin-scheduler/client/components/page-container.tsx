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
      // Tighter on phones, so the first screen reaches the page's content (ui-rules.md M1.1).
      className={cn(
        'w-full space-y-4 p-4 sm:space-y-6 sm:p-6 md:p-8',
        className,
      )}
      {...props}
    />
  );
}
