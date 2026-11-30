import { open } from 'node:fs/promises';
import type { SDKResultMessage } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';

import type { Usage } from './types.ts';

const count = z.number().int().nonnegative();
const snapshotSchema = z.object({
  sessionId: z.string(),
  totalCostUSD: z.number().nonnegative(),
  modelUsage: z.record(
    z.string(),
    z.object({
      inputTokens: count,
      outputTokens: count,
      cacheReadInputTokens: count,
      cacheCreationInputTokens: count,
      thinkingTokens: count.optional(),
    }),
  ),
});
type Snapshot = Omit<z.infer<typeof snapshotSchema>, 'sessionId'>;
const empty: Snapshot = { totalCostUSD: 0, modelUsage: {} };

/** Claude Code restores the last cost-state entry in the transcript on resume. */
async function readClaudeUsageBaseline(
  transcript: string,
  sessionId: string,
): Promise<Snapshot | undefined> {
  const prefix = Buffer.from('{"type":"cost-state"');
  function parse(line: Buffer) {
    const { data } = snapshotSchema.safeParse(
      JSON.parse(line.toString('utf8')),
    );
    return data?.sessionId === sessionId ? data : undefined;
  }
  try {
    await using file = await open(transcript, 'r');
    let position = (await file.stat()).size;
    let remainder = Buffer.alloc(0);
    // Cost snapshots are normally at the end. Read backward so resuming a long
    // conversation usually takes one read, regardless of transcript length.
    while (position > 0) {
      const chunk = Buffer.allocUnsafe(Math.min(position, 64 * 1024));
      position -= chunk.length;
      const { bytesRead } = await file.read(chunk, 0, chunk.length, position);
      if (bytesRead !== chunk.length) return undefined;
      const buffer = Buffer.concat([chunk, remainder]);
      let end = buffer.length;
      while (end > 0) {
        const separator = buffer.lastIndexOf(10, end - 1);
        if (separator === -1) break;
        const line = buffer.subarray(separator + 1, end);
        if (line.subarray(0, prefix.length).equals(prefix)) return parse(line);
        end = separator;
      }
      remainder = buffer.subarray(0, end);
    }
    return remainder.subarray(0, prefix.length).equals(prefix)
      ? parse(remainder)
      : undefined;
  } catch {
    // An unreadable or invalid snapshot cannot establish what was already charged.
    return undefined;
  }
}

function usageSince(before: Snapshot, after: Snapshot): Usage[] | undefined {
  if (
    Object.keys(before.modelUsage).some(
      (model) => !Object.hasOwn(after.modelUsage, model),
    )
  )
    return undefined;

  const entries: Usage[] = [];
  for (const [model, current] of Object.entries(after.modelUsage)) {
    const previous = Object.hasOwn(before.modelUsage, model)
      ? before.modelUsage[model]
      : undefined;
    const inputTokens = current.inputTokens - (previous?.inputTokens ?? 0);
    const outputTokens = current.outputTokens - (previous?.outputTokens ?? 0);
    const cacheReadTokens =
      current.cacheReadInputTokens - (previous?.cacheReadInputTokens ?? 0);
    const cacheWriteTokens =
      current.cacheCreationInputTokens -
      (previous?.cacheCreationInputTokens ?? 0);
    const reasoningTokens =
      (current.thinkingTokens ?? 0) - (previous?.thinkingTokens ?? 0);
    const counts = [
      inputTokens,
      outputTokens,
      cacheReadTokens,
      cacheWriteTokens,
      reasoningTokens,
    ];
    if (counts.some((value) => !Number.isFinite(value) || value < 0))
      return undefined;
    if (counts.some((value) => value > 0))
      entries.push({
        tool: 'claude',
        model,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        ...(current.thinkingTokens !== undefined ? { reasoningTokens } : {}),
      });
  }
  return entries;
}

/** Tallies each result's new spend and keeps a running total for this run. */
export class ClaudeRunUsage {
  private readonly byModel = new Map<string | undefined, Usage>();
  private baseline: Snapshot | undefined = empty;
  private sessionId?: string;
  private cost = 0;
  private costKnown = true;

  async resume(id: string, transcript: string): Promise<void> {
    this.sessionId = id;
    this.baseline = await readClaudeUsageBaseline(transcript, id);
  }

  record(message: SDKResultMessage, mainModel?: string): number | undefined {
    if (this.sessionId && this.sessionId !== message.session_id)
      this.baseline = empty; // A native /clear starts a different session.
    this.sessionId = message.session_id;
    const after = {
      totalCostUSD: message.total_cost_usd,
      modelUsage: message.modelUsage ?? {},
    };
    const before = this.baseline;
    const usage = before && usageSince(before, after);
    const cost = before && after.totalCostUSD - before.totalCostUSD;
    if (usage && cost !== undefined && Number.isFinite(cost) && cost >= 0) {
      this.baseline = after;
      this.cost += cost;
      for (const row of usage) this.add(row);
    } else {
      // Without a reliable baseline only result.usage is scoped to this turn.
      // It covers the main loop, so spend and child/auxiliary usage are unknown.
      this.baseline = undefined;
      this.costKnown = false;
      const u = message.usage;
      this.add({
        tool: 'claude',
        ...(mainModel ? { model: mainModel } : {}),
        inputTokens: u.input_tokens ?? 0,
        outputTokens: u.output_tokens ?? 0,
        cacheReadTokens: u.cache_read_input_tokens ?? 0,
        cacheWriteTokens: u.cache_creation_input_tokens ?? 0,
      });
    }
    return this.costKnown ? this.cost : undefined;
  }

  get totals(): Usage[] {
    return [...this.byModel.values()];
  }

  private add(row: Usage): void {
    if (
      !row.inputTokens &&
      !row.outputTokens &&
      !row.cacheReadTokens &&
      !row.cacheWriteTokens &&
      !row.reasoningTokens
    )
      return;
    const prior = this.byModel.get(row.model);
    this.byModel.set(
      row.model,
      prior
        ? {
            ...row,
            inputTokens: prior.inputTokens + row.inputTokens,
            outputTokens: prior.outputTokens + row.outputTokens,
            cacheReadTokens:
              (prior.cacheReadTokens ?? 0) + (row.cacheReadTokens ?? 0),
            cacheWriteTokens:
              (prior.cacheWriteTokens ?? 0) + (row.cacheWriteTokens ?? 0),
            ...(prior.reasoningTokens !== undefined ||
            row.reasoningTokens !== undefined
              ? {
                  reasoningTokens:
                    (prior.reasoningTokens ?? 0) + (row.reasoningTokens ?? 0),
                }
              : {}),
          }
        : row,
    );
  }
}
