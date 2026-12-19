import { useApiClient, type ApiClient } from '@nocobase/app-client';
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

// The reads each application's `ApiClient` shares, by path, while a reader of that path is mounted. A guide renders
// inside the Authentication page, so opened directly both read the settings: the guide takes the page's read, finished
// or not, instead of sending its own. The read is forgotten once nothing that uses it is mounted.
interface SharedRead {
  request: Promise<unknown>;
  readers: number;
}
const shared = new WeakMap<ApiClient, Map<string, SharedRead>>();

/** Starts reading `path`, or joins the shared read; `fresh` always reads again. Returns the read and its release. */
function read<TData>(
  api: ApiClient,
  path: string,
  fresh: boolean,
): { readonly request: Promise<TData>; readonly release: () => void } {
  let reads = shared.get(api);
  if (!reads) {
    reads = new Map();
    shared.set(api, reads);
  }
  let entry = reads.get(path);
  if (!entry) {
    entry = { request: Promise.resolve(), readers: 0 };
    reads.set(path, entry);
    fresh = true;
  }
  // A `refetch()` asks for what is true now, so it never joins a read started before it.
  if (fresh)
    entry.request = api
      .request<{ readonly data: TData }>({ path })
      .then((response) => response.data);
  entry.readers += 1;
  const current = entry;
  let released = false;
  return {
    request: current.request as Promise<TData>,
    release: () => {
      if (released) return;
      released = true;
      current.readers -= 1;
      // Forgotten a moment later, so a reader mounting again at once (React's development double mount) rejoins it.
      setTimeout(() => {
        if (current.readers === 0 && reads.get(path) === current)
          reads.delete(path);
      }, 0);
    },
  };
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
    const { request, release } = read<TData>(api, path, attempt > 0);
    request.then(
      (data) => {
        if (active)
          setState({
            data,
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
      release();
    };
  }, [api, path, attempt]);
  const refetch = useCallback(() => {
    setState((current) => ({ ...current, isFetching: true }));
    setAttempt((value) => value + 1);
  }, []);
  const replace = useCallback(
    (data: TData) => {
      // A guide opened later takes what was saved, not the read before it.
      const entry = shared.get(api)?.get(path);
      if (entry) entry.request = Promise.resolve(data);
      setState({ data, isPending: false, isFetching: false });
    },
    [api, path],
  );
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
