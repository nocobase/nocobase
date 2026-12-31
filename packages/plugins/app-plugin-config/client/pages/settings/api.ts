/** `/api/config/appearance`; the shapes mirror `server/routes/schemas.ts`. */
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useMemo } from 'react';

import { APPEARANCE_ASSET_PATH } from '../../../shared/assets.js';

export interface ConfigItemView {
  readonly path: string;
  readonly value: unknown;
  readonly pendingValue?: unknown;
  readonly source: 'defaults' | 'deployment' | 'store' | 'env' | 'runtime';
  readonly variable?: string;
  readonly shadowedBy?: string;
  readonly storeValue?: unknown;
  readonly baseValue?: unknown;
  readonly enum?: readonly unknown[];
  readonly actions: readonly ('set' | 'reset')[];
}

export type ConfigTakesEffect = 'now' | 'restart' | 'restartAll' | 'shadowed';

export interface SettingsView {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
  /** Whether brand images can be uploaded: the application has a default disk to store them on. */
  readonly uploadsEnabled?: boolean;
  readonly items: readonly ConfigItemView[];
  /** The languages the application offers. */
  readonly locales: readonly {
    readonly locale: string;
    readonly label: string;
  }[];
}

export interface SettingsUpdate extends SettingsView {
  readonly takesEffect: ConfigTakesEffect;
}

export interface SettingsApi {
  read(): Promise<SettingsView>;
  /** Saves the given fields; `null` removes a stored value. */
  update(
    revision: string,
    values: Readonly<Record<string, unknown>>,
  ): Promise<SettingsUpdate>;
  /** Stores a brand image and returns the path to save as its setting. */
  uploadAsset(file: File): Promise<string>;
}

export function useSettingsApi(): SettingsApi {
  const client = useApiClient();
  return useMemo(() => {
    const path = 'config/appearance';
    return {
      async read() {
        return (await client.request<{ data: SettingsView }>({ path })).data;
      },
      async update(revision, values) {
        const response = await client.request<{ data: SettingsUpdate }>({
          path,
          method: 'PATCH',
          json: { ...values, revision },
        });
        return response.data;
      },
      async uploadAsset(file) {
        const body = new FormData();
        body.append('file', file);
        const response = await client.request<{ data: { url: string } }>({
          path: APPEARANCE_ASSET_PATH.slice(1),
          method: 'POST',
          body,
        });
        return response.data.url;
      },
    };
  }, [client]);
}

export function readFailure(error: unknown): {
  readonly reason?: string;
  readonly paths: string[];
} {
  if (!(error instanceof ApiClientError)) return { paths: [] };
  const payload = error.payload as
    { error?: { metadata?: { paths?: { path: string }[] } } } | undefined;
  const paths = payload?.error?.metadata?.paths;
  return {
    ...(error.reason ? { reason: error.reason } : {}),
    paths: Array.isArray(paths) ? paths.map(({ path }) => path) : [],
  };
}
