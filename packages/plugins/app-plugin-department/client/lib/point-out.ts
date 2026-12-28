/** The room kept below an element pointed out: a phone shows its toasts there, over the end of the page. */
const TOAST_ROOM = '8rem';

/** Scrolls to an element and tints it for a moment, so the viewer sees where they were sent. */
export function pointOut(element: HTMLElement): void {
  element.style.scrollMarginBottom = TOAST_ROOM;
  element.scrollIntoView?.({ block: 'nearest' });
  const tint =
    'color-mix(in oklab, var(--color-primary, currentColor) 16%, transparent)';
  element.animate?.(
    [
      { backgroundColor: tint },
      { backgroundColor: tint, offset: 0.6 },
      { backgroundColor: 'transparent' },
    ],
    { duration: 2000, easing: 'ease-out' },
  );
}
