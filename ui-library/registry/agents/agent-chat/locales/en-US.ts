export interface AgentChatLocale {
  readonly openAgentSettings: string;
  readonly chat: {
    readonly sharing: {
      readonly related: string;
      readonly title: string;
      readonly description: string;
      readonly sensitive: string;
      readonly asOf: string;
      readonly agentUnavailable: string;
      readonly recipient: string;
      readonly share: string;
      readonly update: string;
      readonly revoke: string;
      readonly copy: string;
      readonly copied: string;
      readonly copyFailed: string;
      readonly none: string;
      readonly failed: string;
      readonly failedRecipients: string;
      readonly older: string;
      readonly empty: string;
    };
    readonly thinking: {
      readonly title: string;
      readonly choose: string;
      readonly useDefault: string;
      readonly levels: {
        readonly 'provider-default': string;
        readonly none: string;
        readonly minimal: string;
        readonly low: string;
        readonly medium: string;
        readonly high: string;
        readonly xhigh: string;
      };
      readonly adjusted: string;
      readonly adjustedToDefault: string;
      readonly warning: string;
    };
    readonly options: {
      readonly title: string;
      readonly summary: string;
      readonly effort: string;
      readonly effortValue: string;
      readonly providerDefault: string;
      readonly agentDefault: string;
      readonly defaultEffort: string;
      readonly runner: string;
      readonly runnerValue: string;
      readonly chooseRunner: string;
      readonly online: string;
      readonly auto: string;
      readonly autoHint: string;
      readonly team: string;
      readonly personal: string;
      readonly noOtherRunner: string;
      readonly switchTitle: string;
      readonly switchDescription: string;
      readonly switchConfirm: string;
      readonly cancel: string;
      readonly pending: string;
      readonly pendingShort: string;
      readonly pendingUnavailable: string;
      readonly runnerUnavailable: string;
      readonly useAuto: string;
      readonly undo: string;
      readonly efforts: {
        readonly off: string;
        readonly minimal: string;
        readonly low: string;
        readonly medium: string;
        readonly high: string;
        readonly xhigh: string;
        readonly max: string;
        readonly ultra: string;
      };
    };
    readonly webSearch: {
      readonly title: string;
      readonly queryCount: string;
      readonly expand: string;
      readonly collapse: string;
      readonly toggle: string;
      readonly unsupported: string;
      readonly searching: string;
      readonly completed: string;
      readonly unverified: string;
      readonly unverifiedNotice: string;
      readonly partial: string;
      readonly failed: string;
      readonly cancelled: string;
      readonly interrupted: string;
      readonly timeout: string;
      readonly unavailable: string;
      readonly noEvidence: string;
      readonly sources: string;
    };
    readonly cancel: string;
    readonly editMessage: string;
    readonly copyMessage: string;
    readonly refreshReply: string;
    readonly copyFailed: string;
    readonly resend: {
      readonly rejected: string;
      readonly unknown: string;
      readonly needsSync: string;
    };
    readonly contextFailed: string;
    readonly approval: {
      readonly denyReason: string;
      readonly confirmDeny: string;
      readonly cancelDeny: string;
      readonly request: string;
      readonly approve: string;
      readonly deny: string;
      readonly denied: string;
      readonly failed: string;
    };
    readonly feedback: {
      readonly sending: string;
      readonly waiting: string;
      readonly thinking: string;
      readonly stopping: string;
    };
    readonly historicalReadOnly: string;
    readonly connectionUnknown: string;
    readonly allowAnother: string;
    readonly refreshHistory: string;
    readonly title: string;
    readonly ask: string;
    /** The header button that opens and closes the panel. */
    readonly launcher: string;
    readonly closeLauncher: string;
    readonly close: string;
    readonly expand: string;
    readonly restoreSize: string;
    readonly openPage: string;
    readonly openInPanel: string;
    readonly openInPanelSending: string;
    readonly openPageSending: string;
    readonly focusPageComposer: string;
    readonly pageReadOnly: string;
    readonly resizePanel: string;
    readonly emptyDescriptionPage: string;
    readonly more: string;
    readonly newConversation: string;
    readonly untitled: string;
    readonly rename: string;
    readonly renameHint: string;
    readonly archive: string;
    readonly unarchive: string;
    readonly you: string;
    readonly agentGone: string;
    readonly chatAgentGone: string;
    readonly anyAgent: string;
    readonly loadFailed: string;
    readonly notFound: string;
    readonly notFoundDescription: string;
    readonly emptyTitle: string;
    readonly emptyDescription: string;
    readonly noAgent: string;
    readonly chooseAgent: string;
    readonly messages: string;
    readonly olderMessages: string;
    readonly sources: {
      readonly panel: string;
    };
    readonly availability: {
      readonly online: string;
      readonly agentMissing: string;
      readonly agentArchived: string;
      readonly forbidden: string;
      readonly noModel: string;
      readonly noRunner: string;
      readonly othersPersonal: string;
      readonly modelUnavailable: string;
    };
    readonly reasoning: {
      readonly title: string;
      readonly thinking: string;
    };
    readonly clamp: {
      readonly more: string;
      readonly less: string;
    };
    readonly process: {
      readonly separator: string;
      readonly plan: string;
      readonly inProgress: string;
      readonly thinking: string;
      readonly failed_one: string;
      readonly failed_other: string;
      readonly counts: {
        readonly think_one: string;
        readonly think_other: string;
        readonly execute_one: string;
        readonly execute_other: string;
        readonly read_one: string;
        readonly read_other: string;
        readonly skill_one: string;
        readonly skill_other: string;
        readonly edit_one: string;
        readonly edit_other: string;
        readonly search_one: string;
        readonly search_other: string;
        readonly fetch_one: string;
        readonly fetch_other: string;
        readonly other_one: string;
        readonly other_other: string;
      };
      readonly kinds: {
        readonly think: string;
        readonly execute: string;
        readonly read: string;
        readonly skill: string;
        readonly edit: string;
        readonly search: string;
        readonly fetch: string;
        readonly other: string;
      };
      readonly actions: {
        readonly write: string;
        readonly create: string;
        readonly delete: string;
        readonly move: string;
      };
      readonly status: {
        readonly running: string;
        readonly stopped: string;
        readonly interrupted: string;
        readonly noOutput: string;
        readonly exitCode: string;
      };
      readonly meta: {
        readonly lines_one: string;
        readonly lines_other: string;
        readonly results_one: string;
        readonly results_other: string;
      };
      readonly output: {
        readonly full: string;
        readonly hideFull: string;
        readonly truncated: string;
        readonly unavailable: string;
        readonly loading: string;
        readonly omitted: string;
        readonly tail: string;
      };
      readonly input: string;
      readonly result: string;
      readonly subAgent: {
        readonly title: string;
        readonly untitled: string;
        readonly running: string;
        readonly done: string;
        readonly failed: string;
        readonly interrupted: string;
        readonly steps_one: string;
        readonly steps_other: string;
      };
      readonly turn: {
        readonly cancelled: string;
        readonly failed: string;
        readonly seconds_one: string;
        readonly seconds_other: string;
        readonly minutes: string;
        readonly input: string;
        readonly cached: string;
        readonly output: string;
      };
      readonly phase: {
        readonly waiting: string;
        readonly preparing: string;
        readonly starting: string;
        readonly thinking: string;
      };
      readonly stages: {
        readonly waiting: string;
        readonly preparing: string;
        readonly starting: string;
        readonly thinking: string;
      };
    };
    readonly review: {
      readonly waiting: string;
      readonly actions: {
        readonly execute: string;
        readonly edit: string;
        readonly read: string;
        readonly other: string;
      };
      readonly approved: string;
      readonly denied: string;
      readonly reason: string;
    };
    readonly queue: {
      readonly queued: string;
      readonly withdrawn: string;
      readonly unanswered: string;
      readonly withdraw: string;
      readonly taken: string;
    };
    readonly failure: {
      /** A reply's card titles: it failed, its result is not confirmed, or it was cancelled. */
      readonly failed: string;
      readonly stepLimit: string;
      readonly unknown: string;
      readonly cancelled: string;
      /** The card title of a turn stopped by its step limit, and its action to go on. */
      readonly paused: string;
      readonly continue: string;
      /** What a reply that did not finish means when there is no reason to give. */
      readonly check: string;
      readonly disconnected: string;
      readonly unconfirmed: string;
      readonly resend: string;
      readonly details: string;
      readonly hideDetails: string;
      readonly detailsUnavailable: string;
      readonly detailsLoading: string;
      readonly providerCode: string;
      readonly providerStatus: string;
      readonly model: {
        readonly quota: string;
        readonly rateLimit: string;
        readonly authentication: string;
        readonly timeout: string;
        readonly contextOverflow: string;
        readonly unavailable: string;
      };
      readonly retry: string;
      readonly log: string;
      readonly hideLog: string;
      readonly retryFailed: string;
      readonly sendAgain: string;
    };
    readonly code: {
      readonly copy: string;
      readonly copied: string;
    };
    readonly reply: {
      readonly writing: string;
      readonly interrupted: string;
    };
    readonly offline: {
      readonly agentMissing: string;
      readonly agentArchived: string;
      readonly forbidden: string;
      readonly noModel: string;
      readonly noRunner: string;
      readonly othersPersonal: string;
      readonly modelUnavailable: string;
      readonly kept: string;
      readonly fallback: string;
      readonly usingDefault: string;
      readonly restore: string;
    };
    readonly fileInputFailures: {
      readonly imageCapability: string;
      readonly unsupportedFormat: string;
      readonly formatMismatch: string;
      readonly invalidInline: string;
      readonly fileTooLarge: string;
      readonly inputTooLarge: string;
      readonly documentTooLarge: string;
      readonly contextTooLarge: string;
      readonly fileCount: string;
      readonly nativeFileCount: string;
      readonly unreadable: string;
      readonly extractionFailed: string;
      readonly extractionTimeout: string;
      readonly preparationFailed: string;
    };
    readonly notice: {
      readonly switchedToDefault: string;
      readonly switchedToOnline: string;
      readonly onlineFallbackUnavailable: string;
      readonly switchedBack: string;
      readonly runFailed: string;
      readonly runFailedReason: string;
      readonly runCancelled: string;
    };
    readonly consultation: {
      readonly title: string;
      readonly question: string;
      readonly answer: string;
      readonly steps: string;
      readonly usage: string;
      readonly state: {
        readonly running: string;
        readonly completed: string;
        readonly failed: string;
        readonly refused: string;
      };
    };
    readonly steps: {
      readonly title: string;
      readonly waiting: string;
      readonly starting: string;
      readonly thinking: string;
      readonly reading: string;
      readonly working: string;
      readonly count_one: string;
      readonly count_other: string;
      readonly started: string;
      readonly finished: string;
    };
    readonly pending: {
      readonly attachmentsGone: string;
      readonly sending: string;
      readonly failed: string;
      readonly retry: string;
      readonly discard: string;
    };
    readonly composer: {
      readonly label: string;
      readonly placeholder: string;
      readonly hint: string;
      readonly runningHint: string;
      readonly tooLong: string;
      readonly send: string;
      readonly stop: string;
      readonly stopping: string;
    };
    readonly attachments: {
      readonly attach: string;
      readonly label: string;
      readonly sent: string;
      readonly images: string;
      readonly files: string;
      readonly remove: string;
      readonly uploading: string;
      readonly tooLarge: string;
      readonly failed: string;
      readonly tooMany: string;
      readonly blocked: string;
      readonly waiting: string;
      readonly drop: string;
      readonly preview: string;
      readonly download: string;
      readonly previous: string;
      readonly next: string;
    };
    readonly context: {
      readonly label: string;
      readonly sent: string;
      readonly filter: string;
      readonly selection: string;
      readonly remove: string;
      readonly inspect: string;
      readonly preview: string;
    };
    readonly agents: {
      readonly models: string;
      readonly defaultModel: string;
      readonly runnerAgents: string;
      readonly modelPlaceholder: string;
      readonly modelSwitch: string;
      readonly modelOnlySwitch: string;
      readonly modelLoadFailed: string;
      readonly modelChangeFailed: string;
      readonly modelHint: string;
      readonly mixedHint: string;
      readonly search: string;
      readonly noResults: string;
      readonly switch: string;
      readonly withStatus: string;
      readonly chatWith: string;
      readonly startWith: string;
      readonly boundHint: string;
      readonly noneToChat: string;
      readonly none: string;
      readonly field: string;
      readonly unknown: string;
      readonly placeholder: string;
      readonly myDefault: string;
      readonly systemDefault: string;
      readonly personal: string;
      readonly temporary: string;
      readonly chatHint: string;
    };
    readonly history: {
      readonly title: string;
      readonly fold: string;
      readonly unfold: string;
      readonly search: string;
      readonly show: string;
      readonly active: string;
      readonly archived: string;
      readonly agent: string;
      readonly allAgents: string;
      readonly source: string;
      readonly allSources: string;
      readonly loadFailed: string;
      readonly noMatch: string;
      readonly noArchived: string;
      readonly empty: string;
      readonly more: string;
      readonly unread: string;
      readonly actions: string;
      readonly waiting: string;
      readonly running: string;
      readonly recent: string;
      readonly ownOnly: string;
    };
    readonly list: {
      readonly label: string;
      readonly archivedTitle: string;
      readonly back: string;
      readonly all: string;
      readonly filters: string;
      readonly waiting_one: string;
      readonly waiting_other: string;
      readonly active_one: string;
      readonly active_other: string;
      readonly today: string;
      readonly yesterday: string;
      readonly week: string;
      readonly earlier: string;
      readonly restore: string;
      readonly offline: string;
      readonly needsMe: string;
      readonly working: string;
      readonly failed: string;
      readonly confirm: string;
    };
    readonly loading: string;
    readonly retry: string;
    readonly errors: {
      readonly forbidden: string;
      readonly notFound: string;
      readonly requestFailed: string;
    };
    readonly transcript: {
      readonly waiting: string;
      readonly empty: string;
      readonly fetchFailed: string;
      readonly expand: string;
      readonly truncated: string;
      readonly events: string;
      readonly inputDelivered: string;
      readonly tokens: string;
      readonly kinds: {
        readonly text: string;
        readonly thinking: string;
        readonly toolUse: string;
        readonly toolResult: string;
        readonly allowed: string;
        readonly denied: string;
        readonly input: string;
        readonly checkout: string;
        readonly status: string;
        readonly error: string;
        readonly usage: string;
      };
    };
    readonly backToList: string;
    readonly backToConversation: string;
    readonly showDetails: string;
    readonly hideDetails: string;
    readonly detailsTitle: string;
    readonly sessionDetails: string;
    readonly runtime: string;
    readonly agent: string;
    readonly started: string;
    readonly usageTitle: string;
    readonly relatedWork: string;
    readonly unlink: string;
    readonly unlinkFailed: string;
    readonly expandPanel: string;
    readonly restorePanel: string;
    readonly delete: string;
    readonly deleteDialog: {
      readonly menu: string;
      readonly title: string;
      readonly description: string;
      readonly cancel: string;
      readonly confirm: string;
      readonly done: string;
      readonly body: string;
    };
    readonly usage: {
      readonly title: string;
      readonly context: string;
      readonly window: string;
      readonly input: string;
      readonly cached: string;
      readonly output: string;
      readonly cost: string;
    };
  };
}
const agentChatEnUS: AgentChatLocale = {
  openAgentSettings: 'Open agent settings',
  chat: {
    clamp: { more: 'Show more', less: 'Show less' },
    sharing: {
      related: 'Related records',
      title: 'Share snapshot',
      description:
        'Recipients can only see content from the time you share. An unfinished turn is excluded. Share again to update the snapshot.',
      sensitive:
        'This conversation may contain sensitive information. Share only with people who should see it.',
      asOf: 'Shared as of {{time}}',
      agentUnavailable: '{{name}} is no longer available.',
      recipient: 'Select application users',
      share: 'Share',
      update: 'Update',
      revoke: 'Revoke',
      copy: 'Copy link',
      copied: 'Link copied',
      copyFailed: 'Could not copy the link',
      none: 'No recipients yet.',
      failed: 'Could not load or update sharing. Please try again.',
      failedRecipients:
        'Could not share with: {{names}}. These users remain selected for retry.',
      older: 'Load older messages',
      empty: 'There are no finished turns in this snapshot.',
    },
    thinking: {
      title: 'Thinking level',
      choose: 'Thinking level: {{level}}',
      useDefault: 'Use the provider default',
      levels: {
        'provider-default': 'Default',
        none: 'Off',
        minimal: 'Minimal',
        low: 'Low',
        medium: 'Medium',
        high: 'High',
        xhigh: 'Extra high',
      },
      adjusted:
        'This model does not support the {{requested}} thinking level; {{used}} was used for this reply.',
      adjustedToDefault:
        'This model does not support the {{requested}} thinking level; the provider default was used for this reply.',
      warning:
        'The model may not have applied the {{level}} thinking level to this reply.',
    },
    options: {
      title: 'Conversation options',
      summary: 'Conversation options: {{summary}}',
      effort: 'Reasoning effort',
      effortValue: 'Reasoning effort: {{level}}',
      providerDefault: "Provider's default",
      agentDefault: 'Default',
      defaultEffort: 'Default',
      runner: 'Runtime',
      runnerValue: 'Runtime: {{name}}',
      chooseRunner: 'Choose a runtime',
      online: '{{n}} online',
      auto: 'Auto',
      autoHint: 'By your preference',
      team: 'Team',
      personal: 'Personal',
      noOtherRunner: 'No other runtime is available',
      switchTitle: 'Switch the runtime to {{name}}?',
      switchDescription:
        "Nothing stops now. Your next message binds this conversation to {{name}} and starts a fresh tool context there, without {{current}}'s local state.",
      switchConfirm: 'Switch',
      cancel: 'Cancel',
      pending:
        'Your next message switches to the runtime {{name}} (fresh context)',
      pendingShort: 'Next message switches to {{name}}',
      pendingUnavailable:
        '{{name}} is no longer available. Undo the switch or choose another runtime.',
      runnerUnavailable:
        '{{name}} is not available now. Choose another runtime or use Auto.',
      useAuto: 'Use Auto',
      undo: 'Undo',
      efforts: {
        off: 'Off',
        minimal: 'Minimal',
        low: 'Low',
        medium: 'Medium',
        high: 'High',
        xhigh: 'Extra high',
        max: 'Max',
        ultra: 'Ultra',
      },
    },
    webSearch: {
      title: 'Web search',
      queryCount: 'Queries · {{count}}',
      expand: 'Expand',
      collapse: 'Collapse',
      toggle: 'Search the web',
      unsupported: 'Select a supported model to enable web search.',
      searching: 'Searching…',
      completed: 'Sources retrieved',
      unverified: 'Search not verified',
      unverifiedNotice:
        'The provider returned an answer without search evidence. Search execution, freshness and sources could not be verified.',
      partial: 'Some searches failed',
      failed: 'Search unavailable',
      cancelled: 'Search cancelled',
      interrupted: 'Search interrupted',
      timeout: 'Search timed out.',
      unavailable: 'Search is temporarily unavailable.',
      noEvidence: 'No verified web evidence was returned.',
      sources: 'Sources',
    },
    cancel: 'Cancel',
    editMessage: 'Edit',
    copyMessage: 'Copy',
    refreshReply: 'Regenerate',
    copyFailed: 'Could not copy the message.',
    resend: {
      rejected: 'The message was not resent. Your edit has been kept.',
      unknown:
        'The resend result is unknown. Refresh history and wait before trying again; the message may already have been accepted.',
      needsSync:
        'The message was accepted, but history has not synchronized. Refresh history; do not send it again.',
    },
    contextFailed:
      'Could not read the selected context or send the message. Check the current page and try again.',
    approval: {
      denyReason: 'Reason (optional)',
      confirmDeny: 'Confirm denial',
      cancelDeny: 'Cancel',
      request: 'This tool needs your approval before it runs.',
      approve: 'Approve',
      deny: 'Deny',
      denied: 'Tool execution was denied.',
      failed:
        'Approval was not confirmed. Refresh the saved message before trying again.',
    },
    feedback: {
      sending: 'Sending…',
      waiting: 'Waiting for the agent…',
      thinking: 'Thinking…',
      stopping: 'Stop requested. Waiting for the agent to finish…',
    },
    historicalReadOnly:
      'This historical conversation is read-only. Start a new chat to continue.',
    connectionUnknown:
      'Connection interrupted. The result is unknown. Refresh saved history before deciding to send again.',
    allowAnother: 'Allow another send (may duplicate)',
    refreshHistory: 'Refresh history',
    title: 'Agent chat',
    ask: 'Ask Agent',
    launcher: 'Open chat',
    closeLauncher: 'Close chat',
    close: 'Close',
    expand: 'Full width',
    restoreSize: 'Back to side panel',
    openPage: 'Open full screen',
    openInPanel: 'Open in side panel',
    openInPanelSending: 'Opens in the side panel once the message is sent',
    openPageSending: 'Opens full screen once the message is sent',
    focusPageComposer: 'Go to the message box',
    pageReadOnly: 'This shared conversation is read-only',
    resizePanel: 'Resize the panel',
    emptyDescriptionPage: 'Ask anything, or describe the work to organize.',
    more: 'More',
    newConversation: 'New conversation',
    untitled: 'Untitled conversation',
    rename: 'Rename',
    renameHint: '{{title}} (click to rename)',
    archive: 'Archive',
    unarchive: 'Unarchive',
    you: 'You',
    agentGone: 'Deleted agent',
    chatAgentGone:
      'This conversation’s agent is no longer available: you can read the conversation, but not continue it. Start a new one with another agent.',
    anyAgent: 'Agent',
    loadFailed: 'Could not load the conversation',
    notFound: 'This conversation cannot be opened',
    notFoundDescription:
      'It may have been removed, or it belongs to someone else.',
    emptyTitle: 'What can {{name}} do for you?',
    emptyDescription:
      'Ask anything, or describe the work to organize. What this page shows goes along as context.',
    noAgent:
      'There is no agent you may chat with. Ask an administrator to enable one, or connect a runtime.',
    chooseAgent:
      'Choose who to chat with below. To start with an agent every time, set your default in your profile.',
    messages: 'Messages',
    olderMessages: 'Earlier messages',
    sources: {
      panel: 'Chat panel',
    },
    availability: {
      online: 'Online',
      agentMissing: 'Deleted',
      agentArchived: 'Not enabled',
      forbidden: 'Not available to you',
      noModel: 'Configure a chat model first',
      noRunner: 'No runtime online, cannot be chosen',
      othersPersonal: "Only others' personal runtimes have it",
      modelUnavailable: 'Model unavailable',
    },
    reasoning: {
      title: 'Reasoning',
      thinking: 'Thinking…',
    },
    process: {
      separator: ' · ',
      plan: 'Plan {{done}}/{{total}}',
      inProgress: 'In progress…',
      thinking: 'Thinking…',
      failed_one: '{{count}} failed',
      failed_other: '{{count}} failed',
      counts: {
        think_one: 'Thought',
        think_other: 'Thought {{count}} times',
        execute_one: 'Ran {{count}} command',
        execute_other: 'Ran {{count}} commands',
        read_one: 'Read {{count}} file',
        read_other: 'Read {{count}} files',
        skill_one: 'Read {{count}} skill',
        skill_other: 'Read {{count}} skills',
        edit_one: 'Edited {{count}} file',
        edit_other: 'Edited {{count}} files',
        search_one: 'Searched once',
        search_other: 'Searched {{count}} times',
        fetch_one: 'Fetched {{count}} page',
        fetch_other: 'Fetched {{count}} pages',
        other_one: 'Used {{count}} tool',
        other_other: 'Used {{count}} tools',
      },
      kinds: {
        think: 'Think',
        execute: 'Run',
        read: 'Read',
        skill: 'Skill',
        edit: 'Edit',
        search: 'Search',
        fetch: 'Fetch',
        other: 'Tool',
      },
      actions: {
        write: 'Write',
        create: 'Create',
        delete: 'Delete',
        move: 'Move',
      },
      status: {
        running: 'Running',
        stopped: 'Stopped',
        interrupted: 'Interrupted',
        noOutput: 'No output',
        exitCode: 'Exit code {{code}}',
      },
      meta: {
        lines_one: '{{count}} line',
        lines_other: '{{count}} lines',
        results_one: '{{count}} result',
        results_other: '{{count}} results',
      },
      output: {
        full: 'View full output',
        hideFull: 'Hide full output',
        truncated: 'Output exceeded 64 KB and was truncated.',
        unavailable: 'Could not read the saved output.',
        loading: 'Loading saved output…',
        omitted: '… Earlier lines omitted: {{count}}',
        tail: '{{total}} lines · showing the last {{shown}}',
      },
      input: 'Input',
      result: 'Result',
      subAgent: {
        title: 'Sub-agent · {{task}}',
        untitled: 'Sub-agent',
        running: 'Working…',
        done: 'Done',
        failed: 'Failed',
        interrupted: 'Interrupted',
        steps_one: '{{count}} step',
        steps_other: '{{count}} steps',
      },
      turn: {
        cancelled: 'Stopped',
        failed: 'Failed',
        seconds_one: 'Took {{count}} second',
        seconds_other: 'Took {{count}} seconds',
        minutes: 'Took {{minutes}} min {{seconds}} s',
        input: 'Input {{count}}',
        cached: 'Cached {{count}}',
        output: 'Output {{count}}',
      },
      phase: {
        waiting: 'Waiting for a runtime to pick this up…',
        preparing: 'Preparing the workspace…',
        starting: 'Starting the agent…',
        thinking: 'Thinking…',
      },
      stages: {
        waiting: 'Runtime picks up',
        preparing: 'Prepare workspace',
        starting: 'Start agent',
        thinking: 'Think',
      },
    },
    review: {
      waiting: 'Waiting for your approval · {{action}}',
      actions: {
        execute: 'Run a command',
        edit: 'Change a file',
        read: 'Read a file',
        other: 'Use {{tool}}',
      },
      approved: 'You approved',
      denied: 'You denied',
      reason: 'Reason: {{reason}}',
    },
    queue: {
      queued: 'Queued · handled after this turn',
      withdrawn: 'Withdrawn',
      unanswered: 'Not answered: the turn ended first',
      withdraw: 'Withdraw',
      taken: 'The agent already has it',
    },
    failure: {
      stepLimit:
        'This turn paused at its limit of {{limit}} steps. The conversation and tool results are kept.',
      failed: 'Reply failed',
      unknown: 'Result not confirmed',
      cancelled: 'Cancelled',
      paused: 'Paused',
      continue: 'Continue',
      check:
        'Some actions may have completed. Check them before sending again.',
      disconnected:
        'The connection was interrupted, and this reply may have finished. Refresh history to check it before deciding whether to send again.',
      unconfirmed:
        'Some actions may have completed. Refresh history to check them before deciding whether to send again.',
      resend: 'Resend',
      details: 'View details',
      hideDetails: 'Hide details',
      detailsUnavailable: 'Could not read the model failure details.',
      detailsLoading: 'Loading details…',
      providerCode: 'Provider error code: {{code}}',
      providerStatus: 'Provider HTTP status: {{status}}',
      model: {
        quota:
          'The model service quota is exhausted. Check the account quota or spending limit.',
        rateLimit:
          'The model service received too many requests. Try again later.',
        authentication:
          'Model service authentication failed. Ask an administrator to check the configuration.',
        timeout: 'The request timed out. Try again.',
        contextOverflow:
          'The conversation exceeded the model’s context limit. Start a new conversation.',
        unavailable:
          'The model service is temporarily unavailable. Try again later.',
      },
      retry: 'Retry',
      log: 'View run log',
      hideLog: 'Hide run log',
      retryFailed:
        'Could not start the run again. Refresh the conversation; it may already have been retried.',
      sendAgain:
        'A retry might not give the agent your message again. Send it again to continue, or check the run log.',
    },
    code: {
      copy: 'Copy',
      copied: 'Copied',
    },
    reply: {
      writing: 'Writing…',
      interrupted: 'The reply stopped here.',
    },
    offline: {
      agentMissing: '{{name}} no longer exists',
      agentArchived: '{{name}} is not enabled',
      forbidden: 'You may no longer use {{name}}',
      noModel: 'Configure a chat model first',
      noRunner: '{{name}} has no runtime online right now',
      othersPersonal:
        "Only others' personal runtimes have {{name}}; connect a runtime of your own",
      modelUnavailable:
        'The model of {{name}} is not available; ask an administrator',
      kept: 'Your messages are kept and answered once it can answer.',
      fallback: 'Use another agent here',
      usingDefault:
        'This conversation temporarily uses {{name}} in place of {{own}}.',
      restore: 'Switch back to {{own}}',
    },
    fileInputFailures: {
      imageCapability:
        'Image input is not configured for this model. Switch to a model with verified image support.',
      unsupportedFormat:
        'Input for this attachment format is not configured for the selected model, and no local text extractor supports it. Use a supported document format or a model with verified file support.',
      formatMismatch:
        'The attachment filename and media type describe different document formats. Check the file format and upload it again.',
      invalidInline:
        'The attached file data is invalid or too large. Upload the file again or use a smaller file.',
      fileTooLarge:
        'An attachment exceeds its byte budget. Use a smaller file.',
      inputTooLarge:
        'The conversation attachments exceed the input byte budget. Use smaller files or start a new conversation.',
      documentTooLarge:
        'The attachment exceeds its extracted text budget. Use a smaller file.',
      contextTooLarge:
        'The conversation attachments exceed the extracted text budget. Use smaller files or start a new conversation.',
      fileCount:
        'The conversation exceeds the 100 file input limit. Start a new conversation.',
      nativeFileCount:
        'The conversation exceeds the configured native file limit. Use fewer attachments or convert them to a supported text document.',
      unreadable:
        'The attachment contains no readable text. Scanned documents require OCR.',
      extractionFailed:
        'The attachment text could not be extracted. Check that the document is readable and upload it again.',
      extractionTimeout:
        'Attachment text extraction timed out. Use a smaller file or try again.',
      preparationFailed:
        'The attachment could not be prepared. Check your access and the file format, then try again.',
    },
    notice: {
      switchedToDefault:
        'Switched to {{name}}, the system default, until {{own}} is back.',
      switchedToOnline:
        '{{own}} has no runtime for you now, so {{name}} answers until {{own}} is back.',
      onlineFallbackUnavailable:
        'The fallback Chat Agent cannot answer ({{reason}}). This conversation stays with {{own}} while it waits for a runtime.',
      switchedBack: 'Back with {{name}}.',
      runFailed: 'The agent stopped before answering.',
      runFailedReason: 'The agent stopped before answering: {{reason}}',
      runCancelled: 'Cancellation requested.',
    },
    consultation: {
      title: 'Consulted {{name}}',
      question: 'Question',
      answer: 'Answer',
      steps: 'Its steps',
      usage: 'Used {{input}} input and {{output}} output tokens.',
      state: {
        running: 'Answering…',
        completed: 'Answered',
        failed: 'Failed',
        refused: 'Refused',
      },
    },
    steps: {
      title: 'Steps',
      waiting: 'Waiting for a runtime to pick this up…',
      starting: 'Starting…',
      thinking: 'Thinking…',
      reading: 'Looking at {{subject}}',
      working: 'Working on {{subject}}',
      count_one: '{{count}} step',
      count_other: '{{count}} steps',
      started: 'The agent is replying.',
      finished: 'The agent finished replying.',
    },
    pending: {
      sending: 'Sending…',
      failed: 'Not sent',
      retry: 'Send again',
      discard: 'Discard',
      attachmentsGone:
        'Some files are no longer available: files not sent are kept for one day. Copy the text you need, discard this message, then add the files again.',
    },
    composer: {
      label: 'Message to the agent',
      placeholder: 'Ask, or describe the work to organize…',
      hint: 'Enter to send, Shift+Enter for a new line',
      runningHint: 'Working. You can stop this execution.',
      tooLong: 'At most {{max}} characters.',
      send: 'Send',
      stop: 'Stop',
      stopping: 'Stopping…',
    },
    attachments: {
      attach: 'Attach files',
      label: 'Files the next message carries',
      sent: 'Files sent with this message',
      images: 'Images',
      files: 'Files',
      remove: 'Remove {{name}}',
      uploading: 'Uploading…',
      tooLarge: 'Larger than {{max}}',
      failed: 'Could not upload',
      tooMany: 'At most {{max}} files per message.',
      blocked: 'Remove the files that could not be uploaded to send.',
      waiting: 'Sending once the files are uploaded…',
      drop: 'Drop files to attach them',
      preview: 'Preview {{name}}',
      download: 'Download {{name}}',
      previous: 'Previous image',
      next: 'Next image',
    },
    context: {
      label: 'Context the next message carries',
      sent: 'Context this message carried',
      filter: 'Filter: {{filter}}',
      selection: 'Selected text: “{{text}}”',
      remove: 'Remove context: {{label}}',
      inspect: 'Show context: {{label}}',
      preview: 'Context: {{label}}',
    },
    agents: {
      models: 'Models',
      defaultModel: 'Default model',
      runnerAgents: 'Agents',
      modelPlaceholder: 'Choose a model',
      modelSwitch: 'Model: {{name}} · {{service}}; choose a model or agent',
      modelOnlySwitch: 'Model: {{name}} · {{service}}; choose a model',
      modelLoadFailed: 'Could not load the conversation model',
      modelChangeFailed: 'Could not confirm the model change',
      modelHint: 'Choose an online model to chat with.',
      mixedHint:
        'Choose an online model or an Agent on a runtime to chat with.',
      search: 'Search models or agents',
      noResults: 'No matching models or agents',
      switch: 'Agent: {{name}}; choose another',
      withStatus: '{{name}}, {{status}}',
      chatWith: 'Chat with',
      startWith: 'Start a new conversation with',
      boundHint:
        'A conversation stays with its agent; choosing another starts a new conversation.',
      noneToChat: 'No agent you may chat with',
      none: 'No agent',
      field: 'Agent: {{name}}',
      unknown: 'Unknown agent',
      placeholder: 'Choose an agent',
      myDefault: 'My default',
      systemDefault: 'System default',
      personal: 'Personal runtimes only',
      temporary: 'Temporary',
      chatHint:
        'Lists the enabled agents and says why one cannot answer you now. Chat Agents answer with a model service; Coding Agents wait for an available runtime.',
    },
    history: {
      title: 'Conversations',
      fold: 'Fold the conversation list',
      unfold: 'Expand the conversation list',
      search: 'Search conversations',
      show: 'Show',
      active: 'Open',
      archived: 'Archived',
      agent: 'Agent',
      allAgents: 'All agents',
      source: 'Started from',
      allSources: 'Anywhere',
      loadFailed: 'Could not load conversations',
      noMatch: 'No conversation matches',
      noArchived: 'No archived conversations',
      empty: 'No conversations',
      more: 'Load more',
      unread: 'New reply',
      actions: 'Actions for {{title}}',
      waiting: 'Waiting for you',
      running: 'In progress',
      recent: 'Recent',
      ownOnly:
        'Only your conversations are listed. A conversation shared with someone is read-only for them.',
    },
    list: {
      label: 'Conversations',
      archivedTitle: 'Archived',
      back: 'Back to conversations',
      all: 'All',
      filters: 'Show',
      waiting_one: 'Needs me {{count}}',
      waiting_other: 'Needs me {{count}}',
      active_one: 'In progress {{count}}',
      active_other: 'In progress {{count}}',
      today: 'Today',
      yesterday: 'Yesterday',
      week: 'This week',
      earlier: 'Earlier',
      restore: 'Restore',
      offline: 'Runtime offline',
      needsMe: 'Needs me',
      working: 'In progress',
      failed: 'Failed',
      confirm: 'Question for you',
    },
    loading: 'Loading',
    retry: 'Retry',
    errors: {
      forbidden: 'You are not allowed to do this.',
      notFound: 'It no longer exists.',
      requestFailed: 'The request failed. Try again.',
    },
    transcript: {
      waiting: 'Waiting for the agent to start…',
      empty: 'This run recorded no events.',
      fetchFailed: 'Unable to fetch new events. Retrying…',
      expand: 'Show all',
      truncated: 'Cut short: the full text was too long to keep.',
      events: 'Run transcript',
      inputDelivered: '{{count}} input(s) delivered to the agent',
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
    backToList: 'Back to list',
    backToConversation: 'Back to conversation',
    showDetails: 'Show details',
    hideDetails: 'Hide details',
    detailsTitle: 'Session details',
    sessionDetails: 'Session',
    runtime: 'Runtime',
    agent: 'Agent',
    started: 'Started',
    usageTitle: 'Usage',
    relatedWork: 'Related work',
    unlink: 'Remove association',
    unlinkFailed: 'The association could not be removed.',
    expandPanel: 'Full width',
    restorePanel: 'Restore panel',
    delete: 'Delete',
    deleteDialog: {
      menu: 'Delete',
      title: 'Delete “{{title}}”?',
      description:
        'Its messages, files and associations are deleted for good, and an active run is stopped. Related records stay. This cannot be undone.',
      cancel: 'Cancel',
      confirm: 'Delete',
      done: 'Deleted “{{title}}”',
      body: 'Its messages, files and associations are deleted for good, and an active run is stopped. Related records stay. This cannot be undone.',
    },
    usage: {
      title: 'Usage',
      context: 'Context {{used}} / {{size}} tokens ({{percent}}%)',
      window: 'Context window',
      input: 'Input',
      cached: 'Cached',
      output: 'Output',
      cost: 'Cost',
    },
  },
};
export default agentChatEnUS;
