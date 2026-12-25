/**
 * The scroller of a center list. Its scrollbar floats over the right edge instead of taking width beside the rows, so
 * their dividers and backgrounds reach the pane's border on every system; it fades in while the pointer is over the
 * list or the list scrolls.
 */
import { ScrollArea } from '@base-ui/react/scroll-area';
import { cn } from 'cn';
import type { ReactElement, ReactNode, Ref, UIEventHandler } from 'react';

export function ListScrollArea({
  viewportRef,
  onScroll,
  className,
  children,
}: {
  /** The element that scrolls. */
  readonly viewportRef: Ref<HTMLDivElement>;
  readonly onScroll?: UIEventHandler<HTMLDivElement>;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <ScrollArea.Root
      className={cn('relative min-h-0 flex-1 overflow-hidden', className)}
    >
      {/* Tab moves from row to row, which scrolls the list, so the scroller is no stop of its own. */}
      <ScrollArea.Viewport
        ref={viewportRef}
        onScroll={onScroll}
        tabIndex={-1}
        className='peer no-scrollbar size-full overscroll-contain outline-none'
        data-slot='approval-list'
      >
        {/* Base UI lets the content grow to its longest line; the rows cut theirs short instead. */}
        <ScrollArea.Content style={{ minWidth: 0 }}>
          {children}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      {/* `peer-data-scrolling`: J and K scroll by script, which Base UI does not count as scrolling; the application's
          scrollbar script marks the scroller then. */}
      <ScrollArea.Scrollbar
        orientation='vertical'
        className='pointer-events-none absolute top-1 right-0.5 bottom-1 z-20 flex w-1.5 justify-center rounded-full opacity-0 transition-opacity duration-200 select-none peer-data-scrolling:opacity-100 data-hovering:pointer-events-auto data-hovering:opacity-100 data-scrolling:pointer-events-auto data-scrolling:opacity-100'
        data-slot='approval-list-scrollbar'
      >
        <ScrollArea.Thumb className='w-full rounded-full bg-muted-foreground/25 hover:bg-muted-foreground/40' />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  );
}
