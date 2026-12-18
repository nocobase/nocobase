import { useApiClient } from '@nocobase/app-client';
import { useCallback, useEffect, useState } from 'react';

import type {
  AuthenticationProviderSummary,
  AuthenticationSettings,
  AuthenticationSettingsSaved,
  AuthenticationSettingsUpdate,
} from '../../shared/settings.js';

export type {
  AuthenticationMailerOption,
  AuthenticationProviderSummary,
  AuthenticationSettings,
  AuthenticationSettingsChange,
  AuthenticationSettingsSaved,
  AuthenticationSettingsUpdate,
  AuthenticationSignInMethod,
  ConfigOrigin,
  InvitationSenderDescription,
  SettingValue,
  SignInEntryLabel,
} from '../../shared/settings.js';

export interface Query<TData> {
  readonly data?: TData;
  readonly error?: unknown;
  /** Nothing has been read yet. */
  readonly isPending: boolean;
  /** A read is running, the first one or a `refetch()`; what the last read gave stays meanwhile. */
  readonly isFetching: boolean;
  readonly refetch: () => void;
  /** Shows `data` as if it had just been read, such as what a save answered. */
  readonly replace: (data: TData) => void;
}

function useRead<TData>(path: string): Query<TData> {
  const api = useApiClient();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    readonly data?: TData;
    readonly error?: unknown;
    readonly isPending: boolean;
    readonly isFetching: boolean;
  }>({ isPending: true, isFetching: true });
  useEffect(() => {
    let active = true;
    api.request<{ readonly data: TData }>({ path }).then(
      (response) => {
        if (active)
          setState({
            data: response.data,
            isPending: false,
            isFetching: false,
          });
      },
      (error: unknown) => {
        if (active) setState({ error, isPending: false, isFetching: false });
      },
    );
    return () => {
      active = false;
    };
  }, [api, path, attempt]);
  const refetch = useCallback(() => {
    setState((current) => ({ ...current, isFetching: true }));
    setAttempt((value) => value + 1);
  }, []);
  const replace = useCallback((data: TData) => {
    setState({ data, isPending: false, isFetching: false });
  }, []);
  return { ...state, refetch, replace };
}

/** `GET /api/authentication/settings`: the effective settings, for those who may read them. */
export function useAuthenticationSettings(): Query<AuthenticationSettings> {
  return useRead<AuthenticationSettings>('authentication/settings');
}

/** `GET /api/authentication/providers`: the single sign-on and social providers a person can link. */
export function useAuthenticationProviders(): Query<
  readonly AuthenticationProviderSummary[]
> {
  return useRead<readonly AuthenticationProviderSummary[]>(
    'authentication/providers',
  );
}

/** `PATCH /api/authentication/settings`: saves the changed settings and answers them as they are now. */
export function useUpdateAuthenticationSettings(): (
  input: AuthenticationSettingsUpdate,
) => Promise<AuthenticationSettingsSaved> {
  const api = useApiClient();
  return useCallback(
    (input) =>
      api
        .request<{ readonly data: AuthenticationSettingsSaved }>({
          path: 'authentication/settings',
          method: 'PATCH',
          json: input,
        })
        .then((response) => response.data),
    [api],
  );
}
