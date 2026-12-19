import { useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import { useAuthenticationErrorResolver } from './errors.js';
import { useExclusiveSubmission } from './submission.js';
import type {
  AuthenticationActionError,
  PasswordRegistrationActionState,
} from './types.js';
export function usePasswordRegistration(): PasswordRegistrationActionState {
  const { client, refresh } = useAuthentication();
  const resolveError = useAuthenticationErrorResolver();
  const exclusive = useExclusiveSubmission();
  const [state, setState] = useState<{
    error?: AuthenticationActionError;
    pending: boolean;
    success: boolean;
  }>({ pending: false, success: false });
  return {
    error: state.error,
    isPending: state.pending,
    isSuccess: state.success,
    submit: (input) =>
      exclusive(async (current) => {
        setState({ pending: true, success: false });
        try {
          await client.signUp.email(
            {
              email: input.email,
              name: input.name,
              password: input.password,
              username: input.username,
            },
            { throw: true },
          );
          // A session that could not be read is reported, not taken as a success.
          await refresh();
          if (current()) setState({ pending: false, success: true });
        } catch (error) {
          if (current())
            setState({
              pending: false,
              success: false,
              error: resolveError(error),
            });
        }
      }),
  };
}
