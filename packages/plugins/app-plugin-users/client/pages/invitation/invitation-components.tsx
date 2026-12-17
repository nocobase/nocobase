import {
  ApiClientError,
  errorToastOptions,
  useToaster,
} from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { usePasswordLogin } from '@nocobase/app-plugin-authentication/client/actions';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useState,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router';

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

const MIN_PASSWORD = 8;

/**
 * A message kept as its translation key and values rather than as text, so a problem already on screen follows the
 * page's language switch.
 */
interface InvitationMessage {
  readonly key: string;
  readonly values?: Readonly<Record<string, unknown>>;
}

/** The red mark after a required field's label; the field itself carries `aria-required`. */
function RequiredMark(): ReactElement {
  return (
    <span aria-hidden='true' className='text-destructive'>
      *
    </span>
  );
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
        <Link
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
  const { session, client, refresh } = useAuthentication();
  const login = usePasswordLogin();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameProblem, setUsernameProblem] = useState<InvitationMessage>();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<InvitationMessage>();
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<'signedUp' | 'existing' | 'created'>();
  // What was sent when its result was lost: the only thing "Retry" sends until the result is known. The fields stay
  // locked on it meanwhile, so a refusal of the retry always matches what they show.
  const [uncertain, setUncertain] = useState<AcceptUserInvitationInput>();
  const invitedSession =
    session?.user.email.toLowerCase() === invitation.email.toLowerCase();

  if (session && !invitedSession && !done) {
    const signOut = async (): Promise<void> => {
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
      await refresh();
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

  if (done === 'existing')
    return (
      <div className='space-y-5'>
        <p className='text-sm'>{t('accept.existingAccount')}</p>
        <InvitationLoginLink
          redirect={`/invite/${encodeURIComponent(token)}`}
        />
      </div>
    );

  /** The invitation was accepted: the new account signs in, and the invited account's own session joins as it is. */
  const joined = async (
    existingAccount: boolean,
    acceptedPassword: string,
  ): Promise<void> => {
    setDone('signedUp');
    page.join();
    if (!existingAccount)
      await login.submit({
        identifier: invitation.email,
        password: acceptedPassword,
      });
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
      setSaving(false);
    }
  };

  const submit = (event: FormEvent): void => {
    event.preventDefault();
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
    if (!invitedSession && password.length < MIN_PASSWORD)
      return setProblem({
        key: 'accept.passwordTooShort',
        values: { min: MIN_PASSWORD },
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
            <Label htmlFor='invite-name'>
              {t('accept.name')}
              <RequiredMark />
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
            <Label htmlFor='invite-password'>
              {t('accept.password')}
              <RequiredMark />
            </Label>
            <Input
              id='invite-password'
              aria-required='true'
              type='password'
              autoComplete='new-password'
              maxLength={128}
              readOnly={!!uncertain}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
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
      {done === 'signedUp' && login.error ? (
        <>
          <InvitationProblem>{login.error.message}</InvitationProblem>
          <InvitationLoginLink />
        </>
      ) : null}
      <Button
        className='w-full'
        type='submit'
        disabled={saving || login.isPending || done === 'signedUp'}
      >
        {saving || login.isPending ? (
          <Spinner data-icon='inline-start' aria-label={t('page.loading')} />
        ) : null}
        {saving || login.isPending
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
