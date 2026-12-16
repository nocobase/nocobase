/**
 * Headless helpers a chat UI needs besides the conversation hooks: a run's transcript kept current while it runs (the
 * live steps under the last message, a consultation's steps), and the places a conversation can start from, in the
 * viewer's language (the history's filter).
 */
import type { RunEvent } from '@nocobase/agent-protocol';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { apiClientToken, ClientApplicationContext } from '@nocobase/app-client';

import { AgentsApi } from '../api/client.js';

import { runTopic } from '../../shared/realtime.js';
import type { AgentsVocabulary } from '../../shared/vocabulary.js';
import { agentsKeys } from '../api/keys.js';
import { useAgentsApi } from '../hooks/use-agents-api.js';
import { useRealtimeTopic } from '../hooks/use-realtime-topic.js';
import { useText } from '../hooks/use-vocabulary.js';
import { agentsQueryClient } from '../query.js';
import { useRunEvents } from '../runs/use-run-events.js';
import {
  NO_RUN_TOOL_ACTIVITY,
  runToolActivity,
  type RunToolActivity,
} from './run-tool-activity.js';

/** A run's transcript so far, fetched as the run's topic announces more and polled meanwhile. */
export function useLiveRunEvents(runId: string): readonly RunEvent[] {
  const api = useAgentsApi('me');
  const events = useRunEvents(api, runId, true);
  useRealtimeTopic(runTopic(runId), () => events.fetchMore());
  return events.events;
}

/** Read a single saved result only after the viewer opens its full output. */
export function useSavedToolOutput(
  runId: string,
  seq: number,
  toolCallId: string,
): UseQueryResult<{
  readonly output: string;
  readonly truncated: boolean;
}> {
  const api = useAgentsApi('me');
  return useQuery(
    {
      queryKey: ['agents', 'savedToolOutput', runId, seq, toolCallId],
      queryFn: async () => {
        const {
          events: [event],
        } = await api.runEvents(runId, seq - 1, 1);
        if (
          event?.seq !== seq ||
          event.type !== 'toolResult' ||
          event.meta?.toolUseId !== toolCallId
        )
          throw new Error('The saved tool result is unavailable.');
        return {
          output: event.output ?? '',
          truncated: event.truncated === true,
        };
      },
      staleTime: Infinity,
      gcTime: 0,
      retry: false,
    },
    agentsQueryClient(),
  );
}

const EVENTS_PAGE = 500;

/**
 * What a run's events say about its tool calls (`runToolActivity`): their times, recorded exit codes and sub-agent
 * steps. One read of the transcript per run, shared by every view of it (`runId` null reads nothing); read again every
 * few seconds while `live`, kept once the run ended. Empty while it loads, and when the viewer may not read the run's
 * events or they cannot be read.
 */
export function useRunToolActivity(
  runId: string | null,
  live: boolean,
): RunToolActivity {
  // Read without an application around it (a preview, a test) is reading nothing, not an error.
  const app = useContext(ClientApplicationContext);
  const api = useMemo(
    () =>
      app ? new AgentsApi(app.services.resolve(apiClientToken), 'me') : null,
    [app],
  );
  const client = agentsQueryClient();
  const liveRef = useRef(live);
  useEffect(() => {
    liveRef.current = live;
  }, [live]);
  const queryKey = useMemo(() => ['agents', 'runToolActivity', runId], [runId]);
  const query = useQuery<RunToolEvents>(
    {
      queryKey,
      // Each read continues after the last event already held, so a long run never sends the same events twice.
      queryFn: async () => {
        const held = client.getQueryData<RunToolEvents>(queryKey);
        // Whether the run itself ended, asked before reading its events, so every event it wrote is among them. A
        // reply no longer being received says nothing: the run may go on with a turn a queued message started.
        const final =
          !liveRef.current && ENDED.has((await api!.run(runId!)).status);
        let after = held?.lastSeq ?? 0;
        const events = new Map(
          (held?.events ?? []).map((event) => [event.seq, event]),
        );
        for (;;) {
          const page = await api!.runEvents(runId!, after, EVENTS_PAGE);
          for (const event of page.events) events.set(event.seq, event);
          if (page.events.length < EVENTS_PAGE || page.lastSeq <= after) {
            after = Math.max(after, page.lastSeq);
            break;
          }
          after = page.lastSeq;
        }
        const ordered = [...events.values()].sort((x, y) => x.seq - y.seq);
        return {
          events: ordered,
          lastSeq: after,
          final,
          activity: runToolActivity(ordered),
        };
      },
      enabled: runId !== null && api !== null,
      // Kept for good only once read after the run ended: a read while it worked may lack its last results.
      staleTime: (current) => (current.state.data?.final ? Infinity : 0),
      refetchInterval: live ? 3000 : false,
      retry: false,
    },
    client,
  );
  const { refetch } = query;
  // The reply this view shows stopped being received: read what followed the last read once more, so its last call
  // keeps its result. A view mounted later reads again by itself until a read finds the run ended.
  const wasLive = useRef(live);
  useEffect(() => {
    if (wasLive.current && !live) void refetch();
    wasLive.current = live;
  }, [live, refetch]);
  const data = query.data;
  return data?.activity ?? NO_RUN_TOOL_ACTIVITY;
}

const ENDED: ReadonlySet<string> = new Set([
  'completed',
  'failed',
  'cancelled',
]);

/** What `useRunToolActivity` holds for a run: the events read so far, up to `lastSeq`. */
interface RunToolEvents {
  readonly events: readonly RunEvent[];
  readonly lastSeq: number;
  /** Read after the run ended: nothing more will come. */
  readonly final: boolean;
  readonly activity: RunToolActivity;
}

/**
 * Whether retrying a failed run gives its agent the turn's message again. The retry (`POST agents/runs/{id}/retry`)
 * carries over only the input its agent had not handled, so it does when the input holding `messageId` (the person's
 * message the turn answered) is not handled yet: `carries`. `drops` when that input was handled or is not the run's;
 * `unknown` when the run's inputs cannot be read (no application, no permission, a failed request); `loading` before.
 */
export function useRetryCarries(
  runId: string | null,
  messageId: string | null,
): 'loading' | 'carries' | 'drops' | 'unknown' {
  const app = useContext(ClientApplicationContext);
  const api = useMemo(
    () =>
      app ? new AgentsApi(app.services.resolve(apiClientToken), 'me') : null,
    [app],
  );
  const query = useQuery(
    {
      queryKey: ['agents', 'runInputs', runId],
      queryFn: async () => (await api!.run(runId!)).inputs,
      enabled: runId !== null && api !== null,
      retry: false,
    },
    agentsQueryClient(),
  );
  if (runId === null || messageId === null || api === null) return 'unknown';
  if (query.isError) return 'unknown';
  if (!query.data) return 'loading';
  const input = query.data.find((each) => {
    const payload = each.payload;
    return (
      payload !== null &&
      typeof payload === 'object' &&
      (payload as { messageId?: unknown }).messageId === messageId
    );
  });
  return input && input.handledAt === null ? 'carries' : 'drops';
}

/**
 * Starts a failed or cancelled run again with its own input (its message, files and page context), as a new run of
 * the same conversation (`POST agents/runs/{id}/retry`).
 */
export function useRetryRun(): (runId: string) => Promise<void> {
  const api = useAgentsApi('me');
  return useCallback(
    async (runId: string) => {
      await api.retryRun(runId);
    },
    [api],
  );
}

/** A place a conversation starts from, other than the chat panel (`panel`). */
export interface ConversationSourceOption {
  readonly key: string;
  readonly label: string;
}

const NO_SOURCES: readonly ConversationSourceOption[] = [];

/** The sources the application registered (`GET agents/admin/vocabulary`), translated; empty while they load. */
export function useConversationSources(): readonly ConversationSourceOption[] {
  const api = useAgentsApi('me');
  const text = useText();
  const vocabulary = useQuery<AgentsVocabulary>(
    {
      queryKey: agentsKeys.vocabulary,
      queryFn: () => api.vocabulary(),
      staleTime: 5 * 60_000,
    },
    agentsQueryClient(),
  );
  const sources = vocabulary.data?.sources;
  return useMemo(
    () =>
      sources
        ? sources.map((source) => ({
            key: source.key,
            label: text(source.title, source.key),
          }))
        : NO_SOURCES,
    [sources, text],
  );
}
