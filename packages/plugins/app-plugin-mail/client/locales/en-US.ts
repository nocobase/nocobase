import type { LocaleResource } from '@nocobase/i18n';

import pagesEnUS from '../../shared/locales/pages.en-US.js';

const ownEnUS = {
  content: {
    memberSyncPending:
      'The body has not finished downloading. It can be read after the member’s next synchronization.',
    tooLarge:
      'The body exceeds the 16 MiB viewing limit. Open it in your original mailbox. Attachments can still be downloaded.',
    deferred:
      'Only message details are synchronized. Download the body when needed.',
    failed:
      'Message content could not be synchronized. Other messages continue syncing.',
    size: 'Message size: {{size}} MiB',
    retry: 'Load message body',
    loading: 'Loading…',
    retryFailed: 'Content could not be loaded. You can retry.',
  },
  pagination: {
    label: 'Pagination',
    page: 'Page {{page}} · {{pageSize}} per page',
    total: '{{count}} records',
    pageSize: 'Rows per page',
    perPage: '{{count}} per page',
    selectPage: 'Page {{page}}',
    jumpTo: 'Go to page',
    go: 'Go',
    pageOf: 'Page {{page}} of {{pageCount}}',
    firstPage: 'First page',
    lastPage: 'Last page',
  },
  logs: {
    pagination: 'Log pagination',
    page: 'Page {{page}} · {{pageSize}} per page',
  },
  nav: {
    myAccounts: 'My mailboxes',
    mail: 'Mailboxes',
    unread: '{{count}} unread messages',
    syncLogs: 'Sync logs',
    sendLogs: 'Send logs',
    devAccounts: 'My mailboxes',
    devBulkSend: 'Bulk send',
  },
  actions: {
    refresh: 'Refresh',
  },
  workspace: {
    pagination: 'Message pages',
    pageNumber: 'Page {{page}}',
    pageRange: '{{start}}-{{end}} of {{total}}',
    noResults: '0 results',
    accountOfMessage: 'Account',
    clearSearch: 'Clear search',
    filter: 'Filter',
    loadingConversation: 'Loading conversation…',
    noMatchingAccounts: 'No matching accounts',
    participantHint: 'Shows mail this person sent or received.',
    participantDomainHint:
      'Enter a full address, or @domain for everyone at that domain.',
    removeParticipantFilter: 'Remove participant filter {{value}}',
    selectMessageHint:
      'Pick a conversation from the list, or use Filter to narrow it down.',
    batch: {
      actions: 'Actions for selected messages',
      addLabel: 'Add label',
      clear: 'Clear selection',
      deleteConfirm: 'Delete {{count}} selected conversations?',
      deleteDescription:
        'Messages move to Trash; messages already in Trash are deleted permanently.',
      result: 'Succeeded: {{succeeded}}. Failed: {{failed}}.',
      select: 'Select {{subject}}',
      selectAll: 'Select all on this page',
      selected: '{{count}} selected',
    },
    imapSourceRequired:
      'Open the source folder before moving or deleting this message.',
    imapTrashMissing: 'This account has no Trash folder. Use your mail client.',
    deleteUnsupported:
      'This account does not support deletion. Use your mail client.',
    imapScheduled: 'Cancel the scheduled delivery before deleting this draft.',

    invalidRecipient:
      'Correct the email address or display name: {{value}}. Use at most 100 recipients per field.',
    senderLabel: 'From',
    attachmentNumber: 'Attachment {{number}}',
    pendingDelivery:
      'These sending requests could not be confirmed. Their content is preserved here.',
    reconcileDelivery: 'Resume the original sending request',
    pendingDeliveryOffline:
      'Unable to reach the mail service. The original request is still preserved.',
    sentContent: 'Message content',

    deleteImage: 'Delete image',
    scheduledSaved: 'Scheduled. View or cancel it in Drafts.',
    scheduledCancelFailed:
      'Sending has started or the status has changed. Refresh to check the sending status.',
    scheduledPending: 'Scheduled',
    scheduledPendingCompact: 'Scheduled',
    cancelScheduled: 'Cancel scheduled send',
    cancelScheduledEdit: 'Cancel schedule and edit',
    reviewDeliveryBeforeSending:
      'Check delivery results and remove recipients already accepted before sending again.',
    deliveryReviewed: 'I checked delivery and corrected recipients',
    resizeImage: 'Resize image',
    quotedContent: 'Quoted content',
    removeQuote: 'Remove quoted content',
    restoreQuote: 'Restore quoted content',
    quotedMessage: 'Quoted message',
    uploadImage: 'Upload image',
    invalidImageType: 'Choose a PNG, JPEG, GIF or WebP image.',
    inlineImagesFailed:
      'Some images could not be attached and stay embedded in the message, where some mail apps do not show them.',
    previousPage: 'Previous page',
    nextPage: 'Next page',
    submissionUnknown:
      'The sending result could not be confirmed. Check your mailbox with the provider before sending again.',
    submissionPartial:
      'The provider rejected these recipients: {{recipients}}. Sending requests for the other recipients were accepted. Resend only to the rejected addresses.',
    submissionFailed:
      'One or more messages could not be sent. Check the delivery result before retrying.',
    keepEditing: 'Keep editing',
    closeDraftTitle: 'Close this message?',
    discardChanges: 'Discard unsaved changes',
    dismiss: 'Dismiss',
    accepted: 'Message queued for delivery.',
    loadedCount: '{{count}} loaded',
    mailboxNavigation: 'Mailboxes and folders',
    backToMessages: 'Back to message list',
    closeNavigation: 'Close mailbox navigation',
    retry: 'Try again',
    noAccountsTitle: 'Connect your first mailbox',
    connectAccount: 'Connect mail account',
    title: 'Mailboxes',
    allAccounts: 'All accounts',
    allMail: 'All mail',
    search: 'Search mail',
    participant: 'Participant',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid: 'Enter a valid full email address or @domain.',
    unreadOnly: 'Unread',
    starredOnly: 'Starred',
    folders: 'Folders',
    accounts: 'Accounts',
    defaultFolders: {
      inbox: 'Inbox',
      sent: 'Sent',
      drafts: 'Drafts',
      trash: 'Trash',
      junk: 'Spam',
      archive: 'Archive',
    },
    systemFolders: {
      allMail: 'All Mail',
      chat: 'Chats',
      important: 'Important',
      starred: 'Starred',
      unread: 'Unread',
      personal: 'Personal',
      social: 'Social',
      promotions: 'Promotions',
      updates: 'Updates',
      forums: 'Forums',
    },
    noAccounts:
      'Connect a mailbox in My mailboxes to view synchronized messages.',
    empty: 'No messages match this mailbox view.',
    selectMessage: 'Select a message to read it.',
    conversation: '{{count}} messages in this conversation',
    subjectCount: '{{count}} messages in this conversation',
    attachmentCount: '{{count}} attachments',
    unknownSender: 'Unknown sender',
    noSubject: '(no subject)',
    loadEarlier: 'Load earlier messages',
    loading: 'Loading mail…',
    syncAll: 'Sync all mailboxes',
    incrementalRefresh: 'Sync mailbox',
    syncing: 'Synchronizing…',
    archive: 'Archive',
    delete: 'Delete',
    permanentlyDelete: 'Permanently delete',
    permanentlyDeleteConfirm:
      'Permanently delete this message? This action cannot be undone.',
    download: 'Download',
    downloadOriginal: 'Download original',
    downloadOriginalFailed: 'Unable to download the original message.',
    downloadFailed: 'Unable to download attachment.',
    markRead: 'Mark read',
    markUnread: 'Mark unread',
    star: 'Star',
    unstar: 'Remove star',
    collapseMessage: 'Collapse message',
    expandMessage: 'Expand message',
    compose: 'Compose',
    composerTitle: 'New message',
    replyLatest: 'Reply to latest message',
    forwardLatest: 'Forward latest message',
    composer: {
      new: 'New message',
      reply: 'Reply',
      forward: 'Forward',
      edit: 'Edit draft',
    },
    closeComposer: 'Close composer',
    to: 'To',
    cc: 'Cc',
    bcc: 'Bcc',
    showCc: 'Cc',
    showBcc: 'Bcc',
    from: 'From address',
    noSenders: 'No sender addresses available',
    collapseRecipients: 'Collapse recipients',
    expandRecipients: 'Expand recipients',
    subject: 'Subject',
    messageBody: 'Write a message…',
    messageBodyLabel: 'Message body',
    forwardedMessage: 'Forwarded message',
    editor: {
      toolbar: 'Formatting',
      bold: 'Bold',
      italic: 'Italic',
      underline: 'Underline',
      bulletList: 'Bulleted list',
      numberedList: 'Numbered list',
      undo: 'Undo',
      redo: 'Redo',
      clearFormatting: 'Clear formatting',
      fontSize: 'Font size',
      heading: 'Heading level',
      link: 'Insert link',
      image: 'Insert image',
      normal: 'Normal',
      heading1: 'Heading 1',
      heading2: 'Heading 2',
      heading3: 'Heading 3',
      heading4: 'Heading 4',
      heading5: 'Heading 5',
      heading6: 'Heading 6',
      fontSizeSmall: 'Small',
      fontSizeNormal: 'Normal',
      fontSizeLarge: 'Large',
      linkAddress: 'Link address',
      imageAddress: 'Image address',
      insert: 'Insert',
      removeLink: 'Remove link',
      invalidAddress: 'Enter an address starting with https://.',
    },
    scheduledAt: 'Send later (optional)',
    scheduleSendToggle: 'Schedule send',
    scheduledAtRequired: 'Choose a send time.',
    cancel: 'Cancel',
    send: 'Send',
    sending: 'Sending…',
    scheduleSend: 'Schedule send',
    saveDraft: 'Save draft',
    draftSaving: 'Saving…',
    draftSaved: 'Draft saved',
    draftPending: 'Unsaved changes',
    draftSaveFailed: 'Draft not saved',
    draftConflict: {
      title: 'The remote draft changed while you were editing.',
      remoteSummary: 'Remote version: {{subject}}',
      viewRemote: 'View remote version',
      attachments: '{{count}} remote attachments',
      useRemote: 'Discard local changes and use remote',
    },
    unsavedChangesConfirm:
      'This message has changes that have not been saved. Close it anyway?',
    recoveryAvailable: 'An unfinished message can be restored.',
    restoreDraft: 'Restore',
    discardRecovery: 'Discard',
    recipientRequired: 'Add at least one recipient.',
    emptySubjectConfirm: 'Send this message without a subject?',
    messageRequired: 'Add a message body.',
    reply: 'Reply',
    forward: 'Forward',
    editDraft: 'Edit draft',
    applyTemplate: 'Apply template',
    uploadingAttachment: 'Uploading…',
    addAttachment: 'Add attachment',
    removeAttachment: 'Remove {{fileName}}',
    labels: 'Labels',
    note: 'Note',
    notePlaceholder: 'Add a private note…',
    more: 'More actions',
    saveNote: 'Save note',
    todo: 'To do',
    markTodo: 'Mark as to do',
    cancelTodo: 'Remove to-do mark',
    completeTodo: 'Mark as completed',
    editNote: 'Edit note',
    addLabel: 'Add label',
    signature: 'Signature',
    template: 'Template',
    defaultSignature: 'Default signature',
    noSignature: 'No signature',
    templateReplaceConfirm:
      'This replaces the existing subject and message body. Continue?',
  },
  templates: {
    list: 'Templates',
    loading: 'Loading templates…',
    empty: 'No templates yet.',
    emptyHint: 'Create one to reuse it in the composer.',
    formEyebrow: 'Template setup',
    new: 'New template',
    edit: 'Edit template',
    name: 'Template name',
    delete: 'Delete template',
    deleteTitle: 'Delete template?',
    deleteDescription:
      'This permanently deletes the template. This action cannot be undone.',
    deleting: 'Deleting…',
    close: 'Close',
    deleteAction: 'Delete {{name}}',
    add: 'Add template',
    save: 'Save template',
    cancel: 'Cancel',
    saving: 'Saving…',
    variablesHelp:
      'To fill in details of the record you write from, such as the customer’s name, type its field in double braces: {{record.customer.name}}. A detail the record does not have stays as typed.',
  },
  labels: {
    list: 'Labels',
    loading: 'Loading labels…',
    empty: 'No labels yet.',
    emptyHint: 'Create one to organize messages visually.',
    formEyebrow: 'Label setup',
    new: 'New label',
    edit: 'Edit label',
    name: 'Label name',
    namePlaceholder: 'e.g. Customers',
    color: 'Color',
    colorOption: 'Choose {{color}}',
    preview: 'Preview',
    previewName: 'Label name',
    add: 'Add label',
    save: 'Save label',
    cancel: 'Cancel',
    adding: 'Adding label…',
    saving: 'Saving…',
    deleting: 'Deleting…',
    delete: 'Delete label',
    editAction: 'Edit {{name}}',
    deleteAction: 'Delete {{name}}',
    deleteTitle: 'Delete label?',
    deleteDescription:
      'This deletes the label and removes it from all messages. The messages will not be deleted.',
    close: 'Close',
    colors: {
      slate: 'Slate',
      red: 'Red',
      orange: 'Orange',
      amber: 'Amber',
      green: 'Green',
      sky: 'Sky',
      blue: 'Blue',
      violet: 'Violet',
      pink: 'Pink',
    },
  },
  personal: {
    discardTitle: 'Discard unsaved changes?',
    discardDescription:
      'Your changes have not been saved. If you continue, they are lost.',
    keepEditing: 'Keep editing',
    discard: 'Discard changes',
    clearSearch: 'Clear search',
    searchSignatures: 'Search signatures',
    searchTemplates: 'Search templates',
    searchLabels: 'Search labels',
    signatureSaved: 'Signature saved',
    templateSaved: 'Template saved',
    labelSaved: 'Label saved',
    defaultSignature: 'Use as the default signature',
    defaultSignatureHint:
      'Added to new messages written from this account. An account has one default signature.',
    imageTooLarge: 'Choose an image of 512 KB or less.',
    imageUnsupported: 'Choose a PNG, JPEG, GIF or WebP image.',
    goToMail: 'Go to Mailboxes',
    goToMailSettings: 'Go to mailbox settings',
    goToAccounts: 'Go to Accounts',
    signaturesNeedAccount:
      'A signature belongs to a mail account. Connect an account first.',
    moreActions: 'More actions',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
  settings: {
    eyebrow: 'Communication',
    loading: 'Loading mail configuration…',
    authorizationSuccess:
      'Account connected. Choose the folders to sync to start importing messages. Initial synchronization may take some time; view progress in Activity.',
    authorizationFailure: 'The mail account could not be connected. Try again.',
    initialSync: {
      title: 'Initial sync date',
      description:
        'Choose the initial sync start date for new accounts. Each account’s saved date is shown in the account list.',
      receivedAfter: 'Import messages received after',
      pickDate: 'Pick a date',
    },
    syncFolders: {
      title: 'Confirm sync scope',
      descriptionFirst:
        'The account is connected. Confirm the scope to start the first sync.',
      description:
        'Confirm the folders to sync. Automatic syncs will use the same scope.',
      scope: 'Sync scope',
      allFolders: 'Entire mailbox',
      allFoldersHint: 'Syncs every folder, including folders created later.',
      someFolders: 'Selected folders',
      someFoldersHint:
        'Syncs only the checked folders; add new folders yourself.',
      loading: 'Loading folders…',
      listingFailed: 'The folder list could not be read from the mail server.',
      retry: 'Try again',
      waiting: 'Getting the folder list from the mail server…',
      selectedCount: '{{count}} of {{total}} folders selected',
      selectAll: 'Select all',
      clearAll: 'Deselect all',
      emptySelection: 'Select at least one folder.',
      sentHint:
        'Sent is not selected, so your own replies may be missing from conversations. Sending mail still works.',
      removeTitle: 'Delete local messages outside the scope?',
      removeDescription:
        'This change deletes {{count}} local messages and their local data. Messages on the mail server are not deleted, and messages still in a selected folder are kept.',
      back: 'Back',
      confirm: 'Delete local messages and sync',
      saving: 'Saving…',
      cancel: 'Cancel',
      submit: 'Confirm and sync',
      outcomeInitial: 'Syncs messages received since {{date}}.',
      outcomeIncremental: 'Syncs new and changed messages since the last sync.',
      outcomeRescan:
        'Syncs again with the new scope; existing messages are not added twice.',
      pending: 'Choose folders to start syncing',
    },
    providers: {
      title: 'Connect a mailbox',
      description:
        'Choose an account type, then authorize it or enter its mailbox credentials. After connecting, choose the folders to sync; messages are imported from the initial sync date. Initial sync may take some time, depending on the number of messages and network conditions. Check progress in Activity.',
      accountType: 'Account type',
      chooseAccountType: 'Select an account type',
      emptyTitle: 'No mail providers configured',
      emptyDescription:
        'Ask an administrator to configure a Gmail, Microsoft, or IMAP/SMTP provider.',
      connect: 'Connect account',
      connecting: 'Connecting…',
      connected: '{{count}} connected',
      configurationRequired:
        'Ask an administrator to configure this mail provider first',
      emailAddress: 'Email address',
      username: 'Username (optional)',
      usernameDescription:
        'Usually your email address. Leave blank to use the email address you entered.',
      password: 'Password',
      displayName: 'Sender name (optional)',
    },
    accounts: {
      emptyTitle: 'No accounts connected',
      sync: 'Sync',
      syncProgress: '{{messages}} messages in {{pages}} batches',
      deactivate: 'Deactivate',
      deactivateTitle: 'Deactivate mail account?',
      deactivateDescription:
        'This account will stop synchronizing and sending mail and will be hidden from Mailboxes. Synchronized mail will remain available in Team mailboxes. You can activate the account again later.',
      deactivateCancel: 'Cancel',
      deactivateConfirm: 'Deactivate account',
      deactivating: 'Deactivating…',
      activate: 'Activate',
      remove: 'Remove account',
      removalFailed: 'Removal failed; retrying automatically',
      removing: 'Removing…',
      removeTitle: 'Remove mail account?',
      removeDescription:
        'This will delete synchronized mail, folders, signatures, sync records, and authorization data stored in this app. It will not delete mail from your provider.',
      removeLocalDataNotice:
        'Only this application’s local account data will be removed.',
      removeCancel: 'Cancel',
      removeConfirm: 'Remove account',
    },
    identities: {
      title: 'Account signatures',
      list: 'Signatures',
      loading: 'Loading signatures…',
      empty: 'No signatures yet.',
      emptyHint: 'Create one for a connected mail account.',
      formEyebrow: 'Signature setup',
      new: 'New signature',
      edit: 'Edit signature',
      cancel: 'Cancel',
      account: 'Mail account',
      chooseAccount: 'Select a mail account',
      signatureFor: 'Signature text',
      signaturePlaceholder: 'Signature appended to outgoing messages',
      saving: 'Saving…',
      save: 'Save signature',
      name: 'Signature name',
      add: 'Add signature',
      default: 'Default',
      clearDefault: 'Clear default',
      makeDefault: 'Make default',
      delete: 'Delete signature',
      deleteTitle: 'Delete signature?',
      deleteDescription:
        'This permanently deletes the signature. This action cannot be undone.',
      deleting: 'Deleting…',
      close: 'Close',
    },
    sendLogs: {
      eyebrow: 'Mailboxes',
      title: 'Send logs',
      description: 'Review recent mail delivery submissions and results.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Send separately',
      bulkNoCopies:
        'Separate sending does not support Cc or Bcc. Clear them to send separately.',
      bulkHelp:
        'Send separately creates an independent message for each recipient (up to 100); duplicate addresses are removed.',

      compose: 'Compose',
      bulk: 'Bulk send',
      bulkSubmitted: 'Batch submitted. View delivery progress in Mail logs.',
    },
    eyebrow: 'Development tools',
    title: 'Mail playground',
    description:
      'Exercise the send and synchronization APIs against a connected account. This route is excluded from production builds.',
    accountsTitle: 'My mailboxes',
    accountsDescription:
      'Connect and manage your mail accounts and choose when to start synchronizing messages.',
    connectedAccountsTitle: 'Connected accounts',
    connectedAccountsDescription:
      'Manage mail accounts and their saved initial synchronization dates.',
    connectedAccountsEmptyDescription:
      'Select Connect account to connect your first mailbox.',
    associateAccount: 'Connect account',
    templateManagement: 'Templates',
    labelManagement: 'Labels',
    templateManagementTitle: 'Template management',
    templateManagementDescription: 'Manage reusable mail templates.',
    labelManagementTitle: 'Label management',
    labelManagementDescription: 'Manage mail labels.',
    closePanel: 'Close',
    accountColumn: 'Account',
    providerColumn: 'Provider',
    statusColumn: 'Status',
    initialSyncColumn: 'Initial sync start date',
    actionsColumn: 'Actions',
    signatureManagement: 'Signatures',
    signatureManagementTitle: 'Signature management',
    signatureManagementDescription:
      'Manage signatures for each connected account.',
    syncLogsCategory: 'Runtime history',
    sendLogsCategory: 'Delivery history',
    management: {
      pageSize: 'Messages per page',
      perPage: '{{count}} per page',

      providerMessageId: 'Provider message ID',
      loadMore: 'Load more messages',
    },
    bulkSend: {
      previousLogs: 'Previous page',
      nextLogs: 'Next page',

      category: 'Operations',
      description:
        'Create one independent submission for each recipient and review every result.',
      title: 'Bulk send',
      sender: 'From address',
      noSenders: 'No sender addresses available',
      recipients: 'Recipients',
      clearRecipients: 'Clear',
      recipientPlaceholder:
        'One address per line, or separate with commas or semicolons',
      duplicatesRemoved: 'duplicates removed',
      removeRecipient: 'Remove recipient',
      body: 'Message body',
      bodyPlaceholder: 'Write a message for every recipient.',
      review: 'Review recipients',
      signatureSelected: 'Signature: {{name}}',
      accountRequired: 'Select an account and a sender address.',
      recipientRequired: 'Add at least one valid recipient.',
      invalidRecipient: 'Remove or correct invalid recipient addresses first.',
      tooManyRecipients: 'Bulk sending supports at most 100 recipients.',
      contentRequired: 'Add a subject and message body first.',
      templateConfirm:
        'This replaces the existing subject and message body. Continue?',
      reviewTitle: 'Review bulk send',
      attachments: 'Attachments',
      sendNow: 'Send now',
      back: 'Back to edit',
      confirm: 'Confirm and send',
      sending: 'Submitting…',
      resultsTitle: 'Delivery results',
      recipient: 'Recipient',
    },
    sendPageTitle: 'Send mail',
    sendCategory: 'Operations',
    sendPageDescription:
      'Exercise the mail sending API against a connected account and its primary address.',
    account: 'Account',
    send: {
      title: 'Send a message',
      description:
        'Each submission receives a fresh idempotency key and runs through the Mail send operation.',
      to: 'To',
      toPlaceholder: 'alice@example.com, bob@example.com',
      from: 'From address',
      noSenders: 'No sender addresses available',
      subject: 'Subject',
      subjectPlaceholder: 'NocoBase mail test',
      body: 'Plain-text body',
      bodyPlaceholder:
        'This message was sent from the NocoBase Mail development page.',
      sending: 'Submitting…',
      submit: 'Submit message',
      accepted: 'Submission',
      templateConfirm:
        'This replaces the existing subject and message body. Continue?',
    },
    sync: {
      title: 'Synchronize mailbox',
      description:
        'Use bounded initial sync for a new account. Use incremental sync after a baseline cursor exists.',
      mode: 'Mode',
      initial: 'Initial',
      incremental: 'Incremental',
      receivedAfter: 'Import messages received after',
      start: 'Start sync',
      run: 'Sync run',
    },
    messages: {
      title: 'Synchronized messages',
      empty: 'No local messages are available. Run a synchronization first.',
      noSubject: '(no subject)',
      unknownSender: 'Unknown sender',
    },
  },
  capabilities: {
    receive: 'Receive',
    send: 'Send',
    incrementalSync: 'Incremental sync',
    pushNotifications: 'Push notifications',
    folders: 'Folders',
    labels: 'Provider labels',
    drafts: 'Drafts',
    moveMessage: 'Move messages',
    aliases: 'Aliases',
    downloadOriginal: 'Download original',
  },
  status: {
    account: {
      connecting: 'Connecting',
      active: 'Active',
      reauthorizationRequired: 'Reauthorization required',
      suspended: 'Deactivated',
      revoked: 'Revoked',
      removalFailed: 'Removal failed; retrying automatically',
      removing: 'Removing',
    },
    sync: {
      partial: 'Partially completed',
      pending: 'Pending',
      running: 'Running',
      completed: 'Completed',
      failed: 'Failed',
      cancelled: 'Cancelled',
    },
    syncPhase: {
      preparing: 'Preparing',
      history: 'Syncing history',
      catchUp: 'Catching up',
      incremental: 'Incremental sync',
      completed: 'Completed',
    },
    submission: {
      partial: 'Partially accepted by provider',
      cancelled: 'Cancelled',

      pending: 'Pending',
      submitting: 'Submitting',
      accepted: 'Accepted by provider',
      failed: 'Failed',
      unknown: 'Unknown',
    },
  },
  errors: {
    messageNotFound: 'Mail message was not found.',
    requestFailed: 'Mail request failed.',
    authorizationFailed: 'Could not start mail authorization.',
    syncFailed: 'Could not start mailbox synchronization.',
    sendFailed: 'Could not submit the message.',
    gmailRateLimitExceeded:
      'Gmail is temporarily limiting requests for this mailbox. Wait before retrying; reconnecting will not help.',
    gmailUserRateLimitExceeded:
      "This mailbox has reached Gmail's per-user request limit. Wait before retrying; reconnecting will not resolve the limit.",
    gmailDailyLimitExceeded:
      'The Gmail API daily quota has been reached. Wait for the quota to reset or ask your Google Workspace administrator to review the project quota.',
    gmailDomainPolicy:
      'Your Google Workspace administrator is blocking this Gmail operation. Ask them to review the domain policy for this app.',
    gmailInsufficientPermissions:
      'This Google account has not granted the required Gmail permissions. Reconnect it and approve the requested access.',
    gmailAuthError:
      'Google rejected the mailbox credentials. Reconnect the Google account and try again.',
    gmailApiNotEnabled:
      'The Gmail API is not enabled for this Google project. Ask the app administrator to enable it.',
    authentication:
      'The mail account authorization is invalid or expired. Reconnect the account and try again.',
    configuration:
      'The mail provider configuration is incomplete or invalid. Ask the mail administrator to check the account settings.',
    recipient:
      'The mail provider rejected one or more recipients. Check the addresses and recipient policy.',
    content:
      'The provider rejected the message content. Check the message size, format, and attachments.',
    rateLimit:
      'The mail provider is temporarily limiting requests. Wait before retrying; reconnecting will not resolve the limit.',
    network:
      'The mail service could not be reached. Check the network connection and retry.',
    timeout:
      'The mail service did not respond in time. Check the mailbox state before retrying.',
    provider:
      'The mail provider rejected the operation. Check the provider settings and the error code below.',
    unknown:
      'The mail operation failed for an unexpected reason. Share the error code below with the mail administrator.',
  },
  configForms: {
    section: {
      title: 'Mailboxes',
      description:
        'Mail Providers members connect their mailboxes through, and how mail is synchronized',
      providers: 'Mail Providers',
    },
    callback: {
      title: 'OAuth redirect URL',
      description:
        'Register this URL with Google Cloud Console or Microsoft Entra ID before you add a Gmail or Microsoft 365 Provider.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail or Google Workspace, through Google OAuth',
        hint: 'Create an OAuth client of type Web application in Google Cloud Console and add the OAuth redirect URL shown above the Providers to its Authorized redirect URIs. Then copy its client ID and client secret here.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online, through Microsoft Entra ID',
        hint: 'Register an application in Microsoft Entra ID, add the OAuth redirect URL shown above the Providers as a Web redirect URI, create a client secret, then copy the application (client) ID and the secret here.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Any mail service with IMAP and SMTP, such as a company mail server',
        hint: 'Only the server addresses are stored here, so no secret is needed. Members enter their own address and password or app password when they connect a mailbox.',
      },
    },
    fields: {
      enabled: {
        title: 'Enabled',
        description: 'Members can connect new mailboxes through this Provider.',
      },
      clientId: {
        title: 'Client ID',
      },
      clientSecret: {
        title: 'Client secret',
        description:
          'Stored encrypted. When editing, leave it empty to keep the current secret.',
      },
      scopes: {
        title: 'Scopes',
        description: 'OAuth scopes to request instead of the defaults.',
      },
      pushTopicName: {
        title: 'Pub/Sub topic',
        description:
          'The Google Cloud Pub/Sub topic for real-time sync, such as projects/<project>/topics/<topic>. Also set the push webhook URL.',
      },
      tenant: {
        title: 'Tenant',
        description: 'common, organizations, or your directory (tenant) ID.',
      },
      imapHost: {
        title: 'IMAP host',
      },
      imapPort: {
        title: 'IMAP port',
      },
      imapSecure: {
        title: 'IMAP over TLS',
        description: 'Connect with TLS from the start, usually on port 993.',
      },
      smtpHost: {
        title: 'SMTP host',
      },
      smtpPort: {
        title: 'SMTP port',
      },
      smtpSecure: {
        title: 'SMTP over TLS',
        description: 'Connect with TLS from the start, usually on port 465.',
      },
      sentCopyMode: {
        title: 'Sent copy',
        description:
          'server: the mail server keeps sent mail. client: the application saves a copy to the Sent folder, for servers that do not.',
      },
      automaticSyncIntervalMs: {
        title: 'Automatic sync interval (ms)',
        description:
          'How often connected mailboxes are synchronized; at least 60000.',
      },
      syncBatchSize: {
        title: 'Messages per sync batch',
        description: 'From 1 to 200.',
      },
      logRetentionDays: {
        title: 'Log retention (days)',
        description:
          'How long finished sync runs and sends are kept; 0 keeps them forever.',
      },
      oauthCallbackUrl: {
        title: 'OAuth redirect URL path',
        description:
          'Where Google and Microsoft return after authorization. Set it in config.yml or with MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Page after authorization',
        description: 'Where members land after connecting a mailbox.',
      },
      pushEnabled: {
        title: 'Push enabled',
        description:
          'Turns instant new mail on or off. It also needs the push webhook URL and secret.',
      },
      pushWebhookUrl: {
        title: 'Push webhook URL',
        description:
          'The public URL Gmail push notifications are delivered to.',
      },
      pushWebhookSecret: {
        title: 'Push webhook secret',
        description:
          'Proves that push notifications come from your Pub/Sub subscription.',
      },
      jobs: {
        title: 'Jobs configuration',
        description:
          'The jobs configuration synchronization and scheduled sends run on; empty follows jobs.default.',
      },
    },
  },
};

const enUS: typeof ownEnUS & typeof pagesEnUS = { ...ownEnUS, ...pagesEnUS };

export type MailResource = LocaleResource<typeof enUS>;

export default enUS;
