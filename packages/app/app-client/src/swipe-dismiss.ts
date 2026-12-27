import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Context,
  type Ref,
  type RefCallback,
  type RefObject,
} from 'react';

/** The edge a panel slides in from, which is the direction a finger drags it out again. */
export type SwipeDismissSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * The root actions of the enclosing drawer. A copied `Sheet` provides the `actionsRef` that `useOverlayBackDismiss`
 * returns, so a drag asks to close exactly as Back does: through the root's own `onOpenChange`.
 */
export const OverlayActionsContext: Context<RefObject<{
  close(): void;
} | null> | null> = createContext<RefObject<{ close(): void } | null> | null>(
  null,
);

export interface SwipeDismissOptions {
  /** The edge the panel is docked to. `undefined`, for a centered dialog, and `'top'` leave the panel undraggable. */
  readonly side: SwipeDismissSide | undefined;
  /**
   * Asks to close, through the same path as the close button. It may refuse or ask first: a panel that is still open
   * afterwards slides back. The enclosing `OverlayActionsContext` is used when left out.
   */
  readonly onDismiss?: (() => void) | undefined;
  /** The caller's own ref to the panel, kept beside the one this hook returns. */
  readonly ref?: Ref<HTMLElement> | undefined;
}

/** Movement that decides between a drag, a scroll and a tap, in pixels. */
const AXIS_LOCK = 6;
/** A slow drag closes past this share of the panel, as the template's `Drawer` does. */
const CLOSE_RATIO = 0.5;
/** A flick closes from this speed, in pixels per millisecond, once it has moved the panel by `FLICK_DISTANCE`. */
const FLICK_VELOCITY = 0.5;
const FLICK_DISTANCE = 24;
/** Only the last moments of the drag count as its speed, so pausing or turning back before letting go cancels it. */
const VELOCITY_WINDOW = 80;
const SETTLE_DURATION = 200;
/** How long a released panel waits for its owner to close it, which a route drawer does with a navigation. */
const CLOSE_GRACE = 150;

/** Controls that use the drag themselves. Base UI's own opt-out attribute works here too. */
const IGNORED =
  'input[type="range"], [role="slider"], [role="scrollbar"], [role="separator"], [draggable="true"], [data-swipe-ignore], [data-base-ui-swipe-ignore]';

/** Whether the touched element, or anything between it and the panel, needs this drag for itself. */
function needsDrag(
  target: Element,
  panel: HTMLElement,
  vertical: boolean,
): boolean {
  for (
    let element: Element | null = target;
    element && panel.contains(element);
    element = element.parentElement
  ) {
    if (element.matches(IGNORED)) return true;
    const style = getComputedStyle(element);
    // A drag handle, such as a sortable row's, turns off the browser's own gestures.
    if (style.touchAction === 'none') return true;
    const overflow = vertical ? style.overflowY : style.overflowX;
    if (overflow !== 'auto' && overflow !== 'scroll') continue;
    // Sideways, any scrollable content wins, even at its edge. Downwards, a list at its top gives way to the panel.
    if (vertical ? element.scrollTop > 0 : isWiderThanItself(element))
      return true;
  }
  return false;
}

function isWiderThanItself(element: Element): boolean {
  return element.scrollWidth - element.clientWidth > 1;
}

/** Whether the finger is selecting text in the panel, or moving the caret of the field being edited. */
function isEditingText(target: Element, panel: HTMLElement): boolean {
  const active = document.activeElement;
  if (
    active === target &&
    (active instanceof HTMLInputElement ||
      active instanceof HTMLTextAreaElement) &&
    active.value !== ''
  )
    return true;
  const selection = document.getSelection();
  return Boolean(
    selection &&
    !selection.isCollapsed &&
    selection.anchorNode &&
    panel.contains(selection.anchorNode),
  );
}

interface Sample {
  readonly time: number;
  readonly offset: number;
}

/** The speed of the last moves, or 0 once the finger has rested. */
function speedOf(samples: readonly Sample[], releasedAt: number): number {
  const last = samples.at(-1);
  if (!last || releasedAt - last.time > VELOCITY_WINDOW) return 0;
  const from =
    samples.find(
      (sample) => sample !== last && last.time - sample.time <= VELOCITY_WINDOW,
    ) ?? samples.at(-2);
  if (!from || last.time <= from.time) return 0;
  return (last.offset - from.offset) / (last.time - from.time);
}

interface Gesture {
  readonly id: number;
  readonly target: Element;
  readonly x: number;
  readonly y: number;
  dragging: boolean;
  offset: number;
  readonly samples: Sample[];
}

function attachSwipeDismiss(
  panel: HTMLElement,
  side: 'right' | 'bottom' | 'left',
  dismiss: () => void,
): () => void {
  const vertical = side === 'bottom';
  const sign = side === 'left' ? -1 : 1;
  let gesture: Gesture | null = null;
  let frame = 0;
  let timer = 0;

  const place = (offset: string): void => {
    panel.style.transform = vertical
      ? `translateY(${offset})`
      : `translateX(${offset})`;
  };
  const clear = (): void => {
    panel.style.removeProperty('transform');
    panel.style.removeProperty('transition');
  };
  const stop = (): void => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
  const animate = (): void => {
    const reduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    panel.style.transition = reduced
      ? 'none'
      : ['transform', 'translate', 'opacity']
          .map((property) => `${property} ${SETTLE_DURATION}ms ease-out`)
          .join(', ');
  };
  const settle = (offset: string): void => {
    animate();
    place(offset);
    // Also resets a panel that stays mounted once closed. One that unmounts has gone by then.
    timer = window.setTimeout(clear, SETTLE_DURATION * 2);
  };
  const release = (closing: boolean): void => {
    if (!closing) {
      settle('0px');
      return;
    }
    // The panel's own closing style must already animate when the owner's update lands.
    animate();
    dismiss();
    const deadline = performance.now() + CLOSE_GRACE;
    const check = (): void => {
      if (!panel.isConnected) return;
      if (panel.hasAttribute('data-closed')) settle(`${sign * 100}%`);
      else if (performance.now() >= deadline) settle('0px');
      else frame = requestAnimationFrame(check);
    };
    frame = requestAnimationFrame(check);
  };

  const touchOf = (event: TouchEvent): Touch | undefined =>
    [...event.changedTouches].find((touch) => touch.identifier === gesture?.id);
  const start = (event: TouchEvent): void => {
    if (event.touches.length > 1) {
      // A second finger is a pinch, not a drag.
      if (gesture?.dragging) release(false);
      gesture = null;
      return;
    }
    const touch = event.changedTouches[0];
    const target = event.target;
    if (
      !touch ||
      !(target instanceof Element) ||
      panel.hasAttribute('data-closed') ||
      needsDrag(target, panel, vertical)
    )
      return;
    gesture = {
      id: touch.identifier,
      target,
      x: touch.clientX,
      y: touch.clientY,
      dragging: false,
      offset: 0,
      // The start counts, or a flick that arrives as a single move would have no speed.
      samples: [{ time: event.timeStamp, offset: 0 }],
    };
  };
  const move = (event: TouchEvent): void => {
    const touch = touchOf(event);
    if (!gesture || !touch) return;
    const dx = touch.clientX - gesture.x;
    const dy = touch.clientY - gesture.y;
    const along = vertical ? dy : dx * sign;
    const across = Math.abs(vertical ? dx : dy);
    if (!gesture.dragging) {
      if (Math.max(Math.abs(along), across) < AXIS_LOCK) return;
      if (
        along <= across ||
        !event.cancelable ||
        event.defaultPrevented ||
        isEditingText(gesture.target, panel)
      ) {
        gesture = null;
        return;
      }
      gesture.dragging = true;
      stop();
      panel.style.transition = 'none';
    }
    // Keeps the page from scrolling, and the control under the finger from being clicked on release.
    event.preventDefault();
    gesture.offset = Math.max(0, along);
    gesture.samples.push({ time: event.timeStamp, offset: gesture.offset });
    place(`${gesture.offset * sign}px`);
  };
  const end = (event: TouchEvent): void => {
    if (!gesture || !touchOf(event)) return;
    const { dragging, offset, samples } = gesture;
    gesture = null;
    if (!dragging) return;
    const size = vertical ? panel.offsetHeight : panel.offsetWidth;
    const velocity = speedOf(samples, event.timeStamp);
    release(
      event.type === 'touchend' &&
        (offset > size * CLOSE_RATIO ||
          (offset >= FLICK_DISTANCE && velocity >= FLICK_VELOCITY)),
    );
  };

  panel.addEventListener('touchstart', start, { passive: true });
  panel.addEventListener('touchmove', move, { passive: false });
  panel.addEventListener('touchend', end);
  panel.addEventListener('touchcancel', end);
  return () => {
    stop();
    clear();
    panel.removeEventListener('touchstart', start);
    panel.removeEventListener('touchmove', move);
    panel.removeEventListener('touchend', end);
    panel.removeEventListener('touchcancel', end);
  };
}

/** Hands the element to a caller's ref of either kind, and returns what takes it away again. */
function attachRef(
  ref: Ref<HTMLElement> | undefined,
  element: HTMLElement | null,
): () => void {
  if (typeof ref === 'function') {
    const cleanup = ref(element);
    return typeof cleanup === 'function' ? cleanup : () => ref(null);
  }
  if (!ref) return () => {};
  ref.current = element;
  return () => {
    ref.current = null;
  };
}

/**
 * Lets a finger drag a panel out through the edge it slid in from. Pass the returned ref to the panel element.
 *
 * Only touch input is read, so a mouse, a trackpad and text selection with either are unaffected. The drag starts only
 * where nothing else needs it: not on content that scrolls sideways, a slider or a drag handle, nor on a list scrolled
 * away from its top in a bottom sheet. A drag stays inside the panel it started in, so it never closes the layer below.
 */
export function useSwipeDismiss({
  side,
  onDismiss,
  ref,
}: SwipeDismissOptions): RefCallback<HTMLElement> {
  const actions = useContext(OverlayActionsContext);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  const dismissRef = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    dismissRef.current = onDismiss ?? (() => actions?.current?.close());
  });
  useLayoutEffect(() => {
    if (!panel || !side || side === 'top') return;
    return attachSwipeDismiss(panel, side, () => dismissRef.current());
  }, [panel, side]);
  return useCallback(
    (element: HTMLElement | null) => {
      setPanel(element);
      const detach = attachRef(ref, element);
      return () => {
        setPanel(null);
        detach();
      };
    },
    [ref],
  );
}
