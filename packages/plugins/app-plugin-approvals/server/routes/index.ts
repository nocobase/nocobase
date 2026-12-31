import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import approvalFlowsListFunctions from './center/list-functions.js';
import approvalFlowsPrecheckDocument from './center/precheck-document.js';
import approvalFlowsListTasks from './center/list-tasks.js';
import approvalFlowsCountTasks from './center/count-tasks.js';
import approvalFlowsListTaskGroups from './center/list-task-groups.js';
import approvalFlowsListPeople from './center/list-people.js';
import approvalFlowsApproveTask from './center/approve-task.js';
import approvalFlowsRejectTask from './center/reject-task.js';
import approvalFlowsCompleteTask from './center/complete-task.js';
import approvalFlowsReturnTask from './center/return-task.js';
import approvalFlowsMarkReadTask from './center/mark-read-task.js';
import approvalFlowsListDocuments from './center/list-documents.js';
import approvalFlowsListRelationOptions from './center/list-relation-options.js';
import approvalFlowsUploadAttachment from './attachments/upload-attachment.js';
import approvalFlowsDownloadAttachment from './attachments/download-attachment.js';
import approvalFlowsListDocumentEvents from './center/list-document-events.js';
import approvalFlowsGetDocument from './center/get-document.js';
import approvalFlowsUpdateDocument from './center/update-document.js';
import approvalFlowsDeleteDocument from './center/delete-document.js';
import approvalFlowsSubmitDocument from './center/submit-document.js';
import approvalFlowsResubmitDocument from './center/resubmit-document.js';
import approvalFlowsWithdrawDocument from './center/withdraw-document.js';
import approvalFlowsCancelDocument from './center/cancel-document.js';
import approvalFlowsTerminateDocument from './center/terminate-document.js';
import approvalFlowsCommentDocument from './center/comment-document.js';
import approvalFlowsExecuteAction from './center/execute-action.js';
import approvalFlowsListFlows from './center/list-flows.js';
import approvalFlowsGetStartForm from './center/get-start-form.js';
import approvalFlowsPreviewPath from './center/preview-path.js';
import approvalFlowsCreateDocument from './center/create-document.js';
import approvalFlowsListFields from './management/list-fields.js';
import approvalFlowsGetFlow from './management/get-flow.js';
import approvalFlowsDeleteFlow from './management/delete-flow.js';
import approvalFlowsCopyVersion from './management/copy-version.js';
import approvalFlowsEditVersionEnv from './management/edit-version-env.js';
import approvalFlowsListDeliveries from './management/list-deliveries.js';
import approvalFlowsListVersions from './management/list-versions.js';
import approvalFlowsGetVersion from './management/get-version.js';
import approvalFlowsDeleteVersion from './management/delete-version.js';
import approvalFlowsEnableVersion from './management/enable-version.js';
import approvalFlowsGetSettings from './management/get-settings.js';
import approvalFlowsPatchSettings from './management/patch-settings.js';
import approvalFlowsListInitiators from './management/list-initiators.js';
import approvalFlowsListRoles from './management/list-roles.js';
import approvalFlowsListNoticeTemplates from './management/list-notice-templates.js';

// Keep fixed approval paths ahead of their /:key siblings.
const routes: readonly AppApiRouteContribution<AppPluginApplication>[] = [
  approvalFlowsListFunctions,
  approvalFlowsListRoles,
  approvalFlowsListNoticeTemplates,
  approvalFlowsPrecheckDocument,
  approvalFlowsListTasks,
  approvalFlowsCountTasks,
  approvalFlowsListTaskGroups,
  approvalFlowsListPeople,
  approvalFlowsApproveTask,
  approvalFlowsRejectTask,
  approvalFlowsCompleteTask,
  approvalFlowsReturnTask,
  approvalFlowsMarkReadTask,
  approvalFlowsListDocuments,
  approvalFlowsListRelationOptions,
  approvalFlowsUploadAttachment,
  approvalFlowsDownloadAttachment,
  approvalFlowsListDocumentEvents,
  approvalFlowsGetDocument,
  approvalFlowsUpdateDocument,
  approvalFlowsDeleteDocument,
  approvalFlowsSubmitDocument,
  approvalFlowsResubmitDocument,
  approvalFlowsWithdrawDocument,
  approvalFlowsCancelDocument,
  approvalFlowsTerminateDocument,
  approvalFlowsCommentDocument,
  approvalFlowsExecuteAction,
  approvalFlowsListFlows,
  approvalFlowsGetStartForm,
  approvalFlowsPreviewPath,
  approvalFlowsCreateDocument,
  approvalFlowsListFields,
  approvalFlowsGetFlow,
  approvalFlowsDeleteFlow,
  approvalFlowsCopyVersion,
  approvalFlowsEditVersionEnv,
  approvalFlowsListDeliveries,
  approvalFlowsListVersions,
  approvalFlowsGetVersion,
  approvalFlowsDeleteVersion,
  approvalFlowsEnableVersion,
  approvalFlowsGetSettings,
  approvalFlowsPatchSettings,
  approvalFlowsListInitiators,
];

export default routes;
