/* eslint-disable react-refresh/only-export-components, react-hooks/exhaustive-deps, react-hooks/set-state-in-effect */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
import { authenticationClientToken } from './tokens.js';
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
}

const AuthenticationContext = createContext<
  AuthenticationContextValue | undefined
>(undefined);
export function AuthenticationProvider({
  children,
}: PropsWithChildren): ReactElement {
  const client = useService(authenticationClientToken) as AuthClient;
  const [session, setSession] =
    useState<AuthenticationContextValue['session']>(null);
  const [isPending, setIsPending] = useState(true);
  const refreshAttemptRef = useRef(0);
  const refresh = async (): Promise<void> => {
    const attempt = ++refreshAttemptRef.current;
    setIsPending(true);
    try {
      const result = await client.getSession();
      if (attempt === refreshAttemptRef.current) setSession(result.data);
    } finally {
      if (attempt === refreshAttemptRef.current) setIsPending(false);
    }
  };
  useEffect(() => {
    void refresh();
    return () => {
      refreshAttemptRef.current += 1;
    };
  }, [client]);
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
    // Reconnect as the current identity on sign-in, sign-out, account switches and cookie startup, since an open
    // connection alone does not prove whose it is. Nothing waits for it: HTTP carries the session and its
    // permissions, and the connection catches up in the background, its acknowledgements invalidating what was read.
    if (changed && (signedIn || hadSession)) reconnect();
  }, [isPending, sessionKey, signedIn, reconnect]);
  return (
    <AuthenticationContext.Provider
      value={{
        client,
        session,
        isPending,
        refresh,
        preparation: 'ready',
        retryPreparation: reconnect,
      }}
    >
      {children}
    </AuthenticationContext.Provider>
  );
}
export function useAuthentication(): AuthenticationContextValue {
  const value = useContext(AuthenticationContext);
  if (!value) throw new Error('AuthenticationProvider is not mounted.');
  return value;
}
export function useAuthenticationClient(): AuthClient {
  return useAuthentication().client;
}
export default AuthenticationProvider;

/**
 * Where a guest page sends a person once they are signed in: the path in its `redirect` search parameter, such as
 * `/login?redirect=%2Fdevice%3Fuser_code%3DWDJB-MJHT`, when it names a path in this application, and `/` otherwise.
 */
function signedInDestination(search: string): string {
  const target = new URLSearchParams(search).get('redirect');
  return target?.startsWith('/') &&
    !target.startsWith('//') &&
    !target.startsWith('/\\')
    ? target
    : '/';
}

export function AuthenticationGuard({
  mode,
  children,
}: PropsWithChildren<{ mode: 'required' | 'guest' }>): ReactElement | null {
  const { session, isPending } = useAuthentication();
  const { pathname, search, hash } = useLocation();
  const [hasResolved, setHasResolved] = useState(false);
  useEffect(() => {
    // Guest forms keep their result and pending state while refreshing an already known session.

    if (!isPending) setHasResolved(true);
  }, [isPending]);

  if (isPending && (mode !== 'guest' || !hasResolved)) return null;
  if (mode === 'required' && !session) {
    const redirect =
      pathname === '/'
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
