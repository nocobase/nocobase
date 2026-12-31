import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  fileUsage: 'Brand images',
  access: {
    settings: { appearance: 'Appearance' },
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
    valueRefused: 'This value was not accepted.',
    invalid: 'Check these values: {{settings}}',
    conflict:
      'Someone else changed the configuration first. Your changes are kept; save again to apply them.',
    save: 'Save',
  },
  draft: { discard: 'Discard' },
  save: { saving: 'Saving…', failed: 'The changes could not be saved.' },
  sections: {
    client: {
      title: 'Appearance',
      description:
        'Set the application name, brand images, default appearance and navigation layout.',
    },
  },
  clientPanel: {
    preview: {
      scheme: 'Preview color scheme',
      sidebar: 'Preview sidebar',
      expanded: 'Expanded',
      collapsed: 'Collapsed',
      label: 'Live preview',
      unsaved: 'Includes unsaved changes',
      settings: 'System settings',
      inHeader: 'Settings',
    },
    basics: { title: 'Basics' },
    brand: {
      hint: 'Upload an image, enter an HTTPS address or use a local path.\nThe local file public/logo.svg is /logo.svg.',
      hintNoUploads:
        'Enter an HTTPS address or a local path. Uploading needs a default file storage disk.\nThe local file public/logo.svg is /logo.svg.',
      darkPreview: 'Dark preview',
      watermarkBuiltin: 'Default: NocoBase',
      watermarkNone: 'Empty: no watermark',
      watermarkHide: 'Hide the watermark',
      fallbacks: {
        dark: 'Not set: uses the light logo',
        mark: 'Not set: uses the light logo',
        markDark: 'Not set: uses the light mark',
      },
      image: {
        upload: 'Upload',
        invalid:
          'A local path starts with /, such as /logo.svg, or use an https:// link',
        failed: 'The image could not be loaded. Check the address.',
        type: 'Use a PNG, JPEG, WebP, SVG or ICO image.',
        size: 'The image may be at most 2 MB.',
        uploadFailed: 'The image could not be uploaded. Try again.',
      },
      title: 'Brand',
      logo: 'Logo',
      appTitle: 'Application title',
      favicon: 'Browser tab icon',
      imagePlaceholder: '/logo.svg or https://…',
      watermark: 'Brand watermark',
      logos: {
        light: 'Logo (light mode)',
        dark: 'Logo (dark mode)',
        mark: 'Logo mark (light mode)',
        markDark: 'Logo mark (dark mode)',
      },
    },
    appearance: {
      hint: 'Personal preferences take precedence over these defaults.',
      preferences: 'Go to Preferences',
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
      openModeHint: 'How personal settings open from the account menu',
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
        none: {
          title: 'Hidden',
          description:
            'Save the System settings address before hiding the entry.',
        },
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
