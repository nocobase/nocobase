import { cn } from 'cn';
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import {
  createOverlayScope,
  OverlayScopeContext,
  type OverlayScope,
} from './overlay-scope-context.js';

export interface OverlayScopeProviderProps {
  readonly children?: ReactNode;
  /**
   * Whether drawers and dialogs opened from now on keep to the region; without it they cover the page as usual, such
   * as where the region is too narrow. A panel already open stays where it opened, with what the viewer entered.
   */
  readonly enabled?: boolean;
  /** Classes of the region. While `enabled` it needs a bounded height, because its content scrolls inside it. */
  readonly className?: string;
  /** Where focus goes when a panel closes and the element that opened it is gone. */
  readonly returnFocus?: () => HTMLElement | null | undefined;
}

/**
 * A region whose `RouteDrawer` and `RouteDialog` cover only the region, so what the page shows beside it stays visible
 * and usable while a panel is open. It applies to panels the plugin opens itself: a route that declares a
 * `presentation` has its panel opened by the application, over the page.
 */
export function OverlayScopeProvider({
  children,
  enabled = true,
  className,
  returnFocus,
}: OverlayScopeProviderProps): ReactElement {
  const contentRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<OverlayScope | null>(null);
  // Created once: the effect runs again when React shows a page it had only hidden, whose open panels must stay.
  useLayoutEffect(() => {
    const content = contentRef.current!;
    const container = containerRef.current!;
    setScope(
      (current) => current ?? createOverlayScope(content, container, setOpen),
    );
  }, []);
  const value = useMemo(
    () => scope && { ...scope, returnFocus },
    [scope, returnFocus],
  );
  // The region keeps its shape until the panels in it close, whatever `enabled` became meanwhile.
  const active = enabled || open;
  return (
    <div
      data-slot='overlay-scope'
      className={cn('min-w-0', active && 'relative overflow-hidden', className)}
    >
      <div
        ref={contentRef}
        className={cn('min-w-0', active && 'h-full overflow-y-auto')}
      >
        {/* A panel opened by address renders with the page, so the page waits for the place it mounts at. */}
        {value ? (
          <OverlayScopeContext.Provider value={active ? value : null}>
            {children}
          </OverlayScopeContext.Provider>
        ) : null}
      </div>
      <div ref={containerRef} />
    </div>
  );
}
