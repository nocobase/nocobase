/**
 * The configuration API as the settings page reads it: `/api/config`, `/api/config/status` and `/api/config/restart`
 * through the application's API client. The shapes mirror `server/routes/schemas.ts`.
 */
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import type {
  ConfigChangeInput,
  ConfigItemView,
  ConfigListMeta,
  ConfigTakesEffect,
  ConfigUpdateResult,
} from '@nocobase/app-client/config';
import { useMemo } from 'react';

export type {
  ConfigApply,
  ConfigItemStatus,
  ConfigItemType,
  ConfigListMeta,
  ConfigNamedEntryFieldView,
  ConfigNamedEntryGroupView,
  ConfigNamedEntryVariantView,
  ConfigReadonlyReason,
  ConfigSectionMetaView,
  ConfigUpdateResult,
  ConfigWarning,
} from '@nocobase/app-client/config';

/** One configuration value, as `GET /api/config` lists it. */
export type ConfigItem = ConfigItemView;

export interface ConfigList {
  readonly items: readonly ConfigItem[];
  readonly meta: ConfigListMeta;
}

export type ConfigChange = ConfigChangeInput;

export type TakesEffect = ConfigTakesEffect;

export interface ConfigNode {
  readonly nodeId: string;
  readonly online: boolean;
  readonly applied: boolean;
  readonly storeRevision: string;
  readonly deploymentRevision: string;
  readonly envRevision: string;
  readonly pendingRestart: readonly string[];
  readonly pendingRestartAll: readonly string[];
  readonly shadowed: readonly string[];
  readonly errors: readonly {
    readonly reason: string;
    readonly path: string;
  }[];
  readonly startedAt: string;
  readonly reconciledAt: string;
  readonly heartbeatAt: string;
}

export interface ConfigClusterStatus {
  readonly storeRevision: string;
  readonly notifier: {
    readonly adapter: string;
    readonly sharing: 'local' | 'shared' | 'unknown';
  };
  readonly nodes: {
    readonly total: number;
    readonly online: number;
    readonly applied: number;
    readonly pendingRestart: number;
    readonly errors: number;
  };
  readonly deploymentRevisionDiverged: boolean;
  readonly envRevisionDiverged: boolean;
  readonly items: readonly ConfigNode[];
  readonly warnings: readonly {
    readonly code: string;
    readonly message: string;
  }[];
}

export type RestartScope = 'auto' | 'rolling' | 'all';

export interface ConfigRestartResult {
  readonly scope: 'rolling' | 'all';
  readonly paths: readonly string[];
}

export interface ConfigApi {
  list(): Promise<ConfigList>;
  update(body: {
    readonly expectedRevision: string;
    readonly dryRun?: boolean;
    readonly changes: readonly ConfigChange[];
  }): Promise<ConfigUpdateResult>;
  status(): Promise<ConfigClusterStatus>;
  restart(scope: RestartScope): Promise<ConfigRestartResult>;
}

export function useConfigApi(): ConfigApi {
  const client = useApiClient();
  return useMemo(
    () => ({
      async list() {
        const response = await client.request<{
          data: ConfigItem[];
          meta: ConfigListMeta;
        }>({ path: 'config' });
        return { items: response.data, meta: response.meta };
      },
      async update(body) {
        const response = await client.request<{ data: ConfigUpdateResult }>({
          path: 'config',
          method: 'PATCH',
          json: body,
        });
        return response.data;
      },
      async status() {
        const response = await client.request<{ data: ConfigClusterStatus }>({
          path: 'config/status',
        });
        return response.data;
      },
      async restart(scope) {
        const response = await client.request<{ data: ConfigRestartResult }>({
          path: 'config/restart',
          method: 'POST',
          json: { scope },
        });
        return response.data;
      },
    }),
    [client],
  );
}

/** What a failed request reports in the standard error body: its `reason` and the configuration's `metadata`. */
export interface ConfigApiFailure {
  readonly reason?: string;
  readonly status?: number;
  readonly hint?: string;
  /** The store revision a `CONFIG_REVISION_CONFLICT` reports. */
  readonly current?: string;
  readonly paths: readonly {
    readonly path: string;
    readonly reason?: string;
    readonly message?: string;
  }[];
}

export function readFailure(error: unknown): ConfigApiFailure {
  if (!(error instanceof ApiClientError)) return { paths: [] };
  const payload = error.payload as
    { error?: { metadata?: Record<string, unknown> } } | undefined;
  const metadata = payload?.error?.metadata ?? {};
  return {
    ...(error.reason ? { reason: error.reason } : {}),
    status: error.status,
    ...(typeof metadata.hint === 'string' ? { hint: metadata.hint } : {}),
    ...(typeof metadata.current === 'string'
      ? { current: metadata.current }
      : {}),
    paths: Array.isArray(metadata.paths)
      ? (metadata.paths as ConfigApiFailure['paths'])
      : [],
  };
}
