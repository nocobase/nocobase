import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 767px)';

/** Phone width (ui.md 4.5): dialogs become bottom sheets and the action bar sticks to the bottom. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || !window.matchMedia) return () => {};
      const query = window.matchMedia(QUERY);
      query.addEventListener('change', onChange);
      return () => query.removeEventListener('change', onChange);
    },
    () =>
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia(QUERY).matches
        : false,
    () => false,
  );
}
