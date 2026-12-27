/** Scrolls to an element and tints it for a moment, so the viewer sees where they were sent. */
export function pointOut(element: Element): void {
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
