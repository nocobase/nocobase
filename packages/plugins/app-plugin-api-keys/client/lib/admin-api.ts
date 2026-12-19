import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { useMemo } from 'react';

import type { ApiKeyView, KeyPermissions } from '../../shared/scopes.js';

/** The system keys a list page shows. */
export const SYSTEM_KEYS_PAGE = 20;

/** A system key as `/api/systemApiKeys` answers it. */
export interface SystemKey extends ApiKeyView {
  readonly identityId: string;
  readonly owner: { readonly id: string; readonly name: string } | null;
  readonly managedBy: {
    readonly kind: string;
    readonly id: string;
    readonly title: string;
  } | null;
  readonly createdById: string | null;
  readonly permissions: KeyPermissions;
}

export interface SystemKeyEvent {
  readonly id: string;
  readonly action:
    | 'create'
    | 'update'
    | 'permissions'
    | 'rotate'
    | 'disable'
    | 'enable'
    | 'delete'
    | 'adopt';
  readonly actor: { readonly id: string; readonly name: string } | null;
  readonly details: Readonly<Record<string, unknown>> | null;
  readonly createdAt: string;
}

export interface MemberKey extends ApiKeyView {
  readonly member: {
    readonly id: string;
    readonly name: string;
    readonly disabled: boolean;
  };
}

/** The rules the Key rules page changes. */
export type KeyRuleField =
  | 'allowSameAsMe'
  | 'personalMaxDays'
  | 'personalDefaultDays'
  | 'idleDisableDays';

/** How one rule can be changed on the page, as `GET /api/apiKeys/rules` answers it. */
export interface KeyRuleSetting {
  /** A default, `config.yml` (`config`), an environment variable, a value saved on the page (`store`) or the code. */
  readonly source: 'default' | 'config' | 'environment' | 'store' | 'code';
  readonly editable: boolean;
  /** `storeDisabled`, `locked`, `shadowedByEnv` or `notWritable`. */
  readonly readonlyReason?: string;
  readonly env?: string;
  /** A value saved on the page is in use. */
  readonly stored: boolean;
  /** That value hides one from `config.yml`. */
  readonly overridden: boolean;
  /** What restoring returns to; `null` for no limit or off. */
  readonly restoreValue?: boolean | number | null;
}

/** The rules as they apply now; `null` days mean no limit or off. */
export interface KeyRules {
  readonly allowSameAsMe: boolean;
  readonly personalMaxDays: number | null;
  readonly personalDefaultDays: number;
  readonly idleDisableDays: number | null;
  readonly idleSince: null;
  /** Absent when the application cannot change its configuration at runtime. */
  readonly configuration?: {
    readonly revision: string;
    readonly storeEnabled: boolean;
    readonly canConfigure: boolean;
  };
  readonly fields: Readonly<Record<KeyRuleField, KeyRuleSetting>>;
}

/** The body of `PATCH /api/apiKeys/rules`: the revision read, the rules that changed, or the rules to restore. */
export interface KeyRulesUpdate {
  readonly revision: string;
  readonly allowSameAsMe?: boolean;
  readonly personalMaxDays?: number | null;
  readonly personalDefaultDays?: number;
  readonly idleDisableDays?: number | null;
  readonly restore?: true | readonly KeyRuleField[];
}

/** What saving changed: `now`, or `shadowed` while an environment variable keeps a value in use. */
export interface KeyRulesChange {
  readonly takesEffect: 'now' | 'restart' | 'restartAll' | 'shadowed';
  readonly hint?: string;
  readonly shadowed: readonly {
    readonly path: string;
    readonly variable?: string;
  }[];
}

export interface CreateSystemKeyInput {
  readonly name: string;
  readonly description: string | null;
  readonly ownerId: string | null;
  readonly expiresInDays: number | null;
  readonly permissions: KeyPermissions;
}

/** System settings › API keys, over `/api/systemApiKeys` and `/api/apiKeys`. */
export interface ApiKeysAdminApi {
  systemKeys(filter: {
    search?: string;
    managed?: boolean;
    keyId?: string;
    page?: number;
  }): Promise<{ data: SystemKey[]; total: number }>;
  systemKey(identityId: string): Promise<SystemKey>;
  createSystemKey(
    input: CreateSystemKeyInput,
  ): Promise<{ key: SystemKey; secret: string }>;
  updateSystemKey(
    identityId: string,
    input: {
      name?: string;
      description?: string | null;
      ownerId?: string | null;
    },
  ): Promise<SystemKey>;
  setPermissions(
    identityId: string,
    permissions: KeyPermissions,
  ): Promise<SystemKey>;
  rotate(identityId: string): Promise<{ key: SystemKey; secret: string }>;
  setEnabled(identityId: string, enabled: boolean): Promise<SystemKey>;
  remove(identityId: string): Promise<void>;
  events(identityId: string): Promise<SystemKeyEvent[]>;
  memberKeys(filter: {
    search?: string;
    sameAsMember?: boolean;
    idleDays?: number;
    keyId?: string;
    page?: number;
  }): Promise<{ data: MemberKey[]; total: number }>;
  revokeMemberKey(keyId: string): Promise<void>;
  rules(): Promise<KeyRules>;
  saveRules(
    update: KeyRulesUpdate,
  ): Promise<{ rules: KeyRules; change: KeyRulesChange }>;
}

export function createApiKeysAdminApi(api: ApiClient): ApiKeysAdminApi {
  const key = (identityId: string) =>
    `systemApiKeys/${encodeURIComponent(identityId)}`;
  const data = async <T>(promise: Promise<{ data: T }>): Promise<T> =>
    (await promise).data;
  return {
    systemKeys: async ({ search, managed, keyId, page }) => {
      const answer = await api.request<{
        data: SystemKey[];
        meta: { total: number };
      }>({
        path: 'systemApiKeys',
        query: {
          ...(managed === undefined ? {} : { managed: String(managed) }),
          pageSize: String(SYSTEM_KEYS_PAGE),
          ...(page ? { page: String(page) } : {}),
          ...(search ? { q: search } : {}),
          ...(keyId ? { keyId } : {}),
        },
      });
      return { data: answer.data, total: answer.meta.total };
    },
    systemKey: (identityId) =>
      data(api.request<{ data: SystemKey }>({ path: key(identityId) })),
    createSystemKey: (input) =>
      data(
        api.request<{ data: { key: SystemKey; secret: string } }>({
          path: 'systemApiKeys',
          method: 'POST',
          json: input,
        }),
      ),
    updateSystemKey: (identityId, input) =>
      data(
        api.request<{ data: SystemKey }>({
          path: key(identityId),
          method: 'PATCH',
          json: input,
        }),
      ),
    setPermissions: (identityId, permissions) =>
      data(
        api.request<{ data: SystemKey }>({
          path: `${key(identityId)}/permissions`,
          method: 'PUT',
          json: { permissions },
        }),
      ),
    rotate: (identityId) =>
      data(
        api.request<{ data: { key: SystemKey; secret: string } }>({
          path: `${key(identityId)}/rotate`,
          method: 'POST',
        }),
      ),
    setEnabled: (identityId, enabled) =>
      data(
        api.request<{ data: SystemKey }>({
          path: `${key(identityId)}/${enabled ? 'enable' : 'disable'}`,
          method: 'POST',
        }),
      ),
    remove: async (identityId) => {
      await api.request({ path: key(identityId), method: 'DELETE' });
    },
    events: (identityId) =>
      data(
        api.request<{ data: SystemKeyEvent[] }>({
          path: `${key(identityId)}/events`,
        }),
      ),
    memberKeys: async (filter) => {
      const answer = await api.request<{
        data: MemberKey[];
        meta: { total: number };
      }>({
        path: 'apiKeys/members',
        query: {
          ...(filter.search ? { q: filter.search } : {}),
          ...(filter.sameAsMember ? { sameAsMember: 'true' } : {}),
          ...(filter.idleDays ? { idleDays: String(filter.idleDays) } : {}),
          ...(filter.keyId ? { keyId: filter.keyId } : {}),
          ...(filter.page ? { page: String(filter.page) } : {}),
        },
      });
      return { data: answer.data, total: answer.meta.total };
    },
    revokeMemberKey: async (keyId) => {
      await api.request({
        path: `apiKeys/members/${encodeURIComponent(keyId)}`,
        method: 'DELETE',
      });
    },
    rules: () =>
      data(api.request<{ data: KeyRules }>({ path: 'apiKeys/rules' })),
    saveRules: (update) =>
      data(
        api.request<{ data: { rules: KeyRules; change: KeyRulesChange } }>({
          path: 'apiKeys/rules',
          method: 'PATCH',
          json: update,
        }),
      ),
  };
}

export function useApiKeysAdminApi(): ApiKeysAdminApi {
  const api = useApiClient();
  return useMemo(() => createApiKeysAdminApi(api), [api]);
}
