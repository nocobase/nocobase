/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import {
  realtimeClientToken,
  useClientApplication,
  useService,
} from '@nocobase/app-client';
import { Navigate, useLocation } from 'react-router';
import { isAppPath } from './app-path.js';
import { holdInAppSignIn, releaseInAppSignIn } from './in-app-gate.js';
import { authenticationClientToken } from './tokens.js';
import { TwoFactorChallengeProvider } from './two-factor-challenge.js';
import type { AuthClient } from './auth-client.js';

export interface AuthenticationContextValue {
  readonly client: AuthClient;
  readonly session: AuthClient['$Infer']['Session'] | null;
  readonly isPending: boolean;
  readonly refresh: () => Promise<void>;
  /**
   * @deprecated Always `'ready'`: signed-in pages no longer wait for the realtime connection, which reconnects as the
   * current identity in the background. Kept so existing consumers still compile.
   */
  readonly preparation: 'preparing' | 'ready' | 'failed';
  /** Reconnects the realtime connection now instead of waiting for its next automatic attempt. */
  readonly retryPreparation: () => void;
  /**
   * The token of a session the server issued to this device that has not been read yet, such as the one a password
   * change with `revokeOtherSessions` answers; `undefined` once a session read succeeds. While it is set, `session`
   * still holds the replaced session.
   */
  readonly pendingSessionToken?: string;
  /**
   * Takes the session the server just issued to this device: it is kept as `pendingSessionToken` and read, again and
   * again with a growing delay and whenever the browser comes back online, until a read succeeds. Resolves or rejects
   * with the first read.
   */
  readonly adoptSession: (token: string) => Promise<void>;
  /**
   * Forgets the session after a sign-out the server confirmed: nobody is signed in from now on, and reads already
   * running no longer change that. Call it instead of `refresh()`, which keeps the session when the read fails.
   */
  readonly signedOut: () => void;
}

const AuthenticationContext = createContext<
  AuthenticationContextValue | undefined
>(undefined);

/**
 * Whether a failed `GET /get-session` says nobody is signed in. Only a `401` does; a 5xx, a 429 or another error answer
 * leaves the session in place, as it may still be valid, so nobody is signed out because the server was briefly
 * unavailable. Better Auth answers a signed-out read with `null` data and no error.
 */
function isSignedOutAnswer(error: unknown): boolean {
  const status = (error as { readonly status?: unknown } | null | undefined)
    ?.status;
  return status === 401;
}

/** A session read that failed without saying nobody is signed in; `useAuthenticationErrorResolver` reads it. */
class SessionReadError extends Error {
  public readonly status?: number;
  public constructor(public readonly error: unknown) {
    super('The session could not be read.');
    const status = (error as { readonly status?: unknown }).status;
    if (typeof status === 'number') this.status = status;
  }
}

export function AuthenticationProvider({
  children,
}: PropsWithChildren): ReactElement {
  const client = useService(authenticationClientToken) as AuthClient;
  const [session, setSession] =
    useState<AuthenticationContextValue['session']>(null);
  const [isPending, setIsPending] = useState(true);
  const [pendingSessionToken, setPendingSessionToken] = useState<string>();
  const refreshAttemptRef = useRef(0);
  // Reads the session again. Only an answer that says who is signed in, or that nobody is, replaces it: a 5xx, a 429 or
  // a request that never got an answer keeps the current session and rejects, so a caller can report it.
  const refresh = useCallback(async (): Promise<void> => {
    const attempt = ++refreshAttemptRef.current;
    setIsPending(true);
    try {
      const result = await client.getSession();
      const current = attempt === refreshAttemptRef.current;
      if (result.error) {
        if (!isSignedOutAnswer(result.error))
          throw new SessionReadError(result.error);
        if (current) {
          setSession(null);
          setPendingSessionToken(undefined);
        }
      } else if (current) {
        setSession(result.data ?? null);
        setPendingSessionToken(undefined);
        if (result.data) releaseInAppSignIn();
      }
    } finally {
      if (attempt === refreshAttemptRef.current) setIsPending(false);
    }
  }, [client]);
  useEffect(() => {
    // A failed first read leaves nobody signed in; it is not an unhandled rejection. The read marks itself pending, as
    // every refresh does, while it reads the session from the server.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().catch(() => undefined);
    return () => {
      refreshAttemptRef.current += 1;
    };
  }, [refresh]);
  const signedOut = useCallback((): void => {
    refreshAttemptRef.current += 1;
    holdInAppSignIn();
    setSession(null);
    setPendingSessionToken(undefined);
    setIsPending(false);
  }, []);
  const adoptSession = useCallback(
    (token: string): Promise<void> => {
      setPendingSessionToken(token);
      return refresh();
    },
    [refresh],
  );
  // A session issued but not read yet is read again until a read succeeds, which clears it, so the page and the
  // realtime connection catch up once the server answers again.
  useEffect(() => {
    if (!pendingSessionToken) return;
    let stopped = false;
    let delay = 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = (): void => {
      clearTimeout(timer);
      timer = setTimeout(attempt, delay);
      delay = Math.min(delay * 2, 30_000);
    };
    const attempt = (): void => {
      refresh().catch(() => {
        if (!stopped) later();
      });
    };
    const online = (): void => {
      clearTimeout(timer);
      attempt();
    };
    later();
    window.addEventListener('online', online);
    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('online', online);
    };
  }, [pendingSessionToken, refresh]);
  const services = useClientApplication().services;
  const sessionKey = JSON.stringify([
    session?.user.id ?? null,
    session?.session.id ?? null,
  ]);
  const signedIn = session !== null;
  // Only an already-created connection with subscriptions is reconnected; otherwise nothing would use it.
  const reconnect = useCallback((): void => {
    const realtime = services.has(realtimeClientToken)
      ? services.resolveIfCreated(realtimeClientToken)
      : undefined;
    if (realtime?.active) realtime.reconnect();
  }, [services]);
  const previousSessionRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (isPending) return;
    const changed = previousSessionRef.current !== sessionKey;
    const hadSession = previousSessionRef.current !== undefined;
    previousSessionRef.current = sessionKey;
    // Reconnect as the current identity on sign-in, sign-out, account switches, a session replaced by a password
    // change and cookie startup, since an open connection alone does not prove whose it is. Nothing waits for it: HTTP
    // carries the session and its permissions, and the connection catches up in the background, its acknowledgements
    // invalidating what was read.
    if (changed && (signedIn || hadSession)) reconnect();
  }, [isPending, sessionKey, signedIn, reconnect]);
  const value = useMemo<AuthenticationContextValue>(
    () => ({
      client,
      session,
      isPending,
      refresh,
      preparation: 'ready',
      retryPreparation: reconnect,
      pendingSessionToken,
      adoptSession,
      signedOut,
    }),
    [
      client,
      session,
      isPending,
      refresh,
      reconnect,
      pendingSessionToken,
      adoptSession,
      signedOut,
    ],
  );
  return (
    <AuthenticationContext.Provider value={value}>
      <TwoFactorChallengeProvider>{children}</TwoFactorChallengeProvider>
    </AuthenticationContext.Provider>
  );
}
export function useAuthentication(): AuthenticationContextValue {
  const value = useContext(AuthenticationContext);
  if (!value) throw new Error('AuthenticationProvider is not mounted.');
  return value;
}
/**
 * Who is signed in, as `user id:session id`, or `null` outside an `AuthenticationProvider` and while nobody is; what
 * was decided for one session is decided again for the next.
 */
export function useSessionIdentity(): string | null {
  const session = useContext(AuthenticationContext)?.session;
  return session ? `${session.user.id}:${session.session.id}` : null;
}
export function useAuthenticationClient(): AuthClient {
  return useAuthentication().client;
}
export default AuthenticationProvider;

/**
 * Where a guest page sends a person once they are signed in: the path in its `redirect` search parameter, such as
 * `/login?redirect=%2Fdevice%3Fuser_code%3DWDJB-MJHT`, when it names a path in this application, and `/` otherwise.
 */
export function signedInDestination(search: string): string {
  const target = new URLSearchParams(search).get('redirect');
  return isAppPath(target) ? target : '/';
}

export function AuthenticationGuard({
  mode,
  children,
}: PropsWithChildren<{ mode: 'required' | 'guest' }>): ReactElement | null {
  const { session, isPending } = useAuthentication();
  const { pathname, search, hash } = useLocation();
  const [hasResolved, setHasResolved] = useState(false);
  useEffect(() => {
    // Once a session is known, reading it again keeps the page and its dialogs and forms in place.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!isPending) setHasResolved(true);
  }, [isPending]);

  if (isPending && !(hasResolved && (mode === 'guest' || session))) return null;
  if (mode === 'required' && !session) {
    const redirect =
      pathname === '/' && !search && !hash
        ? ''
        : `?redirect=${encodeURIComponent(pathname + search + hash)}`;
    return <Navigate to={`/login${redirect}`} replace />;
  }
  if (mode === 'guest' && session) {
    return <Navigate to={signedInDestination(search)} replace />;
  }
  return <>{children}</>;
}

export function RequiredAuthentication({
  children,
}: PropsWithChildren): ReactElement | null {
  return <AuthenticationGuard mode='required'>{children}</AuthenticationGuard>;
}

export function GuestAuthentication({
  children,
}: PropsWithChildren): ReactElement | null {
  return <AuthenticationGuard mode='guest'>{children}</AuthenticationGuard>;
}
