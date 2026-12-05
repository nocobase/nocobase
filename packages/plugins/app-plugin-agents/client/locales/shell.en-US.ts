/**
 * The wording of what the plugin brings to an application on its own: who may chat with an agent and the team's
 * default Agent on the Agent page, the Usage page's tabs, and Personal settings › Preferences › Agent. Merged into
 * `agents` and `usage` and added as `me`;
 * the other languages fall back to English for these keys until they are translated.
 */
const shellEnUS = {
  agents: {
    filters: { disabled: 'Disabled', enabledOnly: 'Enabled' },
    columns: { chatRoles: 'Who can chat' },
    chatRoles: {
      label: 'Who can chat',
      everyone: 'All members',
      roles: 'Specific roles',
      placeholder: 'Choose roles',
      hint: 'Members outside these roles do not see this agent in the chat panel and cannot start a conversation with it. Managing agents does not change who can chat; only root reaches every agent.',
      required: 'Choose at least one role.',
    },
    detail: {
      view: 'View',
      viewFor: 'View {{name}}',
      readOnly: 'You can view this agent. Only managers of agents change it.',
      tabs: {
        settings: 'Settings',
        actions: 'Business actions',
        skills: 'Default skills',
        runs: 'Runs',
      },
      actionsHint:
        "Every agent has the same actions, which the application's plugins declare. An agent acts only where the person who woke it may act too: to let someone do something through an agent, grant it to their role in",
      actionsRoles: 'Roles & permissions',
      actionsHumanOnly: 'People only',
      actionsNone: 'This agent has no business actions.',
      reachTitle: 'Preview for a person',
      reachPick: 'Choose a person',
      reachHint:
        'Choose a person to see which of these actions they could take through this agent.',
      reachUnavailable: 'The preview is unavailable.',
      reachAll: '{{name}} could do all of these through this agent.',
      reachNone:
        "{{name}}'s roles grant none of these actions, so this agent can do nothing for them.",
      reachSome:
        'Struck through: not granted to the roles of {{name}}. Grant them in',
      skillsHint:
        'The team default skills every run of every agent gets. Change them on the Skills page.',
      skillsNone: 'No team default skills yet.',
      skillsUnavailable: 'You need permission to view skills to see them.',
    },
    kinds: {
      all: 'All',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: 'Filter by type',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        "Uses the application's model services. Answers questions, looks up data and, within your permissions, takes business actions such as configuring approval drafts.",
      codingHint:
        'Uses Codex, Claude Code or another tool on a connected runtime. Reads and writes files, runs commands and runs tests in the project directory.',
    },
    search: 'Search agents',
    pageDescription:
      "A Chat Agent connects through a model provider's API key; it answers questions, looks up data and takes business actions within permissions. A Coding Agent connects to a coding tool on a runtime; it reads and writes files, runs commands and runs tests in the project directory.",
    goodAtHint:
      'Say what this agent suits and what it does not: it is read when an agent is chosen.',
    source: {
      label: 'Source',
      gone: 'Model service removed',
      serviceUnavailable: '{{service}} · unavailable',
      modelUnavailable: '{{service}} · model unavailable',
      coding: '{{tool}} · {{where}}',
      service: 'Provider',
      tool: 'Coding tool',
      keySet: 'API key set',
      keyMissing: 'No API key',
      test: 'Test connection',
      testOk: 'Connection works',
      testFailed: 'Connection failed: {{message}}',
      readOnly:
        'The source cannot change: to use another model, add a new agent.',
      runners: 'Runtimes',
      chatSubtitle: 'Uses the {{service}} API; needs no runtime',
      codingSubtitle: 'Provided by {{tool}} on runtimes',
    },
    effortModelDefault: 'Model default',
    add: {
      title: 'Add agent',
      type: 'Type',
      models: 'Models',
      search: 'Search {{count}} models to add',
      clearSearch: 'Clear search',
      noMatch: 'No model matches “{{query}}”.',
      connected: 'Connected',
      ready: 'Available',
      new: 'New',
      chosen: '{{count}} selected',
      total_one: '{{count}} total',
      total_other: '{{count}} total',
      addedCount_one: '{{count}} added',
      addedCount_other: '{{count}} added',
      allAdded: 'All added',
      allAddedService: 'Every model of this service already has an agent',
      allAddedTool: 'Every model of this tool already has an agent',
      addedAs: 'Added as',
      addedTag: 'Added',
      autoAdded: 'Added automatically',
      lockedHint: 'Already added; it cannot be removed here.',
      matches_one: '{{count}} match',
      matches_other: '{{count}} matches',
      fromService: 'Models from this service',
      fromTool: 'Models from this tool, as runtimes detect them',
      testConnection: 'Test connection',
      connectionOk: 'The connection works.',
      connectionFailed: 'Connection failed: {{message}}',
      editService: 'Edit in Model services',
      viewRuntimes: 'View runtimes',
      selectAll: 'Select all addable',
      selectNone: 'Clear selection',
      goodAt: 'Good at: {{text}}',
      tags: { webSearch: 'Web search' },
      showMore: 'Show {{count}} more',
      orSearch: 'or search above',
      unavailable: {
        keyMissing: 'No API key',
        disabled: 'Turned off',
      },
      why: {
        keyMissing: 'No API key: connect it to add the models below.',
        disabled:
          'This service is turned off: turn it on to add the models below.',
        signIn:
          'This tool is not signed in yet: sign in to add the models below.',
        setup:
          'This tool is not set up yet: set it up to add the models below.',
        tooOld:
          'This tool’s version is too old: upgrade it to add the models below.',
        failed:
          'This tool could not be checked: fix the problem below, then check again.',
      },
      fix: {
        checkingOn: 'Checking again on {{names}}…',
        detected: '{{title}} was checked again.',
        stillUnavailable: '{{title}} still cannot be used: {{reason}}.',
        askOwner: 'Ask the owner of the runtime to check again.',
        keyPlaceholder: 'Paste the API key of {{title}}',
        saveKey: 'Save and connect',
        connectFailed: 'Connection failed: {{message}}. Nothing was saved.',
        enable: 'Turn on this service',
        runOnRuntime: 'Run this on the runtime, then check again:',
        recheck: 'Check again',
      },
      fixed: {
        ready: '{{title}} is available now.',
        connected: '{{title}} is connected: {{count}} chat models found.',
        enabled: '{{title}} is turned on.',
      },
      askAdminFix: 'Ask an administrator to fix this.',
      addService: '+ Add model service',
      addServiceHint: 'Not the model you want?',
      addRuntime: '+ Add runtime',
      addRuntimeHint: 'Another coding tool or machine?',
      firstStep: 'Start here',
      askAdminService:
        'No model service you can use yet. Ask an administrator to add one.',
      askAdminRuntime:
        'No runtime you can use yet. Ask an administrator to add one.',
      serviceForm: {
        intro:
          'No model service yet. A Chat Agent answers through a model service’s API: choose a provider and paste its API key, and its chat models appear in this list once it connects.',
        provider: 'Provider',
        apiKey: 'API key',
        keyPlaceholder: 'Paste the API key',
        baseUrl: 'Base URL',
        baseUrlHint:
          'Leave empty to use {{url}}. For a proxy or a private deployment.',
        baseUrlRequired:
          'The provider’s API address, starting with http:// or https://.',
        customUrl: 'Custom base URL (proxy or private deployment)',
        connect: 'Connect and fetch models',
        connecting: 'Connecting and fetching models…',
        savedAs:
          'Saved as “{{title}}”, turned on. Change its name and other settings under Model services.',
        failed: 'Connection failed: {{message}}. Nothing was saved.',
        added: 'Model service {{title}} added: {{count}} chat models found.',
      },
      runtime: {
        fixHint: 'Once fixed, its models appear in the list.',
        joinedNoneFix: '{{name}} joined · fix {{needs}} to add their models',
        signIn: 'Needs sign-in',
        intro:
          'No runtime yet. A runtime is a computer or server with coding tools installed, where Coding Agents read and write files and run commands.',
        chooseTitle: 'Coding tools and usage scope',
        slotsSummary: 'up to {{slots}} at once',
        moreTools: '{{count}} more…',
        change: 'Change',
        installTitle: 'Install on that machine',
        installLocked: 'Shown once the command is generated',
        installDone: 'Install command run',
        orRun: 'Or run this on that machine:',
        waitTitle: 'Waiting for the connection',
        resultTitle: 'Connection result',
        waiting: 'Waiting for the runtime to connect…',
        checking: '{{name}} is connected; checking its coding tools…',
        closeHint:
          'You can close this window: once the runtime connects it appears on the Runtimes page, and its models are in this list the next time you open it.',
        found_one: '{{name}} is connected: {{count}} coding tool found.',
        found_other: '{{name}} is connected: {{count}} coding tools found.',
        newTool_one: 'New tool · {{count}} model',
        newTool_other: 'New tool · {{count}} models',
        known: 'Already listed · runtimes {{from}} → {{to}}',
        othersWork: 'Other runtimes still work',
        runOn: 'Run this on {{name}}:',
        readyHint: 'Their models can be added now.',
        loginHint: 'Once signed in, its models appear in the list.',
        goToModels: 'Choose models →',
        later: 'Later',
        noneFound: '{{name}} is connected, but none of {{tools}} was found.',
        noneHint:
          'On that machine, make sure the tools are installed and run directly in a terminal (on the PATH), then check again. Or go back and choose other tools.',
        chooseAgain: 'Choose other tools',
        joined: '{{name}} joined · {{ready}} can be added',
        joinedSome:
          '{{name}} joined · {{ready}} can be added, {{needs}} needs attention',
        joinedNone: '{{name}} joined · sign in to add its models',
      },
      defaults: {
        title: 'Add with default settings',
        later: 'Change them later in the agent’s settings',
        labels: {
          name: 'Name',
          goodAt: 'Good at',
          effort: 'Reasoning effort',
          audience: 'Who can chat',
          webSearch: 'Web search',
          permission: 'Permissions',
          where: 'Where it runs',
          state: 'Status',
        },
        chat: {
          name: '“Service · Model”, such as DeepSeek · DeepSeek V4 Pro',
          goodAt: 'The suggestion, or empty when there is none',
          effort: 'Model default',
          audience: 'All members',
          webSearch: 'On for models that can search the web',
          state: 'Enabled at once',
        },
        coding: {
          name: '“Tool · Model”, such as Claude · Sonnet 5.5',
          goodAt: 'The suggestion, or empty when there is none',
          permission: 'Edit code',
          effort: 'Model default',
          where: 'Any available runtime',
          audience: 'All members',
          state: 'Enabled at once',
        },
      },
      hint: 'Check models: each becomes an agent.',
      hintNoService: 'Add a model service first',
      hintNoRuntime: 'Connect a runtime first',
      selected_one: '{{count}} selected',
      selected_other: '{{count}} selected',
      submit: 'Add',
      submitCount_one: 'Add {{count}}',
      submitCount_other: 'Add {{count}}',
      done_one: 'Added {{count}} agent.',
      done_other: 'Added {{count}} agents.',
      goChat: 'Chat now',
      partial: 'Added {{succeeded}}, {{failed}} could not be added.',
    },
    menu: {
      label: 'Actions',
      actionsFor: 'Actions for {{name}}',
      enable: 'Enable',
      disable: 'Disable',
      enabled: 'Enabled {{name}}',
      disabled: 'Disabled {{name}}',
      statusHint:
        'You can also enable or disable this agent from its list menu.',
    },
    settings: {
      name: 'Name',
      capabilities: 'Capabilities',
      webSearch: 'Web search',
      webSearchHint: 'May search the web when answering',
      webSearchUnsupported: 'This model cannot search the web',
      sandbox: 'Sandbox',
      sandboxHint:
        'Always on: runs scripts and handles files in an isolated environment, with the default skills.',
      permission: 'Permissions',
      permissions: {
        plan: 'Read and plan',
        acceptEdits: 'Edit code',
        bypass: 'Unrestricted',
      },
      permissionHints: {
        plan: '“Read and plan”: reads the code and plans; changes no file.',
        acceptEdits:
          '“Edit code”: changes files in the working directory; commands follow the runtime’s local policy.',
        bypass:
          '“Unrestricted”: runs every command without asking, within the runtime’s local policy.',
      },
      actionsNote:
        'Business actions follow the permissions of the person chatting in',
      rolesLink: 'Roles & permissions',
      skillsNote: '; skills are the global',
      skillsLink: 'default skills',
      delete: 'Delete',
      deleteTitle: 'Delete {{name}}?',
      deleteDescription:
        'This cannot be undone. You can add the model again from Add agent. If you only want to stop using it temporarily, disable it instead.',
      deleted: '{{name}} deleted',
    },
    teamDefault: {
      label: 'Team default Agent',
      none: 'None',
      hint: 'New conversations go to it unless a person chose a default of their own. Only an enabled agent all members may chat with can be the team default.',
      saved: 'Team default Agent saved',
    },
  },
  usage: { tabs: { usage: 'Usage', prices: 'Prices' } },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      'Your own Agent settings: where your new conversations go, the runtimes you added and what your runs used.',
    defaultAgent: { title: 'My default Agent' },
    effort: {
      title: 'Reasoning effort',
      description:
        'How hard the agent thinks in the conversations you start, unless you choose otherwise in the conversation. An agent whose coding tool does not offer it uses its own default.',
      label: 'My reasoning effort',
      default: "Each agent's default",
      saved: 'Reasoning effort saved',
    },
    runtimes: {
      title: 'Runtimes I added',
      description:
        'Personal runtimes run only your own work. Add one from the Runtimes page in System settings, or ask an administrator.',
      none: 'You have not added a runtime.',
      loadFailed: 'Could not load your runtimes',
      status: { online: 'Online', offline: 'Offline', revoked: 'Revoked' },
    },
    usage: {
      title: 'My usage',
      description: 'What your runs used over the last 30 days.',
      runs: 'Runs',
      tokens: 'Tokens',
      cost: 'Estimated cost',
      loadFailed: 'Could not load your usage',
    },
  },
};

export default shellEnUS;
