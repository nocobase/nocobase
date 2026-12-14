import { defineAppConfig } from '@nocobase/app-server/config';
import { themePresets } from '../../client/theme/theme-presets.js';

const schemes = ['light', 'dark', 'system'];
const themes: readonly string[] = themePresets.map(({ id }) => id);
const modes = ['page', 'dialog'];
const entries = ['sidebar', 'header', 'none'];
const menuStyles = ['collapsible', 'grouped', 'submenu'];
const sidebarVariants = ['sidebar', 'floating', 'inset'];
const imageUrlPattern = /^(?:\/(?![/\\])|https?:\/\/.+|data:image\/.+)/iu;
const logoVariants = ['light', 'dark', 'mark', 'markDark'] as const;

interface ClientLogoVariants {
  readonly light?: string;
  readonly dark?: string;
  readonly mark?: string;
  readonly markDark?: string;
}

interface ClientSidebarFooterText {
  readonly title?: string;
  readonly subtitle?: string;
  readonly href?: string;
}

interface ClientSettings {
  readonly app?: {
    readonly title?: string;
    readonly defaultColorScheme?: string;
    readonly defaultTheme?: string;
    readonly logo?: string | ClientLogoVariants;
    readonly favicon?: string;
    readonly watermark?: boolean;
  };
  readonly personalSettings?: { readonly openMode?: string };
  readonly systemSettings?: { readonly entry?: string };
  readonly layout?: {
    readonly sidebarFooter?:
      'default' | 'compact' | false | ClientSidebarFooterText;
    readonly settingsMenuStyle?: string;
    readonly sidebarVariant?: string;
  };
}

const fields = {
  'app.title': {
    type: 'string',
    description: 'Application title in the browser.',
  },
  'app.defaultColorScheme': {
    type: 'string',
    description: 'Color scheme before a user chooses one.',
    enum: schemes,
  },
  'app.defaultTheme': {
    type: 'string',
    description: 'Theme preset before a user chooses one.',
    enum: themes,
  },
  'app.logo.light': {
    type: 'string',
    description: 'Full logo path, HTTP(S) URL or inline image for light mode.',
  },
  'app.logo.dark': {
    type: 'string',
    description: 'Full logo path, HTTP(S) URL or inline image for dark mode.',
  },
  'app.logo.mark': {
    type: 'string',
    description:
      'Square mark path, HTTP(S) URL or inline image for light mode.',
  },
  'app.logo.markDark': {
    type: 'string',
    description: 'Square mark path, HTTP(S) URL or inline image for dark mode.',
  },
  'app.favicon': {
    type: 'string',
    description: 'Browser tab icon path, HTTP(S) URL or inline image.',
  },
  'app.watermark': {
    type: 'boolean',
    description: 'Show the background watermark.',
  },
  'personalSettings.openMode': {
    type: 'string',
    description:
      'Open personal settings as a dedicated page or a dialog over the current page.',
    enum: modes,
  },
  'systemSettings.entry': {
    type: 'string',
    description: 'Where to show the System settings entry.',
    enum: entries,
  },
  'layout.sidebarFooter.title': {
    type: 'string',
    description: 'Custom sidebar footer title.',
  },
  'layout.sidebarFooter.subtitle': {
    type: 'string',
    description: 'Custom sidebar footer subtitle.',
  },
  'layout.sidebarFooter.href': {
    type: 'string',
    description: 'HTTP(S) link opened from the sidebar footer title.',
  },
  'layout.settingsMenuStyle': {
    type: 'string',
    description: 'How the settings menus group their categories.',
    enum: menuStyles,
  },
  'layout.sidebarVariant': {
    type: 'string',
    description: 'Sidebar container style.',
    enum: sidebarVariants,
  },
} as const;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidImageUrl(value: unknown): value is string {
  return typeof value === 'string' && imageUrlPattern.test(value.trim());
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || /\s/u.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

export default defineAppConfig<ClientSettings>({
  defaults: { personalSettings: { openMode: 'page' } },
  fields,
  writable: Object.keys(fields),
  apply: Object.fromEntries(
    Object.keys(fields).map((path) => [path, 'live' as const]),
  ),
  liveMode: 'read-on-use',
  validate({ app, personalSettings, systemSettings, layout }, context) {
    if (
      app?.title !== undefined &&
      (typeof app.title !== 'string' || !app.title.trim())
    )
      context.error('app.title', 'must be a non-empty string.');
    if (app?.watermark !== undefined && typeof app.watermark !== 'boolean')
      context.error('app.watermark', 'must be true or false.');
    if (app?.favicon !== undefined && !isValidImageUrl(app.favicon))
      context.error(
        'app.favicon',
        'Use a root-relative path, HTTP(S) URL or inline image.',
      );
    if (isPlainRecord(app?.logo)) {
      for (const variant of logoVariants) {
        const value = app.logo[variant];
        if (value !== undefined && !isValidImageUrl(value))
          context.error(
            `app.logo.${variant}`,
            'Use a root-relative path, HTTP(S) URL or inline image.',
          );
      }
    }
    if (isPlainRecord(layout?.sidebarFooter)) {
      const { title, subtitle, href } = layout.sidebarFooter;
      if (title !== undefined && (typeof title !== 'string' || !title.trim()))
        context.error(
          'layout.sidebarFooter.title',
          'must be a non-empty string.',
        );
      if (title === undefined && (subtitle !== undefined || href !== undefined))
        context.error(
          'layout.sidebarFooter.title',
          'must be set when subtitle or href is configured.',
        );
      if (
        subtitle !== undefined &&
        (typeof subtitle !== 'string' || !subtitle.trim())
      )
        context.error(
          'layout.sidebarFooter.subtitle',
          'must be a non-empty string.',
        );
      if (href !== undefined && !isValidHttpUrl(href))
        context.error('layout.sidebarFooter.href', 'Use an HTTP(S) URL.');
    }
    for (const [path, value, choices] of [
      ['app.defaultColorScheme', app?.defaultColorScheme, schemes],
      ['app.defaultTheme', app?.defaultTheme, themes],
      ['personalSettings.openMode', personalSettings?.openMode, modes],
      ['systemSettings.entry', systemSettings?.entry, entries],
      ['layout.settingsMenuStyle', layout?.settingsMenuStyle, menuStyles],
      ['layout.sidebarVariant', layout?.sidebarVariant, sidebarVariants],
    ] as const) {
      if (value !== undefined && !choices.includes(value))
        context.error(path, `Use one of ${choices.join(', ')}.`);
    }
  },
});
