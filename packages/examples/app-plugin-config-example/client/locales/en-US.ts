import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  navigation: {
    title: 'Configuration example',
    description: 'Zero-template server and client configuration example',
  },
  access: {
    resourceTitle: 'Example configuration',
    resourceDescription:
      'Manage example limits, server secret, and named providers.',
    actions: {
      read: 'Read example configuration',
      manage: 'Manage example configuration',
    },
  },
  page: {
    title: 'Configuration example',
    subtitle:
      'Demonstrates zero-template plugin configuration, live runtime updates, sealed secrets, named providers, and client hooks.',
    loading: 'Loading configuration...',
    loadError: 'Unable to load settings.',
    refresh: 'Refresh',
    storeBadge: 'Store: {{name}}',
    storeDisabledNotice:
      'Runtime configuration store is disabled ({{name}}). Edit config.yml or environment variables instead.',
    tabs: {
      basic: 'Basic settings',
      providers: 'Named providers',
    },
  },
  server: {
    title: 'Server configuration',
    revision: 'Rev {{rev}}',
    timeoutLabel: 'Request timeout (ms)',
    restartRequired: 'Restart required',
    enabledLabel: 'Enable example feature',
    publicLive: 'Public, live',
    pageSizeLabel: 'Items per page (1 to 100)',
    apiSecretLabel: 'API secret',
    serverSecret: 'Server secret',
    apiSecretRedacted: '[redacted] Enter a new secret to rotate',
    apiSecretPlaceholder: 'Enter API secret',
    reset: 'Reset',
    defaultProviderLabel: 'Default provider',
    defaultProviderNone: 'None (in-memory)',
    save: 'Save settings',
    saving: 'Saving...',
    sourceBadge: 'Source: {{source}}',
  },
  client: {
    title: 'Client configuration',
    customFormatter: 'Custom formatter',
    defaultFormatter: 'Default formatter',
    publicSection: 'Public values from server',
    clientSection: 'Client configuration values',
    queryLabel: 'Preview query',
    previewButton: 'Preview',
    running: 'Running...',
    minLengthError: 'Enter at least {{count}} character(s).',
    resultSummary: 'Provider: {{provider}}, matched {{total}}, shown {{shown}}',
  },
  providers: {
    title: 'Named providers',
    activeCount: 'Active: {{count}}',
    empty: 'No providers configured yet.',
    secretBadge: 'Secret set',
    delete: 'Delete',
    nameLabel: 'Provider name',
    typeLabel: 'Provider type',
    prefixLabel: 'Key prefix',
    endpointLabel: 'Endpoint URL',
    apiKeyLabel: 'API key (optional)',
    enabledLabel: 'Enabled',
    saveProvider: 'Save provider',
  },
  toasts: {
    saved: 'Settings saved',
    savedDescription: 'Applied immediately ({{mode}}).',
    secretCleared: 'API secret cleared',
    invalidPageSize: 'Items per page must be an integer between 1 and 100.',
    missingProviderName: 'Enter a provider name first.',
    providerSaved: 'Provider "{{name}}" saved',
    providerDeleted: 'Provider "{{name}}" deleted',
    saveFailed: 'Failed to save settings.',
    clearFailed: 'Failed to clear secret.',
    providerSaveFailed: 'Failed to save provider "{{name}}".',
    providerDeleteFailed: 'Failed to delete provider "{{name}}".',
    previewFailed: 'Failed to run preview.',
  },
};

export type ConfigExampleResource = LocaleResource<typeof enUS>;
export default enUS;
