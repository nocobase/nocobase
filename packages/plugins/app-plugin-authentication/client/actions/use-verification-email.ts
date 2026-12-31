import { resolveAppUrl } from '@nocobase/app-client';
import { useState } from 'react';

import type { AuthClient } from '../auth-client.js';
import { useAuthentication } from '../auth-provider.js';
import { useAuthenticationErrorResolver } from './errors.js';
import { useExclusiveSubmission } from './submission.js';
import type {
  AuthenticationActionError,
  VerificationEmailActionState,
} from './types.js';

/** Asks for the verification email again; its link returns to the sign-in page, which explains one that expired. */
export async function requestVerificationEmail(
  client: AuthClient,
  email: string,
): Promise<void> {
  await client.sendVerificationEmail(
    { email, callbackURL: resolveAppUrl('/login') },
    { throw: true },
  );
}

/**
 * Sends the verification email of an account again. The server answers the same for an address without an account or
 * already verified, so offer this only after a sign-in was refused with `verificationEmailSent`.
 */
export function useVerificationEmail(): VerificationEmailActionState {
  const { client } = useAuthentication();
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
    submit: ({ email }) =>
      exclusive(async (current) => {
        setState({ pending: true, success: false });
        try {
          await requestVerificationEmail(client, email);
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
