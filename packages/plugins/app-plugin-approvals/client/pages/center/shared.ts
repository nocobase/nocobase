import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { COUNTS_QUERY_KEY } from '#hooks/use-task-counts';
import type { CenterBox } from '../../paths.js';

/** Where a document page returns to: the list it was opened from, with its filters (ui.md 4.4). */
export interface DocumentLinkState {
  readonly from: string;
  readonly box?: CenterBox;
  /** Opens the document with this operation's dialog, such as assigning from documents management. */
  readonly op?: string;
  /** The selected seat for an extension's picker. */
  readonly taskId?: string;
}

export const TASKS_QUERY_KEY = ['approvalFlows', 'tasks', 'list'] as const;
export const MINE_QUERY_KEY = ['approvalFlows', 'documents', 'mine'] as const;
export const DOCUMENT_QUERY_KEY = ['approvalFlows', 'document'] as const;

// Query's focus manager observes tab visibility. Two side-by-side windows can both stay visible.
export function useCopyFocus(enabled: boolean, documentId?: string): void {
  const client = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => {
      for (const queryKey of [
        COUNTS_QUERY_KEY,
        documentId ? [...DOCUMENT_QUERY_KEY, documentId] : TASKS_QUERY_KEY,
      ])
        void client.refetchQueries(
          { queryKey, type: 'active' },
          { cancelRefetch: false },
        );
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [client, enabled, documentId]);
}
