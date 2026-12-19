import { useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import { useAuthenticationErrorResolver } from './errors.js';
import { useExclusiveSubmission } from './submission.js';
import type {
  AuthenticationActionError,
  AuthenticationActionState,
  PasswordLoginInput,
} from './types.js';
export function usePasswordLogin(): AuthenticationActionState<PasswordLoginInput> {
  const { client, refresh } = useAuthentication();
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
          if (id.includes('@'))
            await client.signIn.email(
              { email: id, password: input.password },
              { throw: true },
            );
          else
            await client.signIn.username(
              { username: id, password: input.password },
              { throw: true },
            );
          // A session that could not be read is reported, not taken as signed in.
          await refresh();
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
