const enUS = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'The plugins this application uses, their versions, and how to enable the rest.',
  },
  access: {
    section: 'System',
    settings: { plugins: 'Plugins' },
    actions: { read: 'View' },
  },
  page: {
    title: 'Plugins',
    description:
      'Which plugins this application uses. Enabling or disabling one changes the application’s code and takes effect after a restart, so this page gives the commands to run rather than switches.',
    deployed:
      'To enable a plugin, register it in the source project and redeploy the application.',
    attention_one: '{{count}} plugin needs attention and is listed first.',
    attention_other: '{{count}} plugins need attention and are listed first.',
    search: 'Search by name or package',
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    empty: 'No plugins match.',
  },
  filters: {
    label: 'Show',
    all: 'All {{count}}',
    enabled: 'Enabled {{count}}',
    disabled: 'Not enabled {{count}}',
    attention: 'Needs attention {{count}}',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Version',
    status: 'Status',
    actions: 'Actions',
  },
  groups: {
    enabled: 'Enabled {{count}}',
    disabled: 'Not enabled {{count}}',
  },
  status: {
    enabled: 'Enabled',
    skillsOnly: 'Enabled · Skills only',
    enabledAttention: 'Enabled · Needs attention',
    disabled: 'Not enabled',
    preinstalled: 'Not enabled · Preinstalled',
    disabledAttention: 'Not enabled · Needs attention',
    unknown: "Can't tell · Rebuild",
    loading: 'Loading',
    refreshing: 'Refreshing',
  },
  edition: {
    pro: 'Professional',
    enterprise: 'Enterprise',
  },
  policy: {
    deprecated: 'Deprecated',
  },
  reasons: {
    partialData:
      'Only partly enabled: its data and API are not registered, so nothing it serves loads. Run the repair command to fix it.',
    partialPages:
      'Only partly enabled: its pages are not registered, so they do not appear. Run the repair command to fix it.',
    partialCli:
      'Only partly enabled: its pnpm nocobase commands are missing. Run the repair command to fix it.',
    devDependency:
      'Enabled, but not included when the application is deployed, so the live application will be missing it. Run the repair command to fix it.',
    notDeclared:
      'Enabled, but the application’s package.json does not declare it. Run the repair command to declare it again.',
    missingRequires_one: '“{{title}}” needs {{names}}, which is not enabled.',
    missingRequires_other:
      '“{{title}}” needs {{names}}, which are not enabled.',
    other:
      'Not set up completely in this application. Run the enable command again to fix it.',
    requiresFirst_one:
      'Enable first: {{names}} (the enable command includes it)',
    requiresFirst_other:
      'Enable first: {{names}} (the enable command includes them)',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so whether this one is enabled can't be told here. Run pnpm build again and redeploy to see it.",
  },
  actions: {
    commands: 'Commands',
    commandsFor: 'Commands for {{title}}',
    enable: 'How to enable',
    enableFor: 'How to enable {{title}}',
    close: 'Close',
  },
  commands: {
    referencesUnknown:
      'This deployment was built before it recorded which plugins the application’s own code imports, so that can’t be checked here. If plugin unregister refuses in the source project, it names the files to change first.',
    title: 'Commands for {{title}}',
    description:
      'Run each command on its own in the application’s code directory, then restart it; for the live application, build and deploy again.',
    fixTitle: 'Repair',
    fix: 'Registers it again everywhere it belongs, fixing what needs attention.',
    updateTitle: 'Update',
    update: 'Updates it to the newest version.',
    disableTitle: 'Disable',
    unregister:
      'Disables it and keeps it as a development dependency; its data is kept.',
    noDependents:
      'No enabled plugin depends on it, so it can be disabled on its own.',
    blockedByDependents_one:
      'It can’t be disabled on its own: {{names}} depends on it. Disable them in this order: {{order}}.',
    blockedByDependents_other:
      'It can’t be disabled on its own: {{names}} depend on it. Disable them in this order: {{order}}.',
    blockedByCode_one:
      'It can’t be disabled yet: the application’s own code imports it in {{files}}. Remove that import first.',
    blockedByCode_other:
      'It can’t be disabled yet: the application’s own code imports it in {{files}}. Remove those imports first.',
    restoreDependency:
      'Its declaration is missing from the application’s package.json. Run the repair command, or add {{packageName}} back to dependencies, before disabling it.',
    optionalDependents_one:
      '{{names}} uses it optionally. It keeps working without it but loses the features that need it.',
    optionalDependents_other:
      '{{names}} use it optionally. They keep working without it but lose the features that need it.',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    requires_one:
      '{{title}} needs {{names}}, which is not enabled yet either; the command enables it first.',
    requires_other:
      '{{title}} needs {{names}}, which are not enabled yet either; the command enables them first.',
    optional_one:
      '{{names}} is optional: {{title}} works without it and uses it for more features once it is enabled. The command leaves it out.',
    optional_other:
      '{{names}} are optional: {{title}} works without them and uses them for more features once they are enabled. The command leaves them out.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page to see it enabled.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
  },
  dialog: {
    copy: 'Copy',
    copied: 'Copied',
    copyLine: 'Copy {{line}}',
    copiedLine: 'Copied {{line}}',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  listFeedback: {
    clear: 'Clear filters',
    loading: 'Loading plugins',
    refreshFailed: 'Refresh failed; showing the plugins loaded earlier',
    retry: 'Retry',
    retrying: 'Retrying…',
    signIn: 'Sign in',
    empty: 'No plugins',
    noResults: 'No plugins match',
    forbidden: 'You do not have permission to view plugins',
    unauthenticated: 'Your session has expired; sign in again',
    failed: 'The plugins could not be loaded',
  },
  pendingFeedback: {
    longWait: 'This is taking longer than usual. You can keep waiting.',
    working: 'Working…',
  },
};

export type FoundationResource = typeof enUS;

export default enUS;
