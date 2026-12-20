/**
 * The errors the plugin's services raise (`docs/approval/spec/api.md` section 8); `code` is the `reason` a route answers with. Routes map `code` to the response;
 * the services never build HTTP responses themselves.
 */
export type ApprovalFlowsErrorCode =
  | 'APPROVAL_FLOW_NOT_FOUND'
  | 'VERSION_ACTIVE'
  | 'VERSION_FROZEN'
  | 'VERSION_NOT_FOUND'
  | 'DEFINITION_INVALID'
  | 'ENV_MISSING'
  | 'APPROVAL_BUSY'
  | 'DOCUMENT_NOT_FOUND'
  | 'TASK_NOT_FOUND'
  | 'NOT_INITIATOR'
  | 'NOT_PARTICIPANT'
  | 'NOT_ASSIGNEE'
  | 'APPROVAL_DISABLED'
  | 'INVALID_DOCUMENT_STATE'
  | 'TASK_NOT_PENDING'
  | 'ACTION_NOT_ALLOWED'
  | 'WITHDRAW_NOT_ALLOWED'
  | 'COMMENT_REQUIRED'
  | 'FIELD_NOT_WRITABLE'
  | 'HOOK_REJECTED'
  | 'HOOK_FAILED'
  | 'FIELD_REQUIRED'
  | 'INVALID_ARGUMENT'
  | 'AGENT_NOT_ALLOWED'
  | 'PERMISSION_DENIED'
  | 'INVALID_RETURN_TARGET'
  | 'INVALID_ASSIGNEE'
  | 'ASSIGNEE_LIMIT'
  | 'ASSIGNEE_UNAVAILABLE'
  | 'REQUEST_ID_REUSED'
  | 'DOCUMENT_CHANGED'
  | 'KEY_EXISTS'
  | 'DRAFT_CHANGED'
  | 'SETTINGS_CHANGED'
  | 'CODE_NOT_ALLOWED'
  | 'DRAFT_HAS_ERRORS'
  | 'DRAFT_HAS_CONFLICTS'
  | 'DRAFT_EMPTY'
  | 'HAS_DOCUMENTS'
  | 'VERSION_IS_CURRENT'
  | 'VERSION_NOT_PENDING'
  | 'NO_CURRENT_VERSION'
  | 'INVALID_PACKAGE'
  | 'RUNTIME_MODULES_UNAVAILABLE'
  | 'TEST_RUN_NOT_FOUND'
  | 'FEATURE_UNAVAILABLE'
  | 'NO_ASSIGNEE';

/** The HTTP status each code answers with. */
export const ERROR_STATUS: Readonly<Record<ApprovalFlowsErrorCode, number>> = {
  APPROVAL_FLOW_NOT_FOUND: 404,
  VERSION_NOT_FOUND: 404,
  VERSION_ACTIVE: 409,
  VERSION_FROZEN: 409,
  DEFINITION_INVALID: 400,
  ENV_MISSING: 400,
  APPROVAL_BUSY: 409,
  DOCUMENT_NOT_FOUND: 404,
  TASK_NOT_FOUND: 404,
  NOT_INITIATOR: 403,
  NOT_PARTICIPANT: 403,
  NOT_ASSIGNEE: 403,
  APPROVAL_DISABLED: 400,
  INVALID_DOCUMENT_STATE: 400,
  TASK_NOT_PENDING: 400,
  ACTION_NOT_ALLOWED: 400,
  WITHDRAW_NOT_ALLOWED: 400,
  COMMENT_REQUIRED: 400,
  FIELD_NOT_WRITABLE: 400,
  HOOK_REJECTED: 400,
  HOOK_FAILED: 400,
  FIELD_REQUIRED: 400,
  INVALID_ARGUMENT: 400,
  AGENT_NOT_ALLOWED: 403,
  // A business action the route requires and the caller does not hold.
  PERMISSION_DENIED: 403,
  INVALID_RETURN_TARGET: 400,
  INVALID_ASSIGNEE: 400,
  // A node whose people the application cannot resolve, such as a manager without an organization.
  ASSIGNEE_LIMIT: 400,
  ASSIGNEE_UNAVAILABLE: 400,
  REQUEST_ID_REUSED: 409,
  DOCUMENT_CHANGED: 409,
  // A new approval's key is taken (409 ALREADY_EXISTS).
  KEY_EXISTS: 409,
  // The draft's revision, or a file's baseHash, is not the latest.
  DRAFT_CHANGED: 409,
  SETTINGS_CHANGED: 409,
  // Writing interface code, or publishing a change to it, without the code permission an extension grants (`flows/manage` with Approvals Pro).
  CODE_NOT_ALLOWED: 403,
  DRAFT_HAS_ERRORS: 400,
  DRAFT_HAS_CONFLICTS: 400,
  // Publishing a draft that is the same as its base version.
  DRAFT_EMPTY: 400,
  HAS_DOCUMENTS: 400,
  // Rolling back to the version that is current already.
  VERSION_IS_CURRENT: 400,
  // Activating, or completing the people of, a version that is not waiting for activation.
  VERSION_NOT_PENDING: 400,
  // Enabling an approval that has no current version.
  NO_CURRENT_VERSION: 400,
  // An uploaded approval package that is not a readable zip of approval directories.
  INVALID_PACKAGE: 400,
  // The application was built without runtime modules.
  RUNTIME_MODULES_UNAVAILABLE: 400,
  TEST_RUN_NOT_FOUND: 404,
  // A feature, field, or configuration option that requires the commercial extension.
  FEATURE_UNAVAILABLE: 403,
  // Community fallback when a node resolves to no active assignees.
  NO_ASSIGNEE: 400,
};

export interface ApprovalExtensionError {
  readonly code: string;
  readonly status: number;
  readonly invalidArgument?: boolean;
}

export class ApprovalFlowsError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly invalidArgument: boolean;
  public readonly details: Readonly<Record<string, unknown>>;

  public constructor(
    code: ApprovalFlowsErrorCode | ApprovalExtensionError,
    message: string,
    details: Readonly<Record<string, unknown>> = {},
  ) {
    super(message);
    this.name = 'ApprovalFlowsError';
    this.code = typeof code === 'string' ? code : code.code;
    this.status = typeof code === 'string' ? ERROR_STATUS[code] : code.status;
    this.invalidArgument = typeof code !== 'string' && !!code.invalidArgument;
    this.details = details;
  }
}
