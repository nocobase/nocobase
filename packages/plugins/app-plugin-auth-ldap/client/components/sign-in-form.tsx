import {
  useAuthentication,
  type AuthenticatorSignInFormProps,
} from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import { signInWithDirectory, useDirectoryErrorResolver } from '../errors.js';
import { AUTH_LDAP_NAMESPACE } from '../namespace.js';
import { PasswordInput } from './password-input.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import { Spinner } from './ui/spinner.js';

/** The form of one LDAP authenticator on the sign-in page: a directory user name and its password. */
export default function LdapSignInForm({
  authenticator,
  onSuccess,
}: AuthenticatorSignInFormProps): ReactElement {
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const { client } = useAuthentication();
  const resolveError = useDirectoryErrorResolver();
  const id = useId();
  const [values, setValues] = useState({ username: '', password: '' });
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const running = useRef(false);
  const missing = {
    username: !values.username.trim(),
    password: !values.password,
  };

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setTried(true);
    const first = missing.username
      ? 'username'
      : missing.password
        ? 'password'
        : undefined;
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError(undefined);
    try {
      await signInWithDirectory(
        client,
        `/sign-in/ldap/${encodeURIComponent(authenticator.name)}`,
        { username: values.username.trim(), password: values.password },
      );
      onSuccess();
    } catch (cause) {
      setError(resolveError(cause)?.message);
    } finally {
      running.current = false;
      setPending(false);
    }
  };

  const field = (name: 'username' | 'password') => {
    const invalid = tried && missing[name];
    return {
      props: {
        id: `${id}-${name}`,
        name,
        value: values[name],
        'aria-required': true,
        'aria-invalid': invalid || undefined,
        'aria-describedby': invalid ? `${id}-${name}-error` : undefined,
        onChange: (event: { readonly target: { readonly value: string } }) =>
          setValues((current) => ({ ...current, [name]: event.target.value })),
      },
      problem: invalid ? (
        <p id={`${id}-${name}-error`} className='text-sm text-destructive'>
          {t(`login.${name}Required`)}
        </p>
      ) : null,
    };
  };
  const username = field('username');
  const password = field('password');

  return (
    <form
      className='grid gap-5'
      noValidate
      onSubmit={(event) => void submit(event)}
    >
      <div className='grid gap-2'>
        <Label htmlFor={username.props.id}>{t('login.usernameLabel')}</Label>
        <Input
          {...username.props}
          autoFocus
          autoComplete='username'
          autoCapitalize='none'
          spellCheck={false}
        />
        {username.problem}
      </div>
      <div className='grid gap-2'>
        <Label htmlFor={password.props.id}>{t('login.password')}</Label>
        <PasswordInput {...password.props} autoComplete='current-password' />
        {password.problem}
      </div>
      {error ? (
        <p role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      ) : null}
      <Button type='submit' className='w-full' disabled={pending}>
        {pending ? <Spinner /> : null}
        {t('login.submit')}
      </Button>
    </form>
  );
}
