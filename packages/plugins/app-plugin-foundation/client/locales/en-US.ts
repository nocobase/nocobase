const enUS = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'The plugins this application uses, their versions, and how to enable the rest.',
    edition: 'Edition and support',
    editionDescription:
      'See the edition you are using and the advanced features of the commercial editions, or contact us for more support.',
  },
  editionSupport: {
    title: 'Edition and support',
    description:
      'See the edition you are using and the advanced features of the commercial editions, or contact us for more support.',
    current: {
      title: 'Community Edition',
      description:
        'Free, open source, and ready for production. Code and data stay on your own servers, including air-gapped networks.',
    },
    upgrade: {
      title: 'Upgrade to a commercial edition',
      description:
        'One-time perpetual license with no per-seat or per-app fees. Upgrade this application in place and keep its existing code and data.',
      portal: 'Upgrade in Customer Portal',
      pricing: 'Compare editions and prices',
    },
    professional: {
      title: 'Professional',
      description:
        'For teams that need visual approvals, enterprise sign-in, and official support.',
      includes: 'Everything in Community, plus',
      features: {
        approvals:
          'Approvals Pro: visual designer, voting, transfers, and delegation',
        lifecycle: 'Lifecycle conditional branches and parent-child sub-flows',
        sso: 'LDAP / Active Directory, plus Feishu, DingTalk, and WeCom integration',
        databases: 'More databases: Dameng, KingbaseES, and OceanBase',
        studio:
          'Studio multi-role workflows, deployment approvals, and enterprise sign-in',
        support:
          'One deployment service and private ticket support (12-hour first response)',
      },
    },
    enterprise: {
      title: 'Enterprise',
      description:
        'For multi-team collaboration, mission-critical systems, and multi-customer delivery.',
      includes: 'Everything in Professional, plus',
      features: {
        orgChart:
          'Reporting lines and org charts, with Excel import and change logs',
        audit: 'Audit logs with before-and-after diffs, export, and retention',
        architecture: 'Multi-portal, multi-app workspace, and multi-tenancy',
        cluster:
          'High availability clustering (readiness checks, Redis, and RabbitMQ)',
        studio:
          'Studio quality plans, automated release regression, and cross-environment releases',
        priority:
          '3 days of deployment, training, and implementation; priority support (4-hour response)',
      },
    },
    contact: {
      title: 'Not sure which one you need?',
      description:
        'Tell us what you are building, how many people will use it, and when you plan to go live. For questions about using Community Edition, ask in the forum.',
      sales: 'Contact us',
      forum: 'Community forum',
    },
  },
  access: {
    section: 'System',
    settings: { plugins: 'Plugins' },
    actions: { read: 'View' },
  },
  page: {
    title: 'Plugins',
    description:
      'See the application’s plugins and whether they are enabled. To enable or disable one, run its command and restart the application.',
    deployed:
      'To enable a plugin, register it in the source project and redeploy the application.',
    attention_one: '{{count}} plugin needs attention and is listed first.',
    attention_other: '{{count}} plugins need attention and are listed first.',
    search: 'Search by name or package',
    refresh: 'Refresh',
    empty: 'No plugins match',
    loadFailed: 'The plugins could not be loaded',
    noPlugins: 'No plugins',
    noPluginsHint: 'Plugins registered in this application appear here.',
  },
  filters: {
    label: 'Show',
    all: 'All',
    enabled: 'Enabled',
    disabled: 'Not enabled',
    attention: 'Needs attention',
    reset: 'Reset',
  },
  source: {
    label: 'Source',
    all: 'All sources',
    official: 'Official',
    custom: 'Custom',
    'third-party': 'Third-party',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Version',
    status: 'Status',
    actions: 'Actions',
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
    done: 'Done',
  },
  commands: {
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
    forbidden: 'You do not have permission to view plugins',
    unauthenticated: 'Your session has expired; sign in again',
  },
  pendingFeedback: {
    longWait: 'This is taking longer than usual. You can keep waiting.',
    working: 'Working…',
  },
};

export type FoundationResource = typeof enUS;

export default enUS;
