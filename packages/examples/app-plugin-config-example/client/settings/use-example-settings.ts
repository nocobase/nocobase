import {
  ApiClientError,
  errorToastOptions,
  useApiClient,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import type { SettingsPayload, SettingsUpdate } from './types.js';

/** Shows a failed request as a toast: the server's own message, or `fallback` when it sent none. */
export function useErrorToast(): (error: unknown, fallback: string) => void {
  const toaster = useToaster();
  return useCallback(
    (error, fallback) => {
      toaster.show({
        type: 'error',
        title: error instanceof ApiClientError ? error.message : fallback,
        ...errorToastOptions(error),
      });
    },
    [toaster],
  );
}

export interface SettingsWrite {
  readonly path: string;
  readonly method: 'PATCH' | 'PUT' | 'DELETE';
  readonly values?: Readonly<Record<string, unknown>>;
  /** The message when the server gives none. */
  readonly failure: string;
}

export interface ExampleSettings {
  /** Null until the first read succeeds; a failed refresh keeps the last answer. */
  readonly settings: SettingsPayload | null;
  readonly loading: boolean;
  readonly refresh: () => void;
  /**
   * Sends a change with the revision the settings were read at and shows the settings it answers. Resolves with
   * undefined after a failure, which is already reported.
   */
  readonly write: (
    change: SettingsWrite,
  ) => Promise<SettingsUpdate | undefined>;
}

export function useExampleSettings(): ExampleSettings {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const api = useApiClient();
  const showError = useErrorToast();
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    (isCurrent: () => boolean): Promise<void> =>
      api
        .request<{ data: SettingsPayload }>({
          path: '/example/settings',
          method: 'GET',
        })
        .then((response) => {
          if (isCurrent()) setSettings(response.data);
        })
        .catch((error: unknown) => {
          if (isCurrent()) showError(error, t('page.loadError'));
        })
        .finally(() => {
          if (isCurrent()) setLoading(false);
        }),
    [api, showError, t],
  );

  useEffect(() => {
    let active = true;
    void load(() => active);
    return () => {
      active = false;
    };
  }, [load]);

  const refresh = () => {
    setLoading(true);
    void load(() => true);
  };

  const write = async ({
    path,
    method,
    values,
    failure,
  }: SettingsWrite): Promise<SettingsUpdate | undefined> => {
    if (!settings) return undefined;
    try {
      const response = await api.request<{ data: SettingsUpdate }>({
        path,
        method,
        json: { revision: settings.revision, ...values },
      });
      setSettings(response.data);
      return response.data;
    } catch (error) {
      showError(error, failure);
      return undefined;
    }
  };

  return { settings, loading, refresh, write };
}
