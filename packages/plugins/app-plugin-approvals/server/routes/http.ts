/**
 * What every route of the plugin shares: the error domain, the translation of `ApprovalFlowsError` into `ApiError`
 * (`docs/approval/spec/api.md` section 8), and who is asking with the business actions they hold.
 */
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import {
  ApiError,
  apiErrorHandler,
  type ApiErrorStatus,
  type ApiFieldViolation,
} from '@nocobase/app-server/router';
import { i18nToken } from '@nocobase/app-server/i18n';
import {
  getRequestLocale,
  getRequestTranslator,
  type Translator,
} from '@nocobase/i18n/server';
import {
  describeAudit,
  type AuditTarget,
  type AuditTargets,
} from '@nocobase/audit';
import {
  Hono,
  type Context,
  type ErrorHandler,
  type MiddlewareHandler,
} from 'hono';

import notificationsEnUS from '../../shared/locales/notifications.en-US.js';
import { APPROVAL_TIME_ZONE_HEADER } from '../../shared/time-zone-header.js';
import { PACKAGE_NAME } from '../../shared/names.js';

import {
  businessResource,
  type Business,
  type BusinessKey,
} from '../../shared/access.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { Viewer } from '../documents/views.js';
import { ApprovalFlowsError } from '../errors.js';
import type { ApprovalExtensionRegistry } from '../spi.js';

export const DOMAIN = 'approvalFlows';
export const tags: string[] = ['ApprovalFlows'];

export type ApprovalFlowsEnv = AuthEnv &
  Partial<AuthorizationEnv> & {
    Variables: {
      approvalScopedKey?: boolean;
      approvalRunActions?: ReadonlySet<string>;
      /** The extension registry, for the permissions an extension adds to a community route. */
      viaAgent?: boolean;
      approvalExtensions?: ApprovalExtensionRegistry;
    };
  };

/** 400s that are about the request itself rather than the state of the document. */
const INVALID_ARGUMENT: ReadonlySet<string> = new Set([
  'COMMENT_REQUIRED',
  'FIELD_NOT_WRITABLE',
  'FIELD_REQUIRED',
  'HOOK_REJECTED',
  'INVALID_ARGUMENT',
  'INVALID_RETURN_TARGET',
  'INVALID_ASSIGNEE',
  'DEFINITION_INVALID',
  'INVALID_PACKAGE',
]);

function statusOf(error: ApprovalFlowsError): ApiErrorStatus {
  switch (error.status) {
    case 404:
      return 'NOT_FOUND';
    case 403:
      return 'PERMISSION_DENIED';
    case 409:
      return error.code === 'KEY_EXISTS' ? 'ALREADY_EXISTS' : 'ABORTED';
    case 429:
      return 'RESOURCE_EXHAUSTED';
    case 503:
      return 'UNAVAILABLE';
    default:
      return error.invalidArgument || INVALID_ARGUMENT.has(error.code)
        ? 'INVALID_ARGUMENT'
        : 'FAILED_PRECONDITION';
  }
}

/** A violation as the services raise it: `params` fill in its translated description and are not answered. */
type RaisedViolation = ApiFieldViolation & {
  readonly params?: Readonly<Record<string, unknown>>;
};

function recoveryMessage(
  error: ApprovalFlowsError,
  versionNo?: string,
): string | undefined {
  const { key, no, missing } = error.details;
  const flow = typeof key === 'string' ? key : '<key>';
  const version = `${flow} ${typeof no === 'number' ? no : (versionNo ?? '<no>')}`;
  switch (error.code) {
    case 'DRAFT_CHANGED':
      return `Read the latest revision with approvals versions get ${version} --names-only and reconcile changes before retrying.`;
    case 'SETTINGS_CHANGED':
      return `Read settingsRevision with approvals get ${flow} and retry with that revision.`;
    case 'VERSION_ACTIVE':
    case 'VERSION_FROZEN': {
      const reason =
        error.code === 'VERSION_ACTIVE'
          ? 'Editing the active version requires approvalFlows.flows/publish.'
          : 'This version is frozen.';
      return `${reason} Deliver a new candidate from the repository or, where available, use approvals versions copy ${version}.`;
    }
    case 'ENV_MISSING': {
      const nodes = new Set<string>();
      if (Array.isArray(missing)) {
        for (const item of missing as unknown[]) {
          if (
            item &&
            typeof item === 'object' &&
            'nodeKey' in item &&
            typeof item.nodeKey === 'string'
          )
            nodes.add(item.nodeKey);
        }
      }
      const where = nodes.size ? ' for ' + [...nodes].join(', ') : '';
      return `Resolve users with approvals people list and fill missing assignments${where} with approvals versions env set ${version}.`;
    }
    case 'NO_CURRENT_VERSION':
      return `Review a candidate and select it with approvals versions enable ${version} --revision <revision>.`;
    case 'CODE_NOT_ALLOWED':
      return 'Editing or importing code files requires approvalFlows.flows/code.';
    case 'DRAFT_HAS_ERRORS':
    case 'DEFINITION_INVALID':
      return `Run pnpm nocobase approvals check approvals/${flow} locally or approvals check ${version} in Pro. Fix all errors before retrying.`;
    case 'HAS_DOCUMENTS':
      if (typeof no === 'number' || versionNo !== undefined)
        return 'Keep this version. An approval document or run still references it.';
      return `Disable submissions instead with approvals settings update ${flow} --enabled=false --revision <settingsRevision>.`;
    case 'VERSION_IS_CURRENT':
      return `Select another version first with approvals versions enable ${flow} <other-no> --revision <revision> --enable-flow=false.`;
    default:
      return undefined;
  }
}

export function toApiError(
  error: ApprovalFlowsError,
  translate?: Translator,
  versionNo?: string,
): ApiError {
  const { fieldViolations, ...metadata } = error.details as {
    fieldViolations?: readonly RaisedViolation[];
  } & Record<string, unknown>;
  const message = recoveryMessage(error, versionNo);
  if (message) metadata['suggestions'] = [{ message }];
  const field =
    typeof metadata['field'] === 'string' ? metadata['field'] : undefined;
  const violations =
    fieldViolations?.map(({ params, ...violation }) =>
      // Only the model's own checks carry `params`; a hook's message is already the one to show.
      translate && params && violation.reason
        ? {
            ...violation,
            description: translate(`validation.${violation.reason}`, {
              ...params,
              defaultValue: violation.description,
            }),
          }
        : violation,
    ) ??
    (field && (error.invalidArgument || INVALID_ARGUMENT.has(error.code))
      ? [{ field, description: error.message }]
      : undefined);
  return new ApiError({
    status: statusOf(error),
    reason: error.code,
    domain: DOMAIN,
    message: error.message,
    ...(violations?.length ? { fieldViolations: violations } : {}),
    ...(Object.keys(metadata).length ? { metadata } : {}),
    cause: error,
  });
}

/** The request's translator in this plugin's namespace, when the i18n middleware ran. */
function requestTranslator(context: Context): Translator | undefined {
  try {
    return getRequestTranslator(context, PACKAGE_NAME);
  } catch {
    return undefined;
  }
}

export const errorHandler: ErrorHandler = (error, context) =>
  apiErrorHandler(
    error instanceof ApprovalFlowsError
      ? toApiError(
          error,
          requestTranslator(context),
          context.req.param('versionNo'),
        )
      : error,
    context,
  );

/** A router whose errors answer in this plugin's domain. */
export function approvalRouter(): Hono<ApprovalFlowsEnv> {
  const router = new Hono<ApprovalFlowsEnv>();
  router.onError(errorHandler);
  return router;
}

/** Whether the caller holds `key` and what it requires (`shared/access.ts`); false without the authorization plugin. */
export async function holds(
  context: Context<ApprovalFlowsEnv>,
  ...keys: readonly BusinessKey[]
): Promise<boolean> {
  const authz = context.get('authz');
  if (!authz) return false;
  const runActions = context.get('approvalRunActions');
  for (const key of keys) {
    if (runActions && !runActions.has(key)) return false;
    const [business = '', action = ''] = key.split('/');
    if (
      !(await authz.can({
        resource: businessResource(business as Business),
        action,
      }))
    )
      return false;
  }
  return true;
}

/**
 * Whether a person signed in themselves, the only caller personal actions accept. API keys produce
 * synthetic sessions, so the session itself is looked up, including deployments with custom API-key headers.
 */
export async function hasPersonalSession(
  context: Context<ApprovalFlowsEnv>,
  app: AppPluginApplication,
): Promise<boolean> {
  const auth = context.get('auth');
  if (!auth || auth.credential || Reflect.get(auth.user, 'kind') === 'service')
    return false;
  const { internalAdapter } = await app.container
    .resolve(authenticationToken)
    .administrationContext();
  const session = await internalAdapter.findSession(auth.session.token);
  return (
    !!session &&
    session.session.id === auth.session.id &&
    session.user.id === auth.user.id
  );
}

/** Who is asking, with the document actions they hold. */
export async function viewerOf(
  context: Context<ApprovalFlowsEnv>,
  app?: AppPluginApplication,
  displayLocale?: string,
): Promise<Viewer> {
  const session = context.get('auth');
  if (!session)
    throw new ApiError({
      status: 'UNAUTHENTICATED',
      reason: 'UNAUTHENTICATED',
      domain: DOMAIN,
      message: 'Sign in first.',
    });
  const canView = await holds(context, 'approvalFlows.documents/view');
  const canManage =
    canView && (await holds(context, 'approvalFlows.documents/manage'));
  return {
    id: String(session.user.id),
    scopedKey: context.get('approvalScopedKey') === true,
    canView,
    canManage,
    viaAgent: context.get('viaAgent') === true,
    authorization: context.get('authz'),
    timeZone: context.req.header(APPROVAL_TIME_ZONE_HEADER),
    ...(app ? { personalSession: () => hasPersonalSession(context, app) } : {}),
    locale:
      displayLocale && app
        ? app.container.resolve(i18nToken).resolveLocale(displayLocale)
        : getRequestLocale(context),
  };
}

/** Refuses a caller without `key` (and what it requires). */
export async function requireAction(
  context: Context<ApprovalFlowsEnv>,
  key: BusinessKey,
  ...requires: readonly BusinessKey[]
): Promise<void> {
  if (!(await holds(context, ...requires, key)))
    throw new ApprovalFlowsError(
      'PERMISSION_DENIED',
      `The ${key} permission is required.`,
      { permission: key },
    );
}

export type AuditedOperation = keyof typeof notificationsEnUS.audit.operations;

/** The administrators' interventions go to the audit log (engine.md section 9, roadmap M2.1). */
export function audited(
  operation: AuditedOperation,
  target?: (c: Parameters<MiddlewareHandler>[0]) => {
    collection: string;
    key: string;
  },
): MiddlewareHandler {
  return describeAudit({
    ...auditOperation(operation),
    ...(target ? { target } : {}),
  });
}

/** Where a handler leaves the identifiers its audit record names once it succeeded. */
const AUDIT_TARGETS = 'approvalFlowsAuditTargets';

/** Names what a successful request changed in its audit record, such as the people of a handover. */
export function setAuditTargets(
  c: Context,
  targets: Omit<AuditTargets, 'targets'> & { targets: AuditTarget[] },
): void {
  c.set(AUDIT_TARGETS as never, targets as never);
}

/** Like `audited`, with the targets the handler set through `setAuditTargets` replacing `target` after success. */
export function auditedWithResult(
  operation: AuditedOperation,
  target?: (c: Parameters<MiddlewareHandler>[0]) => AuditTarget,
): MiddlewareHandler {
  return describeAudit({
    ...auditOperation(operation),
    ...(target ? { target } : {}),
    resolveTargets: (_result, c) =>
      c.get(AUDIT_TARGETS as never) as AuditTargets | undefined,
  });
}

function auditOperation(operation: AuditedOperation) {
  return {
    resource: 'approvalFlows',
    action: `approvalFlows.${operation}`,
    operationName: {
      ns: PACKAGE_NAME,
      key: `audit.operations.${operation}`,
      defaultValue: notificationsEnUS.audit.operations[operation],
    },
  };
}
