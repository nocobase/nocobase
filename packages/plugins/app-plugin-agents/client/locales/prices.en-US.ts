/** The prices sheet of the Usage page (`client/pages/usage/prices/`): the model prices costs are worked out from. */
const pricesEnUS = {
  prices: {
    kinds: {
      chat: 'Chat',
      embedding: 'Embedding',
      rerank: 'Rerank',
    },
    service: {
      disabled: 'Turned off',
      deleted: 'Deleted',
      priced: '{{priced}} of {{total}} priced',
    },
    loadFailed: 'Could not load the model prices',
    section: {
      noModels: 'This service has no model to price.',
      inactive: 'Turned off or deleted services',
      onlineHint:
        'Priced at each model service: chat models for Chat Agents, embedding and reranking models for the knowledge base.',
      title: 'Model prices',
      description: 'Per million tokens. The reports work out costs from them.',
      online: 'Model services',
      noOnline:
        'No model to price yet. Add a model service and its models first.',
      runner: 'Coding Agents (coding tools)',
    },
    price: {
      reload: 'Load the latest price',
      changed:
        'Someone else saved this price while you were editing it. Load their version, then make your change again.',
      changedTitle: 'This price changed',
      conflict:
        'Someone else changed the prices meanwhile. The latest prices are shown; make your change again.',
      unpriceDescription:
        'Its usage then costs “—” in the reports until it is priced again.',
      unpriceTitle: 'Remove the price of {{model}}?',
      unprice: 'Remove price',
      dialogDescription: 'At {{source}}, per million tokens.',
      dialogTitle: 'Price of {{model}}',
      modelRequired: 'Enter a model or pattern.',
      required: 'Enter a price.',
      notePlaceholder: 'Where the price comes from, or why it changed',
      note: 'Note',
      currency: 'Currency',
      edit: 'Edit the price of {{model}}',
      cacheWrite: 'Cache write / 1M',
      cacheRead: 'Cache read / 1M',
      model: 'Model',
      state: 'Price source and actions',
      input: 'Input / 1M',
      output: 'Output / 1M',
      saved: 'Price of {{model}} saved.',
      remove: 'Remove the price of {{model}}',
      removed: 'Price of {{model}} removed.',
      unpriced: 'Unpriced',
      unpricedHint: 'Its cost reads “—” in the reports until it has a price.',
      via: 'by {{pattern}}',
      viaHint:
        'Priced by the rule {{pattern}}. Saving here gives this model its own price.',
      invalid: 'Prices are numbers of 0 or more.',
      readOnly: 'Only someone who manages model prices may change them.',
    },
    tool: {
      description:
        'What runs of {{tool}} cost, priced by the model each run reports.',
      subscription: 'Subscription (not billed)',
      subscriptionTag: 'Subscription',
      subscriptionHint:
        'Paid by a monthly plan: its runs cost nothing in the reports.',
      subscribed: '{{tool}} is billed by subscription.',
      unsubscribed: '{{tool}} is billed by its prices.',
      seen: 'Models seen in runs',
      noneSeen: 'No run of {{tool}} has reported a model yet.',
      rules: 'Price rules ({{count}})',
      rulesHint:
        'A rule is a model ID or a pattern such as claude-sonnet-4*; the most specific match wins.',
      ruleModel: 'Model or pattern',
      addRule: 'Add price',
      ruleAdded: 'Price of {{model}} added.',
    },
  },
};

export type PricesLocale = typeof pricesEnUS;

export default pricesEnUS;
