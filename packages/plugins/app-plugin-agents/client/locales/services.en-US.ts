/** The Models page (`client/pages/models/`): the model services and the default chat model. */
const servicesEnUS = {
  models: {
    title: 'Model services',
    description:
      'Agents call models through these services. Chat models answer; embedding and rerank models power knowledge base search.',
  },
  defaultModel: {
    title: 'Default chat model',
    description:
      'New agents, and agents with no model of their own, answer with it.',
    none: 'No chat model is turned on yet.',
    saved: 'The default chat model is now {{model}}.',
  },
  services: {
    list: 'Model services',
    columns: {
      service: 'Service',
      models: 'Models',
      agents: 'Used by',
      status: 'Status',
      enabled: 'On',
    },
    loadFailed: 'Could not load the model services',
    empty: {
      title: 'No model services yet',
      description: 'Add a model service so agents can answer through it.',
      readOnly: 'Ask an administrator to add a model service.',
    },
    offNote:
      'Once a service is off, its models can no longer be chosen, and the agents that use it show as unavailable.',
    unused: 'Not used',
    failure: {
      title: '{{title}} could not connect',
      description: 'The provider answered: {{message}}',
      agents_one: '{{names}} cannot answer now.',
      agents_other: '{{names}} cannot answer now.',
      replaceKey: 'Replace key',
    },
    add: {
      open: 'Add service',
      title: 'Add model service',
      description: 'Once connected, agents can use the models of this service.',
      provider: 'Provider',
      advanced: 'Base URL and name (optional)',
      fetch: 'Test and fetch models',
      fetchHint: 'Enter the key, then fetch the models the provider offers.',
      fetched_one: 'Connected · {{count}} model found',
      fetched_other: 'Connected · {{count}} models found',
      picked_one:
        '{{count}} common model is selected; you can change this at any time.',
      picked_other:
        '{{count}} common models are selected; you can change this at any time.',
      submit: 'Add service',
      submitWithModels_one: 'Add service · {{count}} model',
      submitWithModels_other: 'Add service · {{count}} models',
      created: 'Added {{title}}.',
    },
    status: {
      on: 'Connected',
      failed: 'Connection failed',
      unchecked: 'Not checked',
      off: 'Off',
      noKey: 'No API key',
      noModels: 'No models',
    },
    checkedAgo: 'Checked {{time}}',
    service: {
      edit: 'Edit {{title}}',
      actions: 'More actions for {{title}}',
      enable: 'On',
      toggle: 'Turn {{title}} on or off',
      turnedOn: 'Turned on {{title}}.',
      turnedOff: 'Turned off {{title}}.',
      name: 'Name',
      saved: 'Saved {{title}}.',
      delete: 'Delete service',
      deleteTitle: 'Delete {{title}}?',
      deleteUsed_one:
        '{{count}} agent uses it: {{names}}. Once deleted it shows as unavailable until it uses another model service. Existing conversations and usage records are kept.',
      deleteUsed_other:
        '{{count}} agents use it: {{names}}. Once deleted they show as unavailable until they use another model service. Existing conversations and usage records are kept.',
      deleteUnused:
        'No agent uses it. Existing conversations and usage records are kept.',
      deleted: 'Deleted {{title}}.',
    },
    connection: {
      section: 'Connection',
      provider: 'Provider',
      apiKey: 'API key',
      keyPlaceholder: 'Paste the API key',
      keySaved: 'Saved, never shown',
      keyHint:
        'A saved key is never shown again. To replace it, paste a new key.',
      replace: 'Replace',
      baseUrl: 'Base URL',
      optional: '(optional)',
      baseUrlHint:
        "Leave empty to use the provider's default address. Fill it in for a proxy or a private deployment.",
      baseUrlRequired: "The address of the provider's API.",
      baseUrlInvalid: 'A base URL starts with http:// or https://.',
      test: 'Test connection',
      testing: 'Testing…',
      testOk_one: 'Connected · the provider offers {{count}} model · {{ms}} ms',
      testOk_other:
        'Connected · the provider offers {{count}} models · {{ms}} ms',
      testFailed: 'Connection failed',
      lastFailed: '{{message}} (checked {{time}})',
      retest: 'Test again',
      testHint:
        'Testing the connection checks only the key and the address; no model needs to be chosen first.',
      openCodeHint:
        'OpenCode requests carry x-opencode-session automatically (one session ID per conversation). It serves model families through different APIs: DeepSeek, GLM, Kimi and MiMo through the DeepSeek or OpenAI-compatible type, Claude, MiniMax and Qwen through the Anthropic type, GPT and Grok through the OpenAI type. Add one service of each type you need, all with this base URL.',
    },
    models: {
      section: 'Models',
      description:
        'The models agents can choose. Their kind is recognized from the name and can be changed.',
      all: 'All',
      add: 'Add model',
      search: 'Search models',
      listed: 'Offered by the provider · {{count}} match',
      addManual: 'Add {{id}}',
      added: 'Added',
      selected: '{{count}} selected',
      confirmAdd: 'Add',
      fetching: "Fetching the provider's models…",
      fetchFailed: 'The provider did not list its models: {{message}}',
      noMatch: 'No model matches.',
      empty: 'No models yet. Add one from the provider, or by its ID.',
      kind: 'Kind of {{model}}',
      kinds: {
        chat: 'Chat',
        embedding: 'Embedding',
        rerank: 'Rerank',
      },
      default: 'Default',
      available: 'Available',
      untested: 'Not tested',
      test: 'Test',
      testLabel: 'Test {{model}}',
      remove: 'Remove {{model}}',
      testFailed: 'No answer: {{message}}',
      notKind: {
        chat: 'This does not look like a chat model',
        embedding: 'This does not look like an embedding model',
        rerank: 'This does not look like a rerank model',
      },
      looksLike: '{{notKind}}: it answers as a {{kind}}.',
      kindNouns: {
        chat: 'chat model',
        embedding: 'embedding model',
        rerank: 'rerank model',
      },
      dimensions: 'Vector size of {{model}}',
      dimensionsPlaceholder: 'Default',
    },
    usage: {
      section: 'Usage',
      agents_one: '{{count}} agent uses it:',
      agents_other: '{{count}} agents use it:',
      none: 'No agent uses it yet.',
      builtinAgent: 'Assistant',
      cost: 'last 30 days {{cost}}',
    },
  },
};

export type ServicesLocale = typeof servicesEnUS;
export default servicesEnUS;
