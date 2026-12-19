import { useCallback, useEffect, useRef, useState } from 'react';

/** How much shorter than the window the visible area must be to count as a keyboard, not a toolbar sliding in. */
const KEYBOARD_THRESHOLD = 60;

/**
 * Keeps the application shell over the part of a phone's screen the soft keyboard leaves visible.
 *
 * `index.html` asks for `interactive-widget=resizes-content`, so Android Chrome shrinks the layout viewport with the
 * keyboard and the shell's `h-dvh` follows on its own. iOS Safari and other WebKit browsers ignore it: they shrink only
 * the visual viewport and scroll it down (`visualViewport.offsetTop > 0`) to reveal the focused field, which carries the
 * sticky header and a page's own title bar off the top of the screen. There, on a phone (below 768px, not zoomed)
 * while only the visual viewport has shrunk, the shell is fixed over `[offsetTop, offsetTop + height]` and carries
 * `data-keyboard`, so the header stays at the top and the page between it and the keyboard shrinks instead. Everything
 * it changed is removed when the keyboard closes or the shell unmounts.
 */
export function useShellKeyboardFit(): (element: HTMLElement | null) => void {
  const elementRef = useRef<HTMLElement | null>(null);
  const [attached, setAttached] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = elementRef.current;
    if (!element || !viewport) return;
    const { style, dataset } = element;
    const restore = (): void => {
      style.position = '';
      style.top = '';
      style.left = '';
      style.right = '';
      style.height = '';
      delete dataset.keyboard;
    };
    const fit = (): void => {
      // When the layout viewport shrinks too, `window.innerHeight` follows the keyboard and nothing needs to move.
      const keyboard =
        window.matchMedia('(max-width: 767px)').matches &&
        viewport.scale === 1 &&
        viewport.height < window.innerHeight - KEYBOARD_THRESHOLD;
      if (!keyboard) return restore();
      style.position = 'fixed';
      style.top = `${Math.max(0, viewport.offsetTop)}px`;
      style.left = '0px';
      style.right = '0px';
      style.height = `${Math.max(0, viewport.height)}px`;
      dataset.keyboard = '';
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      restore();
    };
  }, [attached]);
  return useCallback((next: HTMLElement | null) => {
    if (elementRef.current === next) return;
    elementRef.current = next;
    setAttached((count) => count + 1);
  }, []);
}
