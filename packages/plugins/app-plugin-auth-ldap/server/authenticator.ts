/**
 * The authenticator type `ldap`: one directory per entry of `auth.authenticators`, each with a sign-in address and
 * account links of its own. An entry takes the settings of the `ldap` configuration section; its name stands for
 * `providerId`, so an authenticator named after the `providerId` of that section signs the same users in.
 */
import {
  defineAuthenticatorVariant,
  type AuthenticatorEntry,
  type AuthenticatorType,
  type SignInMethodText,
} from '@nocobase/app-plugin-authentication/server';
import type {
  ConfigVariantField,
  NormalizedConfigVariant,
} from '@nocobase/app-server/config';

import enUS from '../locales/en-US.js';
import { ldapAuthenticatorPlugin } from './better-auth.js';
import {
  isUserFilter,
  ldapConfigIssues,
  MAX_SERVERS,
  otherProviderIds,
  resolveLdapSettings,
  type LdapConfig,
  type LdapConfigContext,
  type LdapConfigIssue,
  type LdapSettings,
} from './config.js';
import { MASKED_VALUE } from '../shared/directory-defaults.js';
import type { DirectoryCode } from './directory/client.js';
import { parseLdapUrl } from './directory/url.js';
import { ConnectionTestLimitError, type AuthLdapService } from './service.js';

export const LDAP_AUTHENTICATOR_TYPE = 'ldap';

/**
 * An entry of `auth.authenticators` of the type `ldap`. `url` is always a list, `attributes.id` always set, and
 * `ldap://` servers use StartTLS unless the deployment sets `startTls: false`.
 */
export interface LdapAuthenticatorEntry
  extends
    AuthenticatorEntry,
    Omit<LdapConfig, 'enabled' | 'labels' | 'providerId'> {
  readonly url?: readonly string[];
}

type AuthenticatorSettingField = NonNullable<
  AuthenticatorType['fields']
>[number];

/** Connection tests of all LDAP authenticators count together: a type's `test()` is not told who runs it. */
const TESTS = 'authenticators';

/** A text of this plugin's server locales, such as `fields.url`, with its English default. */
export function serverText(key: string): SignInMethodText {
  const value = key
    .split('.')
    .reduce<unknown>(
      (level, segment) =>
        typeof level === 'object' && level !== null
          ? Reflect.get(level, segment)
          : undefined,
      enUS,
    );
  return {
    ns: '@nocobase/app-plugin-auth-ldap',
    key,
    defaultValue: typeof value === 'string' ? value : key,
  };
}

const VARIANT_FIELDS: Readonly<Record<string, ConfigVariantField>> = {
  label: {
    type: 'string',
    writable: true,
    description: 'The name on the sign-in page; the entry’s name when empty.',
  },
  directoryType: {
    type: 'string',
    enum: ['activeDirectory', 'openldap'],
    default: 'activeDirectory',
    writable: true,
  },
  url: {
    type: 'array',
    required: true,
    writable: true,
    description: `The ldap:// or ldaps:// servers, up to ${MAX_SERVERS}, tried in order. ldap:// is upgraded with StartTLS.`,
  },
  bindDn: { type: 'string', writable: true },
  bindPassword: { type: 'string', secret: true, writable: true },
  'userSearch.base': { type: 'string', writable: true },
  'userSearch.filter': { type: 'string', writable: true },
  'attributes.id': {
    type: 'string',
    required: true,
    enum: ['objectGUID', 'entryUUID'],
    writable: true,
    description:
      'The attribute people are recognized by. Always set, so that changing the directory type never changes it.',
  },
  'attributes.username': { type: 'string', writable: true },
  'attributes.email': { type: 'string', writable: true },
  'attributes.name': { type: 'string', writable: true },
  'tls.ca': { type: 'string', writable: true },
  'users.autoCreate': { type: 'boolean', default: true, writable: true },
  'users.linkExistingBy': { type: 'array', writable: true },
  'users.syncName': { type: 'boolean', default: true, writable: true },
  'users.syncEmail': { type: 'boolean', default: false, writable: true },
  'users.defaultPermissionSets': { type: 'array', writable: true },
  // Only the deployment sets the rest; a change made on the page leaves them as they are.
  startTls: { type: 'boolean' },
  allowInsecureTransport: { type: 'boolean' },
  'tls.cert': { type: 'string' },
  'tls.key': { type: 'string', secret: true },
  'tls.passphrase': { type: 'string', secret: true },
  'tls.serverName': { type: 'string' },
  'tls.rejectUnauthorized': { type: 'boolean' },
  connectTimeout: { type: 'number' },
  timeout: { type: 'number' },
  deadline: { type: 'number' },
  userDnTemplate: { type: 'string' },
  'userSearch.scope': { type: 'string', enum: ['sub', 'one'] },
  'attributes.phone': { type: 'string' },
  'groups.mode': { type: 'string', enum: ['memberOf', 'search', 'none'] },
  'groups.attribute': { type: 'string' },
  'groups.nested': { type: 'boolean' },
  'groups.searchBase': { type: 'string' },
  'groups.searchFilter': { type: 'string' },
  'groups.matchByName': { type: 'boolean' },
  'groups.mappings': { type: 'array' },
};

/** The entry as the `ldap` configuration section would hold it, turned on and linked under the entry's name. */
export function configOf(
  entry: LdapAuthenticatorEntry,
  name: string,
): LdapConfig {
  const { type: _type, ...config } = entry;
  const unencrypted =
    Array.isArray(entry.url) &&
    entry.url.some((url) => /^\s*ldap:/iu.test(String(url)));
  return {
    ...config,
    enabled: true,
    providerId: name,
    startTls: entry.startTls ?? unencrypted,
  };
}

/** Why the entry cannot be used, by setting; its paths are those of the entry. */
export function problemsOf(
  entry: LdapAuthenticatorEntry,
  name: string,
  context: LdapConfigContext,
): readonly (Pick<LdapConfigIssue, 'path' | 'message'> & {
  readonly level: LdapConfigIssue['level'];
})[] {
  // One text naming several servers would hide all but the first from the rule that a new server needs the secrets again.
  if (entry.url !== undefined && !Array.isArray(entry.url))
    return [
      { level: 'error', path: 'url', message: 'must be a list of URLs.' },
    ];
  return [
    ...(typeof entry.attributes?.id === 'string' && entry.attributes.id.trim()
      ? []
      : [
          {
            level: 'error' as const,
            path: 'attributes.id',
            message: 'is required: objectGUID or entryUUID.',
          },
        ]),
    ...ldapConfigIssues(configOf(entry, name), {
      ...context,
      startTlsWhereNeeded: true,
    }).map((issue) =>
      // The entry's name is its provider id, and is not a setting.
      issue.path === 'providerId'
        ? { ...issue, path: '', message: `${name} ${issue.message}` }
        : issue,
    ),
  ];
}

const MESSAGE = ({
  path,
  message,
}: Pick<LdapConfigIssue, 'path' | 'message'>): string =>
  path ? `${path} ${message}` : message;

/** The configuration of an LDAP authenticator, checked by `config check` and before every change. */
export const ldapAuthenticatorVariant: NormalizedConfigVariant =
  defineAuthenticatorVariant<LdapAuthenticatorEntry>({
    type: LDAP_AUTHENTICATOR_TYPE,
    multiple: true,
    fields: VARIANT_FIELDS,
    validate(entry, context) {
      if (entry.enabled === false) return;
      for (const { level, path, message } of problemsOf(
        entry as unknown as LdapAuthenticatorEntry,
        context.name,
        { providerIdsInUse: otherProviderIds(context.get?.('auth')) },
      ))
        if (level === 'error') context.error(path, message);
        else context.warning(path, message);
    },
  });

const isText = (value: unknown): value is string => typeof value === 'string';

const problem = (key: string, ok: (value: unknown) => boolean) => ({
  validate: (value: unknown): SignInMethodText | null =>
    ok(value) ? null : serverText(`problems.${key}`),
});

const field = (
  path: string,
  options: Partial<AuthenticatorSettingField> = {},
): AuthenticatorSettingField => ({
  path,
  type: 'string',
  label: serverText(`fields.${path.replace('.', '_')}`),
  ...options,
});

const attribute = problem(
  'attribute',
  (value) =>
    isText(value) &&
    (!value.trim() ||
      /^(?:[A-Za-z][A-Za-z0-9-]*|\d+(?:\.\d+)+)$/u.test(value.trim())),
);

/** The fields of an authenticator's settings; a user synchronization source takes those of the connection. */
export const LDAP_FIELDS: readonly AuthenticatorSettingField[] = [
  field('label', { description: serverText('fields.labelHint') }),
  field('directoryType', {
    options: [
      { value: 'activeDirectory', label: 'Active Directory' },
      { value: 'openldap', label: 'OpenLDAP' },
    ],
  }),
  field('url', {
    type: 'array',
    required: true,
    ...problem(
      'url',
      (value) =>
        Array.isArray(value) &&
        value.length <= MAX_SERVERS &&
        value.every((url) => isText(url) && 'endpoint' in parseLdapUrl(url)),
    ),
  }),
  field('userSearch.base', { required: true }),
  field('bindDn'),
  field('bindPassword', { secret: true }),
  field('tls.ca', {
    // A path would let whoever changes this setting have the server read a file; the deployment may name one.
    ...problem(
      'ca',
      (value) =>
        isText(value) &&
        (!value.trim() || value.includes('-----BEGIN CERTIFICATE-----')),
    ),
  }),
  field('attributes.id', {
    required: true,
    options: ['objectGUID', 'entryUUID'],
  }),
  field('userSearch.filter', {
    ...problem(
      'filter',
      (value) => isText(value) && (!value.trim() || isUserFilter(value)),
    ),
  }),
  field('attributes.username', attribute),
  field('attributes.email', attribute),
  field('attributes.name', attribute),
  field('users.autoCreate', { type: 'boolean' }),
  field('users.linkExistingBy', { type: 'array' }),
  field('users.syncName', { type: 'boolean' }),
  field('users.syncEmail', { type: 'boolean' }),
  field('users.defaultPermissionSets', {
    type: 'array',
    // The settings mask a key that repeats a secret of the configuration; saving the mask would refuse new users.
    ...problem(
      'hiddenSet',
      (value) => !Array.isArray(value) || !value.includes(MASKED_VALUE),
    ),
  }),
];

/** The code of a failed stage as a text without parameters, which a test's answer cannot fill in. */
export const testMessage = (code: string): SignInMethodText =>
  serverText(
    Object.hasOwn(enUS.testFailures, code)
      ? `testFailures.${code}`
      : `diagnostics.${code satisfies string as DirectoryCode}`,
  );

/** The type `ldap` for `authenticatorTypesToken`; its sign-ins and connection tests go through `service`. */
export function ldapAuthenticator(
  service: AuthLdapService,
): AuthenticatorType<LdapAuthenticatorEntry> {
  const settingsOf = (
    entry: LdapAuthenticatorEntry,
    name: string,
  ): LdapSettings => {
    const { authorizationAvailable, providerIdsInUse } =
      service.configContext();
    const errors = problemsOf(entry, name, {
      authorizationAvailable,
      providerIdsInUse,
    }).filter(({ level }) => level === 'error');
    if (errors.length) throw new Error(errors.map(MESSAGE).join(' '));
    return resolveLdapSettings(configOf(entry, name));
  };
  return {
    type: LDAP_AUTHENTICATOR_TYPE,
    multiple: true,
    label: serverText('type'),
    fields: LDAP_FIELDS,
    identityFields: ['attributes.id'],
    build: (entry, { name }) => {
      const settings = settingsOf(entry, name);
      return {
        plugins: [ldapAuthenticatorPlugin(name, service, settings)],
        publicSignIn: { mode: 'form', label: settings.label ?? name },
      };
    },
    async test(entry, { name }) {
      try {
        await service.admitConnectionTest(TESTS);
      } catch (error) {
        if (!(error instanceof ConnectionTestLimitError)) throw error;
        return {
          ok: false,
          code: 'RATE_LIMITED',
          message: testMessage('RATE_LIMITED'),
        };
      }
      const { ok, stages } = await service.testSettings(
        settingsOf(entry, name),
      );
      const failed = stages.find(({ status }) => status === 'failed');
      return ok || !failed
        ? { ok }
        : { ok, code: failed.code, message: testMessage(failed.code) };
    },
  };
}
