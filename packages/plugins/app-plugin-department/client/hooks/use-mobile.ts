import { useSyncExternalStore } from 'react';

const PHONE = '(max-width: 767px)';
/** Below Tailwind's `sm`, where a picker dialog is docked to the bottom edge. */
const PHONE_SHEET = '(max-width: 639px)';

function subscribeTo(query: string): (onChange: () => void) => () => void {
  return (onChange) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const media = window.matchMedia(query);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  };
}

function matches(query: string): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia(query).matches
  );
}

const subscribePhone = subscribeTo(PHONE);
const subscribePhoneSheet = subscribeTo(PHONE_SHEET);

/** Whether the viewport is phone-sized (below 768px), where the pages show cards, a department bar and bottom sheets. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribePhone,
    () => matches(PHONE),
    () => false,
  );
}

/** Whether a picker dialog is docked to the bottom edge (below 640px) rather than centered. */
export function usePhoneSheet(): boolean {
  return useSyncExternalStore(
    subscribePhoneSheet,
    () => matches(PHONE_SHEET),
    () => false,
  );
}
