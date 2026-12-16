/**
 * The Coding Agent side of "Add agent": the coding tools runtimes report as sources (`GET /api/agents/availableModels`,
 * grouped by tool), in the order the API lists them. A tool a runtime has ready lists its models, each with what the
 * application or the model catalog suggests it is good at, and those with an agent as added, a disabled one enabled
 * again when checked; a tool that needs signing in, is too old or failed detection lists its models but cannot be used
 * until fixed, with its command and a way to check again (`add-agent-coding.tsx`).
 */
import type { AgentTool } from '@nocobase/agent-protocol';
import { useTranslation } from '@nocobase/i18n/client';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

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
import { RedetectTool, ToolFix } from './add-agent-coding.js';
import {
  NotOfferedNow,
  problemLabel,
  toolProblem,
  type AddOutcome,
  type KindSources,
  type Source,
  type SourceEvents,
  type SourceModel,
} from './add-agent-sources.js';

/** The largest page the API answers; a tool with more models is read page by page until all are in. */
const ROWS_PAGE_SIZE = 200;

/** Every model of a tool, all pages of them, so a search and "Added" see past the first page. */
async function allRows(
  api: ReturnType<typeof useAgentsApi>,
  tool: AgentTool,
): Promise<AvailableModel[]> {
  const rows: AvailableModel[] = [];
  for (let page = 1; ; page += 1) {
    const answer = await api.availableModelRows(tool, {
      page,
      pageSize: ROWS_PAGE_SIZE,
    });
    rows.push(...answer.data);
    if (answer.data.length === 0 || page * ROWS_PAGE_SIZE >= answer.meta.total)
      return rows;
  }
}
const keyOf = (tool: AgentTool, model: string) => `${tool}\u0000${model}`;
const rowsKey = (tool: AgentTool) =>
  [...agentsKeys.availableModelRows(tool, '', ''), 'all'] as const;

function rowName(
  row: Pick<AvailableModel, 'tool' | 'model' | 'displayModel'>,
): { label: string; id: string } {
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
  events,
}: {
  readonly agents: readonly AgentView[];
  readonly active: boolean;
  readonly events: SourceEvents;
}): KindSources & {
  readonly canAddSource: boolean;
  readonly groups: readonly AvailableModelGroup[];
  readonly add: (keys: readonly string[]) => Promise<AddOutcome>;
} {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-agents');
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const canManage = useSetting('agents.runners', 'manage');
  const canRead = useSetting('agents.runners', 'read');
  const groupsQuery = useQuery({
    queryKey: agentsKeys.availableModelGroups('', ''),
    queryFn: () => api.availableModelGroups({}),
    enabled: active,
  });
  const groups = groupsQuery.data?.data ?? [];
  const rowQueries = useQueries({
    queries: groups.map((group) => ({
      queryKey: rowsKey(group.tool),
      queryFn: () => allRows(api, group.tool),
      enabled: active && group.modelCount > 0,
    })),
  });
  const rowsOf = (index: number): readonly AvailableModel[] =>
    rowQueries[index]?.data ?? [];
  // The available-models list counts only what a signed-in, ready tool reports, so a tool that cannot be used now
  // lists the models its runtimes reported for it. The runtime list carries no models: each runtime that offers such a
  // tool is read on its own, as the tool's fix reads it for the sign-in command.
  const blocked = new Set(
    groups
      .filter((group) => group.status !== 'available')
      .map((group) => group.tool),
  );
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
    enabled: active && blocked.size > 0,
  });
  const offering = (runners.data ?? []).filter((runner) =>
    runner.tools.some(
      (info) =>
        blocked.has(info.kind) &&
        (runner.enabledTools ?? [info.kind]).includes(info.kind),
    ),
  );
  const reports = useQueries({
    queries: offering.map((runner) => ({
      queryKey: agentsKeys.runner(runner.id),
      queryFn: () => api.runner(runner.id),
      enabled: active,
    })),
  });
  const reportedOf = (tool: AgentTool) => {
    const seen = new Map<string, string | undefined>();
    offering.forEach((runner, index) => {
      if (!(runner.enabledTools ?? [tool]).includes(tool)) return;
      for (const info of reports[index]?.data?.tools ?? [])
        if (info.kind === tool)
          for (const model of info.models ?? []) {
            const id = normalizeModel(tool, model.id);
            if (id && !seen.has(id)) seen.set(id, model.name);
          }
    });
    return seen;
  };

  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const sources: Source[] = groups.map((group, index) => {
    const ready = group.status === 'available';
    const models = rowsOf(index)
      // A model no runtime can run now is left out unless it has an agent; a tool that cannot be used lists them all.
      .filter(
        (row) => row.agentId || !ready || row.availability === 'available',
      )
      .map((row): SourceModel => {
        const name = rowName(row);
        const agent = row.agentId ? byId.get(row.agentId) : undefined;
        return {
          key: keyOf(row.tool, row.model),
          label: name.label,
          id: name.id,
          goodAt: modelSuggestion(row, i18n.language, t),
          tags: [],
          // Judged by the model itself: another model of the same tool may be online while this one is not.
          ...(ready && row.availability !== 'available'
            ? { unavailable: true }
            : {}),
          ...(row.agentId
            ? {
                agent: {
                  id: row.agentId,
                  name:
                    agent?.name ??
                    agentNameOf(row.tool, row.model, row.displayModel),
                  auto: row.recommended,
                  // Only one disabled by hand can be enabled here, which takes its revision from the list.
                  enabled: !(agent && agent.status === 'disabled'),
                },
              }
            : {}),
        };
      });
    if (!ready) {
      const listed = new Set(
        rowsOf(index).map((row) => normalizeModel(row.tool, row.model)),
      );
      for (const [model, displayModel] of reportedOf(group.tool))
        if (!listed.has(model)) {
          const name = rowName({ tool: group.tool, model, displayModel });
          models.push({
            key: keyOf(group.tool, model),
            label: name.label,
            id: name.id,
            goodAt: '',
            tags: [],
          });
        }
    }
    const base = {
      id: group.tool,
      title: TOOL_DISPLAY_NAMES[group.tool],
      subtitle: t('agents.available.runners', { count: group.runnerCount }),
      models,
    };
    if (!ready) {
      const problem = toolProblem(group.status, group.statusReason) ?? 'failed';
      return {
        ...base,
        problem: {
          label: problemLabel(t, problem),
          why: t(`agents.add.why.${problem}`),
          fix: <ToolFix group={group} events={events} />,
        },
        pageLink: false,
      };
    }
    return {
      ...base,
      problem: null,
      actions: (
        <RedetectTool
          tool={group.tool}
          variant='link'
          onDone={async () => {
            await queryClient.invalidateQueries({
              queryKey: agentsKeys.availableModelsAll,
            });
            events.onReady(
              group.tool,
              t('agents.add.fix.detected', {
                title: TOOL_DISPLAY_NAMES[group.tool],
              }),
            );
          }}
        />
      ),
      pageLink: canRead,
    };
  });

  async function add(keys: readonly string[]): Promise<AddOutcome> {
    // Read the chosen tools' models again rather than trust what the drawer opened with: a runtime may have gone
    // since a model was checked, and enabling or adding an agent for it would leave one nothing can run. The fresh
    // rows also replace the drawer's, so a model gone meanwhile shows as unavailable and drops out of the selection.
    const tools = [
      ...new Set(keys.map((key) => key.split('\u0000')[0] as AgentTool)),
    ];
    const read = await Promise.all(
      tools.map(async (tool) => {
        try {
          const fresh = await allRows(api, tool);
          queryClient.setQueryData(rowsKey(tool), fresh);
          return fresh;
        } catch (error) {
          return { tool, error };
        }
      }),
    );
    const unread = new Map(
      read.flatMap((item) =>
        'error' in item ? [[item.tool, item.error] as const] : [],
      ),
    );
    const rows = new Map(
      read.flatMap((item) =>
        'error' in item
          ? []
          : item.map((row) => [keyOf(row.tool, row.model), row] as const),
      ),
    );
    type Result =
      | {
          readonly key: string;
          readonly agent: { readonly id: string };
          readonly enabled: boolean;
        }
      | { readonly key: string; readonly error: unknown };
    const results = await Promise.all(
      keys.map(async (key): Promise<Result> => {
        const row = rows.get(key);
        const tool = key.split('\u0000')[0] as AgentTool;
        if (unread.has(tool)) return { key, error: unread.get(tool) };
        try {
          // Nothing is added or enabled for a model no runtime offers now.
          if (row?.availability !== 'available') throw new NotOfferedNow(key);
          // A model whose agent was disabled enables that agent again, its settings kept.
          const existing = row.agentId ? byId.get(row.agentId) : undefined;
          if (existing?.status === 'disabled') {
            await api.updateAgent(existing.id, {
              enabled: true,
              expectedRevision: existing.revision,
            });
            return { key, agent: { id: existing.id }, enabled: true };
          }
          const goodAt = modelSuggestion(row, i18n.language, t).trim();
          const agent = await api.createRunnerAgent({
            tool: row.tool,
            model: row.model,
            ...(row.displayModel ? { displayModel: row.displayModel } : {}),
            description: goodAt || null,
            effort: null,
          });
          return { key, agent, enabled: false };
        } catch (error) {
          return { key, error };
        }
      }),
    );
    const done = (enabled: boolean) =>
      results.flatMap((result) =>
        'agent' in result && result.enabled === enabled ? [result.agent] : [],
      );
    return {
      created: done(false),
      enabled: done(true),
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
    sources,
    canAddSource: canManage,
    groups,
    add,
  };
}
