/**
 * The requests and cache behind the business hooks. One store serves one API client and one authorization revision,
 * so a new session, account or permission change starts from an empty cache and never shows the previous user's data.
 * Within a store, every component asking for the same source, record and query shares one request and one result.
 *
 * A source and record form a scope. Each response's `meta.revision` is compared for equality only: when it differs
 * from what the scope has seen, every other list page and name of that scope is discarded and reloaded from page one.
 * A refused read is the exception: it stays refused, and is not requested again, until a reload or a session or
 * permission change.
 */
import { ApiClientError, type ApiClient } from '@nocobase/app-client';

import type {
  DepartmentNameData,
  DepartmentNamesResult,
  DepartmentOption,
  DepartmentOptionsResult,
} from '../../shared/business.js';
import type { DepartmentQueryError } from './types.js';

/** The server's maximum page size; a tree takes `ceil(total / 100)` requests. */
export const TREE_PAGE_SIZE = 100;
/** The server's maximum batch of IDs per name request. */
export const NAMES_BATCH_SIZE = 500;
const TREE_PAGE_CONCURRENCY = 4;
const TREE_ATTEMPTS = 3;
/** Focus revalidation skips results fetched more recently than this. */
const REVALIDATE_AFTER_MS = 5000;
/** A result nobody watches is dropped after this delay; reopening within it shows it while revalidating. */
const KEEP_UNWATCHED_MS = 60000;

/** A refused or signed-out read is not requested again until the session, permissions or a reload change it. */
function isDenied(error: DepartmentQueryError | null | undefined): boolean {
  return error?.kind === 'forbidden' || error?.kind === 'unauthenticated';
}

export function toDepartmentError(error: unknown): DepartmentQueryError {
  if (error instanceof ApiClientError) {
    const { status, reason } = error;
    const kind =
      status === 401
        ? 'unauthenticated'
        : status === 403
          ? 'forbidden'
          : status === 400
            ? 'invalid'
            : status === 409
              ? 'busy'
              : 'failed';
    return { kind, status, ...(reason ? { reason } : {}), cause: error };
  }
  return { kind: 'failed', cause: error };
}

function isAbort(error: unknown, signal: AbortSignal): boolean {
  return (
    signal.aborted ||
    (error instanceof DOMException && error.name === 'AbortError')
  );
}

/** Thrown when pages of one tree keep coming from different organization revisions. */
class RevisionChanged extends Error {}

export interface QuerySnapshot<T> {
  /** `loading` until the first result; a refetch keeps `success` and sets `fetching`. */
  readonly status: 'loading' | 'success' | 'error';
  readonly data: T | undefined;
  readonly error: DepartmentQueryError | null;
  readonly fetching: boolean;
  /**
   * The result was kept while nobody watched it. Watching it again refreshes it, so until that answer arrives it
   * only stands in for the current one and proves nothing about what the source offers now.
   */
  readonly outdated?: true;
}

interface Loaded<T> {
  readonly data: T;
  readonly revision: string;
}

type Listener = () => void;

export abstract class Entry {
  protected readonly listeners: Set<Listener> = new Set();
  private dropTimer: ReturnType<typeof setTimeout> | undefined;
  private releaseTimer: ReturnType<typeof setTimeout> | undefined;
  /** Nobody watched it for at least one task, such as a closed select or a page left and opened again. */
  private released = false;

  public constructor(
    protected readonly store: DepartmentStore,
    public readonly scope: string,
    public readonly key: string,
  ) {}

  public get watched(): boolean {
    return this.listeners.size > 0;
  }

  protected emit(): void {
    for (const listener of this.listeners) listener();
  }

  protected watch(listener: Listener): () => void {
    this.listeners.add(listener);
    clearTimeout(this.dropTimer);
    clearTimeout(this.releaseTimer);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size) return;
      this.unwatched();
      // A component resubscribing within the same render does not count as reopening.
      this.releaseTimer = setTimeout(() => {
        this.released = true;
        this.release();
      }, 0);
      this.dropTimer = setTimeout(
        () => this.store.drop(this),
        KEEP_UNWATCHED_MS,
      );
    };
  }

  /** Whether it is watched again after a pause; reading it resets the flag. */
  protected reopened(): boolean {
    const released = this.released;
    this.released = false;
    return released;
  }

  /** Nobody watches any more: cancel what is in flight. */
  protected abstract unwatched(): void;
  /** Nobody watched it for at least one task; watching it again will refresh it. */
  protected release(): void {}
  /**
   * Forget the result and reload it if watched, because the scope reported another organization revision. A refused
   * result stays refused: only `reload()`, the session or the permissions lift a refusal.
   */
  public abstract invalidate(): void;
  /** What `reload()` from a hook does: forget everything, including a refusal, and ask again. */
  public abstract reload(): void;
  /** Another read of the scope was refused: show nothing and ask nothing until a reload. */
  public abstract deny(error: DepartmentQueryError): void;
  /** Reload a watched result in the background when it is older than the focus threshold. */
  public abstract revalidate(): void;
  public abstract dispose(): void;
}

/** One request whose result replaces the previous one: a whole tree or a search's first page. */
export class Query<T> extends Entry {
  private current: QuerySnapshot<T> = {
    status: 'loading',
    data: undefined,
    error: null,
    fetching: false,
  };
  private controller: AbortController | undefined;
  private stale = true;
  private fetchedAt = 0;

  public constructor(
    store: DepartmentStore,
    scope: string,
    key: string,
    private readonly load: (signal: AbortSignal) => Promise<Loaded<T>>,
  ) {
    super(store, scope, key);
  }

  public snapshot = (): QuerySnapshot<T> => this.current;

  public subscribe = (listener: Listener): (() => void) => {
    const reopened = this.reopened();
    const stop = this.watch(listener);
    // Opening again refreshes a kept result once for everyone watching it: records or business permissions can
    // change without a new organization revision. The kept result stays on screen until the answer replaces it.
    if (
      !this.controller &&
      (this.stale || (reopened && !isDenied(this.current.error)))
    )
      this.fetch();
    return stop;
  };

  protected set(next: QuerySnapshot<T>): void {
    this.current = next;
    this.emit();
  }

  public fetch(): void {
    this.controller?.abort();
    // A refusal outlives this entry: a list opened again after its cache entry was dropped stays refused.
    const refused = this.store.listRefusal(this.scope);
    if (refused) {
      this.controller = undefined;
      this.stale = false;
      this.set({
        status: 'error',
        data: undefined,
        error: refused,
        fetching: false,
      });
      return;
    }
    const controller = new AbortController();
    this.controller = controller;
    this.stale = false;
    this.set({
      ...this.current,
      status: this.current.data === undefined ? 'loading' : 'success',
      error: null,
      fetching: true,
    });
    this.load(controller.signal).then(
      ({ data, revision }) => {
        if (this.controller !== controller) return;
        this.controller = undefined;
        this.fetchedAt = Date.now();
        this.set({ status: 'success', data, error: null, fetching: false });
        this.store.noteRevision(this.scope, revision, this);
      },
      (cause: unknown) => {
        if (this.controller !== controller) return;
        this.controller = undefined;
        if (isAbort(cause, controller.signal)) return;
        const error: DepartmentQueryError =
          cause instanceof RevisionChanged
            ? { kind: 'busy', reason: 'ORGANIZATION_BUSY', cause }
            : toDepartmentError(cause);
        // A refused read must not leave earlier results on screen.
        const data = error.kind === 'forbidden' ? undefined : this.current.data;
        this.set({ status: 'error', data, error, fetching: false });
        if (isDenied(error)) this.store.deny(this.scope, error, 'list', this);
      },
    );
  }

  protected unwatched(): void {
    if (!this.controller) return;
    this.controller.abort();
    this.controller = undefined;
    this.stale = true;
    this.set({ ...this.current, fetching: false });
  }

  // Subscribing again fetches, but only after the first render has read the snapshot: mark the kept result now so
  // that render already treats it as being refreshed. A refused result has no data and is not fetched again.
  protected override release(): void {
    if (this.current.data !== undefined && !isDenied(this.current.error))
      this.current = { ...this.current, outdated: true };
  }

  public invalidate(): void {
    if (isDenied(this.current.error)) return;
    this.reload();
  }

  public reload(): void {
    this.controller?.abort();
    this.controller = undefined;
    this.stale = true;
    this.current = {
      status: 'loading',
      data: undefined,
      error: null,
      fetching: false,
    };
    if (this.watched) this.fetch();
    else this.emit();
  }

  public revalidate(): void {
    if (!this.watched || this.controller || isDenied(this.current.error))
      return;
    if (Date.now() - this.fetchedAt < REVALIDATE_AFTER_MS) return;
    this.fetch();
  }

  public deny(error: DepartmentQueryError): void {
    this.controller?.abort();
    this.controller = undefined;
    this.stale = false;
    this.set({ status: 'error', data: undefined, error, fetching: false });
  }

  public retry(): void {
    this.fetch();
  }

  public dispose(): void {
    this.controller?.abort();
    this.controller = undefined;
  }
}

export interface OptionPages {
  readonly options: readonly DepartmentOption[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly revision: string;
}

/** A search's pages, appended on `loadMore`; a page from another revision restarts from page one. */
export class OptionsQuery extends Query<OptionPages> {
  private more: AbortController | undefined;
  private moreState: { loading: boolean; error: DepartmentQueryError | null } =
    { loading: false, error: null };

  public constructor(
    store: DepartmentStore,
    scope: string,
    key: string,
    private readonly page: (
      page: number,
      signal: AbortSignal,
    ) => Promise<DepartmentOptionsResult>,
  ) {
    super(store, scope, key, async (signal) => {
      const first = await page(1, signal);
      return {
        data: {
          options: first.data,
          total: first.meta.total,
          page: 1,
          pageSize: first.meta.pageSize,
          revision: first.meta.revision,
        },
        revision: first.meta.revision,
      };
    });
  }

  public loadingMore = (): {
    loading: boolean;
    error: DepartmentQueryError | null;
  } => this.moreState;

  public override fetch(): void {
    this.more?.abort();
    this.more = undefined;
    this.moreState = { loading: false, error: null };
    super.fetch();
  }

  public loadMore(): void {
    const current = this.snapshot().data;
    if (
      !current ||
      this.more ||
      this.snapshot().fetching ||
      current.options.length >= current.total
    )
      return;
    const controller = new AbortController();
    this.more = controller;
    this.moreState = { loading: true, error: null };
    this.set({ ...this.snapshot() });
    this.page(current.page + 1, controller.signal).then(
      (next) => {
        if (this.more !== controller) return;
        this.more = undefined;
        this.moreState = { loading: false, error: null };
        if (next.meta.revision !== current.revision) {
          // Never merge pages from two revisions: discard what this scope has and start again.
          this.store.noteRevision(this.scope, next.meta.revision, undefined);
          return;
        }
        const seen = new Set(current.options.map((option) => option.id));
        this.set({
          ...this.snapshot(),
          data: {
            ...current,
            options: [
              ...current.options,
              ...next.data.filter((option) => !seen.has(option.id)),
            ],
            total: next.meta.total,
            page: current.page + 1,
          },
        });
      },
      (cause: unknown) => {
        if (this.more !== controller) return;
        this.more = undefined;
        if (isAbort(cause, controller.signal)) return;
        const error = toDepartmentError(cause);
        this.moreState = { loading: false, error };
        if (isDenied(error)) {
          this.set({
            status: 'error',
            data: undefined,
            error,
            fetching: false,
          });
          this.store.deny(this.scope, error, 'list', this);
        } else this.set({ ...this.snapshot() });
      },
    );
  }

  protected override unwatched(): void {
    this.more?.abort();
    this.more = undefined;
    this.moreState = { loading: false, error: null };
    super.unwatched();
  }

  public override reload(): void {
    this.more?.abort();
    this.more = undefined;
    this.moreState = { loading: false, error: null };
    super.reload();
  }

  public override deny(error: DepartmentQueryError): void {
    this.more?.abort();
    this.more = undefined;
    this.moreState = { loading: false, error: null };
    super.deny(error);
  }

  public override dispose(): void {
    this.more?.abort();
    super.dispose();
  }
}

export interface NameState {
  readonly label: DepartmentNameData | null;
  readonly error: DepartmentQueryError | null;
}

/**
 * Names of one scope: requests within a tick are deduplicated and sent in batches of up to 500 IDs. Every label shown
 * comes from one organization revision: a batch reporting another one drops the other labels, cancels the requests
 * in flight and asks again for every ID still shown. A refused batch makes every ID of the scope unavailable and stops
 * further requests until the scope is reloaded or the session or permissions change.
 */
export class NameScope extends Entry {
  private readonly resolved = new Map<string, NameState>();
  private readonly pending = new Set<string>();
  private readonly inFlight = new Set<string>();
  private readonly watchers = new Map<string, number>();
  private readonly controllers = new Set<AbortController>();
  /** IDs nobody showed for at least one task; showing them again refreshes them once. */
  private readonly releasedIds = new Set<string>();
  private readonly releasing = new Set<string>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private namesReleaseTimer: ReturnType<typeof setTimeout> | undefined;
  private generation = 0;
  private fetchedAt = 0;
  private currentVersion = 0;
  private revision: string | undefined;
  /** The latest request of each ID; an answer to an earlier one is ignored, whatever order they arrive in. */
  private readonly latest = new Map<string, number>();
  private ticket = 0;

  public constructor(
    store: DepartmentStore,
    scope: string,
    private readonly send: (
      ids: readonly string[],
      signal: AbortSignal,
    ) => Promise<DepartmentNamesResult>,
  ) {
    super(store, scope, `names:${scope}`);
  }

  public version = (): number => this.currentVersion;

  /** Kept by the store per scope, so it survives this entry being dropped while unwatched. */
  private get denied(): DepartmentQueryError | null {
    return this.store.nameRefusal(this.scope) ?? null;
  }

  public get(id: string): NameState | undefined {
    return this.resolved.get(id);
  }

  public isLoading(id: string): boolean {
    return !this.resolved.has(id);
  }

  public subscribe(ids: readonly string[], listener: Listener): () => void {
    const stop = this.watch(listener);
    const refresh = new Set<string>();
    for (const id of ids) {
      this.watchers.set(id, (this.watchers.get(id) ?? 0) + 1);
      this.releasing.delete(id);
      if (this.releasedIds.delete(id) && this.resolved.has(id)) refresh.add(id);
    }
    this.request(ids, refresh);
    return () => {
      for (const id of ids) {
        const count = (this.watchers.get(id) ?? 1) - 1;
        if (count) this.watchers.set(id, count);
        else {
          this.watchers.delete(id);
          this.releasing.add(id);
        }
      }
      if (this.releasing.size && this.namesReleaseTimer === undefined)
        this.namesReleaseTimer = setTimeout(() => {
          this.namesReleaseTimer = undefined;
          for (const id of this.releasing) this.releasedIds.add(id);
          this.releasing.clear();
        }, 0);
      stop();
    };
  }

  private bump(): void {
    this.currentVersion += 1;
    this.emit();
  }

  /** Queues IDs without a label, and those in `refresh` even with one, which stays shown until the answer. */
  private request(
    ids: readonly string[],
    refresh: ReadonlySet<string> = new Set(),
  ): void {
    let added = false;
    let changed = false;
    for (const id of ids) {
      if (this.pending.has(id)) continue;
      // A refresh asks again even while an earlier request is in flight; that earlier answer is then ignored.
      if (this.inFlight.has(id) && !refresh.has(id)) continue;
      if (this.denied) {
        if (!this.resolved.has(id)) {
          this.resolved.set(id, { label: null, error: this.denied });
          changed = true;
        }
        continue;
      }
      if (this.resolved.has(id) && !refresh.has(id)) continue;
      this.pending.add(id);
      added = true;
    }
    if (changed) this.bump();
    // Wait for the rest of the render to ask too, so a table's labels go out together.
    if (added && this.timer === undefined)
      this.timer = setTimeout(() => this.flush(), 0);
  }

  private flush(): void {
    this.timer = undefined;
    const ids = [...this.pending];
    this.pending.clear();
    this.lookup(ids);
  }

  private lookup(ids: readonly string[]): void {
    const generation = this.generation;
    for (let start = 0; start < ids.length; start += NAMES_BATCH_SIZE) {
      const batch = ids.slice(start, start + NAMES_BATCH_SIZE);
      const ticket = ++this.ticket;
      for (const id of batch) {
        this.inFlight.add(id);
        this.latest.set(id, ticket);
      }
      const controller = new AbortController();
      this.controllers.add(controller);
      // Only the IDs this request is still the latest for.
      const current = () => {
        const ids = batch.filter((id) => this.latest.get(id) === ticket);
        for (const id of ids) {
          this.inFlight.delete(id);
          this.latest.delete(id);
        }
        return ids;
      };
      this.send(batch, controller.signal).then(
        (result) => {
          this.controllers.delete(controller);
          if (generation !== this.generation) return;
          const ids = current();
          if (ids.length) this.accept(ids, result);
        },
        (cause: unknown) => {
          this.controllers.delete(controller);
          if (generation !== this.generation) return;
          const ids = current();
          if (isAbort(cause, controller.signal)) return;
          const error = toDepartmentError(cause);
          if (isDenied(error) || ids.length) this.fail(ids, error);
        },
      );
    }
  }

  /** Cancels every request in flight or queued; their answers are ignored. */
  private cancel(): void {
    this.generation += 1;
    for (const controller of this.controllers) controller.abort();
    this.controllers.clear();
    this.inFlight.clear();
    this.latest.clear();
    this.pending.clear();
  }

  private accept(
    batch: readonly string[],
    result: DepartmentNamesResult,
  ): void {
    const { revision } = result.meta;
    const changed = this.revision !== undefined && this.revision !== revision;
    if (changed) {
      // Labels of another revision must not stay beside these ones.
      this.cancel();
      this.resolved.clear();
    }
    this.revision = revision;
    const found = new Map(result.data.map((label) => [label.id, label]));
    for (const id of batch)
      this.resolved.set(id, { label: found.get(id) ?? null, error: null });
    this.fetchedAt = Date.now();
    if (changed) this.request([...this.watchers.keys()]);
    this.bump();
    this.store.noteRevision(this.scope, revision, this);
  }

  private fail(batch: readonly string[], error: DepartmentQueryError): void {
    if (isDenied(error)) {
      this.store.deny(this.scope, error, 'names', this);
      this.deny(error);
      return;
    }
    for (const id of batch) {
      // A failed refresh keeps the label it would have replaced; a failure is never taken for a refusal.
      if (this.resolved.get(id)?.label) continue;
      this.resolved.set(id, { label: null, error });
    }
    this.bump();
  }

  /** Every name of the scope goes, not just one batch's, and nothing is asked again automatically. */
  public deny(error: DepartmentQueryError): void {
    this.cancel();
    for (const id of new Set([
      ...this.resolved.keys(),
      ...this.watchers.keys(),
    ]))
      this.resolved.set(id, { label: null, error });
    this.bump();
  }

  protected unwatched(): void {}

  /** Reloads the watched IDs for another revision, dropping every earlier label and failure but not a refusal. */
  public invalidate(): void {
    if (this.denied) return;
    this.cancel();
    this.resolved.clear();
    this.releasedIds.clear();
    this.revision = undefined;
    this.request([...this.watchers.keys()]);
    this.bump();
  }

  /** The store has lifted the scope's refusal before calling this. */
  public reload(): void {
    this.invalidate();
  }

  /**
   * Asks again for labels already shown, keeping them until the answer, such as for a selected value a refreshed
   * list no longer contains.
   */
  public recheck(ids: readonly string[]): void {
    if (this.denied) return;
    this.request(
      ids.filter((id) => this.watchers.has(id)),
      new Set(ids),
    );
  }

  /** Reloads only the IDs whose lookup failed. */
  public retry(): void {
    if (this.denied) return;
    const failed = [...this.resolved]
      .filter(([, state]) => state.error)
      .map(([id]) => id);
    for (const id of failed) this.resolved.delete(id);
    this.request(failed);
    this.bump();
  }

  public revalidate(): void {
    if (
      !this.watchers.size ||
      this.inFlight.size ||
      this.pending.size ||
      this.denied
    )
      return;
    if (Date.now() - this.fetchedAt < REVALIDATE_AFTER_MS) return;
    // Keep showing the current labels until the new answer replaces them.
    this.fetchedAt = Date.now();
    this.lookup([...this.watchers.keys()]);
  }

  public dispose(): void {
    clearTimeout(this.timer);
    clearTimeout(this.namesReleaseTimer);
    this.cancel();
  }
}

export interface TreeData {
  readonly departments: readonly DepartmentOption[];
  readonly revision: string;
}

export type TreeQuery = Query<TreeData>;

/** The cache scope of a source and record. */
export function scopeKey(source: string, recordId: string | undefined): string {
  return JSON.stringify([source, recordId ?? null]);
}

async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = Array.from({ length: items.length });
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}

export class DepartmentStore {
  private readonly entries = new Map<string, Entry>();
  private readonly revisions = new Map<string, string>();
  /**
   * Refusals per scope. They belong to this store, that is to one session and permission revision, and are lifted
   * only by `reload()`; dropping an unwatched entry does not forget them.
   */
  private readonly refusedLists = new Map<string, DepartmentQueryError>();
  private readonly refusedNames = new Map<string, DepartmentQueryError>();
  private disposed = false;

  public constructor(private readonly api: ApiClient) {}

  private path(source: string, action: 'options' | 'resolveNames'): string {
    return `organization/departmentSources/${encodeURIComponent(source)}/${action}`;
  }

  private optionsPage(
    source: string,
    recordId: string | undefined,
    query: { q?: string; page: number; pageSize: number },
    signal: AbortSignal,
  ): Promise<DepartmentOptionsResult> {
    return this.api.request<DepartmentOptionsResult>({
      path: this.path(source, 'options'),
      query: {
        page: query.page,
        pageSize: query.pageSize,
        ...(query.q ? { q: query.q } : {}),
        ...(recordId === undefined ? {} : { recordId }),
      },
      signal,
    });
  }

  private entry<T extends Entry>(key: string, create: () => T): T {
    let entry = this.entries.get(key) as T | undefined;
    if (!entry) {
      entry = create();
      this.entries.set(key, entry);
    }
    return entry;
  }

  /** Every active option of a source, loaded page by page and checked to come from one revision. */
  public tree(source: string, recordId: string | undefined): TreeQuery {
    const scope = scopeKey(source, recordId);
    const key = `tree:${scope}`;
    return this.entry(
      key,
      () =>
        new Query(this, scope, key, async (signal) => {
          const page = (number: number) =>
            this.optionsPage(
              source,
              recordId,
              { page: number, pageSize: TREE_PAGE_SIZE },
              signal,
            );
          for (let attempt = 0; attempt < TREE_ATTEMPTS; attempt += 1) {
            const first = await page(1);
            const count = Math.ceil(first.meta.total / TREE_PAGE_SIZE);
            const rest = await mapLimit(
              Array.from({ length: Math.max(0, count - 1) }, (_, i) => i + 2),
              TREE_PAGE_CONCURRENCY,
              page,
            );
            const { revision, total } = first.meta;
            if (
              rest.some(
                (next) =>
                  next.meta.revision !== revision || next.meta.total !== total,
              )
            )
              continue;
            const seen = new Set<string>();
            const data = [first, ...rest]
              .flatMap((next) => next.data)
              .filter((option) => !seen.has(option.id) && seen.add(option.id));
            if (data.length !== total) continue;
            return { data: { departments: data, revision }, revision };
          }
          throw new RevisionChanged();
        }),
    );
  }

  /** One search, starting at page one. */
  public options(
    source: string,
    recordId: string | undefined,
    q: string,
    pageSize: number,
  ): OptionsQuery {
    const scope = scopeKey(source, recordId);
    const key = `options:${JSON.stringify([source, recordId ?? null, q, pageSize])}`;
    return this.entry(
      key,
      () =>
        new OptionsQuery(this, scope, key, (page, signal) =>
          this.optionsPage(source, recordId, { q, page, pageSize }, signal),
        ),
    );
  }

  public names(source: string, recordId: string | undefined): NameScope {
    const scope = scopeKey(source, recordId);
    return this.entry(
      `names:${scope}`,
      () =>
        new NameScope(this, scope, (ids, signal) =>
          this.api.request<DepartmentNamesResult>({
            path: this.path(source, 'resolveNames'),
            method: 'POST',
            json: { ids, ...(recordId === undefined ? {} : { recordId }) },
            signal,
          }),
        ),
    );
  }

  /** Records a scope's revision; a different one discards every other result of the scope. */
  public noteRevision(
    scope: string,
    revision: string,
    from: Entry | undefined,
  ): void {
    const previous = this.revisions.get(scope);
    this.revisions.set(scope, revision);
    if (previous === undefined || previous === revision) {
      if (from) return;
    }
    for (const entry of this.entries.values())
      if (entry.scope === scope && entry !== from) entry.invalidate();
  }

  public listRefusal(scope: string): DepartmentQueryError | undefined {
    return this.refusedLists.get(scope);
  }

  public nameRefusal(scope: string): DepartmentQueryError | undefined {
    return this.refusedNames.get(scope);
  }

  /**
   * Records a refusal. A refused list refuses the scope's other lists and its names too; a refused name lookup refuses
   * only the names, since a source may grant names separately from its choices.
   */
  public deny(
    scope: string,
    error: DepartmentQueryError,
    kind: 'list' | 'names',
    from: Entry,
  ): void {
    if (kind === 'list') this.refusedLists.set(scope, error);
    this.refusedNames.set(scope, error);
    for (const entry of this.entries.values())
      if (
        entry.scope === scope &&
        entry !== from &&
        (kind === 'list' || entry instanceof NameScope)
      )
        entry.deny(error);
  }

  /** Reloads every list and name of a source and record, lifting a refusal. */
  public reload(source: string, recordId: string | undefined): void {
    const scope = scopeKey(source, recordId);
    this.revisions.delete(scope);
    this.refusedLists.delete(scope);
    this.refusedNames.delete(scope);
    for (const entry of this.entries.values())
      if (entry.scope === scope) entry.reload();
  }

  /** Revalidates what is on screen, such as when the window regains focus. */
  public revalidate(): void {
    if (this.disposed) return;
    for (const entry of this.entries.values()) entry.revalidate();
  }

  public drop(entry: Entry): void {
    if (entry.watched || this.entries.get(entry.key) !== entry) return;
    entry.dispose();
    this.entries.delete(entry.key);
  }

  public dispose(): void {
    this.disposed = true;
    for (const entry of this.entries.values()) entry.dispose();
    this.entries.clear();
  }
}
