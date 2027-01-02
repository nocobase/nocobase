import { useQueryClient } from '@tanstack/react-query';
import {
  overlayEntryDepth,
  type NavigationAttempt,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import {
  NavigationType,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router';

import { useApprovalSlots } from '../../extensions/slots.js';
import { useApprovalFlowsTranslation } from '../../lib/i18n.js';
import type { ApprovalDocument } from '../../../shared/views.js';
import { CENTER_BOXES } from '../../paths.js';
import {
  COUNTS_QUERY_KEY,
  DOCUMENT_QUERY_KEY,
  TASKS_QUERY_KEY,
} from '../../lib/query-keys.js';

export {
  DOCUMENT_QUERY_KEY,
  MINE_QUERY_KEY,
  TASKS_QUERY_KEY,
} from '../../lib/query-keys.js';

/**
 * Where a document page returns to: the list it was opened from, with its filters (ui.md 4.4). An extension's list
 * (`ApprovalTaskBoxView`) names its own box, the menu entry to keep selected and the box's name for the breadcrumb.
 */
export interface DocumentLinkState {
  readonly from: string;
  /** The box the document was opened from: one of the center's (`CenterBox`) or an extension's. */
  readonly box?: string;
  /** The menu entry the document page keeps selected, a route name or `<packageName>:<name>` route ID. */
  readonly routeId?: string;
  /** The box's name in the document page's breadcrumb, for a box the center does not name itself. */
  readonly boxLabel?: string;
  /** Opens the document with this operation's dialog, such as assigning from documents management. */
  readonly op?: string;
  /** The selected seat for an extension's picker. */
  readonly taskId?: string;
}

/** What the breadcrumb calls a document: its title, or the approval a draft is for. */
export function documentName(
  document: ApprovalDocument | undefined,
): string | undefined {
  if (!document) return undefined;
  return document.status === 'draft'
    ? document.name
    : document.title.trim() || document.name;
}

/** A list's name: the center's own, or what its extension registered; `undefined` for a box nobody names. */
export function useBoxLabel(box: string | undefined): string | undefined {
  const { t } = useApprovalFlowsTranslation();
  const { t: tGlobal } = useTranslation();
  const { centerNavItems } = useApprovalSlots();
  if (!box) return undefined;
  if ((CENTER_BOXES as readonly string[]).includes(box))
    return t(`center.tabs.${box}`);
  const extension = centerNavItems.find((item) => item.key === box);
  if (!extension) return undefined;
  return extension.namespace
    ? tGlobal(extension.labelKey, { ns: extension.namespace })
    : t(extension.labelKey);
}

/** The history state of a document opened from its list, so the entry before it is that list. */
export const OPENED_FROM_LIST = { approvalOpenedFromList: true } as const;

export function openedFromList(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    'approvalOpenedFromList' in state &&
    state.approvalOpenedFromList === true
  );
}

/**
 * A link back to the list, such as the breadcrumb's, adds a second entry of it over the one the document was opened
 * from. This returns to that first entry, so one more Back leaves the list.
 */
export function useSingleListEntry(showsDocument: boolean): void {
  const location = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const previous = useRef({ showsDocument, state: location.state as unknown });
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { showsDocument, state: location.state };
    if (
      showsDocument ||
      !from.showsDocument ||
      action === NavigationType.Pop ||
      !openedFromList(from.state)
    )
      return;
    // The document's entry is right after the list's, under those of the overlays open on it.
    const entries = overlayEntryDepth(from.state) + 1;
    void navigate(-(action === NavigationType.Push ? entries + 1 : entries));
  }, [showsDocument, location, action, navigate]);
}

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

/**
 * Whether a navigation leaves the document where it is beside its list, such as choosing its row again. The list starts
 * over for another approval or tab, and the document with it.
 */
export function useStaysOnDocument(
  id: string | undefined,
  taskId: string | undefined,
): (destination: NonNullable<NavigationAttempt['destination']>) => boolean {
  const { pathname, search } = useLocation();
  return useCallback(
    (destination) => {
      const from = new URLSearchParams(search);
      const to = new URLSearchParams(destination.search);
      return (
        destination.pathname === pathname &&
        id !== undefined &&
        to.get('item') === id &&
        (to.get('task') ?? undefined) === taskId &&
        ['approval', 'status'].every((name) => to.get(name) === from.get(name))
      );
    },
    [pathname, search, id, taskId],
  );
}

/** Tells the document's owner while it holds input, or an action under way, that a newer version must not replace. */
export function useHoldDocument(
  holds: boolean,
  onHold: ((holds: boolean) => void) | undefined,
): void {
  useLayoutEffect(() => {
    if (!holds || !onHold) return undefined;
    onHold(true);
    return () => onHold(false);
  }, [holds, onHold]);
}
