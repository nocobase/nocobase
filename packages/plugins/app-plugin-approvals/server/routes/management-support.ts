import {
  apiErrorResponse,
  type ApiResponseObject,
} from '@nocobase/app-server/router';
import type { Context, MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { BusinessKey } from '../../shared/access.js';
import type { ManagementActor } from '../definitions/management.js';
import { MAX_ARCHIVE_SIZE } from '../definitions/packages.js';
import type { ImportResult } from '../definitions/service.js';
import { ApprovalFlowsError } from '../errors.js';

import {
  holds,
  requireAction,
  viewerOf,
  type ApprovalFlowsEnv,
} from './http.js';
import type { ImportResultView } from './management-schemas.js';

/** An uploaded package: the archive limit with room for the multipart envelope. */
export const importLimit: MiddlewareHandler = bodyLimit({
  maxSize: MAX_ARCHIVE_SIZE + 64 * 1024,
  onError: () => {
    throw invalidPackage('The approval package is too large.');
  },
});

export function invalidPackage(message: string): ApprovalFlowsError {
  return new ApprovalFlowsError('INVALID_PACKAGE', message);
}

export function importResultView(result: ImportResult): ImportResultView {
  return {
    key: result.key,
    status: result.status,
    version:
      result.versionNo !== undefined && result.state !== undefined
        ? { no: result.versionNo, state: result.state }
        : null,
    activated: result.activated,
    ...(result.changes ? { changes: result.changes } : {}),
    problems: result.problems,
    unknownUsers: result.unknownUsers.map((user) => ({
      nodeKey: user.node,
      username: user.username,
    })),
    missing: result.missingEnv.map((item) => ({
      nodeKey: item.node,
      field: item.field,
    })),
  };
}

export const notFound: Record<number, ApiResponseObject> = {
  404: apiErrorResponse(
    404,
    'There is no such approval (`APPROVAL_FLOW_NOT_FOUND`) or version (`VERSION_NOT_FOUND`).',
  ),
};
export const draftChanged: Record<number, ApiResponseObject> = {
  409: apiErrorResponse(
    409,
    'The version changed (DRAFT_CHANGED), was frozen (VERSION_FROZEN), is in use and cannot be edited by an agent (VERSION_ACTIVE), or is busy (APPROVAL_BUSY).',
  ),
};
export const precondition = (
  reasons: string,
): Record<number, ApiResponseObject> => ({
  400: apiErrorResponse(400, reasons),
});

/** Requires `key` (and the actions it implies). */
export function requires(
  key: BusinessKey,
  ...implied: readonly BusinessKey[]
): MiddlewareHandler<ApprovalFlowsEnv> {
  return async (c, next) => {
    await requireAction(c, key, ...implied);
    await next();
  };
}

export async function actorOf(
  c: Context<ApprovalFlowsEnv>,
): Promise<ManagementActor> {
  const viewer = await viewerOf(c);
  return {
    id: viewer.id,
    authorization: viewer.authorization,
    canConfigure: await holds(
      c,
      'approvalFlows.flows/view',
      'approvalFlows.flows/configure',
    ),
    canActivate: await holds(
      c,
      'approvalFlows.flows/view',
      'approvalFlows.flows/manage',
    ),
    // Interface code is an extension's: without one there is nothing that writes it.
    canCode:
      (await c
        .get('approvalExtensions')
        ?.canCode?.((...keys) => holds(c, ...keys))) === true,
    viaAgent: c.get('viaAgent') === true,
    ...(viewer.locale ? { locale: viewer.locale } : {}),
  };
}

export const versionTarget = (
  c: Context,
): { collection: string; key: string } => ({
  collection: 'approvalFlowVersions',
  key: c.req.param('key') + '/v' + c.req.param('versionNo'),
});

export const flowTarget = (
  c: Context,
): { collection: string; key: string } => ({
  collection: 'approvalFlows',
  key: c.req.param('key') ?? '',
});

export const filePath = (c: Context): string => {
  const raw = c.req.param('path') ?? '';
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};
