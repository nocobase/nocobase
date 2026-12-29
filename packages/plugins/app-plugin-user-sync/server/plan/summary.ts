import type { RunResult } from '../../shared/contracts.js';
import type { ItemResult, RunCounts } from '../../shared/runs.js';

export function countResults(
  results: Iterable<ItemResult | null>,
): Record<ItemResult, number> {
  const counts: Record<ItemResult, number> = {
    create: 0,
    link: 0,
    update: 0,
    error: 0,
    ignore: 0,
    reminder: 0,
  };
  for (const result of results) if (result) counts[result] += 1;
  return counts;
}

export function writtenCount(
  counts: Pick<RunCounts, 'created' | 'linked' | 'updated'>,
): number {
  return counts.created + counts.linked + counts.updated;
}

/** The result of a sync that went through all of its items. Ignored items and reminders do not affect it. */
export function resultOf(counts: RunCounts): RunResult {
  if (counts.errors === 0) return 'success';
  return writtenCount(counts) > 0 ? 'partial' : 'failed';
}
