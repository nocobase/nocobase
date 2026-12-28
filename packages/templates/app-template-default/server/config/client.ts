import { defineAppConfig, envString } from '@nocobase/app-server/config';
import {
  allowsCustomSidebarFooter,
  appEdition,
  type ProductEdition,
} from '../../client/lib/edition.js';
import { themePresets } from '../../client/theme/theme-presets.js';

const schemes = ['light', 'dark', 'system'];
const themes: readonly string[] = themePresets.map(({ id }) => id);
const modes = ['page', 'dialog'];
const entries = ['sidebar', 'header', 'none'];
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
    /** An image, `''` for none, or `true` / `false` as earlier versions stored them. */
    readonly watermark?: string | boolean;
  };
  readonly personalSettings?: { readonly openMode?: string };
  readonly systemSettings?: { readonly entry?: string };
  readonly partner?: { readonly code?: string };
  readonly layout?: {
    readonly sidebarFooter?:
      'default' | 'compact' | false | ClientSidebarFooterText;
    /** Deprecated legacy field kept silently accepted for existing `config.yml` files. */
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
    type: 'string',
    // Earlier versions stored a switch here, which config.yml may still hold; the page writes an image or '' over it.
    types: ['string', 'boolean'],
    description:
      'Background watermark path, HTTP(S) URL or inline image; empty for none. Left out, the NocoBase watermark.',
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
  'layout.sidebarVariant': {
    type: 'string',
    description: 'Sidebar container style.',
    enum: sidebarVariants,
  },
} as const;

/** The sidebar footer's own text, a Professional and Enterprise feature: Community declares none of it. */
const footerFields = {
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
} as const;

/** Set where the application is deployed, so no settings page writes it. */
const deploymentFields = {
  'partner.code': {
    type: 'string',
    description:
      'Referral code of the NocoBase partner who provides this application, such as NB12AB34.',
  },
} as const;

const partnerCodePattern = /^NB[A-Z0-9]{6}$/iu;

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

/**
 * The `client` section for an application of the given edition. Only Professional and Enterprise declare the sidebar
 * footer's own text; in Community the shell ignores it, so a value left in `config.yml` is not validated either.
 */
export function clientConfig(edition: ProductEdition | undefined) {
  const customFooter = allowsCustomSidebarFooter(edition);
  const declared = customFooter ? { ...fields, ...footerFields } : fields;
  return defineAppConfig<ClientSettings>({
    defaults: { personalSettings: { openMode: 'page' } },
    fields: { ...declared, ...deploymentFields },
    writable: Object.keys(declared),
    apply: Object.fromEntries(
      Object.keys(declared).map((path) => [path, 'live' as const]),
    ),
    liveMode: 'read-on-use',
    env: {
      NOCOBASE_PARTNER_CODE: envString('partner.code', {
        description:
          'Referral code of the NocoBase partner who provides this application, such as NB12AB34. System settings › Edition and support adds it to its Customer Portal link.',
      }),
    },
    validate(
      { app, personalSettings, systemSettings, layout, partner },
      context,
    ) {
      if (
        app?.title !== undefined &&
        (typeof app.title !== 'string' || !app.title.trim())
      )
        context.error('app.title', 'must be a non-empty string.');
      // `true` and `false` are how earlier versions showed or hid the NocoBase watermark, and keep doing so.
      if (
        app?.watermark !== undefined &&
        typeof app.watermark !== 'boolean' &&
        !(typeof app.watermark === 'string' && !app.watermark.trim()) &&
        !isValidImageUrl(app.watermark)
      )
        context.error(
          'app.watermark',
          'Use a root-relative path, HTTP(S) URL or inline image, or leave it empty for no watermark.',
        );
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
      if (customFooter && isPlainRecord(layout?.sidebarFooter)) {
        const { title, subtitle, href } = layout.sidebarFooter;
        if (title !== undefined && (typeof title !== 'string' || !title.trim()))
          context.error(
            'layout.sidebarFooter.title',
            'must be a non-empty string.',
          );
        if (
          title === undefined &&
          (subtitle !== undefined || href !== undefined)
        )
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
      // A mistyped code only leaves the partner out of the link, so it never keeps the application from starting.
      const code: unknown = partner?.code;
      if (
        code !== undefined &&
        code !== '' &&
        !(typeof code === 'string' && partnerCodePattern.test(code.trim()))
      )
        context.warning(
          'partner.code',
          'Use the referral code from Customer Portal, NB and six letters or digits; this one is ignored.',
        );
      for (const [path, value, choices] of [
        ['app.defaultColorScheme', app?.defaultColorScheme, schemes],
        ['app.defaultTheme', app?.defaultTheme, themes],
        ['personalSettings.openMode', personalSettings?.openMode, modes],
        ['systemSettings.entry', systemSettings?.entry, entries],
        ['layout.sidebarVariant', layout?.sidebarVariant, sidebarVariants],
      ] as const) {
        if (value !== undefined && !choices.includes(value))
          context.error(path, `Use one of ${choices.join(', ')}.`);
      }
    },
  });
}

export default clientConfig(appEdition);
