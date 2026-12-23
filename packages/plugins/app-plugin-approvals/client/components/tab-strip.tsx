import { cn } from 'cn';
import {
  useLayoutEffect,
  useRef,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Badge } from '#components/ui/badge';

/**
 * Holds a row of tabs that may be wider than a phone: the row scrolls inside its own width and brings the selected tab
 * into view. It scrolls sideways only, so the page keeps the position a list was returned to.
 */
export function TabStrip({
  value,
  revision,
  children,
}: {
  /** The selected tab. */
  readonly value: string;
  /** What else changes the tabs' widths, such as their counts. */
  readonly revision?: unknown;
  readonly children: ReactNode;
}): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const strip = ref.current;
    const tab = strip?.querySelector('[role="tab"][aria-selected="true"]');
    if (!strip || !tab) return;
    const frame = strip.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    if (box.left < frame.left) strip.scrollLeft -= frame.left - box.left;
    else if (box.right > frame.right)
      strip.scrollLeft += box.right - frame.right;
  }, [value, revision]);
  return (
    <div ref={ref} className='-mx-1 max-w-full overflow-x-auto px-1'>
      {children}
    </div>
  );
}

/** The count beside a tab's name; 0 shows nothing. */
export function TabCount({
  count,
  attention = false,
  className,
}: {
  readonly count: number | undefined;
  /** Draws the count as something waiting on the viewer. */
  readonly attention?: boolean;
  readonly className?: string;
}): ReactElement | null {
  return count ? (
    <Badge
      variant={attention ? 'destructive' : 'secondary'}
      className={cn('h-5 min-w-5 px-1.5 tabular-nums', className)}
    >
      {count}
    </Badge>
  ) : null;
}
