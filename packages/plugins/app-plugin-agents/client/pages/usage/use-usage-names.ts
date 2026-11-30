/** The names the usage page shows: the filters' options, and what a breakdown row reads as. */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';

import type { UsageGroupBy, UsageRow } from '../../../shared/reports.js';
import { agentsKeys } from '../../api/keys.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useText } from '../../hooks/use-vocabulary.js';
import type { UsageParams } from './use-usage-params.js';

export interface Option {
  readonly id: string;
  readonly name: string;
}

/** The names the filters offer and their tags show. */
export function useFilterOptions(params: UsageParams): {
  readonly groups: readonly Option[];
  readonly agents: readonly Option[];
  readonly people: readonly Option[];
} {
  const api = useAgentsApi();
  const text = useText();
  const groups = useQuery({
    queryKey: agentsKeys.usageGroups(params.from, params.to),
    queryFn: () => api.usageGroups({ from: params.from, to: params.to }),
  });
  const agents = useQuery({
    queryKey: agentsKeys.agentNames,
    queryFn: () => api.agentNames(),
  });
  const people = useQuery({
    queryKey: agentsKeys.users,
    queryFn: () => api.users(),
  });
  return {
    groups: groups.data ?? [],
    agents: (agents.data ?? []).map((agent) => ({
      id: agent.id,
      name: text(agent.nameText, agent.name),
    })),
    people: people.data ?? [],
  };
}

/** What a row of `groupBy` reads as: its name, else its key as the page words it. */
export function useRowText(groupBy: UsageGroupBy): (row: UsageRow) => string {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const text = useText();
  const names = useQuery({
    queryKey: agentsKeys.agentNames,
    queryFn: () => api.agentNames(),
    enabled: groupBy === 'agent',
  });
  const agentText = new Map(
    (names.data ?? []).map((agent) => [
      agent.id,
      text(agent.nameText, agent.name),
    ]),
  );
  return (row) =>
    (groupBy === 'agent' ? agentText.get(row.key) : undefined) ??
    row.name ??
    (!row.key
      ? t(groupBy === 'group' ? 'usage.noGroup' : 'usage.unknown')
      : groupBy === 'tool'
        ? row.key === 'online'
          ? t('usage.onlineTool')
          : t(`tools.${row.key}`, { defaultValue: row.key })
        : groupBy === 'type'
          ? t(`agentTypes.${row.key}`, { defaultValue: row.key })
          : row.key);
}
