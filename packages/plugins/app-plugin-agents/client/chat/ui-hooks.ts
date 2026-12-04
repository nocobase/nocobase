/**
 * Headless helpers a chat UI needs besides the conversation hooks: a run's transcript kept current while it runs (the
 * live steps under the last message, a consultation's steps), and the places a conversation can start from, in the
 * viewer's language (the history's filter).
 */
import type { RunEvent } from '@nocobase/agent-protocol';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useContext, useMemo } from 'react';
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
  const api = useAgentsApi();
  const events = useRunEvents(api, runId, true);
  useRealtimeTopic(runTopic(runId), () => events.fetchMore());
  return events.events;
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
    () => (app ? new AgentsApi(app.services.resolve(apiClientToken)) : null),
    [app],
  );
  const query = useQuery(
    {
      queryKey: ['agents', 'runToolActivity', runId],
      queryFn: async () => {
        const events: RunEvent[] = [];
        let after = 0;
        for (;;) {
          const page = await api!.runEvents(runId!, after, EVENTS_PAGE);
          events.push(...page.events);
          if (page.events.length < EVENTS_PAGE || page.lastSeq <= after) break;
          after = page.lastSeq;
        }
        return runToolActivity(events);
      },
      enabled: runId !== null && api !== null,
      staleTime: live ? 0 : Infinity,
      refetchInterval: live ? 3000 : false,
      retry: false,
    },
    agentsQueryClient(),
  );
  return query.data ?? NO_RUN_TOOL_ACTIVITY;
}

/**
 * Starts a failed or cancelled run again with its own input (its message, files and page context), as a new run of
 * the same conversation (`POST agents/runs/{id}/retry`).
 */
export function useRetryRun(): (runId: string) => Promise<void> {
  const api = useAgentsApi();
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
  const api = useAgentsApi();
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
