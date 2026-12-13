import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  navigation: {
    integrations: 'Integrations',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Other',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Saved and connected.',
    savedTestFailed: 'Saved, but the connection test failed.',
    savedCapabilitiesMissing:
      'Saved and connected, but some capabilities lack permissions.',
    saveBeforeTest: 'Unsaved changes. Save to test them.',
    saveFailed: 'The connection could not be saved.',
    enabledSaved: 'Enabled.',
    disabledSaved: 'Disabled.',
    enableFailed: 'It could not be enabled.',
    disableFailed: 'It could not be disabled.',
    forbidden: 'You may not change connections.',
    invalidSettings: 'Some settings are not valid.',
    secretsNotConfigured:
      'Secret keys are not configured on the server (SECRETS_KEYS), so credentials cannot be saved.',
    secretUnavailable:
      'The saved credentials cannot be opened with the configured keys. Enter them again.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Disconnect {{name}}?',
    description:
      'The saved credentials, runs and webhook inbox are removed and the integration shows as not connected again. This cannot be undone.',
    done: 'Disconnected.',
    failed: 'The connection could not be disconnected.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type IntegrationsResource = LocaleResource<typeof enUS>;

export default enUS;
