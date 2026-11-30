import type { ComponentProps, ReactElement } from 'react';

import { cn } from 'cn';

export type PageContainerProps = ComponentProps<'section'>;

/**
 * The frame of a page: the full width, the responsive padding, and the spacing between its sections.
 *
 * A page renders one. Content that renders inside another page — an inline child route, a tab panel — already sits in
 * that page's container and adds none of its own, while a covering `RouteChildPage` is a surface of its own and
 * places one inside it.
 *
 * Its own plain surface covers the application shell's decorative brand watermark and tint, so the AI settings pages
 * show their header without the ornament.
 */
export function PageContainer({
  className,
  ...props
}: PageContainerProps): ReactElement {
  return (
    <section
      // Tighter on phones, so the first screen reaches the page's content (mobile.md M1.1).
      className={cn(
        'relative min-h-full w-full space-y-4 bg-background p-4 sm:space-y-6 sm:p-6 md:p-8',
        className,
      )}
      {...props}
    />
  );
}
