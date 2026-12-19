import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Context,
  type RefObject,
} from 'react';
import type { Location, Navigator } from 'react-router';
import {
  overlayEntryBaseKey,
  overlayEntryDepth,
  overlayEntryState,
} from './navigation-guard.js';

interface Layer {
  depth: number;
  dismiss: () => void;
  closed: boolean;
}

/** Each provider owns only the entries it pushed in the current route. */
export class OverlayBackStack {
  private layers: Layer[] = [];
  private lastGesture = -Infinity;
  private cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  private collapseTimer: ReturnType<typeof setTimeout> | undefined;
  // A `go(-n)` sent by this stack whose POP has not been accepted yet. Browsers traverse asynchronously,
  // so an entry pushed meanwhile can be dropped or land under the traversal; openings wait for it instead.
  private traversing = false;
  private waiting: ((location: Location) => void)[] = [];
  // Entries still held by an open overlay that manages its own entry, by base key and depth; they outlive route changes.
  private readonly held = new Map<string, number>();

  constructor(
    private readonly navigator: Navigator,
    private readonly location: RefObject<Location>,
    private readonly basename: string,
    private readonly pending: RefObject<boolean>,
    private readonly decidingPop: RefObject<boolean>,
  ) {}

  listen(): () => void {
    const record = (event: Event): void => {
      if (event.isTrusted) this.lastGesture = performance.now();
    };
    window.addEventListener('pointerup', record, true);
    window.addEventListener('keydown', record, true);
    return () => {
      window.removeEventListener('pointerup', record, true);
      window.removeEventListener('keydown', record, true);
      this.reset();
    };
  }

  reset(): void {
    this.layers = [];
    this.waiting = [];
    this.traversing = false;
    clearTimeout(this.cleanupTimer);
    clearTimeout(this.collapseTimer);
  }

  register(dismiss: () => void): (() => void) | undefined {
    if (
      this.pending.current ||
      this.decidingPop.current ||
      window.innerWidth >= 768 ||
      !(
        window.navigator.userActivation?.isActive ??
        performance.now() - this.lastGesture < 400
      )
    )
      return;
    clearTimeout(this.collapseTimer);
    const layer: Layer = { depth: 0, dismiss, closed: false };
    let placed = false;
    const place = (location: Location): void => {
      placed = true;
      // A layer closed earlier in this task still owns the current entry: take it over instead of
      // going back and pushing again, e.g. a menu sheet that opens an edit dialog in one tap.
      let reused: Layer | undefined;
      let closed = 0;
      while (this.layers.at(-1)?.closed) {
        reused = this.layers.pop();
        closed++;
      }
      if (reused) {
        layer.depth = reused.depth;
        this.layers.push(layer);
        if (closed > 1) this.traverse(1 - closed);
        return;
      }
      const depth =
        (this.layers.at(-1)?.depth ?? overlayEntryDepth(location.state)) + 1;
      const state = overlayEntryState(location, depth);
      if (!overlayEntryDepth(state)) return;
      layer.depth = depth;
      this.layers.push(layer);
      const pathname =
        location.pathname === '/'
          ? this.basename
          : this.basename.replace(/\/$/, '') + location.pathname;
      this.navigator.push(
        { pathname, search: location.search, hash: location.hash },
        state,
      );
    };
    if (this.traversing) this.waiting.push(place);
    else place(this.location.current);

    return () => {
      if (!placed) {
        this.waiting = this.waiting.filter((item) => item !== place);
        return;
      }
      layer.closed = true;
      // Closing a parent can unmount its entire subtree. Wait for the rest of the task, so every close
      // is traversed once and an opening in the same task can reuse the entry.
      clearTimeout(this.cleanupTimer);
      this.cleanupTimer = setTimeout(() => this.cleanup(), 0);
    };
  }

  /**
   * Marks the overlay entry `state` describes as held by an overlay that is still open, so a Back landing on it from
   * another URL stops there instead of collapsing it as left behind. Returns the release, called once it closes.
   */
  hold(state: unknown): () => void {
    const key = heldKey(state);
    if (key === null) return () => {};
    this.held.set(key, (this.held.get(key) ?? 0) + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const count = (this.held.get(key) ?? 1) - 1;
      if (count > 0) this.held.set(key, count);
      else this.held.delete(key);
    };
  }

  cleanup(): void {
    if (this.pending.current || this.decidingPop.current || this.traversing)
      return;
    let count = 0;
    while (this.layers.at(-1)?.closed) {
      this.layers.pop();
      count++;
    }
    if (count) this.traverse(-count);
  }

  /**
   * Skip orphaned overlay entries left behind on a previous route when a backward POP lands on one. An entry an open
   * overlay still holds is no orphan: Back stops on it, so the next Back closes that overlay.
   * Waiting a macrotask lets the accepted POP commit first and cancels cleanly if another navigation or
   * overlay opening supersedes it.
   */
  collapse(delta: number, expectedKey: string): void {
    if (delta >= 0) return;
    clearTimeout(this.collapseTimer);
    this.collapseTimer = setTimeout(() => {
      if (
        this.pending.current ||
        this.decidingPop.current ||
        this.traversing ||
        this.layers.length > 0 ||
        this.location.current.key !== expectedKey ||
        this.isHeld(this.location.current.state)
      )
        return;
      this.traverse(delta);
    }, 0);
  }

  private isHeld(state: unknown): boolean {
    const key = heldKey(state);
    return key !== null && this.held.has(key);
  }

  private traverse(delta: number): void {
    clearTimeout(this.collapseTimer);
    this.traversing = true;
    this.navigator.go(delta);
  }

  accept(location: Location): void {
    clearTimeout(this.collapseTimer);
    this.traversing = false;
    const depth = overlayEntryDepth(location.state);
    // Consume before requesting dismissal. A locked layer may stay open, without restoring the entry.
    while ((this.layers.at(-1)?.depth ?? 0) > depth) {
      const layer = this.layers.pop();
      if (!layer) break;
      if (!layer.closed) layer.dismiss();
    }
    this.cleanup();
    if (this.traversing) return;
    const waiting = this.waiting;
    this.waiting = [];
    for (const place of waiting) {
      if (this.traversing) this.waiting.push(place);
      else place(location);
    }
  }
}

function heldKey(state: unknown): string | null {
  const baseKey = overlayEntryBaseKey(state);
  return baseKey === null ? null : `${overlayEntryDepth(state)}:${baseKey}`;
}

export const OverlayBackContext: Context<OverlayBackStack | null> =
  createContext<OverlayBackStack | null>(null);

interface Actions {
  close(): void;
  unmount(): void;
}
interface Options<Details> {
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  backDismiss?: boolean | undefined;
  actionsRef?: RefObject<Actions | null> | undefined;
  onOpenChange?: ((open: boolean, details: Details) => void) | undefined;
  /** For a logical layer without a primitive, e.g. the conversation above its list. */
  onDismiss?: () => void;
}

/** Spread the returned handlers after the root props. Base UI keeps ownership of triggers and cancellation. */
export function useOverlayBackDismiss<Details extends { isCanceled: boolean }>(
  options: Options<Details>,
): {
  actionsRef: RefObject<Actions | null>;
  onOpenChange: (open: boolean, details: Details) => void;
} {
  const stack = useContext(OverlayBackContext);
  const internal = useRef<Actions | null>(null);
  const actionsRef = options.actionsRef ?? internal;
  const [triggerOpen, setTriggerOpen] = useState(options.defaultOpen ?? false);
  const open = options.open ?? triggerOpen;
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  useLayoutEffect(() => {
    if (!open || !stack || latest.current.backDismiss === false) return;
    let active = true;
    let unregister: (() => void) | undefined;
    queueMicrotask(() => {
      if (!active) return;
      unregister = stack.register(() => {
        const current = latest.current;
        if (current.backDismiss === false) return;
        if (current.onDismiss) current.onDismiss();
        else (current.actionsRef ?? internal).current?.close();
      });
    });
    return () => {
      active = false;
      unregister?.();
    };
  }, [stack, open]);
  return {
    actionsRef,
    onOpenChange(next, details) {
      options.onOpenChange?.(next, details);
      if (options.open === undefined && !details.isCanceled)
        setTriggerOpen(next);
    },
  };
}

/**
 * For an overlay that pushes its own history entry with `overlayEntryState` instead of `useOverlayBackDismiss`: returns
 * `hold(state)`, which marks that entry as belonging to an overlay that is still open until the returned release is
 * called. A Back that lands on an overlay entry from another URL (say, from `?id=` pushed over a sheet) collapses it to
 * the page below as left behind, unless the overlay still holds it; then Back stops there and the next one closes it.
 * Release when the overlay closes or unmounts, so an entry left behind on a page the person navigated away from is
 * still skipped.
 */
export function useOverlayEntryHold(): (state: unknown) => () => void {
  const stack = useContext(OverlayBackContext);
  return useCallback(
    (state: unknown) => (stack ? stack.hold(state) : () => {}),
    [stack],
  );
}
