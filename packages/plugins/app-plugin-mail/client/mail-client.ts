import { ApiClientError, type ApiClient } from '@nocobase/app-client';
import type {
  MailAccountView,
  MailUpdatedAccountView,
  MailAuthorizationStartResult,
  MailConnectAccountInput,
  MailComposeInput,
  MailBulkComposeInput,
  MailFolder,
  MailFolderChoices,
  MailLabel,
  MailLabelColor,
  MailIdentity,
  MailSignature,
  MailSaveSignatureInput,
  MailListMessagesInput,
  MailAdminAccountView,
  MailManagedSubmissionView,
  MailManagementMessageActionInput,
  MailManagementMessageActionResult,
  MailMessage,
  MailMessageSummary,
  MailSettingsOverview,
  MailSettingsChange,
  MailSettingsProviderView,
  MailCreateSettingsProviderInput,
  MailUpdateRuntimeSettingsInput,
  MailUpdateSettingsProviderInput,
  MailTeamAccountView,
  MailUpdateMessageInput,
  MailMoveMessageInput,
  MailUpdateMessageLabelsInput,
  MailPage,
  MailOffsetPage,
  MailProviderView,
  MailStartSyncInput,
  MailSubmissionLogView,
  MailSubmissionView,
  MailSyncRunView,
  MailUpdateAccountInput,
  MailSyncFolderPreview,
  MailUpdateIdentityInput,
  MailUpdateLabelInput,
  MailOutboundAttachmentView,
  MailTemplate,
  MailSaveTemplateInput,
  MailResolveDraftConflictInput,
} from '../shared/mail.js';
import type { MailMessageListRow } from '../shared/message-rows.js';

export { mailAdminAccountStatus } from '../shared/mail.js';
export type { MailMessageListRow } from '../shared/message-rows.js';
export type {
  MailAdminAccountView,
  MailProviderServerSummary,
  MailProviderSettingsSummary,
  MailManagedSubmissionView,
  MailSettingSource,
  MailSettingValue,
  MailSettingsOverview,
  MailSettingsProviderView,
  MailSettingsConfiguration,
  MailSettingsProviderType,
  MailSettingsChange,
  MailProviderServerInput,
  MailCreateSettingsProviderInput,
  MailUpdateRuntimeSettingsInput,
  MailUpdateSettingsProviderInput,
  MailTeamAccountView,
  MailAccountStatus,
  KnownMailAccountStatus,
  MailAccountView,
  MailAddress,
  MailAuthorizationStartResult,
  MailConnectAccountInput,
  MailComposeInput,
  MailBulkComposeInput,
  MailFolder,
  MailFolderChoices,
  MailFolderType,
  KnownMailFolderType,
  MailLabel,
  MailLabelColor,
  MailIdentity,
  MailSignature,
  MailSaveSignatureInput,
  MailSaveLabelInput,
  MailInitialSyncPolicy,
  MailManagedAccountView,
  MailManagementMessageAction,
  MailManagementMessageActionInput,
  MailManagementMessageActionItemResult,
  MailManagementMessageActionResult,
  MailMessage,
  MailMessageSummary,
  MailPage,
  MailOffsetPage,
  MailProviderCapabilities,
  MailProviderErrorCategory,
  KnownMailProviderErrorCategory,
  MailProviderReasonCode,
  KnownMailProviderReasonCode,
  MailPublicError,
  MailProviderView,
  MailStartSyncInput,
  MailSubmissionStatus,
  KnownMailSubmissionStatus,
  MailSubmissionLogView,
  MailSubmissionView,
  MailSyncMode,
  MailSyncPhase,
  KnownMailSyncPhase,
  MailSyncRunStatus,
  KnownMailSyncRunStatus,
  MailSyncRunView,
  MailSyncFolderPreview,
  MailUpdateAccountInput,
  MailOutboundAttachmentView,
  MailTemplate,
  MailSaveTemplateInput,
  MailUpdateLabelInput,
  MailUpdateSignatureInput,
  MailUpdateTemplateInput,
  MailDraftConflict,
  MailDraftConflictAction,
  MailResolveDraftConflictInput,
} from '../shared/mail.js';

interface DataResponse<T> {
  readonly data: T;
}

interface ListResponse<T, M> {
  readonly data: readonly T[];
  readonly meta?: M;
}

/** `meta` of a cursor-paged feed. */
interface CursorMeta {
  readonly nextPageToken?: string;
  readonly total?: number;
  readonly latestUpdatedAt?: string;
}

/** `meta` of a page-number-paged table. */
interface PageMeta {
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

/** Page-number paging for administrative tables: `page` starts at 1 and `pageSize` is at most 100. */
export interface MailPageRequest {
  readonly page?: number;
  readonly pageSize?: number;
}

export interface MailSubmissionsRequest extends MailPageRequest {
  readonly bulkOnly?: boolean;
  readonly groupByBatch?: boolean;
}

/** Cursor paging for feeds: send back `nextCursor` of the previous page as `pageToken`. */
export interface MailCursorRequest {
  readonly pageSize?: number;
  readonly pageToken?: string;
}

export interface MailAuthorizationRequest {
  readonly type: string;
  readonly name: string;
  readonly scopes?: readonly string[];
  readonly initialSyncReceivedAfter: string;
  /** Send `[]` to choose the synchronized folders after connecting; omitted or `null` synchronizes every folder. */
  readonly syncFolderIds?: readonly [] | null;
}

export type MailConnectAccountRequest = Omit<
  MailConnectAccountInput,
  'provider'
> & {
  readonly type: string;
  readonly name: string;
};

export interface MailMessagesQuery
  extends MailCursorRequest, Pick<MailListMessagesInput, 'conversationId'> {
  readonly accountId?: string;
  readonly folderId?: string;
  readonly labelId?: string;
  /** Search text; independent of the exact participant filter. */
  readonly q?: string;
  /** Exact From/To/Cc mailbox or @domain; normalized by the server. */
  readonly participant?: string;
  readonly unread?: boolean;
  readonly starred?: boolean;
}

/** Every member's sync runs or submissions on the Mail settings page; every condition given must match. */
/** A settings log page: newest first, continuing after `pageToken`, the `nextCursor` of the page before. */
export interface MailManagedLogsRequest {
  readonly pageSize?: number;
  readonly pageToken?: string;
  readonly userId?: string;
  readonly accountId?: string;
  /** Any of these statuses. */
  readonly statuses?: readonly string[];
  /** Created at or after this RFC 3339 time. */
  readonly from?: string;
  /** Created before this RFC 3339 time. */
  readonly to?: string;
}

/** Every member's accounts on the Mail settings page; every condition given must match. */
export interface MailAdminAccountsRequest {
  readonly statuses?: readonly string[];
  /** The configured Provider name. */
  readonly provider?: string;
  readonly userId?: string;
  /** Part of the address, the display name or the owner's name. */
  readonly q?: string;
}

/** One page of the Mail settings account list. */
export interface MailAdminAccountsPageRequest extends MailAdminAccountsRequest {
  /** From 1. */
  readonly page: number;
  readonly pageSize: number;
}

/** A page of the Mail settings account list with the matching total and the count of each status. */
export interface MailAdminAccountsPage {
  readonly items: readonly MailAdminAccountView[];
  readonly total: number;
  /** Accounts matching every filter except the statuses, by status; failed removals count as `removalFailed`. */
  readonly statusCounts: Readonly<Record<string, number>>;
}

export interface MailManagedMessagesQuery extends MailPageRequest {
  /** Only this member's accounts. */
  readonly userId?: string;
  readonly accountId?: string;
  readonly folderId?: string;
  readonly q?: string;
  /** Exact From/To/Cc mailbox or @domain; normalized by the server. */
  readonly participant?: string;
  readonly unread?: boolean;
  readonly starred?: boolean;
}

export class MailClient {
  public constructor(private readonly client: ApiClient) {}

  public listProviders(): Promise<readonly MailProviderView[]> {
    return this.client
      .request<DataResponse<readonly MailProviderView[]>>({
        path: 'me/mail/providers',
      })
      .then((response) => response.data);
  }

  public listAccounts(): Promise<readonly MailAccountView[]> {
    return this.client
      .request<DataResponse<readonly MailAccountView[]>>({
        path: 'me/mail/accounts',
      })
      .then((response) => response.data);
  }

  /** Update an account; a changed folder selection answers the initial run it scheduled as `syncRun`. */
  public updateAccount(
    input: MailUpdateAccountInput,
  ): Promise<MailUpdatedAccountView> {
    const { accountId, ...json } = input;
    return this.client
      .request<DataResponse<MailUpdatedAccountView>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}`,
        method: 'PATCH',
        json,
      })
      .then((response) => response.data);
  }

  /** Count the local messages saving this folder selection with {@link updateAccount} would delete. */
  public previewSyncFolders(
    accountId: string,
    syncFolderIds: readonly string[] | null,
  ): Promise<MailSyncFolderPreview> {
    return this.post<MailSyncFolderPreview>(
      `me/mail/accounts/${encodeURIComponent(accountId)}/previewSyncFolders`,
      { syncFolderIds },
    );
  }

  /**
   * Start removing an account. The server answers 202 with the account in its `removing` state, or with no body when
   * the removal already finished.
   */
  public removeAccount(
    accountId: string,
  ): Promise<MailAccountView | undefined> {
    return this.client
      .request<DataResponse<MailAccountView> | undefined>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}`,
        method: 'DELETE',
      })
      .then((response) => response?.data);
  }

  /** Every member's accounts for the Mail settings page (`mail.admin/read`). */
  public listManagedAccounts(
    request: MailAdminAccountsRequest = {},
  ): Promise<readonly MailAdminAccountView[]> {
    return this.client
      .request<DataResponse<readonly MailAdminAccountView[]>>({
        path: 'mail/settings/accounts',
        query: {
          status: request.statuses?.length
            ? request.statuses.join(',')
            : undefined,
          provider: request.provider,
          userId: request.userId,
          q: request.q,
        },
      })
      .then((response) => response.data);
  }

  /** One page of every member's accounts for the Mail settings page (`mail.admin/read`). */
  public listManagedAccountsPage(
    request: MailAdminAccountsPageRequest,
  ): Promise<MailAdminAccountsPage> {
    return this.client
      .request<
        ListResponse<
          MailAdminAccountView,
          { total: number; statusCounts?: Record<string, number> }
        >
      >({
        path: 'mail/settings/accounts',
        query: {
          page: request.page,
          pageSize: request.pageSize,
          status: request.statuses?.length
            ? request.statuses.join(',')
            : undefined,
          provider: request.provider,
          userId: request.userId,
          q: request.q,
        },
      })
      .then((response) => ({
        items: response.data,
        total: response.meta?.total ?? response.data.length,
        statusCounts: response.meta?.statusCounts ?? {},
      }));
  }

  /** Every member's accounts for Team mail's filters (`mail.team/view`). */
  public listManagementAccounts(): Promise<readonly MailTeamAccountView[]> {
    return this.client
      .request<DataResponse<readonly MailTeamAccountView[]>>({
        path: 'mail/management/accounts',
      })
      .then((response) => response.data);
  }

  /** Providers, account totals and the runtime configuration for the Mail settings page. */
  public getSettingsOverview(): Promise<MailSettingsOverview> {
    return this.client
      .request<DataResponse<MailSettingsOverview>>({
        path: 'mail/settings/overview',
      })
      .then((response) => response.data);
  }

  /** Save a new Provider members can connect through at once; needs `mail.settings/manage`. */
  public createSettingsProvider(
    input: MailCreateSettingsProviderInput,
  ): Promise<MailSettingsProviderView & MailSettingsChange> {
    return this.post<MailSettingsProviderView & MailSettingsChange>(
      'mail/settings/providers',
      input,
    );
  }

  /** Change a Provider; needs `mail.settings/manage`. */
  public updateSettingsProvider(
    name: string,
    input: MailUpdateSettingsProviderInput,
  ): Promise<MailSettingsProviderView & MailSettingsChange> {
    return this.client
      .request<DataResponse<MailSettingsProviderView & MailSettingsChange>>({
        path: `mail/settings/providers/${encodeURIComponent(name)}`,
        method: 'PATCH',
        json: input,
      })
      .then((response) => response.data);
  }

  /** Remove a Provider saved at runtime that no account uses; needs `mail.settings/manage`. */
  public deleteSettingsProvider(name: string, revision: string): Promise<void> {
    return this.client.request<void>({
      path: `mail/settings/providers/${encodeURIComponent(name)}`,
      method: 'DELETE',
      query: { revision },
    });
  }

  /** Change the runtime settings, such as the synchronization interval or push; needs `mail.settings/manage`. */
  public updateRuntimeSettings(
    input: MailUpdateRuntimeSettingsInput,
  ): Promise<MailSettingsOverview['runtime'] & MailSettingsChange> {
    return this.client
      .request<
        DataResponse<MailSettingsOverview['runtime'] & MailSettingsChange>
      >({
        path: 'mail/settings/runtime',
        method: 'PATCH',
        json: input,
      })
      .then((response) => response.data);
  }

  public listManagedFolders(accountId: string): Promise<readonly MailFolder[]> {
    return this.client
      .request<DataResponse<readonly MailFolder[]>>({
        path: `mail/management/accounts/${encodeURIComponent(accountId)}/folders`,
      })
      .then((response) => response.data);
  }

  /** Every member's sync runs, for administrators, paged by `pageToken`. */
  public listManagedSyncRunsPage(
    request: MailManagedLogsRequest = {},
  ): Promise<MailPage<MailSyncRunView>> {
    return this.client
      .request<ListResponse<MailSyncRunView, CursorMeta>>({
        path: 'mail/settings/syncRuns',
        query: managedLogsQuery(request),
      })
      .then(toCursorPage);
  }

  /** Every member's submissions, for administrators, without their content. */
  public listManagedSubmissionsPage(
    request: MailManagedLogsRequest = {},
  ): Promise<MailPage<MailManagedSubmissionView>> {
    return this.client
      .request<ListResponse<MailManagedSubmissionView, CursorMeta>>({
        path: 'mail/settings/submissions',
        query: managedLogsQuery(request),
      })
      .then(toCursorPage);
  }

  /** Retry any member's run; needs `mail.admin/manage`. */
  public retryManagedSyncRun(syncRunId: string): Promise<MailSyncRunView> {
    return this.post<MailSyncRunView>(
      `mail/settings/syncRuns/${encodeURIComponent(syncRunId)}/retry`,
      {},
    );
  }

  /** Cancel any member's run; needs `mail.admin/manage`. */
  public cancelManagedSyncRun(syncRunId: string): Promise<MailSyncRunView> {
    return this.post<MailSyncRunView>(
      `mail/settings/syncRuns/${encodeURIComponent(syncRunId)}/cancel`,
      {},
    );
  }

  /** Retry any member's submission; needs `mail.admin/manage`. */
  public retryManagedSubmission(
    submissionId: string,
  ): Promise<MailManagedSubmissionView> {
    return this.post<MailManagedSubmissionView>(
      `mail/settings/submissions/${encodeURIComponent(submissionId)}/retry`,
      {},
    );
  }

  /** Cancel any member's submission; needs `mail.admin/manage`. */
  public cancelManagedSubmission(
    submissionId: string,
  ): Promise<MailManagedSubmissionView> {
    return this.post<MailManagedSubmissionView>(
      `mail/settings/submissions/${encodeURIComponent(submissionId)}/cancel`,
      {},
    );
  }

  public getUnreadCount(): Promise<number> {
    return this.client
      .request<DataResponse<number>>({ path: 'mail/messages/countUnread' })
      .then((response) => response.data);
  }

  public startAuthorization(
    input: MailAuthorizationRequest,
  ): Promise<MailAuthorizationStartResult> {
    return this.post<MailAuthorizationStartResult>(
      'me/mail/authorizations',
      input,
    );
  }

  public connectAccount(
    input: MailConnectAccountRequest,
  ): Promise<MailAccountView> {
    const { type, name, ...json } = input;
    return this.post<MailAccountView>('me/mail/accounts/connect', {
      type,
      name,
      ...json,
    });
  }

  public listIdentities(accountId: string): Promise<readonly MailIdentity[]> {
    return this.client
      .request<DataResponse<readonly MailIdentity[]>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/identities`,
      })
      .then((response) => response.data);
  }

  public updateIdentity(input: MailUpdateIdentityInput): Promise<MailIdentity> {
    const { accountId, identityId, ...json } = input;
    return this.client
      .request<DataResponse<MailIdentity>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/identities/${encodeURIComponent(identityId)}`,
        method: 'PATCH',
        json,
      })
      .then((response) => response.data);
  }

  public listSignatures(accountId: string): Promise<readonly MailSignature[]> {
    return this.client
      .request<DataResponse<readonly MailSignature[]>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/signatures`,
      })
      .then((response) => response.data);
  }

  public saveSignature(input: MailSaveSignatureInput): Promise<MailSignature> {
    const { id, accountId, ...json } = input;
    return this.client
      .request<DataResponse<MailSignature>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/signatures${id ? `/${encodeURIComponent(id)}` : ''}`,
        method: id ? 'PATCH' : 'POST',
        json,
      })
      .then((response) => response.data);
  }

  public deleteSignature(
    accountId: string,
    signatureId: string,
  ): Promise<void> {
    return this.client.request<void>({
      path: `me/mail/accounts/${encodeURIComponent(accountId)}/signatures/${encodeURIComponent(signatureId)}`,
      method: 'DELETE',
    });
  }

  /**
   * The account's synchronized folders. `includeUnsynced` also lists the folders it does not synchronize, each with
   * `synced`, for choosing the synchronized folders.
   */
  public listFolders(
    accountId: string,
    options: { readonly includeUnsynced?: boolean } = {},
  ): Promise<readonly MailFolder[]> {
    return this.client
      .request<DataResponse<readonly MailFolder[]>>({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/folders`,
        ...(options.includeUnsynced
          ? { query: { includeUnsynced: 'true' } }
          : {}),
      })
      .then((response) => response.data);
  }

  /**
   * Every folder of the account for choosing its synchronized folders, each with `synced`. `complete` is false until a
   * synchronization run has read the whole folder list; a selection waits for it. `failed` means that listing stopped
   * and has to be started again with {@link startSync}. `initialSyncCompleted` tells whether a sync that keeps the
   * selection runs incrementally.
   */
  public listFolderChoices(accountId: string): Promise<MailFolderChoices> {
    return this.client
      .request<
        ListResponse<
          MailFolder,
          {
            readonly total: number;
            readonly complete?: boolean;
            readonly failed?: boolean;
            readonly initialSyncCompleted?: boolean;
          }
        >
      >({
        path: `me/mail/accounts/${encodeURIComponent(accountId)}/folders`,
        query: { includeUnsynced: 'true' },
      })
      .then((response) => ({
        folders: response.data,
        complete: response.meta?.complete !== false,
        failed: response.meta?.failed === true,
        initialSyncCompleted: response.meta?.initialSyncCompleted === true,
      }));
  }

  public listLabels(): Promise<readonly MailLabel[]> {
    return this.client
      .request<DataResponse<readonly MailLabel[]>>({
        path: 'me/mail/labels',
      })
      .then((response) => response.data);
  }

  public createLabel(name: string, color?: MailLabelColor): Promise<MailLabel> {
    return this.post<MailLabel>('me/mail/labels', { name, color });
  }

  public updateLabel(input: MailUpdateLabelInput): Promise<MailLabel> {
    const { id, ...json } = input;
    return this.client
      .request<DataResponse<MailLabel>>({
        path: `me/mail/labels/${encodeURIComponent(id)}`,
        method: 'PATCH',
        json,
      })
      .then((response) => response.data);
  }

  public deleteLabel(labelId: string): Promise<void> {
    return this.client.request<void>({
      path: `me/mail/labels/${encodeURIComponent(labelId)}`,
      method: 'DELETE',
    });
  }

  public startSync(input: MailStartSyncInput): Promise<MailSyncRunView> {
    const { accountId, ...body } = input;
    return this.post<MailSyncRunView>(
      `me/mail/accounts/${encodeURIComponent(accountId)}/sync`,
      body,
    );
  }

  public getSyncRun(syncRunId: string): Promise<MailSyncRunView> {
    return this.client
      .request<DataResponse<MailSyncRunView>>({
        path: `me/mail/syncRuns/${encodeURIComponent(syncRunId)}`,
      })
      .then((response) => response.data);
  }

  public listSyncRunsPage(
    request: MailPageRequest = {},
  ): Promise<MailOffsetPage<MailSyncRunView>> {
    return this.client
      .request<ListResponse<MailSyncRunView, PageMeta>>({
        path: 'mail/syncRuns',
        query: { page: request.page, pageSize: request.pageSize },
      })
      .then(toOffsetPage);
  }

  public listSubmissionsPage(
    request: MailSubmissionsRequest = {},
  ): Promise<MailOffsetPage<MailSubmissionLogView>> {
    return this.client
      .request<ListResponse<MailSubmissionLogView, PageMeta>>({
        path: 'mail/submissions',
        query: {
          bulkOnly: request.bulkOnly,
          groupByBatch: request.groupByBatch,
          page: request.page,
          pageSize: request.pageSize,
        },
      })
      .then(toOffsetPage);
  }

  public retrySyncRun(syncRunId: string): Promise<MailSyncRunView> {
    return this.post<MailSyncRunView>(
      `mail/syncRuns/${encodeURIComponent(syncRunId)}/retry`,
      {},
    );
  }

  public cancelSyncRun(syncRunId: string): Promise<MailSyncRunView> {
    return this.post<MailSyncRunView>(
      `mail/syncRuns/${encodeURIComponent(syncRunId)}/cancel`,
      {},
    );
  }

  public retrySubmission(submissionId: string): Promise<MailSubmissionLogView> {
    return this.post<MailSubmissionLogView>(
      `mail/submissions/${encodeURIComponent(submissionId)}/retry`,
      {},
    );
  }

  public cancelSubmission(
    submissionId: string,
  ): Promise<MailSubmissionLogView> {
    return this.post<MailSubmissionLogView>(
      `mail/submissions/${encodeURIComponent(submissionId)}/cancel`,
      {},
    );
  }

  public listMessages(
    input: MailMessagesQuery = {},
  ): Promise<MailPage<MailMessageSummary>> {
    return this.client
      .request<ListResponse<MailMessageSummary, CursorMeta>>({
        path: 'mail/messages',
        query: { ...input },
      })
      .then(toCursorPage);
  }

  /** The list's rows, one per conversation or message outside one, paged and counted by row. */
  public listConversations(
    input: MailMessagesQuery = {},
  ): Promise<MailPage<MailMessageListRow>> {
    return this.client
      .request<ListResponse<MailMessageListRow, CursorMeta>>({
        path: 'mail/conversations',
        query: { ...input },
      })
      .then(toCursorPage);
  }

  /** How many messages match the filters. */
  public countMessages(
    input: Omit<MailMessagesQuery, 'pageSize' | 'pageToken'> = {},
  ): Promise<number> {
    return this.client
      .request<DataResponse<number>>({
        path: 'mail/messages/count',
        query: { ...input },
      })
      .then((response) => response.data);
  }

  public listManagedMessages(
    input: MailManagedMessagesQuery = {},
  ): Promise<MailOffsetPage<MailMessageSummary>> {
    return this.client
      .request<ListResponse<MailMessageSummary, PageMeta>>({
        path: 'mail/management/messages',
        query: { ...input },
      })
      .then(toOffsetPage);
  }

  public manageMessages(
    input: MailManagementMessageActionInput,
  ): Promise<MailManagementMessageActionResult> {
    return this.post<MailManagementMessageActionResult>(
      'mail/management/messages/batchApply',
      input,
    );
  }

  public getManagedMessage(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage> {
    return this.client
      .request<DataResponse<MailMessage>>({
        path: `mail/management/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}`,
      })
      .then((response) => response.data);
  }

  public downloadManagedAttachment(
    accountId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<ReadableStream<Uint8Array>> {
    return this.client.stream({
      path: `mail/management/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
    });
  }

  public retryMessageContent(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage> {
    return this.post<MailMessage>(
      `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/retryContent`,
      {},
    );
  }

  public getMessage(
    accountId: string,
    messageId: string,
  ): Promise<MailMessage> {
    return this.client
      .request<DataResponse<MailMessage>>({
        path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}`,
      })
      .then((response) => response.data);
  }

  public downloadOriginalMessage(
    accountId: string,
    messageId: string,
    signal?: AbortSignal,
  ): Promise<ReadableStream<Uint8Array>> {
    return this.client.stream({
      path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/original`,
      signal,
    });
  }

  public downloadAttachment(
    accountId: string,
    messageId: string,
    attachmentId: string,
  ): Promise<ReadableStream<Uint8Array>> {
    return this.client.stream({
      path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
    });
  }

  public listConversationMessages(
    accountId: string,
    conversationId: string,
    input: MailCursorRequest = {},
  ): Promise<MailPage<MailMessage>> {
    return this.client
      .request<ListResponse<MailMessage, CursorMeta>>({
        path: `mail/accounts/${encodeURIComponent(accountId)}/conversations/${encodeURIComponent(conversationId)}/messages`,
        query: { ...input },
      })
      .then(toCursorPage);
  }

  public sendMessage(input: MailComposeInput): Promise<MailSubmissionView> {
    return this.post<MailSubmissionView>('mail/messages/send', input);
  }

  public sendBulk(
    input: MailBulkComposeInput,
  ): Promise<readonly MailSubmissionView[]> {
    return this.post<readonly MailSubmissionView[]>(
      'mail/messages/sendBulk',
      input,
    );
  }

  public uploadAttachment(file: File): Promise<MailOutboundAttachmentView> {
    const body = new FormData();
    body.append('file', file);
    return this.client
      .request<DataResponse<MailOutboundAttachmentView>>({
        path: 'mail/attachments',
        method: 'POST',
        body,
      })
      .then((response) => response.data);
  }

  public listTemplates(): Promise<readonly MailTemplate[]> {
    return this.client
      .request<DataResponse<readonly MailTemplate[]>>({
        path: 'me/mail/templates',
      })
      .then((response) => response.data);
  }

  public saveTemplate(input: MailSaveTemplateInput): Promise<MailTemplate> {
    const { id, ...json } = input;
    return this.client
      .request<DataResponse<MailTemplate>>({
        path: id
          ? `me/mail/templates/${encodeURIComponent(id)}`
          : 'me/mail/templates',
        method: id ? 'PATCH' : 'POST',
        json,
      })
      .then((response) => response.data);
  }

  public deleteTemplate(templateId: string): Promise<void> {
    return this.client
      .request({
        path: `me/mail/templates/${encodeURIComponent(templateId)}`,
        method: 'DELETE',
      })
      .then(() => undefined);
  }

  public saveDraft(input: MailComposeInput): Promise<MailMessage> {
    return this.post<MailMessage>('mail/messages/saveDraft', input);
  }

  public resolveDraftConflict(
    input: MailResolveDraftConflictInput,
  ): Promise<MailMessage> {
    const { accountId, messageId, action } = input;
    return this.post<MailMessage>(
      `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/resolveDraftConflict`,
      { action },
    );
  }

  public updateMessage(input: MailUpdateMessageInput): Promise<MailMessage> {
    const { accountId, messageId, ...json } = input;
    return this.client
      .request<DataResponse<MailMessage>>({
        path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}`,
        method: 'PATCH',
        json,
      })
      .then((response) => response.data);
  }

  public updateMessageLabels(
    input: MailUpdateMessageLabelsInput,
  ): Promise<MailMessage> {
    const { accountId, messageId, ...json } = input;
    return this.client
      .request<DataResponse<MailMessage>>({
        path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/modifyLabels`,
        method: 'POST',
        json,
      })
      .then((response) => response.data);
  }

  public moveMessage(input: MailMoveMessageInput): Promise<MailMessage> {
    const { accountId, messageId, ...json } = input;
    return this.client
      .request<DataResponse<MailMessage>>({
        path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/move`,
        method: 'POST',
        json,
      })
      .then((response) => response.data);
  }

  public deleteMessage(
    accountId: string,
    messageId: string,
    permanently = false,
    options?: { readonly sourceProviderFolderId?: string },
  ): Promise<void> {
    return this.client.request<void>({
      path: `mail/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}`,
      method: 'DELETE',
      query: { permanently, ...options },
    });
  }

  private post<T>(path: string, body: unknown): Promise<T> {
    return this.client
      .request<DataResponse<T>>({
        path,
        method: 'POST',
        json: body,
      })
      .then((response) => response.data);
  }
}

/**
 * Text to show a user for a failed Mail call: the translation the server attached to its error, or `fallback`. An
 * error thrown in the browser carries its own, already translated, message. A server's `message` is developer text and
 * is never shown.
 */
export function mailErrorMessage(cause: unknown, fallback: string): string {
  if (cause instanceof ApiClientError) {
    const localized = readLocalizedMessage(cause.payload);
    return localized?.trim() ? localized : fallback;
  }
  return cause instanceof Error && cause.message.trim()
    ? cause.message
    : fallback;
}

function readLocalizedMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const error = (payload as { readonly error?: unknown }).error;
  if (!error || typeof error !== 'object') return undefined;
  const localized = (error as { readonly localizedMessage?: unknown })
    .localizedMessage;
  if (!localized || typeof localized !== 'object') return undefined;
  const message = (localized as { readonly message?: unknown }).message;
  return typeof message === 'string' ? message : undefined;
}

function managedLogsQuery(
  request: MailManagedLogsRequest,
): Record<string, string | number | undefined> {
  return {
    pageSize: request.pageSize,
    pageToken: request.pageToken,
    userId: request.userId,
    accountId: request.accountId,
    status: request.statuses?.length ? request.statuses.join(',') : undefined,
    from: request.from,
    to: request.to,
  };
}

function toOffsetPage<T>(
  response: ListResponse<T, PageMeta>,
): MailOffsetPage<T> {
  return {
    items: response.data,
    total: response.meta?.total ?? response.data.length,
  };
}

/** A feed page; `nextCursor` carries `meta.nextPageToken`, which the next request sends back as `pageToken`. */
function toCursorPage<T>(response: ListResponse<T, CursorMeta>): MailPage<T> {
  return {
    items: response.data,
    ...(response.meta?.total !== undefined
      ? { total: response.meta.total }
      : {}),
    ...(response.meta?.nextPageToken
      ? { nextCursor: response.meta.nextPageToken }
      : {}),
    ...(response.meta?.latestUpdatedAt
      ? { latestUpdatedAt: response.meta.latestUpdatedAt }
      : {}),
  };
}
