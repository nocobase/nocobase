import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type Context,
  type RefObject,
} from 'react';
import type { Location, Navigator } from 'react-router';
import {
  isOverlayEntryChange,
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

  constructor(
    private readonly navigator: Navigator,
    private readonly location: RefObject<Location>,
    private readonly basename: string,
    private readonly pending: RefObject<boolean>,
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
  }

  register(dismiss: () => void): (() => void) | undefined {
    if (
      this.pending.current ||
      window.innerWidth >= 768 ||
      !(
        window.navigator.userActivation?.isActive ??
        performance.now() - this.lastGesture < 400
      )
    )
      return;
    const location = this.location.current;
    const depth =
      (this.layers.at(-1)?.depth ?? overlayEntryDepth(location.state)) + 1;
    const state = overlayEntryState(location, depth);
    if (!overlayEntryDepth(state)) return;
    const layer = { depth, dismiss, closed: false };
    this.layers.push(layer);
    const pathname =
      location.pathname === '/'
        ? this.basename
        : this.basename.replace(/\/$/, '') + location.pathname;
    this.navigator.push(
      { pathname, search: location.search, hash: location.hash },
      state,
    );

    return () => {
      layer.closed = true;
      // Closing a parent can unmount its entire subtree. Only traverse the closed suffix once.
      queueMicrotask(() => this.cleanup());
    };
  }

  private cleanup(): void {
    let count = 0;
    while (this.layers.at(-1)?.closed) {
      this.layers.pop();
      count++;
    }
    if (count) this.navigator.go(-count);
  }

  accept(from: Location, to: Location): void {
    if (!isOverlayEntryChange(from, to)) {
      if (from.key !== to.key) this.reset();
      return;
    }
    // Consume before requesting dismissal. A locked layer may stay open, without restoring the entry.
    const depth = overlayEntryDepth(to.state);
    while ((this.layers.at(-1)?.depth ?? 0) > depth) {
      const layer = this.layers.pop();
      if (!layer) break;
      if (!layer.closed) layer.dismiss();
    }
    this.cleanup();
  }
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
