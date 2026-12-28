import { useApiClient, type ApiClient } from '@nocobase/app-client';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface PasswordResetCapability {
  readonly passwordResetAvailable: boolean;
  /** Whether password sign-in is on now; absent when the server does not tell. */
  readonly passwordSignInAvailable?: boolean;
  /** For how many days a device can be trusted to skip the two-factor code; absent when the server does not tell. */
  readonly trustDeviceDays?: number;
}

export interface PasswordResetCapabilityQuery {
  readonly data?: PasswordResetCapability;
  readonly isPending: boolean;
  readonly isError: boolean;
  readonly refetch: () => Promise<void>;
}

interface CapabilityHostState {
  cached?: {
    readonly value: PasswordResetCapability;
    readonly expiresAt: number;
  };
  request?: Promise<PasswordResetCapability>;
}

// Keyed by the host's own `ApiClient` instance, which the application's service container creates one of per
// application, so one host's cached or in-flight capability is never handed to another.
const hostState = new WeakMap<ApiClient, CapabilityHostState>();

function stateOf(api: ApiClient): CapabilityHostState {
  let state = hostState.get(api);
  if (!state) {
    state = {};
    hostState.set(api, state);
  }
  return state;
}

async function requestCapability(
  api: ApiClient,
  refresh = false,
): Promise<PasswordResetCapability> {
  const state = stateOf(api);
  if (refresh) state.cached = undefined;
  if (state.cached && state.cached.expiresAt > Date.now())
    return state.cached.value;
  // A forced read never joins one started before it, whose answer may predate what changed.
  if (state.request && !refresh) return state.request;
  const request = api
    .request<{
      readonly data?: {
        readonly passwordResetAvailable?: unknown;
        readonly passwordSignInAvailable?: unknown;
        readonly trustDeviceDays?: unknown;
      };
    }>({ path: 'authentication/capabilities' })
    .then((response) => {
      if (typeof response?.data?.passwordResetAvailable !== 'boolean') {
        throw new Error(
          'The server returned an invalid authentication capability.',
        );
      }
      const {
        passwordResetAvailable,
        passwordSignInAvailable,
        trustDeviceDays,
      } = response.data;
      const value = {
        passwordResetAvailable,
        ...(typeof passwordSignInAvailable === 'boolean'
          ? { passwordSignInAvailable }
          : {}),
        ...(typeof trustDeviceDays === 'number' ? { trustDeviceDays } : {}),
      };
      // Only the latest read is cached: an earlier one answering last does not replace it.
      if (state.request === request)
        state.cached = { value, expiresAt: Date.now() + 60_000 };
      return value;
    })
    .finally(() => {
      if (state.request === request) state.request = undefined;
    });
  state.request = request;
  return request;
}

/** Forgets what was read, such as after changing the settings it follows, so the next page to ask reads it again. */
export function forgetPasswordResetCapability(api: ApiClient): void {
  hostState.delete(api);
}

/** Reads and briefly caches the server's password-reset policy. */
export function usePasswordResetCapability(): PasswordResetCapabilityQuery {
  const api = useApiClient();
  const [state, setState] = useState<{
    readonly data?: PasswordResetCapability;
    readonly isPending: boolean;
    readonly isError: boolean;
  }>(() => {
    const cached = hostState.get(api)?.cached;
    return {
      data: cached && cached.expiresAt > Date.now() ? cached.value : undefined,
      isPending: !cached || cached.expiresAt <= Date.now(),
      isError: false,
    };
  });

  // Each read's number: only the latest one's answer is shown, so a refetch is not replaced by a read before it.
  const latest = useRef(0);
  useEffect(() => {
    const read = ++latest.current;
    void requestCapability(api).then(
      (data) => {
        if (read === latest.current)
          setState({ data, isPending: false, isError: false });
      },
      () => {
        if (read === latest.current)
          setState((current) => ({
            ...current,
            isPending: false,
            isError: true,
          }));
      },
    );
    return () => {
      // Unmounted or another host: nothing answers into this state any more.
      if (read === latest.current) latest.current += 1;
    };
  }, [api]);

  const refetch = useCallback(async (): Promise<void> => {
    const read = ++latest.current;
    setState((current) => ({ ...current, isPending: true, isError: false }));
    try {
      const data = await requestCapability(api, true);
      if (read === latest.current)
        setState({ data, isPending: false, isError: false });
    } catch {
      if (read === latest.current)
        setState((current) => ({
          ...current,
          isPending: false,
          isError: true,
        }));
    }
  }, [api]);

  return {
    data: state.data,
    isPending: state.isPending,
    isError: state.isError,
    refetch,
  };
}
