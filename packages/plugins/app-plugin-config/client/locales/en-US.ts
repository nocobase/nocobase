import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  access: {
    section: 'System',
    settings: { application: 'Application configuration' },
    actions: { read: 'View', update: 'Change' },
  },
  common: { close: 'Close', loading: 'Loading' },
  nav: {
    title: 'Application configuration',
    description:
      'Runtime settings, where each value comes from, and instance sync',
  },
  page: {
    title: 'Application configuration',
    precedence:
      'Values combine in this order: environment variables > online changes (store) > configuration file (config.yml) > built-in defaults. Secrets are never shown.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Could not refresh. The configuration shown was loaded earlier.',
    refresh: 'Refresh',
    loadFailed: 'The configuration could not be loaded.',
    retry: 'Retry',
    tabs: { items: 'Settings', nodes: 'Instance sync' },
    single: 'single',
    pending: {
      title_one: '{{count}} setting is saved and takes effect after a restart',
      title_other:
        '{{count}} settings are saved and take effect after a restart',
      all: ' (including settings that need every instance restarted)',
      paths: 'Waiting: {{paths}}',
      showOnly: 'Show only these',
      restart: 'Restart to apply',
    },
    noStore: {
      title: 'Read-only: the runtime configuration store is off',
      description:
        'To change settings here and keep instances in step, set config.store.type: database in config.yml, or APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'You can view the configuration but not change it',
      description:
        'Changing settings and restarting instances needs the “Application configuration · Change” permission.',
    },
    storeErrors: 'Some stored values could not be used: {{paths}}',
  },
  groups: {
    all: 'All settings',
    general: 'Basics and appearance',
    apiLogging: 'API and logging',
    authMessages: 'Accounts and messages',
    cluster: 'Cluster and concurrency',
    other: 'Other',
    bootstrap: 'Startup infrastructure',
    descriptions: {
      general: 'Public address, default language, branding and navigation',
      apiLogging: 'Request limits, timeouts and log levels',
      authMessages:
        'Sign-in methods, sessions, senders and notification channels',
      cluster: 'Job backends, locks and configuration sync across instances',
      other: 'Settings of other plugins, shown by their path',
      bootstrap:
        'Loaded at startup; change them in config.yml or environment variables',
      bootstrapCollapsed:
        'Database, keys, ports and other settings loaded at startup; click to show',
    },
    count_one: '{{count}} item',
    count_other: '{{count}} items',
    bootstrapReadOnly: 'Read-only',
  },
  filters: {
    search: 'Search by name, path, description or environment variable…',
    clear: 'Clear',
    all: 'All',
    editable: 'Editable',
    customized: 'Customized',
    pendingRestart: 'Waiting for restart',
    lockedByEnv: 'Environment',
    empty: 'No setting matches these filters.',
    reset: 'Reset filters',
  },
  item: {
    source: {
      store: 'Changed online',
      deployment: '{{name}}',
      defaults: 'Default',
      runtime: 'Runtime',
      env: 'Environment',
    },
    pendingRestart: 'Waiting for restart',
    needsRestart: 'Needs restart',
    needsRestartAll: 'Needs every instance restarted',
    encrypted: 'Encrypted',
    unsaved: 'Unsaved',
    on: 'On',
    off: 'Off',
    empty: '(empty)',
    secretPlaceholder:
      'Stored encrypted · leave blank to keep, type to replace',
    arrayPlaceholder: 'JSON array, such as ["a", "b"]',
    invalidArray: 'Enter a JSON array.',
    undo: 'Undo',
    reset: 'Reset to default',
    clearSecret: 'Clear',
    willReset: 'Resets to {{value}}',
    builtIn: 'built-in default',
    running: 'Running',
    afterRestart: 'after restart',
    shadowed: 'Stored value {{value}} is overridden by {{variable}}',
    defaultValue: 'Default: {{value}} ({{source}})',
    shadowedRunning: 'In use: {{value}} from {{variable}}',
    stale: {
      title: 'This change can no longer be saved:',
      missing: 'the setting is no longer listed.',
      action: 'the setting no longer accepts this change.',
      secret: 'whether the setting is secret has changed.',
      type: "the setting's type has changed.",
      permission: 'you can no longer change settings.',
      undo: 'Undo invalid change',
    },
    secretNote: 'Stored encrypted and never shown',
    details: 'Source and CLI',
    hideDetails: 'Hide',
    readonly: {
      bootstrap: 'Loaded at startup',
      shadowedByEnv: 'Set by an environment variable',
      shadowedByEnvNamed: 'Set by {{variable}}',
      locked: 'Locked by the deployment',
      noPermission: 'View only',
      storeDisabled: 'Store is off',
      notWritable: 'Not changeable online',
      variantKey: 'Selects a variant',
      unknownPath: 'Not changeable online',
      default: 'Read-only',
    },
    provenance: {
      path: 'Path',
      apply: 'Takes effect',
      base: 'Value without the store',
      variable: 'Environment variable',
      none: 'None',
      cli: 'Equivalent CLI command',
      applyValues: {
        live: 'live (applies immediately)',
        restart: 'restart (after this instance restarts)',
        'restart-all': 'restart-all (after every instance restarts)',
      },
    },
  },
  draft: {
    count_one: '{{count}} unsaved change',
    count_other: '{{count}} unsaved changes',
    note: 'Changes are checked with a dry run before they are saved together.',
    stale:
      'Undo the changes to settings that are no longer offered as they were: {{paths}}',
    discard: 'Discard',
    discardStale: 'Undo invalid changes',
    review: 'Check and save ({{count}})',
    checking: 'Checking…',
  },
  save: {
    title: 'Review the changes',
    description:
      'Based on store revision #{{revision}}; {{count}} change(s) will be saved.',
    effect: {
      now: 'Everything takes effect immediately; no restart needed.',
      restart: 'Some changes take effect after the instances restart.',
      restartAll:
        'Some changes take effect only after every instance restarts.',
      shadowed:
        'An environment variable overrides some changes, so the running value stays.',
    },
    verdict: {
      now: 'Immediately',
      restart: 'After restart',
      restartAll: 'After every instance restarts',
      shadowed: 'Overridden by environment',
    },
    set: 'Change',
    unset: 'Reset',
    secretChanged: 'new secret',
    audit:
      'The audit log records the paths, revision and who saved them, never secret values.',
    stale:
      'The changes or the store revision changed after the check. Check again before saving.',
    blocked:
      'Some changes can no longer be saved as they are. Go back and undo the invalid changes first.',
    recheck: 'Check again',
    back: 'Back to editing',
    confirm: 'Save',
    saving: 'Saving…',
    savedNow: 'Saved revision #{{revision}}; the changes are in effect.',
    savedRestart:
      'Saved revision #{{revision}}; some changes take effect after a restart.',
    savedShadowed:
      'Saved revision #{{revision}}; an environment variable keeps the running value.',
    unchanged: 'Nothing changed.',
    conflict:
      'Someone else saved the configuration first (now revision #{{revision}}). Refresh to see their changes; your unsaved changes are kept.',
    conflictRefresh: 'Refresh',
    invalid: 'The changes were refused:',
    failed: 'The changes could not be saved.',
  },
  restart: {
    title: 'Restart instances to apply waiting settings',
    description: 'Ask the deployment to restart the application instances.',
    remote: 'Its value after the restart is known only to the other instances.',
    allWarning:
      'This restart applies a setting that needs every instance restarted, so all instances restart.',
    nothing: 'No setting is waiting for a restart.',
    scope: 'Which instances',
    scopes: {
      auto: 'Automatic (recommended)',
      autoDescription:
        'Every instance at once when a setting needs it, otherwise one at a time.',
      rolling: 'One at a time (rolling)',
      rollingDescription:
        'Restarts the instances one after another to keep the application available.',
      all: 'All at once',
      allDescription:
        'Restarts every instance together, for settings all instances must share.',
    },
    cancel: 'Cancel',
    confirm: 'Restart',
    restarting: 'Requesting…',
    requested: 'Restart requested ({{scope}}).',
    unavailable: 'This deployment cannot restart instances from here.',
    unavailableHint:
      'Restart every application instance by hand, for example through your process manager.',
    notNeeded: 'No setting is waiting for a restart.',
    failed: 'The restart could not be requested.',
  },
  nodes: {
    online: 'Online instances',
    applied: 'On the latest store',
    pending: 'Waiting for restart',
    notifier: 'Notifier',
    shared: 'shared',
    local: 'this process only',
    unknown: 'unknown',
    restart: 'Restart waiting instances',
    unavailableTitle: 'No instance sync status in this mode',
    unavailable:
      'Instance status needs a configuration store that tracks instances, such as APP_CONFIG_STORE=database. Each setting here is resolved from this instance’s config.yml and environment.',
    loadFailed: 'The instance status could not be loaded.',
    warnings: {
      localNotifier: 'Instances are not notified of changes right away',
      diverged: 'Instances run with different deployment settings',
      deploymentDiverged:
        'Some instances read a different config.yml or deployment layer. Check the files each instance is deployed with.',
      envDiverged:
        'Some instances run with different environment variables. Check the environment of each instance.',
    },
    columns: {
      node: 'Instance',
      state: 'Sync state',
      revision: 'Store revision',
      pending: 'Waiting for restart',
      layers: 'Deployment / environment',
      times: 'Last sync / heartbeat',
    },
    state: {
      synced: 'Synced',
      lagging: 'Behind',
      pending: 'Waiting for restart',
      error_one: 'Load error',
      error_other: 'Load errors ({{count}})',
      offline: 'Offline',
    },
    none: 'None',
  },
  catalog: {
    publicOrigin: {
      title: 'Public origin',
      description:
        'The address users reach the application at, used for OAuth callbacks, invitations and shared links.',
    },
    defaultLocale: {
      title: 'Default language',
      description:
        'The language used when the browser has no saved preference.',
    },
    appTitle: {
      title: 'Application name',
      description: 'Shown in the browser tab and on the sign-in page.',
    },
    defaultColorScheme: {
      title: 'Default color scheme',
      description: 'Color scheme used before a user chooses one.',
    },
    defaultTheme: {
      title: 'Default theme',
      description: 'Theme preset used before a user chooses one.',
    },
    appLogoLight: {
      title: 'Logo (light mode)',
      description:
        'Full sidebar logo for light mode: a root-relative path (/assets/...), HTTP(S) URL or inline image.',
    },
    appLogoDark: {
      title: 'Logo (dark mode)',
      description:
        'Full sidebar logo for dark mode; falls back to the light logo when unset.',
    },
    appLogoMark: {
      title: 'Logo mark (light mode)',
      description:
        'Square mark for the collapsed sidebar, sign-in page and shared links.',
    },
    appLogoMarkDark: {
      title: 'Logo mark (dark mode)',
      description:
        'Square mark for dark mode; falls back to the light mark, dark logo or light logo.',
    },
    appFavicon: {
      title: 'Browser tab icon',
      description:
        'Root-relative path (/assets/...), HTTP(S) URL or inline image for the browser tab icon.',
    },
    appWatermark: {
      title: 'Background watermark',
      description:
        'Show the NocoBase geometry behind the content; off by default once a custom logo is set.',
    },
    systemSettingsEntry: {
      title: 'System settings entry',
      description:
        'Where System settings opens from: the sidebar, the header, or nowhere.',
    },
    personalSettingsOpenMode: {
      title: 'Personal settings open mode',
      description:
        'Open personal settings from the account menu as a page or a dialog.',
    },
    sidebarFooterTitle: {
      title: 'Sidebar footer title',
      description:
        'Custom heading shown at the bottom of the sidebar in place of the NocoBase slogan.',
    },
    sidebarFooterSubtitle: {
      title: 'Sidebar footer subtitle',
      description:
        'Secondary line below the custom sidebar footer title; requires a title.',
    },
    sidebarFooterHref: {
      title: 'Sidebar footer link',
      description:
        'HTTP(S) URL opened from the custom sidebar footer title; requires a title.',
    },
    settingsMenuStyle: {
      title: 'Settings menu style',
      description: 'How the settings menus group their categories.',
    },
    sidebarVariant: {
      title: 'Sidebar style',
      description: 'Against the edge, as a floating card, or inset.',
    },
    apiBodyLimit: {
      title: 'API body limit',
      description: 'The largest request body an /api route accepts.',
    },
    apiTimeout: {
      title: 'API timeout',
      description:
        'How long a non-streaming request may take before it answers 503.',
    },
    apiRateLimitMax: {
      title: 'Rate limit per client',
      description: 'Requests allowed from one client address in each window.',
    },
    loggingLevel: {
      title: 'Log level',
      description:
        'The lowest level written to the logs; changes apply without a restart.',
    },
    loggingPretty: {
      title: 'Readable console logs',
      description: 'Human-readable terminal output instead of JSON.',
    },
    auditEnabled: {
      title: 'Audit log',
      description: 'Whether audit events are recorded.',
    },
    emailAndPassword: {
      title: 'Email and password sign-in',
      description:
        'Let members sign in with a user name or email and a password.',
    },
    passwordReset: {
      title: 'Self-service password reset',
      description: 'Needs the public origin and a mail sender.',
    },
    concurrencyDefault: {
      title: 'Concurrency backend',
      description: 'The lock backend the application uses by default.',
    },
    jobsDefault: {
      title: 'Jobs backend',
      description:
        'Where scheduled and background jobs run; several instances need redis.',
    },
    queueDefault: {
      title: 'Queue backend',
      description: 'The queue background work uses by default.',
    },
    configPollInterval: {
      title: 'Configuration poll interval (ms)',
      description:
        'How often each instance checks the store when a notification does not reach it.',
    },
    serverPort: {
      title: 'Server port',
      description: 'The port the HTTP server listens on.',
    },
    databaseDialect: {
      title: 'Main database dialect',
      description: 'The database type of the main connection.',
    },
  },
};

export type ConfigClientResource = LocaleResource<typeof enUS>;

export default enUS;
