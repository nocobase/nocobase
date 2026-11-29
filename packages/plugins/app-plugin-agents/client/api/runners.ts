/**
 * The browser API of `/api/agents/runners`, typed with the `shared/` view models: one method per endpoint, answers
 * unwrapped from `{ data }`. Failures throw `ApiClientError` (`status`, `reason`, `domain`).
 */
import type { QuotaMarkTarget } from '../../shared/quota.js';
import type { RunnerWorkspacePage } from '../../shared/runners.js';

import type { ApiClient } from '@nocobase/app-client';

import type {
  RegistrationToken,
  RegistrationTokenInput,
  Runner,
  RunnerHeldItem,
  RunnerPatch,
  RunnerRunsPage,
  RunnerSummary,
  RunnerListItem,
} from '../../shared/runners.js';

type Method = 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Query = Readonly<Record<string, string | number | boolean | undefined>>;

const BASE = 'agents/runners';
const id = (value: string): string => encodeURIComponent(value);
const pathOf = (path: string): string => (path ? `${BASE}/${path}` : BASE);

export class RunnersApi {
  private readonly api: ApiClient;

  public constructor(api: ApiClient) {
    this.api = api;
  }

  // Runners

  public runners(): Promise<RunnerListItem[]> {
    return this.list('');
  }

  /** The runner list with how many runs wait in the queue (`meta.queuedRuns`; null from an application without it). */
  public async runnersOverview(): Promise<{
    readonly runners: RunnerListItem[];
    readonly queuedRuns: number | null;
  }> {
    const answer = await this.api.request<{
      readonly data: RunnerListItem[];
      readonly meta?: { readonly queuedRuns?: number };
    }>({ path: pathOf('') });
    return {
      runners: answer.data,
      queuedRuns: answer.meta?.queuedRuns ?? null,
    };
  }

  public clearQuota(runnerId: string, target: QuotaMarkTarget): Promise<void> {
    return this.send(`${id(runnerId)}/quota/clear`, 'POST', target);
  }
  public runnerWorkspaces(
    runnerId: string,
    status = 'all',
    page = 1,
  ): Promise<RunnerWorkspacePage> {
    return this.api.request<RunnerWorkspacePage>({
      path: pathOf(`${id(runnerId)}/workspaces`),
      query: { status, page, pageSize: 50 },
    });
  }

  public runner(runnerId: string): Promise<RunnerSummary> {
    return this.get(id(runnerId));
  }

  /** What the runner holds now: runs, then jobs. */
  public runnerWork(runnerId: string): Promise<RunnerHeldItem[]> {
    return this.list(`${id(runnerId)}/work`);
  }

  /** Its latest runs, newest first. */
  public runnerRuns(
    runnerId: string,
    cursor?: string,
  ): Promise<RunnerRunsPage> {
    return this.api.request<RunnerRunsPage>({
      path: pathOf(`${id(runnerId)}/runs`),
      query: { cursor },
    });
  }

  public createRegistrationToken(
    input: RegistrationTokenInput,
  ): Promise<RegistrationToken> {
    return this.send('registrationTokens', 'POST', input);
  }

  public updateRunner(
    runnerId: string,
    patch: RunnerPatch,
  ): Promise<Omit<Runner, 'quotaRevision'>> {
    return this.send(id(runnerId), 'PATCH', patch);
  }

  public revokeRunner(
    runnerId: string,
  ): Promise<Omit<Runner, 'quotaRevision'>> {
    return this.send(`${id(runnerId)}/revoke`, 'POST');
  }

  public deleteRunner(runnerId: string): Promise<void> {
    return this.send(id(runnerId), 'DELETE');
  }

  private async list<T>(path: string, query?: Query): Promise<T[]> {
    return await this.get<T[]>(path, query);
  }

  private async get<T>(path: string, query?: Query): Promise<T> {
    const clean = query
      ? Object.fromEntries(
          Object.entries(query).filter(
            ([, value]) => value !== undefined && value !== '',
          ),
        )
      : undefined;
    const { data } = await this.api.request<{ readonly data: T }>({
      path: pathOf(path),
      ...(clean && Object.keys(clean).length > 0 ? { query: clean } : {}),
    });
    return data;
  }

  private async send<T = void>(
    path: string,
    method: Method,
    json?: unknown,
  ): Promise<T> {
    const answer = await this.api.request<{ readonly data: T } | undefined>({
      path: pathOf(path),
      method,
      ...(json === undefined ? {} : { json }),
    });
    return answer?.data as T;
  }
}
