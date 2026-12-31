import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { centerSchemas } from './schemas.js';
import {
  apiErrorResponse,
  apiErrorResponses,
  dataResponse,
  type ApiResponseObject,
} from '@nocobase/app-server/router';
import type { ApprovalDocument } from '../../shared/views.js';
import { viewerOf } from './http.js';

export const PARTICIPANTS =
  'Needs no business action: the approval’s initiators, the document’s applicant and its task assignees decide.';

export const precondition = (
  reasons: string,
): Record<number, ApiResponseObject> => ({
  400: apiErrorResponse(400, reasons),
});

export const changed: Record<number, ApiResponseObject> = {
  409: apiErrorResponse(
    409,
    'The document changed meanwhile (`DOCUMENT_CHANGED`): refresh it and try again. A reused request with a different intent or an unverifiable start returns `REQUEST_ID_REUSED`.',
  ),
};

export const notFound = (what: string): Record<number, ApiResponseObject> => ({
  404: apiErrorResponse(404, what),
});

export const decided = (
  body: Record<string, unknown>,
): Record<string, unknown> => ({
  ...(body['revision'] !== undefined ? { revision: body['revision'] } : {}),
  ...(body['comment'] !== undefined ? { comment: body['comment'] } : {}),
  ...(body['values'] !== undefined ? { values: body['values'] } : {}),
});

export const assignee =
  'The task’s assignee; returns the document as the caller now sees it, the task, and the next pending task.';

export const requestIdOf = (body: Record<string, unknown>) =>
  body['requestId'] as string;

export const valuesOf = (body: Record<string, unknown>) =>
  body['values'] as Record<string, unknown> | undefined;

/** Applies one transition using the authenticated document viewer. */
export type RunDocumentAction = (
  documentId: string,
  viewer: Awaited<ReturnType<typeof viewerOf>>,
  body: Record<string, unknown>,
) => Promise<ApprovalDocument>;

/** Shared response contracts for task actions. */
export const taskActionResponses = (
  app: AppPluginApplication,
): Record<number, ApiResponseObject> => ({
  200: dataResponse(centerSchemas(app).ActionResultSchema),
  ...apiErrorResponses,
  ...notFound('There is no such task (`TASK_NOT_FOUND`).'),
  ...precondition(
    'The task is not open (`TASK_NOT_PENDING`), the node does not offer this (`ACTION_NOT_ALLOWED`), a comment is required (`COMMENT_REQUIRED`), a field cannot be written here (`FIELD_NOT_WRITABLE`), or the document is not running (`INVALID_DOCUMENT_STATE`).',
  ),
  ...changed,
});

/** Shared response contracts for document actions. */
export const documentActionResponses = (
  app: AppPluginApplication,
): Record<number, ApiResponseObject> => ({
  200: dataResponse(centerSchemas(app).DocumentSchema),
  ...apiErrorResponses,
  ...notFound('There is no such document (`DOCUMENT_NOT_FOUND`).'),
  ...precondition(
    'The document’s status does not allow it (`INVALID_DOCUMENT_STATE`, `metadata.status`), or the approval is disabled (`APPROVAL_DISABLED`).',
  ),
  ...changed,
});
