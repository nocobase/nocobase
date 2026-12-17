/**
 * Keeps a fixed overlay element inside the visible viewport when a phone's soft keyboard opens. Mobile browsers that
 * shrink only the visual viewport (such as iOS Safari / WebKit) may also pan it downward (`visualViewport.offsetTop > 0`),
 * which pushes fixed top headers off-screen while leaving the bottom composer covered. On a phone (below 768px, not
 * zoomed) when only the visual viewport shrinks, the element is pinned to `[offsetTop, offsetTop + height]`, drops its
 * bottom safe-area inset that the keyboard already covers, and carries `data-keyboard`; elsewhere (including browsers
 * that resize the layout viewport via `interactive-widget=resizes-content`) it keeps the height its layout gives it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export function useKeyboardFit(): (element: HTMLElement | null) => void {
  const elementRef = useRef<HTMLElement | null>(null);
  const [attached, setAttached] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = elementRef.current;
    if (!element || !viewport) return;
    const { style, dataset } = element;
    const fit = (): void => {
      const keyboard =
        window.matchMedia('(max-width: 767px)').matches &&
        viewport.scale === 1 &&
        viewport.height < window.innerHeight - 60;
      if (keyboard) {
        const height = `${Math.max(0, viewport.height)}px`;
        style.top = `${Math.max(0, viewport.offsetTop)}px`;
        style.height = height;
        style.maxHeight = height;
        style.paddingBottom = '0px';
        dataset.keyboard = '';
      } else {
        style.top = '';
        style.height = '';
        style.maxHeight = '';
        style.paddingBottom = '';
        delete dataset.keyboard;
      }
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      style.top = '';
      style.height = '';
      style.maxHeight = '';
      style.paddingBottom = '';
      delete dataset.keyboard;
    };
  }, [attached]);
  return useCallback((next: HTMLElement | null) => {
    if (elementRef.current === next) return;
    elementRef.current = next;
    setAttached((count) => count + 1);
  }, []);
}
