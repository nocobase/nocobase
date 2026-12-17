import { accessLabels, type AccessLabels } from '../../shared/access-labels.js';
import type { LocaleResource } from '@nocobase/i18n';

const messages = {
  permissions: {
    organization: 'Organization',
    actions: {
      read: 'View departments and members',
      manage: 'Manage departments and members',
    },
  },
  navigation: {
    organization: 'Organization',
    departments: 'Departments',
    members: 'Members',
  },
  actions: {
    loading: 'Loading',
    close: 'Close',
    cancel: 'Cancel',
    retry: 'Try again',
    create: 'Create',
    save: 'Save',
    delete: 'Delete',
    rename: 'Rename',
    createRoot: 'Create root department',
    createChild: 'Add sub-department',
  },
  tree: {
    check: 'Select {{name}}',
    title: 'Departments',
    expand: 'Expand {{name}}',
    collapse: 'Collapse {{name}}',
    dropHint: 'Drop to move {{name}} under {{target}}.',
    dragHint: 'Drag a department onto another to move it there.',
  },
  departments: {
    title: 'Departments',
    description:
      'Build the department tree. People join departments on the Members page.',
    search: 'Search departments',
    empty: {
      title: 'Start building your organization',
      description:
        'Create the root department first. Then you can add sub-departments, arrange members and set managers.',
      readOnly:
        'The organization is not set up yet. Ask an administrator who manages the organization to create it.',
    },
    createChild: 'Add sub-department',
    createChildDescription: 'The new department is placed under {{parent}}.',
    rename: 'Rename department',
    deleteTitle: 'Delete {{name}}?',
    deleteDescription: 'The department is removed for good.',
  },
  setup: {
    label: 'Organization setup',
    members:
      'The organization is not set up yet. Create departments to arrange members.',
    action: 'Go to Departments',
  },
  details: {
    title: 'Department details',
    memberCount:
      '{{direct}} in this department · {{total}} including sub-departments',
    separator: ', ',
    viewMembers: 'View members',
    viewMembersOf: 'View members of {{name}}',
  },
  fields: {
    name: 'Name',
    parent: 'Parent department',
    head: 'Department manager',
    members: 'Members',
    children: 'Sub-departments',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'The root department stands for the whole organization and cannot be deleted.',
      HAS_CHILDREN:
        'This department has sub-departments. Move or delete them before deleting it.',
      HAS_MEMBERS:
        'This department has members. Remove them on the Members page before deleting it.',
      HAS_DELETED_ACCOUNTS:
        'This department still has assignments left by deleted accounts, so it cannot be deleted.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'The root department cannot be moved.',
      INVALID_PARENT:
        'A department cannot move under itself or one of its sub-departments.',
      DEPARTMENT_NAME_TAKEN:
        'The target already has a sub-department with this name.',
      SAME_PARENT: 'The department is already there.',
    },
  },
  toasts: {
    created: 'Created {{name}}',
    renamed: 'Renamed to {{name}}',
    moved: 'Moved {{name}} under {{parent}}',
    deleted: 'Deleted {{name}}',
    added: 'Added {{added}} to {{department}}',
    addedSkipped:
      'Added {{added}} to {{department}}; {{skipped}} already belonged to it',
    departmentsSaved: 'Saved {{name}}’s departments',
    transferred:
      'Moved the primary department of {{count}} people; {{skipped}} skipped',
    versioned: '{{title}} · organization version {{version}}',
  },
  search: {
    noDepartments: 'No departments match.',
    empty: 'No departments or people match.',
    departments: 'Departments',
    people: 'People',
    noDepartment: 'Not in any department',
  },
  members: {
    title: 'Members',
    description:
      "See everyone, choose each person's departments, their primary department and the department managers, and add people to a department.",
    search: 'Search departments, names or usernames',
    personTitle: '{{name}} across the organization',
    clearPerson: 'Clear',
    refreshing:
      'Refreshing the list after saving. Checking and changing departments resume once it loads.',
    refreshFailed:
      'The saved departments could not be loaded again. Retry before changing them.',
    add: 'Add members',
    addTitle: 'Add members to “{{name}}”',
    addDescription:
      'Choose people to add to {{name}}. People already in it are skipped.',
    searchPeople: 'Search by name, username or email',
    people: 'People',
    chosen: 'Chosen people',
    unchoose: 'Remove {{name}} from the selection',
    noPeople: 'No people match.',
    alreadyMember: 'Already in this department',
    addSubmit: 'Add ({{count}})',
    empty: {
      title: 'No members',
      description: 'No one is here yet.',
      readOnly: 'No one belongs to this department.',
    },
    includeDescendants: 'Include sub-departments',
    headBadge: 'Manager',
    total: 'Total: {{count}}',
    allPeople: 'All people',
    unassigned: 'No department',
    tabs: {
      all: 'All',
      own: 'This department only',
    },
    scope: 'Show',
    searchTitle: 'Search “{{q}}”',
    picked: '{{count}} selected',
    clearPicked: 'Clear',
    pick: 'Select {{name}}',
    pickPage: 'Select everyone on this page',
    moreHint:
      'Showing the first {{count}} of {{total}} people. Search to narrow the list.',
    joinsMain: '{{name}}: joins as primary department',
    joinsOther:
      '{{name}}: joins as another department; primary department unchanged',
  },
  columns: {
    name: 'Name',
    username: 'Username',
    actions: 'Actions',
    mainDepartment: 'Primary department',
    otherDepartments: 'Other departments',
  },
  pagination: {
    previous: 'Previous page',
    next: 'Next page',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Something went wrong. Try again.',
    AUTHORIZATION_DENIED: 'You do not have permission to do this.',
    DEPARTMENT_NOT_FOUND:
      'The department no longer exists. Refresh to see the latest departments.',
    ROOT_DEPARTMENT_EXISTS: 'The organization already has a root department.',
    ROOT_DEPARTMENT_LOCKED: 'The root department cannot be moved or deleted.',
    DEPARTMENT_NAME_TAKEN:
      'Another department under the same parent already has this name.',
    INVALID_PARENT:
      'A department cannot move under itself or one of its sub-departments.',
    INVALID_DEPARTMENT_NAME: 'Enter a name of 1 to 100 characters.',
    DEPARTMENT_NOT_EMPTY:
      'Remove the members and sub-departments before deleting this department.',
    HEAD_POSITION_MISSING: 'This department cannot have a department manager.',
    MEMBER_POSITION_MISSING: 'People cannot be added to this department.',
    NOT_A_MEMBER: 'This person is no longer in the department.',
    USER_NOT_FOUND:
      'A chosen account no longer exists or cannot join departments.',
    ORGANIZATION_BUSY:
      'Someone else is changing the organization. Try again in a moment.',
    PRIMARY_REQUIRED: 'Choose exactly one primary department.',
    VALIDATION_FAILED: 'The change breaks an organization rule:',
  },
  changes: {
    after: 'After saving:',
    chooseDepartment: 'Choose a department…',
    noDepartmentMatches: 'No matching departments',
    edit: 'Change departments',
    editFor: 'Change departments of {{name}}',
    editTitle: '{{name}}’s departments',
    editAccount: 'Account: {{account}}',
    editDescription:
      'People can belong to several departments, one of which must be their primary department. Removing a department does not delete the person’s account.',
    departmentRow: 'Department {{index}}',
    head: 'Department manager',
    main: 'Primary department',
    remove: 'Remove',
    removeRow: 'Remove department {{index}}',
    addRow: 'Add department',
    noRows: 'No departments. Saving removes the person from every department.',
    missingDepartment: 'A row has no department yet.',
    missingMain:
      'No primary department yet: choose one in the Primary department column.',
    nothing: 'Nothing has changed yet.',
    batchTitle: 'Change departments in bulk',
    batchDescription:
      'Move the primary department of the {{count}} selected people to one department.',
    newMain: 'New primary department',
    previousMain: 'Previous primary department',
    previous: {
      end: 'Remove',
      keep: 'Keep as another department',
    },
  },
  business: {
    departments: 'Departments',
    allDepartments: 'All departments',
    search: 'Search departments',
    expand: 'Expand {{name}}',
    collapse: 'Collapse {{name}}',
    expandAll: 'Expand all',
    collapseAll: 'Collapse all',
    includeDescendants: 'Include sub-departments',
    clear: 'Clear',
    clearSelection: 'Clear selection',
    selectedCount: 'Selected: {{n}}',
    loading: 'Loading departments…',
    empty: 'No departments available',
    noMatches: 'No matching departments',
    failed: 'Departments could not be loaded.',
    busy: 'The organization is changing. Try again.',
    forbidden: 'You do not have access to these departments.',
    signedOut: 'Sign in again to load departments.',
    retry: 'Try again',
    loadMore: 'Load more ({{shown}} of {{total}})',
    placeholder: 'Select a department',
    placeholderMultiple: 'Select departments',
    primary: 'Primary',
    revoked: 'Revoked',
    unavailable: 'Unavailable department',
  },
};

const enUS: typeof messages & { recordAccess: AccessLabels } = {
  ...messages,
  recordAccess: accessLabels['en-US'],
};
export type OrganizationClientResource = LocaleResource<typeof enUS>;
export default enUS;
