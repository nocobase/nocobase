/** The answers of the directory sign-in endpoints, and what they say in the person's language. */
import {
  useAuthenticationErrorResolver,
  type AuthClient,
  type AuthenticationActionError,
} from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback } from 'react';

import enUS from './locales/en-US.js';
import { AUTH_LDAP_NAMESPACE } from './namespace.js';

export interface LdapLoginInput {
  /** The directory user name: for Active Directory `name`, `name@domain` or `DOMAIN\name`; for OpenLDAP the `uid`. */
  readonly username: string;
  readonly password: string;
  /** `false` ends the session when the browser closes. */
  readonly rememberMe?: boolean;
}

type LdapErrorCode = keyof typeof enUS.errors;
const LDAP_CODES = new Set<string>(Object.keys(enUS.errors));

function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const body: unknown = Reflect.get(error, 'error') ?? error;
  const code: unknown =
    typeof body === 'object' && body !== null
      ? Reflect.get(body, 'code')
      : undefined;
  return typeof code === 'string' ? code : undefined;
}

/** Signs in at a directory sign-in address, `/sign-in/ldap` or `/sign-in/ldap/<name>`; rejects when it is refused. */
export async function signInWithDirectory(
  client: AuthClient,
  path: string,
  { username, password, rememberMe }: LdapLoginInput,
): Promise<void> {
  await client.$fetch(path, {
    method: 'POST',
    body: {
      username,
      password,
      ...(rememberMe === undefined ? {} : { rememberMe }),
    },
    throw: true,
  });
}

/**
 * Turns a refused sign-in into a message in the person's language: the directory's own answers from this plugin, and
 * everything else (a disabled account, too many attempts, no network) from the authentication plugin.
 */
export function useDirectoryErrorResolver(): (
  error: unknown,
) => AuthenticationActionError | undefined {
  const resolveAuthenticationError = useAuthenticationErrorResolver();
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  return useCallback(
    (error) => {
      const code = errorCode(error);
      if (code && LDAP_CODES.has(code))
        return {
          code,
          message: t(`errors.${code}`, {
            defaultValue: enUS.errors[code as LdapErrorCode],
          }),
        };
      return resolveAuthenticationError(error);
    },
    [resolveAuthenticationError, t],
  );
}
