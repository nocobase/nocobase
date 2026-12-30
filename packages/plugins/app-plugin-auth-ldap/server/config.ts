import { createPrivateKey, X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createSecureContext } from 'node:tls';
import path from 'node:path';

import {
  defineAppConfig,
  envBoolean,
  envInteger,
  envString,
  envStrings,
  type AppConfigFactory,
  type ConfigValidator,
  type EnvironmentMapping,
} from '@nocobase/app-server/config';

export { ldapLabelFor } from '../shared/label.js';
import { ATTRIBUTE_DEFAULTS } from '../shared/directory-defaults.js';
import { dnKey, trimDn } from './directory/dn.js';
import { unknownPlaceholders, usesPlaceholder } from './directory/escape.js';
import { parseLdapUrl } from './directory/url.js';

/** The kind of directory, which picks the defaults for every setting left out. */
export type LdapDirectoryType = 'activeDirectory' | 'openldap';

/** Where a user's groups come from. */
export type LdapGroupMode = 'memberOf' | 'search' | 'none';

/** The stable identifiers a directory user can be linked by. */
export type LdapIdentifierAttribute = 'objectGUID' | 'entryUUID';

/** One group and the permission sets its members hold. */
export interface LdapGroupMapping {
  /** The group's full DN; its name (the value of its first RDN) only with `groups.matchByName`. */
  readonly group: string;
  readonly permissionSets: readonly string[];
}

/**
 * The `ldap` configuration section. Everything is optional: a value left out takes the default of `directoryType`.
 * `bindPassword` is a secret; set it through `LDAP_BIND_PASSWORD` rather than `config.yml`.
 */
export interface LdapConfig {
  /** Turns LDAP sign-in on. Off by default; the sign-in endpoint answers `404` while it is off. */
  readonly enabled?: boolean;
  /** The name of the method on the sign-in page, named after the directory, such as `Contoso AD`. */
  readonly label?: string;
  /**
   * The name per locale, such as `{ 'zh-CN': 'Contoso AD 登录', 'en-US': 'Contoso AD' }`, for the locales in
   * `LDAP_LABEL_LOCALES`. The sign-in page shows the name for the person's locale, else one for the same language in another region (not between Simplified and Traditional Chinese), else `label`, else the `en-US` name, else the translated "LDAP".
   */
  readonly labels?: Readonly<Record<string, string>>;
  readonly directoryType?: LdapDirectoryType;
  /** The `account.providerId` that links users to this directory. Change it only before the first sign-in. */
  readonly providerId?: string;
  /** One or more `ldap://` or `ldaps://` URLs, each a host and an optional port, tried in order while one cannot be reached. */
  readonly url?: string | readonly string[];
  /** Upgrades every `ldap://` connection with StartTLS before anything is sent. */
  readonly startTls?: boolean;
  /**
   * Accepts unencrypted `ldap://` servers and `tls.rejectUnauthorized: false`, which let passwords cross the network in
   * clear text or reach an unverified server. Off by default; meant only for a test directory.
   */
  readonly allowInsecureTransport?: boolean;
  readonly tls?: {
    /** PEM text of the CA certificates to trust, or the path of a PEM file. The system CAs are used without it. */
    readonly ca?: string;
    /** Refuses a server certificate the CAs do not vouch for. Turning it off needs `allowInsecureTransport`. */
    readonly rejectUnauthorized?: boolean;
    /** The host name to check the certificate against when the URL names the server another way, such as by IP. */
    readonly serverName?: string;
    /**
     * The client certificate to present, PEM text or the path of a PEM file, for a directory that demands one (mutual
     * TLS), such as Google Workspace Secure LDAP. Needs `key`.
     */
    readonly cert?: string;
    /** The private key of `cert`, PEM text or the path of a PEM file. A secret; set it through `LDAP_TLS_KEY`. */
    readonly key?: string;
    /** The passphrase of an encrypted `key`. A secret; set it through `LDAP_TLS_PASSPHRASE`. */
    readonly passphrase?: string;
  };
  /** Milliseconds to wait for the TCP and TLS connection to one server. */
  readonly connectTimeout?: number;
  /** Milliseconds to wait for each LDAP operation. */
  readonly timeout?: number;
  /** Milliseconds one sign-in or connection test may take in all, across every server and search. */
  readonly deadline?: number;
  /** The service account that searches for users. Leave out to search anonymously. */
  readonly bindDn?: string;
  readonly bindPassword?: string;
  readonly userSearch?: {
    /** The DN the user search starts at, such as `OU=Staff,DC=example,DC=com`. */
    readonly base?: string;
    /** The filter that finds one user; `{{username}}` is what was typed, escaped. */
    readonly filter?: string;
    readonly scope?: 'sub' | 'one';
  };
  /**
   * Binds as `uid={{username}},ou=people,...` directly instead of searching first, for directories without a
   * service account. The typed name is escaped for a DN.
   */
  readonly userDnTemplate?: string;
  readonly attributes?: {
    /** The stable identifier users are linked by: `objectGUID` (Active Directory) or `entryUUID` (OpenLDAP). */
    readonly id?: string;
    readonly username?: string;
    readonly email?: string;
    readonly name?: string;
    /** Read and passed to sign-in listeners; NocoBase users have no phone field of their own. */
    readonly phone?: string;
  };
  readonly users?: {
    /** Creates a NocoBase user on a directory user's first sign-in. Off: only linked or matched users sign in. */
    readonly autoCreate?: boolean;
    /**
     * Links a directory user to an existing NocoBase user with the same username or email on first sign-in. Off by
     * default: whoever controls that attribute in the directory takes over the local account.
     */
    readonly linkExistingBy?: readonly ('username' | 'email')[];
    /** Copies the directory's name onto the NocoBase user at every sign-in. */
    readonly syncName?: boolean;
    /** Copies the directory's email onto the NocoBase user at every sign-in, replacing its recovery address. */
    readonly syncEmail?: boolean;
    /** Permission sets given to users created by LDAP sign-in, besides the application's default. */
    readonly defaultPermissionSets?: readonly string[];
  };
  readonly groups?: {
    readonly mode?: LdapGroupMode;
    /** The attribute that lists a user's groups in `memberOf` mode. */
    readonly attribute?: string;
    /** Active Directory: includes groups of groups (`LDAP_MATCHING_RULE_IN_CHAIN`). */
    readonly nested?: boolean;
    /** Where groups are searched in `search` mode, or for nested groups; the user search base by default. */
    readonly searchBase?: string;
    /** The filter for a user's groups in `search` mode; it must use `{{dn}}` or `{{username}}`. */
    readonly searchFilter?: string;
    /**
     * Lets a mapping name a group by the value of its first RDN instead of its full DN. Every group of that name, in
     * any organizational unit, then matches. Off by default.
     */
    readonly matchByName?: boolean;
    /**
     * Permission sets each group's members hold. At every sign-in a user gets exactly the sets of their groups among
     * those listed here; sets not listed here are left alone.
     */
    readonly mappings?: readonly LdapGroupMapping[];
  };
}

/** Names of the method by locale (keys from `LDAP_LABEL_LOCALES`). */
export type LdapLabels = Readonly<Record<string, string>>;

/** The locales `labels` may name; each is published to the browser as `ldap.labels.<locale>`. */
export const LDAP_LABEL_LOCALES: readonly string[] = [
  'en-US',
  'zh-CN',
  'zh-TW',
  'ja-JP',
  'es-ES',
  'pt-BR',
  'fr-FR',
  'de-DE',
  'vi-VN',
  'id-ID',
  'ko-KR',
  'ru-RU',
];

/** Every setting with its default applied, as sign-in and the connection test read it. */
export interface LdapSettings {
  readonly enabled: boolean;
  readonly label?: string;
  readonly labels?: LdapLabels;
  readonly directoryType: LdapDirectoryType;
  readonly providerId: string;
  readonly urls: readonly string[];
  readonly startTls: boolean;
  readonly allowInsecureTransport: boolean;
  readonly tls: {
    readonly ca?: string;
    readonly rejectUnauthorized: boolean;
    readonly serverName?: string;
    readonly cert?: string;
    readonly key?: string;
    readonly passphrase?: string;
  };
  readonly connectTimeout: number;
  readonly timeout: number;
  readonly deadline: number;
  readonly bindDn?: string;
  readonly bindPassword?: string;
  readonly userSearch: {
    readonly base: string;
    readonly filter: string;
    readonly scope: 'sub' | 'one';
  };
  readonly userDnTemplate?: string;
  readonly attributes: {
    readonly id: LdapIdentifierAttribute;
    readonly username: string;
    readonly email: string;
    readonly name: string;
    readonly phone?: string;
  };
  readonly users: {
    readonly autoCreate: boolean;
    readonly linkExistingBy: readonly ('username' | 'email')[];
    readonly syncName: boolean;
    readonly syncEmail: boolean;
    readonly defaultPermissionSets: readonly string[];
  };
  readonly groups: {
    readonly mode: LdapGroupMode;
    readonly attribute: string;
    readonly nested: boolean;
    readonly searchBase?: string;
    readonly searchFilter: string;
    readonly matchByName: boolean;
    readonly mappings: readonly LdapGroupMapping[];
  };
}

/** The OID of Active Directory's transitive membership matching rule. */
export const LDAP_MATCHING_RULE_IN_CHAIN = '1.2.840.113556.1.4.1941';

interface DirectoryDefaults {
  readonly userFilter: string;
  readonly attributes: LdapSettings['attributes'];
  readonly groupMode: LdapGroupMode;
  readonly groupFilter: string;
}

function attributeDefaults(
  directoryType: LdapDirectoryType,
): LdapSettings['attributes'] {
  const { id, username, email, name } = ATTRIBUTE_DEFAULTS[directoryType];
  return { id, username, email, name, phone: 'telephoneNumber' };
}

/** What each directory type assumes when a setting is left out. */
export const DIRECTORY_DEFAULTS: Readonly<
  Record<LdapDirectoryType, DirectoryDefaults>
> = {
  activeDirectory: {
    userFilter: ATTRIBUTE_DEFAULTS.activeDirectory.userFilter,
    attributes: attributeDefaults('activeDirectory'),
    groupMode: 'memberOf',
    groupFilter: `(&(objectClass=group)(member={{dn}}))`,
  },
  openldap: {
    userFilter: ATTRIBUTE_DEFAULTS.openldap.userFilter,
    attributes: attributeDefaults('openldap'),
    groupMode: 'search',
    groupFilter: '(&(objectClass=groupOfNames)(member={{dn}}))',
  },
};

/** The default connection timeout, in milliseconds. */
export const DEFAULT_CONNECT_TIMEOUT = 5_000;
/** The default operation timeout, in milliseconds. */
export const DEFAULT_TIMEOUT = 10_000;
/** The default budget of one sign-in or connection test, in milliseconds. */
export const DEFAULT_DEADLINE = 20_000;
export const DEFAULT_PROVIDER_ID = 'ldap';
/** The id of the Better Auth plugin `ldap()` makes; an application's `auth.plugins` holds at most one. */
export const LDAP_PLUGIN_ID = 'ldap';
/** The most servers one configuration may list. */
export const MAX_SERVERS = 10;

/**
 * The `ldap` fields the browser may read: whether the sign-in page shows the method, its name there, and the kind of
 * directory, which picks the user name examples of the field.
 */
export const LDAP_PUBLIC_PATHS: readonly string[] = [
  'enabled',
  'label',
  'directoryType',
  // The browser receives only single values, so each locale of `labels` is published on its own.
  ...LDAP_LABEL_LOCALES.map((locale) => `labels.${locale}`),
];

/** The environment variables that set `ldap` fields. */
export const LDAP_ENVIRONMENT: Readonly<Record<string, EnvironmentMapping>> = {
  LDAP_ENABLED: envBoolean('enabled', {
    description: 'Turn LDAP / Active Directory sign-in on.',
    required: false,
  }),
  LDAP_DIRECTORY_TYPE: envString('directoryType', {
    description: 'activeDirectory (default) or openldap.',
    required: false,
  }),
  LDAP_URL: envStrings('url', ',', {
    description:
      'Comma-separated ldap:// or ldaps:// server URLs, tried in order.',
    required: false,
  }),
  LDAP_START_TLS: envBoolean('startTls', {
    description: 'Upgrade ldap:// connections with StartTLS.',
    required: false,
  }),
  LDAP_ALLOW_INSECURE_TRANSPORT: envBoolean('allowInsecureTransport', {
    description:
      'Accept unencrypted ldap:// servers and unverified certificates. Only for a test directory.',
    required: false,
  }),
  LDAP_TLS_CA: envString('tls.ca', {
    description: 'PEM CA certificates, or the path of a PEM file, to trust.',
    required: false,
  }),
  LDAP_TLS_CERT: envString('tls.cert', {
    description:
      'PEM client certificate, or the path of a PEM file, for a directory that demands one.',
    required: false,
  }),
  LDAP_TLS_KEY: envString('tls.key', {
    description:
      'PEM private key of the client certificate, or the path of a PEM file.',
    secret: true,
    required: false,
  }),
  LDAP_TLS_PASSPHRASE: envString('tls.passphrase', {
    description: 'Passphrase of an encrypted client certificate key.',
    secret: true,
    required: false,
  }),
  LDAP_TLS_REJECT_UNAUTHORIZED: envBoolean('tls.rejectUnauthorized', {
    description:
      'Refuse untrusted server certificates (default true). Turning it off needs LDAP_ALLOW_INSECURE_TRANSPORT.',
    required: false,
  }),
  LDAP_CONNECT_TIMEOUT: envInteger('connectTimeout', {
    description: 'Connection timeout in milliseconds (default 5000).',
    required: false,
  }),
  LDAP_TIMEOUT: envInteger('timeout', {
    description: 'Operation timeout in milliseconds (default 10000).',
    required: false,
  }),
  LDAP_BIND_DN: envString('bindDn', {
    description: 'DN of the service account that searches for users.',
    required: false,
  }),
  LDAP_BIND_PASSWORD: envString('bindPassword', {
    description: 'Password of the service account.',
    secret: true,
    required: false,
  }),
  LDAP_USER_SEARCH_BASE: envString('userSearch.base', {
    description: 'DN the user search starts at.',
    required: false,
  }),
  LDAP_USER_SEARCH_FILTER: envString('userSearch.filter', {
    description: 'User search filter; {{username}} is the typed name.',
    required: false,
  }),
  LDAP_AUTO_CREATE_USERS: envBoolean('users.autoCreate', {
    description:
      'Create a user on a directory user’s first sign-in (default true).',
    required: false,
  }),
};

const PROVIDER_ID = /^[a-z][a-z0-9-]{0,63}$/u;
const ATTRIBUTE = /^(?:[A-Za-z][A-Za-z0-9-]*|\d+(?:\.\d+)+)$/u;
const IDENTIFIERS: ReadonlyMap<string, LdapIdentifierAttribute> = new Map([
  ['objectguid', 'objectGUID'],
  ['entryuuid', 'entryUUID'],
]);

function asList(value: string | readonly string[] | undefined): string[] {
  if (value === undefined) return [];
  return (typeof value === 'string' ? value.split(',') : [...value])
    .map((item) => item.trim())
    .filter(Boolean);
}

function isLabelMap(
  value: unknown,
): value is Readonly<Record<string, unknown>> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  );
}

function validLabels(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isLabelMap(value)) return false;
  const entries = Object.entries(value);
  return (
    entries.length > 0 &&
    entries.every(
      ([locale, name]) =>
        LDAP_LABEL_LOCALES.includes(locale) &&
        typeof name === 'string' &&
        name.trim() !== '',
    )
  );
}

function resolveLabels(value: unknown): LdapLabels | undefined {
  if (!isLabelMap(value)) return undefined;
  const names = Object.fromEntries(
    Object.entries(value).flatMap(([locale, name]) => {
      const trimmed = typeof name === 'string' ? text(name) : undefined;
      return trimmed && LDAP_LABEL_LOCALES.includes(locale)
        ? [[locale, trimmed]]
        : [];
    }),
  );
  return Object.keys(names).length ? names : undefined;
}

function text(value: string | undefined): string | undefined {
  const trimmed = typeof value === 'string' ? value.trim() : undefined;
  return trimmed ? trimmed : undefined;
}

/** The supported identifier an `attributes.id` value names, or `undefined` for an unsupported one. */
export function identifierAttribute(
  value: string,
): LdapIdentifierAttribute | undefined {
  return IDENTIFIERS.get(value.trim().toLowerCase());
}

/** Applies the defaults of the directory type to every setting left out. Does not validate. */
export function resolveLdapSettings(config: LdapConfig = {}): LdapSettings {
  const directoryType: LdapDirectoryType =
    config.directoryType === 'openldap' ? 'openldap' : 'activeDirectory';
  const defaults = DIRECTORY_DEFAULTS[directoryType];
  const attributes = config.attributes ?? {};
  const groupMode = config.groups?.mode ?? defaults.groupMode;
  const label = text(config.label);
  const labels = resolveLabels(config.labels);
  const ca = text(config.tls?.ca);
  const serverName = text(config.tls?.serverName);
  const cert = text(config.tls?.cert);
  const key = text(config.tls?.key);
  // DNs keep an escaped trailing space, which is part of their last value.
  const bindDn = trimDn(config.bindDn);
  const userDnTemplate = trimDn(config.userDnTemplate);
  const phone =
    attributes.phone === undefined
      ? defaults.attributes.phone
      : text(attributes.phone);
  const searchBase = trimDn(config.groups?.searchBase);
  const id = text(attributes.id);
  return {
    enabled: config.enabled === true,
    ...(label ? { label } : {}),
    ...(labels ? { labels } : {}),
    directoryType,
    providerId: text(config.providerId) ?? DEFAULT_PROVIDER_ID,
    urls: asList(config.url),
    startTls: config.startTls === true,
    allowInsecureTransport: config.allowInsecureTransport === true,
    tls: {
      ...(ca ? { ca } : {}),
      rejectUnauthorized: config.tls?.rejectUnauthorized !== false,
      ...(serverName ? { serverName } : {}),
      ...(cert ? { cert } : {}),
      ...(key ? { key } : {}),
      ...(config.tls?.passphrase ? { passphrase: config.tls.passphrase } : {}),
    },
    connectTimeout: config.connectTimeout ?? DEFAULT_CONNECT_TIMEOUT,
    timeout: config.timeout ?? DEFAULT_TIMEOUT,
    deadline: config.deadline ?? DEFAULT_DEADLINE,
    ...(bindDn ? { bindDn } : {}),
    ...(config.bindPassword ? { bindPassword: config.bindPassword } : {}),
    userSearch: {
      base: trimDn(config.userSearch?.base) ?? '',
      filter: text(config.userSearch?.filter) ?? defaults.userFilter,
      scope: config.userSearch?.scope === 'one' ? 'one' : 'sub',
    },
    ...(userDnTemplate ? { userDnTemplate } : {}),
    attributes: {
      // An unsupported identifier is a configuration error; the default stands in until it is fixed.
      id: (id && identifierAttribute(id)) || defaults.attributes.id,
      username: text(attributes.username) ?? defaults.attributes.username,
      email: text(attributes.email) ?? defaults.attributes.email,
      name: text(attributes.name) ?? defaults.attributes.name,
      ...(phone ? { phone } : {}),
    },
    users: {
      autoCreate: config.users?.autoCreate !== false,
      linkExistingBy: [...new Set(config.users?.linkExistingBy ?? [])],
      syncName: config.users?.syncName !== false,
      syncEmail: config.users?.syncEmail === true,
      defaultPermissionSets: [
        ...new Set(config.users?.defaultPermissionSets ?? []),
      ],
    },
    groups: {
      mode: groupMode,
      attribute: text(config.groups?.attribute) ?? 'memberOf',
      nested: config.groups?.nested === true,
      ...(searchBase ? { searchBase } : {}),
      searchFilter: text(config.groups?.searchFilter) ?? defaults.groupFilter,
      matchByName: config.groups?.matchByName === true,
      // A DN is compared as written: its parser ignores the spaces around it, but keeps an escaped trailing one.
      mappings: (config.groups?.mappings ?? []).map((mapping) => ({
        group: mapping.group,
        permissionSets: [...new Set(mapping.permissionSets)],
      })),
    },
  };
}

/** The English text of every configuration issue, by code; the settings page shows a translation of the same text. */
export const LDAP_ISSUE_MESSAGES = {
  BOOLEAN: 'must be true or false.',
  TEXT: 'must be text.',
  ONE_OF: 'must be one of: {{values}}.',
  PROVIDER_ID:
    'must start with a lower-case letter and hold only lower-case letters, digits and hyphens (at most 64).',
  PROVIDER_ID_RESERVED:
    'is already the account provider id of another sign-in method ({{method}}), whose account links LDAP would share. Give LDAP an id of its own, such as ldap or ldap-corp.',
  NUMBER_RANGE: 'must be a whole number from {{min}} to {{max}}.',
  URL_LIST: 'must be a URL or a list of URLs.',
  URL_INVALID:
    'server {{index}} is not an ldap:// or ldaps:// URL made of a host and an optional port; it must hold no user name, password, path, query or fragment.',
  URL_TOO_MANY: 'lists more than {{max}} servers.',
  URL_INSECURE:
    'server {{index}} is unencrypted ldap:// without startTls, so passwords would cross the network in clear text. Use ldaps:// or startTls, or set allowInsecureTransport for a test directory.',
  STARTTLS_WITH_LDAPS:
    'applies to ldap:// URLs only; an ldaps:// URL is already encrypted.',
  CERTIFICATE_UNCHECKED:
    'is false, so anyone between the application and the directory can read passwords. Configure tls.ca instead, or set allowInsecureTransport for a test directory.',
  INSECURE_ALLOWED:
    'is on: passwords may cross the network unencrypted or reach an unverified server. Use it only with a test directory.',
  PLACEHOLDER_UNKNOWN:
    'uses the placeholder {{name}}; only {{allowed}} can be used.',
  PLACEHOLDER_MISSING:
    'must use {{placeholders}}, or every sign-in matches the same entries.',
  FILTER_SHAPE: 'must be one parenthesized LDAP filter.',
  ATTRIBUTE_NAME: 'must be an attribute name.',
  IDENTIFIER_UNSUPPORTED:
    'must be objectGUID or entryUUID; other attributes, the DN and binary ones such as objectSid among them, are not supported identifiers.',
  LINK_ATTRIBUTES: 'must be a list of username and email.',
  PERMISSION_SETS: 'must be a list of permission set keys.',
  MAPPINGS: 'must be a list of { group, permissionSets }.',
  MAPPING_NOT_DN:
    'entry {{index}} names a group by name; write the group’s full DN, or turn on groups.matchByName.',
  MAPPING_INVALID_DN: 'entry {{index}} is not a valid DN.',
  MATCH_BY_NAME:
    'is on: a mapping by name matches every group of that name, in any organizational unit. Prefer full DNs.',
  REQUIRED: 'is required while LDAP is enabled.',
  SEARCH_BASE_REQUIRED:
    'is required while LDAP is enabled, unless userDnTemplate is set.',
  BIND_PASSWORD_REQUIRED: 'is required with bindDn; set LDAP_BIND_PASSWORD.',
  NESTED_NEEDS_AD:
    'needs Active Directory; other directories have no transitive membership rule.',
  CA_UNREADABLE: 'is neither PEM text nor a readable file.',
  CLIENT_CERT_PAIR:
    'needs both tls.cert and tls.key: a client certificate is presented with its private key.',
  CLIENT_PASSPHRASE_WITHOUT_KEY: 'is set, but tls.key is not.',
  CLIENT_CERT_UNREADABLE:
    'is neither PEM text nor a readable file holding a certificate.',
  CLIENT_KEY_UNREADABLE:
    'is neither PEM text nor a readable file holding a private key, or its passphrase (tls.passphrase) is missing or wrong.',
  CLIENT_KEY_MISMATCH: 'is not the private key of the certificate in tls.cert.',
  PERMISSION_SET_MISSING:
    'names permission sets that do not exist: {{keys}}. Sign-ins of users who would get them are refused until they are created.',
  LABEL: 'must map locales ({{locales}}) to non-empty text.',
  AUTHORIZATION_MISSING:
    'needs the authorization plugin to assign permission sets; register it or remove the setting.',
  ENDPOINT_MISSING:
    'is true, but auth.plugins has no ldap(runtime) plugin. Add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
  ENDPOINT_DUPLICATE:
    'is true, but auth.plugins holds more than one ldap(runtime).',
  ENDPOINT_FOREIGN:
    'cannot apply: auth.plugins holds an ldap(runtime) that was not made with this application’s runtime. Create it in this application’s server/config/auth.ts as ldap(runtime), with the runtime defineAuthConfig({ defaults: (runtime) => … }) is given, and never share one instance between applications.',
  ENDPOINT_NOT_SERVED:
    'is true, but the authentication service serves no single ldap(runtime) endpoint made for this application. Add ldap(runtime) from @nocobase/app-plugin-auth-ldap/server to auth.plugins in server/config/auth.ts.',
} as const;

/** What a configuration issue is about, as a stable code the settings page translates. */
export type LdapIssueCode = keyof typeof LDAP_ISSUE_MESSAGES;

/** One problem with the `ldap` section. Never quotes a configured value, which may hold a credential. */
export interface LdapConfigIssue {
  readonly level: 'error' | 'warning';
  /** The setting, relative to the `ldap` section. */
  readonly path: string;
  readonly code: LdapIssueCode;
  readonly params: Readonly<Record<string, string | number>>;
  /** The English text, with the parameters filled in. */
  readonly message: string;
}

/** What validation can know about the application beyond the `ldap` section. */
export interface LdapConfigContext {
  /** The Better Auth plugins in `auth.plugins`, when the authentication section is known. */
  readonly authPlugins?: readonly unknown[];
  /** Whether the authorization plugin is there to assign permission sets, when known. */
  readonly authorizationAvailable?: boolean;
  /** The account provider ids other sign-in methods use, with the method, when the authentication section is known. */
  readonly providerIdsInUse?: ReadonlyMap<string, string>;
  /** `startTls` applies to the `ldap://` servers of a list that may name `ldaps://` ones too, as an authenticator's does. */
  readonly startTlsWhereNeeded?: boolean;
}

const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

/**
 * The account provider ids the other sign-in methods of an authentication section use, each with where it comes from:
 * `credential` (password sign-in), every social provider, every `genericOAuth()` provider, the `social` and `oidc`
 * entries of `auth.authenticators`, and the providers an SSO plugin declares in its options (`defaultSSO`). Providers an application only registers at run time, such as ones
 * kept in its database, are not in the configuration and so not here.
 */
export function otherProviderIds(auth: unknown): ReadonlyMap<string, string> {
  const ids = new Map<string, string>([['credential', 'emailAndPassword']]);
  if (!isObject(auth)) return ids;
  const authenticators: unknown = Reflect.get(auth, 'authenticators');
  if (isObject(authenticators))
    for (const [name, entry] of Object.entries(authenticators)) {
      if (!isObject(entry)) continue;
      const type: unknown = Reflect.get(entry, 'type');
      const id: unknown =
        type === 'oidc'
          ? name
          : type === 'social'
            ? Reflect.get(entry, 'provider')
            : undefined;
      if (typeof id === 'string' && id) ids.set(id, `authenticators.${name}`);
    }
  const social: unknown = Reflect.get(auth, 'socialProviders');
  if (isObject(social))
    // A configured provider reserves its id even while it is disabled, since its accounts keep their links. Better
    // Auth also takes a (sync or async) function that returns the configuration; it reserves the id too and is never
    // called here. Only an absent entry configures nothing.
    for (const [id, provider] of Object.entries(social))
      if (isObject(provider) || typeof provider === 'function')
        ids.set(id, `socialProviders.${id}`);
  const plugins: unknown = Reflect.get(auth, 'plugins');
  const declared = (list: unknown, method: string): void => {
    if (!Array.isArray(list)) return;
    for (const entry of list as unknown[]) {
      const id: unknown = isObject(entry)
        ? Reflect.get(entry, 'providerId')
        : undefined;
      if (typeof id === 'string' && id) ids.set(id, method);
    }
  };
  if (Array.isArray(plugins))
    for (const plugin of plugins as unknown[]) {
      if (!isObject(plugin)) continue;
      const options: unknown = Reflect.get(plugin, 'options');
      if (!isObject(options)) continue;
      const id: unknown = Reflect.get(plugin, 'id');
      if (id === 'generic-oauth')
        declared(Reflect.get(options, 'config'), 'genericOAuth()');
      else if (id === 'sso')
        declared(Reflect.get(options, 'defaultSSO'), 'sso()');
    }
  return ids;
}

/** One configuration issue with its English text. */
export function ldapConfigIssue(
  level: LdapConfigIssue['level'],
  path: string,
  code: LdapIssueCode,
  params: Readonly<Record<string, string | number>> = {},
): LdapConfigIssue {
  return issue(level, path, code, params);
}

function issue(
  level: LdapConfigIssue['level'],
  path: string,
  code: LdapIssueCode,
  params: Readonly<Record<string, string | number>> = {},
): LdapConfigIssue {
  const message = LDAP_ISSUE_MESSAGES[code].replace(
    /\{\{(\w+)\}\}/gu,
    (_match, name: string) => String(params[name] ?? ''),
  );
  return { level, path, code, params, message };
}

/** Marks the sign-in endpoint `ldap()` creates, so that a plugin that only borrows its id is not taken for it. */
export const LDAP_ENDPOINT_MARK: unique symbol = Symbol.for(
  '@nocobase/app-plugin-auth-ldap/sign-in-endpoint',
);

/** The mark of a plugin `ldap()` made: what returns the LDAP service its endpoint serves, if any. */
function endpointOwner(plugin: unknown): (() => unknown) | undefined {
  if (typeof plugin !== 'object' || plugin === null) return undefined;
  if (Reflect.get(plugin, 'id') !== LDAP_PLUGIN_ID) return undefined;
  const endpoints: unknown = Reflect.get(plugin, 'endpoints');
  const endpoint: unknown =
    typeof endpoints === 'object' && endpoints !== null
      ? Reflect.get(endpoints, 'signInLdap')
      : undefined;
  if (typeof endpoint !== 'function') return undefined;
  const owner: unknown = Reflect.get(endpoint, LDAP_ENDPOINT_MARK);
  return typeof owner === 'function' ? (owner as () => unknown) : undefined;
}

/** Whether a Better Auth plugin is one `ldap()` made: the id and the marked sign-in endpoint. */
export function isLdapPlugin(plugin: unknown): boolean {
  return endpointOwner(plugin) !== undefined;
}

/**
 * The LDAP service the endpoint of a plugin `ldap()` made serves: the one of the application whose runtime it was
 * given, or `undefined` for another plugin or a runtime without an application.
 */
export function ldapPluginService(plugin: unknown): unknown {
  return endpointOwner(plugin)?.();
}

/** How a list of Better Auth plugins installs LDAP sign-in: the plugins `ldap()` made, and all with its id. */
export function countLdapPlugins(plugins: readonly unknown[]): {
  readonly installed: number;
  readonly withId: number;
} {
  return {
    installed: plugins.filter(isLdapPlugin).length,
    withId: plugins.filter(
      (plugin) =>
        typeof plugin === 'object' &&
        plugin !== null &&
        Reflect.get(plugin, 'id') === LDAP_PLUGIN_ID,
    ).length,
  };
}

/** The problems with a configuration, errors first. No error means it is usable. */
export function ldapConfigIssues(
  config: LdapConfig,
  context: LdapConfigContext = {},
): readonly LdapConfigIssue[] {
  const issues: LdapConfigIssue[] = [];
  const error = (
    condition: boolean,
    path: string,
    code: LdapIssueCode,
    params?: Readonly<Record<string, string | number>>,
  ): void => {
    if (!condition) issues.push(issue('error', path, code, params));
  };
  const isBoolean = (value: unknown): boolean =>
    value === undefined || typeof value === 'boolean';
  const isText = (value: unknown): boolean =>
    value === undefined || typeof value === 'string';
  for (const field of [
    'enabled',
    'startTls',
    'allowInsecureTransport',
  ] as const)
    error(isBoolean(config[field]), field, 'BOOLEAN');
  error(
    isBoolean(config.tls?.rejectUnauthorized),
    'tls.rejectUnauthorized',
    'BOOLEAN',
  );
  error(
    config.directoryType === undefined ||
      config.directoryType === 'activeDirectory' ||
      config.directoryType === 'openldap',
    'directoryType',
    'ONE_OF',
    { values: 'activeDirectory, openldap' },
  );
  error(validLabels(config.labels), 'labels', 'LABEL', {
    locales: LDAP_LABEL_LOCALES.join(', '),
  });
  for (const field of [
    'label',
    'providerId',
    'bindDn',
    'bindPassword',
    'userDnTemplate',
  ] as const)
    error(isText(config[field]), field, 'TEXT');
  for (const field of [
    'ca',
    'serverName',
    'cert',
    'key',
    'passphrase',
  ] as const)
    error(isText(config.tls?.[field]), `tls.${field}`, 'TEXT');
  if (typeof config.providerId === 'string')
    error(
      PROVIDER_ID.test(config.providerId.trim()),
      'providerId',
      'PROVIDER_ID',
    );
  // Links are found by provider id and account id: an id another method also writes would mix their accounts.
  const providerId =
    typeof config.providerId === 'string' && config.providerId.trim()
      ? config.providerId.trim()
      : DEFAULT_PROVIDER_ID;
  const clash = context.providerIdsInUse?.get(providerId);
  if (clash !== undefined)
    issues.push(
      issue('error', 'providerId', 'PROVIDER_ID_RESERVED', { method: clash }),
    );
  const ranges = {
    connectTimeout: [100, 120_000],
    timeout: [100, 120_000],
    deadline: [1_000, 300_000],
  } as const;
  for (const [field, [min, max]] of Object.entries(ranges) as [
    keyof typeof ranges,
    readonly [number, number],
  ][]) {
    const value = config[field];
    error(
      value === undefined ||
        (Number.isInteger(value) && value >= min && value <= max),
      field,
      'NUMBER_RANGE',
      { min, max },
    );
  }
  const urlValue: unknown = config.url;
  const urlShape =
    urlValue === undefined ||
    typeof urlValue === 'string' ||
    (Array.isArray(urlValue) &&
      urlValue.every((item) => typeof item === 'string'));
  error(urlShape, 'url', 'URL_LIST');
  const urls = urlShape ? asList(urlValue) : [];
  error(urls.length <= MAX_SERVERS, 'url', 'URL_TOO_MANY', {
    max: MAX_SERVERS,
  });
  const endpoints = urls.map((url) => parseLdapUrl(url));
  endpoints.forEach((parsed, index) =>
    error('endpoint' in parsed, 'url', 'URL_INVALID', { index: index + 1 }),
  );
  if (config.startTls === true && !context.startTlsWhereNeeded)
    error(
      endpoints.every(
        (parsed) => !('endpoint' in parsed) || !parsed.endpoint.secure,
      ),
      'startTls',
      'STARTTLS_WITH_LDAPS',
    );
  error(
    config.userSearch?.scope === undefined ||
      config.userSearch.scope === 'sub' ||
      config.userSearch.scope === 'one',
    'userSearch.scope',
    'ONE_OF',
    { values: 'sub, one' },
  );
  // A blank template is the same as leaving it out.
  if (
    typeof config.userSearch?.filter === 'string' &&
    config.userSearch.filter.trim()
  ) {
    const filter = config.userSearch.filter;
    for (const name of unknownPlaceholders(filter, 'userFilter'))
      issues.push(
        issue('error', 'userSearch.filter', 'PLACEHOLDER_UNKNOWN', {
          name,
          allowed: '{{username}}',
        }),
      );
    error(
      usesPlaceholder(filter, ['username']),
      'userSearch.filter',
      'PLACEHOLDER_MISSING',
      { placeholders: '{{username}}' },
    );
    error(balancedFilter(filter), 'userSearch.filter', 'FILTER_SHAPE');
  }
  if (
    typeof config.userDnTemplate === 'string' &&
    config.userDnTemplate.trim()
  ) {
    for (const name of unknownPlaceholders(config.userDnTemplate, 'userDn'))
      issues.push(
        issue('error', 'userDnTemplate', 'PLACEHOLDER_UNKNOWN', {
          name,
          allowed: '{{username}}',
        }),
      );
    error(
      usesPlaceholder(config.userDnTemplate, ['username']),
      'userDnTemplate',
      'PLACEHOLDER_MISSING',
      { placeholders: '{{username}}' },
    );
  }
  if (
    typeof config.groups?.searchFilter === 'string' &&
    config.groups.searchFilter.trim()
  ) {
    const filter = config.groups.searchFilter;
    for (const name of unknownPlaceholders(filter, 'groupFilter'))
      issues.push(
        issue('error', 'groups.searchFilter', 'PLACEHOLDER_UNKNOWN', {
          name,
          allowed: '{{dn}}, {{username}}',
        }),
      );
    // A filter without the user in it returns the same groups for everybody, and grants their permission sets.
    error(
      usesPlaceholder(filter, ['dn', 'username']),
      'groups.searchFilter',
      'PLACEHOLDER_MISSING',
      { placeholders: '{{dn}} or {{username}}' },
    );
    error(balancedFilter(filter), 'groups.searchFilter', 'FILTER_SHAPE');
  }
  error(
    config.groups?.mode === undefined ||
      ['memberOf', 'search', 'none'].includes(config.groups.mode),
    'groups.mode',
    'ONE_OF',
    { values: 'memberOf, search, none' },
  );
  for (const [field, value] of Object.entries(config.attributes ?? {})) {
    const valid =
      value === undefined ||
      (typeof value === 'string' &&
        (value.trim() === '' || ATTRIBUTE.test(value.trim())));
    error(valid, `attributes.${field}`, 'ATTRIBUTE_NAME');
    if (field === 'id' && valid && typeof value === 'string' && value.trim())
      error(
        identifierAttribute(value) !== undefined,
        'attributes.id',
        'IDENTIFIER_UNSUPPORTED',
      );
  }
  const linkExistingBy: unknown = config.users?.linkExistingBy;
  error(
    linkExistingBy === undefined ||
      (Array.isArray(linkExistingBy) &&
        linkExistingBy.every(
          (item) => item === 'username' || item === 'email',
        )),
    'users.linkExistingBy',
    'LINK_ATTRIBUTES',
  );
  for (const field of ['autoCreate', 'syncName', 'syncEmail'] as const)
    error(isBoolean(config.users?.[field]), `users.${field}`, 'BOOLEAN');
  for (const field of ['nested', 'matchByName'] as const)
    error(isBoolean(config.groups?.[field]), `groups.${field}`, 'BOOLEAN');
  const sets: unknown = config.users?.defaultPermissionSets;
  error(
    sets === undefined ||
      (Array.isArray(sets) &&
        sets.every((item) => typeof item === 'string' && item.trim())),
    'users.defaultPermissionSets',
    'PERMISSION_SETS',
  );
  const mappings: unknown = config.groups?.mappings;
  const mappingsValid =
    mappings === undefined ||
    (Array.isArray(mappings) &&
      mappings.every(
        (mapping: unknown) =>
          typeof mapping === 'object' &&
          mapping !== null &&
          typeof Reflect.get(mapping, 'group') === 'string' &&
          String(Reflect.get(mapping, 'group')).trim() !== '' &&
          Array.isArray(Reflect.get(mapping, 'permissionSets')) &&
          (Reflect.get(mapping, 'permissionSets') as unknown[]).every(
            (key) => typeof key === 'string' && key.trim(),
          ),
      ));
  error(mappingsValid, 'groups.mappings', 'MAPPINGS');
  if (mappingsValid && Array.isArray(mappings))
    (mappings as readonly LdapGroupMapping[]).forEach((mapping, index) => {
      const group = mapping.group;
      if (group.includes('='))
        error(
          dnKey(group) !== undefined,
          'groups.mappings',
          'MAPPING_INVALID_DN',
          { index: index + 1 },
        );
      else
        error(
          config.groups?.matchByName === true,
          'groups.mappings',
          'MAPPING_NOT_DN',
          { index: index + 1 },
        );
    });
  if (
    issues.some((entry) => entry.level === 'error') ||
    config.enabled !== true
  )
    return issues;

  // Only an enabled directory needs a server, somewhere to find users, a secure transport and its endpoint.
  const settings = resolveLdapSettings(config);
  error(settings.urls.length > 0, 'url', 'REQUIRED');
  error(
    Boolean(settings.userDnTemplate) || Boolean(settings.userSearch.base),
    'userSearch.base',
    'SEARCH_BASE_REQUIRED',
  );
  error(
    !settings.bindDn || Boolean(settings.bindPassword),
    'bindPassword',
    'BIND_PASSWORD_REQUIRED',
  );
  if (!settings.allowInsecureTransport) {
    endpoints.forEach((parsed, index) =>
      error(
        !('endpoint' in parsed) || parsed.endpoint.secure || settings.startTls,
        'url',
        'URL_INSECURE',
        { index: index + 1 },
      ),
    );
    error(
      settings.tls.rejectUnauthorized,
      'tls.rejectUnauthorized',
      'CERTIFICATE_UNCHECKED',
    );
  }
  if (settings.groups.nested)
    error(
      settings.directoryType === 'activeDirectory',
      'groups.nested',
      'NESTED_NEEDS_AD',
    );
  if (settings.tls.ca && !settings.tls.ca.includes('-----BEGIN'))
    error(readableFile(settings.tls.ca), 'tls.ca', 'CA_UNREADABLE');
  for (const entry of clientCertificateIssues(settings.tls)) issues.push(entry);
  if (context.authorizationAvailable === false) {
    error(
      settings.users.defaultPermissionSets.length === 0,
      'users.defaultPermissionSets',
      'AUTHORIZATION_MISSING',
    );
    error(
      settings.groups.mappings.length === 0,
      'groups.mappings',
      'AUTHORIZATION_MISSING',
    );
  }
  if (context.authPlugins) {
    const count = countLdapPlugins(context.authPlugins);
    error(count.installed > 0, 'enabled', 'ENDPOINT_MISSING');
    error(count.withId <= 1, 'enabled', 'ENDPOINT_DUPLICATE');
  }
  if (settings.allowInsecureTransport)
    issues.push(issue('warning', 'allowInsecureTransport', 'INSECURE_ALLOWED'));
  if (settings.groups.matchByName && settings.groups.mappings.length)
    issues.push(issue('warning', 'groups.matchByName', 'MATCH_BY_NAME'));
  return issues;
}

/** Whether a text is a user search filter sign-in can use: one parenthesized filter naming what was typed. */
export function isUserFilter(filter: string): boolean {
  return (
    balancedFilter(filter) &&
    usesPlaceholder(filter, ['username']) &&
    unknownPlaceholders(filter, 'userFilter').length === 0
  );
}

/** Whether a text is one search filter in parentheses, as far as its parentheses tell. */
export function balancedFilter(filter: string): boolean {
  const trimmed = filter.trim();
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) return false;
  let depth = 0;
  for (let index = 0; index < trimmed.length; index += 1) {
    const character = trimmed[index];
    if (character === '\\') {
      index += 1;
      continue;
    }
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (depth < 0) return false;
    if (depth === 0 && index !== trimmed.length - 1) return false;
  }
  return depth === 0;
}

function readableFile(file: string): boolean {
  try {
    readFileSync(path.resolve(file));
    return true;
  } catch {
    return false;
  }
}

/** The CA certificates to trust: the PEM text configured, or the content of the file it names. */
export function readCertificateAuthority(
  value: string | undefined,
): string | undefined {
  return readPem(value);
}

/** PEM text as configured, or the content of the file a value that holds no PEM names. */
export function readPem(value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (value.includes('-----BEGIN')) return value;
  return readFileSync(path.resolve(value), 'utf8');
}

/**
 * The checks of the `ldap` section only the running application can make, such as whether the authorization plugin is
 * there to assign permission sets. The LDAP service provides them; startup runs them, and the configuration validator
 * runs them for every reload once the application has started.
 */
export interface LdapApplicationChecks {
  applicationIssues(config: LdapConfig): readonly LdapConfigIssue[];
}

function applicationChecks(
  service: unknown,
): LdapApplicationChecks | undefined {
  return typeof service === 'object' &&
    service !== null &&
    typeof Reflect.get(service, 'applicationIssues') === 'function'
    ? (service as LdapApplicationChecks)
    : undefined;
}

/** The client certificate a TLS connection presents, read from `tls.cert`, `tls.key` and `tls.passphrase`. */
export interface LdapClientCertificate {
  readonly cert: string;
  readonly key: string;
  readonly passphrase?: string;
}

/** The configured client certificate with its key, read; `undefined` without one. Throws when a file cannot be read. */
export function readClientCertificate(
  tls: LdapSettings['tls'],
): LdapClientCertificate | undefined {
  if (!tls.cert || !tls.key) return undefined;
  const material = {
    cert: readPem(tls.cert)!,
    key: readPem(tls.key)!,
    ...(tls.passphrase ? { passphrase: tls.passphrase } : {}),
  };
  const problem = clientCertificateProblem(material);
  if (problem) throw new ClientCertificateError(problem.path, problem.code);
  return material;
}

/** Client certificate material that cannot be used; never carries the material itself. */
export class ClientCertificateError extends Error {
  public constructor(
    public readonly path: 'tls.cert' | 'tls.key',
    public readonly code: LdapIssueCode,
  ) {
    super(`ldap.${path} ${LDAP_ISSUE_MESSAGES[code]}`);
    this.name = 'ClientCertificateError';
  }
}

const PEM_BLOCK = /-----BEGIN ([A-Z0-9 ]+)-----\r?\n[\s\S]*?-----END \1-----/gu;

/**
 * What is wrong with client certificate material, read: every certificate block must parse, the key must read (with the
 * passphrase), be the first certificate's own, and the whole must make a TLS context, which is what connections use.
 */
function clientCertificateProblem(
  material: LdapClientCertificate,
):
  | { readonly path: 'tls.cert' | 'tls.key'; readonly code: LdapIssueCode }
  | undefined {
  const blocks = [...material.cert.matchAll(PEM_BLOCK)];
  // Everything in the file must be a certificate: no other block, and nothing left over that only looks like one.
  if (
    blocks.length === 0 ||
    blocks.some((block) => block[1] !== 'CERTIFICATE') ||
    material.cert.replace(PEM_BLOCK, '').includes('-----')
  )
    return { path: 'tls.cert', code: 'CLIENT_CERT_UNREADABLE' };
  let certificates: X509Certificate[];
  try {
    certificates = blocks.map((block) => new X509Certificate(block[0]));
  } catch {
    return { path: 'tls.cert', code: 'CLIENT_CERT_UNREADABLE' };
  }
  let key: ReturnType<typeof createPrivateKey>;
  try {
    if (!material.key.includes('-----BEGIN')) throw new Error('no key');
    key = createPrivateKey({
      key: material.key,
      ...(material.passphrase ? { passphrase: material.passphrase } : {}),
    });
  } catch {
    return { path: 'tls.key', code: 'CLIENT_KEY_UNREADABLE' };
  }
  if (!certificates[0].checkPrivateKey(key))
    return { path: 'tls.key', code: 'CLIENT_KEY_MISMATCH' };
  try {
    createSecureContext({
      cert: material.cert,
      key: material.key,
      ...(material.passphrase ? { passphrase: material.passphrase } : {}),
    });
  } catch {
    return { path: 'tls.cert', code: 'CLIENT_CERT_UNREADABLE' };
  }
  return undefined;
}

/**
 * The problems of a client certificate: `tls.cert` and `tls.key` set together, each PEM text or a readable file, the
 * key readable with `tls.passphrase`, and the key the certificate's own. Never quotes the key or the passphrase.
 */
function clientCertificateIssues(tls: LdapSettings['tls']): LdapConfigIssue[] {
  if (!tls.cert && !tls.key)
    return tls.passphrase
      ? [issue('error', 'tls.passphrase', 'CLIENT_PASSPHRASE_WITHOUT_KEY')]
      : [];
  if (!tls.cert || !tls.key)
    return [
      issue('error', tls.cert ? 'tls.key' : 'tls.cert', 'CLIENT_CERT_PAIR'),
    ];
  let cert: string;
  try {
    cert = readPem(tls.cert)!;
  } catch {
    return [issue('error', 'tls.cert', 'CLIENT_CERT_UNREADABLE')];
  }
  let key: string;
  try {
    key = readPem(tls.key)!;
  } catch {
    return [issue('error', 'tls.key', 'CLIENT_KEY_UNREADABLE')];
  }
  const problem = clientCertificateProblem({
    cert,
    key,
    ...(tls.passphrase ? { passphrase: tls.passphrase } : {}),
  });
  return problem ? [issue('error', problem.path, problem.code)] : [];
}

/** Reports the issues of a configuration to a validation context. */
export function reportLdapConfigIssues(
  config: LdapConfig | undefined,
  context: Parameters<ConfigValidator<LdapConfig>>[1],
  known: LdapConfigContext = {},
): void {
  for (const entry of ldapConfigIssues(config ?? {}, known)) {
    if (entry.level === 'error') context.error(entry.path, entry.message);
    else context.warning(entry.path, entry.message);
  }
}

/** The rules the `ldap` section is held to; reads `auth.plugins` to check that the sign-in endpoint is installed. */
export const validateLdapConfig: ConfigValidator<LdapConfig> = (
  config,
  context,
) => {
  const auth: unknown = context.get?.('auth');
  const plugins: unknown =
    typeof auth === 'object' && auth !== null
      ? Reflect.get(auth, 'plugins')
      : undefined;
  // An authentication section without `plugins` installs no ldap() either.
  const authPlugins = Array.isArray(plugins) ? (plugins as unknown[]) : [];
  reportLdapConfigIssues(config, context, {
    ...(typeof auth === 'object' && auth !== null
      ? { authPlugins, providerIdsInUse: otherProviderIds(auth) }
      : {}),
  });
  // The running application's own checks, reached through the LDAP service its ldap(runtime) serves: what startup
  // refuses, a reload refuses too. Before the application has started, and in `config check`, there is none.
  const services = new Set(
    authPlugins
      .map((plugin) => applicationChecks(ldapPluginService(plugin)))
      .filter((service) => service !== undefined),
  );
  for (const service of services)
    for (const entry of service.applicationIssues(config ?? {})) {
      if (entry.level === 'error') context.error(entry.path, entry.message);
      else context.warning(entry.path, entry.message);
    }
};

/**
 * Declares the `ldap` configuration section with its environment variables, validation and public fields. Register it
 * in the application's `server/config/index.ts` beside the other sections, as `ldap: defineLdapConfig()`. Its settings
 * apply on a configuration reload without a restart: sign-in reads them on every request.
 */
export function defineLdapConfig(
  defaults: LdapConfig = {},
): AppConfigFactory<LdapConfig> {
  return defineAppConfig<LdapConfig>({
    defaults,
    validate: validateLdapConfig,
    public: [...LDAP_PUBLIC_PATHS],
    env: LDAP_ENVIRONMENT,
    apply: 'live',
    liveMode: 'subscribe',
    secret: ['bindPassword', 'tls.key', 'tls.passphrase'],
  });
}
