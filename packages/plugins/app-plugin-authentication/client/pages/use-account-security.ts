import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import type { AuthenticatedUser } from '../authenticators.js';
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
  /** Why the last read failed, for `useAuthenticationErrorResolver`; `undefined` unless `failed`. */
  readonly error?: unknown;
  /** A read is running, the first one or a `reload()`. */
  readonly loading: boolean;
  readonly reload: () => void;
}

/**
 * Loads a list from Better Auth and reloads it on demand. The list is read again when the client or the signed-in
 * person changes, and a read started for an earlier one never replaces a later one.
 */
export function useList<TItem>(
  load: () => Promise<readonly TItem[]>,
  client?: unknown,
  personId?: string | null,
): ListQuery<TItem> {
  const [state, setState] = useState<{
    items?: readonly TItem[];
    failed: boolean;
    error?: unknown;
    loading: boolean;
    /** Whose list it is: what it was read through and for. */
    client?: unknown;
    personId?: string | null;
  }>({ failed: false, loading: true, client, personId });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (items) => {
        if (active)
          setState({ items, failed: false, loading: false, client, personId });
      },
      (error: unknown) => {
        if (active)
          setState((current) => ({
            ...(current.client === client && current.personId === personId
              ? current
              : {}),
            failed: true,
            error,
            loading: false,
            client,
            personId,
          }));
      },
    );
    return () => {
      active = false;
    };
    // `load` reads through `client` for `personId`; `attempt` reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, client, personId]);
  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: true }));
    setAttempt((value) => value + 1);
  }, []);
  // Another client's or another person's list is not shown while this one's is read.
  if (state.client !== client || state.personId !== personId)
    return { failed: false, loading: true, reload };
  return {
    items: state.items,
    failed: state.failed,
    error: state.failed ? state.error : undefined,
    loading: state.loading,
    reload,
  };
}

/** Whether a failed read asked for a recent sign-in (`SESSION_NOT_FRESH`), which retrying cannot fix. */
export function needsFreshSignIn(error: unknown): boolean {
  const body = (error instanceof AuthCallError ? error.error : error) as
    { readonly code?: unknown } | null | undefined;
  return body?.code === 'SESSION_NOT_FRESH';
}

interface AccountSecurityState {
  client: AuthClient;
  sessions: ListQuery<DeviceSession>;
  accounts: ListQuery<LinkedAccount>;
  user: AuthenticatedUser | undefined;
  currentToken: string | undefined;
  /** This device's session was replaced and has not been read since: which device is this one is not settled yet. */
  syncing: boolean;
  credential: LinkedAccount | undefined;
  /** Reads the session again after a profile change, so the page and the account menu show it. Never rejects. */
  profileChanged: () => Promise<void>;
  passwordChanged: (token: string | undefined) => void;
}

/** Loads account details, linked accounts and devices for the current session. */
export function useAccountSecurity(): AccountSecurityState {
  const { client, session, refresh, pendingSessionToken, adoptSession } =
    useAuthentication();
  // Another client or another person reads the lists again; a renewed session of the same person does not.
  const personId = session?.user.id ?? null;
  const sessions = useList<DeviceSession>(
    () =>
      unwrap(
        client.listSessions() as Promise<{
          data: DeviceSession[] | null;
          error: unknown;
        }>,
      ),
    client,
    personId,
  );
  const accounts = useList<LinkedAccount>(
    () =>
      unwrap(
        client.listAccounts() as Promise<{
          data: LinkedAccount[] | null;
          error: unknown;
        }>,
      ),
    client,
    personId,
  );
  const user = session?.user;
  // Changing the password with "Sign out of other devices" replaces this device's session. Until the provider has read
  // the new one, the token the change answered identifies this device; the provider keeps it, so it survives leaving
  // and coming back to this page.
  const sessionToken = session?.session.token;
  const currentToken = pendingSessionToken ?? sessionToken;
  // Setting up two-factor authentication, or turning it off, replaces the session too, and the devices listed before
  // do not have the new one. A password change reads the list again itself.
  const listedToken = useRef(sessionToken);
  const { reload: reloadSessions } = sessions;
  useEffect(() => {
    const replaced =
      listedToken.current && sessionToken !== listedToken.current;
    listedToken.current = sessionToken;
    if (replaced && sessionToken) reloadSessions();
  }, [sessionToken, reloadSessions]);
  const credential = accounts.items?.find(
    (account) => account.providerId === 'credential',
  );

  // A failed read keeps the session shown before; the change itself is saved, and the next read shows it.
  const profileChanged = () => refresh().catch(() => undefined);
  const passwordChanged = (token: string | undefined) => {
    if (token) listedToken.current = token;
    // Take the new session in place, so the realtime connection follows it and nothing on the page unmounts; then read
    // the lists, which the new session answers. A failed read leaves the provider reading it again until it succeeds.
    const read =
      token && token !== sessionToken ? adoptSession(token) : refresh();
    void read
      .catch(() => undefined)
      .finally(() => {
        sessions.reload();
        accounts.reload();
      });
  };
  return {
    client,
    sessions,
    accounts,
    user,
    currentToken,
    syncing: pendingSessionToken !== undefined,
    credential,
    profileChanged,
    passwordChanged,
  };
}
