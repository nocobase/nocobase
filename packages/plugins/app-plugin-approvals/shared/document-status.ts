import type { ApprovalDocumentSummary, DocumentState } from './views.js';

/** The states in which a document has not ended. */
export const OPEN_DOCUMENT_STATES: readonly DocumentState[] = [
  'draft',
  'running',
  'returned',
];

/**
 * The key a document's status is worded with (`center.status.<key>`): its state, except that a document its applicant
 * withdrew to change reads `withdrawnToRevise` instead of `returned`.
 */
export function documentStatusKey(
  document: Pick<ApprovalDocumentSummary, 'status' | 'revisionCause'>,
): string {
  return document.status === 'returned' && document.revisionCause === 'withdraw'
    ? 'withdrawnToRevise'
    : document.status;
}
