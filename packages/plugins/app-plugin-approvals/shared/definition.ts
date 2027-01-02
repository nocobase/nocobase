export { actionText, ACCESS_NAMESPACE, businessResource } from './access.js';
export { type HookAccess } from './definition/access.js';
export {
  isSequential,
  settlementMode,
  type ApprovalMode,
} from './definition/approval-mode.js';
export { canonical } from './definition/canonical.js';
export { problemNeedsCode, isCodeFile } from './definition/code-files.js';
export {
  compileField,
  FIELD_INTERFACES,
  fieldValidationKeys,
  toMany,
  type DocumentField,
  type FieldInterface,
  serializeDocumentModel,
  type SnapshotColumn,
} from './definition/field-model.js';
export { applyEnv, defaultPeople } from './definition/environment.js';
export { flattenMessages } from './definition/locale.js';
export {
  FIELD_NAME,
  modelFields,
  MODEL_FILE,
  modelDisplayEntry,
  parseDocumentModel,
  type ApprovalModel,
  readDocumentModel,
  modelFieldAt,
  conditionValueType,
  importFieldName,
  newFieldPermissions,
} from './definition/model.js';
export {
  DEFAULT_SEQUENCE,
  MAX_NUMBERING_LENGTH,
  NUMBERING_DATES,
  numberingExample,
  parseNumbering,
  type NumberingProblem,
  type NumberingReset,
} from './definition/numbering.js';
export {
  renamePermissionColumns,
  nodeKeyChanges,
} from './definition/node-key-changes.js';
export {
  type ApprovalProblem,
  blockingProblems,
  hasErrors,
} from './definition/problems.js';
export {
  relationFilterOperators,
  type RelationFilterGroup,
  relationFilterPaths,
} from './definition/relation-filter.js';
export {
  allowsDraft,
  MAX_SUMMARY_FIELDS,
  type FieldAccess,
  type FlowSettings,
  type ReturnTarget,
  type ApprovalInfo,
  type ApproveNode,
  type HandleNode,
  type Flow,
} from './definition/types.js';
export { parseExpression, referencedFields } from './expressions.js';
export {
  FIELD_TEXT,
  fieldOptionKey,
  fieldViews,
  fieldTextKey,
  fieldDisplay,
  fieldHelpKey,
  fieldTitleKey,
  type FieldDisplay,
  type FieldFacts,
  type FieldsFileEntry,
  type FieldText,
  inferWidget,
  widgetsFor,
} from './field-display.js';
export {
  nodeHookPhases,
  type NodeHookPhase,
  type NodeHookOutcome,
  type PluginHookPhase,
} from './definition/node-types.js';
export {
  appliesToNode,
  START_HOOK_PHASES,
  type HookManifestItem,
  END_HOOK_PHASES,
  CC_HOOK_PHASES,
  NODE_HOOK_PHASES,
  type HookManifest,
} from './hook-manifest.js';
export {
  type ApprovalFlowListItem,
  type ApprovalVersionView,
  type ApprovalTestSummary,
  type ApprovalFlowOverview,
  type ApprovalCollectionField,
  type ApprovalDesignerOptions,
  type ApprovalEnvView,
  type ApprovalDiff,
  type ApprovalSimulation,
  type ApprovalVersionEditor,
  testReviewKey,
  type CollectionSource,
  type ImportedFields,
  type EnvFieldsPatch,
  type EnvPatch,
  type ImportNotice,
  type ApprovalVersionDetail,
} from './management-views.js';
export {
  APPROVAL_KEY_PATTERN,
  APPROVAL_PAGE_ATTRIBUTE,
  PACKAGE_NAME,
  VERSION_TOPIC,
  type VersionChange,
} from './names.js';
export {
  readNoticeConfig,
  validNoticeEvents,
} from './notifications/config-files.js';
export { createMessageRenderer } from './notifications/render.js';
export {
  DEFAULT_TEMPLATE_CHANNEL,
  EVENT_ENABLED_KEY,
  NOTIFICATIONS_FILE,
  isNodeEvent,
  nodeEvents,
  noticeColumns,
  availableEvents,
  eventContext,
  deliveryChannels,
  channelOptions,
  overrideChannels,
  noticeLocales,
  defaultNoticeChannels,
  NOTICE_CHANNEL_ORDER,
  sortNoticeChannels,
  noticeScopes,
  noticeTemplate,
  noticeVariables,
  noticeVariableGroups,
  sampleNoticeAction,
  noticeLocale,
  type ChannelOptions,
  type EventOverrides,
  type NoticeLabel,
  type NoticeOverride,
  type NoticeRule,
  type ChannelRule,
  type NoticeConfig,
  type NoticeEvent,
  type TemplateParts,
  renderNotice,
} from './notifications/templates.js';
export { type TestCaseResult } from './test-report.js';
export {
  envOverride,
  isEnvPlaceholder,
  isPeopleField,
  peopleField,
  PEOPLE_FIELDS,
  userConditions,
  roleCondition,
  scopeValues,
  type UserScopeCondition,
} from './user-scope.js';
export {
  type ApprovalDocument,
  type ApprovalEventView,
  type ApprovalUserRef,
  type ApprovalFieldView,
  type VisibleAccess,
  type ApprovalStartForm,
} from './views.js';
export type { NoticeExtension } from './notifications/templates.js';

export {
  containerBranches,
  placedNodes,
  type NodePath,
  type PlacedNode,
} from './definition/node-paths.js';
export {
  type Branch,
  type FieldPermissions,
  type FlowNode,
} from './definition/types.js';
export { type Literal, type ExpressionNode } from './expressions.js';
export {
  type ImportChanges,
  type CreateFlowInput,
  type ApprovalFunctionView,
  type ApprovalDelivery,
  type ApprovalSettingsView,
} from './management-views.js';
export { type TestRunStatus, type TestRunView } from './test-report.js';
export { documentStatusKey } from './document-status.js';
export {
  type ApprovalTaskView,
  type ApprovalPathStepView,
  type ApprovalTaskListItem,
} from './views.js';
export {
  IMPLIED_KEYS,
  impliedKeysOf,
  type Business,
  type BusinessKey,
  type ImpliedKeys,
} from './access.js';
export { formatTime, formatShownValue } from './value-format.js';
export {
  filterCondition,
  filterConditions,
  filterGroup,
  filterOperands,
  relationFilterPath,
  type RelationFilterCondition,
  type RelationFilterNode,
  type RelationFilterOperator,
  type RelationFilterScalar,
} from './definition/relation-filter.js';

declare const viewFields: unique symbol;
/** Plugins augment these contracts alongside their runtime registrations. */
export interface ApprovalTaskFields {
  readonly [viewFields]?: never;
}
export interface ApprovalActionFields {
  readonly [viewFields]?: never;
}
export interface ApprovalTaskNoticeEvents {
  todo: true;
  unassigned: true;
}
export interface ApprovalNodeActions {
  readonly [viewFields]?: never;
}
/** Settings an extension adds to `flow.json`'s `settings`, alongside the definition fields it registers. */
export interface ApprovalFlowSettings {
  readonly [viewFields]?: never;
}
/** Fields an extension adds to an `approve` node, such as its completion policy's settings. */
export interface ApprovalApproveFields {
  readonly [viewFields]?: never;
}
export interface ApprovalPersonFields {
  readonly [viewFields]?: never;
}
export interface ApprovalExtraBoxes {
  readonly [viewFields]?: never;
}
