import { useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import { useTwoFactorChallengeState } from '../two-factor-challenge.js';
import { useAuthenticationErrorResolver } from './errors.js';
import { useExclusiveSubmission } from './submission.js';
import type {
  AuthenticationActionError,
  AuthenticationActionState,
  PasswordLoginInput,
} from './types.js';
function asksForSecondFactor(answer: unknown): boolean {
  return (
    typeof answer === 'object' &&
    answer !== null &&
    Reflect.get(answer, 'twoFactorRedirect') === true
  );
}

export function usePasswordLogin(): AuthenticationActionState<PasswordLoginInput> {
  const { client, refresh } = useAuthentication();
  const { begin } = useTwoFactorChallengeState();
  const resolveError = useAuthenticationErrorResolver();
  const exclusive = useExclusiveSubmission();
  const [state, setState] = useState<{
    error?: AuthenticationActionError;
    pending: boolean;
  }>({ pending: false });
  return {
    error: state.error,
    isPending: state.pending,
    submit: (input) =>
      exclusive(async (current) => {
        setState({ pending: true });
        try {
          const id = input.identifier;
          const answer: unknown = id.includes('@')
            ? await client.signIn.email(
                { email: id, password: input.password },
                { throw: true },
              )
            : await client.signIn.username(
                { username: id, password: input.password },
                { throw: true },
              );
          // The password is right, but nobody is signed in before the second factor.
          if (asksForSecondFactor(answer)) begin();
          // A session that could not be read is reported, not taken as signed in.
          else await refresh();
          if (current()) setState({ pending: false });
        } catch (error) {
          if (current())
            setState({
              pending: false,
              error: resolveError(error),
            });
        }
      }),
  };
}
