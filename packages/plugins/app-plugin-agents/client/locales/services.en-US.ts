/** The Models page (`client/pages/models/`) and its model services UI (`client/online/`). */
const servicesEnUS = {
  models: {
    title: 'Model services',
    description:
      'The model services Chat Agents call, and the models each one offers: chat models for Chat Agents, embedding and rerank models for search.',
  },
  defaultModel: {
    title: 'Default chat model',
    description:
      'A chat that names no model answers with it: a new chat starts with its Chat Agent, and the application’s own AI features use it.',
    none: 'No chat model is turned on yet. Add a model service and turn on a chat model: the first one becomes the default.',
    saved: 'The default chat model is now {{model}}.',
  },
  services: {
    agents: {
      option: 'Add agents for newly checked chat models ({{count}})',
      optionHint:
        'Each model gets a Chat Agent of its own, which you can change or turn off in the agent list later.',
      has: 'Has an agent',
      hasOff: 'Has an agent (off)',
      saved_one: '{{title}} saved, {{count}} agent added.',
      saved_other: '{{title}} saved, {{count}} agents added.',
      added_one: '{{count}} agent added.',
      added_other: '{{count}} agents added.',
      failed_one: '{{count}} agent could not be added:',
      failed_other: '{{count}} agents could not be added:',
      failedModel: '{{model}} ({{reason}})',
      retry: 'Retry',
      view: 'View',
      viewAgents: 'View agents',
      existing: 'Already had an agent:',
      checking: 'Checking which of them already have an agent…',
      checkFailed:
        'Could not check which of them already have an agent; saving skips those that do.',
    },
    list: 'Model services',
    columns: {
      name: 'Name',
      provider: 'Provider type',
      status: 'Status',
    },
    loadFailed: 'Could not load the model services',
    empty: {
      title: 'No model service yet',
      description:
        'Once you add a model service, Chat Agents can answer through it.',
      readOnly: 'Ask an administrator to add a model service.',
    },
    add: {
      open: 'Add service',
      title: 'Add a model service',
      provider: 'Provider type',
      created: '{{title}} added.',
    },
    status: {
      on: 'On',
      off: 'Off',
      noKey: 'No API key',
      noModels: 'No model on',
    },
    service: {
      edit: 'Edit {{title}}',
      defaultHost: 'Provider default',
      actions: 'More actions for {{title}}',
      turnOn: 'Turn on',
      turnOff: 'Turn off',
      turnedOn: '{{title}} is on.',
      turnedOff: '{{title}} is off.',
      name: 'Name',
      enabled: 'Enabled',
      enabledHint: 'Chat Agents may use its models only while it is on.',
      saved: '{{title}} saved.',
      delete: 'Delete',
      deleteTitle: 'Delete {{title}}?',
      deleteDescription:
        'Agents that use its models stop answering until they are given another. Its usage and model prices are kept for the reports.',
      deleted: '{{title}} deleted.',
    },
    connection: {
      apiKey: 'API key',
      keyPlaceholder: 'Paste the API key',
      baseUrl: 'Base URL',
      baseUrlHint: 'Empty uses the provider’s default, {{url}}.',
      baseUrlRequired: 'The address of the provider’s API.',
      baseUrlInvalid: 'The base URL starts with http:// or https://.',
      test: 'Test connection',
      testing: 'Testing…',
      testOk: 'Connected: {{model}} answered.',
      testFailed: '{{model}} did not answer: {{message}}',
      testNeedsModel: 'Check a model to test the connection.',
      openCodeHint:
        'OpenCode sends x-opencode-session with every request (one session id per conversation). It serves each model family through its own API: DeepSeek, GLM, Kimi and MiMo through DeepSeek or OpenAI-compatible, Claude, MiniMax and Qwen through Anthropic, GPT and Grok through OpenAI. Add a service of each type you need, all with this base URL.',
      baseUrlMissing: 'Enter the address of the provider’s API.',
    },
    models: {
      title: 'Models',
      description:
        'Check the models this service offers, and say what each is for: chat models answer agents, embedding models index text for search, rerank models order search results. An embedding model may ask for vectors of a size.',
      fetching: 'Fetching the provider’s models…',
      fetchFailed: 'The provider would not list its models: {{message}}',
      fetch: 'Fetch models',
      search: 'Search models',
      noMatch: 'No model matches.',
      empty:
        'No model yet. Fetch them from the provider, or add one by its ID.',
      add: 'Add model',
      addPlaceholder: 'Model ID',
      kind: 'What {{model}} is for',
      kinds: {
        chat: 'Chat',
        embedding: 'Embedding',
        rerank: 'Rerank',
      },
      test: 'Test {{model}}',
      testOk: 'Answered as {{kind}}.',
      testFailed: 'Did not answer: {{message}}',
      notKind: {
        chat: 'This model doesn’t look like a chat model',
        embedding: 'This model doesn’t look like an embedding model',
        rerank: 'This model doesn’t look like a rerank model',
      },
      looksLike: '{{notKind}}: it answers as {{kind}}.',
      kindNouns: {
        chat: 'a chat model',
        embedding: 'an embedding model',
        rerank: 'a rerank model',
      },
      dimensions: 'Vector size of {{model}}',
      dimensionsPlaceholder: 'Default',
      counts: {
        chat: '{{count}} chat',
        embedding: '{{count}} embedding',
        rerank: '{{count}} rerank',
      },
      dimensionsInvalid:
        'Enter a whole number from 1 to 8192, or leave it empty.',
    },
    filters: {
      allProviders: 'Any provider',
      allStatuses: 'Any status',
      clear: 'Clear filters',
      provider: 'Provider',
      status: 'Status',
    },
    noMatch: 'No model service matches the search or filters.',
    search: 'Search name, host or provider',
  },
};

export type ServicesLocale = typeof servicesEnUS;

export default servicesEnUS;
