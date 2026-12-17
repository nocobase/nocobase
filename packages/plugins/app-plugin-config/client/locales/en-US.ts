import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  access: {
    settings: { appearance: 'Interface and appearance' },
    actions: { read: 'View', manage: 'Change' },
  },
  common: { loading: 'Loading' },
  workspace: { leaveTitle: 'Discard unsaved changes?', stay: 'Keep editing' },
  page: {
    retry: 'Retry',
    noStore: {
      description:
        'Change config.yml or environment variables and restart. To allow changes while the application runs, set config.store.type: database.',
    },
  },
  item: {
    reset: 'Reset to default',
    willReset: 'Resets to {{value}}',
  },
  settings: {
    shorthand:
      '{{setting}} is set to {{value}} in config.yml. Remove it there to change it here.',
    leaveDescription: 'Changes that are not saved yet will be lost.',
    leave: 'Discard and leave',
    loadFailed: 'The settings could not be loaded.',
    saved: 'Saved.',
    savedReloading: 'Saved. Reloading the page to apply the change…',
    savedRestart:
      'Saved. The change takes effect after the application restarts.',
    pendingRestart:
      'Some saved changes take effect after the application restarts.',
    invalid: 'Check these values: {{settings}}',
    conflict:
      'Someone else changed the configuration first. Your changes are kept; save again to apply them.',
    save: 'Save',
  },
  draft: { discard: 'Discard' },
  save: { saving: 'Saving…', failed: 'The changes could not be saved.' },
  sections: { client: { title: 'Interface and appearance' } },
  clientPanel: {
    preview: {
      label: 'Live preview',
      unsaved: 'Includes unsaved changes',
      settings: 'System settings',
      inHeader: 'Settings',
    },
    basics: { title: 'Basics' },
    brand: {
      title: 'Brand',
      logo: 'Logo',
      appTitle: 'Application title',
      favicon: 'Browser tab icon',
      imagePlaceholder: '/logo.svg or https://…',
      watermark: 'Show the brand watermark',
      logos: {
        light: 'Logo (light mode)',
        dark: 'Logo (dark mode)',
        mark: 'Logo mark (light mode)',
        markDark: 'Logo mark (dark mode)',
      },
    },
    appearance: {
      title: 'Color scheme and theme',
      scheme: 'Default color scheme',
      schemes: {
        system: { title: 'Follow the system' },
        light: { title: 'Light' },
        dark: { title: 'Dark' },
      },
      theme: 'Default theme',
      themes: { default: { title: 'Spacious' }, compact: { title: 'Compact' } },
    },
    layout: {
      title: 'Navigation and layout',
      sidebar: 'Sidebar style',
      sidebars: {
        sidebar: { title: 'Against the edge' },
        floating: { title: 'Floating' },
        inset: { title: 'Inset' },
      },
      entry: 'System settings entry',
      entries: {
        sidebar: { title: 'Sidebar, bottom left' },
        header: { title: 'Header, beside the avatar' },
        none: { title: 'Hidden', description: 'Open it from its address only' },
      },
      openModes: { page: 'Page', dialog: 'Dialog' },
      footer: 'Sidebar footer',
      footerTitle: 'Title',
      footerSubtitle: 'Subtitle',
      footerHref: 'Link',
    },
  },
  panel: { readOnly: 'Read-only' },
  catalog: {
    defaultLocale: { title: 'Default language' },
    personalSettingsOpenMode: { title: 'Personal settings open mode' },
    sidebarFooterTitle: { title: 'Sidebar footer title' },
    sidebarFooterSubtitle: { title: 'Sidebar footer subtitle' },
    sidebarFooterHref: { title: 'Sidebar footer link' },
  },
};

export type ConfigClientResource = LocaleResource<typeof enUS>;

export default enUS;
