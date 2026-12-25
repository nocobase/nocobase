import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type {
  AppApiRouteContribution,
  AppRouteContribution,
} from '@nocobase/app-server/router';

import { mailOAuthCallbackRoutes } from '../callbacks/oauth-callback.js';
import { mailPushWebhookRoutes } from '../callbacks/push-webhook.js';
import mailListProviders from './providers/list-providers.js';
import mailListAccounts from './accounts/list-accounts.js';
import mailConnectAccount from './accounts/connect-account.js';
import mailUpdateAccount from './accounts/update-account.js';
import mailPreviewSyncFolders from './accounts/preview-sync-folders.js';
import mailDeleteAccount from './accounts/delete-account.js';
import mailCreateAuthorization from './authorizations/create-authorization.js';
import mailListIdentities from './accounts/list-identities.js';
import mailUpdateIdentity from './accounts/update-identity.js';
import mailListSignatures from './accounts/list-signatures.js';
import mailCreateSignature from './accounts/create-signature.js';
import mailUpdateSignature from './accounts/update-signature.js';
import mailDeleteSignature from './accounts/delete-signature.js';
import mailListFolders from './accounts/list-folders.js';
import mailSyncAccount from './accounts/sync-account.js';
import mailListTemplates from './templates/list-templates.js';
import mailCreateTemplate from './templates/create-template.js';
import mailUpdateTemplate from './templates/update-template.js';
import mailDeleteTemplate from './templates/delete-template.js';
import mailListLabels from './labels/list-labels.js';
import mailCreateLabel from './labels/create-label.js';
import mailUpdateLabel from './labels/update-label.js';
import mailDeleteLabel from './labels/delete-label.js';
import mailUploadAttachment from './attachments/upload-attachment.js';
import mailDownloadAttachment from './attachments/download-attachment.js';
import mailListMessages from './messages/list-messages.js';
import mailListConversations from './messages/list-conversations.js';
import mailCountMessages from './messages/count-messages.js';
import mailCountUnreadMessages from './messages/count-unread-messages.js';
import mailSendMessage from './messages/send-message.js';
import mailSendBulkMessages from './messages/send-bulk-messages.js';
import mailSaveDraft from './messages/save-draft.js';
import mailListConversationMessages from './accounts/list-conversation-messages.js';
import mailGetMessage from './accounts/get-message.js';
import mailUpdateMessage from './accounts/update-message.js';
import mailDeleteMessage from './accounts/delete-message.js';
import mailDownloadOriginalMessage from './accounts/download-original-message.js';
import mailDownloadMessageAttachment from './accounts/download-message-attachment.js';
import mailModifyMessageLabels from './accounts/modify-message-labels.js';
import mailMoveMessage from './accounts/move-message.js';
import mailRetryMessageContent from './accounts/retry-message-content.js';
import mailResolveDraftConflict from './accounts/resolve-draft-conflict.js';
import mailListSyncRuns from './syncRuns/list-sync-runs.js';
import mailGetSyncRun from './syncRuns/get-sync-run.js';
import mailRetrySyncRun from './syncRuns/retry-sync-run.js';
import mailCancelSyncRun from './syncRuns/cancel-sync-run.js';
import mailListSubmissions from './submissions/list-submissions.js';
import mailRetrySubmission from './submissions/retry-submission.js';
import mailCancelSubmission from './submissions/cancel-submission.js';
import mailGetSettingsOverview from './settings/get-settings-overview.js';
import mailCreateSettingsProvider from './settings/create-settings-provider.js';
import mailUpdateSettingsProvider from './settings/update-settings-provider.js';
import mailDeleteSettingsProvider from './settings/delete-settings-provider.js';
import mailUpdateRuntimeSettings from './settings/update-runtime-settings.js';
import mailListAdminAccounts from './settings/list-admin-accounts.js';
import mailListAdminSyncRuns from './settings/list-admin-sync-runs.js';
import mailRetryAdminSyncRun from './settings/retry-admin-sync-run.js';
import mailCancelAdminSyncRun from './settings/cancel-admin-sync-run.js';
import mailListAdminSubmissions from './settings/list-admin-submissions.js';
import mailRetryAdminSubmission from './settings/retry-admin-submission.js';
import mailCancelAdminSubmission from './settings/cancel-admin-submission.js';
import mailListManagedAccounts from './management/list-managed-accounts.js';
import mailListManagedFolders from './management/list-managed-folders.js';
import mailListManagedMessages from './management/list-managed-messages.js';
import mailBatchApplyManagedMessages from './management/batch-apply-managed-messages.js';
import mailGetManagedMessage from './management/get-managed-message.js';
import mailDownloadManagedMessageAttachment from './management/download-managed-message-attachment.js';

export const mailApiRoutes: readonly AppApiRouteContribution<AppPluginApplication>[] =
  [
    mailListProviders,
    mailListAccounts,
    mailConnectAccount,
    mailUpdateAccount,
    mailPreviewSyncFolders,
    mailDeleteAccount,
    mailCreateAuthorization,
    mailListIdentities,
    mailUpdateIdentity,
    mailListSignatures,
    mailCreateSignature,
    mailUpdateSignature,
    mailDeleteSignature,
    mailListFolders,
    mailSyncAccount,
    mailListTemplates,
    mailCreateTemplate,
    mailUpdateTemplate,
    mailDeleteTemplate,
    mailListLabels,
    mailCreateLabel,
    mailUpdateLabel,
    mailDeleteLabel,
    mailUploadAttachment,
    mailDownloadAttachment,
    mailListMessages,
    mailListConversations,
    mailCountMessages,
    mailCountUnreadMessages,
    mailSendMessage,
    mailSendBulkMessages,
    mailSaveDraft,
    mailListConversationMessages,
    mailGetMessage,
    mailUpdateMessage,
    mailDeleteMessage,
    mailDownloadOriginalMessage,
    mailDownloadMessageAttachment,
    mailModifyMessageLabels,
    mailMoveMessage,
    mailRetryMessageContent,
    mailResolveDraftConflict,
    mailListSyncRuns,
    mailGetSyncRun,
    mailRetrySyncRun,
    mailCancelSyncRun,
    mailListSubmissions,
    mailRetrySubmission,
    mailCancelSubmission,
    mailGetSettingsOverview,
    mailCreateSettingsProvider,
    mailUpdateSettingsProvider,
    mailDeleteSettingsProvider,
    mailUpdateRuntimeSettings,
    mailListAdminAccounts,
    mailListAdminSyncRuns,
    mailRetryAdminSyncRun,
    mailCancelAdminSyncRun,
    mailListAdminSubmissions,
    mailRetryAdminSubmission,
    mailCancelAdminSubmission,
    mailListManagedAccounts,
    mailListManagedFolders,
    mailListManagedMessages,
    mailBatchApplyManagedMessages,
    mailGetManagedMessage,
    mailDownloadManagedMessageAttachment,
  ];

const routes: readonly AppRouteContribution<AppPluginApplication>[] = [
  mailOAuthCallbackRoutes,
  mailPushWebhookRoutes,
  ...mailApiRoutes,
];

export default routes;
