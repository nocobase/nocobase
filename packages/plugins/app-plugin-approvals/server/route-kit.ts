/** Schemas and shared middleware used by application-owned approval route copies. */
export * from './routes/schemas.js';
export * from './routes/management-schemas.js';

export {
  approvalRouter,
  audited,
  auditedWithResult,
  setAuditTargets,
  DOMAIN,
  hasPersonalSession,
  holds,
  requireAction,
  tags,
  viewerOf,
  type ApprovalFlowsEnv,
} from './routes/http.js';
export {
  approvalRouteMiddleware,
  communityRouteMetadata,
  jsonLimit,
  noStore,
  OPERATION_ACTIONS,
  OPERATION_ALTERNATIVES,
} from './routes/middleware.js';
export * from './routes/center-support.js';
export {
  actorOf,
  draftChanged,
  filePath,
  flowTarget,
  importLimit,
  importResultView,
  invalidPackage,
  notFound as managementNotFound,
  precondition as managementPrecondition,
  requires,
  versionTarget,
} from './routes/management-support.js';
import { COLLECTIONS } from '../shared/names.js';
export const ATTACHMENT_COLLECTION: string = COLLECTIONS.attachments;
export {
  canUpload,
  attachmentRef,
  orphanAttachmentCutoff,
  type AttachmentRow,
} from './documents/attachments.js';
export { ApprovalFlowsError } from './errors.js';

import type { Readable } from 'node:stream';
import { driveManagerToken } from '@nocobase/app-server/drive';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AttachmentRow } from './documents/attachments.js';

/** Opens the original file after the route has checked that its document is visible. */
export async function openAttachmentStream(
  app: AppPluginApplication,
  attachment: Pick<AttachmentRow, 'disk' | 'key'>,
): Promise<Readable> {
  const disk = await app.container
    .resolve(driveManagerToken)
    .useRecorded(attachment.disk);
  return disk.getStream(attachment.key);
}
