import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  title: 'User sync',
  description: 'Sync users and departments from external directories.',
  permission: {
    title: 'User sync',
    manage: 'Manage user sync',
    manageDescription:
      'Can create and link accounts and change every department.',
  },
  sources: {
    add: 'Add source',
    list: 'Sync sources',
    total: 'Total: {{count}}',
    columns: {
      name: 'Source',
      type: 'Source type',
      mode: 'Connection mode',
      scope: 'Sync scope',
      result: 'Result',
      lastRun: 'Last sync',
    },
    never: 'Never synced',
    syncing: 'Syncing',
    writing: 'This source is being synced. Try again once it finishes.',
    moreOf: 'Actions for {{name}}',
    readOnly:
      'This application cannot save settings, so sources cannot be added, edited or deleted here.',
    readOnlyShort: 'This application cannot save settings.',
    emptyTitle: 'No sync sources yet',
    emptyDescription: 'Add a source to sync its users and departments.',
  },
  empty: {
    title: 'No sync source available',
    description:
      'Enable a plugin that supports user sync first, such as the LDAP plugin.',
    plugins: 'Go to plugins',
    docs: 'View documentation',
  },
  mode: {
    authenticator: 'Link existing authenticator',
    authenticatorHint:
      'Reuses connection settings from Authentication. Synced users can sign in through this authenticator.',
    standalone: 'Standalone',
    standaloneHint:
      'Uses its own connection settings. Only syncs users and departments; not linked to a sign-in method.',
    recommended: 'Recommended',
    linkedTo: 'Linked authenticator - {{name}}',
  },
  scope: {
    both: 'Users and departments',
    users: 'Users only',
    departments: 'Departments only',
  },
  result: {
    success: 'Succeeded',
    partial: 'Partly succeeded',
    failed: 'Failed',
  },
  problem: {
    of: 'Problems of {{name}}',
    pluginDisabled: 'The sync source plugin is not enabled',
    authenticatorMissing: 'The authenticator has been removed',
    parentMissing:
      'The parent department was deleted. Choose another in the settings.',
    departmentPluginOff:
      'The department plugin is not enabled. You can turn off "Sync departments" in the settings.',
    departmentPluginOffOnly: 'The department plugin is not enabled',
  },
  form: {
    addTitle: 'Add sync source',
    editTitle: 'Edit sync source',
    connection: 'Source and connection',
    scope: 'Scope',
    name: 'Source name',
    type: 'Source type',
    typeFixed: 'The source type cannot be changed after the source is added.',
    mode: 'Connection mode',
    authenticator: 'Authenticator',
    choose: 'Choose',
    chooseAuthenticator: 'Choose an authenticator',
    disabledOption: '{{label}} (disabled)',
    manageAuthenticator: 'Manage connection in Authentication',
    goToAuth: 'Go to Authentication',
    noAuthenticator:
      'No authenticator is available. Add one in Authentication, then return here.',
    identityLocked: 'Data has been written, so this cannot be changed.',
    secretKept: 'Already set. Leave empty to keep it.',
    secretDefault:
      'The authenticator has a value for this, which cannot be shown. Enter it here.',
    onePerLine: 'One per line.',
    connectionFormFailed: 'The connection form could not be loaded.',
    users: 'Sync users',
    linkByUsername: 'Link users by username',
    linkByUsernameHint:
      'Links existing accounts automatically when both username and name match; otherwise you confirm the link before syncing.',
    linkByEmail: 'Link users by email',
    linkByEmailHint:
      'Links existing accounts automatically when both email and name match; otherwise you confirm the link before syncing.',
    createAccounts: 'Create accounts for new users',
    createAccountsHint: 'When off, only existing accounts are updated.',
    createAccountsLocked: 'Stays on while both ways of linking are off.',
    departments: 'Sync departments',
    departmentsUnavailable:
      'Departments cannot be synced because the department plugin is not enabled.',
    parent: 'Parent department',
    parentHint:
      'Without a parent department, synced departments go to the top level.',
    createDepartment: 'Create a department',
    createDepartmentHint:
      'When on, creates this department under the parent in the first sync and places source departments beneath it.',
    createDepartmentNeedsParent: 'Choose a parent department first.',
    departmentName: 'Department name',
    save: 'Save',
    saving: 'Saving',
    saved: 'Saved "{{name}}"',
    added: 'Added "{{name}}"',
    loadFailed: 'The settings could not be loaded.',
    pluginDisabled:
      'The sync source plugin is not enabled, so the settings cannot be viewed or changed. They apply again once it is enabled.',
  },
  test: {
    action: 'Test connection',
    running: 'Testing',
    succeeded: 'Connection succeeded',
  },
  parent: {
    title: 'Choose a parent department',
    choose: 'Choose a parent department',
    clear: 'Clear the parent department',
    missing: 'Deleted department',
    search: 'Search departments',
    noMatch: 'No matching departments',
    empty: 'No departments yet',
    failed: 'Departments could not be loaded.',
    expand: 'Expand {{name}}',
    collapse: 'Collapse {{name}}',
    syncedBySource: 'Synced by this source, so it cannot be the parent.',
  },
  validation: {
    required: 'Enter {{label}}.',
    nothingToSync: 'Turn on "Sync users" or "Sync departments".',
  },
  delete: {
    title: 'Delete "{{name}}"?',
    description:
      'Only the settings and links are deleted. Synced users, departments and history are kept.',
    done: 'Deleted "{{name}}"',
  },
  errors: {
    failed: 'Something went wrong. Try again.',
    denied: 'You do not have permission to manage user sync.',
    invalid: 'Some settings are not valid. Check them and try again.',
  },
  actions: {
    close: 'Close',
    done: 'Done',
  },
  common: {
    actions: 'Actions',
    cancel: 'Cancel',
    confirm: 'Confirm',
    delete: 'Delete',
    discard: 'Discard',
    discardConfirm: 'Discard unsaved changes?',
    discardHint: 'Your unsaved changes will be lost.',
    edit: 'Edit',
    loading: 'Loading',
    refresh: 'Refresh',
    view: 'View',
  },
  dataTable: {
    filters: 'Filters',
    filtersApplied: 'Filters ({{count}})',
    firstPage: 'Go to first page',
    hideColumn: 'Hide',
    lastPage: 'Go to last page',
    nextPage: 'Go to next page',
    pageOf: 'Page {{page}} of {{pageCount}}',
    previousPage: 'Go to previous page',
    rowsPerPage: 'Rows per page',
    selectPage: 'Select all on this page',
    selectedCount: '{{selected}} of {{total}} row(s) selected.',
    sort: 'Sort',
    sortAscending: 'Asc',
    sortBy: 'Sort by',
    sortDefault: 'Default order',
    sortDescending: 'Desc',
  },
  listFeedback: {
    clear: 'Clear filters',
    forbidden: 'Access denied',
    unauthenticated: 'Session expired',
    listChanged: 'The list has changed. Please retry.',
    loading: 'Loading',
    refreshFailed: 'Refresh failed; showing previous data',
    retry: 'Retry',
    retrying: 'Retrying…',
    signIn: 'Sign in',
  },
  pendingFeedback: {
    longWait: 'This is taking longer than usual. You can keep waiting.',
    working: 'Working…',
  },
  routeOverlay: {
    close: 'Close',
  },
  status: {
    loading: 'Loading',
    refreshing: 'Refreshing',
  },
};

export type UserSyncClientLocale = LocaleResource<typeof enUS>;

export default enUS;
