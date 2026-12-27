export {
  ApprovalActions,
  registerApprovalAction,
  type ApprovalAction,
  type ApprovalActionContext,
} from './engine/actions.js';
export { ApprovalFlowsError } from './errors.js';
export { default } from './plugin.js';
export { approvalFunctionsToken } from './tokens.js';
export {
  defineApprovalFunction,
  ApprovalFunctions,
  type ApprovalFunction,
  type ApprovalFunctionContext,
  type AsyncApprovalFunctionContext,
} from './code/functions.js';
export {
  registerApprovalNoticeEvent,
  type ApprovalNotificationEventDefinition,
  type RegisteredApprovalNotificationEvent,
} from './notifications/register.js';
export type { ApprovalNotificationFact } from './notifications/extension-send.js';
export {
  defineApprovalsConfig,
  resolveApprovalsConfig,
  type ApprovalsConfig,
  type ApprovalsConfigInput,
  type ApprovalsConfigProblem,
  type DefineApprovalsConfigOptions,
} from './settings/config.js';
// Deprecated: import extension contracts from `@nocobase/app-plugin-approvals/server/spi`. This re-export will be removed.
export * from './spi.js';
// The page grant that opens approval management, for an application's seed or checks.
export {
  SETTINGS_APPROVALS_PAGE,
  SETTINGS_APPROVALS_PAGE_ID,
} from '../shared/access.js';
