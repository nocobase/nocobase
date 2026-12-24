import { useSyncExternalStore } from 'react';

/** Whether the window matches a media query; `false` where the browser cannot tell. */
function useMediaQuery(media: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const query = window.matchMedia(media);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    },
    () =>
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia(media).matches
        : false,
    () => false,
  );
}

/** Phone width (ui.md 4.5): dialogs become bottom sheets and the action bar sticks to the bottom. */
export const useIsMobile = (): boolean => useMediaQuery('(max-width: 767px)');

/** Wide enough for a list and the selected document side by side (Tailwind's `lg`). */
export const useIsWide = (): boolean => useMediaQuery('(min-width: 1024px)');
