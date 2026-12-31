import auditLabels from '../../locales/en-US.js';
// Every visible string of the API keys pages, and the titles the server registers in this namespace.
const messages = {
  reminderTemplates: {
    expiry: 'Expiring API key',
    idle: 'Idle API key',
    expiring: 'A key is about to expire.',
    disabling: 'An idle key is about to be disabled.',
    owner: 'The key owner.',
    rule: 'The owner always receives an in-app reminder.',
    language: 'Uses the owner’s preferred language.',
    name: 'Key name',
    date: 'Expiration date',
    disable: 'Disable date',
  },
  navigation: {
    personal: 'Personal API keys',
    system: 'API keys',
  },
  permissions: {
    apiKeys: 'API keys',
    personalApiKeys: 'Personal API keys',
    read: 'View keys',
    readDescription: 'View system keys, member keys and key rules',
    manage: 'Manage keys',
    manageDescription: 'Manage system keys, revoke member keys and edit rules',
    create: 'Create personal keys',
    createDescription: 'Allow members to create their own personal API keys',
  },
  templates: {
    readOnly: 'Read only',
  },
  common: {
    sameAsMe: 'Same as me',
    custom: 'Custom',
    never: 'Never expires',
    neverUsed: 'Never used',
    expired: 'Expired',
    disabled: 'Disabled',
    daysLeft_one: '{{count}} day left',
    daysLeft_other: '{{count}} days left',
    expiresSoon_one: 'Expires in {{count}} day',
    expiresSoon_other: 'Expires in {{count}} days',
    createdOn: 'Created {{date}}',
    permissionsCount_one: '{{count}} permission',
    permissionsCount_other: '{{count}} permissions',
    objectsCount_one: 'on {{count}} object',
    objectsCount_other: 'on {{count}} objects',
    recordsLimited_one: '{{count}} selected record',
    recordsLimited_other: '{{count}} selected records',
    cancel: 'Cancel',
    done: 'Done',
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Could not copy. Select the text and copy it yourself.',
    loadFailed: 'Could not load. Try again.',
    retry: 'Try again',
    notFound: 'This key does not exist, or it is not yours.',
    signedOut: 'Session expired',
    signedOutHint: 'Sign in again to see these keys.',
    forbidden: 'Access denied',
    forbiddenHint:
      'You do not have permission to view these keys. Ask an administrator for access.',
  },
  personal: {
    title: 'Personal API keys',
    description:
      'A personal key acts as you, with no more permissions than you have. It stops working when you leave the team or your account is disabled. For long-running integrations, use a system key.',
    myKeys: 'Personal keys',
    count_one: '{{count}} key',
    count_other: '{{count}} keys',
    newKey: 'New personal key',
    empty: 'You have no API keys yet',
    emptyCannotCreate: 'Your role does not let you create one.',
    cannotCreate:
      'Your role does not let you create keys. You can still view and revoke the ones you have.',
    columns: {
      name: 'Name',
      scope: 'What it can do',
      expiry: 'Expiry',
      lastUsed: 'Last used',
    },
    rotate: 'Rotate',
    revoke: 'Revoke',
    open: 'Open',
    reminderSameAsMe:
      '“{{name}}” — Anyone with this key can call the API with all your permissions, including any you gain later. They cannot use it to sign in or manage your account. Revoke it if you no longer need it.',
    reminderIdle:
      '“{{name}}” has not been used for {{days}} days. Revoke it if nothing needs it.',
    revokeTitle: 'Revoke “{{name}}”?',
    revokeDescription:
      'Whatever uses this key stops working at once. This cannot be undone.',
    revoked: 'Key revoked',
    revokeFailed: 'Could not revoke the key.',
    rotateTitle: 'Rotate “{{name}}”?',
    rotateDescription:
      'The old value stops working at once. The name and permissions stay the same. The lifetime starts over and may be shorter if the current limit applies.',
    rotateFailed: 'Could not rotate the key.',
    rotated: 'New value for “{{name}}”',
    emptyHint: 'Create one to call the API as yourself from a script or tool.',
  },
  system: {
    title: 'API keys',
    refresh: 'Refresh',
    description:
      'Manage system keys, member review and key rules. Use Personal API keys for your own calls.',
    descriptionWithLink:
      'Manage system keys, member review and key rules. Use {{link}} for your own calls.',
    tabs: {
      system: 'System keys',
    },
    personalKeys: 'Personal API keys',
    more: 'More actions',
    memberReview: 'Review member keys',
    keyRules: 'Key rules',
    newKey: 'New system key',
    search: 'Search keys',
    clearSearch: 'Clear search',
    empty: 'No system keys yet',
    columns: {
      status: 'Status',
    },
    ownedBy: 'Owner: {{name}}',
    noOwner: 'No owner',
    managedTag: 'Managed · {{title}}',
    statusEnabled: 'Enabled',
    enable: 'Enable',
    disable: 'Disable',
    enabled: 'Key enabled',
    disabled: 'Key disabled',
    delete: 'Delete',
    deleted: 'Key deleted',
    failed: 'Could not save the change.',
    disableTitle: 'Disable “{{name}}”?',
    disableDescription:
      'Calls with this key fail at once until it is enabled again. Its permissions and change history stay.',
    disableManaged:
      'Calls with this key fail at once, and {{title}} is told it was disabled.',
    deleteTitle: 'Delete “{{name}}”?',
    deleteDescription:
      'The key, its service account and its permissions are removed. Whatever uses it stops working. This cannot be undone.',
    deleteManaged:
      'The key, its service account and its permissions are removed, and {{title}} is told. This cannot be undone.',
    create: {
      title: 'New system key',
      breadcrumb: 'New system key',
      namePlaceholder: 'For example: ERP sync',
      descriptionPlaceholder: 'Optional: what calls it, and why',
      owner: 'Owner',
      ownerHint:
        'Receives the expiry reminder and notices about the key. The key does not act as them and keeps working if they leave.',
      expiryHint:
        'Rotate it before it expires; rotating keeps its identity and permissions.',
      dataRules:
        'Records are all or selected ones: a system key is no member, so “mine” and other records relative to a person do not apply. Restriction rules still apply to it.',
    },
    created: {
      title: 'System key created',
      identity: 'Its own service account',
    },
    detail: {
      breadcrumb: 'System key',
      edit: 'Edit',
      check: 'Permission check',
      permissions: 'Permissions',
      activity: 'Change history',
      save: 'Save',
      saved: 'Permissions saved',
      discard: 'Discard changes',
      saveHint:
        'Changes take effect immediately after saving. You can view the permissions before and after in Change history.',
      managed:
        'Managed by {{title}}: its permissions and rotation change there. Here you can view, disable or delete it.',
      rotateDescription:
        'The key gets a new value and the old one stops working at once. Its identity, name, permissions and change history stay.',
    },
    activity: {
      create: 'Created',
      update: 'Edited',
      permissions: 'Changed permissions',
      rotate: 'Rotated',
      disable: 'Disabled',
      enable: 'Enabled',
      delete: 'Deleted',
      adopt: 'Imported',
      system: 'System',
      before: 'Before',
      after: 'After',
      nothing: 'Nothing',
      showAll: 'Show all changes',
      collapse: 'Collapse',
      more: '+{{count}} more',
      summary: '{{before}} before · {{after}} after',
      addedCount: '+{{count}} added',
      removedCount: '−{{count}} removed',
      changedCount: '~{{count}} changed',
      expiryDays_one: 'Expires in {{count}} day',
      expiryDays_other: 'Expires in {{count}} days',
      expiryNever: 'Never expires',
      initialPermissions: 'Initial permissions',
      nameChanged: 'Name: {{before}} → {{after}}',
      descriptionChanged: 'Description: {{before}} → {{after}}',
      ownerAssigned: 'Owner assigned',
      ownerRemoved: 'Owner removed',
      ownerReassigned: 'Owner changed',
      rotatedPrefix: 'New key prefix:',
      disabledIdle: 'Disabled automatically after {{days}} idle days',
    },
    emptyHint:
      'Create one so an integration can call the API without a person’s account.',
  },
  members: {
    hint: "View permission summaries and last-used times for all members' personal keys. Users with management permissions can revoke keys. Key secrets are hidden and permissions cannot be modified.",
    inheritsMember: 'Inherits member permissions',
    search: 'Search keys or members',
    filter: 'Show',
    filters: {
      all: 'All',
      sameAsMember: 'Inherits member permissions',
      idle: 'Unused for {{count}} days',
    },
    reset: 'Reset',
    columns: {
      member: 'Member',
    },
    empty: 'No member keys yet',
    previous: 'Previous',
    next: 'Next',
    revokeTitle: 'Revoke “{{name}}” of {{member}}?',
    revokeDescription:
      'Whatever uses this key stops working at once, and {{member}} cannot bring it back. This cannot be undone.',
    revoked: 'Key revoked',
    emptyHint: 'Personal keys that members create appear here for review.',
  },
  rules: {
    newKeysOnly:
      'Rules apply only to keys created or rotated from now on; existing keys keep their expiry.',
    whoMay: 'Go to Roles & permissions',
    sameAsMe: {
      title: 'Personal key permissions',
      description:
        'When on, members can create Same as me personal keys. Anyone with one can call the API with all the owner’s permissions. The key cannot be used to sign in or manage the account. When off, each new personal key needs chosen permissions.',
      allow: 'Allow members to create keys with all their permissions',
    },
    maxDays: {
      title: 'Longest personal key lifetime',
      description: 'Personal keys with chosen permissions cannot live longer.',
    },
    defaultDays: {
      title: 'Default lifetime of a new personal key',
      description: 'What the expiry starts at when a member creates a key.',
    },
    idle: {
      title: 'Disable keys unused for',
      description:
        'Applies to personal and system keys created or rotated from now on; keys made before keep the rule they had. The owner is notified a week before.',
      off: 'Off',
    },
    noLimit: 'No limit',
    readOnly: 'Only someone who manages system keys can change the rules.',
    saved: 'Rules saved',
    restored: 'Rule restored',
    failed: 'Could not save the rules.',
    allowed: 'allowed',
    notAllowed: 'not allowed',
    sourceLabel: 'Source:',
    source: {
      default: 'Default',
      config: 'config.yml',
      environment: 'Environment variable',
      store: 'Saved here',
      code: 'Application code',
    },
    reason: {
      environment: 'Change {{name}} to change this rule.',
      locked: 'Locked by the deployment (config.locked).',
      notWritable: 'Set by the deployment; change it in config.yml.',
    },
    restoreConfig: 'Restore the config.yml value ({{value}})',
    restoreDefault: 'Restore the default ({{value}})',
    storeDisabled:
      'This application does not save settings while it runs (config.store.type: none). Change the rules in config.yml or the API_KEYS_* environment variables, then restart.',
    shadowed:
      'Saved, but an environment variable keeps the value in use: {{names}}.',
    errors: {
      conflict:
        'Someone else changed the settings first. The latest rules are loaded; check them and save again.',
      conflictPending:
        'Someone else changed the settings first, and this server has not loaded their change yet. Your changes are kept; save again in a moment.',
      readOnly: 'This application cannot save the rules while it runs.',
      locked: 'The deployment locks a rule you changed.',
      invalid: 'A rule is out of range. Check the values and save again.',
      forbidden: 'You may not change the rules.',
      failed: 'Could not save the rules.',
    },
    leave: {
      title: 'Discard unsaved changes?',
      description: 'Your changes to the key rules have not been saved.',
      keep: 'Keep editing',
      discard: 'Discard changes',
    },
  },
  check: {
    systemKey: 'System key',
    personalKey: 'Personal key',
    systemIdentity: 'System key',
    search: 'Search',
    change: 'Change',
    none: 'Nothing found.',
    loadMore: 'Load more ({{shown}} of {{total}})',
    loading: 'Loading…',
  },
  create: {
    title: 'New personal key',
    breadcrumb: 'New personal key',
    name: 'Name',
    namePlaceholder: 'For example: report sync',
    description: 'Description',
    descriptionPlaceholder: 'Optional: which machine or pipeline uses it',
    scope: 'Permissions',
    custom: 'Custom (recommended)',
    customHint:
      'Choose from your current permissions; they cannot be changed after creation. Select sensitive and high-risk actions yourself.',
    sameAsMe: 'Same as me',
    highRisk: 'High risk',
    sameAsMeHint:
      'The key can do everything your roles allow through the API, and follows them as they change.',
    sameAsMeKeeps:
      'Includes every API action your roles allow, sensitive and high-risk ones too, under all your data rules.',
    sameAsMeNever:
      'Does not include page access or approving device codes in the browser.',
    sameAsMeOff:
      'Disabled by your administrator: personal keys must specify explicit permissions. Contact your administrator if you need this option.',
    sameAsMeOffManager:
      'Disabled: personal keys must specify explicit permissions. To enable this, go to System settings → API keys → Key rules and turn on "Allow members to create keys with all their permissions".',
    goToKeyRules: 'Go to Key rules',
    sameAsMeWarning:
      'Anyone with this key can call the API with all your permissions, including any you gain later. They cannot use it to sign in or manage your account. Use it only in trusted scripts on your own device.',
    expiry: 'Expires in',
    days_one: '{{count}} day',
    days_other: '{{count}} days',
    never: 'Never',
    neverDiscouraged: 'Never expiring is not recommended.',
    maxDays_one: 'Your administrator allows at most {{count}} day.',
    maxDays_other: 'Your administrator allows at most {{count}} days.',
    template: 'Start from a template…',
    quick: 'Quick settings',
    everything: 'Everything I can do',
    readOnly: 'Read only',
    clear: 'Clear',
    dataRules:
      'Which records the key finally sees also depends on data rules (default access, sharing and restriction rules), exactly as for you.',
    records: 'Records:',
    allRecords: 'All',
    selectedRecords_one: '{{count}} selected',
    selectedRecords_other: '{{count}} selected',
    noneSelected: 'None selected yet',
    pickRecords: 'Limit to some records',
    moreRecords: 'Show more',
    searchRecords: 'Search',
    noRecords: 'No records you can choose.',
    useAll: 'All records',
    nothingSelected: 'Choose at least one permission.',
    pickRequired: 'Choose the records for {{name}}.',
    submit: 'Create key',
    submitting: 'Creating…',
    failed: 'Could not create the key.',
    errors: {
      API_KEY_CREATION_FORBIDDEN: 'Your role does not let you create keys.',
      SAME_AS_ME_DISABLED:
        'Keys with the same permissions as you are turned off. Choose what the key may do.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'The key would do more than you can do now. Reload and choose again.',
      KEY_ACTION_HUMAN_ONLY: 'Only a person may take one of these actions.',
      EXPIRY_REQUIRED: 'Choose when the key expires.',
      INVALID_EXPIRY: 'Choose an expiry your administrator allows.',
      NAME_REQUIRED: 'Enter a name.',
      INVALID_NAME: 'Give the key a name of at most 100 characters.',
      EMPTY_SCOPE: 'Choose at least one permission.',
      SYSTEM_KEY_SCOPE:
        'A system key acts as no member: give it all records or selected records, not records relative to a person.',
      INVALID_OWNER: 'Choose an active member as the owner.',
      SYSTEM_KEY_MANAGED:
        'This key is managed elsewhere: change its permissions and rotate it there.',
    },
  },
  created: {
    title: 'Key created',
    onceOnly:
      'This is the only time the key is shown. Copy it now: once you leave, it cannot be seen again, only rotated.',
    secret: 'Key',
    name: 'Name',
    identity: 'Acts as',
    you: 'You ({{name}})',
    expires: 'Expires',
    example: 'Try it',
    done: 'I have saved it',
  },
  detail: {
    breadcrumb: 'Key',
    key: 'Key',
    expires: 'Expires',
    lastUsed: 'Last used',
    description: 'Description',
    what: 'What it can do',
    sameAsMe:
      'This key can take every API action your roles allow, sensitive and high-risk ones too, including what you are given later, under the same data rules as you. It does not include page access or approving device codes in the browser.',
    lapsed_one:
      '{{count}} permission no longer works: you no longer have it, so the key lost it too. It comes back when you get it again.',
    lapsed_other:
      '{{count}} permissions no longer work: you no longer have them, so the key lost them too. They come back when you get them again.',
    fixed:
      'A personal key’s permissions cannot change. To give it more, create a new key and revoke this one.',
    records: 'Records: {{records}}',
  },
} as const;

const enUS: typeof messages & typeof auditLabels = {
  ...auditLabels,
  ...messages,
};

export default enUS;
