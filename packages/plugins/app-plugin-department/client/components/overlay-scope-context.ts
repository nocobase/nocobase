import { createContext, type Context } from 'react';

/** The region a route drawer or dialog keeps to instead of covering the page. */
export interface OverlayScope {
  /** Where the panel and its backdrop mount: inside the region, beside its content. */
  readonly container: HTMLElement;
  /** Makes the region's content inert while a panel is open; call the result when it closes. */
  readonly hold: () => () => void;
  /** Where focus was before the open panel took it. */
  readonly opener: () => HTMLElement | undefined;
  readonly returnFocus?: () => HTMLElement | null | undefined;
}

export const OverlayScopeContext: Context<OverlayScope | null> =
  createContext<OverlayScope | null>(null);

export function createOverlayScope(
  content: HTMLElement,
  container: HTMLElement,
  onOpenChange: (open: boolean) => void,
): OverlayScope {
  let panels = 0;
  let opener: HTMLElement | undefined;
  return {
    container,
    opener: () => opener,
    // Set on the element at once rather than on the next render: a closing panel returns focus into the content.
    hold: () => {
      const focused = document.activeElement;
      // A panel that replaces its loading state opens with nothing focused; the element that opened it still counts.
      if (
        focused instanceof HTMLElement &&
        focused !== document.body &&
        !container.contains(focused)
      )
        opener = focused;
      panels += 1;
      content.setAttribute('inert', '');
      onOpenChange(true);
      return () => {
        panels -= 1;
        if (panels > 0) return;
        content.removeAttribute('inert');
        onOpenChange(false);
      };
    },
  };
}
