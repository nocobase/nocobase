import type { LocaleResource } from '@nocobase/i18n';

import accessEnUS from '../../shared/locales/access.en-US.js';
import chatEnUS from './chat.en-US.js';
import { mergeLocale } from './merge.js';
import shellEnUS from './shell.en-US.js';
import panelEnUS from './panel.en-US.js';
import pricesEnUS from './prices.en-US.js';
import skillsEnUS from './skills.en-US.js';
import servicesEnUS from './services.en-US.js';
import runtimesEnUS from './runtimes.en-US.js';
import runWaitEnUS from './runWait.en-US.js';
import mcpEnUS from './mcp.en-US.js';
import cliSettingsEnUS from './cli-settings.en-US.js';

const pages = {
  actionEditor: {
    title: 'Action permissions',
    scopeTitle: 'Permission scope',
    hint: 'An agent can only perform actions within this scope that the active user also has permission to run.',
    scopes: {
      callerBusiness: {
        title: 'Follow current user (business operations only)',
        description:
          'Dynamically follows the active user’s business permissions (excludes System settings and high-risk operations). New business modules work automatically.',
      },
      custom: {
        title: 'Custom scope',
        description:
          'Choose the exact actions this agent may perform, still intersected with the active user’s permissions. Enable System settings actions here when needed.',
      },
    },
    templates: {
      businessReadOnly: 'Read-only business operations',
      opsReadOnly: 'Read-only troubleshooting (System settings)',
    },
    app: 'Business actions',
    portals: 'Multi-portal',
    settings: 'System settings (Ops)',
    optIn:
      'System access is off by default. The preset replaces this tab’s selection with read-only checks.',
    preset: 'Preset: Read-only troubleshooting',
    clear: 'Clear selection',
    all: 'All',
    granted: 'Granted',
    risk: 'Risk',
    search: 'Search actions',
    default: 'Default',
    empty: 'No matching actions',
    hidden: 'Hidden human-only actions',
  },
  myConversations: 'My conversations',
  fileUsage: 'Chat attachments',
  skillFileUsage: 'Skill files',
  modelSuggestions: {
    design:
      'Strongest reasoning: proposals, architecture, hard investigations and reviews of important changes; also routine implementation, cross-package changes and writing proposals.',
    large:
      'Larger implementations, cross-package changes, refactoring and routine implementation; also proposals, code review and small changes.',
    review:
      'Code review and analysis of CI failures; also proposals and hard investigations.',
    routine:
      'Routine implementation, small fixes, tests and wording; also analysis of CI failures.',
    small:
      'Small changes, mechanical edits and tests, cheap and fast; also analysis of CI failures.',
    explanation:
      'Understanding requirements, explanations and writing proposals.',
  },
  goodAtTemplates: {
    fill: 'Fill from template',
    design: 'Design and review',
    large: 'Larger implementation',
    review: 'Code review and CI',
    routine: 'Routine implementation',
    small: 'Small changes',
    explanation: 'Explanation and proposals',
    undo: 'Undo',
  },

  actions: {
    back: 'Back',
    cancel: 'Cancel',
    close: 'Close',
    done: 'Done',
    delete: 'Delete',
    edit: 'Edit',
    save: 'Save',
  },
  common: {
    filters: 'Filters',
    refresh: 'Refresh',
    cancel: 'Cancel',
    copy: 'Copy',
    copied: 'Copied',
    save: 'Save',
    close: 'Close',
    create: 'Create',
    createNamed: 'Create "{{name}}"',
    creating: 'Creating…',
    noOptions: 'No options',
    forbidden: 'You are not allowed to do this.',
    loading: 'Loading',
    notFound: 'It no longer exists.',
    requestFailed: 'The request failed. Try again.',
    retry: 'Retry',
    secretKept: 'Set — leave empty to keep it',
  },
  status: { loading: 'Loading' },
  unsavedChanges: {
    description: 'What you entered has not been submitted and will be lost.',
    discard: 'Discard',
    keepEditing: 'Keep editing',
    title: 'Discard unsaved changes?',
  },
  errors: {
    boundRunnerIncompatible:
      'This runtime cannot run the selected Agent. Switch runtime to continue.',
    CONFLICT: 'It changed in the meantime. Reload and try again.',
    REVISION_CONFLICT: 'It changed in the meantime. Reload and try again.',
    FORBIDDEN: 'You are not allowed to do this.',
    AGENT_NOT_FOUND: 'It no longer exists.',
    RUN_NOT_FOUND: 'It no longer exists.',
    SKILL_NOT_FOUND: 'It no longer exists.',
    SKILL_VERSION_NOT_FOUND: 'It no longer exists.',
    CONVERSATION_NOT_FOUND: 'It no longer exists.',
    RUNNER_NOT_FOUND: 'It no longer exists.',
    VARIABLE_NOT_FOUND: 'It no longer exists.',
    MODEL_SERVICE_NOT_FOUND: 'It no longer exists.',
    SCOPE_NOT_FOUND: 'It no longer exists.',
    INVALID_INPUT: 'Some values are not valid.',
    SECRETS_KEY_MISSING:
      'Variables cannot be saved or shown: the server has no secrets key. Ask an administrator to set secrets.keys in the application configuration.',
    details: {
      AGENT_EXISTS: 'This model already has an agent.',
      AGENT_CHAT_LIMITED:
        'The team default Agent must be one everyone may chat with.',
      AGENT_MANAGED: 'This action is not available for this agent.',
      CHAT_AGENT_UNAVAILABLE: 'This Chat Agent is not available.',
      EFFORT_UNSUPPORTED:
        'This agent does not support the chosen reasoning effort. Choose another one.',
      MODEL_KEY_REQUIRED:
        'Enter the API key again after changing the provider, protocol, host, or port.',
      MODEL_UNAVAILABLE: 'This model is not available.',
      NO_CHAT_AGENT: 'There is no Chat Agent you may use.',
      SERVICE_UNAVAILABLE:
        'This model service does not exist or is turned off.',
      NO_CHAT_MODEL: 'No enabled chat model is configured.',
      SKILL_ARCHIVE_INVALID: 'This file is not a zip archive that can be read.',
      SKILL_FILE_MISSING:
        'The archive has no SKILL.md at its root or in its only top folder.',
      SKILL_TOO_LARGE: 'The skill is over the total size limit.',
      SKILL_TOO_MANY_FILES: 'The skill has too many files.',
      tooLarge: 'A file in the skill is over the size limit.',
    },
    AGENT_TEAM_DEFAULT:
      'This agent is the team default Agent. Choose another team default above first.',
  },
  modelChecks: {
    timeout: 'the request timed out',
    unreachable: 'the provider could not be reached',
    httpStatus: 'the provider answered HTTP {{status}}',
    noApiKey: 'the service has no API key',
    baseUrlRequired: 'the provider needs a base URL',
    invalidModelList: 'the provider’s model list is not valid JSON',
    badResponse: 'the provider’s answer could not be read',
    noVector: 'the model returned no vector',
    wrongDimensions:
      'the model returned vectors of {{size}} dimensions, not {{dimensions}}',
    providerUnavailable:
      'the provider “{{provider}}” is not available: its plugin is not installed or enabled',
    kindUnsupported: '{{provider}} does not offer this kind of model',
    unexpected: 'unknown reason',
  },
  command: {
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the text and copy it yourself.',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    unavailableNow: 'Unavailable now',
    title: 'Agents',
    display: {
      search: 'Search models or providers',
      select: 'Select {{name}}',
      showDisabled: 'Show disabled',
      hideDisabled: 'Hide disabled',
    },
    filterLabel: 'Show agents',
    filters: {
      all: 'All {{count}}',
      enabled: 'Enabled {{count}}',
      unreported: 'No runtime {{count}}',
    },
    loadFailed: 'Could not load the agents',
    loadMore: 'Load more',
    emptyTitle: 'No agents yet',
    noneEnabled: 'No enabled agents',
    noneEnabledHint:
      'Every agent is disabled. Switch the state filter to see them.',
    columns: {
      agent: 'Agent',
      goodAt: 'Good at',
      where: 'Where it runs',
      effort: 'Reasoning effort',
      state: 'Status',
    },
    where: {
      none: 'No runtime',
      team_one: '{{count}} shared runtime',
      team_other: '{{count}} shared runtimes',
      personal_one: '{{count}} personal runtime online',
      personal_other: '{{count}} personal runtimes online',
      both: '{{team}} shared · {{personal}} personal',
      names: '{{names}}',
      noneOnline: 'No runtime online now',
      personalOnly: 'Personal runtimes only',
      lastReported: 'Last reported {{when}}',
    },
    state: {
      enabled: 'Enabled',
      disabled: 'Disabled',
      unreported: 'No runtime',
    },
    effort: {
      default: "Tool's default",
      off: 'Off',
      none: 'Off',
      minimal: 'Minimal',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      xhigh: 'Extra high',
      max: 'Max',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one: 'Reported by {{count}} runtime online: {{names}}.',
      reportedBy_other: 'Reported by {{count}} runtimes online: {{names}}.',
      noRunnerNow: 'No runtime that has it is online now.',
      effortHint: 'The level the agent runs work at.',
      personalOnly:
        'Only personal runtimes have it: it takes only work their owners start.',
    },
    edit: {
      title: 'Edit {{name}}',
      enabled: 'Enabled',
      done: '{{name}} saved',
      model: 'Model',
    },
    available: {
      open: 'Add agent',
      status: {
        available: 'Available',
        needsSetup: 'Needs setup',
        versionTooOld: 'Version too low',
        failed: 'Detection failed',
      },
      setupUnknown:
        'This tool needs setting up, but we don’t know the command for it.',
      upgradeAdvice:
        'Upgrade the tool and its ACP adapter to the latest releases on the runtime, then refresh detection.',
      noDetail: 'The tool gave no further detail.',
      runners_one: '{{count}} runtime',
      runners_other: '{{count}} runtimes',
    },
    clearFilters: 'Clear filters',
    emptyDescription:
      'Add a Chat Agent from a model service, or a Coding Agent from a coding tool a runtime reports.',
    emptyReadOnly:
      'No agent has been added yet. Ask an administrator to add one.',
    noMatch: 'No agent matches the search or filters.',
  },
  agentSkills: {
    title: 'Skills',
    description:
      'Manuals the agent reads when a task matches their description. Placed in its working directory before every run.',
    manage: 'Manage skills',
    placeholder: 'Select skills',
    empty: 'No skills yet.',
    save: 'Save skills',
    descriptionOnline:
      'Manuals the agent reads when a task matches their description, in a read-only sandbox on the server.',
  },
  brief: {
    preview: 'Preview full prompt',
    previewTitle: 'Preview full prompt',
    previewDescription:
      'What a run of this agent would be sent now, on a made-up subject. Nothing is queued.',
    scenario: 'Scenario',
    sample:
      'On a made-up subject: {{subject}}. Values marked [sample] are made up.',
    previewFailed: 'Could not render the full prompt.',
    system: 'System prompt',
    showAs: 'Show as',
    rendered: 'Rendered',
    raw: 'Raw',
    platform: 'Platform rules and task · about {{size}} characters (English)',
    platformNote:
      'Platform rules are sent in English; the agent still replies in your language.',
    agentPrompt: 'Agent prompt (written by you)',
    noAgentPrompt: 'This agent has no prompt of its own.',
    firstMessage: 'First message',
    empty: 'Empty',
    previewPlaceholders:
      'The bracketed notes about the runtime are filled in by the runtime that runs it: its working directories, and the initialization prompts of directories it just prepared.',
    placeholders:
      'The {{runner.…}} placeholders are filled in by the runtime that runs it: its working directories, and the initialization prompts of directories it just prepared.',
    layers: {
      system: 'Rules',
      task: 'Task',
      context: 'Context',
      agent: 'Agent prompt',
      turn: 'First turn',
    },
  },
  envVars: {
    title: 'Environment variables',
    description:
      'Passed to the coding tool on every run and masked in run records; values are not shown again after saving. Anyone who may use a shared agent can receive these values on their own computer; mark high-risk secrets "Shared runtimes only".',
    add: 'Add variable',
    addTitle: 'Add environment variable',
    editTitle: 'Replace {{name}}',
    writeOnly: 'The value is stored encrypted and replaces the previous value.',
    name: 'Name',
    nameHint: 'Upper-case letters, digits and underscores.',
    value: 'Value',
    valueTooLong: 'The value is larger than 8 KB.',
    keepValueHint: 'Leave it empty to keep the current value.',
    teamRunnersOnly: 'Shared runtimes only',
    teamRunnersOnlyHint:
      'Without it, a run sends the value to the runtime that takes it, including the personal runtime of anyone who may use the agent. With it, only a shared runtime takes runs that get this variable.',
    teamRunnersOnlyBadge: 'Shared runtimes only',
    fromRunner: 'Take from the runtime',
    fromRunnerHint:
      'No value is kept here: the runtime that takes a run provides it from its own machine, set there with {{command}} or passed with `--pass-env`. A runtime that does not provide it fails the run before it starts.',
    fromRunnerBadge: 'From the runtime',
    valueRequired: 'Enter a value, or keep taking it from the runtime.',
    empty: 'No environment variables.',
    scope: 'Scope',
    updated: 'Updated',
    actionsHead: 'Actions',
    edit: 'Replace value',
    actions: 'Actions for {{name}}',
    accessLog: 'Access log',
    accessLogAll: 'View the full access log',
    accessLogOf: 'Access log of {{name}}',
    accessLogDescription:
      'Who viewed, set or deleted the variables and when, and which runs received them.',
    delete: 'Delete',
    deleteTitle: 'Delete {{name}}?',
    deleteDescription: 'Runs after this no longer receive the variable.',
    deleteConfirm: 'Delete',
    deleted: 'Deleted {{name}}.',
    saved: 'Saved {{name}}.',
    updatedBy: '{{name}} · {{time}}',
    reveal: 'Reveal values',
    revealTitle: 'Reveal the values?',
    revealAudit:
      'Revealing is recorded in the access log with your name and the time.',
    revealedTitle: 'Variable values',
    revealedNote: 'This reveal was recorded. Close it when you are done.',
    runner: 'Runtime {{id}}',
    auditsEmpty: 'Nothing recorded yet.',
    auditAction: {
      reveal: 'revealed',
      set: 'set',
      delete: 'deleted',
      deliver: 'received for a run',
    },
    nameProblems: {
      required: 'Enter a name.',
      pattern:
        'Use only upper-case letters, digits and underscores, not starting with a digit.',
      reserved: 'This name is reserved.',
      duplicate: 'A variable with this name exists; edit it instead.',
    },
  },
  scopeVariables: {
    title: 'Variables and secrets',
    description:
      'Given to every agent working here. More specific variables (a working directory’s, then the agent’s) win over these.',
  },
  scopes: { workdir: 'Working directory' },
  subjects: { conversation: 'Conversation', consultation: 'Consultation' },
  usage: {
    refreshFailed:
      'Could not refresh the usage. The figures below are from the last successful load.',
    legacyChat: {
      title: 'Chat conversations before the upgrade',
      description:
        'Recorded before Chat Agent conversations were counted with the runs above, so they are read by date and model only, without agent, person or conversation.',
      turns: 'Turns',
      origins: {
        panel: 'Chat panel',
        scope: 'Application assistant',
        entry: 'Other entry',
      },
    },
    export: {
      label: 'Export',
      csv: 'CSV',
      json: 'JSON',
      durationMs: 'Duration (ms)',
      reasoning: 'Reasoning',
    },
    kpi: {
      label: 'Key figures',
      cost: 'Estimated cost',
      coverage: '{{priced}} of {{total}} runs priced',
      runs: 'Runs and turns',
      duration: 'Working time {{duration}}',
      tokens: 'Tokens',
      cacheHit: 'Cache hit rate {{rate}}',
      other: 'Other model use',
      calls: 'Calls: {{count}}',
    },
    agentDeleted: 'Deleted',
    builtinChat: 'Chat without an agent',
    otherUse: {
      refreshFailed:
        'Could not refresh the other model use. The figures below are from the last successful load.',
      sources: {
        knowledgeIndexing: 'Knowledge base indexing',
        knowledgeSearch: 'Knowledge base search',
        webSearch: 'Web search',
      },
      unpricedNote:
        'Some of these models have no price yet, so their cost reads “—”.',
      loadFailed: 'Could not load the other model use',
      title: 'Other model use',
      description:
        "The application's own model calls outside agents, such as indexing and searching the knowledge base.",
      purpose: 'Use',
      source: 'Asked by',
      model: 'Model',
      calls: 'Calls',
      units: 'Items',
      purposes: {
        embedding: 'Embeddings',
        rerank: 'Reranking',
        text: 'Text generation',
      },
    },
    title: 'Usage',
    description:
      'What Chat Agent conversations and Coding Agent runs used, and what they cost at the current model prices.',
    loadFailed: 'Could not load the usage',
    groupBy: 'Group by',
    groupByValue: 'Group by {{group}}',
    empty: 'No usage in this period',
    emptyHint: 'Choose a longer period to see earlier use.',
    noMatch: 'No usage matches the filters in this period.',
    total: 'Total',
    noGroup: 'None',
    unknown: 'Unknown',
    onlineTool: 'Chat Agent (model service)',
    setPrices: 'Set prices',
    chart: {
      title: 'Daily trend',
      loadFailed: 'Unable to load the chart',
      metric: 'Show',
      cost: 'Cost',
      tokens: 'Tokens',
      total: 'Total',
      other: 'Other',
    },
    pricedNote:
      'Cost covers {{priced}} of {{total}} runs; these models have no price yet: {{models}}.',
    filters: {
      reset: 'Reset filters',
      allTypes: 'All agent types',
      agentType: 'Agent type',
      allGroups: 'All: {{group}}',
      agent: 'Agent',
      allAgents: 'All agents',
      person: 'Woken by',
      allPeople: 'Everyone',
      range: 'Date range',
      presets: 'Quick ranges',
    },
    presets: {
      last7: 'Last 7 days',
      last30: 'Last 30 days',
      thisMonth: 'This month',
      lastMonth: 'Last month',
      last90: 'Last 90 days',
    },
    groups: {
      agent: 'Agent',
      person: 'Woken by',
      group: 'Group',
      subject: 'Subject',
      day: 'Day',
      model: 'Model',
      tool: 'Source',
      type: 'Agent type',
    },
    columns: {
      runs: 'Runs',
      duration: 'Duration',
      input: 'Input',
      output: 'Output',
      cacheRead: 'Cache read',
      cacheWrite: 'Cache write',
      cost: 'Estimated cost',
    },
  },
  defaultSkills: {
    title: 'Default skills',
    description: 'Every agent working here gets these skills too.',
    save: 'Save skills',
    saved: 'Default skills saved.',
  },
  runs: {
    title: 'Execution log',
    empty: 'No runs yet.',
    loadFailed: 'Unable to load the execution log',
    unknownAgent: 'Agent',
    attempt: 'attempt {{attempt}} of {{max}}',
    viewTranscript: 'View transcript',
    transcriptTitle: 'Run transcript',
    viewAll: 'View all {{count}}',
    allTitle: 'All runs ({{count}})',
    filters: {
      agent: 'Agent',
      status: 'Status',
      allAgents: 'All agents',
      allStatuses: 'All statuses',
    },
    noMatch: 'No runs match these filters.',
    cancel: 'Stop',
    stopping: 'Stopping…',
    cancelTitle: 'Stop this run?',
    cancelDescription:
      '{{name}} will be stopped. What it already changed stays.',
    cancelRequested: 'Stop requested',
    retry: 'Retry',
    retried: 'Run queued again',
    viewBrief: 'View full prompt',
    briefTitle: 'Full prompt',
    briefDescription: 'What the agent was told when this run was last claimed.',
    briefOf: 'Attempt {{attempt}}, claimed {{time}}',
    briefUnavailable: 'No full prompt is available for this run.',
    processDataCleared:
      'Run process data has been cleared under the retention policy.',
    briefFailed: 'Could not load the full prompt',
    workspaceReset: {
      button: 'Clean working directory',
      title: 'Clean the working directory?',
      description:
        'The next run starts from a fresh checkout and is given the initialization prompts again. Changes that were not pushed are lost on that runtime. A directory used in place is never deleted.',
      confirm: 'Clean',
      done: 'The next run starts from a fresh checkout.',
    },
    stateChanged: 'The run changed state. The log has been refreshed.',
    status: {
      queued: 'Queued',
      dispatched: 'Dispatched',
      running: 'Running',
      completed: 'Turn ended',
      failed: 'Failed',
      cancelled: 'Cancelled',
      cancelling: 'Stopping',
    },
    /** This plugin's own triggers; a subject's are named by the application (the vocabulary). */
    trigger: {
      retry: 'Retry',
      message: 'Message',
      consultation: 'Consultation',
    },
    activity: {
      queued: '{{name}} was queued',
      dispatched: '{{name}} is starting',
      running: '{{name}} started working',
      completed: '{{name}} ended its turn',
      failed: '{{name}} failed',
      cancelled: '{{name}} was stopped',
    },
    live: {
      working: '{{name}} is working',
      workingFor: '{{name}} is working · {{minutes}} min',
      queued: '{{name}} is queued',
    },
  },
  transcript: {
    title: 'Run transcript',
    notFound: 'This run does not exist.',
    waiting: 'Waiting for the agent to start…',
    empty: 'This run recorded no events.',
    fetchFailed: 'Unable to fetch new events. Retrying…',
    expand: 'Show all',
    truncated: 'Cut short: the full text was too long to keep.',
    summary_one: 'Created {{created}} · {{count}} event',
    summary_other: 'Created {{created}} · {{count}} events',
    took: 'took {{duration}}',
    pendingInputs_one: '{{count}} comment waiting for the agent',
    pendingInputs_other: '{{count}} comments waiting for the agent',
    inputDelivered_one: 'Delivered to the agent',
    inputDelivered_other: '{{count}} inputs delivered to the agent',
    tokens: '{{input}} tokens in, {{output}} out',
    kinds: {
      text: 'Agent',
      thinking: 'Thinking',
      toolUse: 'Tool',
      toolResult: 'Result',
      allowed: 'Allowed',
      denied: 'Denied',
      input: 'Input',
      checkout: 'Checkout',
      status: 'Status',
      error: 'Error',
      usage: 'Usage',
    },
  },
  failures: {
    runnerUpgrade:
      'Interrupted for an execution machine update; the run will continue.',
    runnerDiskFull: 'The execution machine ran out of disk space.',
    runnerOfflineBeforeStart:
      'The runtime went offline before starting the run.',
    runnerOffline: 'The runtime went offline.',
    leaseExpired: 'The runtime stopped reporting.',
    startTimeout: 'The runtime did not start the run in time.',
    cancelled: 'Cancelled.',
    idleTimeout: 'The agent stopped making progress.',
    setupFailed: 'The run could not be prepared.',
    cliUnavailable: 'The runtime could not install the application CLI.',
    workspaceBusy:
      'The working directory is busy; waiting for another attempt.',
    checkoutFailed: 'The repository checkout failed.',
    toolAuth: 'The coding tool is not signed in on the runtime.',
    toolQuota: 'The coding tool ran out of quota.',
    sessionUnavailable:
      'The original coding-tool session could not be resumed.',
    toolRateLimit: 'The coding tool was rate limited.',
    toolNetwork: 'The coding tool could not reach its service.',
    toolProcess: 'The coding tool exited unexpectedly.',
    contextOverflow: 'The conversation grew too long for the model.',
    delegatedQueueTimeout: 'Delegation queue timeout; withdrawn',
    queuedExpired: 'No runtime took the run in time.',
    modelUnavailable: 'The agent’s model is not available.',
    stepLimit: 'The agent called tools too many times without answering.',
    policyRefused: 'No runtime’s policy lets it take this work.',
    prepareNetwork:
      'The runtime could not reach the repository host while preparing the run.',
    repoAccessUnavailable: 'Repository access is temporarily unavailable.',
    repoAccessDenied:
      'The application will not issue a credential for one of the run’s repositories.',
    unknown: 'The run failed.',
  },
  format: {
    accountWindow: 'Account',
    days: '{{count}}d',
    hours: '{{count}}h',
    minutes: '{{count}}m',
    seconds: '{{count}}s',
    hoursMinutes: '{{hours}}h {{minutes}}m',
    minutesSeconds: '{{minutes}}m {{seconds}}s',
  },
  pagination: {
    previous: 'Previous',
    next: 'Next',
    page: 'Page {{page}} of {{pages}}',
    total: '{{count}} in total',
  },
};

/** The pages' texts with the permission titles the server registers (`shared/locales`). */
const enUS: typeof pages &
  typeof panelEnUS &
  typeof runtimesEnUS &
  typeof accessEnUS &
  typeof chatEnUS &
  typeof servicesEnUS &
  typeof pricesEnUS &
  typeof skillsEnUS &
  typeof runWaitEnUS &
  typeof mcpEnUS &
  typeof cliSettingsEnUS = {
  ...pages,
  openAgentSettings: panelEnUS.openAgentSettings,
  ...runtimesEnUS,
  ...chatEnUS,
  chat: mergeLocale(chatEnUS.chat, panelEnUS.chat),
  ...servicesEnUS,
  ...pricesEnUS,
  ...skillsEnUS,
  ...runWaitEnUS,
  ...mcpEnUS,
  ...cliSettingsEnUS,
  access: accessEnUS.access,
};

/** English is the source of truth for this plugin's locale shape. */
export type AgentsResource = LocaleResource<typeof enUS>;

const withShell: typeof enUS & typeof shellEnUS = {
  ...enUS,
  agents: mergeLocale(enUS.agents, shellEnUS.agents),
  usage: mergeLocale(enUS.usage, shellEnUS.usage),
  me: shellEnUS.me,
  cli: shellEnUS.cli,
};

export default withShell;
