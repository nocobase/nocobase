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
      unsaved: 'Unsaved changes',
      unsavedRisky: 'Unsaved changes, including high-risk or system actions',
      discard: 'Discard changes',
      tabs: {
        basic: 'Basic settings',
        permissions: 'Action permissions',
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
        'Answers questions, looks up data and handles business within your permissions. Needs no runtime.',
      codingHint:
        'Uses a coding tool to read and write project files, run commands and run tests. Connect a runtime first.',
    },
    search: 'Search agents',
    pageDescription:
      'A Chat Agent answers questions and handles business within the user’s permissions. A Coding Agent can change code and run tests.',
    goodAtHint:
      'Say what this agent suits and what it does not: it is read when an agent is chosen.',
    unusable: {
      modelUnavailable:
        'Model service “{{service}}” does not have {{model}} checked as a chat model. Check it in Model services.',
      serviceOff:
        'Model service “{{service}}” is turned off. Turn it on in Model services.',
      serviceNoKey: 'Model service “{{service}}” has no API key set yet.',
      serviceGone:
        'The model service was deleted. Delete this agent, or add one with another model.',
    },
    source: {
      label: 'Source',
      gone: 'Model service deleted',
      serviceUnavailable: '{{service}} · unavailable',
      serviceOff: '{{service}} · turned off',
      serviceNoKey: '{{service}} · no API key',
      modelUnavailable: '{{service}} · model not checked as chat',
      coding: '{{tool}} · {{where}}',
      service: 'Model service',
      tool: 'Coding tool',
      keySet: 'API key set',
      keyMissing: 'No API key',
      test: 'Test connection',
      testOk: 'Connection works',
      testFailed: 'Connection failed: {{message}}',
      readOnly:
        'The source cannot change: to use another model, add a new agent.',
      runners: 'Runtimes',
      chatSubtitle: 'Models from {{service}}; needs no runtime',
      codingSubtitle: 'Models from {{tool}} on runtimes',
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
      allAddedService: 'Every model of this service has an enabled agent',
      allAddedTool: 'Every model of this tool has an enabled agent',
      addedAs: 'Added as',
      addedTag: 'Added',
      addedCountDisabled: '{{count}} added ({{disabled}} disabled)',
      disabledTag: 'Disabled',
      existingAgent: 'Existing agent:',
      existingDisabled: ' (disabled)',
      willEnable: 'Will enable',
      keepSettings: ', keeping its settings',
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
      notOfferedNow: 'No runtime offers it any more, so it was left as it was.',
      noMatchAsk:
        'No model matches “{{query}}”. To use a model the list lacks, ask an administrator to add it under Model services.',
      noModels:
        'No models fetched: this provider may not list its models. Add them by model ID.',
      byId: {
        open: '+ Add by model ID',
        openHint:
          'For a model the list lacks: a new one, or one on a proxy or private deployment',
        title: 'Add by model ID to {{title}}',
        placeholder: 'Such as deepseek-r2-preview',
        add: 'Add',
        hint: 'The model ID in the provider’s API, case-sensitive. Once checked, it joins this service’s models when you add.',
        empty: 'Enter a model ID.',
        added: '{{title}} already has this model, added as {{agent}}.',
        listed: '{{title}} already has this model; it is checked in the list.',
        done: 'Selected {{id}} for {{title}}. It will be added to the service when you add the agent.',
        tag: 'Added by ID',
        remove: 'Remove',
        onSubmit: 'Joins the models of {{title}} with an agent when you add',
        off: 'Not added to this service unless checked',
        noMatch: 'No model matches “{{query}}”. Add it by model ID:',
        addTo: '+ Add {{id}} to {{title}}',
        count: ' ({{n}} by ID)',
      },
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
      unreachable: {
        title: 'Could not reach {{title}}',
        hint: 'The application server got no answer, so the API key was not checked. Check the server’s network or proxy, or the base URL, then try again. Nothing was saved.',
        detail: 'Details: {{message}}',
      },
      serviceForm: {
        addedById:
          'Model service {{title}} added through {{id}}, which is checked below.',
        byIdLabel: 'Provider does not list its models? Connect with a model ID',
        connectById: 'Connect with this model',
        byIdHint:
          'The model is asked a short question with this key; nothing is saved unless it answers.',
        addedNoModels:
          'Model service {{title}} added. No chat models were found. Add a chat model by ID.',
        intro:
          'No model service yet. Choose a provider and enter its API key; once it connects, its chat models appear below.',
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
          'It will be saved as “{{title}}” and turned on. You can change its name and other settings under Model services.',
        failed: 'Connection failed: {{message}}. Nothing was saved.',
        added: 'Model service {{title}} added: {{count}} chat models found.',
      },
      runtime: {
        fixHint: 'Once fixed, its models appear in the list.',
        joinedNoneFix: '{{name}} joined · fix {{needs}} to add their models',
        signIn: 'Needs sign-in',
        intro:
          'No runtime yet. A runtime is a computer or server with coding tools installed, where Coding Agents change code and run commands.',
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
          actionScope: 'Action permissions',
          webSearch: 'Web search',
          permission: 'Coding tool execution mode',
          where: 'Where it runs',
          state: 'Status',
        },
        chat: {
          name: '“Service · Model”, such as DeepSeek · DeepSeek V4 Pro',
          goodAt: 'The suggestion, or empty when there is none',
          effort: 'Model default',
          audience: 'All members',
          actionScope: 'Follow current user (business operations only)',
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
          actionScope: 'Follow current user (business operations only)',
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
      selectedEnable: '{{count}} selected: enable {{enable}} disabled',
      selectedMixed:
        '{{count}} selected: {{create}} new, enable {{enable}} disabled',
      submitEnable: 'Enable {{count}}',
      submitMixed: 'Add {{create}}, enable {{enable}}',
      doneEnable_one: 'Enabled {{count}} agent.',
      doneEnable_other: 'Enabled {{count}} agents.',
      doneMixed: 'Added {{create}} and enabled {{enable}} agents.',
      serviceManageRequired:
        'Adding a model the service does not offer yet needs permission to manage model services.',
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
      permission: 'Coding tool execution mode',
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
      nameRequired: 'Enter a name.',
    },
    teamDefault: {
      label: 'Team default Agent',
      none: 'None (the first available Chat Agent)',
      hint: 'New chats use this agent if there is no current or remembered selection and no personal default. Only an enabled agent all members may chat with can be the team default.',
      saved: 'Team default Agent saved',
      badge: 'Team default',
      stale: 'No longer eligible',
      loadFailed: 'Could not load the team default Agent',
    },
  },
  usage: { tabs: { usage: 'Usage', prices: 'Prices' } },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      'Set your default chat Agent and run preferences, manage your own runtimes and see your usage.',
    refreshFailed: 'Could not refresh. Showing what loaded earlier.',
    preferences: { title: 'Preferences' },
    defaultAgent: {
      title: 'My default Agent',
      description: 'New conversations you start go to this agent.',
      none: 'No agent is available to you yet. Ask an administrator to add an agent or let you chat with one.',
    },
    effort: {
      title: 'Reasoning effort',
      description:
        'Your default reasoning effort; a single conversation can override it. When a tool does not support it, the agent uses its own default.',
      label: 'My reasoning effort',
      default: "Each agent's default",
      saved: 'Reasoning effort saved',
    },
    runner: {
      label: 'Runtime preference',
      description:
        'The kind of runtime new runs go to first. When it is busy or unavailable, the other kind is tried.',
      auto: 'Automatic',
      personal: 'My runtimes first',
      team: 'Team runtimes first',
      saved: 'Runtime preference saved',
    },
    runtimes: {
      title: 'Runtimes I added',
      description:
        'A personal runtime runs only your own work; one you shared with the team runs its work too.',
      askAdmin: 'To add a runtime, ask an administrator.',
      add: 'Add a runtime',
      none: 'You have not added a runtime',
      noneHint: 'Add a runtime to have agents work on your own device.',
      shared: 'Shared with team',
      loadFailed: 'Could not load your runtimes',
      status: {
        online: 'Online',
        busy: 'Busy',
        low_disk: 'Low disk space',
        offline: 'Offline',
        revoked: 'Revoked',
        upgrade_required: 'Upgrade required',
        updatePending: 'Waiting for update',
        pruning: 'Cleaning up',
      },
    },
    usage: {
      title: 'My usage',
      description: 'What your runs used over the last 30 days.',
      runs: 'Runs',
      tokens: 'Tokens',
      cost: 'Estimated cost',
      agent: 'Agent',
      unknownAgent: 'Deleted agent',
      unpriced:
        'The estimated cost covers {{priced}} of {{total}} runs; the others used models without a price.',
      none: 'You have no runs in the last 30 days',
      noneHint: 'What your runs use appears here once you work with an agent.',
      loadFailed: 'Could not load your usage',
    },
  },
  cli: {
    menuLabel: 'Use {{appName}} in Agent',
    dialogTitle: 'Use {{appName}} in Agent',
    dialogDescription:
      'Install the {{bin}} CLI to let your local coding agent (Claude Code, Codex, T3 Code, etc.) access {{appName}} with your permissions.',
    readOnlyBadge: 'Read-only calls only',
    disabledTitle: 'CLI access is not enabled',
    disabledDescription:
      'This application has not turned on external CLI access yet. Once it is on, members can install and sign in to the CLI from external coding agents.',
    later: 'Later',
    enableNow: 'Enable CLI access now',
    enabledToast: 'CLI access enabled',
    usePermissionHint:
      'Your role does not include “Use in external agents”, so a temporary download token is not generated here. Grant it to use browser device login, or connect with an API key below.',
    unavailableDescription:
      'No distributable {{bin}} CLI package is available on this instance yet.',
    unavailableTitle: 'Application CLI package not built yet',
    unavailableHint:
      'Run the build command below to generate the universal {{bin}} CLI tarball in storage/runners/dist (or link it locally during development). Production builds run this automatically.',
    buildUniversalLabel: 'Generate a local distributable CLI package',
    linkLocalLabel: 'Or link the CLI locally for development',
    prerequisites:
      'Requires Node.js 24+. Temporary download token is valid for 30 minutes (up to {{maxDownloads}} downloads).',
    regenerateToken: 'Regenerate token',
    mintingToken: 'Generating temporary download token…',
    tokenError: 'Could not generate a CLI download token.',
    tabs: {
      agent: 'Prompt for agent',
      manual: 'Manual setup',
      apiKey: 'API key mode',
    },
    agentTabHint:
      'Paste this prompt into Claude Code, Codex, or T3 Code to install, link skills, and sign in:',
    apiKeyTabHint:
      'For headless servers, CI pipelines, or scoped automation, authenticate with an API key using {{prefix}}_SERVER and {{prefix}}_API_KEY.',
    manageKeys: 'Manage API keys',
    promptIntro:
      'Set up the {{appName}} CLI (`{{bin}}`) on this machine so you can work with {{appName}} at {{serverUrl}}.',
    promptSteps: {
      checkNode:
        'Check that Node.js 24 or newer is installed (on Windows, run inside WSL).',
      install:
        'Install the CLI with this short-lived download token (treat the token as a secret and do not repeat it in your reply):\n{{installCommand}}',
      skills: 'Install the bundled CLI skills with `{{bin}} skills install`.',
      login:
        'Run `{{loginCommand}}` and give me the verification link and code to approve in my browser.',
      verify:
        'Finish with `{{bin}} whoami` and `{{bin}} --help` to confirm the connection.',
    },
    platforms: {
      unix: 'macOS / Linux',
      windows: 'Windows (WSL)',
    },
    wslNote: 'Run these commands inside WSL Ubuntu on Windows.',
    steps: {
      install: 'Install the CLI',
      login: 'Sign in through your browser',
      skills: 'Install bundled agent skills',
      verify: 'Verify your session and list commands',
    },
  },
};

export default shellEnUS;
