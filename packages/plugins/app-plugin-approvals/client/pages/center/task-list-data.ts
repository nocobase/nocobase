/** What the approval center's lists share besides components: their queries, card links and status badges. */
import { resolveAppBase } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type SyntheticEvent,
} from 'react';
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
  /** Called just before a card opens its document, such as to remember where the list was. */
  beforeOpen?: () => void,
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
      if (!item) return;
      beforeOpen?.();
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

/** Where a list was left when one of its cards opened a document: its search, page and scroll position. */
export interface ListReturn {
  readonly top: number;
  readonly q?: string;
  readonly page?: number;
}

const LIST_RETURN_KEY = 'approvalFlows.listReturn:';

/** The element the list scrolls in: the application's page region, or the document. */
function scrollerOf(node: Element | null): Element | null {
  for (
    let parent = node?.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    const { overflowY } = getComputedStyle(parent);
    if (
      (overflowY === 'auto' || overflowY === 'scroll') &&
      parent.scrollHeight > parent.clientHeight
    )
      return parent;
  }
  return globalThis.document?.scrollingElement ?? null;
}

/**
 * The key a list at `url` (the address a document returns to) is remembered under in this tab: per application and
 * person, so that someone signing in after another person in the same tab never gets their search back. `undefined`
 * while it is not settled who is signed in, when nothing is read or written.
 */
export function useListReturnKey(url: string): string | undefined {
  const { session, isPending, pendingSessionToken } = useAuthentication();
  if (!session || isPending || pendingSessionToken) return undefined;
  return `${LIST_RETURN_KEY}${JSON.stringify([resolveAppBase(), session.user.id, url])}`;
}

/**
 * Remembers under `key` (`useListReturnKey`) where the list was when a card opened a document; the list reads it once
 * when it shows again, by the back button or the document's link alike.
 */
export function saveListReturn(
  key: string | undefined,
  node: Element | null,
  state: Omit<ListReturn, 'top'>,
): void {
  if (key === undefined) return;
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ ...state, top: scrollerOf(node)?.scrollTop ?? 0 }),
    );
  } catch {
    // Without session storage the list opens at its top.
  }
}

/** Where the list was left under `key` (`saveListReturn`), read once it is known and then forgotten. */
export function useListReturn(key: string | undefined): ListReturn | undefined {
  const saved = useMemo(() => {
    if (key === undefined) return undefined;
    try {
      const value = JSON.parse(
        sessionStorage.getItem(key) ?? 'null',
      ) as ListReturn | null;
      return value && typeof value.top === 'number' ? value : undefined;
    } catch {
      return undefined;
    }
  }, [key]);
  useEffect(() => {
    if (key === undefined) return;
    try {
      sessionStorage.removeItem(key);
    } catch {
      // Nothing was stored.
    }
  }, [key]);
  return saved;
}

/**
 * Scrolls back to `top` once the list has loaded, then calls `onDone`, so that a list shown for another filter starts
 * at its top.
 */
export function useRestoreScroll(
  ref: RefObject<Element | null>,
  top: number | undefined,
  loaded: boolean,
  onDone: () => void,
): void {
  const doneRef = useRef(onDone);
  useLayoutEffect(() => {
    doneRef.current = onDone;
  });
  useLayoutEffect(() => {
    if (top === undefined || !loaded) return;
    const scroller = ref.current ? scrollerOf(ref.current) : null;
    if (scroller) scroller.scrollTop = top;
    doneRef.current();
  }, [ref, top, loaded]);
}

/** A list's search by title or number (`ListToolbar`), which "Clear filters" empties. */
export interface ListSearchState {
  readonly q: string;
  readonly setQ: (value: string) => void;
  /** Changes when the search is cleared from outside its box, which then starts empty. */
  readonly resetKey: number;
  readonly clear: () => void;
}

/** The list's search, starting from `initial`, such as the search a list had when one of its cards was opened. */
export function useListSearch(initial = ''): ListSearchState {
  const [q, setQ] = useState(initial);
  const [resetKey, setResetKey] = useState(0);
  return {
    q,
    setQ,
    resetKey,
    clear: () => {
      setQ('');
      setResetKey((key) => key + 1);
    },
  };
}
