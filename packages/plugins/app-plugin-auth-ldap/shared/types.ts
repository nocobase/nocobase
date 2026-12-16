/** A problem with the `ldap` configuration, by path below `ldap`, as a code the settings page translates. */
export interface LdapSettingsIssue {
  readonly level: 'error' | 'warning';
  readonly path: string;
  readonly code: string;
  /** Safe values the translated text is filled with: indexes, limits, placeholder names. */
  readonly params: Readonly<Record<string, string | number>>;
  /** The English text. */
  readonly message: string;
}

/** The LDAP settings an administrator reads, without the bind password. Shared by the route and the settings page. */
export interface LdapSettingsView {
  readonly enabled: boolean;
  /** Whether the application's `auth.plugins` holds `ldap()`, so the sign-in endpoint is served. */
  readonly endpointInstalled: boolean;
  readonly label: string | null;
  /** The method's name by locale. */
  readonly labels: Readonly<Record<string, string>> | null;
  readonly directoryType: 'activeDirectory' | 'openldap';
  readonly providerId: string;
  /** The servers as scheme, host and port only; an invalid URL shows as a numbered placeholder, never as written. */
  readonly urls: readonly string[];
  readonly startTls: boolean;
  readonly allowInsecureTransport: boolean;
  readonly tls: {
    /** Whether CA certificates are configured; never their content or path. */
    readonly caConfigured: boolean;
    /** Whether a client certificate and its key are configured; never the key, its passphrase or their paths. */
    readonly clientCertificateConfigured: boolean;
    readonly rejectUnauthorized: boolean;
    readonly serverName: string | null;
  };
  readonly connectTimeout: number;
  readonly timeout: number;
  readonly deadline: number;
  readonly bindDn: string | null;
  /** Whether a bind password is set; the password itself is never returned. */
  readonly bindPasswordConfigured: boolean;
  readonly userSearch: {
    readonly base: string;
    readonly filter: string;
    readonly scope: 'sub' | 'one';
  };
  readonly userDnTemplate: string | null;
  readonly attributes: {
    readonly id: 'objectGUID' | 'entryUUID';
    readonly username: string;
    readonly email: string;
    readonly name: string;
    readonly phone: string | null;
  };
  readonly users: {
    readonly autoCreate: boolean;
    readonly linkExistingBy: readonly ('username' | 'email')[];
    readonly syncName: boolean;
    readonly syncEmail: boolean;
    readonly defaultPermissionSets: readonly string[];
  };
  readonly groups: {
    readonly mode: 'memberOf' | 'search' | 'none';
    readonly attribute: string;
    readonly nested: boolean;
    readonly searchBase: string | null;
    readonly searchFilter: string;
    readonly matchByName: boolean;
    readonly mappings: readonly {
      readonly group: string;
      readonly permissionSets: readonly string[];
    }[];
  };
  /** Every permission set the configuration names, with its title when the authorization plugin knows it. */
  readonly permissionSets: readonly {
    readonly key: string;
    readonly title:
      string | { readonly key: string; readonly ns: string } | null;
    readonly exists: boolean;
  }[];
  /** Configuration problems to fix, errors and warnings. */
  readonly issues: readonly LdapSettingsIssue[];
}

export type LdapTestStage =
  'config' | 'dns' | 'connect' | 'tls' | 'bind' | 'search' | 'groups';

/** One step of the connection test. */
export interface LdapConnectionTestStage {
  readonly stage: LdapTestStage;
  readonly status: 'ok' | 'failed' | 'skipped';
  /** The outcome as a code the settings page translates; for the `config` stage, a configuration issue code. */
  readonly code: string;
  /** Safe values the translated text is filled with; for the `config` stage, `path` names the setting. */
  readonly params: Readonly<Record<string, string | number>>;
  /** The English text. */
  readonly message: string;
}

/** The result of `POST /api/authLdap/connection/test`. */
export interface LdapConnectionTestResult {
  readonly ok: boolean;
  /** The sanitized URL of the server the test reached, when it reached one. */
  readonly url: string | null;
  readonly stages: readonly LdapConnectionTestStage[];
  /** With a user name: the user's groups and the permission sets each would give; `null` when they were not read. */
  readonly groups:
    | readonly {
        readonly dn: string;
        readonly permissionSets: readonly string[];
      }[]
    | null;
}
