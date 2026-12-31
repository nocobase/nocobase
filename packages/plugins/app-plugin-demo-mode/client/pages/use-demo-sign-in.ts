import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';

import { useDemoAccounts } from '../accounts.js';

export interface DemoSignInState {
  accounts: ReturnType<typeof useDemoAccounts>['accounts'];
  pending: string | null;
  refused: boolean;
  entering: boolean;
  enter: (username: string) => Promise<void>;
}

/** Read the visitor's account choices and handle quick sign-in. */
export function useDemoSignIn(): DemoSignInState {
  const [params] = useSearchParams();
  const requested = params.get('as');
  const redirect = params.get('redirect') ?? undefined;
  const { accounts, signIn } = useDemoAccounts();
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const attemptedRef = useRef(false);
  // The account `?as=` names, once the list says it can be entered.
  const automatic =
    requested && accounts?.some((account) => account.username === requested)
      ? requested
      : null;

  useEffect(() => {
    if (!automatic || attemptedRef.current) return;
    attemptedRef.current = true;
    signIn(automatic, redirect).catch(() => setFailed(true));
  }, [automatic, redirect, signIn]);

  const enter = async (username: string) => {
    setPending(username);
    setFailed(false);
    try {
      await signIn(username, redirect);
    } catch {
      setPending(null);
      setFailed(true);
    }
  };
  const refused = failed || Boolean(accounts && requested && !automatic);
  const entering = automatic !== null && !failed && pending === null;

  return { accounts, pending, refused, entering, enter };
}
