import { resolveAppUrl, useService, useToaster } from '@nocobase/app-client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useAuthenticationErrorResolver } from './actions/errors.js';
import { signedInDestination, useAuthentication } from './auth-provider.js';
import type {
  AuthenticatorButtonContext,
  AuthenticatorReference,
} from './authenticators.js';
import { LazyComponent } from './components/lazy-component.js';
import { holdInAppSignIn, isInAppSignInHeld } from './in-app-gate.js';
import { useAuthenticationTranslation } from './pages/i18n.js';
import { authenticatorIcon } from './authenticator-icon.js';
import { useSignInEntries } from './settings/data.js';
import { clientAuthenticatorTypesToken } from './tokens.js';
import { useTwoFactorChallengeState } from './two-factor-challenge.js';

/** A form of the sign-in page, as the template's `AuthMethods` takes its `methods`. */
export interface AuthenticatorSignInMethod {
  readonly id: string;
  readonly label: ReactNode;
  readonly content: ReactNode;
}

/** A button of the sign-in page, as the template's `AuthMethods` takes its `providers`. */
export interface AuthenticatorSignInButton {
  readonly id: string;
  /** The provider's name, which the page puts in a text of its own. */
  readonly label: string;
  /** The whole text of the button, in place of the page's own. */
  readonly text?: string;
  readonly icon?: ReactNode;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
}

const loadTwoFactorForm = () =>
  import('./components/two-factor-sign-in-form.js');
const NO_ENTRIES: readonly AuthenticatorReference[] = [];
const NO_BUTTONS: readonly AuthenticatorSignInButton[] = [];

/** Why a provider or an email verification link came back without a session, by the `error` in the address of the sign-in page. */
const CALLBACK_ERRORS: Readonly<Record<string, string>> = {
  account_not_linked: 'notLinked',
  signup_disabled: 'signUpDisabled',
  access_denied: 'cancelled',
  // The email verification link comes back to the same page.
  TOKEN_EXPIRED: 'verificationLink',
  INVALID_TOKEN: 'verificationLink',
  // The address was changed after the link was sent.
  USER_NOT_FOUND: 'verificationLink',
};

/** Reads the session once an authenticator has signed the person in; the guest route then leaves the page. */
function useSignedIn(): () => void {
  const { refresh } = useAuthentication();
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  return () => {
    refresh().catch((error: unknown) =>
      toaster.show({
        type: 'error',
        title: resolveError(error)?.message ?? '',
      }),
    );
  };
}

/**
 * The forms of the sign-in page: the application's own `methods`, then one for each authenticator in use that signs in
 * with a form. An authenticator whose id the application lists itself is not added again. Each form is loaded when its
 * tab is shown. Once a password was accepted that needs a second factor, the only form is the one that asks for it.
 */
export function useAuthenticatorSignInMethods(
  methods: readonly AuthenticatorSignInMethod[] = [],
): readonly AuthenticatorSignInMethod[] {
  const types = useService(clientAuthenticatorTypesToken);
  const entries = useSignInEntries().data ?? NO_ENTRIES;
  const onSuccess = useSignedIn();
  const { t } = useAuthenticationTranslation();
  const { open: secondStep } = useTwoFactorChallengeState();
  if (secondStep)
    return [
      {
        id: 'two-factor',
        label: t('twoFactorSignIn.title'),
        content: <LazyComponent loader={loadTwoFactorForm} props={{}} />,
      },
    ];
  const own = new Set(methods.map(({ id }) => id));
  return [
    ...methods,
    ...entries.flatMap((authenticator) => {
      const loader = types.get(authenticator.type)?.signInForm;
      if (
        authenticator.mode !== 'form' ||
        !loader ||
        own.has(authenticator.name)
      )
        return [];
      return [
        {
          id: authenticator.name,
          label: authenticator.label,
          content: (
            <LazyComponent
              loader={loader}
              props={{ authenticator, onSuccess }}
            />
          ),
        },
      ];
    }),
  ];
}

/**
 * The buttons of the sign-in page: the application's own `buttons`, then one for each authenticator in use that signs in
 * with a button. Inside an identity provider's own app it also signs the person in without a click, once, unless they
 * signed out just before; and it says why a provider sent the person back without signing them in. There are none while
 * a password sign-in waits for its second factor.
 */
export function useAuthenticatorSignInButtons(
  buttons: readonly AuthenticatorSignInButton[] = NO_BUTTONS,
): readonly AuthenticatorSignInButton[] {
  const { t } = useAuthenticationTranslation();
  const { client, session, isPending } = useAuthentication();
  const types = useService(clientAuthenticatorTypesToken);
  const { data } = useSignInEntries();
  const entries = data ?? NO_ENTRIES;
  const toaster = useToaster();
  const resolveError = useAuthenticationErrorResolver();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const onSuccess = useSignedIn();
  const [busy, setBusy] = useState<string>();
  const { open: secondStep } = useTwoFactorChallengeState();
  const callbackError = new URLSearchParams(search).get('error');

  const start = async (
    authenticator: AuthenticatorReference,
    action: (context: AuthenticatorButtonContext) => Promise<void> | void,
  ): Promise<void> => {
    setBusy(authenticator.name);
    try {
      await action({ authenticator, client, onSuccess });
    } catch (error) {
      toaster.show({
        type: 'error',
        title:
          resolveError(error)?.message ?? t('authenticatorUi.signIn.failed'),
      });
    }
    setBusy(undefined);
  };

  const signInSocial = async ({
    authenticator,
  }: AuthenticatorButtonContext): Promise<void> => {
    await client.signIn.social(
      {
        provider: authenticator.provider ?? authenticator.name,
        callbackURL: absolute(signedInDestination(search)),
        errorCallbackURL: absolute(pathname + withoutCallbackError(search)),
      },
      { throw: true },
    );
  };

  useEffect(() => {
    if (callbackError === null) return;
    toaster.show({
      type: 'error',
      title: t(
        `authenticatorUi.signIn.${CALLBACK_ERRORS[callbackError] ?? 'failed'}`,
      ),
    });
    void navigate(pathname + withoutCallbackError(search), { replace: true });
    // Said once for each answer of a provider: removing it from the address ends the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callbackError]);

  // What the effect below runs, without running it again for each render.
  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  });
  useEffect(() => {
    if (isPending || session || callbackError !== null || isInAppSignInHeld())
      return;
    for (const authenticator of data ?? NO_ENTRIES) {
      const inApp = types.get(authenticator.type)?.inApp;
      if (!inApp || !authenticator.inApp?.enabled || !inApp.match()) continue;
      // Held before it starts: a redirect that comes back without a session must not start it again.
      holdInAppSignIn();
      void startRef.current(authenticator, inApp.signIn);
      return;
    }
  }, [callbackError, data, isPending, session, types]);

  if (secondStep) return NO_BUTTONS;
  const own = new Set(buttons.map(({ id }) => id));
  return [
    ...buttons,
    ...entries.flatMap((authenticator) => {
      if (authenticator.mode !== 'button' || own.has(authenticator.name))
        return [];
      const type = types.get(authenticator.type);
      const Icon = authenticatorIcon(
        types,
        authenticator.type,
        authenticator.provider ?? authenticator.name,
      );
      return [
        {
          id: authenticator.name,
          label: authenticator.label,
          ...(type?.signInText
            ? {
                text: t(type.signInText.key, {
                  ns: type.signInText.ns,
                  defaultValue: type.signInText.defaultValue,
                }),
              }
            : {}),
          ...(Icon ? { icon: <Icon className='size-4' /> } : {}),
          disabled: busy !== undefined,
          onClick: () =>
            void start(authenticator, type?.onSignInClick ?? signInSocial),
        },
      ];
    }),
  ];
}

function absolute(path: string): string {
  return new URL(resolveAppUrl(path), window.location.origin).href;
}

function withoutCallbackError(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('error');
  params.delete('error_description');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
