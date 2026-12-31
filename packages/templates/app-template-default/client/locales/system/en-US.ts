import databaseExplorer from '../../pages/settings/database-explorer/en-US.js';
import settings from './settings-en-US.js';
import type { LocaleResource } from '@nocobase/i18n';
import deviceApprovalEnUS from '#extensions/nocobase-device-approval/locales/en-US';

/**
 * The copy of what the template ships: the shell, the sign-in pages, shared components and the homepage. A template
 * upgrade replaces this file, so put the application's own copy in `../en-US.ts` rather than here.
 */
const systemEnUS = {
  databaseExplorer,
  pendingFeedback: {
    working: 'Working…',
    longWait: 'This is taking longer than usual. You can keep waiting.',
  },
  taskProgress: {
    queued: 'Waiting to start',
    running: 'In progress',
    completed: 'Completed',
    failed: 'Failed',
    canceled: 'Canceled',
    count: '{{processed}} of {{total}}',
    processed: '{{processed}} processed',
    background: 'It keeps running if you leave this page.',
  },
  listFeedback: {
    loading: 'Loading',
    forbidden: 'Access denied',
    unauthenticated: 'Session expired',
    refreshFailed: 'Refresh failed; showing previous data',
    retry: 'Retry',
    retrying: 'Retrying…',
    clear: 'Clear filters',
    signIn: 'Sign in',
  },
  flowDiagram: {
    controls: 'Diagram controls',
    fitView: 'Fit to view',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit fullscreen',
    escapeHint: 'Press Escape to exit',
    leavesTo: 'Leaves to',
    arrivesFrom: 'Arrives from',
    otherRoutes: 'Other routes',
    minimap: 'Diagram overview',

    configure: 'Configure',
    overview: 'Diagram overview',
    actualSize: 'Actual size',
    states: 'States',
    transitions: 'Transitions',
    configurable: 'Parameters',
    current: 'Current',
    visited: 'Visited',
    initial: 'Initial',
    final: 'Final',
    state: 'State',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    fit: 'Fit to view',

    empty: 'No states to display.',
    loading: 'Laying out diagram…',
    failed: 'Unable to lay out this diagram.',
    nodeHelp: 'Press Enter or Space to select a state.',
    edgeHelp: 'Press Enter or Space to select a transition.',
  },
  settings,
  'network.offline': "You're offline. Check your network connection.",
  'network.unstable':
    "The network connection is unstable, so pages can't update automatically for now. Reconnecting…",
  'network.retry': 'Retry now',
  'network.showMore': 'Show the full notice',
  'network.showLess': 'Show less',

  'auth.passwordResetSuccess':
    'Your password has been reset. Sign in with your new password.',
  'auth.requestNewResetLink': 'Request a new reset link',

  // The UI Library block of the `/device` page; the keys below may reword it.
  ...deviceApprovalEnUS,
  // Shared form wording overrides the defaults included by composed blocks.
  formFeedback: {
    required: 'Fill in this field.',
    invalidValue: 'Check this value.',
    field: 'This value was rejected. Check it and try again.',
    invalid: 'Check the highlighted fields and try again.',
    failed: 'Unable to save. Your input has been kept. Try again.',
    network:
      'Unable to connect. Check your connection and try again. Your input has been kept.',
    denied:
      'You cannot submit this form with your current access. Your input has been kept.',
  },
  'auth.welcome': 'Welcome back',
  'auth.loginDescription': 'Sign in with your username or email and password.',
  'auth.registerTitle': 'Create an account',
  'auth.registerDescription': 'Create an account to get started.',
  'auth.registrationAccepted': 'Registration request submitted',
  'auth.registrationGuidance':
    'Try signing in with the username and password you submitted. If this email already has an account, the new details will not take effect. Sign in with your original account or recover your password. Follow any verification instructions provided by the application before signing in.',
  'auth.forgotTitle': 'Forgot password',
  'auth.forgotDescription':
    'Enter your email and we will send a reset link if the account exists.',
  'auth.passwordResetUnavailable':
    'Self-service password reset is not enabled. Contact an administrator to reset your password.',
  'auth.capabilityLoadFailed': 'Could not check password reset availability.',
  'auth.retry': 'Retry',
  'auth.loading': 'Loading',
  'auth.resetDescription': 'Choose a new password for your account.',
  'auth.resetTitle': 'Reset password',
  'auth.identifier': 'Username or email',
  'auth.password': 'Password',
  'auth.signIn': 'Sign in',
  'auth.signingIn': 'Signing in…',
  'auth.hidePassword': 'Hide password',
  'auth.showPassword': 'Show password',
  'auth.resendVerification': 'Resend verification email',
  'auth.forgotLink': 'Forgot password?',
  'auth.noAccount': "Don't have an account?",
  'auth.signUp': 'Sign up',
  'auth.createAccount': 'Create account',
  'auth.creatingAccount': 'Creating account…',
  'auth.name': 'Name',
  'auth.username': 'Username',
  'auth.email': 'Email',
  'auth.confirmPassword': 'Confirm password',
  'auth.existingAccount': 'Already have an account?',
  'auth.passwordMismatch': "Passwords don't match.",
  'auth.resetting': 'Resetting…',
  'auth.newPassword': 'New password',
  'auth.confirmNewPassword': 'Confirm new password',
  'auth.invalidResetLink':
    'This password reset link is invalid or has expired.',
  'auth.backToSignIn': 'Back to sign in',
  'auth.sendResetLink': 'Send reset link',
  'auth.sending': 'Sending…',
  'auth.resetSent': 'If the account exists, a reset link has been sent.',
  'auth.rememberPassword': 'Remember your password?',
  'auth.methods': 'Sign-in methods',
  'auth.or': 'Or continue with',
  'auth.continueWith': 'Continue with {provider}',
  'auth.about': 'About this application',
  'auth.platform': 'NocoBase 3',
  'auth.marketingTitleFirst': 'Build with AI.',
  'auth.marketingTitleSecond': 'Build on NocoBase.',
  'auth.marketingDescription':
    'The open-source foundation for building business software with AI.',
  'auth.frontend': 'Ready out of the box',
  'auth.frontendDescription':
    'Complete enterprise modules and visual management interfaces from day one.',
  'auth.foundation': 'Agent-friendly',
  'auth.foundationDescription':
    'A unified project structure, API contracts, CLI, and agent skills so coding agents call built-in capabilities reliably.',
  'auth.extensible': 'Extensible',
  'auth.extensibleDescription':
    'Customize through configuration, extension points, plugins, or ejecting individual source units.',
  'auth.marketingFooter':
    "AI writes code fast. Reliable business software shouldn't be built from scratch every time.",
  'status.loading': 'Loading',
  'status.refreshing': 'Refreshing',
  'status.loadingPage': 'Loading page',
  'status.denied': 'Access denied',
  'status.pageFailed': 'Unable to load page',
  'navigation.contentFailed': 'Unable to load this navigation.',
  'status.retry': 'Retry',
  'status.reloadPage': 'Reload page',
  'status.retryFailedDescription':
    'It still could not be loaded. Reloading the whole page may help; unsaved changes on this page may be lost.',
  'navigation.brandHome': '{{title}} home',
  'routeOverlay.close': 'Close',
  'routeOverlay.discardTitle': 'Discard changes?',
  'routeOverlay.discardDescription':
    'Your changes have not been saved and will be lost.',
  'routeOverlay.keepEditing': 'Keep editing',
  'routeOverlay.discard': 'Discard',
  'status.deniedDescription': 'You do not have permission to access {{label}}.',
  'status.deniedPage': 'You do not have permission to access this page.',
  'status.routeFailedDescription':
    'Route {{label}} from {{packageName}} could not be loaded.',
  shell: {
    basedOnTemplate: 'Based on the {{name}} template v{{version}}',
    brandPartnership: 'AI + <brand>NocoBase</brand>',
    buildReliableSystems: 'Build with AI. Build on NocoBase.',
  },
  home: {
    platform: 'Build with AI. Build on NocoBase.',
    title: 'Describe it, and your agent builds it',
    description:
      'This application is developed by talking to your coding agent. Tell it what the business needs in plain words, and it writes the pages, data models, APIs, and business processes in this project.',
    steps: {
      describe: {
        title: 'Describe the need',
        description:
          'Say who uses it, what data it keeps, and what should happen.',
      },
      build: {
        title: 'Let the agent build',
        description:
          'It reads this project and its built-in capabilities, then writes the code.',
      },
      review: {
        title: 'Check and refine',
        description:
          'Refresh the page to try it, then ask for changes in the same way.',
      },
    },
    example: {
      title: 'Try a request like this',
      text: 'Build a purchase order management application.\n\nManage suppliers and purchase orders. Each order has a number, supplier, order date, status (draft, ordered, received, completed), and notes, and can include multiple line items (item name, quantity, and unit price, automatically calculating line subtotals and the order total).\nShow summary cards at the top of the orders page for total orders, active orders, and total purchase amount; support filtering orders by status and supplier, viewing line items on the detail page, and updating the order status.',
      hint: 'Paste it into Claude Code, Codex, Cursor, or any coding agent opened in this project.',
    },
    capabilitiesTitle: 'Built-in capabilities',
    capabilitiesDescription:
      'These features are ready to use, and your agent reuses them when it builds the business.',
    capabilitiesDescriptionWithNotEnabled:
      'These features come with the application, and your agent reuses them when it builds the business. The ones marked Not enabled are preinstalled: open one to see how to enable it.',
    notEnabled: 'Not enabled',
    notEnabledLabel: '{{title}}, not enabled. See how to enable it',
    prompt: {
      copy: 'Copy',
      copiedShort: 'Copied',
      copied: 'Prompt copied',
      copyFailed: 'Unable to copy. Select the text and copy it manually.',
    },
    capabilities: {
      users: {
        title: 'Users',
        description: 'Invite members and manage accounts and departments.',
      },
      authorization: {
        title: 'Roles & permissions',
        description:
          'Control who opens which pages, takes which actions, and sees which data.',
      },
      auth: {
        title: 'Authentication',
        description:
          'Sign-in, sign-up, password reset, two-factor verification and company single sign-on.',
      },
      apiKeys: {
        title: 'API keys',
        description:
          'Issue keys for integrations and scripts, and review or revoke them at any time.',
      },
      agents: {
        title: 'AI',
        description:
          'The built-in business agent to chat with, with skills, model choice, and usage tracking.',
      },
      notification: {
        title: 'Notifications',
        description:
          'Send messages through the inbox, email or chat bots when business events happen.',
      },
      mail: {
        title: 'Mailboxes',
        description:
          'Connect Gmail, Microsoft 365 or IMAP mailboxes to read, reply to and send business email.',
      },
      workflow: {
        title: 'Workflows',
        description:
          'Move business records through stages, with waits, timeouts and retries.',
      },
      approvals: {
        title: 'Approvals',
        description:
          'Submit and handle approvals, review approval records and manage versioned approval flows.',
      },
      scheduler: {
        title: 'Schedules',
        description:
          'Run business work on a schedule, and see when each job runs next and how it went.',
      },
      file: {
        title: 'File storage',
        description: 'Choose where attachments and uploaded files are kept.',
      },
      databaseExplorer: {
        title: 'Database',
        description:
          "Browse the tables, fields, indexes and constraints of the application's databases, read-only.",
      },
      appearance: {
        title: 'Appearance',
        description:
          "Set the application's name, logo and default look, and switch your own theme, light or dark mode and language.",
      },
      knowledge: {
        title: 'Knowledge base',
        description:
          'Organize documents and team guidelines, search them by meaning, and give them to the AI Agent as context.',
      },
    },
  },

  appearance: {
    title: 'Theme',
    mode: 'Color scheme',
    preset: 'Theme',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    themes: { default: 'Spacious', compact: 'Compact' },
    saveFailed: 'Unable to save your preference. Please try again.',
  },
  app: {
    title: 'NocoBase',
  },
  actions: {
    close: 'Close',
    done: 'Done',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    language: 'Language',
  },
  notices: {
    serverLocaleFallback:
      'The server does not support this language, so server messages will use English.',
    languageChangeFailed:
      'Unable to complete the language change. Please try again.',
  },
  account: {
    signOutFailed: 'Unable to sign out. Please try again.',
    openMenu: 'Open account menu',
    fallback: 'Account',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
  },
  navigation: {
    resources: 'Resources',
    home: 'Home',
    open: 'Open navigation',
    close: 'Close navigation',
    expand: 'Expand navigation',
    collapse: 'Collapse navigation',
    toggle: 'Expand or collapse navigation',
    label: 'Application navigation',
    description: 'Go to a page of this application.',
    breadcrumb: 'Breadcrumb',
    breadcrumbMore: 'Show the levels in between',
    moreActions: 'More actions',
    back: 'Back',
    backTo: 'Back to {{label}}',
  },
  dataTable: {
    noResults: 'No results',
    sortAscending: 'Asc',
    sortDescending: 'Desc',
    sort: 'Sort',
    sortBy: 'Sort by',
    filters: 'Filters',
    filtersApplied: 'Filters ({{count}})',
    selectPage: 'Select all on this page',
    hideColumn: 'Hide',
    view: 'View',
    toggleColumns: 'Toggle columns',
    selectedCount: '{{selected}} of {{total}} row(s) selected.',
    rowsPerPage: 'Rows per page',
    pageOf: 'Page {{page}} of {{pageCount}}',
    firstPage: 'Go to first page',
    previousPage: 'Go to previous page',
    nextPage: 'Go to next page',
    lastPage: 'Go to last page',
    filter: 'Filter',
    conditionField: 'Field',
    conditionOp: 'Condition',
    conditionValue: 'Value',
    addCondition: 'Add filter',
    removeCondition: 'Remove {{condition}}',
    ops: {
      eq: 'is',
      ne: 'is not',
      contains: 'contains',
      gte: 'is at least',
      lte: 'is at most',
      empty: 'is empty',
      notEmpty: 'is not empty',
    },
    resizeColumn: 'Drag to resize; double-click to fit the content',
  },
  datePicker: {
    placeholder: 'Pick a date',
    rangePlaceholder: 'Pick a date range',
    clear: 'Clear',
  },
};

/** The shape every locale's system copy follows, derived from the English wording above. */
export type SystemResource = LocaleResource<typeof systemEnUS>;

export default systemEnUS;
