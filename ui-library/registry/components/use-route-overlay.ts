import {
  RouteOverlayContext,
  type RouteOverlayContextValue,
} from '@nocobase/app-client/route-containers';
import { useContext } from 'react';

// The context lives in `@nocobase/app-client` so every copy of the route overlay components, including a plugin's,
// shares it: a footer button inside a panel the application opened reaches that panel's close request.
export { RouteOverlayContext, type RouteOverlayContextValue };

/**
 * Closes the enclosing `RouteDialog` or `RouteDrawer`. Call it from a component rendered inside the overlay — its
 * body or its footer — never from the page that returns the overlay, which sits outside the provider.
 */
export function useRouteOverlay(): RouteOverlayContextValue {
  const value = useContext(RouteOverlayContext);
  if (!value) {
    throw new Error(
      'useRouteOverlay must be used inside RouteDialog or RouteDrawer',
    );
  }
  return value;
}

export interface OverlayPoint {
  readonly x: number;
  readonly y: number;
}

export interface OverlayBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface RouteOverlayCloseSnapshot {
  readonly closedAt: number;
  readonly ownerDocument: Document | null;
  readonly pointer: OverlayPoint | null;
  readonly pointerType: string | null;
  readonly bounds: OverlayBounds | null;
}

const ROUTE_OVERLAY_UNCOVER_WINDOW_MS = 250;
let lastRouteOverlayClose: RouteOverlayCloseSnapshot | null = null;

export function readOverlayBounds(
  element: Element | null | undefined,
): OverlayBounds | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    left: rect.left,
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
  };
}

function pointInBounds(point: OverlayPoint, bounds: OverlayBounds): boolean {
  return (
    point.x >= bounds.left &&
    point.x <= bounds.right &&
    point.y >= bounds.top &&
    point.y <= bounds.bottom
  );
}

function boundsOverlap(a: OverlayBounds, b: OverlayBounds): boolean {
  return (
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  );
}

function isDetachedRouteOverlayNode(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    !target.isConnected &&
    target.closest(
      '[data-slot="route-overlay-content"], [data-slot="dialog-overlay"]',
    ) !== null
  );
}

/** Records pointer and panel bounds right before a route overlay hides or unmounts. */
export function recordRouteOverlayClose(
  snapshot: Omit<RouteOverlayCloseSnapshot, 'closedAt'>,
): void {
  lastRouteOverlayClose = {
    ...snapshot,
    closedAt: performance.now(),
  };
}

/**
 * Reports whether a hover open event on `trigger` came from a recently closed
 * `RouteOverlay` uncovering a stationary mouse pointer, rather than the user
 * deliberately moving the pointer onto `trigger`.
 */
export function isRouteOverlayUncoverHover(
  trigger: Element | null | undefined,
  event: Event | null | undefined,
): boolean {
  const relatedTarget =
    event && 'relatedTarget' in event
      ? (event as MouseEvent).relatedTarget
      : null;
  if (isDetachedRouteOverlayNode(relatedTarget)) {
    return true;
  }
  const snapshot = lastRouteOverlayClose;
  if (!snapshot) return false;
  if (trigger && snapshot.ownerDocument !== trigger.ownerDocument) {
    return false;
  }
  if (performance.now() - snapshot.closedAt > ROUTE_OVERLAY_UNCOVER_WINDOW_MS) {
    lastRouteOverlayClose = null;
    return false;
  }
  if (snapshot.pointerType && snapshot.pointerType !== 'mouse') {
    return false;
  }
  // A pointer entering from another connected element on the page is deliberate movement, not an uncovered cursor.
  if (relatedTarget instanceof Element && relatedTarget.isConnected) {
    return false;
  }
  const triggerBounds = readOverlayBounds(trigger);
  if (snapshot.pointer) {
    if (triggerBounds) {
      return pointInBounds(snapshot.pointer, triggerBounds);
    }
    if (event && 'clientX' in event && 'clientY' in event) {
      const mouseEvent = event as MouseEvent;
      return (
        Math.hypot(
          mouseEvent.clientX - snapshot.pointer.x,
          mouseEvent.clientY - snapshot.pointer.y,
        ) <= 2
      );
    }
    return true;
  }
  if (snapshot.bounds && triggerBounds) {
    return boundsOverlap(snapshot.bounds, triggerBounds);
  }
  return false;
}

/** Clears the recorded overlay-close hover snapshot once the pointer has left or interacted normally. */
export function clearRouteOverlayUncoverHover(): void {
  lastRouteOverlayClose = null;
}
