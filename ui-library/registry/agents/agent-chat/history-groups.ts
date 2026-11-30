import { chatIsRunning } from '@nocobase/app-plugin-agents/client/chat';
import type { ConversationSummary } from '@nocobase/app-plugin-agents/shared/conversations';

/** The conversation list's groups, in order: what waits for the viewer, what an agent is working on, the rest. */
export type HistoryGroup = 'waiting' | 'running' | 'recent';

export const HISTORY_GROUPS: readonly HistoryGroup[] = [
  'waiting',
  'running',
  'recent',
];

/** A conversation's group: one that needs its owner (`needsYou`) first, then one with a run in progress, then recent. */
export function historyGroup(item: ConversationSummary): HistoryGroup {
  if (item.needsYou) return 'waiting';
  if (chatIsRunning(item)) return 'running';
  return 'recent';
}

/** What a conversation's dot says: it waits for its owner, an agent works on it, its last turn failed, or nothing. */
export type ConversationStatus = 'waiting' | 'running' | 'failed' | null;

export function conversationStatus(
  item: Pick<ConversationSummary, 'needsYou' | 'execution' | 'run'>,
): ConversationStatus {
  if (item.needsYou)
    return item.needsYou.reason === 'failed' ? 'failed' : 'waiting';
  if (chatIsRunning(item)) return 'running';
  if (item.execution?.outcome === 'failed') return 'failed';
  return null;
}

/** The panel history's date groups, in order. */
export type DateGroup = 'today' | 'yesterday' | 'week' | 'earlier';

export const DATE_GROUPS: readonly DateGroup[] = [
  'today',
  'yesterday',
  'week',
  'earlier',
];

/** The date group of `at` seen from `now`, by the viewer's local days; a week is the last seven days. */
export function dateGroup(at: string, now: Date = new Date()): DateGroup {
  const day = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((day(now) - day(new Date(at))) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return 'week';
  return 'earlier';
}
