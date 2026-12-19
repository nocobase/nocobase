/**
 * Keeps an element above a phone's soft keyboard. Browsers that shrink the layout viewport with the keyboard (Android
 * Chrome under `interactive-widget=resizes-content`) need nothing: a `dvh` height follows. iOS Safari and other WebKit
 * browsers shrink only the visual viewport and may scroll it down (`visualViewport.offsetTop > 0`) to reveal the
 * focused field, which would push the element's top off screen and leave its composer under the keyboard. On a phone
 * (below 768px, not zoomed) while only the visual viewport has shrunk, the element is placed exactly over the visible
 * area — its top at the viewport's offset and its height the viewport's — without the home indicator's inset the
 * keyboard already covers, and carries `data-keyboard`. Everything it changed is restored when the keyboard closes or
 * the element goes.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

/** How much shorter than the window the visible area must be to count as a keyboard, not a toolbar sliding in. */
const KEYBOARD_THRESHOLD = 60;

export function useKeyboardFit(): (element: HTMLElement | null) => void {
  const elementRef = useRef<HTMLElement | null>(null);
  const [attached, setAttached] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = elementRef.current;
    if (!element || !viewport) return;
    const { style, dataset } = element;
    const restore = (): void => {
      style.top = '';
      style.height = '';
      style.maxHeight = '';
      style.paddingBottom = '';
      delete dataset.keyboard;
    };
    const fit = (): void => {
      const keyboard =
        window.matchMedia('(max-width: 767px)').matches &&
        viewport.scale === 1 &&
        viewport.height < window.innerHeight - KEYBOARD_THRESHOLD;
      if (!keyboard) return restore();
      const height = `${Math.max(0, viewport.height)}px`;
      style.top = `${Math.max(0, viewport.offsetTop)}px`;
      style.height = height;
      style.maxHeight = height;
      style.paddingBottom = '0px';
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
