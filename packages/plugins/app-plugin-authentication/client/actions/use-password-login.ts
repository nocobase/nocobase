import { useTranslation } from '@nocobase/i18n/client';
import { useState } from 'react';
import { useAuthentication } from '../auth-provider.js';
import { useTwoFactorChallengeState } from '../two-factor-challenge.js';
import errorMessages from './error-messages.js';
import {
  AUTHENTICATION_NAMESPACE,
  useAuthenticationErrorResolver,
} from './errors.js';
import { useExclusiveSubmission } from './submission.js';
import type {
  AuthenticationActionError,
  PasswordLoginActionState,
  PasswordLoginInput,
} from './types.js';
import { requestVerificationEmail } from './use-verification-email.js';
function asksForSecondFactor(answer: unknown): boolean {
  return (
    typeof answer === 'object' &&
    answer !== null &&
    Reflect.get(answer, 'twoFactorRedirect') === true
  );
}

export function usePasswordLogin(): PasswordLoginActionState {
  const { client, refresh } = useAuthentication();
  const { begin } = useTwoFactorChallengeState();
  const { t } = useTranslation(AUTHENTICATION_NAMESPACE);
  const resolveError = useAuthenticationErrorResolver();
  const exclusive = useExclusiveSubmission();
  const [state, setState] = useState<{
    error?: AuthenticationActionError;
    pending: boolean;
    /** What was submitted when the server refused it until the address is verified, and sent the email. */
    unverified?: PasswordLoginInput;
    resending?: boolean;
  }>({ pending: false });

  const signIn = async (input: PasswordLoginInput): Promise<void> => {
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
  };

  const { unverified } = state;
  const resend = (input: PasswordLoginInput): Promise<void> =>
    exclusive(async (current) => {
      setState((previous) => ({ ...previous, resending: true }));
      let error: AuthenticationActionError | undefined;
      try {
        if (input.identifier.includes('@')) {
          await requestVerificationEmail(client, input.identifier);
        } else {
          // The page does not know the address behind a username; signing in again sends the email. It succeeds when
          // the address was verified meanwhile.
          await signIn(input);
          if (current()) setState({ pending: false });
          return;
        }
      } catch (failure) {
        error = resolveError(failure);
      }
      if (!current()) return;
      if (!error || error.verificationEmailSent)
        error = {
          code: 'EMAIL_NOT_VERIFIED',
          message: t('errors.verificationEmailResent', {
            defaultValue: errorMessages.verificationEmailResent,
          }),
          verificationEmailSent: true,
        };
      setState({ pending: false, unverified: input, error });
    });

  return {
    error: state.error,
    isPending: state.pending,
    ...(unverified
      ? {
          emailVerification: {
            isSent: state.error?.verificationEmailSent === true,
            isPending: state.resending === true,
            resend: () => resend(unverified),
          },
        }
      : {}),
    submit: (input) =>
      exclusive(async (current) => {
        setState({ pending: true });
        try {
          await signIn(input);
          if (current()) setState({ pending: false });
        } catch (failure) {
          const error = resolveError(failure);
          if (current())
            setState({
              pending: false,
              error,
              ...(error?.verificationEmailSent ? { unverified: input } : {}),
            });
        }
      }),
  };
}
