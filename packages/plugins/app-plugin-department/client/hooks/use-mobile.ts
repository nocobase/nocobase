import { useSyncExternalStore } from 'react';

const QUERY = '(max-width: 767px)';

function subscribe(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/** Whether the viewport is phone-sized (below 768px), where the pages show cards, a department bar and bottom sheets. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribe,
    () =>
      typeof window !== 'undefined' && !!window.matchMedia
        ? window.matchMedia(QUERY).matches
        : false,
    () => false,
  );
}
