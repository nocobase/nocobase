/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
  type ReactElement,
} from 'react';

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
 * was entered on: another page, such as the sign-up page, does not ask for the code.
 */
export function TwoFactorChallengeProvider({
  children,
}: PropsWithChildren): ReactElement {
  const [pathname, setPathname] = useState<string>();
  const open = pathname !== undefined && pathname === window.location.pathname;
  const value = useMemo<TwoFactorChallengeState>(
    () => ({
      open,
      begin: () => setPathname(window.location.pathname),
      end: () => setPathname(undefined),
    }),
    [open],
  );
  return (
    <TwoFactorChallengeContext.Provider value={value}>
      {children}
    </TwoFactorChallengeContext.Provider>
  );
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
