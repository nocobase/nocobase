import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  navigation: {
    integrations: 'Integrations',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Connections',
    connectionsDescription:
      'Credentials, state and runs of every connection to an external integration',
    connectionDetail: 'Connection',
    connectIntegration: 'Connect an integration',
  },
  page: {
    connectHint: 'Fill in its credentials to connect this integration.',
    title: 'Connections',
    description:
      'Each connection to an external integration: whether it works, the last error, and what it ran.',
    loading: 'Loading connections…',
    loadFailed: 'The connections could not be loaded.',
    empty:
      'No integrations to connect yet. Once an integration plugin such as Slack or GitHub is registered in the application, it appears here.',
    otherGroup: 'Other',
    purposeSeparator: ' · ',
    integrationMissing: 'Integration plugin not registered',
  },
  actions: {
    connect: 'Connect',
    retry: 'Retry',
    testConnection: 'Test connection',
    runs: 'Runs',
    delete: 'Disconnect',
    cancel: 'Cancel',
    close: 'Close',
    manage: 'Manage',
    view: 'View',
    saveConnection: 'Save connection',
  },
  columns: {
    name: 'Name',
    account: 'Account',
    integration: 'Integration',
    state: 'State',
    lastError: 'Last error',
    checkedAt: 'Last checked',
    actions: 'Actions',
  },
  state: {
    notConnected: 'Not connected',
    disabled: 'Disabled',
    ok: 'Connected',
    error: 'Error',
    off: 'Not checked',
    unchecked: 'Not checked',
    failures: 'Failed {{count}} times in a row',
    pausedUntil: 'Paused until {{time}}',
  },
  test: {
    succeeded: 'The connection works.',
    failed: 'The connection test failed.',
    skipped: 'Another run is under way; try again shortly.',
    capabilitiesMissing: 'Connected, but some capabilities lack permissions.',
  },
  form: {
    setupSteps: 'Setup steps',
    integration: 'Integration',
    enabled: 'Enabled',
    noForm:
      'The plugin for this integration adds no settings form here, so only whether it is enabled can be changed.',
    saved: 'Connection saved.',
    savedConnected: 'Saved and connected.',
    savedTestFailed: 'Saved, but the connection test failed.',
    savedCapabilitiesMissing:
      'Saved and connected, but some capabilities lack permissions.',
    saveBeforeTest: 'Unsaved changes. Save to test them.',
    saveFailed: 'The connection could not be saved.',
    forbidden: 'You may not change connections.',
    invalidSettings: 'Some settings are not valid.',
    secretsNotConfigured:
      'Secret keys are not configured on the server (SECRETS_KEYS), so credentials cannot be saved.',
    secretUnavailable:
      'The saved credentials cannot be opened with the configured keys. Enter them again.',
  },
  secret: {
    cleared: 'Will be cleared',
    keepPlaceholder: 'Saved. Leave empty to keep it.',
    clear: 'Clear',
    undoClear: 'Keep',
    required: 'Required.',
    generate: 'Generate',
    generated:
      'Copy it to the integration before saving: once saved it is never shown again.',
  },
  runs: {
    title: 'Runs of {{name}}',
    description: 'The most recent syncs and pulls, kept for 30 days.',
    loadFailed: 'The runs could not be loaded.',
    empty: 'Nothing has run yet.',
    total: '{{total}} runs',
    pageOf: 'Page {{page}} of {{pageCount}}',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    kind: 'Kind',
    state: 'State',
    startedAt: 'Started',
    detail: 'Result',
    states: {
      running: 'Running',
      succeeded: 'Succeeded',
      failed: 'Failed',
      skipped: 'Skipped',
    },
    kinds: {
      test: 'Test',
      sync: 'Sync',
      pull: 'Pull',
      templates: 'Templates',
      gateway: 'Gateway',
    },
    counts: {
      read: 'Links read: {{value}}',
      lost: 'Links lost: {{value}}, no longer followed',
      templates: 'Templates: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Chat',
    issues: 'Issues',
    pullRequests: 'Pull requests',
    code: 'Code',
    notifications: 'Notifications',
  },
  capabilities: {
    title: 'Capabilities',
    ok: 'Permissions in place',
    missing: 'Missing permissions: {{permissions}}',
    missingUnnamed: 'The credentials lack a permission this needs.',
    unverified: 'Could not be verified',
    none: 'Nothing is switched on.',
    missingTag: 'Lacks permissions',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Connection',
    failures: 'Failures in a row',
    tabFailures_one: '{{count}} failed',
    tabFailures_other: '{{count}} failed',
    pausedUntil: 'Paused until',
    runs: 'Runs',
    notFound: 'This connection no longer exists.',
    unknownIntegration: 'No plugin for this integration is enabled.',
  },
  copyField: {
    copy: 'Copy',
    copied: 'Copied.',
    open: 'Open',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'The address shows once the connection is saved.',
    description:
      'Where the integration sends its events. Each signed event is stored, then handled a few seconds later, with retries.',
    loadFailed: 'Could not load the webhook.',
    address: 'Webhook address',
    lastReceivedAt: 'Last received',
    never: 'Never',
    pending: 'Waiting',
    failed: 'Failed',
    lastError: 'Last failure',
  },
  delete: {
    title: 'Disconnect {{name}}?',
    description:
      'The saved credentials, runs and webhook inbox are removed and the integration shows as not connected again. This cannot be undone.',
    done: 'Disconnected.',
    failed: 'The connection could not be disconnected.',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type IntegrationsResource = LocaleResource<typeof enUS>;

export default enUS;
