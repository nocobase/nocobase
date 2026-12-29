import { useSwipeDismiss } from '@nocobase/app-client';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useTranslation } from '@nocobase/i18n/client';
import { DEPARTMENT_NAMESPACE } from '../namespace.js';
import { XIcon } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate, type To } from 'react-router';

import { Button } from './ui/button.js';
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from './ui/dialog.js';
import { OverlayScopeContext } from './overlay-scope-context.js';
import {
  RouteOverlayContext,
  RouteOverlayHostContext,
  type RouteOverlayHostValue,
} from '@nocobase/app-client/route-containers';
import { cn } from 'cn';

export interface RouteOverlayProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
  readonly footer?: ReactNode;
  /** Where closing navigates. Defaults to the parent route, keeping the current search string. */
  readonly closeTo?: To;
  /** Runs before every close; resolving `false` keeps the overlay open, for example to guard unsaved changes. */
  readonly beforeClose?: () => boolean | Promise<boolean>;
  readonly className?: string;
  /**
   * For a dialog whose `className` docks it to the bottom edge on phones: pass `'bottom'` while it is docked, and a
   * finger can drag it down to close it. A drawer can always be dragged out to the right; a centered dialog cannot be
   * dragged.
   */
  readonly swipeSide?: 'bottom' | undefined;
  /**
   * Where focus returns on close when the element that had it when the panel opened is gone, such as an entry button
   * the page rendered again for another window width.
   */
  readonly returnFocus?: () => HTMLElement | null | undefined;
}

// Lets an overlay rendered through another overlay's outlet return focus into
// the enclosing panel. Two overlays reached by one URL mount in the same
// commit, so the nested one never observes the parent panel taking focus and
// would otherwise fall back to `document.body`.
const ParentPopupContext =
  createContext<RefObject<HTMLDivElement | null> | null>(null);

/**
 * After a mouse click closes the panel, keeps the still pointer from hovering whatever the panel uncovers until the
 * pointer moves. The browser reports the element revealed under a still pointer as hovered, so an account menu that
 * opens on hover under the corner close button would open and take the focus meant for the entry that opened the
 * panel. Keyboard and touch closes need no hold, and a click a browser does not report as a mouse pointer gets none,
 * so a tap is never caught. A click on the hold itself goes on to what it covers.
 */
function holdStillPointer(event: Event | undefined): (() => void) | undefined {
  if (
    typeof PointerEvent === 'undefined' ||
    !(event instanceof PointerEvent) ||
    event.detail === 0 ||
    event.pointerType !== 'mouse'
  )
    return undefined;
  const { clientX: x, clientY: y } = event;
  return () => {
    const hold = document.createElement('div');
    hold.dataset.slot = 'route-overlay-pointer-hold';
    hold.setAttribute('aria-hidden', 'true');
    hold.style.cssText = 'position:fixed;inset:0;z-index:2147483647';
    const release = () => {
      hold.remove();
      window.removeEventListener('keydown', release, true);
    };
    // A browser repeats the last pointer position after the page changes under it; only a real move releases.
    hold.addEventListener('pointermove', (move) => {
      if (Math.abs(move.clientX - x) > 2 || Math.abs(move.clientY - y) > 2)
        release();
    });
    // The press landed on the hold, so the browser sends its click there; pass it to the element underneath.
    hold.addEventListener('click', (click) => {
      release();
      document
        .elementFromPoint(click.clientX, click.clientY)
        ?.dispatchEvent(new MouseEvent('click', click));
    });
    hold.addEventListener('wheel', release, { passive: true });
    window.addEventListener('keydown', release, true);
    document.body.append(hold);
  };
}

// Dispatched by `FeedbackForm` on its form around its `onSubmit`, with `detail.phase` `'start'` or `'end'`.
const FORM_SUBMIT_EVENT = 'nocobase:form-submit';

/**
 * The shared implementation of `RouteDialog` and `RouteDrawer`: a modal that is open for as long as its route matches,
 * and closes by navigating away from it. Route registration stays with the application.
 *
 * On a route that declares a `dialog` or `drawer` presentation the application has already opened the panel, and this
 * component configures that one instead of opening a second: its title, description, footer, `closeTo` and
 * `beforeClose` move to the host and its children render in the host's body. On any other route it opens its own.
 * Inside an `OverlayScopeProvider` the panel it opens covers that region only and leaves the rest of the page usable.
 * The host context comes from `@nocobase/app-client`, so a plugin's own copy of this component joins the same panel.
 */
export function RouteOverlay(
  props: RouteOverlayProps & { readonly drawer?: boolean },
): ReactElement {
  const host = useContext(RouteOverlayHostContext);
  return host ? (
    <HostedRouteOverlay host={host} {...props} />
  ) : (
    <RouteOverlayFrame {...props} />
  );
}

function HostedRouteOverlay({
  host,
  children,
  drawer: _drawer,
  returnFocus: _returnFocus,
  ...config
}: RouteOverlayProps & {
  readonly host: RouteOverlayHostValue;
  readonly drawer?: boolean;
}): ReactElement {
  // Runs after every render so the footer and guard the host shows are always this render's. There is no cleanup:
  // the host stops using the configuration once it is told the page is gone, and an `<Activity>` that only hides
  // the page during a recheck must not take its close guard away.
  useLayoutEffect(() => {
    host.configure(config);
  });
  return (
    <RouteOverlayHostContext.Provider value={null}>
      {children}
    </RouteOverlayHostContext.Provider>
  );
}

function RouteOverlayFrame({
  title,
  description,
  children,
  footer,
  closeTo,
  beforeClose,
  className,
  swipeSide,
  returnFocus,
  drawer = false,
  closeBlocked = false,
}: RouteOverlayProps & {
  readonly drawer?: boolean;
  readonly closeBlocked?: boolean;
}): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const parentPopup = useContext(ParentPopupContext);
  // Settled when the panel opens, so narrowing the window later never moves it and loses what was entered.
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [scope] = useState(useContext(OverlayScopeContext));
  const popupRef = useRef<HTMLDivElement>(null);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  // A parent route's Activity can stop at its first DOM element, while this portal lives outside that element.
  // Base UI creates the portal after mount, so track the actual node before connecting its visibility lifecycle.
  useLayoutEffect(() => {
    if (!portal) return;
    portal.style.removeProperty('display');
    return () => {
      portal.style.display = 'none';
    };
  }, [portal]);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    return scope?.hold();
  }, [scope]);
  const navigate = useNavigate();
  const location = useLocation();
  // A confirmation over this panel adds a same-URL entry on phones, so Back can dismiss it. That is not a move away:
  // the close it confirms must survive it.
  const address = `${location.pathname}${location.search}${location.hash}`;
  const closeScope = useMemo(
    () => ({ address, closeBlocked }),
    [address, closeBlocked],
  );
  const [closingScope, setClosingScope] = useState<typeof closeScope | null>(
    null,
  );
  const isClosing = closingScope === closeScope;
  const pendingRef = useRef<Promise<void> | null>(null);
  const generationRef = useRef(0);
  // The forms of this panel whose FeedbackForm save is running: until it settles, Esc, the backdrop, × and Cancel
  // (`close()`) keep the panel open, so a failed save still finds its input. A page needs no `beforeClose` for it.
  const savingRef = useRef(new Set<Element>());
  useEffect(() => {
    const submit = (event: Event): void => {
      const form = event.target;
      if (
        !(form instanceof Element) ||
        form.closest('[data-slot=route-overlay-content]') !== popupRef.current
      )
        return;
      const { phase } = (event as CustomEvent<{ phase?: string }>).detail ?? {};
      if (phase === 'start') savingRef.current.add(form);
      else if (phase === 'end') savingRef.current.delete(form);
    };
    document.addEventListener(FORM_SUBMIT_EVENT, submit);
    return () => document.removeEventListener(FORM_SUBMIT_EVENT, submit);
  }, []);

  // A location change or concealment invalidates pending closes. Activity cleanup can resolve a form's old
  // confirmation, but that result must never navigate, including after permission is restored.
  useLayoutEffect(() => {
    generationRef.current += 1;
    pendingRef.current = null;
    return () => {
      generationRef.current += 1;
      setClosingScope(null);
    };
  }, [address, closeBlocked]);

  const close = useCallback(
    (onLeave?: () => void): Promise<void> => {
      if (closeBlocked) return Promise.resolve();
      if ([...savingRef.current].some((form) => form.isConnected))
        return Promise.resolve();
      if (pendingRef.current) return pendingRef.current;
      const requestGeneration = generationRef.current;
      setClosingScope(closeScope);
      const request = Promise.resolve()
        .then(async () => {
          // A recheck can start while an earlier confirmation is open, or before this microtask runs.
          if (generationRef.current !== requestGeneration) return;
          const allowed = beforeClose ? await beforeClose() : true;
          if (allowed && generationRef.current === requestGeneration) {
            onLeave?.();
            await navigate(
              closeTo ?? { pathname: '..', search: location.search, hash: '' },
              { relative: 'route', replace: true },
            );
          }
        })
        .finally(() => {
          if (generationRef.current === requestGeneration) {
            pendingRef.current = null;
            setClosingScope(null);
          }
        });
      pendingRef.current = request;
      return request;
    },
    [beforeClose, closeBlocked, closeScope, closeTo, location.search, navigate],
  );
  const value = useMemo(
    () => ({ close: () => close(), isClosing }),
    [close, isClosing],
  );
  const swipeRef = useSwipeDismiss({
    side: drawer ? 'right' : swipeSide,
    onDismiss: () => {
      void close().catch((error: unknown) => {
        console.error('Failed to close route overlay', error);
      });
    },
    ref: popupRef,
  });

  const dismiss = (event: Event | undefined) =>
    void close(holdStillPointer(event)).catch((error: unknown) => {
      console.error('Failed to close route overlay', error);
    });

  const panel = (
    <RouteOverlayContext.Provider value={value}>
      {/* Covers the panel body too, so an overlay placed at this page's outlet
          finds the enclosing panel without knowing where the outlet lives. */}
      <ParentPopupContext.Provider value={popupRef}>
        <Dialog
          backDismiss={false}
          open
          // In a scope the page beside the panel stays usable, so moving focus or pressing there does not close it.
          modal={!scope}
          disablePointerDismissal={!!scope}
          onOpenChange={(open, details) => {
            if (open) return;
            // Escape belongs to the panel only while focus is in it, not to a search box beside the region.
            const focused = document.activeElement;
            if (
              scope &&
              details.reason === 'escape-key' &&
              focused !== document.body &&
              !popupRef.current?.contains(focused)
            )
              return;
            dismiss(details.event);
          }}
        >
          <DialogPortal ref={setPortal} container={scope?.container}>
            {/* Each nested panel needs its own backdrop above its parent panel. */}
            <DialogOverlay
              forceRender
              className={cn(scope && 'absolute')}
              onClick={
                scope ? (event) => dismiss(event.nativeEvent) : undefined
              }
            />
            {/* ui-component-exception: the bottom inset comes from the device safe area and has no spacing scale equivalent */}
            <DialogPrimitive.Popup
              ref={swipeRef}
              data-slot='route-overlay-content'
              data-presentation={drawer ? 'drawer' : 'dialog'}
              finalFocus={() => {
                const previous = previousFocusRef.current;
                if (parentPopup?.current) {
                  return previous?.isConnected &&
                    parentPopup.current.contains(previous)
                    ? previous
                    : parentPopup.current;
                }
                const opener = scope ? scope.opener() : previous;
                if (scope && opener?.isConnected) return opener;
                if (scope || (opener && !opener.isConnected))
                  return returnFocus?.() ?? scope?.returnFocus?.() ?? true;
                return true;
              }}
              className={cn(
                // The frame of `DialogContent` (position, surface, ring, motion), laid out as a column so the header and
                // footer stay fixed while only the body scrolls within the viewport cap.
                'fixed top-1/2 left-1/2 z-50 w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-popover text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
                // Route dialogs hold the 5-8 field forms, hence wider than the plain dialog's default.
                'flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl',
                // The viewport constraints are deliberate; all ordinary styling uses theme tokens.
                drawer &&
                  'top-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-full translate-x-0 translate-y-0 rounded-none max-md:pb-[env(safe-area-inset-bottom)] sm:max-w-xl data-open:slide-in-from-right data-open:zoom-in-100',
                scope &&
                  (drawer
                    ? 'absolute inset-y-0 h-full max-h-full'
                    : 'absolute max-h-[calc(100%-2rem)]'),
                className,
              )}
            >
              {/* The regions reproduce `DialogContent`'s `p-6 gap-5` around the dialog primitives, split so the body can
                  scroll on its own: the header and body own the padding, and the body's top padding is the gap. */}
              <header
                data-slot='route-overlay-header'
                className='shrink-0 px-6 pt-6'
              >
                <DialogHeader className='pe-8'>
                  <DialogTitle>{title}</DialogTitle>
                  {description != null && (
                    <DialogDescription>{description}</DialogDescription>
                  )}
                </DialogHeader>
              </header>
              <div
                data-slot='route-overlay-body'
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto px-6 pt-5',
                  footer != null ? 'pb-5' : 'pb-6',
                )}
              >
                {children}
              </div>
              {footer != null && (
                <footer data-slot='route-overlay-footer' className='shrink-0'>
                  {/* `DialogFooter` pulls itself out of `DialogContent`'s padding with negative margins; here it
                      already sits at the panel's edges, and the panel clips the corners. */}
                  <DialogFooter className='mx-0 mb-0 rounded-none'>
                    {footer}
                  </DialogFooter>
                </footer>
              )}
              <DialogClose
                render={
                  <Button
                    variant='ghost'
                    size='icon-sm'
                    className='absolute top-2 end-2 max-sm:top-1 max-sm:end-1 max-sm:size-[44px]'
                  />
                }
              >
                <XIcon />
                <span className='sr-only'>
                  {t('routeOverlay.close', { defaultValue: 'Close' })}
                </span>
              </DialogClose>
            </DialogPrimitive.Popup>
          </DialogPortal>
        </Dialog>
      </ParentPopupContext.Provider>
    </RouteOverlayContext.Provider>
  );
  // The dialog leaves its focus guards where it renders. They move out of the inert content with it, so Tab goes from
  // the panel to what follows the region and back.
  return scope ? <>{createPortal(panel, scope.container)}</> : panel;
}
