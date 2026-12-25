/** System settings › AI › CLI (`client/pages/cli/`). */
const cliSettingsEnUS = {
  cliSettings: {
    title: 'CLI access',
    menu: 'CLI',
    description:
      'Allow members to install and use the application CLI from external coding agents and terminals, bound by account authentication, role permissions, and row-level rules.',
    status: { enabled: 'Enabled', disabled: 'Disabled', readOnly: 'Read-only' },
    readOnlyAccess:
      'You can view the CLI access settings. To make changes, ask for the “Manage settings” permission.',
    storeDisabled:
      'The configuration store is off, so these settings come from the deployment configuration and cannot be changed here.',
    loadFailed: 'Could not load the CLI access settings',
    enable: {
      title: 'Enable external CLI access',
      description:
        'When off, external CLI installation, manifest discovery, and direct CLI calls are rejected; hosted runtimes and online agents are unaffected. You can configure the command name and modules below before turning it on.',
    },
    readOnly: {
      title: 'Read-only operations only',
      description:
        'When on, external CLI clients can only run read commands; write commands are hidden and rejected.',
    },
    brand: {
      binLabel: 'CLI command name',
      binFormatError:
        'Use 2 to 32 lowercase letters, digits, or hyphens, starting with a letter.',
      binReservedError:
        '“{{bin}}” is reserved to avoid conflicting with common system commands. Choose another name.',
      binNotEditable:
        'This application distributes its CLI through an external npm package, so its command name is fixed by the package.',
      envPrefixHint:
        'Environment variables use {{prefix}}_SERVER and {{prefix}}_API_KEY.',
      displayNameLabel: 'CLI display name',
      displayNameHint:
        'Shown in the install dialog, help text, and agent skills. Leave empty to use “{{fallback}}”.',
      renameWarning:
        'Changing the command name from {{from}} to {{to}} takes effect for new installations and updates. Existing users can run “{{from}} update” to switch to “{{to}}”.',
    },
    install: {
      title: 'Install script',
      description:
        'Members need “Use in external agents” under Business operations to mint temporary download tokens and sign in.',
      notBuilt: 'Not built',
      copy: 'Copy command',
      copied: 'Command copied',
      guide: 'Setup guide',
    },
    builtInCommands: 'Built-in commands:',
    excludedNote:
      'Routes excluded from the CLI manifest are never exposed; high-risk operations require explicit permission grants.',
    modules: {
      title: 'Module access',
      description:
        'Set which modules external CLI clients can discover and invoke. A command works only when the caller also has permission.',
      open: '{{open}} / {{total}} modules open',
      readOnlyBanner:
        'Read-only operations only is on: each module’s command count below leaves out write commands.',
      search: 'Search modules or commands…',
      clearSearch: 'Clear search',
      business: 'Business modules',
      system: 'System & administration modules',
      groupOpen: '{{open}} / {{total}} open',
      blocked: 'Blocked',
      commandCount: 'Commands: {{count}}',
      viewCommands: 'View commands',
      hideCommands: 'Hide commands',
      noMatch: 'No module or command matches.',
      empty: 'No module offers CLI commands yet',
      emptyHint:
        'Modules appear here once an installed plugin offers CLI commands.',
      read: 'READ',
      write: 'WRITE',
    },
    securityHint:
      'Security tip: to restrict an external script or agent further (for example, read records without modifying them), issue a least-privilege scoped API key under API keys.',
    unsaved: {
      badge: 'Unsaved',
      message: 'The CLI access settings have unsaved changes',
      reset: 'Reset',
      save: 'Save',
      saved: 'Saved; the change applies at once.',
      conflict:
        'Someone else changed the configuration meanwhile. The latest settings are shown; make your change again.',
    },
  },
};

export default cliSettingsEnUS;
