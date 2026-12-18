import {
  ApiClientError,
  AppLocalePreferenceContext,
  useApiClient,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useLocale } from '@nocobase/i18n/client';
import {
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate, useParams } from 'react-router';

import { UsersClient, type PublicUserInvitation } from '../../user-client.js';

/** The `accept.errors.*` key for a lookup or acceptance refusal. */
export function errorKey(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.reason === 'INVITATION_NOT_FOUND') return 'notFound';
    if (error.reason === 'INVITATION_EXPIRED') return 'expired';
    if (error.reason === 'INVITATION_ACCEPTED') return 'accepted';
    if (error.reason === 'INVITATION_REVOKED') return 'revoked';
    if (error.reason?.startsWith('PASSWORD_')) return 'password';
    if (error.reason?.endsWith('_CONFLICT')) return 'accountConflict';
  }
  return 'failed';
}

/**
 * The link just accepted. Signing in briefly unmounts the page while the session loads, so this lives in the tab's
 * session storage rather than in component state; storage that cannot be used only costs the redirect.
 */
const JOINED_KEY = 'nocobase:invitation-joined';

function joinedToken(): string | null {
  try {
    return window.sessionStorage.getItem(JOINED_KEY);
  } catch {
    return null;
  }
}

function rememberJoined(token: string | null): void {
  try {
    if (token) window.sessionStorage.setItem(JOINED_KEY, token);
    else window.sessionStorage.removeItem(JOINED_KEY);
  } catch {
    // The redirect after signing in is a convenience.
  }
}

/**
 * The page's language: a visitor's choice goes through the application's locale preference when there is one, so it is
 * stored like any other switch, and directly through the runtime otherwise.
 */
export function usePageLocale(): {
  readonly locale: string;
  readonly locales: readonly {
    readonly locale: string;
    readonly label: string;
  }[];
  readonly change: (locale: string) => Promise<void>;
} {
  const { locale, locales, setLocale } = useLocale();
  const preference = useContext(AppLocalePreferenceContext);
  const change = useCallback(
    async (next: string): Promise<void> => {
      if (preference) await preference.set(next);
      else await setLocale(next);
    },
    [preference, setLocale],
  );
  return { locale, locales, change };
}

/** The invitation behind a link: loading, refused with an `accept.errors.*` key, or open. */
export type InvitationLookup =
  | { readonly state: 'loading' }
  | { readonly state: 'failed'; readonly error: string }
  | { readonly state: 'open'; readonly invitation: PublicUserInvitation };

/** What `useInvitationPage()` returns. */
export interface InvitationPageState {
  /** The token from `/invite/:token`. */
  readonly token: string;
  readonly users: UsersClient;
  readonly lookup: InvitationLookup;
  /** The link was accepted and its account signed in; the page moves to `/` once the session arrives. */
  readonly joined: boolean;
  /** Marks the link joined, once its account has signed in. `InvitationAcceptForm` calls it. */
  readonly join: () => void;
  /**
   * Remembers that this link was accepted and its account's session confirmed, just before the session is published:
   * publishing it may remount the page, and the page that mounts next goes in once the session arrives.
   */
  readonly rememberJoin: () => void;
  /** Forgets that this link was accepted, when publishing its session failed. */
  readonly forgetJoin: () => void;
}

/**
 * The invitation page's state for `/invite/:token`: looks the invitation up once per link, opens the page in the
 * invitation's language for a visitor not signed in, and goes to `/` once an accepted link's session arrives.
 */
export function useInvitationPage(): InvitationPageState {
  const api = useApiClient();
  const users = useMemo(() => new UsersClient(api), [api]);
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { session, isPending } = useAuthentication();
  // Both are kept with the link they belong to, so opening another link starts from its own lookup.
  const [lookupState, setLookupState] = useState<{
    readonly token: string;
    readonly lookup: InvitationLookup;
  }>();
  const lookup: InvitationLookup =
    lookupState?.token === token ? lookupState.lookup : { state: 'loading' };
  const [joinedFor, setJoinedFor] = useState(joinedToken);
  // A link remembered as joined counts only while its session is loading or there: once the session is known to be
  // missing, such as after reloading when signing in failed, the page shows the invitation again instead of waiting
  // for a session forever.
  const remembered = joinedFor === token;
  const joined = remembered && (session !== null || isPending);
  const { locales, change } = usePageLocale();
  // The invitation's language once per link, for a visitor not signed in: a signed-in person keeps their own, and a
  // later choice on the page is not overridden.
  const switchedRef = useRef<string | undefined>(undefined);
  const invitationLocale =
    lookup.state === 'open' ? lookup.invitation.locale : null;
  useEffect(() => {
    if (
      !invitationLocale ||
      session ||
      switchedRef.current === token ||
      !locales.some((definition) => definition.locale === invitationLocale)
    )
      return;
    switchedRef.current = token;
    change(invitationLocale).catch(() => undefined);
  }, [invitationLocale, session, token, locales, change]);
  // Signing in replaces the API client; the invitation is looked up once per link all the same, and not at all once
  // accepted, since a lookup would then report that instead of letting the new member in.
  const lookUp = useEffectEvent((value: string) =>
    users.lookupInvitation(value),
  );

  useEffect(() => {
    if (joined) return;
    let active = true;
    lookUp(token).then(
      (invitation) =>
        active &&
        setLookupState({ token, lookup: { state: 'open', invitation } }),
      (error: unknown) =>
        active &&
        setLookupState({
          token,
          lookup: { state: 'failed', error: errorKey(error) },
        }),
    );
    return () => {
      active = false;
    };
  }, [token, joined]);

  // ...and the browser forgets it, so a later visit starts from the invitation too.
  useEffect(() => {
    if (remembered && !joined) rememberJoined(null);
  }, [remembered, joined]);

  // Once the new account's session arrives, go in.
  useEffect(() => {
    if (!joined || !session) return;
    rememberJoined(null);
    void navigate('/', { replace: true });
  }, [joined, session, navigate]);

  const join = useCallback(() => {
    rememberJoined(token);
    setJoinedFor(token);
  }, [token]);
  const rememberJoin = useCallback(() => rememberJoined(token), [token]);
  const forgetJoin = useCallback(() => {
    if (joinedToken() === token) rememberJoined(null);
  }, [token]);
  return { token, users, lookup, joined, join, rememberJoin, forgetJoin };
}
