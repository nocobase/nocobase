/** `/api/config/appearance`; the shapes mirror `server/routes/schemas.ts`. */
import { useApiClient } from '@nocobase/app-client';
import type {
  ConfigItemView,
  ConfigTakesEffect,
} from '@nocobase/app-client/config';
import { useMemo } from 'react';

export interface SettingsView {
  readonly revision: string;
  readonly storeEnabled: boolean;
  readonly canManage: boolean;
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
    };
  }, [client]);
}
