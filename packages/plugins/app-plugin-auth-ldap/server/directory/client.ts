/**
 * The directory side of LDAP sign-in: connect (with StartTLS or LDAPS when configured), find the user with the
 * service account, then prove the password by binding as the user's own DN. Nothing here knows about NocoBase users or
 * sessions, and no password ever reaches an error or a log line.
 */
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import type { ConnectionOptions } from 'node:tls';

import {
  Client,
  InvalidCredentialsError,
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

/** The step of talking to the directory that failed, for logs and the connection test. */
export type DirectoryStage =
  'config' | 'dns' | 'connect' | 'tls' | 'bind' | 'search' | 'groups';

/** The directory could not be used: unreachable, TLS refused, the service account refused, or a search failed. */
export class DirectoryUnavailableError extends Error {
  public constructor(
    public readonly stage: DirectoryStage,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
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

/** The directory refused this sign-in. The message is generic; `reason` and `detail` go to the server log. */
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
  /** The value of `attributes.username`, as the directory spells it. */
  readonly username: string;
  readonly email?: string;
  readonly name?: string;
  readonly phone?: string;
  /** The DNs of the user's groups, as the directory returned them. */
  readonly groups: readonly string[];
}

/** The longest name and password a sign-in forwards to the directory. */
export const MAX_USERNAME_LENGTH = 256;
export const MAX_PASSWORD_LENGTH = 1024;

/** Creates the `ldapts` client for one URL; tests substitute it. */
export type DirectoryClientFactory = (options: ClientOptions) => Client;

const defaultClientFactory: DirectoryClientFactory = (options) =>
  new Client(options);

const TRANSPORT_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'ETIMEDOUT',
  'EPIPE',
  'ENOTFOUND',
  'EAI_AGAIN',
]);

function errorCode(error: unknown): string | undefined {
  const code: unknown =
    typeof error === 'object' && error !== null
      ? Reflect.get(error, 'code')
      : undefined;
  return typeof code === 'string' ? code : undefined;
}

function isTlsError(error: unknown): boolean {
  const code = errorCode(error) ?? '';
  const message = error instanceof Error ? error.message : '';
  return (
    /^(ERR_TLS|ERR_SSL|CERT_|UNABLE_TO_|DEPTH_ZERO|SELF_SIGNED|ERR_OSSL)/u.test(
      code,
    ) ||
    /certificate|self[- ]signed|SSL routines|wrong version number/iu.test(
      message,
    )
  );
}

/** A short, secret-free description of a transport or LDAP error, for logs and the connection test. */
export function describeDirectoryError(error: unknown): string {
  if (error instanceof DirectoryUnavailableError) return error.message;
  const code = errorCode(error);
  if (code === 'ECONNREFUSED') return 'The server refused the connection.';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN')
    return 'The host name could not be resolved.';
  if (code === 'EHOSTUNREACH' || code === 'ENETUNREACH')
    return 'The host cannot be reached.';
  if (code === 'ECONNRESET' || code === 'EPIPE')
    return 'The server closed the connection.';
  if (isTlsError(error))
    return `The TLS handshake failed${code ? ` (${code})` : ''}: the server certificate is not trusted or does not match the host name.`;
  const message = error instanceof Error ? error.message : String(error);
  if (code === 'ETIMEDOUT' || /time(d)? ?out/iu.test(message))
    return 'The server did not answer in time.';
  if (error instanceof ResultCodeError)
    return `The server answered ${error.name} (LDAP result ${error.code}).`;
  return message.slice(0, 200);
}

function transportStage(error: unknown): DirectoryStage {
  return isTlsError(error) ? 'tls' : 'connect';
}

/** Whether a failure means "try the next server": the connection itself failed, not an LDAP answer. */
function isTransportError(error: unknown): boolean {
  if (error instanceof ResultCodeError) return false;
  const code = errorCode(error);
  if (code && TRANSPORT_CODES.has(code)) return true;
  if (isTlsError(error)) return true;
  const message = error instanceof Error ? error.message : '';
  return /Connection timeout|Socket connection not established|Socket error|Connection closed|timed out/iu.test(
    message,
  );
}

export interface DirectoryOptions {
  readonly createClient?: DirectoryClientFactory;
}

/** One stage of a connection test. */
export interface DirectoryProbeStage {
  readonly stage: DirectoryStage;
  readonly status: 'ok' | 'failed' | 'skipped';
  readonly message: string;
}

export interface DirectoryProbe {
  readonly ok: boolean;
  /** The URL the test reached, when it reached one. */
  readonly url?: string;
  readonly stages: readonly DirectoryProbeStage[];
}

/** The directory configured in `settings`. Each call opens its own connection and closes it before returning. */
export class LdapDirectory {
  private readonly createClient: DirectoryClientFactory;

  public constructor(
    private readonly settings: LdapSettings,
    options: DirectoryOptions = {},
  ) {
    this.createClient = options.createClient ?? defaultClientFactory;
  }

  /**
   * Proves `password` for `username` and returns the directory user. Throws `DirectoryRefusedError` for anything the
   * person did wrong or may not do, and `DirectoryUnavailableError` when the directory cannot be used.
   */
  public async authenticate(
    username: string,
    password: string,
  ): Promise<DirectoryUser> {
    const name = this.normalizeUsername(username);
    // An empty password is an "unauthenticated bind" (RFC 4513 §5.1.2) that many servers accept as anonymous success.
    if (password.length === 0)
      throw new DirectoryRefusedError('empty-password');
    if (password.length > MAX_PASSWORD_LENGTH || password.includes('\0'))
      throw new DirectoryRefusedError('invalid-credentials', 'password shape');

    if (this.settings.userDnTemplate) {
      const dn = renderDn(this.settings.userDnTemplate, { username: name });
      const { client } = await this.open(dn, password, true);
      try {
        const entry = await this.readEntry(client, dn);
        if (!entry) throw new DirectoryRefusedError('not-found', dn);
        return await this.toUser(client, entry, name);
      } finally {
        await close(client);
      }
    }

    const { client } = await this.open(
      this.settings.bindDn ?? '',
      this.settings.bindPassword ?? '',
      false,
    );
    try {
      const entry = await this.findUser(client, name);
      const user = await this.toUser(client, entry, name);
      await this.bindAsUser(client, entry.dn, password);
      return user;
    } finally {
      await close(client);
    }
  }

  /**
   * Checks each step an administrator can get wrong, in order, and stops at the first that fails: the host name, the
   * connection and TLS, the service account's bind, reading the search base, and finding `username` when one is given.
   * Never signs anybody in and never reports the bind password.
   */
  public async probe(username?: string): Promise<DirectoryProbe> {
    const stages: DirectoryProbeStage[] = [];
    const skip = (from: DirectoryStage[]): void => {
      for (const stage of from)
        stages.push({ stage, status: 'skipped', message: 'Not reached.' });
    };
    if (this.settings.urls.length === 0) {
      stages.push({
        stage: 'config',
        status: 'failed',
        message: 'No server URL is configured.',
      });
      return { ok: false, stages };
    }
    const resolved = await this.resolveHosts();
    stages.push(resolved);
    if (resolved.status === 'failed') {
      skip(['connect', 'bind', 'search']);
      return { ok: false, stages };
    }
    let opened: { client: Client; url: string };
    try {
      opened = await this.open(
        this.settings.bindDn ?? '',
        this.settings.bindPassword ?? '',
        false,
      );
    } catch (error) {
      const stage =
        error instanceof DirectoryUnavailableError ? error.stage : 'connect';
      const message = describeDirectoryError(error);
      if (stage === 'bind') {
        stages.push({
          stage: 'connect',
          status: 'ok',
          message: 'Connected.',
        });
        stages.push({ stage: 'bind', status: 'failed', message });
        skip(['search']);
      } else {
        stages.push({ stage, status: 'failed', message });
        skip(['bind', 'search']);
      }
      return { ok: false, stages };
    }
    const { client, url } = opened;
    try {
      stages.push({
        stage: 'connect',
        status: 'ok',
        message: `Connected to ${url}${this.settings.startTls ? ' and started TLS' : ''}.`,
      });
      stages.push({
        stage: 'bind',
        status: 'ok',
        message: this.settings.bindDn
          ? 'The service account signed in.'
          : 'Bound anonymously.',
      });
      const base = this.settings.userSearch.base;
      if (!base) {
        stages.push({
          stage: 'search',
          status: 'skipped',
          message: 'No user search base: users bind directly by DN template.',
        });
        return { ok: true, url, stages };
      }
      try {
        await client.search(base, {
          scope: 'base',
          filter: '(objectClass=*)',
          attributes: ['1.1'],
          sizeLimit: 1,
        });
      } catch (error) {
        stages.push({
          stage: 'search',
          status: 'failed',
          message:
            error instanceof NoSuchObjectError
              ? 'The user search base does not exist.'
              : `The user search base cannot be read: ${describeDirectoryError(error)}`,
        });
        return { ok: false, url, stages };
      }
      if (!username?.trim()) {
        stages.push({
          stage: 'search',
          status: 'ok',
          message: 'The user search base can be read.',
        });
        return { ok: true, url, stages };
      }
      try {
        const entry = await this.findUser(
          client,
          this.normalizeUsername(username),
        );
        const user = await this.toUser(client, entry, username.trim());
        stages.push({
          stage: 'search',
          status: 'ok',
          message: `Found ${entry.dn}.`,
        });
        stages.push({
          stage: 'groups',
          status: 'ok',
          message:
            this.settings.groups.mode === 'none'
              ? 'Groups are not read.'
              : `${user.groups.length} group(s).`,
        });
        return { ok: true, url, stages };
      } catch (error) {
        stages.push({
          stage: 'search',
          status: 'failed',
          message:
            error instanceof DirectoryRefusedError
              ? refusalMessage(error)
              : describeDirectoryError(error),
        });
        return { ok: false, url, stages };
      }
    } finally {
      await close(client);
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

  private async resolveHosts(): Promise<DirectoryProbeStage> {
    const failures: string[] = [];
    for (const url of this.settings.urls) {
      const host = new URL(url).hostname.replace(/^\[|\]$/gu, '');
      if (isIP(host)) continue;
      try {
        await lookup(host);
      } catch {
        failures.push(host);
      }
    }
    return failures.length === this.settings.urls.length
      ? {
          stage: 'dns',
          status: 'failed',
          message: `The host name could not be resolved: ${failures.join(', ')}.`,
        }
      : {
          stage: 'dns',
          status: 'ok',
          message: failures.length
            ? `Resolved; not resolved: ${failures.join(', ')}.`
            : 'Resolved.',
        };
  }

  private tlsOptions(): ConnectionOptions {
    const ca = readCertificateAuthority(this.settings.tls.ca);
    return {
      rejectUnauthorized: this.settings.tls.rejectUnauthorized,
      ...(ca ? { ca } : {}),
      ...(this.settings.tls.serverName
        ? { servername: this.settings.tls.serverName }
        : {}),
      minVersion: 'TLSv1.2',
    };
  }

  /**
   * Connects to the first URL that answers and binds there: as the service account (or anonymously) when `asUser` is
   * false, or as the signing-in user. Only a connection failure moves on to the next URL; an LDAP answer does not.
   */
  private async open(
    dn: string,
    password: string,
    asUser: boolean,
  ): Promise<{ client: Client; url: string }> {
    let lastError: unknown;
    let tlsOptions: ConnectionOptions;
    try {
      tlsOptions = this.tlsOptions();
    } catch (error) {
      throw new DirectoryUnavailableError(
        'config',
        'The CA certificate file cannot be read.',
        { cause: error },
      );
    }
    for (const url of this.settings.urls) {
      const secure = url.toLowerCase().startsWith('ldaps://');
      const client = this.createClient({
        url,
        timeout: this.settings.timeout,
        connectTimeout: this.settings.connectTimeout,
        // Only with TLS: a client given tlsOptions speaks TLS even on an ldap:// URL.
        ...(secure ? { tlsOptions } : {}),
      });
      try {
        if (this.settings.startTls && !secure) {
          try {
            await client.startTLS(tlsOptions);
          } catch (error) {
            if (isTransportError(error) && !isTlsError(error)) throw error;
            throw new DirectoryUnavailableError(
              'tls',
              `StartTLS failed: ${describeDirectoryError(error)}`,
              { cause: error },
            );
          }
        }
        if (asUser) await this.bindAsUser(client, dn, password);
        else await this.bindService(client, dn, password);
        return { client, url };
      } catch (error) {
        await close(client);
        if (
          error instanceof DirectoryUnavailableError ||
          error instanceof DirectoryRefusedError ||
          !isTransportError(error)
        )
          throw error;
        lastError = error;
      }
    }
    throw new DirectoryUnavailableError(
      transportStage(lastError),
      describeDirectoryError(lastError),
      { cause: lastError },
    );
  }

  private async bindService(
    client: Client,
    dn: string,
    password: string,
  ): Promise<void> {
    try {
      await client.bind(dn, dn ? password : '');
    } catch (error) {
      if (isTransportError(error)) throw error;
      throw new DirectoryUnavailableError(
        'bind',
        error instanceof InvalidCredentialsError
          ? 'The directory refused the service account (bindDn / bindPassword).'
          : `The service account bind failed: ${describeDirectoryError(error)}`,
        { cause: error },
      );
    }
  }

  private async bindAsUser(
    client: Client,
    dn: string,
    password: string,
  ): Promise<void> {
    try {
      await client.bind(dn, password);
    } catch (error) {
      if (isTransportError(error)) throw error;
      if (error instanceof InvalidCredentialsError) {
        const reason = activeDirectoryBindReason(error.message);
        throw new DirectoryRefusedError(
          reason === 'account disabled' ? 'disabled' : 'invalid-credentials',
          reason,
        );
      }
      throw new DirectoryUnavailableError(
        'bind',
        `The user bind failed: ${describeDirectoryError(error)}`,
        { cause: error },
      );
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

  private async findUser(client: Client, username: string): Promise<Entry> {
    const filter = renderFilter(this.settings.userSearch.filter, { username });
    let entries: Entry[];
    try {
      ({ searchEntries: entries } = await client.search(
        this.settings.userSearch.base,
        {
          scope: this.settings.userSearch.scope,
          filter,
          // Two are enough to tell "exactly one" from "more than one".
          sizeLimit: 2,
          attributes: this.requestedAttributes(),
          explicitBufferAttributes: this.binaryAttributes(),
        },
      ));
    } catch (error) {
      if (error instanceof SizeLimitExceededError)
        throw new DirectoryRefusedError('ambiguous', filter);
      if (isTransportError(error))
        throw new DirectoryUnavailableError(
          transportStage(error),
          describeDirectoryError(error),
          { cause: error },
        );
      throw new DirectoryUnavailableError(
        'search',
        error instanceof NoSuchObjectError
          ? 'The user search base does not exist.'
          : `The user search failed: ${describeDirectoryError(error)}`,
        { cause: error },
      );
    }
    const [entry, other] = entries;
    if (!entry) throw new DirectoryRefusedError('not-found');
    if (other) throw new DirectoryRefusedError('ambiguous');
    return entry;
  }

  private async readEntry(
    client: Client,
    dn: string,
  ): Promise<Entry | undefined> {
    try {
      const { searchEntries } = await client.search(dn, {
        scope: 'base',
        filter: '(objectClass=*)',
        attributes: this.requestedAttributes(),
        explicitBufferAttributes: this.binaryAttributes(),
      });
      return searchEntries[0];
    } catch (error) {
      if (error instanceof NoSuchObjectError) return undefined;
      throw new DirectoryUnavailableError(
        'search',
        `Reading the user entry failed: ${describeDirectoryError(error)}`,
        { cause: error },
      );
    }
  }

  private async toUser(
    client: Client,
    entry: Entry,
    typed: string,
  ): Promise<DirectoryUser> {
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
      throw new DirectoryRefusedError(
        'missing-identifier',
        `${entry.dn} has no ${attributes.id}`,
      );
    const email = firstText(raw, attributes.email);
    const name = firstText(raw, attributes.name);
    const phone = firstText(raw, attributes.phone);
    return {
      dn: entry.dn,
      id,
      username: firstText(raw, attributes.username) ?? typed,
      ...(email ? { email } : {}),
      ...(name ? { name } : {}),
      ...(phone ? { phone } : {}),
      groups: await this.groupsOf(client, raw, typed),
    };
  }

  private async groupsOf(
    client: Client,
    entry: RawEntry,
    username: string,
  ): Promise<string[]> {
    const { groups } = this.settings;
    if (groups.mode === 'none') return [];
    if (groups.mode === 'memberOf' && !groups.nested)
      return allText(entry, groups.attribute);
    const filter = groups.nested
      ? renderFilter(
          `(&(objectClass=group)(member:${LDAP_MATCHING_RULE_IN_CHAIN}:={{dn}}))`,
          { dn: entry.dn },
        )
      : renderFilter(groups.searchFilter, { dn: entry.dn, username });
    try {
      const { searchEntries } = await client.search(
        groups.searchBase ?? this.settings.userSearch.base,
        { scope: 'sub', filter, attributes: ['1.1'], paged: true },
      );
      return searchEntries.map((group) => group.dn);
    } catch (error) {
      throw new DirectoryUnavailableError(
        'groups',
        `Reading the user's groups failed: ${describeDirectoryError(error)}`,
        { cause: error },
      );
    }
  }
}

function refusalMessage(error: DirectoryRefusedError): string {
  switch (error.reason) {
    case 'not-found':
      return 'No user matches the filter.';
    case 'ambiguous':
      return 'More than one user matches the filter; make it match one entry.';
    case 'disabled':
      return 'The user is disabled in the directory.';
    case 'missing-identifier':
      return `The user has no identifier attribute (${error.detail ?? ''}).`;
    default:
      return 'The user cannot sign in.';
  }
}

async function close(client: Client): Promise<void> {
  await client.unbind().catch(() => undefined);
}
