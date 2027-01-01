/**
 * The requests of the people picker for a step of an approval. The Users plugin's picker reads people from user
 * management; whoever only configures approvals may not, so they come from the approval plugin here.
 */
import {
  ApiClientError,
  type ApiClient,
  type ApiRequestOptions,
} from '@nocobase/app-client';
import type { UserScopeUser } from '@nocobase/app-plugin-users/client';

import type { PersonRef } from '../lib/api.js';
import {
  isEnvPlaceholder,
  userConditions,
  type UserScopeCondition,
} from '../../shared/user-scope.js';

const CANDIDATES_PATH = 'users/scopes/candidates';
const PREVIEW_PATH = 'users/scopes/resolve';
/** Without paging, a longer list is narrowed by typing. */
const CANDIDATES = 50;

/** The people of a condition as the Users plugin resolves it; `undefined` for a condition it knows itself. */
function expand(
  { type, params }: UserScopeCondition,
  subjectId: string | undefined,
): UserScopeCondition[] | undefined {
  if (isEnvPlaceholder(type)) {
    const held = params as
      | {
          readonly userIds?: readonly string[];
          readonly conditions?: readonly UserScopeCondition[];
        }
      | undefined;
    return [
      ...userConditions([{ type: 'env' }], held?.userIds ?? []),
      ...(held?.conditions ?? []),
    ];
  }
  if (type === 'applicant')
    return subjectId
      ? [{ type: 'users', params: { userIds: [subjectId] } }]
      : [];
  return undefined;
}

/**
 * The application's API client as the picker of a step uses it: people come from the approval plugin's lookup, and a
 * preview resolves the people this environment holds and the applicant. A refused condition is reported at the card it
 * came from.
 */
export function previewingEnvironment(api: ApiClient): ApiClient {
  return {
    stream: (options) => api.stream(options),
    repository: (name) => api.repository(name),
    request: async <TResponse, TJson>(
      options: ApiRequestOptions<TJson>,
    ): Promise<TResponse> => {
      if (options.path === CANDIDATES_PATH) {
        const { q, ids } = (options.query ?? {}) as Record<string, string>;
        const { data } = await api.request<{ data: PersonRef[] }>({
          path: 'approvalFlows/people',
          query: ids ? { ids } : { ...(q ? { q } : {}), pageSize: CANDIDATES },
        });
        return {
          data: data.map(
            ({
              id,
              nickname,
              username,
              email = '',
            }: PersonRef & { email?: string }): UserScopeUser => ({
              id,
              name: nickname,
              email,
              ...(username ? { username } : {}),
            }),
          ),
          meta: { page: 1, pageSize: data.length, total: data.length },
        } as TResponse;
      }
      const json = options.json as
        | {
            conditions?: readonly UserScopeCondition[];
            subjectId?: string;
          }
        | undefined;
      if (options.path !== PREVIEW_PATH || !json?.conditions)
        return api.request<TResponse, TJson>(options);
      const cards: number[] = [];
      const conditions = json.conditions.flatMap((entry, card) => {
        const expanded = expand(entry, json.subjectId) ?? [entry];
        cards.push(...expanded.map(() => card));
        return expanded;
      });
      try {
        return await api.request<TResponse, unknown>({
          ...options,
          json: { ...json, conditions },
        } as ApiRequestOptions<unknown>);
      } catch (error) {
        throw atCard(error, cards);
      }
    },
  };
}

/** The same refusal, its `conditions.<index>` naming the card instead of the expanded condition. */
function atCard(error: unknown, cards: readonly number[]): unknown {
  if (!(error instanceof ApiClientError)) return error;
  const payload = error.payload as
    { error?: { fieldViolations?: readonly { field?: string }[] } } | undefined;
  const violations = payload?.error?.fieldViolations;
  if (!violations) return error;
  return new ApiClientError(error.message, {
    ...error,
    payload: {
      ...payload,
      error: {
        ...payload.error,
        fieldViolations: violations.map((violation) => ({
          ...violation,
          field: violation.field?.replace(
            /^conditions\.(\d+)/u,
            (_, index: string) => `conditions.${cards[Number(index)] ?? index}`,
          ),
        })),
      },
    },
  });
}
