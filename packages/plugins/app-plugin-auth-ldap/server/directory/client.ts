/**
 * The directory side of LDAP sign-in: connect over LDAPS or StartTLS, find the user with the service account, prove the
 * password by binding as the user's own DN, and only then read the user's groups. Nothing here knows about NocoBase
 * users or sessions. Errors carry a code from a fixed list and never a password, a server's diagnostic text or an
 * exception message.
 *
 * Referrals are never followed: a referral result fails the operation, and search continuation references are left
 * out, so a group the server only refers to grants nothing. Each sign-in or test has an overall deadline across every
 * server it tries and every page of a group search.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import type { ConnectionOptions } from 'node:tls';

import {
  Client,
  NoSuchObjectError,
  ResultCodeError,
  SizeLimitExceededError,
  type ClientOptions,
  type Entry,
} from 'ldapts';

import {
  LDAP_MATCHING_RULE_IN_CHAIN,
  readCertificateAuthority,
  readClientCertificate,
  type LdapClientCertificate,
  type LdapSettings,
} from '../config.js';
import {
  activeDirectoryBindReason,
  allText,
  attributeValues,
  BINARY_ATTRIBUTES,
  firstText,
  parseUserAccountControl,
  stableIdentifier,
  type RawEntry,
} from './attributes.js';
import { renderDn, renderFilter, usesPlaceholder } from './escape.js';
import { parseLdapUrl, type LdapEndpoint } from './url.js';

/** The step of talking to the directory that failed, for logs and the connection test. */
export type DirectoryStage =
  'config' | 'dns' | 'connect' | 'tls' | 'bind' | 'search' | 'groups';

/** Every outcome the directory side reports, by code, with its English text; the settings page translates the codes. */
export const DIRECTORY_MESSAGES = {
  // Failures.
  CONNECTION_REFUSED: 'The server refused the connection.',
  HOST_NOT_FOUND: 'The host name could not be resolved.',
  HOST_UNREACHABLE: 'The host cannot be reached.',
  CONNECTION_CLOSED: 'The server closed the connection.',
  TIMEOUT: 'The server did not answer in time.',
  TLS_FAILED:
    'The TLS handshake failed: the server certificate is not trusted or does not match the host name.',
  STARTTLS_FAILED:
    'StartTLS failed: the server refused it, or its certificate is not trusted or does not match the host name.',
  SERVICE_BIND_REFUSED:
    'The directory refused the service account (bindDn / bindPassword).',
  BIND_FAILED: 'The bind failed with LDAP result {{result}}.',
  STRONGER_AUTH_REQUIRED:
    'The directory refuses a simple bind on this connection (strongerAuthRequired): use ldaps:// or startTls; a domain controller that requires LDAP signing refuses it over unencrypted LDAP.',
  SEARCH_BASE_MISSING: 'The user search base does not exist.',
  SEARCH_FAILED: 'The search failed with LDAP result {{result}}.',
  GROUPS_FAILED:
    'Reading the user’s groups failed with LDAP result {{result}}.',
  GROUPS_INCOMPLETE:
    'The user’s groups could not be read completely: the directory returned a partial list or referred to another server.',
  GROUPS_USERNAME_MISSING:
    'The group search filter needs the user’s {{attribute}} attribute, which the directory did not return.',
  GROUPS_MAPPING_AMBIGUOUS:
    'The mapping by name {{group}} matches more than one of the user’s groups, so the user’s sign-in is refused. Map those groups by full DN.',
  CA_UNREADABLE: 'The CA certificate file cannot be read.',
  CLIENT_CERT_UNREADABLE:
    'The client certificate or its key (tls.cert, tls.key) cannot be read.',
  CLIENT_CERT_REQUIRED:
    'The server closed the connection during the TLS handshake: it may demand a client certificate, and none is configured (tls.cert, tls.key).',
  CLIENT_CERT_MAYBE_REJECTED:
    'Every server closed the connection after the client certificate was presented, without saying why: it may not accept that certificate (not issued by a CA it trusts, expired or revoked), or the network dropped the connection.',
  CLIENT_CERT_REJECTED:
    'The server refused the client certificate presented: it does not accept it (not issued by a CA it trusts, expired or revoked).',
  INSECURE_TRANSPORT:
    'Server {{index}} is unencrypted and allowInsecureTransport is off.',
  NO_SERVER: 'No usable server URL is configured.',
  DEADLINE_EXCEEDED: 'The directory did not finish within the deadline.',
  LDAP_RESULT: 'The server answered LDAP result {{result}}.',
  UNKNOWN: 'The directory could not be used.',
  USER_NOT_FOUND: 'No user matches the filter.',
  USER_AMBIGUOUS:
    'More than one user matches the filter; make it match one entry.',
  USER_DISABLED: 'The user is disabled in the directory.',
  USER_NO_IDENTIFIER: 'The user has no usable {{attribute}} identifier.',
  USER_REFUSED: 'The user cannot sign in.',
  NOT_REACHED: 'Not reached.',
  // Successes.
  RESOLVED: 'Resolved.',
  PARTLY_RESOLVED: 'Resolved; not resolved: {{hosts}}.',
  CONNECTED: 'Connected to {{url}}.',
  CONNECTED_STARTTLS: 'Connected to {{url}} and started TLS.',
  SERVICE_BOUND: 'The service account signed in.',
  ANONYMOUS_BOUND: 'Bound anonymously.',
  NO_SEARCH_BASE: 'No user search base: users bind directly by DN template.',
  DN_TEMPLATE_NOT_TESTED:
    'Users bind directly by DN template; enter a user name to read the entry it names.',
  DN_TEMPLATE_UNREADABLE:
    'The entry {{dn}} does not exist or cannot be read without the user’s password, so the lookup and the groups were not tested.',
  SEARCH_BASE_READABLE: 'The user search base can be read.',
  USER_FOUND: 'Found {{dn}}.',
  GROUPS_NOT_READ: 'Groups are not read.',
  GROUPS_COUNTED: '{{count}} group(s).',
} as const;

/** An outcome of the directory side, as a stable code. */
export type DirectoryCode = keyof typeof DIRECTORY_MESSAGES;

/** Safe values a code's text is filled with: counts, LDAP result codes, sanitized URLs, host names and DNs. */
export type DirectoryParams = Readonly<Record<string, string | number>>;

/** The English text of a code. */
export function directoryMessage(
  code: DirectoryCode,
  params: DirectoryParams = {},
): string {
  return DIRECTORY_MESSAGES[code].replace(
    /\{\{(\w+)\}\}/gu,
    (_match, name: string) => String(params[name] ?? ''),
  );
}

/** The directory could not be used: unreachable, TLS refused, the service account refused, or a search failed. */
export class DirectoryUnavailableError extends Error {
  public constructor(
    public readonly stage: DirectoryStage,
    public readonly code: DirectoryCode,
    public readonly params: DirectoryParams = {},
  ) {
    super(directoryMessage(code, params));
    this.name = 'DirectoryUnavailableError';
  }
}

/** Why a sign-in was refused, for the server log only; the person signing in is told none of it. */
export type DirectoryRefusal =
  | 'empty-password'
  | 'invalid-username'
  | 'not-found'
  | 'ambiguous'
  | 'disabled'
  | 'invalid-credentials'
  | 'missing-identifier';

/** The directory refused this sign-in. `reason` and `detail` (a fixed phrase, never server text) go to the log. */
export class DirectoryRefusedError extends Error {
  public constructor(
    public readonly reason: DirectoryRefusal,
    public readonly detail?: string,
  ) {
    super('The directory refused the sign-in.');
    this.name = 'DirectoryRefusedError';
  }
}

/** A directory user after a successful sign-in. */
export interface DirectoryUser {
  readonly dn: string;
  /** The stable identifier the user is linked by (`attributes.id`), normalized. */
  readonly id: string;
  /** The value of `attributes.username` as the directory returned it; absent when the entry has none. */
  readonly username?: string;
  /** The name the person typed, trimmed (and without the `DOMAIN\` part for Active Directory). */
  readonly login: string;
  readonly email?: string;
  readonly name?: string;
  readonly phone?: string;
  /** The DNs of the user's groups, as the directory returned them. */
  readonly groups: readonly string[];
}

/** What to read of a whole directory. */
export interface DirectoryReadOptions {
  /** Everything below this DN is read. */
  readonly baseDn: string;
  /** The filter users match; without it no users are read. */
  readonly userFilter?: string;
  /** Whether to read the organizational units. */
  readonly units: boolean;
  /** The most entries of each kind; one more fails the read. */
  readonly limits: { readonly users: number; readonly units: number };
  /** Aborted to stop reading. */
  readonly signal: AbortSignal;
}

/** An organizational unit, as the directory returned it. */
export interface DirectoryUnit {
  readonly dn: string;
  /** Absent when the entry has no usable `attributes.id`. */
  readonly id?: string;
}

/** A user, as the directory returned it. An empty attribute is left out. */
export interface DirectoryPerson extends DirectoryUnit {
  readonly username?: string;
  readonly email?: string;
  readonly name?: string;
  /** Active Directory's `ACCOUNTDISABLE`; no other directory type says. */
  readonly disabled: boolean;
}

export interface DirectoryContents {
  readonly units: readonly DirectoryUnit[];
  readonly users: readonly DirectoryPerson[];
  /** The URLs of parts another server holds, which were not read. */
  readonly references: readonly string[];
}

export type DirectoryReadProblem =
  /** The start DN does not exist, or another server holds it. */
  | 'base-missing'
  | 'filter-refused'
  | 'access-denied'
  | 'too-many-users'
  | 'too-many-units'
  /** The server limits how many entries it returns, or how long it searches. */
  | 'server-limit'
  /** The connection or the server failed while reading. */
  | 'interrupted';

/** A directory could be reached but not read completely. Nothing of what was read is kept. */
export class DirectoryReadError extends Error {
  public constructor(public readonly problem: DirectoryReadProblem) {
    super(`The directory could not be read completely: ${problem}.`);
    this.name = 'DirectoryReadError';
  }
}

/** Entries per page; Active Directory returns at most 1,000 by default. */
const READ_PAGE_SIZE = 500;
/** How long reading a whole directory may take, in milliseconds. */
const READ_DEADLINE = 10 * 60_000;
const UNIT_FILTER = '(objectClass=organizationalUnit)';

/** The longest name and password a sign-in forwards to the directory. */
export const MAX_USERNAME_LENGTH = 256;
export const MAX_PASSWORD_LENGTH = 1024;

/** strongerAuthRequired: the server refuses a simple bind on an unprotected connection, or requires signing. */
const STRONGER_AUTH = 8;

/** LDAP result codes by which a directory refuses to show an entry to the identity that asks. */
const ACCESS_DENIED_RESULTS = new Set([
  50, // insufficientAccessRights
]);

/** LDAP result codes a user bind answers for something about the account: refused like a wrong password. */
const ACCOUNT_BIND_RESULTS = new Set([
  19, // constraintViolation: password policy (OpenLDAP ppolicy)
  48, // inappropriateAuthentication
  49, // invalidCredentials, with Active Directory's own reason in its diagnostic
  53, // unwillingToPerform: account or password state
]);

/** Creates the `ldapts` client for one URL; tests substitute it. */
export type DirectoryClientFactory = (options: ClientOptions) => Client;

const defaultClientFactory: DirectoryClientFactory = (options) =>
  new Client(options);

const TRANSPORT_CODES: Readonly<Record<string, DirectoryCode>> = {
  ECONNREFUSED: 'CONNECTION_REFUSED',
  ECONNRESET: 'CONNECTION_CLOSED',
  EPIPE: 'CONNECTION_CLOSED',
  EHOSTUNREACH: 'HOST_UNREACHABLE',
  ENETUNREACH: 'HOST_UNREACHABLE',
  ETIMEDOUT: 'TIMEOUT',
  ENOTFOUND: 'HOST_NOT_FOUND',
  EAI_AGAIN: 'HOST_NOT_FOUND',
};

function errorCode(error: unknown): string | undefined {
  const code: unknown =
    typeof error === 'object' && error !== null
      ? Reflect.get(error, 'code')
      : undefined;
  return typeof code === 'string' ? code : undefined;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '';
}

function isTlsError(error: unknown): boolean {
  return (
    /^(ERR_TLS|ERR_SSL|CERT_|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED|ERR_OSSL|HOSTNAME_MISMATCH)/u.test(
      errorCode(error) ?? '',
    ) ||
    /certificate|self[- ]signed|SSL routines|wrong version number|Hostname\/IP does not match/iu.test(
      errorMessage(error),
    )
  );
}

function isTimeout(error: unknown): boolean {
  return /time(d)? ?out/iu.test(errorMessage(error));
}

/** Whether a failure means "try the next server": the connection itself failed, not an LDAP answer or TLS. */
function isTransportError(error: unknown): boolean {
  if (error instanceof ResultCodeError || isTlsError(error)) return false;
  const code = errorCode(error);
  if (code && Object.hasOwn(TRANSPORT_CODES, code)) return true;
  return /Connection timeout|Socket connection not established|Socket error|Connection closed|timed out/iu.test(
    errorMessage(error),
  );
}

/** The code that describes an error, from a fixed list: never the error's own message. */
export function describeDirectoryError(error: unknown): {
  readonly code: DirectoryCode;
  readonly params: DirectoryParams;
} {
  if (error instanceof DirectoryUnavailableError)
    return { code: error.code, params: error.params };
  if (error instanceof DirectoryRefusedError)
    return { code: 'USER_REFUSED', params: {} };
  const code = errorCode(error);
  if (code && Object.hasOwn(TRANSPORT_CODES, code))
    return { code: TRANSPORT_CODES[code], params: {} };
  if (isTlsError(error)) return { code: 'TLS_FAILED', params: {} };
  if (isTimeout(error)) return { code: 'TIMEOUT', params: {} };
  if (error instanceof ResultCodeError)
    return { code: 'LDAP_RESULT', params: { result: error.code } };
  return { code: 'UNKNOWN', params: {} };
}

function unavailable(
  stage: DirectoryStage,
  error: unknown,
  resultCode: DirectoryCode,
): DirectoryUnavailableError {
  if (error instanceof DirectoryUnavailableError) return error;
  if (error instanceof ResultCodeError)
    return new DirectoryUnavailableError(stage, resultCode, {
      result: error.code,
    });
  const { code, params } = describeDirectoryError(error);
  return new DirectoryUnavailableError(
    code === 'TLS_FAILED' ? 'tls' : stage,
    code,
    params,
  );
}

export interface DirectoryOptions {
  readonly createClient?: DirectoryClientFactory;
  /** The CA certificates to trust, read once per configuration; the default reads `tls.ca` on every connection. */
  readonly certificateAuthority?: () => string | undefined;
  /** The client certificate and key to present; the default reads `tls.cert` and `tls.key` on every connection. */
  readonly clientCertificate?: () => LdapClientCertificate | undefined;
  /** Resolves a host name for the connection test; tests substitute it. */
  readonly lookupHost?: (host: string) => Promise<unknown>;
  /** The clock deadlines are measured with; tests substitute it. */
  readonly now?: () => number;
  /** Milliseconds a connection may take to close before its socket is destroyed. */
  readonly closeTimeout?: number;
}

/** One stage of a connection test. */
export interface DirectoryProbeStage {
  readonly stage: DirectoryStage;
  readonly status: 'ok' | 'failed' | 'skipped';
  readonly code: DirectoryCode;
  readonly params: DirectoryParams;
  /** The English text of `code`. */
  readonly message: string;
}

export interface DirectoryProbe {
  readonly ok: boolean;
  /** The sanitized URL of the server the test reached, when it reached one. */
  readonly url?: string;
  readonly stages: readonly DirectoryProbeStage[];
  /** The DNs of the user's groups, when a user name was given and they were read. */
  readonly groups?: readonly string[];
}

function stageOf(
  stage: DirectoryStage,
  status: DirectoryProbeStage['status'],
  code: DirectoryCode,
  params: DirectoryParams = {},
): DirectoryProbeStage {
  return {
    stage,
    status,
    code,
    params,
    message: directoryMessage(code, params),
  };
}

/** An open, bound connection and the deadline every operation on it runs against. */
interface Connection {
  readonly client: Client;
  readonly endpoint: LdapEndpoint;
  readonly deadline: number;
  /** Whether TLS presents a client certificate on this connection. */
  readonly presented: boolean;
  /** Set by the first close, which every later one awaits. */
  closing?: Promise<void>;
}

/** The directory configured in `settings`. Each call opens its own connection and closes it before returning. */
export class LdapDirectory {
  private readonly createClient: DirectoryClientFactory;
  private readonly certificateAuthority: () => string | undefined;
  private readonly clientCertificate: () => LdapClientCertificate | undefined;
  private readonly lookupHost: (host: string) => Promise<unknown>;
  private readonly now: () => number;
  private readonly closeTimeout: number;

  public constructor(
    private readonly settings: LdapSettings,
    options: DirectoryOptions = {},
  ) {
    this.createClient = options.createClient ?? defaultClientFactory;
    this.now = options.now ?? Date.now;
    this.closeTimeout = options.closeTimeout ?? 1_000;
    this.certificateAuthority =
      options.certificateAuthority ??
      (() => readCertificateAuthority(this.settings.tls.ca));
    this.clientCertificate =
      options.clientCertificate ??
      (() => readClientCertificate(this.settings.tls));
    this.lookupHost = options.lookupHost ?? ((host) => lookup(host));
  }

  /**
   * Proves `password` for `username` and returns the directory user with their groups. Throws `DirectoryRefusedError`
   * for anything the person did wrong or may not do, and `DirectoryUnavailableError` when the directory cannot be used.
   * Groups are read only after the password is proven.
   */
  public async authenticate(
    username: string,
    password: string,
  ): Promise<DirectoryUser> {
    const login = this.normalizeUsername(username);
    // An empty password is an "unauthenticated bind" (RFC 4513 §5.1.2) that many servers accept as anonymous success.
    if (password.length === 0)
      throw new DirectoryRefusedError('empty-password');
    if (password.length > MAX_PASSWORD_LENGTH || password.includes('\0'))
      throw new DirectoryRefusedError('invalid-credentials', 'password shape');
    const deadline = this.now() + this.settings.deadline;

    if (this.settings.userDnTemplate) {
      const dn = renderDn(this.settings.userDnTemplate, { username: login });
      const connection = await this.open(deadline, { dn, password });
      try {
        const entry = await this.readEntry(connection, dn);
        if (!entry) throw new DirectoryRefusedError('not-found');
        const user = this.toUser(entry, login);
        return {
          ...user,
          groups: await this.groupsOf(connection, entry, user.username),
        };
      } finally {
        await this.close(connection);
      }
    }

    const connection = await this.open(deadline);
    try {
      const entry = await this.findUser(connection, login);
      await this.bindAsUser(connection, entry.dn, password);
      const user = this.toUser(entry, login);
      // Groups belong to the entry that proved the password, read as the service account.
      if (this.groupsNeedSearch() || this.rangedMembership(entry).length > 0)
        await this.bindService(connection);
      return {
        ...user,
        groups: await this.groupsOf(connection, entry, user.username),
      };
    } finally {
      await this.close(connection);
    }
  }

  /**
   * Checks each step an administrator can get wrong, in order, and stops at the first that fails: the host names, the
   * connection and TLS, the service account's bind, reading the search base, and finding `username` with its groups
   * when one is given. Never signs anybody in and never reports the bind password.
   */
  public async probe(username?: string): Promise<DirectoryProbe> {
    const stages: DirectoryProbeStage[] = [];
    const skip = (from: DirectoryStage[]): void => {
      for (const stage of from)
        stages.push(stageOf(stage, 'skipped', 'NOT_REACHED'));
    };
    const deadline = this.now() + this.settings.deadline;
    const endpoints = this.endpoints();
    if (endpoints.length === 0) {
      stages.push(stageOf('config', 'failed', 'NO_SERVER'));
      return { ok: false, stages };
    }
    const resolved = await this.resolveHosts(endpoints, deadline);
    stages.push(resolved);
    if (resolved.status === 'failed') {
      skip(['connect', 'bind', 'search']);
      return { ok: false, stages };
    }
    let connection: Connection;
    try {
      connection = await this.open(deadline);
    } catch (error) {
      const { stage, code, params } = unavailable(
        'connect',
        error,
        'LDAP_RESULT',
      );
      if (stage === 'bind') {
        stages.push(
          stageOf('connect', 'ok', 'CONNECTED', {
            url: String(params.url ?? ''),
          }),
        );
        stages.push(stageOf('bind', 'failed', code, params));
        skip(['search']);
      } else {
        stages.push(stageOf(stage, 'failed', code, params));
        skip(['bind', 'search']);
      }
      return { ok: false, stages };
    }
    const url = connection.endpoint.url;
    try {
      stages.push(
        stageOf(
          'connect',
          'ok',
          this.settings.startTls && !connection.endpoint.secure
            ? 'CONNECTED_STARTTLS'
            : 'CONNECTED',
          { url },
        ),
      );
      stages.push(
        stageOf(
          'bind',
          'ok',
          this.settings.bindDn ? 'SERVICE_BOUND' : 'ANONYMOUS_BOUND',
        ),
      );
      const base = this.settings.userSearch.base;
      const template = this.settings.userDnTemplate;
      if (template && !username?.trim()) {
        // Sign-in binds as the rendered DN, which only a user name can name.
        stages.push(stageOf('search', 'skipped', 'DN_TEMPLATE_NOT_TESTED'));
        return { ok: true, url, stages };
      }
      if (!template && !base) {
        stages.push(stageOf('search', 'skipped', 'NO_SEARCH_BASE'));
        return { ok: true, url, stages };
      }
      // A direct bind never searches the user search base; a group search that falls back to it is tested with the
      // groups.
      if (base && !template) {
        try {
          await this.within(connection, 'search', () =>
            connection.client.search(base, {
              scope: 'base',
              filter: '(objectClass=*)',
              attributes: ['1.1'],
              sizeLimit: 1,
            }),
          );
        } catch (error) {
          const failure =
            error instanceof NoSuchObjectError
              ? new DirectoryUnavailableError('search', 'SEARCH_BASE_MISSING')
              : unavailable('search', error, 'SEARCH_FAILED');
          stages.push(
            stageOf('search', 'failed', failure.code, failure.params),
          );
          return { ok: false, url, stages };
        }
      }
      if (!username?.trim()) {
        stages.push(stageOf('search', 'ok', 'SEARCH_BASE_READABLE'));
        return { ok: true, url, stages };
      }
      let entry: Entry;
      let canonical: string | undefined;
      try {
        const login = this.normalizeUsername(username);
        if (template) {
          // The entry sign-in would bind as, read with the identity the test has; without the user's password it
          // may not be readable, and then the lookup is reported as not tested rather than as passed.
          const dn = renderDn(template, { username: login });
          const found = await this.readEntry(connection, dn, true);
          if (!found) {
            stages.push(
              stageOf('search', 'skipped', 'DN_TEMPLATE_UNREADABLE', { dn }),
            );
            return { ok: true, url, stages };
          }
          entry = found;
        } else entry = await this.findUser(connection, login);
        canonical = this.toUser(entry, login).username;
      } catch (error) {
        const { code, params } =
          error instanceof DirectoryRefusedError
            ? refusalCode(error, this.settings.attributes.id)
            : describeDirectoryError(error);
        stages.push(stageOf('search', 'failed', code, params));
        return { ok: false, url, stages };
      }
      stages.push(stageOf('search', 'ok', 'USER_FOUND', { dn: entry.dn }));
      if (this.settings.groups.mode === 'none') {
        stages.push(stageOf('groups', 'ok', 'GROUPS_NOT_READ'));
        return { ok: true, url, stages };
      }
      try {
        const groups = await this.groupsOf(connection, entry, canonical);
        stages.push(
          stageOf('groups', 'ok', 'GROUPS_COUNTED', { count: groups.length }),
        );
        return { ok: true, url, stages, groups };
      } catch (error) {
        const { code, params } = describeDirectoryError(error);
        stages.push(stageOf('groups', 'failed', code, params));
        return { ok: false, url, stages };
      }
    } finally {
      await this.close(connection);
    }
  }

  /**
   * Reads every organizational unit and user below `baseDn`, page by page, or throws: `DirectoryUnavailableError` when no
   * connection could be made, `DirectoryReadError` when the read did not finish. The server is chosen once; a read that
   * is interrupted never goes on with another one, whose answer may differ.
   */
  public async readAll(
    options: DirectoryReadOptions,
  ): Promise<DirectoryContents> {
    const { signal, limits } = options;
    signal.throwIfAborted();
    const { attributes, directoryType } = this.settings;
    const activeDirectory = directoryType === 'activeDirectory';
    const connection = await this.open(this.now() + READ_DEADLINE);
    // A request that is still running ends with its connection.
    const stop = (): void => void this.close(connection);
    signal.addEventListener('abort', stop, { once: true });
    const references = new Set<string>();
    const search = async (
      filter: string,
      wanted: readonly string[],
      limit: number,
      excess: DirectoryReadProblem,
    ): Promise<RawEntry[]> => {
      const entries: RawEntry[] = [];
      const pages = connection.client.searchPaginated(options.baseDn, {
        scope: 'sub',
        filter,
        attributes: [...wanted],
        explicitBufferAttributes: this.binaryAttributes(),
        paged: { pageSize: READ_PAGE_SIZE },
      });
      for (;;) {
        signal.throwIfAborted();
        const page = await this.within(connection, 'search', () =>
          pages.next(),
        );
        signal.throwIfAborted();
        if (page.done) return entries;
        for (const url of page.value.searchReferences) references.add(url);
        entries.push(...(page.value.searchEntries as unknown as RawEntry[]));
        if (entries.length > limit) throw new DirectoryReadError(excess);
      }
    };
    const identified = (entry: RawEntry): DirectoryUnit => {
      const id = stableIdentifier(entry, attributes.id);
      return { dn: entry.dn, ...(id ? { id } : {}) };
    };
    try {
      signal.throwIfAborted();
      const units = options.units
        ? await search(
            UNIT_FILTER,
            [attributes.id],
            limits.units,
            'too-many-units',
          )
        : [];
      const users = options.userFilter
        ? await search(
            options.userFilter,
            [
              ...new Set([
                attributes.id,
                attributes.username,
                attributes.email,
                attributes.name,
                ...(activeDirectory ? ['userAccountControl'] : []),
              ]),
            ],
            limits.users,
            'too-many-users',
          )
        : [];
      return {
        units: units.map(identified),
        users: users.map((entry) => {
          const username = firstText(entry, attributes.username);
          const email = firstText(entry, attributes.email);
          const name = firstText(entry, attributes.name);
          return {
            ...identified(entry),
            ...(username ? { username } : {}),
            ...(email ? { email } : {}),
            ...(name ? { name } : {}),
            disabled:
              activeDirectory &&
              parseUserAccountControl(firstText(entry, 'userAccountControl'))
                .disabled,
          };
        }),
        references: [...references],
      };
    } catch (error) {
      signal.throwIfAborted();
      throw error instanceof DirectoryReadError
        ? error
        : new DirectoryReadError(readProblem(error, !this.settings.bindDn));
    } finally {
      signal.removeEventListener('abort', stop);
      await this.close(connection);
    }
  }

  private normalizeUsername(username: string): string {
    let name = username.trim();
    // Active Directory's down-level logon name, DOMAIN\user, names the same account as its sAMAccountName.
    if (this.settings.directoryType === 'activeDirectory') {
      const separator = name.indexOf('\\');
      if (separator > 0) name = name.slice(separator + 1);
    }
    if (
      !name ||
      name.length > MAX_USERNAME_LENGTH ||
      [...name].some((character) => character.charCodeAt(0) < 0x20)
    )
      throw new DirectoryRefusedError('invalid-username');
    return name;
  }

  /** The configured servers that parse; validation reports the others. */
  private endpoints(): LdapEndpoint[] {
    return this.settings.urls.flatMap((url) => {
      const parsed = parseLdapUrl(url);
      return 'endpoint' in parsed ? [parsed.endpoint] : [];
    });
  }

  /** Looks the host names up at once, each bounded by the connection timeout and all by the deadline. */
  private async resolveHosts(
    endpoints: readonly LdapEndpoint[],
    deadline: number,
  ): Promise<DirectoryProbeStage> {
    const hosts = [
      ...new Set(
        endpoints
          .map((endpoint) => endpoint.hostname)
          .filter((host) => !isIP(host)),
      ),
    ];
    const limit = Math.max(
      1,
      Math.min(this.settings.connectTimeout, deadline - this.now()),
    );
    const results = await Promise.all(
      hosts.map(async (host) => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            this.lookupHost(host),
            new Promise((_resolve, reject) => {
              timer = setTimeout(() => reject(new Error('timed out')), limit);
            }),
          ]);
          return undefined;
        } catch {
          return host;
        } finally {
          clearTimeout(timer);
        }
      }),
    );
    const failures = results.filter((host): host is string => Boolean(host));
    const unresolvable = endpoints.filter((endpoint) =>
      failures.includes(endpoint.hostname),
    );
    if (unresolvable.length === endpoints.length)
      return stageOf('dns', 'failed', 'HOST_NOT_FOUND');
    return failures.length
      ? stageOf('dns', 'ok', 'PARTLY_RESOLVED', { hosts: failures.join(', ') })
      : stageOf('dns', 'ok', 'RESOLVED');
  }

  private tlsOptions(endpoint: LdapEndpoint): ConnectionOptions {
    let ca: string | undefined;
    try {
      ca = this.certificateAuthority();
    } catch {
      throw new DirectoryUnavailableError('config', 'CA_UNREADABLE');
    }
    let client: LdapClientCertificate | undefined;
    try {
      client = this.clientCertificate();
    } catch {
      throw new DirectoryUnavailableError('config', 'CLIENT_CERT_UNREADABLE');
    }
    const serverName = this.settings.tls.serverName;
    return {
      rejectUnauthorized: this.settings.tls.rejectUnauthorized,
      ...(ca ? { ca } : {}),
      // Presented to a server that asks for a client certificate (mutual TLS), on LDAPS and StartTLS alike.
      ...(client
        ? {
            cert: client.cert,
            key: client.key,
            ...(client.passphrase ? { passphrase: client.passphrase } : {}),
          }
        : {}),
      // StartTLS upgrades an existing socket, where Node checks the certificate against `servername`, else `host`.
      host: serverName ?? endpoint.hostname,
      ...(serverName
        ? { servername: serverName }
        : isIP(endpoint.hostname)
          ? {}
          : { servername: endpoint.hostname }),
      minVersion: 'TLSv1.2',
    };
  }

  /**
   * Starts one operation within the deadline: an operation that would start after the deadline never starts, and one
   * still running when it passes is abandoned, its connection closed and the stage failed.
   */
  private async within<T>(
    connection: Connection,
    stage: DirectoryStage,
    start: () => Promise<T>,
  ): Promise<T> {
    const left = connection.deadline - this.now();
    if (left <= 0) {
      void this.close(connection);
      throw new DirectoryUnavailableError(stage, 'DEADLINE_EXCEEDED');
    }
    const work = start();
    work.catch(() => undefined);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        work,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            void this.close(connection);
            reject(new DirectoryUnavailableError(stage, 'DEADLINE_EXCEEDED'));
          }, left);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Closes a connection once, however often it is asked to: an unbind given `closeTimeout` to finish, then the socket
   * destroyed, so a server that stops answering cannot hold a sign-in past its deadline.
   */
  private close(connection: Connection): Promise<void> {
    connection.closing ??= closeWithin(connection.client, this.closeTimeout);
    return connection.closing;
  }

  /**
   * Connects to the first server that answers and binds there: as the service account (or anonymously), or as the
   * signing-in user when `user` is given. Only a failed connection moves on to the next server; a TLS failure or an LDAP
   * answer does not. Every server must be encrypted unless `allowInsecureTransport` is on, and once an encrypted server
   * has been tried, no unencrypted one is, so failing over never weakens the transport.
   */
  private async open(
    deadline: number,
    user?: { readonly dn: string; readonly password: string },
  ): Promise<Connection> {
    const endpoints = this.endpoints();
    if (endpoints.length === 0)
      throw new DirectoryUnavailableError('config', 'NO_SERVER');
    let lastError: unknown;
    // What the last server's failure may say about the client certificate, when it ended the way a server demanding one
    // ends a connection; only a hint, since an ordinary network failure looks the same.
    // Encrypted attempts that failed, and how many of them failed that way.
    let failedAttempts = 0;
    let ambiguousAttempts = 0;
    let presentedCertificate = false;
    let triedEncrypted = false;
    for (const [index, endpoint] of endpoints.entries()) {
      const encrypted = endpoint.secure || this.settings.startTls;
      if (!encrypted && !this.settings.allowInsecureTransport)
        throw new DirectoryUnavailableError('config', 'INSECURE_TRANSPORT', {
          index: index + 1,
        });
      if (!encrypted && triedEncrypted) continue;
      triedEncrypted ||= encrypted;
      const tlsOptions = encrypted ? this.tlsOptions(endpoint) : undefined;
      const client = this.createClient({
        url: endpoint.url,
        timeout: this.settings.timeout,
        connectTimeout: Math.max(
          1,
          Math.min(this.settings.connectTimeout, deadline - this.now()),
        ),
        // Only for LDAPS: a client given tlsOptions speaks TLS even on an ldap:// URL.
        ...(endpoint.secure && tlsOptions ? { tlsOptions } : {}),
      });
      const presented = Boolean(tlsOptions?.cert);
      const connection: Connection = { client, endpoint, deadline, presented };
      try {
        if (this.settings.startTls && !endpoint.secure) {
          try {
            await this.within(connection, 'tls', () =>
              client.startTLS(tlsOptions),
            );
          } catch (error) {
            const alert = certificateAlert(error, presented);
            if (alert) throw alert;
            if (isTransportError(error)) throw error;
            throw error instanceof DirectoryUnavailableError
              ? error
              : new DirectoryUnavailableError('tls', 'STARTTLS_FAILED');
          }
        }
        if (user) await this.bindAsUser(connection, user.dn, user.password);
        else await this.bindService(connection);
        return connection;
      } catch (error) {
        await this.close(connection);
        if (
          error instanceof DirectoryUnavailableError &&
          (error.code === 'CLIENT_CERT_REQUIRED' ||
            error.code === 'CLIENT_CERT_REJECTED')
        )
          throw error;
        if (
          error instanceof DirectoryUnavailableError &&
          error.stage === 'bind'
        )
          throw new DirectoryUnavailableError('bind', error.code, {
            ...error.params,
            url: endpoint.url,
          });
        if (
          error instanceof DirectoryUnavailableError ||
          error instanceof DirectoryRefusedError ||
          !isTransportError(error)
        )
          throw unavailableOrRefused(error);
        lastError = error;
        failedAttempts += 1;
        if (encrypted && possibleCertificateRefusal(error))
          ambiguousAttempts += 1;
        presentedCertificate ||= presented;
      }
    }
    // Only when every server ended the connection that way is the certificate a likely cause; it is still not certain.
    if (failedAttempts > 0 && ambiguousAttempts === failedAttempts)
      throw new DirectoryUnavailableError(
        'tls',
        presentedCertificate
          ? 'CLIENT_CERT_MAYBE_REJECTED'
          : 'CLIENT_CERT_REQUIRED',
      );
    throw unavailable('connect', lastError, 'LDAP_RESULT');
  }

  /** Binds as the service account, or anonymously without one. */
  private async bindService(connection: Connection): Promise<void> {
    const dn = this.settings.bindDn ?? '';
    try {
      await this.within(connection, 'bind', () =>
        connection.client.bind(
          dn,
          dn ? (this.settings.bindPassword ?? '') : '',
        ),
      );
    } catch (error) {
      const alert = certificateAlert(error, connection.presented);
      if (alert) throw alert;
      if (isTransportError(error) || error instanceof DirectoryUnavailableError)
        throw error;
      if (error instanceof ResultCodeError && error.code === 49)
        throw new DirectoryUnavailableError('bind', 'SERVICE_BIND_REFUSED');
      if (error instanceof ResultCodeError && error.code === STRONGER_AUTH)
        throw new DirectoryUnavailableError('bind', 'STRONGER_AUTH_REQUIRED');
      throw unavailable('bind', error, 'BIND_FAILED');
    }
  }

  private async bindAsUser(
    connection: Connection,
    dn: string,
    password: string,
  ): Promise<void> {
    try {
      await this.within(connection, 'bind', () =>
        connection.client.bind(dn, password),
      );
    } catch (error) {
      const alert = certificateAlert(error, connection.presented);
      if (alert) throw alert;
      if (isTransportError(error) || error instanceof DirectoryUnavailableError)
        throw error;
      if (
        error instanceof ResultCodeError &&
        ACCOUNT_BIND_RESULTS.has(error.code)
      ) {
        // Only Active Directory's fixed reason phrase is kept, never the server's text.
        const reason = activeDirectoryBindReason(error.message);
        throw new DirectoryRefusedError(
          reason === 'account disabled' ? 'disabled' : 'invalid-credentials',
          reason ?? `LDAP result ${error.code}`,
        );
      }
      if (error instanceof ResultCodeError && error.code === STRONGER_AUTH)
        throw new DirectoryUnavailableError('bind', 'STRONGER_AUTH_REQUIRED');
      throw unavailable('bind', error, 'BIND_FAILED');
    }
  }

  private requestedAttributes(): string[] {
    const { attributes, groups } = this.settings;
    return [
      ...new Set(
        [
          attributes.id,
          attributes.username,
          attributes.email,
          attributes.name,
          attributes.phone,
          groups.mode === 'memberOf' && !groups.nested
            ? groups.attribute
            : undefined,
          this.settings.directoryType === 'activeDirectory'
            ? 'userAccountControl'
            : undefined,
        ].filter((value): value is string => Boolean(value)),
      ),
    ];
  }

  private binaryAttributes(): string[] {
    return BINARY_ATTRIBUTES.filter(
      (name) =>
        name.toLowerCase() === this.settings.attributes.id.toLowerCase(),
    );
  }

  private async findUser(
    connection: Connection,
    username: string,
  ): Promise<Entry> {
    const filter = renderFilter(this.settings.userSearch.filter, { username });
    let entries: Entry[];
    try {
      // Continuation references are not followed: a user the server only refers to is not found.
      ({ searchEntries: entries } = await this.within(
        connection,
        'search',
        () =>
          connection.client.search(this.settings.userSearch.base, {
            scope: this.settings.userSearch.scope,
            filter,
            // Two are enough to tell "exactly one" from "more than one".
            sizeLimit: 2,
            attributes: this.requestedAttributes(),
            explicitBufferAttributes: this.binaryAttributes(),
          }),
      ));
    } catch (error) {
      if (error instanceof SizeLimitExceededError)
        throw new DirectoryRefusedError('ambiguous');
      if (error instanceof NoSuchObjectError)
        throw new DirectoryUnavailableError('search', 'SEARCH_BASE_MISSING');
      throw unavailable('search', error, 'SEARCH_FAILED');
    }
    const [entry, other] = entries;
    if (!entry) throw new DirectoryRefusedError('not-found');
    if (other) throw new DirectoryRefusedError('ambiguous');
    return entry;
  }

  /**
   * Reads one entry, or `undefined` when it does not exist; with `hidden`, also when the directory refuses to show it to
   * the identity that asks, which cannot tell an absent entry from a hidden one.
   */
  private async readEntry(
    connection: Connection,
    dn: string,
    hidden = false,
  ): Promise<Entry | undefined> {
    try {
      const { searchEntries } = await this.within(connection, 'search', () =>
        connection.client.search(dn, {
          scope: 'base',
          filter: '(objectClass=*)',
          attributes: this.requestedAttributes(),
          explicitBufferAttributes: this.binaryAttributes(),
        }),
      );
      return searchEntries[0];
    } catch (error) {
      if (error instanceof NoSuchObjectError) return undefined;
      if (
        hidden &&
        error instanceof ResultCodeError &&
        ACCESS_DENIED_RESULTS.has(error.code)
      )
        return undefined;
      throw unavailable('search', error, 'SEARCH_FAILED');
    }
  }

  /** The directory user an entry describes; refuses an Active Directory account that is disabled or has no identifier. */
  private toUser(entry: Entry, login: string): Omit<DirectoryUser, 'groups'> {
    const raw = entry as unknown as RawEntry;
    const { attributes } = this.settings;
    if (this.settings.directoryType === 'activeDirectory') {
      const control = parseUserAccountControl(
        firstText(raw, 'userAccountControl'),
      );
      if (control.disabled)
        throw new DirectoryRefusedError('disabled', 'userAccountControl');
    }
    const id = stableIdentifier(raw, attributes.id);
    if (!id)
      throw new DirectoryRefusedError('missing-identifier', attributes.id);
    const username = firstText(raw, attributes.username);
    const email = firstText(raw, attributes.email);
    const name = firstText(raw, attributes.name);
    const phone = firstText(raw, attributes.phone);
    return {
      dn: entry.dn,
      id,
      login,
      ...(username ? { username } : {}),
      ...(email ? { email } : {}),
      ...(name ? { name } : {}),
      ...(phone ? { phone } : {}),
    };
  }

  private groupsNeedSearch(): boolean {
    const { groups } = this.settings;
    return (
      groups.mode === 'search' || (groups.mode === 'memberOf' && groups.nested)
    );
  }

  /** The attribute keys of ranged membership values (`memberOf;range=0-1499`) the directory returned; one at most. */
  private rangedMembership(entry: Entry): string[] {
    const { groups } = this.settings;
    if (groups.mode !== 'memberOf' || groups.nested) return [];
    return rangedKeys(entry, groups.attribute);
  }

  /**
   * The groups of the entry that proved the password: its DN, and for a filter that uses `{{username}}` the username the
   * directory returned, never the name that was typed. A membership the directory returns only in part, as a ranged
   * attribute it cannot finish or a search with continuation references, fails rather than count as complete.
   */
  private async groupsOf(
    connection: Connection,
    entry: Entry,
    username: string | undefined,
  ): Promise<string[]> {
    const { groups } = this.settings;
    const raw = entry as unknown as RawEntry;
    if (groups.mode === 'none') return [];
    if (!this.groupsNeedSearch()) {
      const ranged = this.rangedMembership(entry);
      // Two ranges of one attribute in one answer cannot both be the start of the membership.
      if (ranged.length > 1)
        throw new DirectoryUnavailableError('groups', 'GROUPS_INCOMPLETE');
      return ranged.length
        ? this.rangedValues(connection, entry, ranged[0])
        : allText(raw, groups.attribute);
    }
    if (
      !groups.nested &&
      usesPlaceholder(groups.searchFilter, ['username']) &&
      !username
    )
      throw new DirectoryUnavailableError('groups', 'GROUPS_USERNAME_MISSING', {
        attribute: this.settings.attributes.username,
      });
    const filter = groups.nested
      ? renderFilter(
          `(&(objectClass=group)(member:${LDAP_MATCHING_RULE_IN_CHAIN}:={{dn}}))`,
          { dn: entry.dn },
        )
      : renderFilter(groups.searchFilter, {
          dn: entry.dn,
          username: username ?? '',
        });
    let result: { searchEntries: Entry[]; searchReferences: string[] };
    try {
      result = await this.within(connection, 'groups', () =>
        connection.client.search(
          groups.searchBase ?? this.settings.userSearch.base,
          { scope: 'sub', filter, attributes: ['1.1'], paged: true },
        ),
      );
    } catch (error) {
      throw unavailable('groups', error, 'GROUPS_FAILED');
    }
    // Referrals are not followed, so groups the server only refers to are unknown: the list is not complete.
    if (result.searchReferences.length > 0)
      throw new DirectoryUnavailableError('groups', 'GROUPS_INCOMPLETE');
    return result.searchEntries.map((group) => group.dn);
  }

  /**
   * Reads every range of a ranged membership attribute (Active Directory returns 1500 values at a time). The ranges
   * must start at 0, follow each other without gap or overlap, hold exactly as many values as a numeric range names,
   * none of them blank, and end with `*`; each answer must hold one range of the attribute. A response with
   * continuation references, or anything else, means the membership is incomplete. Values are kept as returned.
   */
  private async rangedValues(
    connection: Connection,
    entry: Entry,
    key: string,
  ): Promise<string[]> {
    const attribute = this.settings.groups.attribute;
    const incomplete = (): DirectoryUnavailableError =>
      new DirectoryUnavailableError('groups', 'GROUPS_INCOMPLETE');
    const values: string[] = [];
    let source: Entry = entry;
    let current = key;
    let expectedStart = 0;
    for (let page = 0; page < 100; page += 1) {
      const range = /;range=(\d+)-(\d+|\*)$/iu.exec(current);
      if (!range) throw incomplete();
      const start = Number(range[1]);
      const end = range[2];
      if (start !== expectedStart) throw incomplete();
      const pageValues = attributeValues(source, current).map((value) =>
        typeof value === 'string' ? value : value.toString('utf8'),
      );
      // A blank value names no group, so a page holding one does not hold the groups its range counts.
      if (pageValues.some((value) => value.trim() === '')) throw incomplete();
      if (end !== '*') {
        const last = Number(end);
        if (last < start || pageValues.length !== last - start + 1)
          throw incomplete();
      }
      values.push(...pageValues);
      if (end === '*') return values;
      expectedStart = Number(end) + 1;
      const next = `${attribute};range=${expectedStart}-*`;
      let result: { searchEntries: Entry[]; searchReferences: string[] };
      try {
        result = await this.within(connection, 'groups', () =>
          connection.client.search(entry.dn, {
            scope: 'base',
            filter: '(objectClass=*)',
            attributes: [next],
          }),
        );
      } catch (error) {
        throw unavailable('groups', error, 'GROUPS_FAILED');
      }
      if (result.searchReferences.length > 0) throw incomplete();
      const found = result.searchEntries[0];
      const nextKeys = found ? rangedKeys(found, attribute) : [];
      if (!found || nextKeys.length !== 1) throw incomplete();
      source = found;
      current = nextKeys[0];
    }
    throw incomplete();
  }
}

/** Why reading a whole directory stopped. */
function readProblem(error: unknown, anonymous: boolean): DirectoryReadProblem {
  if (!(error instanceof ResultCodeError)) return 'interrupted';
  switch (error.code) {
    case 1: // operationsError: how Active Directory answers a search without a bind
      return anonymous ? 'access-denied' : 'interrupted';
    case 3: // timeLimitExceeded
    case 4: // sizeLimitExceeded
    case 11: // adminLimitExceeded
      return 'server-limit';
    case 10: // referral: another server holds the start DN
    case 32: // noSuchObject
    case 34: // invalidDNSyntax
      return 'base-missing';
    case 18: // inappropriateMatching
    case 87: // filterError
      return 'filter-refused';
    case 50: // insufficientAccessRights
      return 'access-denied';
    default:
      return 'interrupted';
  }
}

/** The keys of an entry that hold a range of `attribute`, such as `memberOf;range=0-1499`. */
function rangedKeys(entry: Entry, attribute: string): string[] {
  const prefix = `${attribute.toLowerCase()};range=`;
  return Object.keys(entry).filter((key) =>
    key.toLowerCase().startsWith(prefix),
  );
}

/**
 * The TLS alerts by which a server says it wants a client certificate, or does not accept the one presented. Other
 * alerts (a protocol version, a cipher) say nothing about the client certificate.
 */
const CERTIFICATE_ALERTS = new Set([
  'ERR_SSL_TLSV13_ALERT_CERTIFICATE_REQUIRED',
  'ERR_SSL_TLSV1_ALERT_UNKNOWN_CA',
  // Alerts 42 to 46: OpenSSL 3, as in Node 24, names them `SSL/TLS_ALERT_*`; older builds `SSLV3_ALERT_*`.
  ...[
    'BAD_CERTIFICATE',
    'UNSUPPORTED_CERTIFICATE',
    'CERTIFICATE_REVOKED',
    'CERTIFICATE_EXPIRED',
    'CERTIFICATE_UNKNOWN',
  ].flatMap((alert) => [
    `ERR_SSL_SSL/TLS_ALERT_${alert}`,
    `ERR_SSL_SSLV3_ALERT_${alert}`,
  ]),
]);

/**
 * A server's definite refusal of the client certificate: a certificate alert, read from the original error before
 * anything turns it into a generic TLS failure. It fails the connection at once, since every server of a directory
 * demands the same certificate.
 */
function certificateAlert(
  error: unknown,
  presented: boolean,
): DirectoryUnavailableError | undefined {
  if (!CERTIFICATE_ALERTS.has(errorCode(error) ?? '')) return undefined;
  return new DirectoryUnavailableError(
    'tls',
    presented ? 'CLIENT_CERT_REJECTED' : 'CLIENT_CERT_REQUIRED',
  );
}

/**
 * Whether a connection ended the way a server demanding a client certificate may end it without an alert the client
 * sees: closed during the handshake, or, with TLS 1.3, where the client finishes its side first, before the first
 * answer. An ordinary network failure looks the same, so it moves on to the next server like one, and only names the
 * certificate as a possible cause once every server has failed.
 */
function possibleCertificateRefusal(error: unknown): boolean {
  return /before secure TLS connection was established|Connection closed before message response/iu.test(
    errorMessage(error),
  );
}

function unavailableOrRefused(error: unknown): Error {
  if (error instanceof DirectoryRefusedError) return error;
  return unavailable('connect', error, 'LDAP_RESULT');
}

function refusalCode(
  error: DirectoryRefusedError,
  attribute: string,
): { readonly code: DirectoryCode; readonly params: DirectoryParams } {
  switch (error.reason) {
    case 'not-found':
      return { code: 'USER_NOT_FOUND', params: {} };
    case 'ambiguous':
      return { code: 'USER_AMBIGUOUS', params: {} };
    case 'disabled':
      return { code: 'USER_DISABLED', params: {} };
    case 'missing-identifier':
      return { code: 'USER_NO_IDENTIFIER', params: { attribute } };
    default:
      return { code: 'USER_REFUSED', params: {} };
  }
}

async function closeWithin(client: Client, timeout: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unbound = client.unbind().then(
    () => true,
    () => true,
  );
  const finished = await Promise.race([
    unbound,
    new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), timeout);
    }),
  ]);
  clearTimeout(timer);
  // ldapts keeps the socket on the client; an unbind that does not finish leaves it to be destroyed.
  if (!finished) {
    const socket: unknown = Reflect.get(client, 'socket');
    if (socket && typeof Reflect.get(socket, 'destroy') === 'function')
      (socket as { destroy(): void }).destroy();
  }
}
