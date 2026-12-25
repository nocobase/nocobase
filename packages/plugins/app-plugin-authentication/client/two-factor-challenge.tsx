/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';
import { useInRouterContext, useLocation } from 'react-router';

import { useAuthenticationTranslation } from './pages/i18n.js';

interface TwoFactorChallengeState {
  /** Whether the password was accepted on this page and the second step is still open. */
  readonly open: boolean;
  readonly begin: () => void;
  readonly end: () => void;
}

// Without a provider, such as in a test of one page part, a sign-in simply has no second step.
const TwoFactorChallengeContext = createContext<TwoFactorChallengeState>({
  open: false,
  begin: () => undefined,
  end: () => undefined,
});

/**
 * Remembers that the server accepted the password and waits for the second factor. It belongs to the page the password
 * was entered on: leaving that page ends it, so coming back starts with the password again.
 */
export function TwoFactorChallengeProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [open, setOpen] = useState(false);
  // An application always has a router; a test of one page part may not, and then has no other page to go to.
  const hasPages = useInRouterContext();
  const value = useMemo<TwoFactorChallengeState>(
    () => ({
      open,
      begin: () => setOpen(true),
      end: () => setOpen(false),
    }),
    [open],
  );
  return (
    <TwoFactorChallengeContext.Provider value={value}>
      {open && hasPages ? <EndOnLeave end={value.end} /> : null}
      {children}
    </TwoFactorChallengeContext.Provider>
  );
}

/** Mounted while the second step is open, on the page it was opened on. */
function EndOnLeave({ end }: { readonly end: () => void }): null {
  const { pathname } = useLocation();
  const openedOn = useRef(pathname);
  // Before the next page is painted, so it never shows the step.
  useLayoutEffect(() => {
    if (pathname !== openedOn.current) end();
  }, [pathname, end]);
  return null;
}

export function useTwoFactorChallengeState(): TwoFactorChallengeState {
  return useContext(TwoFactorChallengeContext);
}

/** The second step of a sign-in, for the heading of the sign-in page. */
export interface TwoFactorChallenge {
  /** What the page is about now, in the person's language. */
  readonly title: string;
}

/**
 * The second step a password sign-in is waiting for, or `null`. `useAuthenticatorSignInMethods()` already returns its
 * form and nothing else while it is open; a sign-in page uses this to change its heading.
 */
export function useTwoFactorChallenge(): TwoFactorChallenge | null {
  const { open } = useTwoFactorChallengeState();
  const { t } = useAuthenticationTranslation();
  return open ? { title: t('twoFactorSignIn.title') } : null;
}
