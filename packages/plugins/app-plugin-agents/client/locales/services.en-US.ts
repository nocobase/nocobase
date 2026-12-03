/** The Models page (`client/pages/models/`) and its model services UI (`client/online/`). */
const servicesEnUS = {
  models: {
    title: 'Model services',
    description:
      'The model services online agents call, and the models each one offers: chat models for agents, embedding and rerank models for search.',
  },
  defaultModel: {
    title: 'Default chat model',
    description:
      'Online agents with no models of their own answer with it, such as a new agent or one that came with the application.',
    none: 'No chat model is turned on yet. Add a model service and turn on a chat model: the first one becomes the default.',
    saved: 'The default chat model is now {{model}}.',
  },
  services: {
    list: 'Model services',
    columns: {
      name: 'Name',
      provider: 'Provider type',
      status: 'Status',
    },
    loadFailed: 'Could not load the model services',
    empty: {
      title: 'No model service yet',
    },
    add: {
      provider: 'Provider type',
    },
    status: {
      on: 'On',
      off: 'Off',
      noKey: 'No API key',
      noModels: 'No model on',
    },
    service: {
      defaultHost: 'Provider default',
      name: 'Name',
      enabled: 'Enabled',
      enabledHint: 'Online agents may use its models only while it is on.',
    },
    connection: {
      apiKey: 'API key',
      baseUrl: 'Base URL',
      test: 'Test connection',
      testing: 'Testing…',
      testOk: 'Connected: {{model}} answered.',
      testFailed: '{{model}} did not answer: {{message}}',
      testNeedsModel: 'Check a model to test the connection.',
      openCodeHint:
        'OpenCode sends x-opencode-session with every request (one session id per conversation). It serves each model family through its own API: DeepSeek, GLM, Kimi and MiMo through DeepSeek or OpenAI-compatible, Claude, MiniMax and Qwen through Anthropic, GPT and Grok through OpenAI. Add a service of each type you need, all with this base URL.',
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
    },
    readOnly: {
      page: 'Model services are defined in the agents.modelServices section of config.yml. Change them there and restart the application.',
      config:
        'Defined in config.yml: change it there and restart the application.',
      legacy:
        'Stored by an earlier version and read-only: export it to config.yml from the Agent page to change it.',
      modelsHint:
        'Tick the models to offer, then copy the configuration and paste it into config.yml.',
      empty:
        'Add a service under agents.modelServices in config.yml, then restart the application.',
      view: 'View {{title}}',
    },
  },
};

export type ServicesLocale = typeof servicesEnUS;

export default servicesEnUS;
