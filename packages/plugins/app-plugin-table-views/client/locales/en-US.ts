import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  tableViews: {
    permissions: {
      section: 'Table settings',
      title: 'Table settings',
      description:
        'Personal columns, sort, default filter and export on list tables that offer table settings.',
      customize: 'Use table settings',
      publish: "Set everyone's table default",
    },
    settings: 'Table settings',
    settingsCustomized: 'Table settings (your own settings apply)',
    search: 'Search',
    export: 'Export',
    exporting: 'Exporting…',
    exportFailed: 'The export could not be completed. Try again.',
    loadFailed: 'Table settings could not be loaded.',
    retry: 'Retry',
    defaultRange: 'Default range: {{conditions}}',
    and: '; ',
    me: 'Me',
    ops: {
      eq: 'is',
      ne: 'is not',
      contains: 'contains',
      gte: 'is at least',
      lte: 'is at most',
      empty: 'is empty',
      notEmpty: 'is not empty',
      within: 'is within',
    },
    ranges: {
      today: 'today',
      thisWeek: 'this week',
      thisMonth: 'this month',
      lastNDays: 'the last N days',
      lastDays_one: 'the last {{count}} day',
      lastDays_other: 'the last {{count}} days',
    },
    errors: {
      pending:
        'The previous save may not have finished. Retry it, or reload the page to check.',
      forbidden: 'You don’t have permission to make this change.',
      notFound: 'This table no longer offers settings.',
      fieldNotAllowed: 'This table can’t be filtered or sorted that way.',
      failed: 'The settings could not be saved. Try again.',
    },
    drawer: {
      title: 'Table settings',
      description:
        'Only applies to you. Changes apply at once and are saved automatically.',
      saving: 'Saving…',
      saved: 'Saved',
      tabs: {
        columns: 'Columns',
        sort: 'Sort',
        filters: 'Default filter',
        display: 'Display',
      },
      show: 'Show {{name}}',
      label: 'Display name for {{name}}',
      rename: 'Rename {{name}}',
      confirmLabel: 'Save name',
      originalName: 'Original name: {{name}}',
      drag: 'Drag to reorder {{name}}, or use the arrow keys',
      freeze: 'Freeze leading columns',
      freezeNone: 'None',
      freezeCount_one: 'First {{count}} column',
      freezeCount_other: 'First {{count}} columns',
      widthHint:
        'Drag a column’s edge in the table header to change its width; double-click it to fit the content.',
      addSort: 'Add sort field',
      noSort: 'No sort fields; the table’s default order applies.',
      sortField: 'Sort field',
      direction: 'Direction',
      ascending: 'Ascending',
      descending: 'Descending',
      remove: 'Remove',
      filtersHint:
        'The rows the table shows when it opens; a row must meet every condition. The filter on the table narrows further within this range.',
      addFilter: 'Add condition',
      noFilters: 'No conditions; every row shows.',
      filterField: 'Field',
      operator: 'Condition',
      value: 'Value',
      days: 'Number of days',
      density: 'Row height',
      densities: {
        compact: 'Compact',
        standard: 'Standard',
        comfortable: 'Comfortable',
      },
      pageSize: 'Rows per page',
      reset: 'Restore defaults',
      done: 'Done',
      close: 'Close',
      cancel: 'Cancel',
      setEveryoneDefault: 'Set as default for everyone',
      publishTitle: 'Make these settings the default for everyone?',
      publishDescription:
        'Everyone without settings of their own will see this table with these columns, sort, default filter and display. People who already have their own settings are not affected.',
      publishConfirm: 'Set as default',
      restoreOwnDefault: 'Restore table default',
      restoreTitle: 'Restore the table’s own default for everyone?',
      restoreDescription:
        'Everyone without settings of their own will see the table as the application defines it again. People with their own settings are not affected.',
      restoreConfirm: 'Restore',
    },
  },
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type TableViewsResource = LocaleResource<typeof enUS>;

export default enUS;
