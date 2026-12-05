/** The LDAP settings an administrator reads, without the bind password. Shared by the route and the settings page. */
export interface LdapSettingsView {
  readonly enabled: boolean;
  readonly label: string | null;
  readonly directoryType: 'activeDirectory' | 'openldap';
  readonly providerId: string;
  readonly urls: readonly string[];
  readonly startTls: boolean;
  readonly tls: {
    /** Whether CA certificates are configured; never their content or path. */
    readonly caConfigured: boolean;
    readonly rejectUnauthorized: boolean;
    readonly serverName: string | null;
  };
  readonly connectTimeout: number;
  readonly timeout: number;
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
    readonly id: string;
    readonly username: string;
    readonly email: string;
    readonly name: string;
    readonly phone: string | null;
  };
  readonly users: {
    readonly autoCreate: boolean;
    readonly linkExistingBy: readonly ('username' | 'email')[];
    readonly updateOnSignIn: boolean;
    readonly defaultPermissionSets: readonly string[];
  };
  readonly groups: {
    readonly mode: 'memberOf' | 'search' | 'none';
    readonly attribute: string;
    readonly nested: boolean;
    readonly searchBase: string | null;
    readonly searchFilter: string;
    readonly mappings: readonly {
      readonly group: string;
      readonly permissionSets: readonly string[];
    }[];
  };
  /** Configuration problems to fix, by path below `ldap`. */
  readonly issues: readonly {
    readonly path: string;
    readonly message: string;
  }[];
}

export type LdapTestStage =
  'config' | 'dns' | 'connect' | 'tls' | 'bind' | 'search' | 'groups';

/** The result of `POST /api/authLdap/connection/test`. */
export interface LdapConnectionTestResult {
  readonly ok: boolean;
  /** The server URL the test reached, when it reached one. */
  readonly url: string | null;
  readonly stages: readonly {
    readonly stage: LdapTestStage;
    readonly status: 'ok' | 'failed' | 'skipped';
    readonly message: string;
  }[];
}
