import { useCallback, useEffect, useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import type { AuthClient } from '../auth-client.js';

export interface DeviceSession {
  readonly id: string;
  readonly token: string;
  readonly userAgent?: string | null;
  readonly ipAddress?: string | null;
  readonly updatedAt: Date | string;
}

export interface LinkedAccount {
  readonly id: string;
  readonly providerId: string;
  readonly accountId: string;
  readonly updatedAt?: Date | string;
}

/** A failed Better Auth call; `error` is its body, which `useAuthenticationErrorResolver` reads. */
class AuthCallError extends Error {
  public constructor(public readonly error: unknown) {
    super('Authentication request failed.');
  }
}

/** Better Auth's `{ data, error }`: the data, or an `AuthCallError`. */
export async function unwrap<TData>(
  request: Promise<{ data: TData | null; error: unknown }>,
): Promise<TData> {
  const result = await request;
  if (result.error) throw new AuthCallError(result.error);
  return result.data as TData;
}

/** A list read from Better Auth, with what its last read did. */
export interface ListQuery<TItem> {
  /** The last list read; `undefined` until one succeeds. */
  readonly items?: readonly TItem[];
  /** The last read failed. */
  readonly failed: boolean;
  /** A read is running, the first one or a `reload()`. */
  readonly loading: boolean;
  readonly reload: () => void;
}

/** Loads a list from Better Auth and reloads it on demand. */
export function useList<TItem>(
  load: () => Promise<readonly TItem[]>,
): ListQuery<TItem> {
  const [state, setState] = useState<{
    items?: readonly TItem[];
    failed: boolean;
    loading: boolean;
  }>({ failed: false, loading: true });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (items) => {
        if (active) setState({ items, failed: false, loading: false });
      },
      () => {
        if (active)
          setState((current) => ({ ...current, failed: true, loading: false }));
      },
    );
    return () => {
      active = false;
    };
    // `load` is stable for a client; `attempt` reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);
  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    setAttempt((value) => value + 1);
  }, []);
  return { ...state, reload };
}
interface AccountSecurityState {
  client: AuthClient;
  sessions: ListQuery<DeviceSession>;
  accounts: ListQuery<LinkedAccount>;
  user:
    | {
        readonly email?: string;
        readonly username?: string | null;
        readonly name?: string;
      }
    | undefined;
  currentToken: string | undefined;
  credential: LinkedAccount | undefined;
  passwordChanged: (token: string | undefined) => void;
}

/** Loads account details, linked accounts and devices for the current session. */
export function useAccountSecurity(): AccountSecurityState {
  const { client, session } = useAuthentication();
  const sessions = useList<DeviceSession>(() =>
    unwrap(
      client.listSessions() as Promise<{
        data: DeviceSession[] | null;
        error: unknown;
      }>,
    ),
  );
  const accounts = useList<LinkedAccount>(() =>
    unwrap(
      client.listAccounts() as Promise<{
        data: LinkedAccount[] | null;
        error: unknown;
      }>,
    ),
  );
  const user = session?.user as
    | {
        readonly email?: string;
        readonly username?: string | null;
        readonly name?: string;
      }
    | undefined;
  // Changing the password with "Sign out of other devices" replaces this device's session.
  const [renewedToken, setRenewedToken] = useState<string>();
  const currentToken = renewedToken ?? session?.session.token;
  const credential = accounts.items?.find(
    (account) => account.providerId === 'credential',
  );

  const passwordChanged = (token: string | undefined) => {
    if (token) setRenewedToken(token);
    sessions.reload();
    accounts.reload();
  };
  return {
    client,
    sessions,
    accounts,
    user,
    currentToken,
    credential,
    passwordChanged,
  };
}
