/**
 * What each source of the approval center offers beside its list: the tabs, what a tab asks the server for and the
 * number it carries. The numbers come from `tasks/groups`, the same as in the sidebar, so the two always agree.
 */
import type {
  ApprovalTaskGroup,
  ApprovalTaskGroups,
  TaskResult,
} from '../../../shared/views.js';
import type { CenterBoxTab } from '../../extensions/slots.js';

/** The active items of a source, or of one approval in it. */
export interface BoxTotals {
  readonly count: number;
  readonly alert: number;
  /** The viewer's own drafts, in neither `count` nor `alert`. */
  readonly drafts: number;
  /** Those of `alert` that are drafts the viewer was asked to submit. */
  readonly toSubmit: number;
}

export interface BoxFilter {
  readonly result?: TaskResult;
  readonly read?: boolean;
  /** Document statuses, for "Started by me". */
  readonly documents?: string;
}

export interface BoxTab {
  /** The `status` parameter in the address; `all` leaves it out. */
  readonly value: string;
  /** A key of this plugin, unless the source is an extension's and names its own namespace. */
  readonly labelKey: string;
  readonly filter?: BoxFilter;
  readonly count?: (totals: BoxTotals) => number;
  /** How many of `count` need the viewer first, drawn in red. */
  readonly alert?: (totals: BoxTotals) => number;
}

const all: BoxTab = { value: 'all', labelKey: 'center.statusTabs.all' };

const TABS: Readonly<Record<string, readonly BoxTab[]>> = {
  pending: [all],
  mine: [
    all,
    {
      value: 'running',
      labelKey: 'center.statusTabs.inProgress',
      filter: { documents: 'running' },
      count: ({ count, alert }) => count - alert,
    },
    {
      value: 'returned',
      labelKey: 'center.statusTabs.returned',
      filter: { documents: 'returned' },
      count: ({ alert, toSubmit }) => alert - toSubmit,
      alert: ({ alert, toSubmit }) => alert - toSubmit,
    },
    {
      value: 'draft',
      labelKey: 'center.statusTabs.draft',
      filter: { documents: 'draft' },
      count: ({ drafts, toSubmit }) => drafts + toSubmit,
      alert: ({ toSubmit }) => toSubmit,
    },
    {
      value: 'closed',
      labelKey: 'center.statusTabs.finished',
      filter: { documents: 'approved,rejected,withdrawn,terminated' },
    },
  ],
  done: [
    all,
    ...(['approved', 'rejected', 'returned'] as const).map((result) => ({
      value: result,
      labelKey: `center.resultTabs.${result}`,
      filter: { result },
    })),
  ],
  cc: [
    all,
    {
      value: 'unread',
      labelKey: 'center.statusTabs.unread',
      filter: { read: false },
      count: ({ count }) => count,
    },
    {
      value: 'read',
      labelKey: 'center.statusTabs.read',
      filter: { read: true },
    },
  ],
};

/** Values older links and bookmarks carry in `status`. */
const ALIASES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  mine: { pending: 'running' },
  cc: { pending: 'unread', closed: 'read' },
};

export function boxTabs(
  box: string,
  extension?: readonly CenterBoxTab[],
): readonly BoxTab[] {
  if (TABS[box]) return TABS[box];
  return (extension ?? []).map(({ value, labelKey, alert, count }) => {
    if (!count) return { value, labelKey };
    const number = (totals: BoxTotals): number =>
      count === 'rest' ? totals.count - totals.alert : totals[count];
    return {
      value,
      labelKey,
      count: number,
      ...(alert ? { alert: number } : {}),
    };
  });
}

export function boxTabOf(
  tabs: readonly BoxTab[],
  box: string,
  value: string | null,
): BoxTab {
  const name = value ? (ALIASES[box]?.[value] ?? value) : 'all';
  return tabs.find((tab) => tab.value === name) ?? tabs[0] ?? all;
}

export const groupsOf = (
  groups: ApprovalTaskGroups | undefined,
  box: string,
): readonly ApprovalTaskGroup[] =>
  (
    groups as Readonly<Record<string, readonly ApprovalTaskGroup[]>> | undefined
  )?.[box] ?? [];

/** The totals of a source, or of `approvalKey` in it. */
export function totalsOf(
  groups: ApprovalTaskGroups | undefined,
  box: string,
  approvalKey = '',
): BoxTotals {
  const totals = { count: 0, alert: 0, drafts: 0, toSubmit: 0 };
  for (const group of groupsOf(groups, box)) {
    if (approvalKey && group.approvalKey !== approvalKey) continue;
    totals.count += group.count;
    totals.alert += group.alert ?? 0;
    totals.drafts += group.drafts ?? 0;
    totals.toSubmit += group.toSubmit ?? 0;
  }
  return totals;
}
