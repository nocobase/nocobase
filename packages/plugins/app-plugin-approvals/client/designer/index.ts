// What Approvals Pro builds its designer from: the flow model and its people, and the parts of the designer the
// community version page shows, where only people can be changed.
export {
  APPROVAL_FILE,
  type ApprovalInfo,
  type Branch,
  canMoveNode,
  columnNodes,
  CONDITION_OPERATORS,
  conditionFields,
  type ConditionOperator,
  type ConditionRow,
  conditionSource,
  type FieldPermissions,
  fileText,
  findNode,
  type Flow,
  FLOW_FILE,
  type FlowNode,
  freshKey,
  type HandlingNode,
  insertNode,
  moveNode,
  newNode,
  nodeKeysWithin,
  type NodePath,
  type NodeType,
  parseFile,
  PERMISSIONS_FILE,
  placedNodes,
  precedingOutcomes,
  problemNodeKey,
  readFlow,
  removeNode,
  simpleCondition,
  type SimpleCondition,
  syncColumns,
  updateNode,
} from './flow-model.js';
export {
  assignmentFieldNames,
  branchNames,
  namedPeople,
  type PeopleStep,
  peopleSteps,
  replacePatch,
  stepsWith,
} from './people-steps.js';
export { previewingEnvironment } from './environment-api.js';
export { EnvironmentScopes } from './environment-scopes.js';
export {
  type PeopleEditing,
  PeopleEditingContext,
  type PeopleLinkState,
} from './people-editing.js';
export {
  ModifiedBadge,
  PeopleEditor,
  type PeopleEditorProps,
} from './people-editor.js';
export {
  ReplacePeopleDialog,
  type ReplacePeopleDialogProps,
} from './replace-people-dialog.js';
export { type StepPeople, stepPeople, unresolvedSteps } from './step-people.js';
export { PeopleNotices } from './people-notices.js';
export { otherDraftVersions } from './version-status.js';
export { ReadOnlyNodeSettings } from './read-only-node-panel.js';
export { ACCESS, accessChoices, resubmitDiffers } from './access.js';
export {
  DETAIL_COLUMNS_STYLE,
  DETAIL_SHEET_STYLE,
  useDesignerWorkspace,
} from './workspace.js';
export { SegmentedControl } from './segmented-control.js';
export { AccessSegments } from './access-control.js';
export {
  Choice,
  Fact,
  Facts,
  Hint,
  RadioCards,
  Section,
  Toggle,
  Toggles,
} from './primitives.js';
export { NodePanelFrame } from './node-panel-frame.js';
export { FlowWorkspace } from './flow-workspace.js';
export {
  HookCount,
  HookEvents,
  type HookEventsProps,
  type HookMoment,
} from './hook-events.js';
export { blockingPhase, hookStep, stepHooks } from './hook-steps.js';
export { FlowListView } from './flow-list-view.js';
export {
  DesignerHeaderLayout,
  LockedNotice,
  SaveStateIndicator,
  type SaveStateIndicatorProps,
  VersionSwitcher,
} from './header.js';
export {
  CHILD_FIELD_INDENT,
  documentFieldTitle,
  fieldAt,
  fieldExample,
  fieldGroups,
  fieldInterface,
  fieldKinds,
  fieldWidgetLabel,
  newDocumentField,
  problemFieldPath,
  showDocumentField,
  updateFields,
  validFields,
} from './document-fields.js';
export { fieldIcons, fieldTone } from './field-kind-visuals.js';
export { FieldRow, FieldsTableHeader } from './fields-table.js';
export {
  type ApprovalChannelMode,
  type CustomRuleDraft,
  type CustomRuleScope,
  type NoticePart,
  type NoticePolicyChange,
  type NoticeRuleRow,
  NoticeTable,
  type NoticeTableEditor,
  type RuleDeliveryMode,
} from './notice-table.js';
export { useNoticeChannelCatalog } from './notice-channel-catalog.js';
export {
  approvalBaseChannels,
  approvalChannelMode,
  extractCustomRules,
  hasCustomCopyContent,
  inheritedEventChannels,
  nodeSelectableEvents,
  ruleKey,
  scopeNodeKey,
} from './notice-rules-view.js';
export {
  ApplicantGuide,
  BasicInformationLayout,
  DESCRIPTION_LIMIT,
  InitiatorSummaryFooter,
  StartEntryPreview,
  type BasicInformationLayoutProps,
  type InitiatorSummaryFooterProps,
  type StartEntryPreviewProps,
} from './start-entry.js';
export {
  SettingsLayout,
  type SettingsLayoutProps,
  type SettingsNavItem,
} from './settings-layout.js';
export { ApprovalDisplay } from './approval-display.js';
export {
  DeleteApprovalDialog,
  type DeleteApprovalDialogProps,
} from './delete-dialog.js';

export type {
  ApprovalClientNodeType,
  DocumentBanner,
} from '../extensions/slots.js';
export type { PluginNode } from '../../shared/definition/types.js';
export { numberingProblemText } from '../lib/numbering.js';
