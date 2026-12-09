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

/** Loads a list from Better Auth and reloads it on demand. */
export function useList<TItem>(load: () => Promise<readonly TItem[]>): {
  readonly items?: readonly TItem[];
  readonly failed: boolean;
  readonly reload: () => void;
} {
  const [state, setState] = useState<{
    items?: readonly TItem[];
    failed: boolean;
  }>({ failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (items) => {
        if (active) setState({ items, failed: false });
      },
      () => {
        if (active) setState((current) => ({ ...current, failed: true }));
      },
    );
    return () => {
      active = false;
    };
    // `load` is stable for a client; `attempt` reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...state, reload };
}
interface AccountSecurityState {
  client: AuthClient;
  sessions: ReturnType<typeof useList<DeviceSession>>;
  accounts: ReturnType<typeof useList<LinkedAccount>>;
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
