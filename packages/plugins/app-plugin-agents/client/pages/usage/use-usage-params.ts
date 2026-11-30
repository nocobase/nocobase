/** The usage page's query as the URL holds it: the range, the grouping and the filters. */
import { useSearchParams } from 'react-router';

import type { UsageInclude, UsageQuery } from '../../../shared/reports.js';
import { defaultRange, readGroup } from './model.js';

export type UsageParams = UsageQuery & {
  readonly from: string;
  readonly to: string;
};

export type UpdateUsageParams = (
  changes: Readonly<Record<string, string | null>>,
) => void;

/** What the page adds to every report it reads. */
export const PAGE_INCLUDES: readonly UsageInclude[] = [
  'failedRuns',
  'dailyRuns',
  'conversations',
];

export function useUsageParams(): [UsageParams, UpdateUsageParams] {
  const [params, setParams] = useSearchParams();
  const fallback = defaultRange();
  const text = (name: string) => params.get(name) || undefined;
  const value: UsageParams = {
    from: text('from') ?? fallback.from,
    to: text('to') ?? fallback.to,
    groupBy: readGroup(params.get('groupBy')),
    ...(text('group') ? { groupId: text('group') } : {}),
    ...(text('agent') ? { agentId: text('agent') } : {}),
    ...(text('person') ? { userId: text('person') } : {}),
    include: PAGE_INCLUDES,
  };
  const update: UpdateUsageParams = (changes) => {
    const next = new URLSearchParams(params);
    for (const [name, change] of Object.entries(changes))
      if (change) next.set(name, change);
      else next.delete(name);
    setParams(next, { replace: true });
  };
  return [value, update];
}
