import {
  ApiClientError,
  errorToastOptions,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import {
  useAuthenticationErrorResolver,
  useVerificationEmail,
  type AuthenticationActionError,
} from '@nocobase/app-plugin-authentication/client/actions';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router';

import { Button } from '../../components/ui/button.js';
import { Input } from '../../components/ui/input.js';
import { Label } from '../../components/ui/label.js';
import { Spinner } from '../../components/ui/spinner.js';
import {
  USERNAME_MESSAGES,
  usernameProblem as brokenUsernameRule,
} from '../../lib/username.js';
import { USERS_NAMESPACE } from '../../namespace.js';
import type {
  AcceptUserInvitationInput,
  PublicUserInvitation,
} from '../../user-client.js';
import {
  errorKey,
  usePageLocale,
  type InvitationPageState,
} from './use-invitation-page.js';

/** The password lengths assumed when the server does not report its policy. */
const DEFAULT_PASSWORD_POLICY = { minLength: 8, maxLength: 128 } as const;

/**
 * A message kept as its translation key and values rather than as text, so a problem already on screen follows the
 * page's language switch.
 */
interface InvitationMessage {
  readonly key: string;
  readonly values?: Readonly<Record<string, unknown>>;
}

/** The invitation page's language switch; renders nothing when the application has one language. */
export function InvitationLanguageSelect(): ReactElement | null {
  const { t } = useTranslation(USERS_NAMESPACE);
  const toaster = useToaster();
  const { locale, locales, change } = usePageLocale();
  // With one language there is nothing to choose.
  if (locales.length < 2) return null;
  return (
    <select
      aria-label={t('accept.language')}
      className='h-8 shrink-0 rounded-md border border-input bg-transparent px-2 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'
      value={locale}
      onChange={(event) => {
        change(event.target.value).catch((error: unknown) => {
          toaster.show({
            ...errorToastOptions(error),
            type: 'error',
            title: t('accept.errors.failed'),
          });
        });
      }}
    >
      {locales.map((definition) => (
        <option key={definition.locale} value={definition.locale}>
          {definition.label}
        </option>
      ))}
    </select>
  );
}

/** A refusal on the invitation page, announced as an alert. */
export function InvitationProblem({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <p
      role='alert'
      className='rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive'
    >
      {children}
    </p>
  );
}

/** A link to sign-in, returning to `redirect` afterwards when given; `variant='link'` is the secondary form. */
export function InvitationLoginLink({
  redirect,
  variant = 'default',
}: {
  readonly redirect?: string;
  readonly variant?: 'default' | 'link';
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <Button
      className='w-full'
      variant={variant}
      nativeButton={false}
      render={
        // Replacing this page keeps one history entry holding the link's token instead of two.
        <Link
          replace
          to={
            redirect
              ? `/login?redirect=${encodeURIComponent(redirect)}`
              : '/login'
          }
        />
      }
    >
      {t(variant === 'link' ? 'accept.alreadyHaveAccount' : 'accept.goToLogin')}
    </Button>
  );
}

/**
 * The way to sign-in after signing in failed. A visitor without a session goes there directly; while another account is
 * signed in, the guest sign-in page would send it back home, so that account is signed out first, on request, and the
 * sign-in page opens only once the server confirms no session is left. A failed sign-out stays here to be retried.
 */
export function InvitationSignInAgain(): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { session, client, signedOut } = useAuthentication();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!session) return <InvitationLoginLink />;
  const signOut = async (): Promise<void> => {
    setSigningOut(true);
    setFailed(false);
    try {
      // Better Auth reports failures as data rather than throwing.
      const result = await client
        .signOut()
        .catch((error: unknown) => ({ error }));
      const current = result.error ? undefined : await client.getSession();
      if (!current || current.error || current.data) {
        setFailed(true);
        return;
      }
      // Published before leaving, so the guest sign-in page sees no session to send home.
      signedOut();
      void navigate('/login', { replace: true });
    } catch {
      setFailed(true);
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <>
      {failed ? (
        <InvitationProblem>{t('accept.signOutFailed')}</InvitationProblem>
      ) : null}
      <Button
        className='w-full'
        disabled={signingOut}
        onClick={() => void signOut()}
      >
        {signingOut ? (
          <Spinner data-icon='inline-start' aria-label={t('page.loading')} />
        ) : null}
        {t('accept.signOutAndSignIn')}
      </Button>
    </>
  );
}

/** The account exists, and its owner has to open the link sent to `email` before signing in. */
function InvitationVerifyEmail({
  email,
}: {
  readonly email: string;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const verification = useVerificationEmail();
  return (
    <div className='space-y-5'>
      <p role='status' className='text-sm wrap-anywhere'>
        {t(
          verification.isSuccess
            ? 'accept.verificationResent'
            : 'accept.verifyEmail',
          { email },
        )}
      </p>
      {verification.error ? (
        <InvitationProblem>{verification.error.message}</InvitationProblem>
      ) : null}
      <Button
        className='w-full'
        variant='outline'
        disabled={verification.isPending}
        onClick={() => void verification.submit({ email })}
      >
        {verification.isPending ? (
          <Spinner data-icon='inline-start' aria-label={t('page.loading')} />
        ) : null}
        {t('accept.resendVerification')}
      </Button>
      <InvitationLoginLink />
    </div>
  );
}

/** No answer says what became of the request: it was lost, timed out or failed on the server. */
function outcomeUnknown(error: unknown): boolean {
  if (!(error instanceof ApiClientError)) return true;
  const status: unknown = Reflect.get(error, 'status');
  return (
    typeof status === 'number' &&
    (status === 0 || status === 408 || status >= 500)
  );
}

/**
 * Accepts an open invitation: a visitor gives a name, an optional username and a password, and the new account signs
 * in; the invited account joins from its own session; another account is asked to sign out first.
 */
export function InvitationAcceptForm({
  page,
  invitation,
}: {
  readonly page: InvitationPageState;
  readonly invitation: PublicUserInvitation;
}): ReactElement {
  const { token, users } = page;
  const { t, i18n } = useTranslation(USERS_NAMESPACE);
  const toaster = useToaster();
  const { session, isPending, client, refresh, signedOut } =
    useAuthentication();
  const resolveLoginError = useAuthenticationErrorResolver();
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<AuthenticationActionError>();
  const [signingOut, setSigningOut] = useState(false);
  // Set as soon as a request starts, before React renders the busy state, so a second Enter is not a second request.
  const inFlight = useRef(false);
  const policy = invitation.passwordPolicy ?? DEFAULT_PASSWORD_POLICY;
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameProblem, setUsernameProblem] = useState<InvitationMessage>();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<InvitationMessage>();
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<
    'signedUp' | 'existing' | 'created' | 'unverified'
  >();
  // What was sent when its result was lost: the only thing "Retry" sends until the result is known. The fields stay
  // locked on it meanwhile, so a refusal of the retry always matches what they show.
  const [uncertain, setUncertain] = useState<AcceptUserInvitationInput>();
  const invitedSession =
    session?.user.email.toLowerCase() === invitation.email.toLowerCase();
  // Asked to join after signing in: only the session the application then publishes decides, so one that is missing
  // or another account's is a failed sign-in, and the page stays here with a way to the sign-in page.
  const [joinRequested, setJoinRequested] = useState(false);
  const publishedElsewhere = joinRequested && !isPending && !invitedSession;

  if (session && !invitedSession && !done) {
    const signOut = async (): Promise<void> => {
      setSigningOut(true);
      try {
        // Better Auth reports failures as data rather than throwing.
        const result = await client
          .signOut()
          .catch((error: unknown) => ({ error }));
        if (result.error) {
          toaster.show({
            ...errorToastOptions(result.error),
            type: 'error',
            title: t('accept.signOutFailed'),
          });
          return;
        }
        // The server confirmed it, so nobody is signed in here even if reading the session again would fail.
        signedOut();
      } finally {
        setSigningOut(false);
      }
    };
    return (
      <div className='space-y-5'>
        <p className='text-sm'>
          {t('accept.signedIn', {
            name: session.user.name || session.user.email,
          })}
        </p>
        <Button
          className='w-full'
          variant='outline'
          disabled={signingOut}
          onClick={() => {
            signOut().catch((error: unknown) => {
              toaster.show({
                ...errorToastOptions(error),
                type: 'error',
                title: t('accept.signOutFailed'),
              });
            });
          }}
        >
          {signingOut ? (
            <Spinner data-icon='inline-start' aria-label={t('page.loading')} />
          ) : null}
          {t('accept.signOut')}
        </Button>
      </div>
    );
  }

  // A retry found that the lost request created the account; signing in is left to the sign-in page.
  if (done === 'created')
    return (
      <div className='space-y-5'>
        <p role='status' className='text-sm'>
          {t('accept.accountCreated')}
        </p>
        <InvitationLoginLink />
      </div>
    );

  // The refused sign-in sent the verification email; the link in it leads to the sign-in page.
  if (done === 'unverified')
    return <InvitationVerifyEmail email={invitation.email} />;

  if (done === 'existing')
    return (
      <div className='space-y-5'>
        <p className='text-sm'>{t('accept.existingAccount')}</p>
        <InvitationLoginLink
          redirect={`/invite/${encodeURIComponent(token)}`}
        />
      </div>
    );

  /**
   * The invitation was accepted: the invited account's own session joins as it is, and a new account signs in first.
   * The page moves on only once the session the application publishes is the invited account's; a failure, including
   * a sign-in that left no session or published another one, stays on the form with its reason and a way to the
   * sign-in page, since the account now exists.
   */
  const joined = async (
    existingAccount: boolean,
    acceptedPassword: string,
  ): Promise<void> => {
    setDone('signedUp');
    if (existingAccount) {
      setJoinRequested(true);
      return page.join(invitation.email);
    }
    setLoginError(undefined);
    setSigningIn(true);
    try {
      await client.signIn.email(
        { email: invitation.email, password: acceptedPassword },
        { throw: true },
      );
      // Signing in can answer without leaving a session behind; only the invited account's own session counts.
      const current = await client.getSession();
      if (
        current.data?.user.email.toLowerCase() !==
        invitation.email.toLowerCase()
      ) {
        setLoginError({ message: '' });
        return;
      }
      // Remembered before the session is published: publishing it may remount this page, and the page that mounts
      // next goes in instead of looking up an invitation that is already accepted.
      page.rememberJoin(invitation.email);
      await refresh();
    } catch (error) {
      page.forgetJoin();
      const reason = resolveLoginError(error);
      if (reason?.verificationEmailSent) setDone('unverified');
      else setLoginError(reason);
      return;
    } finally {
      setSigningIn(false);
    }
    setJoinRequested(true);
    page.join(invitation.email);
  };

  /** A refusal the invitee can act on: under the field it names, or above the button. */
  const refused = (error: unknown, sent: AcceptUserInvitationInput): void => {
    if (
      error instanceof ApiClientError &&
      error.reason === 'INVITATION_SIGN_IN_REQUIRED'
    )
      setDone('existing');
    else if (
      !invitedSession &&
      sent.username &&
      error instanceof ApiClientError &&
      error.reason === 'USER_IDENTITY_CONFLICT'
    )
      setUsernameProblem({ key: 'accept.errors.usernameConflict' });
    else if (
      !invitedSession &&
      error instanceof ApiClientError &&
      error.reason === 'INVALID_USERNAME'
    ) {
      setUsernameProblem({ key: USERNAME_MESSAGES.invalid });
      document.getElementById('invite-username')?.focus();
    } else setProblem({ key: `accept.errors.${errorKey(error)}` });
  };

  /**
   * Sends `input`; `recovering` when it is the request whose result was lost. Accepting is one transaction on the
   * server, so a lost request either created the account and closed the link, or did neither: sending the same input
   * again can never create a second account.
   */
  const accept = async (
    input: AcceptUserInvitationInput,
    recovering: boolean,
  ): Promise<void> => {
    if (inFlight.current) return;
    inFlight.current = true;
    setProblem(undefined);
    setUsernameProblem(undefined);
    setSaving(true);
    try {
      let accepted: Awaited<ReturnType<typeof users.acceptInvitation>>;
      try {
        accepted = await users.acceptInvitation(input);
      } catch (error) {
        if (outcomeUnknown(error)) {
          setUncertain(input);
          setProblem({ key: 'accept.outcomeUnknown' });
          return;
        }
        setUncertain(undefined);
        // The lost request was the one that went through: the link is now closed, and this person's account holds it.
        // The invited account's own session joins as it is; a new account signs in on the sign-in page.
        if (
          recovering &&
          error instanceof ApiClientError &&
          error.reason === 'INVITATION_ACCEPTED'
        ) {
          if (invitedSession) return await joined(true, '');
          return setDone('created');
        }
        return refused(error, input);
      }
      setUncertain(undefined);
      await joined(accepted.existingAccount, input.password);
    } catch (error) {
      setProblem({ key: `accept.errors.${errorKey(error)}` });
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (inFlight.current || done === 'signedUp') return;
    // The fields are locked on the request whose result was lost, so submitting is its retry.
    if (uncertain) return void accept(uncertain, true);
    if (!invitedSession && !name.trim())
      return setProblem({ key: 'accept.nameRequired' });
    const usernameRule =
      !invitedSession && username.trim()
        ? brokenUsernameRule(username.trim())
        : undefined;
    if (usernameRule) {
      setProblem(undefined);
      setUsernameProblem({ key: USERNAME_MESSAGES[usernameRule] });
      document.getElementById('invite-username')?.focus();
      return;
    }
    if (!invitedSession && password.length < policy.minLength)
      return setProblem({
        key: 'accept.passwordTooShort',
        values: { min: policy.minLength },
      });
    if (!invitedSession && password.length > policy.maxLength)
      return setProblem({
        key: 'accept.passwordTooLong',
        values: { max: policy.maxLength },
      });
    const input: AcceptUserInvitationInput = {
      token,
      name: invitedSession
        ? session?.user.name || invitation.email
        : name.trim(),
      password: invitedSession ? '' : password,
      ...(!invitedSession && username.trim()
        ? { username: username.trim() }
        : {}),
      // The language on screen becomes the new account's.
      ...(!invitedSession && i18n.language ? { locale: i18n.language } : {}),
    };
    void accept(input, false);
  };

  return (
    <form className='space-y-5' onSubmit={submit}>
      <div className='space-y-2'>
        <Label htmlFor='invite-email'>{t('accept.email')}</Label>
        <Input id='invite-email' readOnly value={invitation.email} />
      </div>
      {!invitedSession ? (
        <>
          <div className='space-y-2'>
            <Label htmlFor='invite-name' required>
              {t('accept.name')}
            </Label>
            <Input
              id='invite-name'
              aria-required='true'
              autoComplete='name'
              autoFocus
              maxLength={100}
              readOnly={!!uncertain}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='invite-username'>{t('accept.username')}</Label>
            <Input
              id='invite-username'
              autoComplete='username'
              readOnly={!!uncertain}
              value={username}
              aria-invalid={!!usernameProblem}
              aria-describedby={
                usernameProblem
                  ? 'invite-username-hint invite-username-error'
                  : 'invite-username-hint'
              }
              onChange={(event) => {
                setUsername(event.target.value);
                setUsernameProblem(undefined);
              }}
            />
            <p
              id='invite-username-hint'
              className='text-sm text-muted-foreground'
            >
              {t('accept.usernameHint')}
            </p>
            {usernameProblem ? (
              <p
                id='invite-username-error'
                role='alert'
                className='text-sm text-destructive'
              >
                {t(usernameProblem.key, usernameProblem.values)}
              </p>
            ) : null}
          </div>
          <div className='space-y-2'>
            <Label htmlFor='invite-password' required>
              {t('accept.password')}
            </Label>
            <Input
              id='invite-password'
              aria-required='true'
              type='password'
              autoComplete='new-password'
              maxLength={policy.maxLength}
              readOnly={!!uncertain}
              value={password}
              aria-describedby='invite-password-hint'
              onChange={(event) => setPassword(event.target.value)}
            />
            <p
              id='invite-password-hint'
              className='text-sm text-muted-foreground'
            >
              {t('management.passwordHint', {
                min: policy.minLength,
                max: policy.maxLength,
              })}
            </p>
          </div>
        </>
      ) : null}
      {problem ? (
        <InvitationProblem>
          {t(problem.key, problem.values)}
          {uncertain ? (
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='ml-2'
              disabled={saving}
              onClick={() => void accept(uncertain, true)}
            >
              {t('management.retry')}
            </Button>
          ) : null}
        </InvitationProblem>
      ) : null}
      {done === 'signedUp' && (loginError || publishedElsewhere) ? (
        <>
          <InvitationProblem>
            {t('accept.signInFailed')} {loginError?.message}
          </InvitationProblem>
          <InvitationSignInAgain />
        </>
      ) : null}
      <Button
        className='w-full'
        type='submit'
        disabled={saving || signingIn || done === 'signedUp'}
      >
        {saving || signingIn ? (
          <Spinner data-icon='inline-start' aria-label={t('page.loading')} />
        ) : null}
        {saving || signingIn
          ? t('accept.submitting')
          : t(invitedSession ? 'accept.join' : 'accept.submit')}
      </Button>
      {!session ? (
        <InvitationLoginLink
          variant='link'
          redirect={`/invite/${encodeURIComponent(token)}`}
        />
      ) : null}
    </form>
  );
}
