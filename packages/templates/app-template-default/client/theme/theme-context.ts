import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { createContext, useContext } from 'react';

import type { ThemePresetId } from './theme-presets';

export const COLOR_MODES = ['light', 'dark', 'system'] as const;
export type ColorMode = (typeof COLOR_MODES)[number];

/** The icon of each color mode, shared by the account menu and Preferences. */
export const COLOR_MODE_ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
} as const;

export function isColorMode(value: unknown): value is ColorMode {
  return (COLOR_MODES as readonly unknown[]).includes(value);
}

/** The signed-in person's preference keys the two choices are saved under (Users' `/api/users/me/preferences`). */
export const THEME_MODE_PREFERENCE = 'theme.mode';
export const THEME_PRESET_PREFERENCE = 'theme.preset';
export type ThemePreferenceKey =
  typeof THEME_MODE_PREFERENCE | typeof THEME_PRESET_PREFERENCE;

/** Saves a choice to the signed-in person's account. */
export type ThemePreferenceSaver = (
  key: ThemePreferenceKey,
  value: string,
) => void;

export interface ThemeContextValue {
  readonly preset: ThemePresetId;
  /** Shows a preset without saving it anywhere but this browser, as applying the account's choice does. */
  readonly showPreset: (value: ThemePresetId) => void;
  /** Saves a choice to the account, when someone signed in has connected one. */
  readonly save: ThemePreferenceSaver;
  /** Connects the signed-in person's account; returns the disconnection. */
  readonly connect: (saver: ThemePreferenceSaver) => () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeContext(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('Theme preferences require AppThemeProvider.');
  return value;
}

export interface AppTheme {
  /** The chosen color mode. */
  readonly mode: ColorMode;
  /** The mode actually shown: the system's when the choice is `system`. */
  readonly resolvedMode: 'light' | 'dark';
  readonly setMode: (value: ColorMode) => void;
  readonly preset: ThemePresetId;
  readonly setPreset: (value: ThemePresetId) => void;
}

/**
 * The viewer's color mode and theme preset. A choice applies at once, is kept in this browser for the next first
 * paint, and is saved to the signed-in person's account so it follows them to other browsers.
 */
export function useAppTheme(): AppTheme {
  const context = useThemeContext();
  const { theme, resolvedTheme, setTheme } = useTheme();
  return {
    mode: isColorMode(theme) ? theme : 'system',
    resolvedMode: resolvedTheme === 'dark' ? 'dark' : 'light',
    setMode: (value) => {
      setTheme(value);
      context.save(THEME_MODE_PREFERENCE, value);
    },
    preset: context.preset,
    setPreset: (value) => {
      context.showPreset(value);
      context.save(THEME_PRESET_PREFERENCE, value);
    },
  };
}
