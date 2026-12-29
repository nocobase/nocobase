import { useClientApplication } from '@nocobase/app-client';
import {
  useAuthentication,
  type AuthenticationActionError,
  type AuthenticationActionState,
} from '@nocobase/app-plugin-authentication/client';
import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { useState } from 'react';

import { ldapLabelFor } from '../shared/label.js';
import {
  signInWithDirectory,
  useDirectoryErrorResolver,
  type LdapLoginInput,
} from './errors.js';
import enUS from './locales/en-US.js';
import { AUTH_LDAP_NAMESPACE } from './namespace.js';

declare module '@nocobase/app-client' {
  /** The `ldap` fields `defineLdapConfig` publishes; keep in step with `LDAP_PUBLIC_PATHS` on the server. */
  interface PublicAppConfig {
    ldap: {
      enabled?: boolean;
      label?: string;
      directoryType?: 'activeDirectory' | 'openldap';
      /** Published locale by locale, as `ldap.labels.<locale>`. */
      labels?: Record<string, string>;
    };
  }
}

export type { LdapLoginInput };

export interface LdapSignInMethod {
  /** Whether the server has LDAP sign-in on; the sign-in page shows the method only then. */
  readonly available: boolean;
  /**
   * The method's name on the sign-in page: the `ldap.labels` name for the person's locale, else one for the same language in another region (not between Simplified and Traditional Chinese), else `label`, else the `en-US` name, else the translated "LDAP" (`ldapLabelFor()`).
   */
  readonly label: string;
  /** The label of the user name field: a directory user name rather than a local user name or email. */
  readonly usernameLabel: string;
  /**
   * What the field accepts with the default filter of the configured directory type: `name, name@domain or
   * DOMAIN\name` for Active Directory, the `uid` for OpenLDAP.
   */
  readonly usernamePlaceholder: string;
}

/** Whether the sign-in page should offer LDAP sign-in, and what to call it, from the `ldap` fields the server publishes. */
export function useLdapSignInMethod(): LdapSignInMethod {
  const config = useClientApplication().config.public;
  const { t } = useTranslation(AUTH_LDAP_NAMESPACE);
  const enabled = config.has('ldap.enabled')
    ? config.get('ldap.enabled')
    : undefined;
  const { locale } = useLocale();
  const directoryType =
    config.has('ldap.directoryType') &&
    config.get('ldap.directoryType') === 'openldap'
      ? 'openldap'
      : 'activeDirectory';
  // `ldap.labels` is published locale by locale; read it whole.
  const loose = config as unknown as {
    has(path: string): boolean;
    get(path: string): unknown;
  };
  const labels: unknown = loose.has('ldap.labels')
    ? loose.get('ldap.labels')
    : undefined;
  const label = ldapLabelFor(
    config.has('ldap.label') ? config.get('ldap.label') : undefined,
    typeof labels === 'object' && labels !== null
      ? (labels as Record<string, string>)
      : undefined,
    locale,
  );
  return {
    available: enabled === true,
    label:
      label?.trim() || t('login.label', { defaultValue: enUS.login.label }),
    usernameLabel: t('login.usernameLabel', {
      defaultValue: enUS.login.usernameLabel,
    }),
    usernamePlaceholder: t(`login.usernamePlaceholder.${directoryType}`, {
      defaultValue: enUS.login.usernamePlaceholder[directoryType],
    }),
  };
}

/**
 * Signs in with a directory account through `POST /api/auth/sign-in/ldap`, then refreshes the session, the way
 * `usePasswordLogin` does for local accounts. Errors arrive as a message in the person's language: the directory's
 * own answers from this plugin, and everything else (a disabled account, too many attempts, no network) from the
 * authentication plugin.
 */
export function useLdapLogin(): AuthenticationActionState<LdapLoginInput> {
  const { client, refresh } = useAuthentication();
  const resolveError = useDirectoryErrorResolver();
  const [state, setState] = useState<{
    error?: AuthenticationActionError;
    pending: boolean;
  }>({ pending: false });
  return {
    error: state.error,
    isPending: state.pending,
    submit: async (input) => {
      setState({ pending: true });
      try {
        await signInWithDirectory(client, '/sign-in/ldap', input);
        await refresh();
        setState({ pending: false });
      } catch (error) {
        setState({ pending: false, error: resolveError(error) });
      }
    },
  };
}
