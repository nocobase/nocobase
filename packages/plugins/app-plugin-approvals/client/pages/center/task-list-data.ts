/** What the approval center's lists share besides components: their queries, card links and status badges. */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type SyntheticEvent } from 'react';
import { useNavigate } from 'react-router';

import type {
  ApprovalDocumentSummary,
  ApprovalPageAssets as RuntimeModuleAssets,
  ApprovalTaskGroups,
} from '../../../shared/views.js';
import { documentStatusKey } from '../../../shared/document-status.js';
import { useApprovalSlots } from '#extensions/slots';
import type {
  TaskBadgeVariant,
  TaskCardData,
} from '#extensions/nocobase-task-center-ui/index';
import { useApprovalApi } from '#hooks/use-approval-api';
import type { useTaskCounts } from '#hooks/use-task-counts';
import { useApprovalFlowsTranslation, type Translate } from '#lib/i18n';
import { documentPagePath } from '../../paths.js';
import {
  MINE_QUERY_KEY,
  TASKS_QUERY_KEY,
  type DocumentLinkState,
} from './shared.js';

export const PAGE_SIZE = 20;

const DOCUMENT_VARIANTS: Readonly<Record<string, TaskBadgeVariant>> = {
  draft: 'outline',
  running: 'secondary',
  returned: 'secondary',
  withdrawnToRevise: 'secondary',
  approved: 'default',
  rejected: 'destructive',
  withdrawn: 'outline',
  terminated: 'outline',
};

const GROUPS_QUERY_KEY = [...TASKS_QUERY_KEY, 'groups'] as const;

/** The approvals under each source; refreshed with the lists when the counts change (`useRefreshOnCounts`). */
export function useTaskGroups(): ApprovalTaskGroups | undefined {
  const { i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const { data } = useQuery({
    queryKey: [...GROUPS_QUERY_KEY, i18n.language],
    queryFn: () => api.taskGroups(i18n.language),
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });
  return data;
}

/**
 * The header counts are how a new task, copy, vacant seat or handled task announces itself (polled, and at
 * once on an in-app notification). When they change, the navigation and the open list are read again with their
 * filters, the loaded pages included.
 */
export function useRefreshOnCounts(
  counts: ReturnType<typeof useTaskCounts>,
): void {
  const queryClient = useQueryClient();
  const revision = counts ? JSON.stringify(counts) : undefined;
  const seen = useRef(revision);
  useEffect(() => {
    if (revision === undefined) return;
    const previous = seen.current;
    seen.current = revision;
    if (previous === undefined || previous === revision) return;
    void queryClient.invalidateQueries({ queryKey: TASKS_QUERY_KEY });
    void queryClient.invalidateQueries({ queryKey: MINE_QUERY_KEY });
  }, [revision, queryClient]);
}

export interface ListCard {
  readonly card: TaskCardData;
  readonly documentId: string;
  readonly ui?: RuntimeModuleAssets | null;
  /** Opens the document with an operation's dialog, such as naming someone for a vacant seat. */
  readonly open?: Pick<DocumentLinkState, 'op' | 'taskId'>;
}

/**
 * Opens a card's document with the list as where to return to, and fetches the page it opens on ahead while the card
 * is hovered or focused (package.md 6.3).
 */
export function useCardLinks(
  cards: readonly ListCard[],
  state: DocumentLinkState,
): {
  open: (card: TaskCardData) => void;
  handlers: {
    onPointerOver: (event: SyntheticEvent) => void;
    onFocusCapture: (event: SyntheticEvent) => void;
  };
} {
  const approvalClientSlots = useApprovalSlots();
  const navigate = useNavigate();
  const byId = new Map(cards.map((item) => [item.card.id, item]));
  const itemOf = (event: SyntheticEvent): ListCard | undefined => {
    const id = (event.target as Element | null)
      ?.closest?.('[data-task]')
      ?.getAttribute('data-task');
    return id ? byId.get(id) : undefined;
  };
  const preload = (event: SyntheticEvent): void => {
    const ui = itemOf(event)?.ui;
    if (ui) for (const preload of approvalClientSlots.preload) preload(ui);
  };
  return {
    open: (card: TaskCardData): void => {
      const item = byId.get(card.id);
      if (item)
        void navigate(documentPagePath(item.documentId), {
          state: { ...state, ...item.open },
        });
    },
    handlers: { onPointerOver: preload, onFocusCapture: preload },
  };
}

export function documentStatus(
  t: Translate,
  document: ApprovalDocumentSummary,
): { statusLabel: string; statusVariant: TaskBadgeVariant } {
  // The badge stays short so a phone keeps the title; the current step is in the summary.
  const status = documentStatusKey(document);
  return {
    statusLabel: t(`center.status.${status}`, { defaultValue: status }),
    statusVariant: DOCUMENT_VARIANTS[status] ?? 'outline',
  };
}
