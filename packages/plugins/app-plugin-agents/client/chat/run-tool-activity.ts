/**
 * What a run's own events say about its tool calls, beyond what a conversation message carries: when each call started
 * and returned (so how long it took), the exit code a runner recorded for a command (Codex), and which calls a
 * sub-agent made for its parent call (Claude Code's `parentToolUseId`). Pure, so a chat UI and its preview share it.
 */
import type { RunEvent } from '@nocobase/agent-protocol';

/** One tool call of a run, as its `toolUse` and `toolResult` events tell it. */
export interface RunToolCall {
  readonly toolUseId: string;
  readonly tool: string;
  readonly input: unknown;
  readonly startedAt: string;
  /** Null until the call returned. */
  readonly endedAt: string | null;
  /** Null until the call returned, or when its times cannot be read. */
  readonly durationMs: number | null;
  readonly output: string | null;
  readonly isError: boolean;
  /** The exit code the runner recorded for a command; null when it recorded none. */
  readonly exitCode: number | null;
  /** The call a sub-agent made this one for; null for the reply's own calls. */
  readonly parentToolUseId: string | null;
}

export interface RunToolActivity {
  /** Every call, by its `toolUseId`. */
  readonly calls: Readonly<Record<string, RunToolCall>>;
  /** The calls made for each parent call (a sub-agent's steps), in order, each once. */
  readonly children: Readonly<Record<string, readonly string[]>>;
}

export const NO_RUN_TOOL_ACTIVITY: RunToolActivity = {
  calls: {},
  children: {},
};

function meta(event: RunEvent): Record<string, unknown> {
  return event.meta ?? {};
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

/** The calls among `events`, each keeping its first start, latest input, and first result. */
export function runToolActivity(events: readonly RunEvent[]): RunToolActivity {
  const calls: Record<string, RunToolCall> = {};
  const children: Record<string, string[]> = {};
  for (const event of events) {
    const id = text(meta(event).toolUseId);
    if (!id) continue;
    if (event.type === 'toolUse') {
      if (Object.hasOwn(calls, id)) {
        const call = calls[id];
        if (call.endedAt === null)
          calls[id] = {
            ...call,
            tool: event.tool ?? 'tool',
            input: event.input ?? {},
          };
        continue;
      }
      const parent = text(meta(event).parentToolUseId);
      calls[id] = {
        toolUseId: id,
        tool: event.tool ?? 'tool',
        input: event.input ?? {},
        startedAt: event.at,
        endedAt: null,
        durationMs: null,
        output: null,
        isError: false,
        exitCode: null,
        parentToolUseId: parent,
      };
      if (parent) (children[parent] ??= []).push(id);
    } else if (event.type === 'toolResult' && Object.hasOwn(calls, id)) {
      const call = calls[id];
      if (call.endedAt !== null) continue;
      const took = Date.parse(event.at) - Date.parse(call.startedAt);
      const code = meta(event).exitCode;
      calls[id] = {
        ...call,
        endedAt: event.at,
        durationMs: Number.isFinite(took) && took >= 0 ? took : null,
        output: event.output ?? '',
        isError: meta(event).isError === true,
        exitCode: typeof code === 'number' ? code : null,
      };
    }
  }
  return { calls, children };
}
