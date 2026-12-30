import {
  authenticationToken,
  type AuthSession,
} from '@nocobase/app-plugin-authentication';
import { credentialRouteSecurity } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  apiBodyLimitMiddleware,
  declaredRouteActionsOf,
  type CliRouteOptions,
} from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';
import {
  IMPLIED_KEYS,
  type CommunityBusinessKey,
} from '../../shared/access.js';
import { ApprovalFlowsError } from '../errors.js';
import { approvalExtensionsToken } from '../tokens.js';

import { requireAction, type ApprovalFlowsEnv } from './http.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const JSON_LIMIT = 256 * 1024;

/**
 * The business action each operation needs. The others — starting,
 * handling and reading one's own documents — need none, so nothing could be given to an agent for them and they stay
 * closed to it. `approvalFlowsExecuteAction` is among those: a registered action may be the assignee's or the applicant's.
 */
export const OPERATION_ACTIONS: Readonly<Record<string, CommunityBusinessKey>> =
  {
    approvalFlowsListFlows: 'approvalFlows.flows/view',
    approvalFlowsListFunctions: 'approvalFlows.flows/view',
    approvalFlowsGetFlow: 'approvalFlows.flows/view',
    approvalFlowsGetSettings: 'approvalFlows.flows/view',
    approvalFlowsGetVersion: 'approvalFlows.flows/view',
    approvalFlowsListDeliveries: 'approvalFlows.flows/view',
    approvalFlowsListFields: 'approvalFlows.flows/view',
    approvalFlowsListInitiators: 'approvalFlows.flows/view',
    approvalFlowsListNoticeTemplates: 'approvalFlows.flows/view',
    approvalFlowsListRoles: 'approvalFlows.flows/view',
    approvalFlowsListVersions: 'approvalFlows.flows/view',
    approvalFlowsCopyVersion: 'approvalFlows.flows/view',
    approvalFlowsEnableVersion: 'approvalFlows.flows/publish',
    approvalFlowsPatchSettings: 'approvalFlows.flows/publish',
    approvalFlowsEditVersionEnv: 'approvalFlows.flows/configure',
    approvalFlowsDeleteFlow: 'approvalFlows.flows/delete',
    approvalFlowsDeleteVersion: 'approvalFlows.flows/delete',
    approvalFlowsListDocuments: 'approvalFlows.documents/view',
    approvalFlowsGetDocument: 'approvalFlows.documents/view',
    approvalFlowsListDocumentEvents: 'approvalFlows.documents/view',
    approvalFlowsTerminateDocument: 'approvalFlows.documents/manage',
  };

/** The operations any one of several business actions opens; the handler checks which one the caller holds. */
export const OPERATION_ALTERNATIVES: Readonly<
  Record<string, readonly CommunityBusinessKey[]>
> = {
  // To assign them to an approval, or to pick people for others as a document manager.
  approvalFlowsListPeople: [
    'approvalFlows.flows/configure',
    'approvalFlows.documents/manage',
  ],
  // Definitions can be read-only here, so configuring people is enough to copy a version for new ones.
  approvalFlowsCopyVersion: [
    'approvalFlows.flows/configure',
    'approvalFlows.flows/manage',
  ],
};

const COMMANDS: Readonly<Record<string, CliRouteOptions>> = {
  approvalFlowsListFunctions: {
    command: 'approvals functions list',
    examples: ['approvals functions list'],
    columns: ['name', 'title', 'readOnly'],
  },
  approvalFlowsListRoles: {
    command: 'approvals roles list',
    examples: ['approvals roles list'],
    columns: ['key', 'title'],
  },
  approvalFlowsListTasks: {
    command: 'approvals tasks list',
    examples: ['approvals tasks list --box pending'],
    columns: ['task.id', 'document.title', 'task.nodeName', 'task.status'],
  },
  approvalFlowsListFlows: {
    command: 'approvals list',
    examples: ['approvals list'],
    columns: ['key', 'name', 'category'],
  },
  approvalFlowsEnableVersion: {
    command: 'approvals versions enable',
    examples: ['approvals versions enable expense 1 --revision 1'],
    confirm: 'Use this approval version?',
  },
  approvalFlowsPatchSettings: {
    command: 'approvals settings update',
    examples: [
      'approvals settings update expense --revision 1 --enabled=false',
    ],
    confirm: 'Update approval settings?',
  },
  approvalFlowsGetFlow: {
    command: 'approvals get',
    examples: ['approvals get expense'],
  },
  approvalFlowsDeleteFlow: {
    command: 'approvals delete',
    confirm: 'Delete this approval?',
  },
  approvalFlowsListVersions: {
    command: 'approvals versions list',
    examples: ['approvals versions list expense'],
    columns: ['no', 'source', 'state', 'current', 'createdAt'],
  },
  approvalFlowsGetVersion: {
    command: 'approvals versions get',
    examples: [
      'approvals versions get expense 1 --names-only',
      'approvals versions get expense 1 --paths flow.json,model.json',
    ],
  },
  approvalFlowsCopyVersion: { command: 'approvals versions copy' },
  approvalFlowsEditVersionEnv: {
    command: 'approvals versions env set',
    examples: [
      'approvals versions env set expense 1 --file people.json --names-only',
    ],
    bodyFile: 'file',
  },
  approvalFlowsDeleteVersion: {
    command: 'approvals versions delete',
    confirm: 'Delete this approval version?',
  },
  approvalFlowsListDeliveries: {
    command: 'approvals deliveries list',
    columns: ['channel', 'reference', 'outcome', 'versionNo', 'createdAt'],
  },
  approvalFlowsListDocuments: {
    command: 'approvals documents list',
    examples: ['approvals documents list'],
    columns: ['id', 'title', 'status', 'currentNodeName'],
  },
  approvalFlowsGetDocument: {
    command: 'approvals documents get',
    examples: ['approvals documents get 42'],
  },
  approvalFlowsListDocumentEvents: {
    command: 'approvals documents events list',
    columns: ['id', 'action', 'nodeName', 'at'],
  },
  approvalFlowsTerminateDocument: {
    command: 'approvals documents terminate',
    confirm: 'Terminate this approval document?',
  },
  approvalFlowsListPeople: {
    command: 'approvals people list',
    examples: ['approvals people list --q alex'],
    columns: ['id', 'nickname', 'username', 'email'],
  },
};

/**
 * How an operation is declared without an extension's own metadata: by the business action it needs. An extension's
 * `routeMetadata` calls it for the operations it does not change.
 */
export function communityRouteMetadata(operationId: string): {
  security: Record<string, string[]>[];
  'x-cli': CliRouteOptions;
} {
  const requiresAny = OPERATION_ALTERNATIVES[operationId];
  const action = OPERATION_ACTIONS[operationId];
  if (requiresAny)
    return {
      security: credentialRouteSecurity,
      'x-cli': {
        ...(COMMANDS[operationId] ?? { hidden: true }),
        ...(action ? { action } : {}),
        requiresAny,
      },
    };
  if (!action)
    return {
      security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
      'x-cli': {
        ...(COMMANDS[operationId] ?? { hidden: true }),
        identities: ['person'],
      },
    };
  const requiresAll = IMPLIED_KEYS[action];
  return {
    security: credentialRouteSecurity,
    'x-cli': {
      ...(COMMANDS[operationId] ?? { hidden: true }),
      action,
      ...(requiresAll ? { requiresAll } : {}),
    },
  };
}

/**
 * The actions an issued credential, such as an agent's, carries into the request: those it was given that its person
 * holds. Refuses it when the route's own are not all among them, however the person could reach the route themselves.
 */
async function credentialActions(
  context: Context<ApprovalFlowsEnv>,
  credential: NonNullable<NonNullable<AuthSession>['credential']>,
): Promise<ReadonlySet<string>> {
  const given = (await credential.actions?.()) ?? new Set<string>();
  const { action, requiresAll, requiresAny } = declaredRouteActionsOf(context);
  // An alternative counts only with the actions it requires, as `action` does through `requiresAll`.
  const usable = (key: string) =>
    [key, ...(IMPLIED_KEYS[key] ?? [])].every((each) => given.has(each));
  const missing =
    [...(requiresAll ?? []), ...(action ? [action] : [])].find(
      (key) => !given.has(key),
    ) ??
    (requiresAny?.length && !requiresAny.some(usable)
      ? requiresAny.join(' or ')
      : undefined);
  if (missing !== undefined)
    throw new ApprovalFlowsError(
      'PERMISSION_DENIED',
      `The ${missing} permission is required.`,
      { permission: missing },
    );
  return given;
}

/** Applies sign-in and authorization to each endpoint. */
export function approvalRouteMiddleware(app: AppPluginApplication): {
  operation: (operationId: string) => {
    operationId: string;
    security: Record<string, string[]>[];
    'x-cli': CliRouteOptions | false;
  };
  personalAuth: MiddlewareHandler<ApprovalFlowsEnv>;
  auth: MiddlewareHandler<ApprovalFlowsEnv>;
  authz: MiddlewareHandler<ApprovalFlowsEnv>;
} {
  const { container } = app;
  const authentication = container.resolve(authenticationToken);
  const authenticate = authentication.required({
    scopedKeys: true,
  }) as unknown as MiddlewareHandler<ApprovalFlowsEnv>;
  const extensions = container.has(approvalExtensionsToken)
    ? container.resolve(approvalExtensionsToken)
    : undefined;
  const personalAuth: MiddlewareHandler<ApprovalFlowsEnv> = (c, next) => {
    if (extensions) c.set('approvalExtensions', extensions);
    return (
      authentication.required() as unknown as MiddlewareHandler<ApprovalFlowsEnv>
    )(c, next);
  };
  const auth: MiddlewareHandler<ApprovalFlowsEnv> = (c, next) =>
    authenticate(c, async () => {
      if (extensions) c.set('approvalExtensions', extensions);
      const session = c.get('auth')!;
      const credential = session.credential;
      if (credential) {
        c.set('approvalRunActions', await credentialActions(c, credential));
        if (credential.scheme === 'runToken') c.set('viaAgent', true);
      } else if (await authentication.isScopedSession(session, c.req.raw)) {
        // Same-as-me keys also carry keyScope, but retain their owner's personal access.
        c.set('approvalScopedKey', true);
      }
      await next();
    });
  const authorize: MiddlewareHandler<ApprovalFlowsEnv> = container.has(
    authorizationToken,
  )
    ? (container
        .resolve(authorizationToken)
        .middleware() as unknown as MiddlewareHandler<ApprovalFlowsEnv>)
    : async (_c, next) => next();
  return {
    auth,
    personalAuth,
    authz: (c, next) =>
      authorize(c, async () => {
        if (c.get('approvalScopedKey') && !c.get('authz')?.identity.keyScope)
          throw new ApprovalFlowsError(
            'PERMISSION_DENIED',
            'The key scope is unavailable.',
          );
        // A route may also allow a participant in person. An issued credential
        // must hold the declared management action on both sides of its scope.
        if (c.get('approvalRunActions')) {
          const { action, requiresAll } = declaredRouteActionsOf(c);
          if (action) await requireAction(c, action, ...(requiresAll ?? []));
        }
        await next();
      }),
    operation: (operationId) => ({
      operationId,
      ...(extensions?.routeMetadata?.(operationId) ??
        communityRouteMetadata(operationId)),
    }),
  };
}

/** Limits approval requests that accept JSON. */
export const jsonLimit: MiddlewareHandler = apiBodyLimitMiddleware(JSON_LIMIT);

/** Keeps private approval responses out of shared caches. */
export const noStore: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('Cache-Control', 'private, no-store');
};
