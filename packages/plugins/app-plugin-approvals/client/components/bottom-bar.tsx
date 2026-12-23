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
  // Measured on every render, because the buttons and the reasons above them decide the height.
  useLayoutEffect(() => {
    document.documentElement.style.setProperty(
      HEIGHT_VARIABLE,
      `${ref.current?.offsetHeight ?? 0}px`,
    );
  });
  useLayoutEffect(
    () => () => {
      document.documentElement.style.removeProperty(HEIGHT_VARIABLE);
    },
    [],
  );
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
