import { resolveAppBase } from '@nocobase/app-client';
import {
  ThemeProvider as NextThemesProvider,
  useTheme,
  type ThemeProviderProps,
} from 'next-themes';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import {
  ThemeContext,
  type ThemeContextValue,
  type ThemePreferenceSaver,
} from './theme-context';
import {
  applyThemeColor,
  readThemeDefaults,
  readThemePreference,
  themeStorageKeys,
} from './theme-preferences';
import { themePresets, type ThemePresetId } from './theme-presets';

const validPreset = (
  value: string | null,
  fallback: ThemePresetId,
): ThemePresetId =>
  themePresets.find((item) => item.id === value)?.id ?? fallback;

function ModeStorageSync({
  storageKey,
  defaultTheme,
  signedIn,
}: {
  storageKey: string;
  defaultTheme: string;
  signedIn: { readonly current: unknown };
}): null {
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      // While someone is signed in, the mode follows their account (`ThemeAccountSync`), not this browser's shared
      // first-paint cache, which another tab signed in as someone else may write.
      if (
        signedIn.current &&
        (event.key === storageKey || event.key === null)
      ) {
        event.stopImmediatePropagation();
        return;
      }
      if (
        event.key === null ||
        (event.key === storageKey &&
          event.newValue !== defaultTheme &&
          !['light', 'dark', 'system'].includes(event.newValue ?? ''))
      ) {
        // Consume invalid mode events before next-themes can persist its fallback.
        // Re-dispatch a valid value for its state-only synchronization path.
        // Let clear events through so the preset listener also resets.
        if (event.key === storageKey) event.stopImmediatePropagation();
        queueMicrotask(() => {
          window.dispatchEvent(
            new StorageEvent('storage', {
              key: storageKey,
              newValue: defaultTheme,
            }),
          );
        });
      }
    };
    window.addEventListener('storage', sync, true);
    return () => window.removeEventListener('storage', sync, true);
  }, [defaultTheme, storageKey, signedIn]);
  return null;
}

/** Keeps the browser's toolbar color on the mode actually shown. */
function ThemeColorSync(): null {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme)
      applyThemeColor(resolvedTheme === 'dark' ? 'dark' : 'light');
  }, [resolvedTheme]);
  return null;
}

export function AppThemeProvider({
  children,
  attribute = 'class',
  defaultTheme,
  enableSystem = true,
  storageKey = themeStorageKeys(resolveAppBase()).mode,
  ...props
}: ThemeProviderProps): ReactElement {
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [defaults] = useState(() =>
    readThemeDefaults(themePresets.map(({ id }) => id)),
  );
  const mode = defaultTheme ?? defaults.mode;
  const fallbackPreset = defaults.preset as ThemePresetId;
  const presetKey = themeStorageKeys(resolveAppBase()).preset;
  const [preset, setPreset] = useState(() =>
    validPreset(readThemePreference(presetKey), fallbackPreset),
  );
  // Whoever is signed in saves choices to their account and decides the theme from it; this provider mounts before
  // anyone is, and the browser's own keys only paint the first frame.
  const saver = useRef<ThemePreferenceSaver | null>(null);
  const context = useMemo<ThemeContextValue>(
    () => ({
      preset,
      showPreset: (value) => {
        setPreset(value);
        try {
          localStorage.setItem(presetKey, value);
        } catch {
          /* Keep the in-memory selection. */
        }
      },
      save: (key, value) => saver.current?.(key, value),
      connect: (next) => {
        saver.current = next;
        return () => {
          if (saver.current === next) saver.current = null;
        };
      },
    }),
    [preset, presetKey],
  );
  useEffect(() => {
    document.documentElement.dataset.theme = preset;
  }, [preset]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (saver.current) return;
      if (event.key === presetKey || event.key === null)
        setPreset(validPreset(event.newValue, fallbackPreset));
    };
    window.addEventListener('storage', sync, true);
    return () => window.removeEventListener('storage', sync, true);
  }, [presetKey, fallbackPreset]);
  return (
    <NextThemesProvider
      {...props}
      attribute={attribute}
      defaultTheme={mode}
      enableSystem={enableSystem}
      storageKey={storageKey}
    >
      <ModeStorageSync
        storageKey={storageKey}
        defaultTheme={mode}
        signedIn={saver}
      />
      <ThemeColorSync />
      <ThemeContext.Provider value={context}>{children}</ThemeContext.Provider>
    </NextThemesProvider>
  );
}
