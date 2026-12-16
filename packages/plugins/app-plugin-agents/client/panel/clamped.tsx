/**
 * A long body as a preview of its first lines with a fading edge, and a button that shows all of it or folds it
 * again (Studio's shared `clamped.tsx`). Clicking the preview opens it too, unless the click selects text, follows a
 * link or is part of a double click; folding brings the body's start back into view; keyboard focus moving to a
 * control hidden below the preview opens it. Only overflowing bodies get the button.
 */
import {
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '../components/ui/button.js';
import { useChatTranslation } from './chat-i18n.js';

const INTERACTIVE =
  'a,button,input,textarea,select,label,summary,img,video,audio,iframe,[role="button"],[role="link"],[contenteditable]:not([contenteditable="false"]),[data-no-collapse]';

export function Clamped({
  children,
  className,
  previewHeight = 120,
  expanded: controlledExpanded,
  onExpandedChange,
}: {
  readonly children: ReactNode;
  readonly className?: string;
  /** Preview budget in CSS pixels; the body is measured at its actual container width. */
  readonly previewHeight?: number;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const id = useId();
  const clickRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(clickRef.current), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const revealFocusRef = useRef<HTMLElement | null>(null);
  const [localExpanded, setLocalExpanded] = useState(false);
  const expanded = controlledExpanded ?? localExpanded;
  const setExpanded = (value: boolean): void => {
    if (controlledExpanded === undefined) setLocalExpanded(value);
    onExpandedChange?.(value);
  };
  const [overflows, setOverflows] = useState(false);
  const gestureRef = useRef({ x: 0, y: 0, moved: false, selected: false });
  const restoreRef = useRef<null | { top: number; parent: HTMLElement | null }>(
    null,
  );

  useLayoutEffect(() => {
    // Focus can scroll an overflow:hidden preview before the focus event fires.
    // Restore the body origin after removing the clamp, then reveal the control
    // through the surrounding page's scroll container instead.
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
    const target = revealFocusRef.current;
    revealFocusRef.current = null;
    if (expanded && target?.isConnected)
      target.scrollIntoView({ block: 'center' });
  }, [expanded]);

  useLayoutEffect(() => {
    const element = bodyRef.current;
    if (!element) return;
    const measure = (): void =>
      setOverflows(element.scrollHeight > previewHeight + 1);
    const frame = requestAnimationFrame(measure);
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    observer?.observe(element);
    window.addEventListener('resize', measure);
    // Covers streamed text, diagrams, image loads and font/container changes without a second hidden copy.
    const mutations = new MutationObserver(measure);
    mutations.observe(element, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    element.addEventListener('load', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      mutations.disconnect();
      element.removeEventListener('load', measure, true);
    };
  }, [previewHeight]);

  useLayoutEffect(() => {
    const saved = restoreRef.current;
    const element = rootRef.current;
    if (!saved || !element) return;
    restoreRef.current = null;
    const viewportTop = saved.parent?.getBoundingClientRect().top ?? 0;
    const delta =
      element.getBoundingClientRect().top -
      Math.max(saved.top, viewportTop + 8);
    if (saved.parent) saved.parent.scrollTop += delta;
    else window.scrollBy(0, delta);
  }, [expanded]);

  const toggle = (): void => {
    clearTimeout(clickRef.current);
    if (!overflows) return;
    if (expanded && rootRef.current) {
      let parent = rootRef.current.parentElement;
      while (
        parent &&
        !(
          /auto|scroll/u.test(getComputedStyle(parent).overflowY) &&
          parent.scrollHeight > parent.clientHeight
        )
      )
        parent = parent.parentElement;
      restoreRef.current = {
        top: rootRef.current.getBoundingClientRect().top,
        parent,
      };
    }
    setExpanded(!expanded);
  };
  const folded = overflows && !expanded;
  return (
    <div ref={rootRef} className={className} data-slot='clamped'>
      <div
        ref={viewportRef}
        id={id}
        data-clamped={folded ? '' : undefined}
        style={{
          maxHeight: expanded ? undefined : previewHeight,
          overflow: expanded ? undefined : 'hidden',
          maskImage: folded
            ? 'linear-gradient(to bottom, black calc(100% - 14px), transparent)'
            : undefined,
        }}
        onPointerDown={(event) => {
          clearTimeout(clickRef.current);
          gestureRef.current = {
            x: event.clientX,
            y: event.clientY,
            moved: false,
            selected: Boolean(window.getSelection()?.toString()),
          };
        }}
        onPointerMove={(event) => {
          if (
            Math.hypot(
              event.clientX - gestureRef.current.x,
              event.clientY - gestureRef.current.y,
            ) > 5
          )
            gestureRef.current.moved = true;
        }}
        onPointerCancel={() => {
          gestureRef.current.moved = true;
        }}
        onDragStart={() => {
          gestureRef.current.moved = true;
        }}
        onClick={(event) => {
          clearTimeout(clickRef.current);
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.detail > 1 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey ||
            gestureRef.current.moved ||
            gestureRef.current.selected ||
            window.getSelection()?.toString() ||
            (event.target instanceof Element &&
              event.target.closest(INTERACTIVE))
          )
            return;
          // Wait for a possible double/triple click or selection to settle. The explicit button stays immediate.
          clickRef.current = setTimeout(() => {
            if (!window.getSelection()?.toString()) toggle();
          }, 500);
        }}
        onDoubleClick={() => clearTimeout(clickRef.current)}
        onFocusCapture={(event) => {
          clearTimeout(clickRef.current);
          // Keyboard navigation must never leave focus on a control hidden below the preview.
          if (!folded || !event.target.matches(':focus-visible')) return;
          const viewport = event.currentTarget;
          const bounds = viewport.getBoundingClientRect();
          const target = event.target.getBoundingClientRect();
          // Include native focus scrolling and the faded strip, even when only
          // the bottom of a link or button would be clipped.
          if (
            viewport.scrollTop > 0 ||
            target.top < bounds.top ||
            target.bottom > bounds.bottom - 14
          ) {
            revealFocusRef.current = event.target;
            setExpanded(true);
          }
        }}
      >
        <div ref={bodyRef} className='flow-root min-w-0'>
          {children}
        </div>
      </div>
      {overflows ? (
        <Button
          type='button'
          variant='ghost'
          size='xs'
          className='mt-1 h-auto px-0 py-1 text-xs font-normal text-muted-foreground hover:bg-transparent hover:text-foreground'
          aria-controls={id}
          aria-expanded={expanded}
          onClick={toggle}
        >
          {expanded ? t('chat.clamp.less') : t('chat.clamp.more')}
        </Button>
      ) : null}
    </div>
  );
}
