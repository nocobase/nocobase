import { cn } from 'cn';
import {
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactElement,
} from 'react';

/** The height of a bar fixed to the bottom of the screen, which the application's toasts keep above. */
const HEIGHT_VARIABLE = '--app-bottom-bar-height';

/** A phone's action bar at the bottom of the screen. A toast shows above it, so its buttons stay in reach. */
export function BottomBar({
  className,
  ...props
}: ComponentProps<'div'>): ReactElement {
  const ref = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const { style } = document.documentElement;
    const publish = (): void =>
      style.setProperty(HEIGHT_VARIABLE, `${bar.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(bar, { box: 'border-box' });
    return () => {
      observer.disconnect();
      style.removeProperty(HEIGHT_VARIABLE);
    };
  }, []);
  return (
    <div
      ref={ref}
      className={cn(
        'fixed inset-x-0 bottom-0 z-20 border-t bg-background p-3',
        className,
      )}
      {...props}
    />
  );
}
