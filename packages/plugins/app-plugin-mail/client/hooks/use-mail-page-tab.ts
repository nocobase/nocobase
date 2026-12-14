import { useCallback, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

/** An application-owned settings tab with a stable key distinct from the built-in keys. */
export interface MailSettingsTab<TKey extends string> {
  readonly key: TKey;
  readonly label: string;
  readonly content: ReactNode;
}

/**
 * The tab the page shows, kept in the address's `tab` parameter through the router so a reload or a shared link opens
 * the same tab, such as the personal Mail accounts page returning from an OAuth Provider. Changing tabs replaces the
 * history entry instead of adding one, and keeps every other parameter.
 */
export function useMailPageTab<TKey extends string>(
  keys: readonly TKey[],
  fallback: TKey,
): readonly [TKey, (key: TKey) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const value = searchParams.get('tab');
  const tab = keys.find((key) => key === value) ?? fallback;
  const select = useCallback(
    (key: TKey) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (key === fallback) next.delete('tab');
          else next.set('tab', key);
          return next;
        },
        { replace: true },
      );
    },
    [fallback, setSearchParams],
  );
  return [tab, select];
}
