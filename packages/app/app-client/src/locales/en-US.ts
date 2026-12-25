/** The default titles of what app-client declares for every application: the built-in settings categories and the list placeholders. */
export default {
  settings: {
    categories: {
      application: 'Application & appearance',
      account: 'Accounts & permissions',
      automation: 'Workflows & automation',
      messages: 'Communications',
      ai: 'AI',
      data: 'Data & files',
      system: 'System',
      other: 'Other',
    },
    personal: {
      categories: {
        account: 'Account',
        integrations: 'Integrations',
      },
    },
  },
  list: {
    empty: { title: 'No data yet' },
    noResults: {
      title: 'No matching results',
      description: 'Adjust the search or filters and try again.',
    },
    error: {
      title: 'Unable to load data',
      description: 'Check your network connection and try again.',
    },
    clearFilters: 'Clear filters',
    retry: 'Retry',
    retrying: 'Retrying…',
  },
};
