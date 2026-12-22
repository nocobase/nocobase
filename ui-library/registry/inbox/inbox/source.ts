// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/source.ts: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
/**
 * The one contract between the inbox and what an application adds to the in-app items: an `InboxSource`. The items
 * themselves (text, read state, deletion) are always `@nocobase/app-plugin-notification-in-app`'s; a source may say
 * who sent each item and whether a decision it asks for still waits (`notices`), list every waiting item in full
 * (`waiting`), and count what waits per category (`pending`). `defaultInboxSource` adds nothing, so every item reads
 * as a notification.
 *
 * The inbox owns the queries, under the plugin's `inboxKeys.all`, so invalidating that key refreshes the items, the
 * count and everything a source answered.
 */
import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { inboxKeys } from '@nocobase/app-plugin-notification-in-app/client/inbox';
import {
  keepPreviousData,
  queryOptions,
  useQueries,
  useQuery,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { InboxEntry, InboxEntryCategory, InboxNotice } from './model.js';

/** What a source's calls receive: the application's API client and the query's abort signal. */
export interface InboxSourceRequest {
  readonly api: ApiClient;
  readonly signal?: AbortSignal;
}

export interface InboxSource {
  /** Keeps its queries apart from another source's. */
  readonly id: string;
  /** What it knows about these in-app items, by `notificationId`; items it knows nothing about are left out. */
  readonly notices?: (
    notificationIds: readonly string[],
    request: InboxSourceRequest,
  ) => Promise<readonly InboxNotice[]>;
  /**
   * The items still waiting on the viewer, newest first and in full, with their in-app items; about one subject only
   * (`issue:<id>`) when given. The inbox lists them before the pages.
   */
  readonly waiting?: (
    subject: string | undefined,
    request: InboxSourceRequest,
  ) => Promise<readonly InboxEntry[]>;
  /**
   * How many items wait on the viewer, by category id, such as `{ decision: 3 }`. Give 0 when none does: a category left
   * out reads as not counted, and Pending then looks for its items through every page.
   */
  readonly pending?: (
    request: InboxSourceRequest,
  ) => Promise<Readonly<Record<string, number>>>;
  /**
   * The notice kinds it may give, such as `['info']`; any kind when left out. The inbox leaves out a category whose
   * `noticeKind` no source gives.
   */
  readonly noticeKinds?: readonly string[];
  /** Realtime topics whose events refresh the inbox, besides the in-app plugin's own. */
  readonly refreshTopics?: readonly string[];
  /** The sources it combines, when it stands for several; `combineInboxSources` sets it. */
  readonly sources?: readonly InboxSource[];
}

/** The in-app items alone: nothing waits, and every item reads as a notification. */
export const defaultInboxSource: InboxSource = { id: 'notifications' };

/** The notice kinds `source` may give: none when it only adds refresh topics, undefined for any. */
export function sourceNoticeKinds(
  source: InboxSource,
): readonly string[] | undefined {
  return source.notices || source.waiting || source.pending
    ? source.noticeKinds
    : [];
}

export interface InboxSourceKeys {
  readonly all: QueryKey;
  notices(notificationIds: readonly string[]): QueryKey;
  waiting(subject?: string): QueryKey;
  readonly pending: QueryKey;
}

/** A source's query keys, under the plugin's `inboxKeys.all`. */
export function inboxSourceKeys(source: InboxSource): InboxSourceKeys {
  const all = [...inboxKeys.all, 'source', source.id] as const;
  return {
    all,
    notices: (ids) => [...all, 'notices', ids.join(',')],
    waiting: (subject) => [...all, 'waiting', subject ?? null],
    pending: [...all, 'pending'],
  };
}

/** What `source` knows about the items of these notifications. */
export function useInboxNotices(
  source: InboxSource,
  notificationIds: readonly string[],
): UseQueryResult<readonly InboxNotice[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: inboxSourceKeys(source).notices(notificationIds),
    queryFn: ({ signal }) =>
      source.notices?.(notificationIds, { api, signal }) ?? Promise.resolve([]),
    enabled: notificationIds.length > 0,
    placeholderData: keepPreviousData,
  });
}

/** The items `source` lists as waiting on the viewer, about `subject` when given. */
export function useInboxWaiting(
  source: InboxSource,
  subject?: string,
): UseQueryResult<readonly InboxEntry[]> {
  const api = useApiClient();
  return useQuery({
    queryKey: inboxSourceKeys(source).waiting(subject),
    queryFn: ({ signal }) =>
      source.waiting?.(subject, { api, signal }) ?? Promise.resolve([]),
    // The whole inbox keeps its list while refetching; one subject's list never shows another's.
    ...(subject === undefined
      ? { placeholderData: keepPreviousData }
      : { retry: false }),
  });
}

function pendingQuery(source: InboxSource, api: ApiClient) {
  return queryOptions({
    queryKey: inboxSourceKeys(source).pending,
    queryFn: ({ signal }): Promise<Readonly<Record<string, number>>> =>
      source.pending?.({ api, signal }) ?? Promise.resolve({}),
    retry: false,
    staleTime: 30_000,
  });
}

/** How many items wait on the viewer per category, as `source` counts them. */
export function useInboxPending(
  source: InboxSource,
): UseQueryResult<Readonly<Record<string, number>>> {
  const api = useApiClient();
  return useQuery(pendingQuery(source, api));
}

/**
 * How many items wait on the viewer in each of `categories`, or undefined where the count is not known to be complete:
 * every source that may give the category's items has to count it. The combined `pending` cannot tell, since it adds up
 * the counts it got and leaves out a source that gives none or fails.
 */
export function useCompletePending(
  source: InboxSource,
  categories: readonly InboxEntryCategory[],
  enabled: boolean,
): readonly (number | undefined)[] {
  const api = useApiClient();
  const sources = source.sources ?? [source];
  const answers = useQueries({
    queries: sources.map((one) => ({ ...pendingQuery(one, api), enabled })),
  });
  return categories.map(({ id, noticeKind }) => {
    const counts = sources.flatMap((one, index) => {
      const kinds = sourceNoticeKinds(one);
      const gives =
        !kinds ||
        (kinds.length > 0 &&
          (noticeKind === undefined || kinds.includes(noticeKind)));
      if (!gives) return [];
      const answer = answers[index];
      return [answer?.isError ? undefined : answer?.data?.[id]];
    });
    return counts.length > 0 && !counts.includes(undefined)
      ? counts.reduce<number>((sum, count) => sum + (count ?? 0), 0)
      : undefined;
  });
}
