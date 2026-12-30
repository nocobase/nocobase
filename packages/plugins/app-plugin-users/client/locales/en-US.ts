import auditLabels from '../../locales/en-US.js';
import type { LocaleResource } from '@nocobase/i18n';

const messages = {
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'My account',
    myDepartment: 'My department',
    nonProtected: 'Non-protected accounts (excluding executives)',
  },
  actions: {
    close: 'Close',
    done: 'Done',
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
    sortDescending: 'Desc',
    toggleColumns: 'Toggle columns',
    view: 'View',
  },
  formFeedback: {
    required: 'Fill in this field.',
    invalidValue: 'Check this value.',
    denied:
      'You cannot submit this form with your current access. Your input has been kept.',
    failed: 'Unable to save. Your input has been kept. Try again.',
    field: 'This value was rejected. Check it and try again.',
    invalid: 'Check the highlighted fields and try again.',
    network:
      'Unable to connect. Check your connection and try again. Your input has been kept.',
  },
  listFeedback: {
    clear: 'Clear filters',
    loading: 'Loading',
    refreshFailed: 'Refresh failed; showing previous data',
    retry: 'Retry',
    retrying: 'Retrying…',
    signIn: 'Sign in',
    forbidden: 'Access denied',
    unauthenticated: 'Session expired',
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
  management: {
    noMatch: 'No user matches the search or filters.',
    loadFailed: 'Unable to load users',
    outcomeRetryRefused:
      'Retrying the last save was refused for the reason below, so whether the earlier save went through is still unknown. Check the Users list for it. If it is not there, choose Not saved to edit the form and save again.',
    assignRoleRequired:
      'Creating a user also sets their roles, and you do not have permission to assign roles. Ask an administrator for that permission.',
    createdAt: 'Created',
    delete: 'Delete',
    deleteHint:
      'The account is removed and can no longer sign in. This cannot be undone.',
    deleteTitle: 'Delete user "{{name}}"?',
    edit: 'Edit',
    hidePassword: 'Hide password',
    moreRoles: '+{{count}}',
    newPassword: 'New password',
    noRoleDefaultAccess:
      'No roles selected. This user still gets the access every signed-in user has.',
    passwordHint: 'Use {{min}} to {{max}} characters.',
    refresh: 'Refresh',
    resetPassword: 'Reset password',
    resetPasswordRetry:
      'The last attempt did not finish. Confirm to send the same password again.',
    resetPasswordHint:
      'Set a new password and share it with this user securely. Their current password stops working.',
    resetPasswordTitle: 'Reset the password of "{{name}}"?',
    showPassword: 'Show password',
    errors: {
      roleScopeRequired: 'Choose a role for each required role scope.',
      invalidRoleScopeValue:
        'One of the selected roles cannot be given here. Refresh the page and choose again.',
      roleScopeNotFound:
        'A role scope no longer exists. Refresh the page and try again.',
      deletionNotConfigured:
        'This application does not support deleting users. Disable the account instead.',
      emailConflict: 'This email is already used by another account.',
      invalidInvitation:
        'One or more addresses cannot be invited. Check them and try again.',
      invitationClosed:
        'This invitation was already accepted or revoked. Refresh the list.',
      invitationLinkForbidden:
        'Only the person who sent this invitation can get its link. Resend it by email instead.',
      lastAssignment:
        'This is the last account holding a role that must always have someone. Give that role to another account first.',
      precondition:
        'This action is not allowed for the account in its current state.',
      protectedRole:
        'This role is protected and cannot be assigned or removed here.',
      selfDelete: 'You cannot delete your own account.',
      serviceAccountPassword:
        'A service account has no password; it signs in only with API keys.',
      invalidUsername:
        'This username does not meet the rules: 3–30 characters, using only English letters, digits, underscores (_) and periods (.).',
      usernameCharacters:
        'A username can contain only English letters, digits, underscores (_) and periods (.), with no spaces, hyphens or other characters.',
      usernameLength: 'A username must be 3 to 30 characters long.',
      usernameConflict: 'This username is already used by another account.',
    },
    actions: 'Actions',
    actionsFor: 'Actions for {{name}}',
    all: 'All statuses',
    allRoles: 'All roles',
    assignedRoles: 'Assigned roles',
    backToSource: 'Return to previous page',
    cancel: 'Cancel',
    confirm: 'Confirm',
    conflict:
      'The request conflicts with current data. Review the latest record before trying again.',
    create: 'Create',
    created: 'Created user "{{name}}"',
    denied: 'You do not have access. Contact an administrator.',
    disable: 'Disable',
    disableHint:
      'This user will be unable to sign in and existing sessions will end.',
    disableTitle: 'Disable user "{{name}}"?',
    disabled: 'Disabled',
    discardHint: 'Your unsaved changes will be lost.',
    discardTitle: 'Discard changes?',
    keepEditing: 'Keep editing',
    discardChanges: 'Discard changes',
    editUser: 'Edit user',
    userDetails: 'User details',
    close: 'Close',
    email: 'Email',
    enable: 'Enable',
    enableHint: 'This user will be able to sign in again.',
    enableTitle: 'Enable user "{{name}}"?',
    enabled: 'Enabled',
    failed: 'Unable to complete the request. Try again.',
    identityConflict: 'This email or username is already in use.',
    invalidEmail: 'Enter a valid email address',
    invalidRequest:
      'Some values are invalid. Check your input or filters and try again.',
    listChanged: 'The list has changed. Please retry.',
    loading: 'Loading',
    missing: 'This record does not exist or has been deleted.',
    name: 'Name',
    newUser: 'New user',
    noAssignedRoles: 'No assigned roles',
    noRoleAccess:
      'This user can still sign in and use account basics. No business access is granted by roles.',
    noRolesFound: 'No roles found.',
    password: 'Initial password',
    passwordPolicy: 'Password does not meet the current password policy.',
    required: 'Enter a value for this field',
    retry: 'Retry',
    revokeHint:
      'This account will be signed out on every browser and device. The user must sign in again to continue.',
    revokeRoleHint: 'Access granted by the listed roles will be removed.',
    revokeRoleTitle: 'Revoke roles from "{{name}}"?',
    revokeSessions: 'Revoke sessions',
    revokeTitle: 'Revoke sessions for "{{name}}"?',
    roleFilter: 'Filter by role',
    roleFilterIncomplete:
      'Choose both a role scope and a role, or clear the filters.',
    save: 'Save',
    saved: 'Saved "{{name}}"',
    saving: 'Saving…',
    searchRoles: 'Search roles',
    selectRoles: 'Select roles',
    sessionEnded: 'Your session has ended. Sign in again.',
    signInAgain: 'Sign in again',
    status: 'Status',
    total_one: '{{count}} user',
    total_other: '{{count}} users',
    userActionSaved: {
      resetPassword: 'Reset the password of "{{name}}"',
      delete: 'Deleted user "{{name}}"',
      disable: 'Disabled user "{{name}}"',
      enable: 'Enabled user "{{name}}"',
      revokeSessions: 'Revoked active sessions for "{{name}}"',
    },
    userSearch: 'Search names, usernames or emails',
    clearSearch: 'Clear search',
    outcomeUnresolved:
      'An earlier save from this form has an unknown result, and what was entered is no longer here. Check the Users list for it first. If it is not there, choose Not saved to fill in the form again.',
    outcomeNotSaved: 'Not saved, continue',
    username: 'Username',
    usernameHint:
      '3–30 characters: English letters, digits, underscores (_) and periods (.) only.',
    outcomeUnknown:
      'The result of the last save is unknown, and your input has been kept. Retry to send the same content again, or check the Users list to see whether it was saved.',
    users: 'Users',
    usersDescription: 'Manage accounts, access and active sessions.',
  },
  invitations: {
    tooManyEmails: 'Invite at most {{max}} addresses at once.',
    assignRoleRequired:
      'New accounts must get a role, and you do not have permission to assign roles. Ask an administrator for that permission.',
    actionFailed: 'The invitation could not be updated',
    actionsFor: 'Actions for the invitation to {{email}}',
    copyLink: 'Copy link',
    copyManually:
      'Could not copy automatically. The link is selected; copy it yourself.',
    done: 'Done',
    emails: 'Email addresses',
    emailsPlaceholder: 'One per line, or separated by commas',
    emailsRequired: 'Enter at least one email address.',
    expired: 'Expired',
    expiredAt: 'Expired {{date}}',
    expiresAt: 'Expires {{date}}',
    invalidEmails: 'Not valid email addresses: {{emails}}',
    invite: 'Invite users',
    inviteHint:
      'Each address gets an invitation to create an account. Addresses that already have an account are skipped.',
    inviteTitle: 'Invite users',
    invitedBy: 'Invited by {{name}}',
    inviting: 'Inviting…',
    loadingRoles: 'Loading the roles an invitation can give…',
    linkCopied: 'Link copied',
    linkFor: 'Invitation link for {{email}}',
    linkHint: 'This new link replaces the previous one, which no longer works.',
    linkTitle: 'Invitation link for {{email}}',
    newLink: 'Copy new link',
    notSent:
      'The invitation email to {{email}} could not be sent. Try again later.',
    outcome: {
      emailSent: 'Invitation email sent.',
      existingUser: 'Already has an account; no invitation was created.',
      linkOnly:
        'No email was sent. Copy the link and share it with this person.',
    },
    pending: 'Pending',
    resend: 'Resend email',
    resent: 'Sent the invitation to {{email}} again',
    results: 'Invitation results',
    resultsHint: 'What happened to each address:',
    revoke: 'Revoke',
    revokeHint:
      'Its link stops working. You can invite this address again later.',
    revokeTitle: 'Revoke the invitation to {{email}}?',
    revoked: 'Revoked the invitation to {{email}}',
    send: 'Send invitations',
    title: 'Invitations ({{count}})',
  },
  page: {
    roles: 'Roles',
    loading: 'Loading',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Users',
      category: 'Accounts',
      name: 'User invitation',
      trigger:
        'An administrator invites someone, or resends an invitation, with email selected.',
      recipients:
        'The person being invited, at the email address entered for them.',
      businessRule:
        'Sent every time an invitation is created or resent with email selected. There is no separate switch to turn it off.',
      languagePolicy:
        "Written in one language, chosen when inviting: the inviter's interface language unless another is picked. Resending keeps it. If that language has no email text, the email shows the application's default language and English.",
      channel: 'Invitation email sender',
      variables: {
        app: 'Application name',
        inviter: 'Name of the person who sent the invitation',
        items: 'Roles or access the invitation grants',
        date: "When the invitation expires, in the email's language and in UTC",
        url: 'Link for accepting the invitation; the preview uses a fake link',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed: 'Some selected people could not be loaded.',
    types: {
      users: 'Specific users',
      role: 'Users with a role',
    },
    conditions: 'Selected people',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'No people selected yet. Choose specific users, or add people by role, department and more.',
    addCondition: 'Add people',
    anyCondition: 'Everyone below is included; duplicates are counted once.',
    reorder: 'Reorder {{label}}',
    remove: 'Remove {{label}}',
    unknownType:
      'The way of choosing people “{{type}}” is not available in this application. Remove it or install the plugin that provides it.',
    preview: 'Preview users',
    previewing: 'Previewing…',
    previewResult: 'Preview result',
    subject: 'the person concerned',
    previewFor: 'Preview for',
    previewForPlaceholder: 'Search people by name',
    trace: {
      title: 'How they were found',
      separator: ', ',
      more: 'and {{count}} more',
      nobody: 'nobody',
      withheld:
        'You may preview for this person, but not see the people this condition reached.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'A selection could not be resolved. Fix the marked selection and preview again.',
    resolvedCount_one: '{{count}} user',
    resolvedCount_other: '{{count}} users',
    andMore_one: 'and {{count}} more',
    andMore_other: 'and {{count}} more',
    searchUsers: 'Search users by name',
    searchUsersFor: 'Search users for {{label}}',
    unavailableUser: 'Unavailable user',
    loading: 'Loading…',
    searching: 'Searching…',
    loadMore: 'Load more ({{shown}} of {{total}})',
    noUsersFound: 'No users found',
    loadUsersFailed: 'Users could not be loaded.',
    searchRoles: 'Search roles',
    searchRolesFor: 'Search roles for {{label}}',
    roleScopeFor: 'Role type for {{label}}',
    multipleRoles: 'Multiple roles',
    noRolesFound: 'No roles found',
    loadRolesFailed: 'Roles could not be loaded.',
    missingRole: 'Deleted role: {{role}}',
    missingRoleScope: 'The role type “{{scope}}” no longer exists.',
    invalidCondition:
      "This selection's saved settings are invalid. Reset it or remove it.",
    resetCondition: 'Reset selection',
    errors: {
      incomplete: 'Complete this selection or remove it.',
      unavailable: 'This way of choosing people is unavailable here.',
      typeNotFound:
        'This way of choosing people is not available on the server.',
      subjectRequired:
        'This selection depends on the person it is worked out for, and nobody was chosen.',
      referenceNotFound:
        'Something this selection refers to no longer exists, such as a deleted role. Update or remove it.',
      invalidParams: 'This selection is incomplete or invalid.',
      previewFailed: 'The users could not be previewed. Try again.',
      previewForbidden: 'Previewing users needs permission to view users.',
      previewForForbidden:
        'Previewing for someone else needs permission to edit that user.',
      previewSubjectMissing: 'This user no longer exists. Choose someone else.',
    },
  },
  accept: {
    passwordTooLong: 'The password can have at most {{max}} characters.',
    signInFailed: 'Your account was created, but signing in failed.',
    summarySeparator: ', ',
    title: 'Accept the invitation',
    language: 'Language',
    description: '{{inviter}} invited you.',
    summary: 'You will also join: {{items}}',
    loading: 'Loading the invitation…',
    email: 'Email',
    name: 'Name',
    username: 'Username (optional)',
    outcomeUnknown:
      'We could not confirm whether your account was created. Your input has been kept. Retry to send the same details again; this never creates a second account.',
    usernameHint:
      'You can use this username to sign in. 3–30 characters: English letters, digits, underscores (_) and periods (.) only.',
    password: 'Password',
    nameRequired: 'Enter your name.',
    passwordTooShort: 'The password needs at least {{min}} characters.',
    submit: 'Create account and join',
    join: 'Accept invitation',
    submitting: 'Joining…',
    signedIn:
      'You are signed in as {{name}}. Sign out to accept this invitation with a new account.',
    signOut: 'Sign out',
    signOutFailed: 'Could not sign out.',
    existingAccount:
      'This address already has an account. Sign in with it to continue.',
    alreadyHaveAccount: 'Already have an account? Sign in',
    goToLogin: 'Go to sign in',
    signOutAndSignIn: 'Sign out and go to sign in',
    verifyEmail:
      'Your account has been created. A verification email has been sent to {{email}}. Open the link in it, then sign in.',
    resendVerification: 'Resend verification email',
    verificationResent:
      'The verification email has been sent again to {{email}}. Open the link in it, then sign in.',
    accountCreated: 'Your account has been created. Sign in to continue.',
    errors: {
      notFound: 'This invitation link is not valid.',
      expired: 'This invitation has expired. Ask for a new one.',
      accepted: 'This invitation has already been accepted.',
      revoked: 'This invitation has been revoked.',
      password: 'The password does not meet the requirements.',
      usernameConflict:
        'This username is already used as a username or email. Choose another.',
      accountConflict: 'An account with this address cannot be created.',
      failed: 'Something went wrong. Please try again.',
    },
  },
};

const enUS: typeof messages & typeof auditLabels = {
  ...auditLabels,
  ...messages,
};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type UsersResource = LocaleResource<typeof enUS>;

export default enUS;
