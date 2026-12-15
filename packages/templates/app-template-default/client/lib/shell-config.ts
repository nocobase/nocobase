import {
  ClientApplicationContext,
  type AppClientConfig,
} from '@nocobase/app-client';
import { useContext, useMemo } from 'react';

import type {
  SettingsMenuStyle,
  SidebarFooterConfig,
  SidebarFooterText,
  SystemSettingsConfig,
  SidebarVariant,
  SystemSettingsEntry,
} from '../config/shell.js';

/**
 * The shell's settings from the `client` section of `config.yml`, read once per page from the configuration the server
 * renders into the HTML, so the first paint already follows them. The server also writes `app.title`, `app.favicon`
 * and the logo's mark (shared-link image) into the page's head (`@nocobase/app-server`'s SPA runtime HTML). A value of the wrong shape falls back to the default
 * rather than breaking the shell.
 */
export interface ShellConfig {
  readonly brand: AppBranding;
  readonly systemSettings: SystemSettingsConfig;
  readonly sidebarFooter: SidebarFooterConfig;
  readonly settingsMenuStyle: SettingsMenuStyle;
  readonly sidebarVariant: SidebarVariant;
}

/** The resolved logo images: each variant names an image, after the fallbacks. */
export interface AppLogo {
  readonly light: string;
  readonly dark: string;
  readonly mark: string;
  readonly markDark: string;
}

export interface AppBranding {
  readonly title: string;
  readonly logo: AppLogo;
  /** Whether the application configured its own logo: a white label, which drops the NocoBase marketing as well. */
  readonly customLogo: boolean;
  readonly watermark: boolean;
}

type ConfigReader = Pick<AppClientConfig, 'get'>;

const DEFAULT_TITLE = 'NocoBase';

/** The NocoBase logo the template ships under `public/assets/`. */
export const DEFAULT_LOGO: AppLogo = Object.freeze({
  light: '/assets/logo.png',
  dark: '/assets/logo-dark.png',
  mark: '/assets/logo-mark.png',
  markDark: '/assets/logo-mark-dark.png',
});

const ENTRIES: readonly SystemSettingsEntry[] = ['sidebar', 'header', 'none'];
const MENU_STYLES: readonly SettingsMenuStyle[] = [
  'collapsible',
  'grouped',
  'submenu',
];
const VARIANTS: readonly SidebarVariant[] = ['sidebar', 'floating', 'inset'];

export function readShellConfig(config: ConfigReader | undefined): ShellConfig {
  return {
    brand: readAppBranding(config),
    systemSettings: readSystemSettings(config),
    sidebarFooter: readSidebarFooter(config),
    settingsMenuStyle: readSettingsMenuStyle(config),
    sidebarVariant: readSidebarVariant(config),
  };
}

export function readAppBranding(config: ConfigReader | undefined): AppBranding {
  const title = config?.get<unknown>('app.title');
  const logo = resolveLogo(config?.get<unknown>('app.logo'));
  const watermark = config?.get<unknown>('app.watermark');
  return {
    title:
      typeof title === 'string' && title.trim() ? title.trim() : DEFAULT_TITLE,
    logo: logo ?? DEFAULT_LOGO,
    customLogo: logo !== undefined,
    // A custom logo next to the NocoBase geometry would give the white label away, so it turns the watermark off
    // unless the application asks for it.
    watermark: typeof watermark === 'boolean' ? watermark : logo === undefined,
  };
}

/**
 * The configured logo (`AppLogoConfig`) with its fallbacks: `dark` and `mark` fall back to `light`, and `markDark` to `mark`, then
 * `dark`, then `light`. A string is every variant. Undefined when nothing usable is configured.
 */
export function resolveLogo(value: unknown): AppLogo | undefined {
  const single = imageUrl(value);
  if (single)
    return { light: single, dark: single, mark: single, markDark: single };
  if (!isRecord(value)) return undefined;
  const light = imageUrl(value.light);
  const dark = imageUrl(value.dark);
  const mark = imageUrl(value.mark);
  const markDark = imageUrl(value.markDark);
  const base = light ?? mark ?? dark ?? markDark;
  if (!base) return undefined;
  return {
    light: base,
    dark: dark ?? base,
    mark: mark ?? base,
    markDark: markDark ?? mark ?? dark ?? base,
  };
}

export function readSystemSettings(
  config: ConfigReader | undefined,
): SystemSettingsConfig {
  const entry = config?.get<unknown>('systemSettings.entry');
  const enabled = config?.get<unknown>('systemSettings.enabled');
  return {
    entry: ENTRIES.includes(entry as SystemSettingsEntry)
      ? (entry as SystemSettingsEntry)
      : 'sidebar',
    enabled: enabled !== false,
  };
}

export function readSidebarFooter(
  config: ConfigReader | undefined,
): SidebarFooterConfig {
  const value = config?.get<unknown>('layout.sidebarFooter');
  if (value === false || value === 'compact') return value;
  if (
    isRecord(value) &&
    typeof value.title === 'string' &&
    value.title.trim()
  ) {
    const href = httpUrl(value.href);
    const text: SidebarFooterText = {
      title: value.title.trim(),
      ...(typeof value.subtitle === 'string' && value.subtitle.trim()
        ? { subtitle: value.subtitle.trim() }
        : {}),
      ...(href ? { href } : {}),
    };
    return text;
  }
  return 'default';
}

/** `client.layout.settingsMenuStyle`: how the settings menus group their categories, `collapsible` unless valid. */
export function readSettingsMenuStyle(
  config: ConfigReader | undefined,
): SettingsMenuStyle {
  const value = config?.get<unknown>('layout.settingsMenuStyle');
  return MENU_STYLES.includes(value as SettingsMenuStyle)
    ? (value as SettingsMenuStyle)
    : 'collapsible';
}

/** `client.layout.sidebarVariant`: the sidebar's container, `sidebar` unless valid. */
export function readSidebarVariant(
  config: ConfigReader | undefined,
): SidebarVariant {
  const value = config?.get<unknown>('layout.sidebarVariant');
  return VARIANTS.includes(value as SidebarVariant)
    ? (value as SidebarVariant)
    : 'sidebar';
}

export type ProductEdition = 'ce' | 'pro' | 'ee';

const EXPLICIT_EDITIONS: Readonly<Record<string, ProductEdition>> = {
  ce: 'ce',
  community: 'ce',
  pro: 'pro',
  professional: 'pro',
  ee: 'ee',
  enterprise: 'ee',
};

const OFFICIAL_TEMPLATE_PREFIX = '@nocobase/app-template-';

const TEMPLATE_SUFFIX_EDITIONS: Readonly<Record<string, ProductEdition>> = {
  default: 'ce',
  pro: 'pro',
  enterprise: 'ee',
  'multi-app': 'ee',
  'sub-app': 'ee',
  'multi-portal': 'ee',
};

/**
 * Resolves the NocoBase product edition badge (`ce` / `pro` / `ee`) from an explicit `nocobase.edition` declaration or
 * the recorded official template package. Custom third-party templates without an edition declaration return undefined.
 */
export function resolveSidebarEdition(
  declaredEdition: unknown,
  templatePackage: string | undefined,
): ProductEdition | undefined {
  if (typeof declaredEdition === 'string') {
    const normalized = declaredEdition.trim().toLowerCase();
    if (Object.hasOwn(EXPLICIT_EDITIONS, normalized)) {
      return EXPLICIT_EDITIONS[normalized];
    }
  }
  if (!templatePackage?.startsWith(OFFICIAL_TEMPLATE_PREFIX)) return undefined;
  const suffix = templatePackage.slice(OFFICIAL_TEMPLATE_PREFIX.length);
  return Object.hasOwn(TEMPLATE_SUFFIX_EDITIONS, suffix)
    ? TEMPLATE_SUFFIX_EDITIONS[suffix]
    : undefined;
}

/** The shell's settings; the defaults where no application is mounted, as in a focused component test. */
export function useShellConfig(): ShellConfig {
  const config = useContext(ClientApplicationContext)?.config;
  return useMemo(() => readShellConfig(config), [config]);
}

/**
 * A logo or icon address the configuration may name: a path served by the application, an `http(s)` URL or an inline
 * image. Anything else, such as a `javascript:` URL, is ignored.
 */
function imageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const url = value.trim();
  if (/^\/(?!\/)/u.test(url) || /^https?:\/\//iu.test(url)) return url;
  if (/^data:image\//iu.test(url)) return url;
  return undefined;
}

function httpUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const url = value.trim();
  if (!url || /\s/u.test(url)) return undefined;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password
      ? url
      : undefined;
  } catch {
    return undefined;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
