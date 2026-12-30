import type {
  MailAccount,
  MailAddress,
  MailComposeInput,
  MailFolder,
  MailFolderChoices,
  MailIdentity,
  MailInitialSyncPolicy,
  MailLabel,
  MailLabelColor,
  MailListConversationMessagesInput,
  MailListMessagesInput,
  MailMessageFilter,
  MailMessage,
  MailMessageSummary,
  MailManagedLogFilter,
  MailOutboundAttachment,
  MailPage,
  MailProviderError,
  MailProviderIdentity,
  MailSignature,
  MailSubmission,
  MailSyncCursor,
  MailSyncMode,
  MailSyncPhase,
  MailSyncRun,
  MailSyncRunStatus,
  MailTemplate,
} from '../../shared/mail.js';
import type { MailMessageListRow } from '../../shared/message-rows.js';
import type {
  MailProviderFolderRemoval,
  MailProviderPushSubscription,
  MailPushSubscriptionMaintenanceLease,
  NormalizedMailFolder,
  NormalizedMailMessage,
} from './provider.js';

export interface MailAuthorizationTransaction {
  readonly stateHash: string;
  readonly userId: string;
  readonly provider: MailProviderIdentity;
  readonly redirectUri: string;
  readonly verifierCredentialReference: string;
  readonly scopes: readonly string[];
  readonly initialSyncReceivedAfter?: string | null;
  /** The folder selection to give the connected account; absent synchronizes every folder. */
  readonly syncFolderIds?: readonly string[];
  /** SHA-256 hash of the browser binding token; states created before the binding existed have none and never complete. */
  readonly browserBindingHash?: string | null;
  readonly expiresAt: string;
}

/** What the callback request must prove before an authorization state is consumed. */
export interface MailAuthorizationBinding {
  /** The browser binding token the callback request presented. */
  readonly browserBinding: string;
  /** The user signed in on the callback request, if any. */
  readonly sessionUserId?: string;
}

export interface MailSyncBatch {
  readonly accountId: string;
  readonly folders: readonly NormalizedMailFolder[];
  readonly messages: readonly NormalizedMailMessage[];
  readonly removedFromFolders?: readonly MailProviderFolderRemoval[];
  readonly deletedProviderMessageIds: readonly string[];
  readonly previousCursor?: MailSyncCursor;
  readonly nextCursor: MailSyncCursor;
}

export interface MailSyncStepCommit {
  readonly historyComplete?: boolean;
  readonly restart?: boolean;
  readonly historyPage?: boolean;
  readonly receivedAfter?: string;
  readonly run: MailSyncRun;
  readonly folders?: readonly NormalizedMailFolder[];
  readonly completeProviderFolderIds?: readonly string[];
  readonly messages: readonly NormalizedMailMessage[];
  readonly removedFromFolders?: readonly MailProviderFolderRemoval[];
  readonly deletedProviderMessageIds?: readonly string[];
  /**
   * Messages the Provider reported in no selected folder. They are deleted locally unless a schedule, a local draft or
   * a pending IMAP move protects them.
   */
  readonly outOfScopeProviderMessageIds?: readonly string[];
  /**
   * The run's folder selection, given with the complete folder list: local folder links, IMAP copies and messages
   * outside it are deleted, with the same protections.
   */
  readonly pruneToFolderIds?: readonly string[];
  readonly phase: MailSyncPhase;
  readonly status: MailSyncRunStatus;
  readonly historyCursor?: string;
  readonly folderCursor?: string;
  readonly baselineCursor?: MailSyncCursor;
  readonly changeCursor?: MailSyncCursor;
  readonly createNextTask: boolean;
}

export type MailOutboxStatus = 'pending' | 'publishing' | 'published' | 'dead';

export interface MailSyncMailboxTaskPayload {
  readonly version: 1;
  readonly syncRunId: string;
  readonly expectedRevision: number;
  readonly expectedPhase: MailSyncPhase;
}

export interface MailScheduledSendTaskPayload {
  readonly retry?: number;
  readonly eventId?: string;
  readonly version: 1;
  readonly submissionId: string;
}

export interface MailRequestSyncPayload {
  readonly version: 1;
  readonly accountId: string;
}

interface MailOutboxRecordBase {
  readonly id: string;
  readonly aggregateId: string;
  readonly deduplicationKey: string;
  readonly status: MailOutboxStatus;
  readonly attempts: number;
  readonly availableAt: string;
  readonly leaseToken?: string;
  readonly leaseExpiresAt?: string;
  readonly createdAt: string;
  readonly publishedAt?: string;
}

export type MailOutboxRecord = MailOutboxRecordBase &
  (
    | {
        readonly type: 'syncMailbox';
        readonly payload: MailSyncMailboxTaskPayload;
      }
    | {
        readonly type: 'sendScheduledMail';
        readonly payload: MailScheduledSendTaskPayload;
      }
    | {
        readonly type: 'requestMailboxSync';
        readonly payload: MailRequestSyncPayload;
      }
  );

export interface MailCreateSyncRunInput {
  readonly id: string;
  readonly accountId: string;
  readonly requestedBy: string;
  readonly mode: MailSyncMode;
  readonly policy: MailInitialSyncPolicy;
}

export interface MailProviderAccountCount {
  readonly providerType: string;
  readonly providerName: string;
  readonly status: string;
  readonly count: number;
}

export interface MailStoredSubmission extends MailSubmission {
  readonly text?: string;
  readonly html?: string;
  readonly cc?: readonly import('../../shared/mail.js').MailAddress[];
  readonly bcc?: readonly import('../../shared/mail.js').MailAddress[];
  readonly attachmentIds?: readonly string[];
  readonly attachmentContentIds?: Readonly<Record<string, string>>;
  readonly recipients?: readonly MailAddress[];
  readonly subject?: string;
  readonly bulk?: boolean;
  readonly batchId?: string;
  readonly hasComposeInput?: boolean;
  readonly requestFingerprint: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MailScheduledSubmission {
  readonly actorId: string;
  readonly input: MailComposeInput;
  readonly submission: MailStoredSubmission;
}

export interface MailAccountRemoval {
  readonly accountId: string;
  readonly leaseToken: string;
}

export interface MailStore {
  claimAccountRemoval(): Promise<MailAccountRemoval | undefined>;
  renewAccountRemoval(task: MailAccountRemoval): Promise<boolean>;
  deleteAccountBatch(task: MailAccountRemoval): Promise<boolean>;
  releaseAccountRemoval(
    task: MailAccountRemoval,
    failed: boolean,
  ): Promise<void>;
  finishAccountRemoval(task: MailAccountRemoval): Promise<boolean>;
  createAuthorizationTransaction(
    transaction: MailAuthorizationTransaction,
  ): Promise<void>;
  /**
   * Consumes an unexpired state only when the binding matches: the browser binding token hashes to the stored hash
   * (compared in constant time) and any session user is the user who started it. A mismatch leaves the state as it is.
   */
  consumeAuthorizationTransaction(
    stateHash: string,
    now: string,
    binding: MailAuthorizationBinding,
  ): Promise<MailAuthorizationTransaction | undefined>;
  deleteExpiredAuthorizationTransactions?(now: string): Promise<number>;
  getAccount(accountId: string): Promise<MailAccount | undefined>;
  findAccountByProviderIdentity(
    provider: MailProviderIdentity,
    address: string,
    authorizationSubject?: string,
  ): Promise<MailAccount | undefined>;
  listAccounts(userId: string): Promise<readonly MailAccount[]>;
  listAllAccounts(): Promise<readonly MailAccount[]>;
  updateAccountStatus(
    accountId: string,
    status: 'active' | 'suspended',
  ): Promise<void>;
  saveAccount(account: MailAccount): Promise<MailAccount>;
  /** Save an active account's folder selection; `undefined` synchronizes every folder. False when it is not active. */
  updateAccountSyncFolders(
    accountId: string,
    syncFolderIds: readonly string[] | undefined,
  ): Promise<boolean>;
  /** Count the local messages a folder selection would delete, with the protections the deletion applies. */
  countMessagesOutsideSyncFolders(
    accountId: string,
    syncFolderIds: readonly string[],
  ): Promise<number>;
  markAccountRemoving(accountId: string, userId: string): Promise<boolean>;
  markAccountReauthorizationRequired(accountId: string): Promise<boolean>;
  getPushSubscription(
    accountId: string,
  ): Promise<MailProviderPushSubscription | undefined>;
  findPushSubscription(
    provider: MailProviderIdentity,
    providerSubscriptionId: string,
  ): Promise<MailProviderPushSubscription | undefined>;
  findActiveAccountsForPush(
    provider: MailProviderIdentity,
    providerSubscriptionIds: readonly string[],
    accountAddresses: readonly string[],
  ): Promise<readonly MailAccount[]>;
  savePushSubscription(
    subscription: MailProviderPushSubscription,
    leaseToken?: string,
  ): Promise<boolean>;
  deletePushSubscription(accountId: string): Promise<boolean>;
  claimPushSubscriptionMaintenance(
    account: MailAccount,
    leaseToken: string,
    now: string,
    leaseExpiresAt: string,
  ): Promise<MailPushSubscriptionMaintenanceLease | undefined>;
  releasePushSubscriptionMaintenance(
    accountId: string,
    leaseToken: string,
  ): Promise<void>;
  renewPushSubscriptionMaintenance(
    accountId: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean>;
  markPushSubscriptionReplacementNeeded(
    accountId: string,
    leaseToken: string,
    updatedAt: string,
  ): Promise<boolean>;
  saveAuthorizedAccount(
    account: MailAccount,
    identities: readonly MailIdentity[],
    signatures?: readonly MailSignature[],
    replacingAccount?: boolean,
  ): Promise<void>;
  listIdentities(accountId: string): Promise<readonly MailIdentity[]>;
  replaceIdentities(
    accountId: string,
    identities: readonly MailIdentity[],
  ): Promise<void>;
  getIdentity(identityId: string): Promise<MailIdentity | undefined>;
  updateIdentity(
    identityId: string,
    patch: Pick<MailIdentity, 'displayName'>,
  ): Promise<MailIdentity | undefined>;
  listSignatures(accountId: string): Promise<readonly MailSignature[]>;
  getSignature(signatureId: string): Promise<MailSignature | undefined>;
  saveSignature(signature: MailSignature): Promise<MailSignature>;
  deleteSignature(accountId: string, signatureId: string): Promise<boolean>;
  listFolders(accountId: string): Promise<readonly MailFolder[]>;
  listImapProviderMessageIds?(accountId: string): Promise<readonly string[]>;
  listLabels(ownerId: string): Promise<readonly MailLabel[]>;
  createLabel(
    ownerId: string,
    name: string,
    color: MailLabelColor,
  ): Promise<MailLabel>;
  updateLabel(
    ownerId: string,
    labelId: string,
    patch: Pick<MailLabel, 'name' | 'color'>,
  ): Promise<MailLabel | undefined>;
  deleteLabel(ownerId: string, labelId: string): Promise<boolean>;
  saveFolder(
    accountId: string,
    folder: NormalizedMailFolder,
  ): Promise<MailFolder>;
  commitSyncBatch(batch: MailSyncBatch): Promise<void>;
  saveMessageContent(
    accountId: string,
    messageId: string,
    message: NormalizedMailMessage,
  ): Promise<MailMessage>;
  localizeDraft(accountId: string, messageId: string): Promise<MailMessage>;
  closeDraft(
    accountId: string,
    messageId?: string,
    draftKey?: string,
  ): Promise<void>;
  saveMessage(
    accountId: string,
    message: NormalizedMailMessage,
  ): Promise<MailMessage>;
  createOutboundAttachment(attachment: MailOutboundAttachment): Promise<void>;
  getOutboundAttachment(
    userId: string,
    attachmentId: string,
  ): Promise<MailOutboundAttachment | undefined>;
  extendOutboundAttachments(
    userId: string,
    attachmentIds: readonly string[],
    expiresAt: string,
  ): Promise<void>;
  listExpiredOutboundAttachments(
    now: string,
    limit: number,
    after?: Pick<MailOutboundAttachment, 'expiresAt' | 'id'>,
  ): Promise<readonly MailOutboundAttachment[]>;
  deleteOutboundAttachment(
    attachmentId: string,
    now: string,
    remove: () => Promise<void>,
  ): Promise<boolean>;
  listTemplates(ownerId: string): Promise<readonly MailTemplate[]>;
  saveTemplate(template: MailTemplate): Promise<MailTemplate>;
  deleteTemplate(ownerId: string, templateId: string): Promise<boolean>;
  listMessages(
    userId: string,
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageSummary>>;
  /** How many messages `listMessages` lists over all pages. */
  countMessages(userId: string, input: MailMessageFilter): Promise<number>;
  listAllMessages(
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageSummary>>;
  /** The caller's list rows, one per conversation or message outside one, paged and counted by row. */
  listConversations(
    userId: string,
    input: MailListMessagesInput,
  ): Promise<MailPage<MailMessageListRow>>;
  getMessage(
    userId: string,
    accountId: string,
    messageId: string,
  ): Promise<MailMessage | undefined>;
  getMessageForAccount(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage | undefined>;
  listConversationMessages(
    userId: string,
    accountId: string,
    conversationId: string,
    input?: MailListConversationMessagesInput,
  ): Promise<MailPage<MailMessage>>;
  updateMessageState(
    accountId: string,
    messageId: string,
    state: {
      readonly read?: boolean;
      readonly starred?: boolean;
      readonly note?: string | null;
      readonly todo?: boolean;
    },
  ): Promise<MailMessage | undefined>;
  updateMessageLabels(
    accountId: string,
    messageId: string,
    addLabelIds: readonly string[],
    removeLabelIds: readonly string[],
  ): Promise<MailMessage | undefined>;
  countUnreadMessages(userId: string): Promise<number>;
  moveMessage(
    accountId: string,
    messageId: string,
    providerMessageId: string,
    providerFolderId: string,
  ): Promise<MailMessage | undefined>;
  deleteMessage(
    accountId: string,
    messageId: string,
    expectedUpdatedAt?: string,
    acceptedSubmissionId?: string,
  ): Promise<boolean>;
  getSyncCursor(accountId: string): Promise<MailSyncCursor | undefined>;
  getLastSyncedAt?(accountId: string): Promise<string | undefined>;
  clearSyncCursor(accountId: string): Promise<void>;
  markPushSyncPending(accountId: string, requestToken: string): Promise<void>;
  markPushSyncPendingBatch(
    accountIds: readonly string[],
    requestToken: string,
  ): Promise<void>;
  clearPushSyncPending(accountId: string, requestToken: string): Promise<void>;
  createSyncRun(input: MailCreateSyncRunInput): Promise<MailSyncRun>;
  /**
   * Save an active account's folder selection, cancel its active runs and queue the initial run in one transaction.
   * Undefined when the account is not active.
   */
  replaceSyncFolders(
    syncFolderIds: readonly string[] | undefined,
    run: MailCreateSyncRunInput,
  ): Promise<MailSyncRun | undefined>;
  findActiveSyncRun(accountId: string): Promise<MailSyncRun | undefined>;
  /** The account's folders and whether they form a complete listing, read together. */
  getFolderCatalog(accountId: string): Promise<MailFolderChoices>;
  getSyncRun(syncRunId: string): Promise<MailSyncRun | undefined>;
  countSyncRuns(userId: string): Promise<number>;
  countSubmissions(
    userId: string,
    bulkOnly?: boolean,
    groupByBatch?: boolean,
  ): Promise<number>;
  listSyncRuns(
    userId: string,
    offset?: number,
    limit?: number,
  ): Promise<readonly MailSyncRun[]>;
  recoverSyncRuns(now: string): Promise<number>;
  /** Every user's sync runs, newest first, one page at a time. */
  /** Newest first, continuing after `pageToken`, the `nextCursor` of the previous page. */
  listAllSyncRuns(
    pageToken: string | undefined,
    limit: number,
    filter?: MailManagedLogFilter,
  ): Promise<MailPage<MailSyncRun>>;
  cancelSyncRun(syncRunId: string): Promise<MailSyncRun | undefined>;
  claimSyncRun(
    syncRunId: string,
    expectedRevision: number,
    expectedPhase: MailSyncPhase,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<MailSyncRun | undefined>;
  renewSyncRunLease(
    syncRunId: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean>;
  commitSyncStep(input: MailSyncStepCommit): Promise<MailSyncRun>;
  failSyncRun(run: MailSyncRun, error: MailProviderError): Promise<MailSyncRun>;
  releaseSyncRun(
    run: MailSyncRun,
    error: MailProviderError,
    availableAt: string,
  ): Promise<MailSyncRun>;
  getSubmissionByIdempotencyKey(
    accountId: string,
    idempotencyKey: string,
  ): Promise<MailStoredSubmission | undefined>;
  listSubmissions(
    userId: string,
    bulkOnly?: boolean,
    offset?: number,
    groupByBatch?: boolean,
    limit?: number,
  ): Promise<readonly MailStoredSubmission[]>;
  transitionSubmission(
    submissionId: string,
    action: 'retry' | 'cancel' | 'cancelDraft',
  ): Promise<MailStoredSubmission>;
  /** Every user's submissions, newest first, one page at a time. */
  /** Newest first, continuing after `pageToken`, the `nextCursor` of the previous page. */
  listAllSubmissions(
    pageToken: string | undefined,
    limit: number,
    filter?: MailManagedLogFilter,
  ): Promise<MailPage<MailStoredSubmission>>;
  /** When each account last finished a synchronization, by account id, in one query. */
  listLastSyncedAt?(): Promise<ReadonlyMap<string, string>>;
  /** How many accounts each configured Provider has in each status, for the Mail settings overview. */
  countAccountsByProvider?(): Promise<readonly MailProviderAccountCount[]>;
  createSubmission(
    submission: MailSubmission,
    idempotencyKey: string,
    requestFingerprint: string,
    actorId?: string,
    input?: MailComposeInput,
  ): Promise<MailStoredSubmission>;
  createScheduledSubmission(
    submission: MailSubmission,
    idempotencyKey: string,
    requestFingerprint: string,
    actorId: string,
    input: MailComposeInput,
    draftSnapshot?: NormalizedMailMessage,
  ): Promise<MailStoredSubmission>;
  getScheduledSubmission(
    submissionId: string,
  ): Promise<MailScheduledSubmission | undefined>;
  clearScheduledSubmission(submissionId: string): Promise<void>;
  retryScheduledSubmission(
    payload: MailScheduledSendTaskPayload,
    availableAt: string,
  ): Promise<void>;
  failScheduledSubmission(
    submissionId: string,
    error: MailProviderError,
  ): Promise<void>;
  claimSubmission(
    submissionId: string,
    leaseToken: string,
    leaseExpiresAt: string,
  ): Promise<boolean>;
  renewSubmissionLease(
    id: string,
    token: string,
    expires: string,
  ): Promise<boolean>;
  recoverExpiredSubmissions(now: string): Promise<number>;
  finishSubmission(
    submission: MailSubmission,
    leaseToken: string,
  ): Promise<MailSubmission>;
  claimOutbox(
    now: string,
    leaseToken: string,
    leaseExpiresAt: string,
    limit: number,
  ): Promise<readonly MailOutboxRecord[]>;
  markOutboxPublished(
    outboxId: string,
    leaseToken: string,
    publishedAt: string,
  ): Promise<boolean>;
  deletePublishedOutboxBefore?(before: string): Promise<number>;
  /**
   * Delete up to `limit` sync runs created before `before` that have finished (`completed`, `partial`, `failed`,
   * `cancelled`), oldest first, with their tombstones; answers how many were deleted.
   */
  deleteFinishedSyncRunsBefore?(before: string, limit: number): Promise<number>;
  /**
   * Delete up to `limit` submissions created before `before` that have finished (`accepted`, `failed`, `unknown`,
   * `cancelled`), oldest first; answers how many were deleted. Pending, scheduled and submitting ones stay.
   */
  deleteFinishedSubmissionsBefore?(
    before: string,
    limit: number,
  ): Promise<number>;
  releaseOutbox(
    outboxId: string,
    leaseToken: string,
    availableAt: string,
  ): Promise<boolean>;
}
