/** The documents table's tabs (ui.md 5.15), the document statuses each lists and the orders it offers. */
import type { DocumentSort } from '../../../shared/views.js';

export const DOCUMENT_TABS = [
  'running',
  'returned',
  'finished',
  'all',
] as const;
export type DocumentTab = (typeof DOCUMENT_TABS)[number];

export const ADMIN_DOCUMENTS_QUERY_KEY = [
  'approvalFlows',
  'documents',
  'admin',
] as const;

/** The `status` filter of a tab; `undefined` lists every document. */
export function statusesOf(tab: DocumentTab): string | undefined {
  switch (tab) {
    case 'running':
      return 'running,returned';
    case 'returned':
      return 'returned';
    case 'finished':
      return 'approved,rejected,withdrawn,terminated';
    default:
      return undefined;
  }
}

/** The orders a tab offers, its default first: in flight the longest waiting, finished the latest ended. */
export function sortsOf(tab: DocumentTab): readonly DocumentSort[] {
  switch (tab) {
    case 'running':
    case 'returned':
      return ['waiting', 'submitted'];
    case 'finished':
      return ['ended', 'submitted'];
    default:
      return ['submitted', 'waiting', 'ended'];
  }
}
