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

import type { ApprovalFlowsEnv } from './http.js';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

const JSON_LIMIT = 256 * 1024;

/**
 * The business action each operation needs, which is what opens it to an agent given that action. The others — starting,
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
    approvalFlowsEnableVersion: 'approvalFlows.flows/manage',
    approvalFlowsPatchSettings: 'approvalFlows.flows/manage',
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
};

const COMMANDS: Readonly<Record<string, CliRouteOptions>> = {
  approvalFlowsListFlows: {
    command: 'approvals list',
    columns: ['key', 'name', 'category'],
  },
  approvalFlowsGetFlow: { command: 'approvals get' },
  approvalFlowsPatchSettings: {
    command: 'approvals settings update',
    bodyFile: 'file',
  },
  approvalFlowsDeleteFlow: {
    command: 'approvals delete',
    confirm: 'Delete this approval?',
  },
  approvalFlowsListVersions: {
    command: 'approvals versions list',
    columns: ['no', 'source', 'state', 'current', 'createdAt'],
  },
  approvalFlowsGetVersion: { command: 'approvals versions get' },
  approvalFlowsEnableVersion: {
    command: 'approvals versions enable',
    confirm:
      'Enable this approval version? Submissions open by default. Use --no-enable-flow to preserve the current submission setting.',
  },
  approvalFlowsEditVersionEnv: {
    command: 'approvals versions env set',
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
    columns: ['id', 'title', 'status', 'currentNodeName'],
  },
  approvalFlowsGetDocument: { command: 'approvals documents get' },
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
  if (requiresAny)
    return {
      security: credentialRouteSecurity,
      'x-cli': {
        ...(COMMANDS[operationId] ?? { hidden: true }),
        requiresAny,
      },
    };
  const action = OPERATION_ACTIONS[operationId];
  if (!action)
    return {
      security: [{ cookieAuth: [] }, { apiKeyAuth: [] }],
      'x-cli': { hidden: true, identities: ['person'] },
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

/** Applies scoped sign-in, the approval agent gate, and authorization to each endpoint. */
export function approvalRouteMiddleware(app: AppPluginApplication): {
  operation: (operationId: string) => {
    operationId: string;
    security: Record<string, string[]>[];
    'x-cli': CliRouteOptions | false;
  };
  auth: MiddlewareHandler<ApprovalFlowsEnv>;
  authz: MiddlewareHandler<ApprovalFlowsEnv>;
} {
  const { container } = app;
  // Scoped credentials are accepted because every route checks its business action through the authorization
  // plugin; an agent's credential is then held to what the agent was given as well.
  const authenticate = container.resolve(authenticationToken).required({
    scopedKeys: true,
  }) as unknown as MiddlewareHandler<ApprovalFlowsEnv>;
  const extensions = container.has(approvalExtensionsToken)
    ? container.resolve(approvalExtensionsToken)
    : undefined;
  const gate: MiddlewareHandler<ApprovalFlowsEnv> =
    extensions?.requestGate ?? (async (_c, next) => next());
  const auth: MiddlewareHandler<ApprovalFlowsEnv> = (c, next) =>
    authenticate(c, async () => {
      await gate(c, async () => {
        if (extensions) c.set('approvalExtensions', extensions);
        const allowed = await extensions?.requestScope?.(c.get('auth'));
        const credential = c.get('auth')?.credential;
        if (allowed) c.set('approvalRunActions', allowed);
        else if (credential)
          c.set('approvalRunActions', await credentialActions(c, credential));
        // Whoever bounds the request, an extension included, the history says an agent made it.
        if (credential) c.set('viaAgent', true);
        await next();
      });
    });
  const authz: MiddlewareHandler<ApprovalFlowsEnv> = container.has(
    authorizationToken,
  )
    ? (container
        .resolve(authorizationToken)
        .middleware() as unknown as MiddlewareHandler<ApprovalFlowsEnv>)
    : async (_c, next) => next();
  return {
    auth,
    authz,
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
