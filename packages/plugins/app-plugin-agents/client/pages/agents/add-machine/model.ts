/**
 * What the add-machine-agents dialog shares without React: how a row is keyed, how a status is toned and which status
 * filters it offers.
 */
import type { AgentTool } from '@nocobase/agent-protocol';

import type {
  AvailableModel,
  ModelAvailabilityStatus,
} from '../../../../shared/agents.js';
import { agentNameOf } from '../../../../shared/model-catalog.js';
import type { Tone } from '../../../components/ag-tag.js';

/** Exactly the dialog's four filter buttons. */
export const STATUS_FILTERS: readonly ModelAvailabilityStatus[] = [
  'available',
  'needsSetup',
  'versionTooOld',
  'failed',
];

/** A group with this many models or fewer starts open; a larger one starts collapsed. */
export const DEFAULT_EXPAND_THRESHOLD = 10;
/** Rows loaded past this count in one group switch from a plain list to a virtualized one. */
export const VIRTUALIZE_THRESHOLD = 30;
export const PAGE_SIZE = 50;
/** A reason or detail line longer than this starts collapsed, with a toggle to read the rest. */
export const REASON_CLAMP_LENGTH = 160;

export const STATUS_TONE: Readonly<Record<ModelAvailabilityStatus, Tone>> = {
  available: 'success',
  needsSetup: 'warning',
  versionTooOld: 'warning',
  failed: 'danger',
};

export function rowKey(tool: AgentTool, model: string): string {
  return `${tool}\u0000${model}`;
}

export function modelName(model: AvailableModel): string {
  return agentNameOf(model.tool, model.model, model.displayModel);
}
