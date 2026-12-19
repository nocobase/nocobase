/**
 * A Chat Agent turn as a run: one finished `online` run per turn (`agRuns`, its id the turn's execution id) with the
 * tokens its model calls used (`agRunUsage`, `tool` `online`, priced at the model service). Written once the turn ended,
 * so the run never enters the queue, holds no lease and is never claimed, swept or counted as work. A turn that waited
 * for approval and resumed is the same run: it ends again, its working time grows and its later tokens are added.
 *
 * Recording the turn as a run is what puts Chat Agents in the usage report, its filters and a conversation's usage the
 * same way as Coding Agents.
 */
import { ONLINE_TOOL } from '../../../shared/reports.js';
import type { Clock } from '../../kernel/clock.js';
import type { IdSource } from '../../kernel/ids.js';
import type { TxRunner } from '../../kernel/tx.js';
import { CONVERSATION_SUBJECT } from '../../../shared/conversations.js';
import { runsRepo, usageRepo } from './run.store.js';

export interface OnlineTurn {
  /** The turn's execution id, kept by an approval that resumes it. */
  readonly executionId: string;
  readonly agentId: string;
  readonly conversationId: string;
  readonly userId: string;
  readonly modelService: string;
  readonly model: string;
  /** The reasoning level the turn ran with. */
  readonly effort?: string | null;
  readonly status: 'completed' | 'failed' | 'cancelled';
  readonly startedAt: Date;
  /** Input including cache reads and writes, as the model gateway reports it. */
  readonly inputTokens: number;
  /** Output including reasoning. */
  readonly outputTokens: number;
  readonly cacheReadTokens: number;
  readonly cacheWriteTokens: number;
  readonly reasoningTokens: number;
}

export interface OnlineTurnRecorder {
  record(turn: OnlineTurn): Promise<void>;
}

const count = (value: number): number =>
  Number.isFinite(value) && value > 0 ? Math.round(value) : 0;

export function createOnlineTurnRecorder(deps: {
  readonly tx: TxRunner;
  readonly ids: IdSource;
  readonly clock: Clock;
}): OnlineTurnRecorder {
  return {
    async record(turn) {
      const now = deps.clock.now();
      const finishedAt = now.toISOString();
      const durationMs = Math.max(0, now.getTime() - turn.startedAt.getTime());
      const cacheReadTokens = count(turn.cacheReadTokens);
      const cacheWriteTokens = count(turn.cacheWriteTokens);
      await deps.tx.run(async ({ conn }) => {
        const runs = runsRepo(conn);
        const resumed = await runs.findOne({
          filter: { id: turn.executionId },
        });
        if (resumed)
          await runs.updateMany({
            filter: { id: turn.executionId },
            values: {
              status: turn.status,
              finishedAt,
              lastActivityAt: finishedAt,
              durationMs: Number(resumed.durationMs ?? 0) + durationMs,
              updatedAt: finishedAt,
            },
          });
        else {
          const startedAt = turn.startedAt.toISOString();
          await runs.createOne({
            values: {
              id: turn.executionId,
              agentId: turn.agentId,
              agentType: ONLINE_TOOL,
              runnerId: null,
              tool: ONLINE_TOOL,
              modelService: turn.modelService,
              model: turn.model.slice(0, 200),
              effort: turn.effort ?? null,
              status: turn.status,
              priority: 0,
              attempt: 1,
              maxAttempts: 1,
              retryOfRunId: null,
              subjectKind: CONVERSATION_SUBJECT,
              subjectId: turn.conversationId,
              threadScope: 'default',
              actorUserId: turn.userId,
              requestedByUserId: turn.userId,
              confirmedByUserId: null,
              ownerUserId: turn.userId,
              requires: [],
              acceptsInput: false,
              availableAt: null,
              leaseExpiresAt: null,
              dispatchedAt: startedAt,
              startedAt,
              finishedAt,
              durationMs,
              lastActivityAt: finishedAt,
              cancelRequestedAt: null,
              cancelledById: null,
              failureReason: null,
              failureDetail: null,
              summary: null,
              sessionId: null,
              workDir: null,
              directoryKey: null,
              claimFailures: 0,
              payloadFingerprint: null,
              createdAt: startedAt,
              updatedAt: finishedAt,
            },
          });
        }
        await usageRepo(conn).createOne({
          values: {
            id: deps.ids.next(),
            runId: turn.executionId,
            tool: ONLINE_TOOL,
            modelService: turn.modelService,
            model: turn.model.slice(0, 200),
            // A run's input excludes what was read from or written to the cache, which is priced on its own.
            inputTokens: Math.max(
              0,
              count(turn.inputTokens) - cacheReadTokens - cacheWriteTokens,
            ),
            outputTokens: count(turn.outputTokens),
            cacheReadTokens,
            cacheWriteTokens,
            reasoningTokens: count(turn.reasoningTokens),
            day: finishedAt.slice(0, 10),
            createdAt: finishedAt,
          },
        });
      });
    },
  };
}
