/**
 * The knowledge base in the browser (`/api/knowledge`, `server/routes`): the queries of a space's view, a
 * document, its versions, search and proposals, and the writes. Every query key starts with `knowledge`, so one
 * invalidation (a write here, or the `knowledge` realtime announcement) refreshes every open view. Headless: an
 * application composes these hooks into pages of its own as well as the plugin's.
 */
import {
  useRealtimeRefresh,
  refreshRealtimeQueries,
  useApiClient,
  type ApiClient,
} from '@nocobase/app-client';
import {
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  KNOWLEDGE_TOPIC,
  type AcceptKnowledgeProposalRequest,
  type CreateKnowledgeDocRequest,
  type KnowledgeCapabilities,
  type KnowledgeChunking,
  type KnowledgeChunkingConfig,
  type KnowledgeDoc,
  type KnowledgeDocIndex,
  type KnowledgeIndexRefreshMeta,
  type KnowledgeEffectiveAccess,
  type KnowledgePermissions,
  type KnowledgeProposal,
  type KnowledgeProposalStatus,
  type KnowledgeSearchHit,
  type KnowledgeSubject,
  type KnowledgeSubjectType,
  type KnowledgeTree,
  type KnowledgeUnindexedDoc,
  type KnowledgeVersion,
  type MoveKnowledgeDocRequest,
  type ProposeKnowledgeRequest,
  type ReplaceKnowledgePermissionsRequest,
  type SpaceRef,
  type UpdateKnowledgeDocRequest,
} from '../shared/knowledge.js';

import {
  hasIndexRefresh,
  recordIndexNotifications,
  useIndexRefresh,
  type KnowledgeIndexRefreshOptions,
} from './index-refresh.js';

export {
  KnowledgeIndexingApi,
  knowledgeIndexingKeys,
  useKnowledgeIndexingApi,
  useKnowledgeIndexingSettings,
  useKnowledgeIndexingStatus,
  useKnowledgeIndexingInstances,
  useKnowledgeEmbeddingModels,
} from './indexing/api.js';
export type { KnowledgeIndexRefreshOptions } from './index-refresh.js';

const spaceKey = (space: SpaceRef) => `${space.scope}:${space.scopeId}`;

/** A query key: every key of the knowledge base starts with `knowledge`. */
export type KnowledgeQueryKey = readonly unknown[];

export const knowledgeKeys: {
  readonly all: readonly ['knowledge'];
  tree(space: SpaceRef, archived: boolean): KnowledgeQueryKey;
  doc(id: string): KnowledgeQueryKey;
  versions(id: string): KnowledgeQueryKey;
  version(id: string, version: number): KnowledgeQueryKey;
  search(space: SpaceRef, q: string, explain?: boolean): KnowledgeQueryKey;
  docIndex(id: string): KnowledgeQueryKey;
  unindexed(space: SpaceRef): KnowledgeQueryKey;
  chunking(space: SpaceRef): KnowledgeQueryKey;
  proposals(
    space: SpaceRef | null,
    status?: KnowledgeProposalStatus,
  ): KnowledgeQueryKey;
  proposal(id: string): KnowledgeQueryKey;
  permissions(id: string): KnowledgeQueryKey;
  access(id: string): KnowledgeQueryKey;
  subjects(space: SpaceRef, q: string): KnowledgeQueryKey;
} = {
  all: ['knowledge'],
  tree: (space, archived) => ['knowledge', 'tree', spaceKey(space), archived],
  doc: (id) => ['knowledge', 'doc', id],
  versions: (id) => ['knowledge', 'versions', id],
  version: (id, version) => ['knowledge', 'version', id, version],
  search: (space, q, explain = false) => [
    'knowledge',
    'search',
    spaceKey(space),
    q,
    explain,
  ],
  docIndex: (id) => ['knowledge', 'index', id],
  unindexed: (space) => ['knowledge', 'unindexed', spaceKey(space)],
  chunking: (space) => ['knowledge', 'chunking', spaceKey(space)],
  proposals: (space, status = 'pending') => [
    'knowledge',
    'proposals',
    space ? spaceKey(space) : '*',
    status,
  ],
  proposal: (id) => ['knowledge', 'proposal', id],
  permissions: (id) => ['knowledge', 'permissions', id],
  access: (id) => ['knowledge', 'access', id],
  subjects: (space, q) => ['knowledge', 'subjects', spaceKey(space), q],
};

/** Subjects to grant, with the types the picker groups them by. */
export interface KnowledgeSubjectResults {
  readonly subjects: readonly KnowledgeSubject[];
  readonly types: readonly KnowledgeSubjectType[];
}

export interface KnowledgeProposalPage {
  readonly data: readonly KnowledgeProposal[];
  readonly meta: {
    readonly page: number;
    readonly pageSize: number;
    readonly total: number;
  };
}

const base = 'knowledge';
const LIST_PAGE_SIZE = 100;
const docPath = (id: string) => `${base}/docs/${encodeURIComponent(id)}`;

export class KnowledgeApi {
  public constructor(private readonly api: ApiClient) {}

  private async data<T>(
    request: Parameters<ApiClient['request']>[0],
  ): Promise<T> {
    return (await this.api.request<{ readonly data: T }>(request)).data;
  }

  /** A paged list's first `pageSize` items: the views show at most the newest hundred. */
  private list<T>(request: Parameters<ApiClient['request']>[0]): Promise<T[]> {
    return this.data<T[]>({
      ...request,
      query: { ...request.query, pageSize: LIST_PAGE_SIZE },
    });
  }

  public async tree(
    space: SpaceRef,
    archived: boolean,
    signal?: AbortSignal,
  ): Promise<KnowledgeTree> {
    const spaces = await this.data<KnowledgeTree['spaces']>({
      path: `${base}/spaces`,
      query: {
        scope: space.scope,
        scopeId: space.scopeId,
        ...(archived ? { archived: 'true' } : {}),
      },
      signal,
    });
    return { spaces };
  }

  public capabilities(signal?: AbortSignal): Promise<KnowledgeCapabilities> {
    return this.data({ path: `${base}/capabilities`, signal });
  }

  public doc(id: string, signal?: AbortSignal): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({ path: docPath(id), signal });
  }

  public versions(
    id: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeVersion[]> {
    return this.list<KnowledgeVersion>({
      path: `${docPath(id)}/versions`,
      signal,
    });
  }

  public version(
    id: string,
    version: number,
    signal?: AbortSignal,
  ): Promise<KnowledgeVersion> {
    return this.data<KnowledgeVersion>({
      path: `${docPath(id)}/versions/${version}`,
      signal,
    });
  }

  public search(
    space: SpaceRef,
    q: string,
    signal?: AbortSignal,
    explain = false,
  ): Promise<KnowledgeSearchHit[]> {
    return this.data<KnowledgeSearchHit[]>({
      path: `${base}/search`,
      query: {
        scope: space.scope,
        scopeId: space.scopeId,
        q,
        ...(explain ? { explain: 'true' } : {}),
      },
      signal,
    });
  }

  /** A document's sections and where they stand in the semantic index. */
  public async docIndex(
    id: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeDocIndex> {
    return (await this.docIndexSnapshot(id, signal)).data;
  }

  /** Includes optional notification metadata without changing docIndex's return shape. */
  public docIndexSnapshot(
    id: string,
    signal?: AbortSignal,
  ): Promise<{
    readonly data: KnowledgeDocIndex;
    readonly meta?: KnowledgeIndexRefreshMeta;
  }> {
    return this.api.request({ path: `${docPath(id)}/index`, signal });
  }

  /** Queues a document's sections for the semantic index again. */
  public reindex(id: string): Promise<KnowledgeDocIndex> {
    return this.data<KnowledgeDocIndex>({
      method: 'POST',
      path: `${docPath(id)}/reindex`,
    });
  }

  /** The documents of a space whose sections are not all indexed; null while semantic search is off. */
  public async unindexed(
    space: SpaceRef,
    signal?: AbortSignal,
  ): Promise<KnowledgeUnindexedDoc[] | null> {
    return (await this.unindexedSnapshot(space, signal)).data;
  }

  public async unindexedSnapshot(
    space: SpaceRef,
    signal?: AbortSignal,
  ): Promise<{
    readonly data: KnowledgeUnindexedDoc[] | null;
    readonly meta: KnowledgeIndexRefreshMeta;
  }> {
    const answer = await this.api.request<{
      readonly data: KnowledgeUnindexedDoc[];
      readonly meta: KnowledgeIndexRefreshMeta & { readonly enabled: boolean };
    }>({
      path: `${base}/indexing`,
      query: { scope: space.scope, scopeId: space.scopeId },
      signal,
    });
    return {
      data: answer.meta.enabled ? answer.data : null,
      meta: answer.meta,
    };
  }

  /** How a space is cut into sections. */
  public chunking(
    space: SpaceRef,
    signal?: AbortSignal,
  ): Promise<KnowledgeChunkingConfig> {
    return this.data<KnowledgeChunkingConfig>({
      path: `${base}/chunking`,
      query: { scope: space.scope, scopeId: space.scopeId },
      signal,
    });
  }

  /** Sets a space's own chunking, or follows the default again (`null`). */
  public setChunking(
    space: SpaceRef,
    override: KnowledgeChunking | null,
  ): Promise<KnowledgeChunkingConfig> {
    return this.data<KnowledgeChunkingConfig>({
      method: 'PUT',
      path: `${base}/chunking`,
      json: { scope: space.scope, scopeId: space.scopeId, override },
    });
  }

  /** The server counts after permission filtering; the badge does not count a partially loaded page. */
  public async reviewTotal(signal?: AbortSignal): Promise<number> {
    const response = await this.api.request<{
      data: KnowledgeProposal[];
      meta: { total: number };
    }>({
      path: `${base}/proposals`,
      query: { status: 'pending', decidable: 'true', page: 1, pageSize: 1 },
      signal,
    });
    return response.meta.total;
  }

  public proposalPage(
    page: number,
    status: KnowledgeProposalStatus,
    decidable: boolean,
    docId: string | null,
    signal?: AbortSignal,
  ): Promise<KnowledgeProposalPage> {
    return this.api.request<KnowledgeProposalPage>({
      path: `${base}/proposals`,
      query: {
        page,
        pageSize: 20,
        status,
        ...(decidable ? { decidable: 'true' } : {}),
        ...(docId ? { docId } : {}),
      },
      signal,
    });
  }

  public async proposals(
    space: SpaceRef | null,
    signal?: AbortSignal,
    status: KnowledgeProposalStatus = 'pending',
    decidable = false,
  ): Promise<KnowledgeProposal[]> {
    const result: KnowledgeProposal[] = [];
    let page = 1;
    let total = Infinity;
    while (result.length < total) {
      const response = await this.api.request<{
        data: KnowledgeProposal[];
        meta: { total: number };
      }>({
        path: `${base}/proposals`,
        query: {
          status,
          page,
          pageSize: LIST_PAGE_SIZE,
          ...(decidable ? { decidable: 'true' } : {}),
          ...(space ? { scope: space.scope, scopeId: space.scopeId } : {}),
        },
        signal,
      });
      result.push(...response.data);
      total = response.meta.total;
      if (response.data.length === 0) break;
      page++;
    }
    return result;
  }

  public proposal(
    id: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeProposal> {
    return this.data<KnowledgeProposal>({
      path: `${base}/proposals/${encodeURIComponent(id)}`,
      signal,
    });
  }

  public create(input: CreateKnowledgeDocRequest): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${base}/docs`,
      json: input,
    });
  }

  public update(
    id: string,
    input: UpdateKnowledgeDocRequest,
  ): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({
      method: 'PATCH',
      path: docPath(id),
      json: input,
    });
  }

  public move(
    id: string,
    input: MoveKnowledgeDocRequest,
  ): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${docPath(id)}/move`,
      json: input,
    });
  }

  /** A new file entry in `space` (under `parentId`); its text is extracted after. */
  public upload(
    space: SpaceRef,
    file: File,
    options: {
      readonly parentId?: string | null;
      readonly title?: string;
    } = {},
  ): Promise<KnowledgeDoc> {
    const form = new FormData();
    form.append('scope', space.scope);
    form.append('scopeId', space.scopeId);
    if (options.parentId) form.append('parentId', options.parentId);
    if (options.title) form.append('title', options.title);
    form.append('file', file);
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${base}/docs/upload`,
      body: form,
    });
  }

  /** A file entry's next version: another file, against the version read. */
  public replaceFile(
    id: string,
    file: File,
    expectedVersion: number,
  ): Promise<KnowledgeDoc> {
    const form = new FormData();
    form.append('expectedVersion', String(expectedVersion));
    form.append('file', file);
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${docPath(id)}/replaceFile`,
      body: form,
    });
  }

  /**
   * Proposes a file for someone who may edit to decide: a new file entry in `space` (under `parentId`), or the next
   * version of the file entry `docId`, written against `baseVersion`.
   */
  public proposeFile(
    input:
      | {
          readonly kind: 'create';
          readonly space: SpaceRef;
          readonly parentId?: string | null;
          readonly reason: string;
        }
      | {
          readonly kind: 'update';
          readonly docId: string;
          readonly baseVersion: number;
          readonly reason: string;
        },
    file: File,
  ): Promise<KnowledgeProposal> {
    const form = new FormData();
    form.append('kind', input.kind);
    form.append('reason', input.reason);
    if (input.kind === 'create') {
      form.append('scope', input.space.scope);
      form.append('scopeId', input.space.scopeId);
      if (input.parentId) form.append('parentId', input.parentId);
    } else {
      form.append('docId', input.docId);
      form.append('baseVersion', String(input.baseVersion));
    }
    form.append('file', file);
    return this.data<KnowledgeProposal>({
      method: 'POST',
      path: `${base}/proposals/upload`,
      body: form,
    });
  }

  /**
   * Proposes a change for someone who may edit to decide: an article's next version (`update`, written against
   * `baseVersion`), a new article (`create`), or that a document still holds (`verify`).
   */
  public propose(input: ProposeKnowledgeRequest): Promise<KnowledgeProposal> {
    return this.data<KnowledgeProposal>({
      method: 'POST',
      path: `${base}/proposals`,
      json: input,
    });
  }

  /** A node's mode, entries and what it inherits, for whoever manages it. */
  public permissions(
    id: string,
    signal?: AbortSignal,
  ): Promise<KnowledgePermissions> {
    return this.data<KnowledgePermissions>({
      path: `${docPath(id)}/permissions`,
      signal,
    });
  }

  /** Replaces a node's mode and entries. */
  public replacePermissions(
    id: string,
    input: ReplaceKnowledgePermissionsRequest,
  ): Promise<KnowledgePermissions> {
    return this.data<KnowledgePermissions>({
      method: 'PUT',
      path: `${docPath(id)}/permissions`,
      json: input,
    });
  }

  /** The viewer's access to a node, and where it comes from. */
  public access(
    id: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeEffectiveAccess> {
    return this.data<KnowledgeEffectiveAccess>({
      path: `${docPath(id)}/access`,
      signal,
    });
  }

  /** Subjects to grant in a space, matching `q`. */
  public async subjects(
    space: SpaceRef,
    q: string,
    signal?: AbortSignal,
  ): Promise<KnowledgeSubjectResults> {
    const answer = await this.api.request<{
      readonly data: KnowledgeSubject[];
      readonly meta: { readonly types: KnowledgeSubjectType[] };
    }>({
      path: `${base}/subjects`,
      query: { scope: space.scope, scopeId: space.scopeId, q, pageSize: 20 },
      signal,
    });
    return { subjects: answer.data, types: answer.meta.types };
  }

  /** Extracts a file's text again, after it failed. */
  public reparse(id: string): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${docPath(id)}/reparse`,
      json: {},
    });
  }

  public act(
    id: string,
    action: 'archive' | 'restore' | 'verify',
  ): Promise<KnowledgeDoc> {
    return this.data<KnowledgeDoc>({
      method: 'POST',
      path: `${docPath(id)}/${action}`,
    });
  }

  public decide(
    id: string,
    decision: 'accept' | 'reject',
    input: AcceptKnowledgeProposalRequest = {},
  ): Promise<KnowledgeProposal> {
    return this.data<KnowledgeProposal>({
      method: 'POST',
      path: `${base}/proposals/${encodeURIComponent(id)}/${decision}`,
      json: input,
    });
  }
}

export function useKnowledgeApi(): KnowledgeApi {
  const api = useApiClient();
  return useMemo(() => new KnowledgeApi(api), [api]);
}

/** Refetches open knowledge views when the server announces a change. */
export function useKnowledgeRefresh(): void {
  const queryClient = useQueryClient();
  useRealtimeRefresh(KNOWLEDGE_TOPIC, (signal) =>
    refreshRealtimeQueries(
      queryClient,
      {
        queryKey: knowledgeKeys.all,
        predicate: (query) => !hasIndexRefresh(query),
      },
      signal,
    ),
  );
}

export function useKnowledgeCapabilities(): UseQueryResult<KnowledgeCapabilities> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: ['knowledge', 'capabilities'],
    queryFn: ({ signal }) => api.capabilities(signal),
    retry: false,
  });
}

export function useKnowledgeTree(
  space: SpaceRef,
  archived = false,
  enabled = true,
): UseQueryResult<KnowledgeTree> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.tree(space, archived),
    queryFn: ({ signal }) => api.tree(space, archived, signal),
    enabled,
    retry: false,
  });
}

export function useKnowledgeDoc(
  id: string | null,
): UseQueryResult<KnowledgeDoc> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.doc(id ?? ''),
    queryFn: ({ signal }) => api.doc(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useKnowledgeVersions(
  id: string,
): UseQueryResult<KnowledgeVersion[]> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.versions(id),
    queryFn: ({ signal }) => api.versions(id, signal),
  });
}

export function useKnowledgeVersion(
  id: string,
  version: number | null,
): UseQueryResult<KnowledgeVersion> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.version(id, version ?? 0),
    queryFn: ({ signal }) => api.version(id, version!, signal),
    enabled: version !== null && version > 0,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useKnowledgeSearch(
  space: SpaceRef,
  q: string,
  explain = false,
): UseQueryResult<KnowledgeSearchHit[]> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.search(space, q, explain),
    queryFn: ({ signal }) => api.search(space, q, signal, explain),
    enabled: q.trim().length > 0,
  });
}

/** Index snapshots share one event and fallback scheduler per cached query. */
export function useKnowledgeDocIndex(
  id: string | null,
  options: KnowledgeIndexRefreshOptions = {},
): UseQueryResult<KnowledgeDocIndex> {
  const api = useKnowledgeApi();
  const client = useQueryClient();
  const key = knowledgeKeys.docIndex(id ?? '');
  const result = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const answer = await api.docIndexSnapshot(id!, signal);
      signal.throwIfAborted();
      recordIndexNotifications(client, key, answer.meta?.notifications);
      return answer.data;
    },
    enabled: Boolean(id),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useIndexRefresh(key, Boolean(id), options);
  return result;
}

export function useKnowledgeUnindexed(
  space: SpaceRef | null,
  options: KnowledgeIndexRefreshOptions = {},
): UseQueryResult<KnowledgeUnindexedDoc[] | null> {
  const api = useKnowledgeApi();
  const client = useQueryClient();
  const key = knowledgeKeys.unindexed(space ?? { scope: '', scopeId: '' });
  const result = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const answer = await api.unindexedSnapshot(space!, signal);
      signal.throwIfAborted();
      recordIndexNotifications(client, key, answer.meta.notifications);
      return answer.data;
    },
    enabled: space !== null,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useIndexRefresh(key, space !== null, options);
  return result;
}

export function useKnowledgeChunking(
  space: SpaceRef | null,
): UseQueryResult<KnowledgeChunkingConfig> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.chunking(space ?? { scope: '', scopeId: '' }),
    queryFn: ({ signal }) => api.chunking(space!, signal),
    enabled: space !== null,
    retry: false,
    refetchInterval: (query) =>
      // Chunking announces start and completion; retain low-frequency reconciliation.
      query.state.data?.rechunking ? 60_000 : false,
  });
}

export function useKnowledgeProposals(
  space: SpaceRef | null,
  status: KnowledgeProposalStatus = 'pending',
  decidable = false,
  enabled = true,
): UseQueryResult<KnowledgeProposal[]> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: [...knowledgeKeys.proposals(space, status), decidable],
    queryFn: ({ signal }) => api.proposals(space, signal, status, decidable),
    enabled,
    retry: false,
  });
}

export function useKnowledgeProposal(
  id: string | null,
): UseQueryResult<KnowledgeProposal> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.proposal(id ?? ''),
    queryFn: ({ signal }) => api.proposal(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}

/**
 * A node's mode and entries. An editor that copies them into a draft passes an `opening` of its own, so it starts from
 * a read of its own instead of the answer an earlier one left in the cache.
 */
export function useKnowledgePermissions(
  id: string | null,
  opening?: number,
): UseQueryResult<KnowledgePermissions> {
  const api = useKnowledgeApi();
  const key = knowledgeKeys.permissions(id ?? '');
  return useQuery({
    queryKey: opening === undefined ? key : [...key, opening],
    queryFn: ({ signal }) => api.permissions(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useKnowledgeAccess(
  id: string | null,
): UseQueryResult<KnowledgeEffectiveAccess> {
  const api = useKnowledgeApi();
  return useQuery({
    queryKey: knowledgeKeys.access(id ?? ''),
    queryFn: ({ signal }) => api.access(id!, signal),
    enabled: Boolean(id),
    retry: false,
  });
}
