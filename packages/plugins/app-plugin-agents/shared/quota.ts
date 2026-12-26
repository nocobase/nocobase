/** A viewer-visible runtime whose quota blocks an otherwise eligible agent. */
import type { AgentTool } from '@nocobase/agent-protocol';

export interface QuotaLocation {
  readonly runnerId: string;
  readonly runnerName: string;
  readonly resetsAt: string | null;
}

/** The quota records to clear: a mark and the usage reported for it. Unrelated usage does not invalidate a clear. */
export interface QuotaMarkTarget {
  readonly tool: AgentTool;
  readonly scope: 'tool' | 'provider' | 'model';
  readonly target: string;
  /** One usage window; every window of the target when left out. */
  readonly window?: string;
}
