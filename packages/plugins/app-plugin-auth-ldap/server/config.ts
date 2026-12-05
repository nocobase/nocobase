import { readFileSync } from 'node:fs';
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

import { unknownPlaceholders } from './directory/escape.js';

/** The kind of directory, which picks the defaults for every setting left out. */
export type LdapDirectoryType = 'activeDirectory' | 'openldap';

/** Where a user's groups come from. */
export type LdapGroupMode = 'memberOf' | 'search' | 'none';

/** One group and the permission sets its members hold. */
export interface LdapGroupMapping {
  /** The group's DN, or its name (the value of its first RDN, such as `CN=Sales,...` → `Sales`). */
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
  /** The name of the method on the sign-in page, such as `Company account`. */
  readonly label?: string;
  readonly directoryType?: LdapDirectoryType;
  /** The `account.providerId` that links users to this directory. Change it only before the first sign-in. */
  readonly providerId?: string;
  /** One or more `ldap://` or `ldaps://` URLs, tried in order until one connects. */
  readonly url?: string | readonly string[];
  /** Upgrades an `ldap://` connection with StartTLS before anything is sent. */
  readonly startTls?: boolean;
  readonly tls?: {
    /** PEM text of the CA certificates to trust, or the path of a PEM file. The system CAs are used without it. */
    readonly ca?: string;
    /** Refuses a server certificate the CAs do not vouch for. Turn it off only to diagnose. */
    readonly rejectUnauthorized?: boolean;
    /** The host name to check the certificate against when the URL names the server another way, such as by IP. */
    readonly serverName?: string;
  };
  /** Milliseconds to wait for the TCP and TLS connection. */
  readonly connectTimeout?: number;
  /** Milliseconds to wait for each LDAP operation. */
  readonly timeout?: number;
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
    /** The stable identifier users are linked by: `objectGUID`, `entryUUID`, or `dn`. */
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
    /** Copies the mapped name and email onto the NocoBase user at every sign-in. */
    readonly updateOnSignIn?: boolean;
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
    /** The filter for a user's groups in `search` mode; `{{dn}}` is the user's DN, `{{username}}` the typed name. */
    readonly searchFilter?: string;
    /**
     * Permission sets each group's members hold. At every sign-in a user gets exactly the sets of their groups among
     * those listed here; sets not listed here are left alone.
     */
    readonly mappings?: readonly LdapGroupMapping[];
  };
}

/** Every setting with its default applied, as sign-in and the connection test read it. */
export interface LdapSettings {
  readonly enabled: boolean;
  readonly label?: string;
  readonly directoryType: LdapDirectoryType;
  readonly providerId: string;
  readonly urls: readonly string[];
  readonly startTls: boolean;
  readonly tls: {
    readonly ca?: string;
    readonly rejectUnauthorized: boolean;
    readonly serverName?: string;
  };
  readonly connectTimeout: number;
  readonly timeout: number;
  readonly bindDn?: string;
  readonly bindPassword?: string;
  readonly userSearch: {
    readonly base: string;
    readonly filter: string;
    readonly scope: 'sub' | 'one';
  };
  readonly userDnTemplate?: string;
  readonly attributes: {
    readonly id: string;
    readonly username: string;
    readonly email: string;
    readonly name: string;
    readonly phone?: string;
  };
  readonly users: {
    readonly autoCreate: boolean;
    readonly linkExistingBy: readonly ('username' | 'email')[];
    readonly updateOnSignIn: boolean;
    readonly defaultPermissionSets: readonly string[];
  };
  readonly groups: {
    readonly mode: LdapGroupMode;
    readonly attribute: string;
    readonly nested: boolean;
    readonly searchBase?: string;
    readonly searchFilter: string;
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

/** What each directory type assumes when a setting is left out. */
export const DIRECTORY_DEFAULTS: Readonly<
  Record<LdapDirectoryType, DirectoryDefaults>
> = {
  activeDirectory: {
    // Person accounts only (not computers), by pre-Windows 2000 name or by user principal name (user@domain).
    userFilter:
      '(&(objectCategory=person)(objectClass=user)(|(sAMAccountName={{username}})(userPrincipalName={{username}})))',
    attributes: {
      id: 'objectGUID',
      username: 'sAMAccountName',
      email: 'mail',
      name: 'displayName',
      phone: 'telephoneNumber',
    },
    groupMode: 'memberOf',
    groupFilter: `(&(objectClass=group)(member={{dn}}))`,
  },
  openldap: {
    userFilter: '(&(objectClass=inetOrgPerson)(uid={{username}}))',
    attributes: {
      id: 'entryUUID',
      username: 'uid',
      email: 'mail',
      name: 'cn',
      phone: 'telephoneNumber',
    },
    groupMode: 'search',
    groupFilter: '(&(objectClass=groupOfNames)(member={{dn}}))',
  },
};

/** The default connection timeout, in milliseconds. */
export const DEFAULT_CONNECT_TIMEOUT = 5_000;
/** The default operation timeout, in milliseconds. */
export const DEFAULT_TIMEOUT = 10_000;
export const DEFAULT_PROVIDER_ID = 'ldap';

/** The `ldap` fields the browser may read: whether the sign-in page shows the method, and its name there. */
export const LDAP_PUBLIC_PATHS: readonly string[] = ['enabled', 'label'];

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
  LDAP_TLS_CA: envString('tls.ca', {
    description: 'PEM CA certificates, or the path of a PEM file, to trust.',
    required: false,
  }),
  LDAP_TLS_REJECT_UNAUTHORIZED: envBoolean('tls.rejectUnauthorized', {
    description:
      'Refuse untrusted server certificates (default true). Set false only to diagnose.',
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

const URL_PATTERN = /^ldaps?:\/\/[^\s/?#]+(?::\d{1,5})?\/?$/iu;
const PROVIDER_ID = /^[a-z][a-z0-9-]{0,63}$/u;
const ATTRIBUTE = /^(?:[A-Za-z][A-Za-z0-9-]*|\d+(?:\.\d+)+)$/u;

function asList(value: string | readonly string[] | undefined): string[] {
  if (value === undefined) return [];
  return (typeof value === 'string' ? value.split(',') : [...value])
    .map((item) => item.trim())
    .filter(Boolean);
}

function text(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/** Applies the defaults of the directory type to every setting left out. Does not validate. */
export function resolveLdapSettings(config: LdapConfig = {}): LdapSettings {
  const directoryType: LdapDirectoryType =
    config.directoryType === 'openldap' ? 'openldap' : 'activeDirectory';
  const defaults = DIRECTORY_DEFAULTS[directoryType];
  const attributes = config.attributes ?? {};
  const groupMode = config.groups?.mode ?? defaults.groupMode;
  const label = text(config.label);
  const ca = text(config.tls?.ca);
  const serverName = text(config.tls?.serverName);
  const bindDn = text(config.bindDn);
  const userDnTemplate = text(config.userDnTemplate);
  const phone =
    attributes.phone === undefined
      ? defaults.attributes.phone
      : text(attributes.phone);
  const searchBase = text(config.groups?.searchBase);
  return {
    enabled: config.enabled === true,
    ...(label ? { label } : {}),
    directoryType,
    providerId: text(config.providerId) ?? DEFAULT_PROVIDER_ID,
    urls: asList(config.url),
    startTls: config.startTls === true,
    tls: {
      ...(ca ? { ca } : {}),
      rejectUnauthorized: config.tls?.rejectUnauthorized !== false,
      ...(serverName ? { serverName } : {}),
    },
    connectTimeout: config.connectTimeout ?? DEFAULT_CONNECT_TIMEOUT,
    timeout: config.timeout ?? DEFAULT_TIMEOUT,
    ...(bindDn ? { bindDn } : {}),
    ...(config.bindPassword ? { bindPassword: config.bindPassword } : {}),
    userSearch: {
      base: text(config.userSearch?.base) ?? '',
      filter: text(config.userSearch?.filter) ?? defaults.userFilter,
      scope: config.userSearch?.scope === 'one' ? 'one' : 'sub',
    },
    ...(userDnTemplate ? { userDnTemplate } : {}),
    attributes: {
      id: text(attributes.id) ?? defaults.attributes.id,
      username: text(attributes.username) ?? defaults.attributes.username,
      email: text(attributes.email) ?? defaults.attributes.email,
      name: text(attributes.name) ?? defaults.attributes.name,
      ...(phone ? { phone } : {}),
    },
    users: {
      autoCreate: config.users?.autoCreate !== false,
      linkExistingBy: [...new Set(config.users?.linkExistingBy ?? [])],
      updateOnSignIn: config.users?.updateOnSignIn !== false,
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
      mappings: (config.groups?.mappings ?? []).map((mapping) => ({
        group: mapping.group.trim(),
        permissionSets: [...new Set(mapping.permissionSets)],
      })),
    },
  };
}

/** The problems with a configuration, as `[path, message]` pairs relative to the section. Empty when it is usable. */
export function ldapConfigIssues(
  config: LdapConfig,
): readonly (readonly [string, string])[] {
  const issues: [string, string][] = [];
  const check = (condition: boolean, path: string, message: string): void => {
    if (!condition) issues.push([path, message]);
  };
  const isBoolean = (value: unknown): boolean =>
    value === undefined || typeof value === 'boolean';
  const isText = (value: unknown): boolean =>
    value === undefined || typeof value === 'string';
  for (const field of ['enabled', 'startTls'] as const)
    check(isBoolean(config[field]), field, 'must be true or false.');
  check(
    isBoolean(config.tls?.rejectUnauthorized),
    'tls.rejectUnauthorized',
    'must be true or false.',
  );
  check(
    config.directoryType === undefined ||
      config.directoryType === 'activeDirectory' ||
      config.directoryType === 'openldap',
    'directoryType',
    'must be activeDirectory or openldap.',
  );
  for (const field of [
    'label',
    'providerId',
    'bindDn',
    'bindPassword',
    'userDnTemplate',
  ] as const)
    check(isText(config[field]), field, 'must be a string.');
  if (typeof config.providerId === 'string')
    check(
      PROVIDER_ID.test(config.providerId.trim()),
      'providerId',
      'must start with a lower-case letter and hold only lower-case letters, digits and hyphens (at most 64).',
    );
  for (const field of ['connectTimeout', 'timeout'] as const) {
    const value = config[field];
    check(
      value === undefined ||
        (Number.isInteger(value) && value >= 100 && value <= 120_000),
      field,
      'must be a whole number of milliseconds from 100 to 120000.',
    );
  }
  const urlValue: unknown = config.url;
  check(
    urlValue === undefined ||
      typeof urlValue === 'string' ||
      (Array.isArray(urlValue) &&
        urlValue.every((item) => typeof item === 'string')),
    'url',
    'must be a URL or a list of URLs.',
  );
  const urls =
    typeof urlValue === 'string' || Array.isArray(urlValue)
      ? asList(urlValue as string | string[])
      : [];
  for (const url of urls)
    check(
      URL_PATTERN.test(url),
      'url',
      `${JSON.stringify(url)} is not an ldap:// or ldaps:// URL with a host and an optional port.`,
    );
  if (config.startTls === true)
    check(
      urls.every((url) => url.toLowerCase().startsWith('ldap://')),
      'startTls',
      'applies to ldap:// URLs only; an ldaps:// URL is already encrypted.',
    );
  check(
    config.userSearch?.scope === undefined ||
      config.userSearch.scope === 'sub' ||
      config.userSearch.scope === 'one',
    'userSearch.scope',
    'must be sub or one.',
  );
  // A blank template is the same as leaving it out.
  if (
    typeof config.userSearch?.filter === 'string' &&
    config.userSearch.filter.trim()
  ) {
    const filter = config.userSearch.filter;
    for (const name of unknownPlaceholders(filter, 'userFilter'))
      issues.push([
        'userSearch.filter',
        `uses {{${name}}}; only {{username}} is available.`,
      ]);
    check(
      /\{\{\s*username\s*\}\}/u.test(filter),
      'userSearch.filter',
      'must contain {{username}}, or every sign-in matches the same entries.',
    );
    check(
      balancedFilter(filter),
      'userSearch.filter',
      'must be one parenthesized LDAP filter.',
    );
  }
  if (
    typeof config.userDnTemplate === 'string' &&
    config.userDnTemplate.trim()
  ) {
    for (const name of unknownPlaceholders(config.userDnTemplate, 'userDn'))
      issues.push([
        'userDnTemplate',
        `uses {{${name}}}; only {{username}} is available.`,
      ]);
    check(
      /\{\{\s*username\s*\}\}/u.test(config.userDnTemplate),
      'userDnTemplate',
      'must contain {{username}}.',
    );
  }
  if (
    typeof config.groups?.searchFilter === 'string' &&
    config.groups.searchFilter.trim()
  )
    for (const name of unknownPlaceholders(
      config.groups.searchFilter,
      'groupFilter',
    ))
      issues.push([
        'groups.searchFilter',
        `uses {{${name}}}; only {{dn}} and {{username}} are available.`,
      ]);
  check(
    config.groups?.mode === undefined ||
      ['memberOf', 'search', 'none'].includes(config.groups.mode),
    'groups.mode',
    'must be memberOf, search or none.',
  );
  for (const [field, value] of Object.entries(config.attributes ?? {}))
    check(
      value === undefined ||
        (typeof value === 'string' &&
          (value.trim() === '' || ATTRIBUTE.test(value.trim()))),
      `attributes.${field}`,
      'must be an attribute name.',
    );
  const linkExistingBy: unknown = config.users?.linkExistingBy;
  check(
    linkExistingBy === undefined ||
      (Array.isArray(linkExistingBy) &&
        linkExistingBy.every(
          (item) => item === 'username' || item === 'email',
        )),
    'users.linkExistingBy',
    'must be a list of username and email.',
  );
  check(
    isBoolean(config.users?.autoCreate),
    'users.autoCreate',
    'must be true or false.',
  );
  check(
    isBoolean(config.users?.updateOnSignIn),
    'users.updateOnSignIn',
    'must be true or false.',
  );
  check(
    isBoolean(config.groups?.nested),
    'groups.nested',
    'must be true or false.',
  );
  const sets: unknown = config.users?.defaultPermissionSets;
  check(
    sets === undefined ||
      (Array.isArray(sets) &&
        sets.every((item) => typeof item === 'string' && item.trim())),
    'users.defaultPermissionSets',
    'must be a list of permission set keys.',
  );
  const mappings: unknown = config.groups?.mappings;
  check(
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
        )),
    'groups.mappings',
    'must be a list of { group, permissionSets }.',
  );
  if (issues.length || config.enabled !== true) return issues;

  // Only an enabled directory needs a server and somewhere to find users.
  const settings = resolveLdapSettings(config);
  check(settings.urls.length > 0, 'url', 'is required while LDAP is enabled.');
  check(
    Boolean(settings.userDnTemplate) || Boolean(settings.userSearch.base),
    'userSearch.base',
    'is required while LDAP is enabled, unless userDnTemplate is set.',
  );
  check(
    !settings.bindDn || Boolean(settings.bindPassword),
    'bindPassword',
    'is required with bindDn; set LDAP_BIND_PASSWORD.',
  );
  if (settings.groups.nested)
    check(
      settings.directoryType === 'activeDirectory',
      'groups.nested',
      'needs Active Directory; other directories have no transitive membership rule.',
    );
  if (settings.tls.ca && !settings.tls.ca.includes('-----BEGIN'))
    check(
      readableFile(settings.tls.ca),
      'tls.ca',
      'is neither PEM text nor a readable file.',
    );
  return issues;
}

function balancedFilter(filter: string): boolean {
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
  if (!value) return undefined;
  if (value.includes('-----BEGIN')) return value;
  return readFileSync(path.resolve(value), 'utf8');
}

/** The rules the `ldap` section is held to. */
export const validateLdapConfig: ConfigValidator<LdapConfig> = (
  config,
  context,
) => {
  for (const [field, message] of ldapConfigIssues(config ?? {}))
    context.error(field, message);
  if (config?.tls?.rejectUnauthorized === false && config.enabled === true)
    context.warning(
      'tls.rejectUnauthorized',
      'is false: the server certificate is not checked, so anyone between the application and the directory can read passwords. Configure tls.ca instead.',
    );
  if (
    config?.enabled === true &&
    asList(config.url).some((url) => url.toLowerCase().startsWith('ldap://')) &&
    config.startTls !== true
  )
    context.warning(
      'url',
      'is an unencrypted ldap:// URL without startTls: passwords cross the network in clear text. Use ldaps:// or startTls.',
    );
};

/**
 * Declares the `ldap` configuration section with its environment variables, validation and public fields. Register it
 * in the application's `server/config/index.ts` beside the other sections, as `ldap: defineLdapConfig()`.
 */
export function defineLdapConfig(
  defaults: LdapConfig = {},
): AppConfigFactory<LdapConfig> {
  return defineAppConfig<LdapConfig>({
    defaults,
    validate: validateLdapConfig,
    public: [...LDAP_PUBLIC_PATHS],
    env: LDAP_ENVIRONMENT,
  });
}
