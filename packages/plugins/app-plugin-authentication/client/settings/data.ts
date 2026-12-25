import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { useLocale } from '@nocobase/i18n/client';
import { useCallback, useEffect, useState } from 'react';

import { forgetPasswordResetCapability } from '../password-reset-capability.js';
import type {
  ActiveAuthenticatorView,
  SignInEntryView,
} from '../../shared/authenticators.js';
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

const NO_AUTHENTICATORS: readonly ActiveAuthenticatorView[] = [];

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
  variant: string,
  fresh: boolean,
): { readonly request: Promise<TData>; readonly release: () => void } {
  let reads = shared.get(api);
  if (!reads) {
    reads = new Map();
    shared.set(api, reads);
  }
  const key = variant ? `${path}#${variant}` : path;
  let entry = reads.get(key);
  if (!entry) {
    entry = { request: Promise.resolve(), readers: 0 };
    reads.set(key, entry);
    fresh = true;
  }
  // A `refetch()` asks for what is true now, so it never joins a read started before it.
  if (fresh) entry.request = api.request<TData>({ path });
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
        if (current.readers === 0 && reads.get(key) === current)
          reads.delete(key);
      }, 0);
    },
  };
}

interface Answer<TData> {
  readonly data: TData;
}

/**
 * Reads `path` and answers its `data`. `variant` names what else the answer depends on, such as the language of its
 * texts: another variant is another read.
 */
function useRead<TData>(path: string, variant?: string): Query<TData> {
  const { data, replace, ...query } = useAnswer<Answer<TData>>(path, variant);
  return {
    ...query,
    data: data?.data,
    replace: useCallback(
      (value: TData) => replace((current) => ({ ...current, data: value })),
      [replace],
    ),
  };
}

export interface AnswerQuery<TBody> extends Omit<Query<TBody>, 'replace'> {
  readonly replace: (change: (current: TBody | undefined) => TBody) => void;
}

/** Reads `path` and answers the whole response body. */
export function useAnswer<TData>(
  path: string,
  variant = '',
): AnswerQuery<TData> {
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
    const { request, release } = read<TData>(api, path, variant, attempt > 0);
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
  }, [api, path, variant, attempt]);
  const refetch = useCallback(() => {
    setState((current) => ({ ...current, isFetching: true }));
    setAttempt((value) => value + 1);
  }, []);
  const replace = useCallback(
    (change: (current: TData | undefined) => TData) => {
      const data = change(state.data);
      // A guide opened later takes what was saved, not the read before it.
      const entry = shared.get(api)?.get(variant ? `${path}#${variant}` : path);
      if (entry) entry.request = Promise.resolve(data);
      setState({ data, isPending: false, isFetching: false });
    },
    [api, path, variant, state.data],
  );
  return { ...state, refetch, replace };
}

/** `GET /api/authentication/settings`: the effective settings, for those who may read them. */
export function useAuthenticationSettings(): Query<AuthenticationSettings> {
  return useRead<AuthenticationSettings>('authentication/settings');
}

/** `GET /api/authentication/providers`: the single sign-on and social providers a person can link, in their language. */
export function useAuthenticationProviders(): Query<
  readonly AuthenticationProviderSummary[]
> {
  return useRead<readonly AuthenticationProviderSummary[]>(
    'authentication/providers',
    useLocale().locale,
  );
}

/**
 * The authenticators in use, with their names in the person's language, from the same read as the providers. A type
 * without an entry on the sign-in page, such as two-factor authentication, is among them.
 */
export function useActiveAuthenticators(): readonly ActiveAuthenticatorView[] {
  const { data } = useAnswer<{
    readonly meta?: {
      readonly authenticators?: readonly ActiveAuthenticatorView[];
    };
  }>('authentication/providers', useLocale().locale);
  return data?.meta?.authenticators ?? NO_AUTHENTICATORS;
}

/** `GET /api/authentication/signIn`: the sign-in page's entries besides the password form, for anybody. */
export function useSignInEntries(): Query<readonly SignInEntryView[]> {
  return useRead<readonly SignInEntryView[]>(
    'authentication/signIn',
    useLocale().locale,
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
        .then((response) => {
          forgetPasswordResetCapability(api);
          return response.data;
        }),
    [api],
  );
}
