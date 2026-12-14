import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  // Titles the server registers with the authorization catalog, which resolve in this plugin's namespace.
  access: {
    section: 'System',
    settings: { application: 'Application configuration' },
    actions: { read: 'View', update: 'Change' },
  },
  common: { close: 'Close', loading: 'Loading' },
  workspace: {
    toolbar: 'Search and filter settings',
    entryDiscard:
      'What you entered in this form has not been saved and will be lost.',
    summary:
      'Manage runtime settings, see where each value comes from and keep instances in step.',
    help: 'How values combine',
    toggle: 'Show or hide the section list',
    title: 'Sections',
    description: 'Choose a configuration section to show its settings.',
    categories: 'Categories',
    collapseAll: 'Collapse all',
    expandAll: 'Expand all',
    status: 'Filter by state',
    clearSearch: 'Clear search',
    results:
      'Matching sections: {{count}}. Choose one on the left to scroll to it; the filters stay.',
    copy: 'Copy command',
    copied: 'Command copied',
    copyFailed: 'Could not copy the command',
    inherited: 'Not set · uses {{value}}',
    notSet: 'Not set',
    changesOpen: 'View changes',
    changesTitle: 'Unsaved changes',
    jump: 'Go to setting',
    undo: 'Undo this change',
    leaveTitle: 'Discard unsaved changes?',
    leaveDescription:
      'Changes to settings that are not saved yet will be lost.',
    stay: 'Keep editing',
    discard: 'Discard and leave',
    entriesNote:
      'Entries are checked and saved in their own dialog, apart from the save bar.',
    sync: 'Sync',
    heartbeat: 'Heartbeat',
    nodesTitle: 'Instances',
    nodesDescription:
      'The store revision each instance runs, what waits for a restart, and the fingerprints of its file and environment layers.',
    readWrite: 'Editable online',
    readOnly: 'Read-only',
    pendingBadge: 'Waits for restart',
    unsavedBadge: 'Unsaved changes: {{count}}',
    hitsBadge: 'Matches: {{count}}',
  },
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
  categories: {
    app: 'App and appearance',
    business: 'Business and integrations',
    security: 'Accounts and security',
    runtime: 'API and cluster',
    extensions: 'Extensions',
    bootstrap: 'Startup infrastructure',
  },
  sections: {
    client: {
      title: 'Interface and appearance',
      description: 'Branding, logos, color scheme, theme and navigation layout',
    },
    app: {
      title: 'Application',
      description: 'Public origin, base path and application identity',
    },
    i18n: {
      title: 'Languages',
      description: 'The default interface language for new visitors',
    },
    spa: {
      title: 'Single-page app',
      description: 'Where the browser application is served from',
    },
    mail: {
      title: 'Mailboxes',
      description:
        'Mail providers for personal and team mailboxes, and mail sync',
    },
    drive: {
      title: 'File storage',
      description: 'Storage disks and the default disk for uploads',
    },
    mailers: {
      title: 'System mail senders',
      description:
        'Senders for password resets, invitations and other system mail',
    },
    notification: {
      title: 'Notification channels',
      description:
        'Email, SMS and webhook channels notifications are sent through',
    },
    agents: {
      title: 'AI agents',
      description: 'Agent runs, conversations and runners',
    },
    push: {
      title: 'Browser push',
      description: 'Contact and keys for browser push notifications',
    },
    auth: {
      title: 'Authentication',
      description: 'Sign-in methods, sign-up and password reset',
    },
    session: {
      title: 'Sessions',
      description: 'Session stores, lifetime and cookies',
    },
    users: {
      title: 'Users',
      description: 'The first administrator and user defaults',
    },
    authorization: {
      title: 'Authorization',
      description: 'Roles and access control defaults',
    },
    sso: {
      title: 'Single sign-on',
      description: 'The identity provider for connected applications',
    },
    platform: {
      title: 'Platform sign-on',
      description: 'Sign-in through the main application',
    },
    api: {
      title: 'API and rate limits',
      description: 'Body size, timeouts and request limits of /api',
    },
    logging: {
      title: 'Logging',
      description: 'Log level, files and console output',
    },
    audit: { title: 'Audit log', description: 'Which events are recorded' },
    jobs: {
      title: 'Background jobs',
      description: 'Job backends and the default one',
    },
    caching: {
      title: 'Caching',
      description: 'Cache providers and the default one',
    },
    concurrency: {
      title: 'Locks',
      description: 'Lock backends; the default can be switched online',
    },
    queue: {
      title: 'Queues',
      description: 'Queue backends and the default one',
    },
    messageBroker: {
      title: 'Message broker',
      description: 'Broker backends instances exchange messages through',
    },
    scheduler: {
      title: 'Scheduler',
      description: 'Scheduled tasks and their jobs backend',
    },
    realtime: {
      title: 'Realtime',
      description: 'Realtime connections to the browser',
    },
    backup: {
      title: 'Backup',
      description: 'Backup storage, connections and tools',
    },
    database: {
      title: 'Database',
      description: 'Database connections, loaded at startup',
    },
    server: { title: 'Server', description: 'Host, port and startup output' },
    secrets: {
      title: 'Secrets keys',
      description: 'Master keys for encrypted values',
    },
    config: {
      title: 'Configuration store',
      description: 'Where online changes are stored and how instances sync',
    },
    snowflake: {
      title: 'ID generation',
      description: 'Snowflake worker and epoch',
    },
  },
  entryGroups: {
    mailProviders: 'Mail providers',
    notificationChannels: 'Channels',
    driveDisks: 'Disks',
    sessionStores: 'Session stores',
    concurrencyBackends: 'Lock backends',
    jobsBackends: 'Job backends',
    queueBackends: 'Queue backends',
    messageBrokerBackends: 'Broker backends',
    cachingProviders: 'Cache providers',
    databaseConnections: 'Connections',
  },
  variants: { email: 'Email', sms: 'SMS', fs: 'Local disk' },
  sectionNav: {
    label: 'Configuration sections',
    all: 'All sections',
    sections: 'Sections: {{count}}',
    select: 'Section',
    unsaved: 'Unsaved changes',
    status: {
      editable: 'Has settings you can change',
      pending: 'Waiting for restart',
      readOnly: 'Read-only',
    },
  },
  clientPanel: {
    shorthand:
      'config.yml sets {{path}} as a single value; view it in the list below and change it in config.yml.',
    preview: {
      label: 'Live preview',
      unsaved: 'Includes unsaved changes',
      settings: 'System settings',
      inHeader: 'Settings',
    },
    brand: {
      title: 'Brand',
      appTitle: 'Application title',
      favicon: 'Browser tab icon',
      imagePlaceholder: '/logo.svg or https://…',
      watermark: 'Show the brand watermark',
      watermarkDescription:
        'A faint brand graphic behind the top of every page. When not set, it shows unless the application has a logo of its own.',
      logos: {
        light: 'Logo (light mode)',
        dark: 'Logo (dark mode)',
        mark: 'Logo mark (light mode)',
        markDark: 'Logo mark (dark mode)',
      },
    },
    appearance: {
      title: 'Color scheme and theme',
      scheme: 'Color scheme',
      schemes: {
        system: {
          title: 'Follow the system',
          description: 'Light or dark as the device is set',
        },
        light: {
          title: 'Light',
          description: 'Bright, high-contrast pages',
        },
        dark: {
          title: 'Dark',
          description: 'Dim pages with less glare',
        },
      },
      theme: 'Theme',
      themes: {
        default: {
          title: 'Default',
          description: 'Standard spacing',
        },
        compact: {
          title: 'Compact',
          description: 'Denser spacing, more on screen',
        },
      },
    },
    layout: {
      title: 'Navigation and layout',
      sidebar: 'Sidebar style',
      sidebars: {
        sidebar: {
          title: 'Against the edge',
          description: 'The classic sidebar beside the page',
        },
        floating: {
          title: 'Floating',
          description: 'A floating card with rounded corners',
        },
        inset: {
          title: 'Inset',
          description: 'The page as a raised card beside the sidebar',
        },
      },
      entry: 'System settings entry',
      entries: {
        sidebar: {
          title: 'Sidebar, bottom left',
          description: 'Below the navigation in the sidebar',
        },
        header: {
          title: 'Header, beside the avatar',
          description: 'A settings button in the header, next to the avatar',
        },
        none: {
          title: 'Hidden',
          description: 'Open it from its address only',
        },
      },
      footer: 'Sidebar footer',
      footerDescription:
        'A title, subtitle and link at the bottom of the sidebar; leave the title empty for the default footer.',
      footerTitle: 'Title',
      footerSubtitle: 'Subtitle',
      footerHref: 'Link',
    },
    more: 'More settings',
  },
  panel: {
    open: 'Open {{section}}',
    editable: 'Editable online',
    readOnly: 'Read-only',
    empty: 'This section has no settings.',
  },
  entries: {
    count: 'Entries: {{count}}',
    add: 'Add',
    readOnly: 'Read-only',
    readOnlyFile: 'Read-only · config.yml',
    empty: 'No entries.',
    emptyWritable: 'No entries yet. Add one to use it.',
    noReferences:
      'No {{group}} yet. Add one in its section first, then choose it here.',
    currentDefault: 'Current default',
    protected: 'Built-in, protected',
    removing: 'Removed after restart',
    removingNote:
      'This entry is removed from the store and disappears after the instances restart.',
    view: 'View',
    edit: 'Edit',
    remove: 'Delete',
    restore: 'Restore default',
    unknownVariant: 'Unknown type',
    missing: 'This entry is no longer listed.',
    locks: {
      unknownVariant: {
        title: 'Type not editable here',
        description:
          "This entry's type is provided by a plugin or config.yml, so it can only be viewed here.",
      },
      protected: {
        title: 'Built-in and protected',
        description:
          'The application relies on this entry, so it cannot be changed or deleted online.',
      },
      notWritable: {
        title: 'Managed in config.yml',
        description:
          'These entries belong to the deployment. Change them in config.yml or environment variables and restart.',
      },
      bootstrap: {
        title: 'Loaded at startup',
        description:
          'The application reads these before the configuration store. Change them in config.yml or environment variables and restart.',
      },
      locked: {
        title: 'Locked by the deployment',
        description:
          'The deployment locks this group, so it cannot be changed online.',
      },
      noPermission: {
        title: 'View only',
        description:
          'Changing entries needs the “Application configuration · Change” permission.',
      },
      storeDisabled: {
        title: 'The configuration store is off',
        description:
          'Turn the store on with config.store.type: database to change entries online.',
      },
    },
    conflict:
      'Someone else saved the configuration first. Close this dialog, refresh and try again.',
    removeTitle: 'Delete {{name}}',
    restoreTitle: 'Restore {{name}} to default',
    removeNote:
      'The entry is deleted from the store and disappears after the instances restart.',
    restoreNote:
      'The online changes are removed; after a restart the entry uses its value from {{source}} again.',
    addTitle: 'Add to {{group}}',
    editTitle: 'Edit {{name}}',
    writesTo: 'Saved as one entry at {{path}} after a dry run.',
    sealed: {
      title: 'Secrets keys are not set',
      description:
        'This type stores secrets, which need secrets.keys in config.yml (or SECRETS_KEYS). Types and settings without a new secret can still be saved.',
    },
    variant: 'Type',
    replaceNote: 'Changing the type replaces the whole entry.',
    advanced: 'Advanced options ({{count}})',
    dryRunNote:
      'Checked with a dry run, then saved at store revision #{{revision}}.',
    save: 'Check and save',
    name: 'Name',
    nameHint:
      'Letters, digits, - and _, starting with a letter. The name cannot be changed later.',
    nameErrors: {
      required: 'Enter a name.',
      pattern: 'Use letters, digits, - and _, starting with a letter.',
      reserved: 'This name is reserved.',
      exists: 'An entry with this name already exists.',
    },
    errors: {
      required: 'Required.',
      number: 'Enter a number.',
      json: 'Enter valid JSON.',
      sealed: 'Cannot be saved until secrets keys are set.',
    },
    secretKeep: 'Stored encrypted · leave blank to keep',
    shadowed:
      'In use: the value of {{variable}}. Saving keeps the value shown here.',
    mapPlaceholder: 'JSON object, such as {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Default sender',
      description: 'The sender system mail uses when none is named.',
    },
    driveDefault: {
      title: 'Default disk',
      description: 'The disk new uploads are stored on.',
    },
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
