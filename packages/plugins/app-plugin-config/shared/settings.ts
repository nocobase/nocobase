/**
 * Interface and appearance: the `client` settings the application shell reads, and the default language. Each field the
 * route accepts writes the one configuration path named here; a request never names a path.
 */
export const APPEARANCE_FIELDS = {
  title: 'client.app.title',
  favicon: 'client.app.favicon',
  watermark: 'client.app.watermark',
  logoLight: 'client.app.logo.light',
  logoDark: 'client.app.logo.dark',
  logoMark: 'client.app.logo.mark',
  logoMarkDark: 'client.app.logo.markDark',
  defaultColorScheme: 'client.app.defaultColorScheme',
  defaultTheme: 'client.app.defaultTheme',
  sidebarVariant: 'client.layout.sidebarVariant',
  settingsMenuStyle: 'client.layout.settingsMenuStyle',
  systemSettingsEntry: 'client.systemSettings.entry',
  personalSettingsOpenMode: 'client.personalSettings.openMode',
  sidebarFooterTitle: 'client.layout.sidebarFooter.title',
  sidebarFooterSubtitle: 'client.layout.sidebarFooter.subtitle',
  sidebarFooterHref: 'client.layout.sidebarFooter.href',
  defaultLocale: 'i18n.defaultLocale',
} as const;

export type AppearanceField = keyof typeof APPEARANCE_FIELDS;

/** Whether the page shows a setting: a field's own path, or a parent that config.yml sets as one value. */
export function isAppearanceSetting(path: string): boolean {
  return Object.values(APPEARANCE_FIELDS).some(
    (field) => field === path || field.startsWith(`${path}.`),
  );
}
