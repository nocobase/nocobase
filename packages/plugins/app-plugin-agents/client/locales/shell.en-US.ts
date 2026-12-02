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
      chatTitle: 'Add Chat Agent',
      steps: {
        type: 'Choose type',
        models: 'Choose models',
        goodAt: 'Good at',
      },
      typeQuestion: 'Which kind of agent?',
      service: 'Model provider',
      serviceHint:
        'Providers and API keys are managed under Model services; you can also add one here.',
      newService: 'New provider',
      noServices: 'No model provider yet: add one first.',
      models: 'Chat models',
      noModels: 'This provider has no enabled chat model.',
      added: 'Added',
      selected_one: '{{count}} selected',
      selected_other: '{{count}} selected',
      next: 'Next',
      back: 'Back',
      submit: 'Add',
      enableNow: 'Enable after adding',
      done_one: 'Added {{count}} agent.',
      done_other: 'Added {{count}} agents.',
      serviceState: {
        ok: 'Connected',
        disabled: 'Disabled',
        keyMissing: 'No API key',
      },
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
        'People can no longer pick it. Its conversations stay readable but cannot continue. You can add it again later.',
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
