import { defineAppConfig } from '@nocobase/app-server/config';
import { themePresets } from '../../client/theme/theme-presets.js';

const schemes = ['light', 'dark', 'system'];
const themes: readonly string[] = themePresets.map(({ id }) => id);
const modes = ['page', 'dialog'];
const entries = ['sidebar', 'header', 'none'];

interface ClientSettings {
  readonly app?: {
    readonly title?: string;
    readonly defaultColorScheme?: string;
    readonly defaultTheme?: string;
    readonly favicon?: string;
    readonly watermark?: boolean;
  };
  readonly personalSettings?: { readonly openMode?: string };
  readonly systemSettings?: { readonly entry?: string };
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
} as const;

export default defineAppConfig<ClientSettings>({
  defaults: { personalSettings: { openMode: 'page' } },
  fields,
  writable: Object.keys(fields),
  apply: Object.fromEntries(
    Object.keys(fields).map((path) => [path, 'live' as const]),
  ),
  liveMode: 'read-on-use',
  validate({ app, personalSettings, systemSettings }, context) {
    if (
      app?.title !== undefined &&
      (typeof app.title !== 'string' || !app.title.trim())
    )
      context.error('app.title', 'must be a non-empty string.');
    if (app?.watermark !== undefined && typeof app.watermark !== 'boolean')
      context.error('app.watermark', 'must be true or false.');
    if (
      app?.favicon !== undefined &&
      (typeof app.favicon !== 'string' ||
        !/^(?:\/(?![/\\])|https?:\/\/.+|data:image\/.+)/iu.test(
          app.favicon.trim(),
        ))
    )
      context.error(
        'app.favicon',
        'Use a root-relative path, HTTP(S) URL or inline image.',
      );
    for (const [path, value, choices] of [
      ['app.defaultColorScheme', app?.defaultColorScheme, schemes],
      ['app.defaultTheme', app?.defaultTheme, themes],
      ['personalSettings.openMode', personalSettings?.openMode, modes],
      ['systemSettings.entry', systemSettings?.entry, entries],
    ] as const) {
      if (value !== undefined && !choices.includes(value))
        context.error(path, `Use one of ${choices.join(', ')}.`);
    }
  },
});
