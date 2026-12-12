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
  type LdapSettings,
} from '../config.js';
import {
  activeDirectoryBindReason,
  allText,
  BINARY_ATTRIBUTES,
  firstText,
  parseUserAccountControl,
  stableIdentifier,
  type RawEntry,
} from './attributes.js';
import { renderDn, renderFilter } from './escape.js';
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
  SEARCH_BASE_MISSING: 'The user search base does not exist.',
  SEARCH_FAILED: 'The search failed with LDAP result {{result}}.',
  GROUPS_FAILED:
    'Reading the user’s groups failed with LDAP result {{result}}.',
  CA_UNREADABLE: 'The CA certificate file cannot be read.',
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

/** The longest name and password a sign-in forwards to the directory. */
export const MAX_USERNAME_LENGTH = 256;
export const MAX_PASSWORD_LENGTH = 1024;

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
  if (code && code in TRANSPORT_CODES) return true;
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
  if (code && code in TRANSPORT_CODES)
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
  /** Resolves a host name for the connection test; tests substitute it. */
  readonly lookupHost?: (host: string) => Promise<unknown>;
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
}

/** The directory configured in `settings`. Each call opens its own connection and closes it before returning. */
export class LdapDirectory {
  private readonly createClient: DirectoryClientFactory;
  private readonly certificateAuthority: () => string | undefined;
  private readonly lookupHost: (host: string) => Promise<unknown>;

  public constructor(
    private readonly settings: LdapSettings,
    options: DirectoryOptions = {},
  ) {
    this.createClient = options.createClient ?? defaultClientFactory;
    this.certificateAuthority =
      options.certificateAuthority ??
      (() => readCertificateAuthority(this.settings.tls.ca));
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
    const deadline = Date.now() + this.settings.deadline;

    if (this.settings.userDnTemplate) {
      const dn = renderDn(this.settings.userDnTemplate, { username: login });
      const connection = await this.open(deadline, { dn, password });
      try {
        const entry = await this.readEntry(connection, dn);
        if (!entry) throw new DirectoryRefusedError('not-found');
        const user = this.toUser(entry, login);
        return {
          ...user,
          groups: await this.groupsOf(connection, entry, login),
        };
      } finally {
        await close(connection.client);
      }
    }

    const connection = await this.open(deadline);
    try {
      const entry = await this.findUser(connection, login);
      await this.bindAsUser(connection, entry.dn, password);
      const user = this.toUser(entry, login);
      if (this.groupsNeedSearch()) await this.bindService(connection);
      return { ...user, groups: await this.groupsOf(connection, entry, login) };
    } finally {
      await close(connection.client);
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
    const deadline = Date.now() + this.settings.deadline;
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
      if (!base) {
        stages.push(stageOf('search', 'skipped', 'NO_SEARCH_BASE'));
        return { ok: true, url, stages };
      }
      try {
        await this.within(
          connection,
          'search',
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
        stages.push(stageOf('search', 'failed', failure.code, failure.params));
        return { ok: false, url, stages };
      }
      if (!username?.trim()) {
        stages.push(stageOf('search', 'ok', 'SEARCH_BASE_READABLE'));
        return { ok: true, url, stages };
      }
      let entry: Entry;
      try {
        const login = this.normalizeUsername(username);
        entry = await this.findUser(connection, login);
        this.toUser(entry, login);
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
        const groups = await this.groupsOf(
          connection,
          entry,
          this.normalizeUsername(username),
        );
        stages.push(
          stageOf('groups', 'ok', 'GROUPS_COUNTED', { count: groups.length }),
        );
        return { ok: true, url, stages };
      } catch (error) {
        const { code, params } = describeDirectoryError(error);
        stages.push(stageOf('groups', 'failed', code, params));
        return { ok: false, url, stages };
      }
    } finally {
      await close(connection.client);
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
      Math.min(this.settings.connectTimeout, deadline - Date.now()),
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
    const serverName = this.settings.tls.serverName;
    return {
      rejectUnauthorized: this.settings.tls.rejectUnauthorized,
      ...(ca ? { ca } : {}),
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

  /** Runs one operation within the deadline; when it runs out, the connection is closed and the stage is failed. */
  private async within<T>(
    connection: Pick<Connection, 'client' | 'deadline'>,
    stage: DirectoryStage,
    work: Promise<T>,
  ): Promise<T> {
    work.catch(() => undefined);
    const left = connection.deadline - Date.now();
    if (left <= 0) {
      await close(connection.client);
      throw new DirectoryUnavailableError(stage, 'DEADLINE_EXCEEDED');
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        work,
        new Promise<never>((_resolve, reject) => {
          timer = setTimeout(() => {
            void close(connection.client);
            reject(new DirectoryUnavailableError(stage, 'DEADLINE_EXCEEDED'));
          }, left);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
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
          Math.min(this.settings.connectTimeout, deadline - Date.now()),
        ),
        // Only for LDAPS: a client given tlsOptions speaks TLS even on an ldap:// URL.
        ...(endpoint.secure && tlsOptions ? { tlsOptions } : {}),
      });
      const connection: Connection = { client, endpoint, deadline };
      try {
        if (this.settings.startTls && !endpoint.secure) {
          try {
            await this.within(connection, 'tls', client.startTLS(tlsOptions));
          } catch (error) {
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
        await close(client);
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
      }
    }
    throw unavailable('connect', lastError, 'LDAP_RESULT');
  }

  /** Binds as the service account, or anonymously without one. */
  private async bindService(connection: Connection): Promise<void> {
    const dn = this.settings.bindDn ?? '';
    try {
      await this.within(
        connection,
        'bind',
        connection.client.bind(
          dn,
          dn ? (this.settings.bindPassword ?? '') : '',
        ),
      );
    } catch (error) {
      if (isTransportError(error) || error instanceof DirectoryUnavailableError)
        throw error;
      if (error instanceof ResultCodeError && error.code === 49)
        throw new DirectoryUnavailableError('bind', 'SERVICE_BIND_REFUSED');
      throw unavailable('bind', error, 'BIND_FAILED');
    }
  }

  private async bindAsUser(
    connection: Connection,
    dn: string,
    password: string,
  ): Promise<void> {
    try {
      await this.within(
        connection,
        'bind',
        connection.client.bind(dn, password),
      );
    } catch (error) {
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
      throw unavailable('bind', error, 'BIND_FAILED');
    }
  }

  private requestedAttributes(): string[] {
    const { attributes, groups } = this.settings;
    return [
      ...new Set(
        [
          attributes.id === 'dn' ? undefined : attributes.id,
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

  private async readEntry(
    connection: Connection,
    dn: string,
  ): Promise<Entry | undefined> {
    try {
      const { searchEntries } = await this.within(
        connection,
        'search',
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

  private async groupsOf(
    connection: Connection,
    entry: Entry,
    username: string,
  ): Promise<string[]> {
    const { groups } = this.settings;
    const raw = entry as unknown as RawEntry;
    if (groups.mode === 'none') return [];
    if (!this.groupsNeedSearch()) return allText(raw, groups.attribute);
    const filter = groups.nested
      ? renderFilter(
          `(&(objectClass=group)(member:${LDAP_MATCHING_RULE_IN_CHAIN}:={{dn}}))`,
          { dn: entry.dn },
        )
      : renderFilter(groups.searchFilter, { dn: entry.dn, username });
    try {
      // Continuation references are left out: a group on another server grants nothing.
      const { searchEntries } = await this.within(
        connection,
        'groups',
        connection.client.search(
          groups.searchBase ?? this.settings.userSearch.base,
          { scope: 'sub', filter, attributes: ['1.1'], paged: true },
        ),
      );
      return searchEntries.map((group) => group.dn);
    } catch (error) {
      throw unavailable('groups', error, 'GROUPS_FAILED');
    }
  }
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

async function close(client: Client): Promise<void> {
  await client.unbind().catch(() => undefined);
}
