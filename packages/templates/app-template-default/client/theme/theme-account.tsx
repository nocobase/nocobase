import { useToaster } from '@nocobase/app-client';
import { useUserPreferenceStore } from '@nocobase/app-plugin-users/client/preferences';
import { useTranslation } from '@nocobase/i18n/client';
import { useTheme } from 'next-themes';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import {
  isColorMode,
  THEME_MODE_PREFERENCE,
  THEME_PRESET_PREFERENCE,
  useThemeContext,
} from './theme-context';
import { readThemeDefaults } from './theme-preferences';
import { themePresets, type ThemePresetId } from './theme-presets';

const noSubscription = () => () => undefined;
const noSnapshot = () => 0;

/**
 * Connects the theme to the signed-in person's account: their saved color mode and preset replace this browser's
 * once the server answers, and whenever they change in another tab; a choice made here is saved to the account. The
 * browser keeps the last choice only so the next first paint matches. A person who never chose gets the application's
 * defaults, not the previous person's choice in this browser. Mount it where someone is signed in.
 */
export function ThemeAccountSync(): null {
  const store = useUserPreferenceStore();
  const context = useThemeContext();
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const toaster = useToaster();
  // oxlint-disable-next-line react/hook-use-state -- Keep the initial value for this mount.
  const [defaults] = useState(() =>
    readThemeDefaults(themePresets.map(({ id }) => id)),
  );
  useSyncExternalStore(
    store?.subscribe ?? noSubscription,
    store?.snapshot ?? noSnapshot,
    noSnapshot,
  );
  const loaded = store?.loaded ?? false;
  const savedMode = loaded ? store?.get(THEME_MODE_PREFERENCE) : undefined;
  const savedPreset = loaded ? store?.get(THEME_PRESET_PREFERENCE) : undefined;

  // Compared without being a dependency: the account's value is applied when it changes, not whenever this browser's
  // choice moves, which another tab may change a moment before its saved value arrives.
  const current = useRef({ theme, preset: context.preset, context, setTheme });
  useLayoutEffect(() => {
    current.current = { theme, preset: context.preset, context, setTheme };
  });

  useEffect(() => {
    if (!loaded) return;
    const mode = isColorMode(savedMode) ? savedMode : defaults.mode;
    if (mode !== current.current.theme) current.current.setTheme(mode);
  }, [loaded, savedMode, defaults.mode]);

  useEffect(() => {
    if (!loaded) return;
    const preset =
      themePresets.find((item) => item.id === savedPreset)?.id ??
      (defaults.preset as ThemePresetId);
    if (preset !== current.current.preset)
      current.current.context.showPreset(preset);
  }, [loaded, savedPreset, defaults.preset]);

  const { connect } = context;
  useEffect(() => {
    if (!store) return;
    return connect((key, value) => {
      // A failed save puts the account's previous value back, which the effects above apply again.
      store.set(key, value).catch(() => {
        toaster.show({
          type: 'error',
          title: t('appearance.saveFailed', {
            defaultValue: 'Unable to save your preference. Please try again.',
          }),
        });
      });
    });
  }, [store, connect, toaster, t]);

  return null;
}
