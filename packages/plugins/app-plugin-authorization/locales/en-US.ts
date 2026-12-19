import type { LocaleResource } from '@nocobase/i18n';

/**
 * Display vocabulary shared by the client and server locale catalogues.
 */
const enUS = {
  audit: {
    operations: {
      createPermissionSet: 'Create a permission set',
      assignPermissionSet: 'Assign a permission set',
      unassignPermissionSet: 'Remove a permission set assignment',
      updatePermissionSet: 'Edit a permission set',
      deletePermissionSet: 'Delete a permission set',
    },
  },
  // Workspace sections this plugin registers through `authz.ui`.
  sections: {
    pages: 'Page access',
    page: 'Pages',
    business: 'Business operations',
    administration: 'System and tools',
    other: 'Other',
  },
  options: {
    roles: {
      title: 'Roles & permissions',
      view: 'View',
      create: 'Create',
      edit: 'Edit',
      delete: 'Delete',
      assign: 'Assign members',
      humanOnly:
        'Changing roles changes what their members may do, so only a signed-in person may do it.',
    },
    defaultAndSharing: 'Use default data scope',
    actions: {
      assign: 'Manage assignments',
      configure: 'Configure',

      read: 'Read',
      create: 'Create',
      update: 'Update',
      delete: 'Delete',
      access: 'Access',
    },
    settingsModules: { authorization: 'Authorization' },
    pages: {
      all: 'All pages',
      allDescription:
        'Allow access to every page, including pages added later.',
    },
    settings: {
      'permission-sets': 'Permission Sets',
      'authentication-settings': 'Authentication',
    },
    subjectTypes: {
      authenticated: 'All signed-in users',
      authenticatedDescription:
        'Applies to every user with a valid signed-in session.',
      user: 'Users',
    },
    recordAccessPolicies: {
      allRecords: 'All Records',
      recordsIOwn: 'Records I Own',
      recordsICreated: 'Records I Created',
      customFilter: 'Custom Filter',
      customFilterHint: 'Select records with a custom filter condition.',
    },
  },
};

/** English is the source of truth for this catalogue's shape. */
export type AuthorizationServerResource = LocaleResource<typeof enUS>;

export default enUS;
