/** The runtimes page (`client/pages/runtimes/`): the list, a runtime's sheet and adding a runtime. */
const runtimesPageEnUS = {
  runtimesPage: {
    description:
      'Machines with coding tools such as Claude Code and Codex. Once connected, agents on machines run here.',
    stats: {
      online: 'Online',
      offlineOne: '{{name}} offline {{time}}',
      offlineMany_one: '{{count}} offline',
      offlineMany_other: '{{count}} offline',
      running: 'Running',
      runningNone: 'Nothing running',
      runningOn: 'All on {{name}}',
      runningSpread_one: 'On {{count}} runtime',
      runningSpread_other: 'On {{count}} runtimes',
      queued: 'Queued',
      queuedHint: 'Waiting for a runtime that can take them',
      queuedFor: '{{tool}} waiting for {{name}}',
      queuedNone: 'Nothing waiting',
      idle: 'Idle slots',
      idleHint: '{{slots}} slots in all',
    },
    offlineAlert: {
      title_one: '{{name}} is offline; {{count}} conversation is queued',
      title_other: '{{name}} is offline; {{count}} conversations are queued',
      toolTitle_one:
        '{{name}} is offline; {{count}} {{tool}} conversation is queued',
      toolTitle_other:
        '{{name}} is offline; {{count}} {{tool}} conversations are queued',
      toolDescription:
        'Only {{name}} has {{tool}}. They continue on their own once it comes back; you can also install {{tool}} on another runtime.',
      description:
        'They continue on their own once a runtime that has their coding tool comes back; you can also install the tool on another runtime.',
      view: 'View {{name}}',
    },
    pausedAlert: {
      title: '{{name}} is paused',
      description_one:
        'It takes no new conversations; the {{count}} it runs finishes. New conversations go to other online runtimes.',
      description_other:
        'It takes no new conversations; the {{count}} it runs finish. New conversations go to other online runtimes.',
      descriptionIdle:
        'It takes no new conversations. New conversations go to other online runtimes.',
    },
    tabs: {
      label: 'Show runtimes',
      all: 'All',
      team: 'Team',
      personal: 'Personal',
    },
    search: 'Search name or tool',
    noMatch: 'No runtime matches.',
    columns: {
      runtime: 'Runtime',
      status: 'Status',
      tools: 'Coding tools',
      quota: 'Quota',
      version: 'Version',
    },
    shared: 'Team',
    personal: 'Personal',
    state: {
      running: 'Running {{active}}/{{slots}}',
      idle: 'Idle {{active}}/{{slots}}',
      offline: 'Offline · {{time}}',
      paused: 'Paused',
      pausedRunning: 'Paused · {{count}} running',
    },
    quotaWindow: '{{tool}} {{window}} quota',
    upgradeTo: 'Upgrade to {{version}}',
    revoked_one: '{{count}} revoked runtime',
    revoked_other: '{{count}} revoked runtimes',
    menu: {
      open: 'Details',
      pause: 'Pause',
      resume: 'Resume',
      revoke: 'Revoke',
      delete: 'Delete',
    },
    pause: {
      button: 'Pause',
      resume: 'Resume',
      paused: 'Paused {{name}}',
      resumed: 'Resumed {{name}}',
      banner: 'Paused',
      bannerHint_one:
        'It takes no new conversations; the {{count}} it runs finishes. Resume it at the top right to take work again.',
      bannerHint_other:
        'It takes no new conversations; the {{count}} it runs finish. Resume it at the top right to take work again.',
      bannerIdle:
        'It takes no new conversations. Resume it at the top right to take work again.',
    },
    sheet: {
      more: 'More actions',
      redetect: 'Detect coding tools again',
      tabs: {
        overview: 'Overview',
        tools: 'Coding tools',
        workspaces: 'Working directories',
        runs: 'Runs',
      },
      name: 'Name',
      purpose: 'Purpose',
      purposeTeam: 'Team · runs work anyone starts',
      purposePersonal: 'Personal · runs only its owner’s work',
      owner: 'Owner',
      noOwner: 'None',
      slots: 'Max concurrency',
      slotsNow: '{{count}} running now',
      heartbeat: 'Last heartbeat',
      connected: 'Connected',
      connectedBy: '{{date}} · owned by {{name}}',
      local: 'Machine limits',
      accepts: 'Accepts',
      variables: 'Variables provided',
      jobs: 'Build jobs',
      jobsHint: 'Run builds, tests and other jobs that call no model',
      offlineTitle: 'Offline; last heartbeat {{time}}',
      offlineLastSeen: 'Last online {{time}}.',
      offlineRun: 'Run',
      offlineHint:
        'on the machine to see why; once restarted it reconnects on its own and queued conversations continue.',
      localNote:
        'Machine limits are changed in the configuration file on the machine; they only show here.',
      toolsHint:
        'Only the tools found on this machine are listed. Turned off, a tool’s work is no longer sent here.',
      undetected_one: '{{count}} tool not found',
      undetected_other: '{{count}} tools not found',
      revoke: 'Revoke runtime',
      save: 'Save',
    },
    connect: {
      title: 'Add runtime',
      steps: {
        purpose: 'Purpose',
        install: 'Install',
        tools: 'Confirm tools',
      },
      who: 'Whose work may run on this machine',
      personal: 'Personal',
      personalHint: 'Runs only conversations I start. For your own computer.',
      team: 'Team',
      teamHint:
        'Runs conversations anyone starts, and receives their variables and secrets. For a dedicated build machine.',
      teamNotAllowed: 'Only someone who manages runtimes can add a team one.',
      slots: 'Max concurrency',
      slotsHint: 'Conversations it runs at once; you can change it later.',
      riskTitle: 'Agents have full access on this machine',
      riskHint:
        'A runtime is not a sandbox: agents can read and write files and run commands. Use a virtual or dedicated machine.',
      next: 'Next',
      back: 'Back',
      later: 'Connect later',
      check: 'View connection',
      system: {
        unix: 'macOS / Linux',
        wsl: 'Windows (WSL)',
      },
      run: 'Run on the machine',
      waiting: 'Waiting for the machine to connect…',
      waitingHint:
        'This moves on by itself once it connects. The token expires at {{time}} and works once.',
      noToolChoice: 'No need to choose coding tools now',
      noToolChoiceHint:
        'The runner reports the tools and models installed on the machine; choose which to turn on after it connects.',
      agentInstall: 'Let an agent install it',
      connectedTitle: '{{name}} is connected',
      connectedMeta:
        '{{system}} · runner {{version}} · {{purpose}} · max concurrency {{slots}}',
      detected_one: '{{count}} coding tool found',
      detected_other: '{{count}} coding tools found',
      noneDetected:
        'It found no coding tool. Install one on the machine, then detect again.',
      oldRunner:
        'This runner does not say which tools are installed; turn on the ones the machine has.',
      signIn: 'Sign in on {{name}}, then detect again',
      notInstalledHint: 'Not found on {{name}}',
      redetect: 'Detect again',
      addAgent: 'Use a new model in conversations?',
      addAgentHint:
        'Add an agent for a tool and model on this runtime so members can choose it.',
      addAgentLink: 'Add an agent',
      done: 'Done',
    },
  },
};

export type RuntimesPageLocale = typeof runtimesPageEnUS;

export default runtimesPageEnUS;
