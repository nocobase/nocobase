/**
 * The draft a runtime's sheet edits across its overview and its coding tools: what it starts from, and the patch that
 * saves it or what is wrong with it.
 */
import { AGENT_TOOLS, type AgentTool } from '@nocobase/agent-protocol';

import {
  toolEnabled,
  type RunnerPatch,
  type RunnerSummary,
  type RunnerTrust,
} from '../../../shared/runners.js';
import {
  readToolSlots,
  toolSlotsDraft,
  type ToolSlotsDraft,
} from '../../lib/tool-slots.js';

export interface RunnerDraft {
  readonly name: string;
  readonly slots: string;
  readonly trust: RunnerTrust;
  readonly acceptJobs: boolean;
  readonly toolSlots: ToolSlotsDraft;
  readonly enabled: readonly AgentTool[];
}

export function runnerDraftOf(runner: RunnerSummary): RunnerDraft {
  return {
    name: runner.name,
    slots: String(runner.slots),
    trust: runner.trust,
    acceptJobs: runner.acceptJobs,
    toolSlots: toolSlotsDraft(runner.toolSlots ?? null),
    enabled: AGENT_TOOLS.filter((tool) => toolEnabled(runner, tool)),
  };
}

export interface RunnerDraftErrors {
  readonly name?: true;
  readonly slots?: true;
  readonly toolSlots?: true;
}

/** The patch that saves the draft, only what changed; or what is wrong with it. */
export function runnerDraftPatch(
  runner: RunnerSummary,
  draft: RunnerDraft,
):
  | { readonly patch: RunnerPatch; readonly errors?: undefined }
  | { readonly patch?: undefined; readonly errors: RunnerDraftErrors } {
  const count = Number(draft.slots);
  const limits = readToolSlots(draft.toolSlots, AGENT_TOOLS);
  const errors: RunnerDraftErrors = {
    ...(draft.name.trim() ? {} : { name: true as const }),
    ...(Number.isInteger(count) && count >= 1 && count <= 64
      ? {}
      : { slots: true as const }),
    ...(limits === undefined ? { toolSlots: true as const } : {}),
  };
  if (Object.keys(errors).length > 0) return { errors };
  const saved = runnerDraftOf(runner);
  return {
    patch: {
      ...(draft.name.trim() === runner.name ? {} : { name: draft.name.trim() }),
      ...(count === runner.slots ? {} : { slots: count }),
      ...(JSON.stringify(limits ?? null) ===
      JSON.stringify(runner.toolSlots ?? null)
        ? {}
        : { toolSlots: limits ?? null }),
      ...(draft.trust === runner.trust ? {} : { trust: draft.trust }),
      ...(draft.acceptJobs === runner.acceptJobs
        ? {}
        : { acceptJobs: draft.acceptJobs }),
      ...(JSON.stringify(draft.enabled) === JSON.stringify(saved.enabled)
        ? {}
        : { enabledTools: [...draft.enabled] }),
    },
  };
}

/** The tools turned on once `tool` is turned on or off, in the supported tools' order. */
export function switchTool(
  enabled: readonly AgentTool[],
  tool: AgentTool,
  on: boolean,
): AgentTool[] {
  return AGENT_TOOLS.filter((candidate) =>
    candidate === tool ? on : enabled.includes(candidate),
  );
}
