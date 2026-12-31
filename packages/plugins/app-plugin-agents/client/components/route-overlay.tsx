import { useSwipeDismiss } from '@nocobase/app-client';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { useTranslation } from '@nocobase/i18n/client';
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
import { useLocation, useNavigate, type To } from 'react-router';

import { Button } from './ui/button.js';
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from './ui/dialog.js';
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
}

// Lets an overlay rendered through another overlay's outlet return focus into
// the enclosing panel. Two overlays reached by one URL mount in the same
// commit, so the nested one never observes the parent panel taking focus and
// would otherwise fall back to `document.body`.
const ParentPopupContext =
  createContext<RefObject<HTMLDivElement | null> | null>(null);

// Dispatched by `FeedbackForm` on its form around its `onSubmit`, with `detail.phase` `'start'` or `'end'`.
const FORM_SUBMIT_EVENT = 'nocobase:form-submit';

/**
 * The shared implementation of `RouteDialog` and `RouteDrawer`: a modal that is open for as long as its route matches,
 * and closes by navigating away from it. Route registration stays with the application.
 *
 * On a route that declares a `dialog` or `drawer` presentation the application has already opened the panel; this
 * component then configures that panel through the shared host context instead of opening a second one.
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
  ...config
}: RouteOverlayProps & {
  readonly host: RouteOverlayHostValue;
  readonly drawer?: boolean;
}): ReactElement {
  // Runs after every render so the host shows this render's footer and guard. The host drops the configuration
  // itself once the page is gone, so there is no cleanup that a recheck hiding the page could run.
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
  drawer = false,
}: RouteOverlayProps & { readonly drawer?: boolean }): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const parentPopup = useContext(ParentPopupContext);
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
  }, []);
  const navigate = useNavigate();
  const location = useLocation();
  // A confirmation over this panel adds a same-URL entry on phones, so Back can dismiss it. That is not a move away:
  // the close it confirms must survive it.
  const address = `${location.pathname}${location.search}${location.hash}`;
  const [closingAddress, setClosingAddress] = useState<string | null>(null);
  const isClosing = closingAddress === address;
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

  // A still-mounted parent can change location while its confirmation is pending.
  // Invalidate that request as well as requests from an unmounted route.
  useLayoutEffect(() => {
    generationRef.current += 1;
    pendingRef.current = null;
    return () => {
      generationRef.current += 1;
      setClosingAddress(null);
    };
  }, [address]);

  const close = useCallback((): Promise<void> => {
    if ([...savingRef.current].some((form) => form.isConnected))
      return Promise.resolve();
    if (pendingRef.current) return pendingRef.current;
    const requestGeneration = generationRef.current;
    setClosingAddress(address);
    const request = Promise.resolve()
      .then(async () => {
        if (generationRef.current !== requestGeneration) return;
        const allowed = beforeClose ? await beforeClose() : true;
        if (allowed && generationRef.current === requestGeneration) {
          await navigate(
            closeTo ?? { pathname: '..', search: location.search, hash: '' },
            { relative: 'route', replace: true },
          );
        }
      })
      .finally(() => {
        if (generationRef.current === requestGeneration) {
          pendingRef.current = null;
          setClosingAddress(null);
        }
      });
    pendingRef.current = request;
    return request;
  }, [address, beforeClose, closeTo, location.search, navigate]);
  const value = useMemo(() => ({ close, isClosing }), [close, isClosing]);
  const swipeRef = useSwipeDismiss({
    side: drawer ? 'right' : swipeSide,
    onDismiss: () => {
      void close().catch((error: unknown) => {
        console.error('Failed to close route overlay', error);
      });
    },
    ref: popupRef,
  });

  return (
    <RouteOverlayContext.Provider value={value}>
      {/* Covers the panel body too, so an overlay placed at this page's outlet
          finds the enclosing panel without knowing where the outlet lives. */}
      <ParentPopupContext.Provider value={popupRef}>
        <Dialog
          backDismiss={false}
          open
          onOpenChange={(open) => {
            if (!open)
              void close().catch((error: unknown) => {
                console.error('Failed to close route overlay', error);
              });
          }}
        >
          <DialogPortal ref={setPortal}>
            {/* Each nested panel needs its own backdrop above its parent panel. */}
            <DialogOverlay forceRender />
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
                return true;
              }}
              className={cn(
                'fixed top-1/2 left-1/2 z-50 w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-popover text-popover-foreground shadow-lg outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95',
                'flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl',
                // The viewport constraints are deliberate; all ordinary styling uses theme tokens.
                drawer &&
                  'top-0 right-0 left-auto h-dvh max-h-dvh w-full max-w-full translate-x-0 translate-y-0 rounded-none max-md:pb-[env(safe-area-inset-bottom)] sm:max-w-xl data-open:slide-in-from-right data-open:zoom-in-100',
                className,
              )}
            >
              <header className='shrink-0 space-y-2 border-b p-4 pr-12'>
                <DialogTitle>{title}</DialogTitle>
                {description != null && (
                  <DialogDescription>{description}</DialogDescription>
                )}
              </header>
              <div className='min-h-0 flex-1 overflow-y-auto p-4'>
                {children}
              </div>
              {footer != null && (
                <footer className='flex shrink-0 flex-wrap justify-end gap-2 border-t p-4'>
                  {footer}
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
                  {t('common.close', { defaultValue: 'Close' })}
                </span>
              </DialogClose>
            </DialogPrimitive.Popup>
          </DialogPortal>
        </Dialog>
      </ParentPopupContext.Provider>
    </RouteOverlayContext.Provider>
  );
}
