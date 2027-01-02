// The plugin's public client surface. The default export is the registration factory an application lists in
// its client/plugins.ts.
export {
  registerApprovalActionButton,
  type ActionFormProps,
  type ApprovalActionButton,
} from './action-buttons.js';
export {
  ApprovalSlotContext,
  useApprovalSlots,
  type TimelineRow,
  type AdminQueue,
  type AdminQueueListProps,
  type AdminQueueProps,
  type AdminSectionExtension,
  type AdminDocumentsActionProps,
  type AdminFlowStateControl,
  type AdminFlowStateProps,
  type AdminFlowsHeaderActionProps,
  type AdminFlowsRowActionProps,
  type ApprovalClientSlots,
  type CenterBoxTab,
  type CenterNavItemExtension,
  type DocumentDetailActionProps,
  type FlowDescriber,
  type HistoryExtension,
  type MethodOption,
  type SettingView,
  type StepRendererProps,
  type TaskSummary,
  type ValueKind,
  type VersionWorkbenchProps,
} from './extensions/slots.js';
// Requests, errors and the people picker both editions share; an extension reuses them instead of copying them.
export {
  approvalApi,
  type ApprovalApi,
  type CursorList,
  type PersonRef,
} from './lib/api.js';
export { useApprovalApi } from './hooks/use-approval-api.js';
export {
  managementApi,
  type ApprovalFlowList,
  type ManagementApi,
  type PageMeta,
} from './lib/management-api.js';
export { useClientApi, useManagementApi } from './hooks/use-management-api.js';
export {
  errorMessage,
  errorMetadata,
  errorReason,
  errorStatus,
  fieldViolations,
  isNetworkError,
  throwSubmissionError,
  type FieldViolation,
} from './lib/errors.js';
export {
  PersonPicker,
  type PersonPickerProps,
  type PersonSource,
} from './components/person-picker.js';
export { AdminSections } from './pages/admin/sections.js';
// Approval management's paths, wording and page helpers, which Pro's designer pages reuse.
export {
  ADMIN_DOCUMENTS_PATH,
  ADMIN_FLOWS_PATH,
  ADMIN_PATH,
  adminDocumentPagePath,
  adminPath,
  DEFAULT_DESIGNER_TAB,
  DESIGNER_TABS,
  designerPath,
  SETTINGS_SECTIONS,
  settingsPath,
  type DesignerTab,
  type SettingsSection,
} from './pages/admin/paths.js';
export {
  useApprovalEnabled,
  type ApprovalEnabled,
} from './pages/admin/use-approval-settings.js';
export {
  approvalFieldName,
  documentReference,
  formatPeople,
} from './lib/format.js';
export { APPROVAL_ICONS, approvalIcon } from './lib/approval-icons.js';
export { useLeaveGuard } from './components/leave-guard.js';
export {
  PageContainer,
  type PageContainerProps,
} from './components/page-container.js';
export { PageHeader, type PageHeaderProps } from './components/page-header.js';
export {
  ApprovalFormContext,
  type ApprovalFormState,
  type ApprovalPageMode,
  type ApprovalPageTask,
} from './components/form-context.js';
export { DefaultForm, FormField } from './components/default-form.js';
export { default } from './plugin.js';
export { ApprovalForm } from './components/approval-form.js';
export { StatusBadge } from './components/status-badge.js';
export { FieldHistoryValue } from './components/field-history-value.js';
export { DOCUMENT_QUERY_KEY } from './pages/center/shared.js';
export { ADMIN_DOCUMENTS_QUERY_KEY } from './pages/admin/documents-tabs.js';
export { ApprovalMark } from './components/approval-mark.js';
export { PathPreview } from './components/path-preview.js';
export { ApprovalInboxOutlet } from './extensions/inbox.js';
// The approval center's lists, counts and paths, which an extension's pages reuse, such as Pro's delegated tasks.
export {
  ApprovalTaskBoxView,
  type ApprovalTaskBoxViewProps,
} from './pages/center/task-box-view.js';
export {
  COUNTS_QUERY_KEY,
  useTaskCounts,
  type TaskCounts,
} from './hooks/use-task-counts.js';
export {
  CENTER_PATH,
  CENTER_ROUTE_ID,
  documentPagePath,
  startPath,
  tasksPath,
  type CenterBox,
} from './paths.js';
export type {
  DocumentOperation,
  DocumentContribution,
  Operation,
  OperationPickerProps,
} from './extensions/operations.js';
export { actionLabel } from './action-buttons.js';
export {
  useFlowAccess,
  type ExtensionAccessFlag,
  type ExtensionAccessKeys,
  type FlowAccess,
} from './hooks/use-flow-access.js';
export {
  FlowDiagram,
  FlowWire,
  PeopleLine,
  type FlowBadgePlace,
  type FlowDiagramDecorations,
  type FlowDiagramProps,
  type FlowNodeDrag,
  type FlowRoleMembers,
} from './components/flow-diagram/flow-diagram.js';
export type { BranchNode as FlowBranchNode } from '../shared/definition/types.js';
export {
  Avatar,
  Avatars,
  TypeChip,
  type StepType,
} from './components/flow-diagram/node-visuals.js';
export {
  actionTags,
  assigneeSummary,
  nodeName,
  nodeTags,
  nodeUsers,
  peopleNames,
  recipientSummary,
  scopeSummary,
  settlementLabel,
  startUsers,
  stepCounts,
} from './lib/flow-describe.js';
export { userConditions } from '../shared/user-scope.js';
export { useFlowDescribers } from './hooks/use-flow-describers.js';
export {
  isLocaleKey,
  localeFile,
  localeMessages,
  packageLanguages,
  packageText,
  readLocaleObject,
  type PackageText,
} from './lib/package-text.js';
// The page grant that opens approval management, for an application's seed or checks.
export {
  SETTINGS_APPROVALS_PAGE,
  SETTINGS_APPROVALS_PAGE_ID,
} from '../shared/access.js';

export type {
  ApprovalClientNodeType,
  DocumentBanner,
  NodeTimelineEntry,
} from './extensions/slots.js';
export type { Flow, FlowNode, PluginNode } from '../shared/definition/types.js';
