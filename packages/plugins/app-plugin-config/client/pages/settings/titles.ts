/** The label the appearance form gives each setting a save may be refused for. */
const TITLES: Readonly<Record<string, string>> = {
  'client.app.title': 'clientPanel.brand.appTitle',
  'client.app.favicon': 'clientPanel.brand.favicon',
  'client.app.watermark': 'clientPanel.brand.watermark',
  'client.app.logo.light': 'clientPanel.brand.logos.light',
  'client.app.logo.dark': 'clientPanel.brand.logos.dark',
  'client.app.logo.mark': 'clientPanel.brand.logos.mark',
  'client.app.logo.markDark': 'clientPanel.brand.logos.markDark',
  'client.app.defaultColorScheme': 'clientPanel.appearance.scheme',
  'client.app.defaultTheme': 'clientPanel.appearance.theme',
  'client.layout.sidebarVariant': 'clientPanel.layout.sidebar',
  'client.layout.settingsMenuStyle': 'catalog.settingsMenuStyle.title',
  'client.systemSettings.entry': 'clientPanel.layout.entry',
  'client.personalSettings.openMode': 'catalog.personalSettingsOpenMode.title',
  'client.layout.sidebarFooter.title': 'catalog.sidebarFooterTitle.title',
  'client.layout.sidebarFooter.subtitle': 'catalog.sidebarFooterSubtitle.title',
  'client.layout.sidebarFooter.href': 'catalog.sidebarFooterHref.title',
  'i18n.defaultLocale': 'catalog.defaultLocale.title',
};

export function appearanceTitleKey(path: string): string | undefined {
  return TITLES[path];
}
