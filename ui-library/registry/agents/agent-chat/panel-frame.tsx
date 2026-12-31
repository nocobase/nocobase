import { resolveAppUrl, useOverlayBackDismiss } from '@nocobase/app-client';
import {
  CHAT_DOCK_QUERY,
  CHAT_MOBILE_QUERY,
  CHAT_PANEL_ATTRIBUTE,
  CHAT_PANEL_ID,
  CHAT_PANEL_MAX_WIDTH,
  CHAT_PANEL_MIN_WIDTH,
  clampPanelWidth,
  readPanelWidth,
  useChatPanel,
  writePanelWidth,
} from '@nocobase/app-plugin-agents/client/chat';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router';
import { useChatTranslation } from './chat-i18n.js';
import { Drawer, DrawerContent, DrawerTitle } from '#components/ui/drawer';
import { cn } from 'cn';
import { usePanelNavigation } from './panel-navigation.js';
import { useMediaQuery } from './use-media-query.js';
import { useKeyboardFit } from './use-keyboard-fit.js';

/** The panel's default width beside the content, in pixels. */
export const CHAT_PANEL_WIDTH = 420;

/**
 * The panel's frame: from `CHAT_DOCK_QUERY` (1280px) up an `<aside>` docked beside the content, which narrows; from
 * `md` to there the same aside floats over the content's end side instead of squeezing it; covering the content
 * while expanded; below `md` a full-screen drawer from the end side that swipes back to close. Its inner edge drags it wider
 * or narrower (`width` pixels by default, at most half the window docked), and the width the person chose is kept
 * across visits. The end side is the right one, or the left one in a right-to-left language.
 */
export function ConversationPanelFrame({
  children,
  title,
  preferComposer = false,
  width = CHAT_PANEL_WIDTH,
}: {
  readonly children: ReactNode;
  readonly title: string;
  readonly preferComposer?: boolean;
  readonly width?: number;
}): ReactElement | null {
  const panel = useChatPanel();
  const nav = usePanelNavigation();
  const mobile = useMediaQuery(CHAT_MOBILE_QUERY);
  const docks = useMediaQuery(CHAT_DOCK_QUERY, true);
  const [mounted, setMounted] = useState(panel.open);
  const [chosenWidth, setChosenWidth] = useState(() => readPanelWidth(width));
  const asideRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // On a phone the panel covers only what the soft keyboard leaves visible, so its header and composer both stay in view.
  const fitKeyboard = useKeyboardFit();
  const dialogElement = useCallback(
    (element: HTMLDivElement | null) => {
      dialogRef.current = element;
      fitKeyboard(element);
    },
    [fitKeyboard],
  );
  if (panel.open && !mounted) setMounted(true);

  const { mode, setMode, setView, focusComposer, closeChat, open } = panel;
  const { pathname } = useLocation();
  const previousPathRef = useRef(pathname);
  const expandedPathRef = useRef<string | null>(null);
  useEffect(() => {
    const changed = previousPathRef.current !== pathname;
    previousPathRef.current = pathname;
    if (mode !== 'expanded') {
      expandedPathRef.current = null;
      return;
    }
    if (expandedPathRef.current === null) {
      // A guarded navigation can update the browser address before publishing its route.
      // Expanding during that interval belongs to the destination already requested.
      expandedPathRef.current = window.location.pathname;
      return;
    }
    // Route navigation exposes its destination; query-only conversation selection stays expanded.
    if (changed && resolveAppUrl(pathname) !== expandedPathRef.current)
      setMode('docked');
  }, [pathname, mode, setMode]);
  useEffect(() => {
    const element = asideRef.current;
    // Configuration can still be loading before either composer registers its focus target.
    // Keep Escape reachable during that interval without taking focus from an already-ready composer.
    if (open && !mobile && element && !element.contains(document.activeElement))
      element.focus();
  }, [open, mobile, mounted]);
  useEffect(() => {
    const element = asideRef.current;
    if (!element || !open) return undefined;
    // A native listener: Escape inside a menu or a select (rendered in a portal) never reaches it.
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      if (mode === 'expanded') {
        setView('chat');
        setMode('docked');
        focusComposer();
      } else closeChat();
    }
    element.addEventListener('keydown', onKeyDown);
    return () => element.removeEventListener('keydown', onKeyDown);
  }, [open, mode, setMode, setView, focusComposer, closeChat, mounted, mobile]);

  // On a phone each view adds a layer on the tap that opens it, so Back takes the same steps as the header's arrow:
  // a conversation opened from the list returns to the list, the list to the conversation, and only then does the panel
  // close. Panels without PanelNavigationContext (such as LinkedChatPanel, which opens list-first) start at the list.
  useOverlayBackDismiss({ open: mobile && open, onDismiss: closeChat });
  useOverlayBackDismiss({
    open:
      mobile &&
      open &&
      nav !== null &&
      (panel.view === 'history' || nav.stacked),
    onDismiss: () => nav?.returnToConversation(),
  });
  useOverlayBackDismiss({
    open: mobile && open && panel.view === 'chat' && (nav ? nav.stacked : true),
    onDismiss: () => (nav ? nav.returnToHistory() : setView('history')),
  });
  if (!mounted) return null;
  const marker = { [CHAT_PANEL_ATTRIBUTE]: '' };

  if (mobile)
    return (
      <Drawer
        swipeDirection='right'
        backDismiss={false}
        open={open}
        onOpenChange={(next, details) => {
          if (next) return;
          if (nav && panel.view === 'history') {
            // Dragging the list away uncovers the conversation, as its arrow and Back do.
            details.cancel();
            nav.returnToConversation();
          } else closeChat();
        }}
        onOpenChangeComplete={(next) => {
          if (!next) nav?.reset();
        }}
      >
        <DrawerContent
          ref={dialogElement}
          side='right'
          // The drawer itself takes the focus on opening: its first control is the title's rename button, whose focus
          // ring would greet every opening, and focusing the box would raise the keyboard over the conversation.
          initialFocus={() =>
            preferComposer
              ? (dialogRef.current?.querySelector<HTMLTextAreaElement>(
                  'textarea',
                ) ?? dialogRef.current)
              : dialogRef.current
          }
          id={CHAT_PANEL_ID}
          {...marker}
          showCloseButton={false}
          // Full-screen drawer from the end side: dragging it back there dismisses it, and while only the visual viewport shrinks,
          // the keyboard fit moves its top to the visible area's and ends it where the keyboard begins.
          className='w-full gap-0 border-s-0 bg-background text-foreground shadow-none'
          data-testid='chat-panel'
          data-mode='mobile'
        >
          <DrawerTitle className='sr-only'>{title}</DrawerTitle>
          {children}
        </DrawerContent>
      </Drawer>
    );

  const expanded = mode === 'expanded';
  return (
    <aside
      ref={asideRef}
      tabIndex={-1}
      id={CHAT_PANEL_ID}
      {...marker}
      aria-label={title}
      hidden={!open}
      data-mode={expanded ? 'expanded' : docks ? 'docked' : 'floating'}
      data-testid='chat-panel'
      className={cn(
        'flex min-h-0 min-w-0 flex-col overflow-hidden bg-background outline-none',
        expanded
          ? 'absolute inset-0 z-30'
          : docks
            ? 'relative max-w-[50vw] shrink-0 border-s'
            : 'absolute inset-y-0 end-0 z-30 max-w-[calc(100vw-3rem)] border-s shadow-xl',
      )}
      style={expanded ? undefined : { width: chosenWidth }}
    >
      {expanded ? null : (
        <ResizeHandle
          width={chosenWidth}
          defaultWidth={width}
          onResize={setChosenWidth}
        />
      )}
      {children}
    </aside>
  );
}

const RESIZE_STEP = 16;

/**
 * The panel's inner edge: dragging it, or the arrow keys while it has the focus, makes the panel wider or narrower; the
 * width is kept once the drag ends. A double click, or Home, goes back to the application's width.
 */
function ResizeHandle({
  width,
  defaultWidth,
  onResize,
}: {
  readonly width: number;
  readonly defaultWidth: number;
  readonly onResize: (width: number) => void;
}): ReactElement {
  const { t } = useChatTranslation();
  const dragRef = useRef<{ readonly x: number; readonly width: number } | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);
  const resize = (next: number, keep: boolean): void => {
    // Never more than half the window, where the content keeps the rest.
    const half = Math.max(CHAT_PANEL_MIN_WIDTH, window.innerWidth / 2);
    const clamped = clampPanelWidth(Math.min(next, half));
    onResize(clamped);
    if (keep) writePanelWidth(clamped);
  };
  // The panel is at the end side, so moving the edge left widens it, or right in a right-to-left language.
  const widening = (element: HTMLElement): 1 | -1 =>
    getComputedStyle(element).direction === 'rtl' ? 1 : -1;
  const draggedWidth = (
    event: ReactPointerEvent<HTMLDivElement>,
    start: { readonly x: number; readonly width: number },
  ): number =>
    start.width + (event.clientX - start.x) * widening(event.currentTarget);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, width };
    setDragging(true);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const start = dragRef.current;
    if (start) resize(draggedWidth(event, start), false);
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const start = dragRef.current;
    if (!start) return;
    dragRef.current = null;
    setDragging(false);
    resize(draggedWidth(event, start), true);
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const step = RESIZE_STEP * widening(event.currentTarget);
    if (event.key === 'ArrowRight') resize(width + step, true);
    else if (event.key === 'ArrowLeft') resize(width - step, true);
    else if (event.key === 'Home') {
      onResize(defaultWidth);
      writePanelWidth(null);
    } else return;
    event.preventDefault();
  };
  return (
    <div
      role='separator'
      tabIndex={0}
      aria-orientation='vertical'
      aria-label={t('chat.resizePanel')}
      aria-valuemin={CHAT_PANEL_MIN_WIDTH}
      aria-valuemax={CHAT_PANEL_MAX_WIDTH}
      aria-valuenow={width}
      title={t('chat.resizePanel')}
      data-testid='chat-panel-resize'
      data-dragging={dragging ? '' : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onDoubleClick={() => {
        onResize(defaultWidth);
        writePanelWidth(null);
      }}
      onKeyDown={onKeyDown}
      className='group/resize absolute inset-y-0 start-0 z-10 w-1.5 -translate-x-0.5 rtl:translate-x-0.5 cursor-col-resize touch-none outline-none'
    >
      <span className='absolute inset-y-0 start-0.5 w-0.5 bg-transparent transition-colors group-hover/resize:bg-primary/40 group-focus-visible/resize:bg-primary group-data-[dragging]/resize:bg-primary' />
    </div>
  );
}
