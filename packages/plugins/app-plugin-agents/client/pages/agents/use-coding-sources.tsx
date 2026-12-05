/**
 * The Coding Agent side of "Add agent": the coding tools runtimes report as sources (`GET /api/agents/availableModels`,
 * grouped by tool). A tool a runtime has ready lists the models that have no agent yet, each with what the application
 * or the model catalog suggests it is good at; a tool that needs signing in, is too old or failed detection is
 * unavailable, with its command and a way to check again (`add-agent-coding.tsx`).
 */
import type { AgentTool } from '@nocobase/agent-protocol';
import { useTranslation } from '@nocobase/i18n/client';
import { useQueries, useQuery } from '@tanstack/react-query';

import type {
  AgentView,
  AvailableModel,
  AvailableModelGroup,
} from '../../../shared/agents.js';
import {
  agentNameOf,
  modelLabel,
  normalizeModel,
  providerQualified,
  TOOL_DISPLAY_NAMES,
  TOOL_LABELS,
} from '../../../shared/model-catalog.js';
import { agentsKeys } from '../../api/keys.js';
import { useSetting } from '../../hooks/use-access.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { modelSuggestion } from '../../model-suggestion.js';
import { ToolFix } from './add-agent-coding.js';
import type {
  AddedAgent,
  AddOutcome,
  AvailableSource,
  KindSources,
  SourceModel,
  UnavailableSource,
} from './add-agent-sources.js';
import { stateOf } from './agent-state.js';

/** One page holds every model of a tool the drawer lists. */
const ROWS_PAGE_SIZE = 200;
const keyOf = (tool: AgentTool, model: string) => `${tool}\u0000${model}`;

function rowName(row: AvailableModel): { label: string; id: string } {
  if (providerQualified(row.tool))
    return {
      label: modelLabel(row.tool, row.model),
      id: normalizeModel(row.tool, row.model),
    };
  const label = agentNameOf(row.tool, row.model, row.displayModel).replace(
    `${TOOL_LABELS[row.tool]} · `,
    '',
  );
  return { label, id: label === row.model ? '' : row.model };
}

export function useCodingSources({
  agents,
  active,
}: {
  readonly agents: readonly AgentView[];
  readonly active: boolean;
}): KindSources & {
  readonly canAddSource: boolean;
  readonly groups: readonly AvailableModelGroup[];
  readonly add: (keys: readonly string[]) => Promise<AddOutcome>;
} {
  const { t, i18n } = useTranslation();
  const api = useAgentsApi();
  const canManage = useSetting('agents.runners', 'manage');
  const groupsQuery = useQuery({
    queryKey: agentsKeys.availableModelGroups('', ''),
    queryFn: () => api.availableModelGroups({}),
    enabled: active,
  });
  const groups = groupsQuery.data?.data ?? [];
  const rowQueries = useQueries({
    queries: groups.map((group) => ({
      queryKey: agentsKeys.availableModelRows(group.tool, '', ''),
      queryFn: () =>
        api.availableModelRows(group.tool, {
          page: 1,
          pageSize: ROWS_PAGE_SIZE,
        }),
      enabled: active && group.modelCount > 0,
    })),
  });
  const rowsOf = (index: number): readonly AvailableModel[] =>
    rowQueries[index]?.data?.data ?? [];
  const recheck = () => {
    void groupsQuery.refetch();
    for (const query of rowQueries) void query.refetch();
  };

  const available: AvailableSource[] = [];
  const unavailable: UnavailableSource[] = [];
  const added: AddedAgent[] = [];
  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  groups.forEach((group, index) => {
    const rows = rowsOf(index);
    for (const row of rows) {
      const agent = row.agentId ? byId.get(row.agentId) : undefined;
      if (agent)
        added.push({
          id: agent.id,
          name: agent.name,
          state: stateOf(agent),
          modelId: row.model,
          auto: row.recommended,
        });
    }
    const runners = t('agents.available.runners', {
      count: group.runnerCount,
    });
    if (group.status === 'available') {
      available.push({
        id: group.tool,
        title: TOOL_DISPLAY_NAMES[group.tool],
        subtitle: runners,
        models: rows
          .filter((row) => !row.agentId && row.availability === 'available')
          .map((row): SourceModel => {
            const name = rowName(row);
            return {
              key: keyOf(row.tool, row.model),
              label: name.label,
              id: name.id,
              goodAt: modelSuggestion(row, i18n.language, t),
              tags: [],
            };
          }),
      });
      return;
    }
    unavailable.push({
      id: group.tool,
      title: TOOL_DISPLAY_NAMES[group.tool],
      subtitle: runners,
      reason: t(`agents.available.status.${group.status}`),
      models: rows.map((row) => rowName(row).label),
      fix: <ToolFix group={group} onRecheck={recheck} />,
    });
  });

  async function add(keys: readonly string[]): Promise<AddOutcome> {
    const rows = new Map(
      groups.flatMap((_group, index) =>
        rowsOf(index).map((row) => [keyOf(row.tool, row.model), row] as const),
      ),
    );
    type Result =
      | { readonly key: string; readonly agent: { readonly id: string } }
      | { readonly key: string; readonly error: unknown };
    const results = await Promise.all(
      keys.map(async (key): Promise<Result> => {
        const row = rows.get(key);
        try {
          if (!row) throw new Error(key);
          const goodAt = modelSuggestion(row, i18n.language, t).trim();
          const agent = await api.createRunnerAgent({
            tool: row.tool,
            model: row.model,
            ...(row.displayModel ? { displayModel: row.displayModel } : {}),
            description: goodAt || null,
            effort: null,
          });
          return { key, agent };
        } catch (error) {
          return { key, error };
        }
      }),
    );
    return {
      created: results.flatMap((result) =>
        'agent' in result ? [result.agent] : [],
      ),
      failed: new Map(
        results.flatMap((result) =>
          'error' in result ? [[result.key, result.error] as const] : [],
        ),
      ),
    };
  }

  const firstRowsLoading = rowQueries.some(
    (query) => query.isPending && query.fetchStatus !== 'idle',
  );
  return {
    loading:
      active &&
      ((!groupsQuery.data && !groupsQuery.isError) || firstRowsLoading),
    error: groupsQuery.isError && !groupsQuery.data ? groupsQuery.error : null,
    retry: () => void groupsQuery.refetch(),
    available,
    unavailable,
    added,
    canAddSource: canManage,
    groups,
    add,
  };
}
