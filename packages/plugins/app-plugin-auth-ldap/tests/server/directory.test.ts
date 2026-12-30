import { createServer, type Server, type Socket } from 'node:net';

import {
  AdminLimitExceededError,
  BusyError,
  InappropriateMatchingError,
  InsufficientAccessError,
  InvalidCredentialsError,
  NoSuchObjectError,
  OperationsError,
  SizeLimitExceededError,
  StrongAuthRequiredError,
  TimeLimitExceededError,
  UnknownStatusCodeError,
  UnwillingToPerformError,
  type Client,
  type ClientOptions,
} from 'ldapts';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  LdapDirectory,
  resolveLdapSettings,
  type DirectoryOptions,
  type DirectoryReadOptions,
  type LdapConfig,
} from '../../server/index.js';
import { formatObjectGuid } from '../../server/directory/attributes.js';

const servers: Server[] = [];
const sockets: Socket[] = [];

afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.destroy();
  await Promise.all(
    servers
      .splice(0)
      .map(
        (server) =>
          new Promise<void>((resolve) => server.close(() => resolve())),
      ),
  );
});

/** A local port that accepts connections and never answers, like a firewall that drops LDAP traffic. */
async function silentServer(): Promise<number> {
  const server = createServer((socket) => sockets.push(socket));
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return (server.address() as { port: number }).port;
}

/** A local port nothing listens on. */
async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as { port: number };
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return port;
}

/** A directory on local test ports, which speak plain LDAP, so the transport tests opt in to it. */
function directory(
  config: LdapConfig,
  options: DirectoryOptions = {},
): LdapDirectory {
  return new LdapDirectory(
    resolveLdapSettings({
      enabled: true,
      allowInsecureTransport: true,
      userSearch: { base: 'DC=example,DC=test' },
      connectTimeout: 300,
      timeout: 300,
      ...config,
    }),
    options,
  );
}

const ALICE = {
  dn: 'CN=Alice,OU=Staff,DC=example,DC=test',
  objectGUID: Buffer.from('ae4f1df8ec7dd011a76500a0c91e6bf6', 'hex'),
  sAMAccountName: 'alice',
  userAccountControl: '512',
};

/**
 * A scripted `ldapts` client: records every call, accepts the service account and alice's password, finds alice, and
 * answers anything else as `answers` says.
 */
function scriptedClients(
  answers: {
    readonly startTLS?: () => Promise<void>;
    readonly userBind?: (password: string) => Promise<void>;
    readonly groups?: readonly string[];
    /** Continuation references the group search returns. */
    readonly references?: readonly string[];
    /** Answers the group search instead of `groups`. */
    readonly groupSearch?: () => Promise<unknown>;
    /** The user entry the user search finds. */
    readonly entry?: Record<string, unknown>;
    /** Answers a base search of the user entry asking for more attribute values. */
    readonly rangeSearch?: (
      attributes: readonly string[],
    ) => Record<string, unknown> | undefined;
    /** Continuation references every range search returns. */
    readonly rangeReferences?: readonly string[];
    readonly unbind?: () => Promise<void>;
  } = {},
): {
  calls: string[];
  options: ClientOptions[];
  createClient: (options: ClientOptions) => Client;
} {
  const calls: string[] = [];
  const options: ClientOptions[] = [];
  return {
    calls,
    options,
    createClient: (clientOptions) => {
      options.push(clientOptions);
      return {
        startTLS: async (tls: unknown) => {
          calls.push(`startTLS ${JSON.stringify(tls)}`);
          await answers.startTLS?.();
        },
        bind: async (dn: string, password: string) => {
          calls.push(`bind ${dn}`);
          if (dn === ALICE.dn) {
            if (answers.userBind) return answers.userBind(password);
            if (password !== 'alice-password')
              throw new InvalidCredentialsError(
                '80090308: LdapErr: DSID-0C09044E, comment: AcceptSecurityContext error, data 52e, v4563',
              );
          }
        },
        search: async (
          base: string,
          search: { filter: string; attributes?: readonly string[] },
        ) => {
          calls.push(`search ${search.filter}`);
          if (search.filter.includes('member'))
            return answers.groupSearch
              ? answers.groupSearch()
              : {
                  searchEntries: (answers.groups ?? []).map((dn) => ({ dn })),
                  searchReferences: [...(answers.references ?? [])],
                };
          if (
            answers.rangeSearch &&
            search.attributes?.some((name) => name.includes(';range='))
          ) {
            const found = answers.rangeSearch(search.attributes);
            return {
              searchEntries: found ? [found] : [],
              searchReferences: [...(answers.rangeReferences ?? [])],
            };
          }
          return {
            searchEntries: [answers.entry ?? ALICE],
            searchReferences: [],
          };
        },
        unbind: async () => {
          calls.push('unbind');
          await answers.unbind?.();
        },
      } as unknown as Client;
    },
  };
}

const SERVICE = {
  bindDn: 'CN=svc,DC=example,DC=test',
  bindPassword: 'svc-secret',
};

async function failure(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected a failure.');
}

describe('the directory connection', () => {
  it('refuses an empty password before it connects', async () => {
    const error = await failure(
      directory({ url: `ldap://127.0.0.1:${await closedPort()}` }).authenticate(
        'alice',
        '',
      ),
    );
    expect(error).toBeInstanceOf(DirectoryRefusedError);
    expect(error).toMatchObject({ reason: 'empty-password' });
  });

  it.each(['', '   ', 'a\u0001b', 'x'.repeat(257)])(
    'refuses the user name %j before it connects',
    async (username) => {
      const error = await failure(
        directory({
          url: `ldap://127.0.0.1:${await closedPort()}`,
        }).authenticate(username, 'secret'),
      );
      expect(error).toMatchObject({ reason: 'invalid-username' });
    },
  );

  it('reports a server that refuses the connection, after trying every URL', async () => {
    const [first, second] = [await closedPort(), await closedPort()];
    const error = await failure(
      directory({
        url: [`ldap://127.0.0.1:${first}`, `ldap://127.0.0.1:${second}`],
        bindDn: 'CN=svc,DC=example,DC=test',
        bindPassword: 'svc-secret',
      }).authenticate('alice', 'secret'),
    );
    expect(error).toBeInstanceOf(DirectoryUnavailableError);
    expect(error).toMatchObject({
      stage: 'connect',
      code: 'CONNECTION_REFUSED',
      message: 'The server refused the connection.',
    });
    expect(String((error as Error).message)).not.toContain('svc-secret');
  });

  it('gives up on a server that does not answer within the timeout', async () => {
    const error = await failure(
      directory({
        url: `ldap://127.0.0.1:${await silentServer()}`,
      }).authenticate('alice', 'secret'),
    );
    expect(error).toMatchObject({ stage: 'connect', code: 'TIMEOUT' });
  });

  it('reports an unreadable CA file as a configuration problem', async () => {
    const error = await failure(
      directory({
        url: `ldaps://127.0.0.1:${await closedPort()}`,
        tls: { ca: '/no/such/ca.pem' },
      }).authenticate('alice', 'secret'),
    );
    expect(error).toMatchObject({ stage: 'config', code: 'CA_UNREADABLE' });
  });

  it('stops the connection test at the first failing step', async () => {
    const port = await closedPort();
    expect(
      await directory({ url: `ldap://127.0.0.1:${port}` }).probe('alice'),
    ).toEqual({
      ok: false,
      stages: [
        {
          stage: 'dns',
          status: 'ok',
          code: 'RESOLVED',
          params: {},
          message: 'Resolved.',
        },
        {
          stage: 'connect',
          status: 'failed',
          code: 'CONNECTION_REFUSED',
          params: {},
          message: 'The server refused the connection.',
        },
        {
          stage: 'bind',
          status: 'skipped',
          code: 'NOT_REACHED',
          params: {},
          message: 'Not reached.',
        },
        {
          stage: 'search',
          status: 'skipped',
          code: 'NOT_REACHED',
          params: {},
          message: 'Not reached.',
        },
      ],
    });
  });

  it('bounds the host name lookups of the connection test', async () => {
    const started = Date.now();
    const probe = await directory(
      { url: 'ldaps://never-answers.example.test', connectTimeout: 200 },
      { lookupHost: () => new Promise(() => undefined) },
    ).probe();
    expect(Date.now() - started).toBeLessThan(2_000);
    expect(probe.stages[0]).toMatchObject({
      stage: 'dns',
      status: 'failed',
      code: 'HOST_NOT_FOUND',
    });
  });
});

describe('the transport', () => {
  it('refuses an unencrypted server without allowInsecureTransport before it connects', async () => {
    const clients = scriptedClients();
    const error = await failure(
      directory(
        {
          url: 'ldap://dc.example.test',
          allowInsecureTransport: false,
          ...SERVICE,
        },
        { createClient: clients.createClient },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({
      stage: 'config',
      code: 'INSECURE_TRANSPORT',
    });
    expect(clients.calls).toEqual([]);
  });

  it('checks the certificate against the URL’s host on StartTLS, and binds nothing when StartTLS fails', async () => {
    const clients = scriptedClients({
      startTLS: () =>
        Promise.reject(
          Object.assign(
            new Error("Hostname/IP does not match certificate's altnames"),
            {
              code: 'ERR_TLS_CERT_ALTNAME_INVALID',
            },
          ),
        ),
    });
    const error = await failure(
      directory(
        {
          url: ['ldap://dc1.example.test', 'ldap://dc2.example.test'],
          startTls: true,
          allowInsecureTransport: false,
          ...SERVICE,
        },
        { createClient: clients.createClient },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({ stage: 'tls', code: 'STARTTLS_FAILED' });
    // Neither a bind nor the next server: a failed StartTLS never turns into a weaker or another connection.
    expect(clients.calls.filter((call) => call.startsWith('bind'))).toEqual([]);
    expect(clients.options.map((option) => option.url)).toEqual([
      'ldap://dc1.example.test',
    ]);
    expect(clients.calls[0]).toContain('"host":"dc1.example.test"');
    expect(clients.calls[0]).toContain('"servername":"dc1.example.test"');
  });

  it('presents the client certificate on LDAPS and StartTLS alike, and names how a server refuses it without giving up failover', async () => {
    const certificate = {
      cert: '-----BEGIN CERTIFICATE-----\nclient\n',
      key: '-----BEGIN PRIVATE KEY-----\nclient\n',
      passphrase: 'key-passphrase',
    };
    const ldaps = scriptedClients();
    await directory(
      { url: 'ldaps://dc.example.test', ...SERVICE },
      {
        createClient: ldaps.createClient,
        clientCertificate: () => certificate,
      },
    ).authenticate('alice', 'alice-password');
    expect(ldaps.options[0]?.tlsOptions).toMatchObject(certificate);
    const startTls = scriptedClients();
    await directory(
      { url: 'ldap://dc.example.test', startTls: true, ...SERVICE },
      {
        createClient: startTls.createClient,
        clientCertificate: () => certificate,
      },
    ).authenticate('alice', 'alice-password');
    expect(
      JSON.parse(startTls.calls[0]!.replace(/^startTLS /u, '')),
    ).toMatchObject(certificate);

    // A definite certificate alert fails at once, read from the original error, whether StartTLS or the first bind
    // (LDAPS) meets it; another alert is an ordinary TLS failure.
    const alert = (code: string) => () =>
      Promise.reject(Object.assign(new Error('alert'), { code }));
    for (const [url, answers, presented, expected] of [
      [
        'ldap://dc1.example.test',
        { startTLS: alert('ERR_SSL_TLSV13_ALERT_CERTIFICATE_REQUIRED') },
        undefined,
        { stage: 'tls', code: 'CLIENT_CERT_REQUIRED' },
      ],
      [
        'ldaps://dc1.example.test',
        { bind: alert('ERR_SSL_TLSV1_ALERT_UNKNOWN_CA') },
        certificate,
        { stage: 'tls', code: 'CLIENT_CERT_REJECTED' },
      ],
      // Node 24 (OpenSSL 3) names alerts 42 to 46 SSL/TLS_ALERT_*; earlier builds SSLV3_ALERT_*.
      ...[
        'ERR_SSL_SSL/TLS_ALERT_BAD_CERTIFICATE',
        'ERR_SSL_SSL/TLS_ALERT_UNSUPPORTED_CERTIFICATE',
        'ERR_SSL_SSL/TLS_ALERT_CERTIFICATE_REVOKED',
        'ERR_SSL_SSL/TLS_ALERT_CERTIFICATE_EXPIRED',
        'ERR_SSL_SSL/TLS_ALERT_CERTIFICATE_UNKNOWN',
        'ERR_SSL_SSLV3_ALERT_BAD_CERTIFICATE',
      ].map(
        (code) =>
          [
            'ldaps://dc1.example.test',
            { bind: alert(code) },
            certificate,
            { stage: 'tls', code: 'CLIENT_CERT_REJECTED' },
          ] as const,
      ),
      [
        'ldap://dc1.example.test',
        { startTLS: alert('ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION') },
        certificate,
        { stage: 'tls', code: 'STARTTLS_FAILED' },
      ],
    ] as const) {
      const clients = scriptedClients(
        'startTLS' in answers ? { startTLS: answers.startTLS } : {},
      );
      const createClient = (options: ClientOptions): Client => {
        const client = clients.createClient(options);
        return 'bind' in answers
          ? Object.assign(client, { bind: answers.bind })
          : client;
      };
      expect(
        await failure(
          directory(
            {
              url: [url, url.replace('dc1', 'dc2')],
              startTls: url.startsWith('ldap:'),
              ...SERVICE,
            },
            { createClient, clientCertificate: () => presented },
          ).authenticate('alice', 'alice-password'),
        ),
      ).toMatchObject(expected);
      expect(clients.options).toHaveLength(1);
    }

    // A connection closed in the handshake, or with TLS 1.3 before the first answer, is how a server demanding a
    // certificate may end it, and how a network failure ends it too: the next server is tried, and only when every
    // one fails is the certificate named as a possible cause.
    const handshake = () =>
      Promise.reject(
        Object.assign(
          new Error(
            'Client network socket disconnected before secure TLS connection was established',
          ),
          { code: 'ECONNRESET' },
        ),
      );
    const closed = () =>
      Promise.reject(
        new Error(
          'Connection closed before message response was received. Message type: BindRequest (0x60)',
        ),
      );
    for (const presented of [undefined, certificate]) {
      for (const failing of [{ startTLS: handshake }, { bind: closed }]) {
        // The first server fails that way, the second answers.
        const clients = scriptedClients();
        let opened = 0;
        const createClient = (options: ClientOptions): Client => {
          const client = clients.createClient(options);
          opened += 1;
          return opened === 1 ? Object.assign(client, failing) : client;
        };
        const user = await directory(
          {
            url: ['ldap://dc1.example.test', 'ldap://dc2.example.test'],
            startTls: true,
            ...SERVICE,
          },
          { createClient, clientCertificate: () => presented },
        ).authenticate('alice', 'alice-password');
        expect(user.dn).toBe(ALICE.dn);
        expect(clients.options.map((option) => option.url)).toEqual([
          'ldap://dc1.example.test',
          'ldap://dc2.example.test',
        ]);
        // Every server fails that way.
        const all = scriptedClients();
        const error = await failure(
          directory(
            {
              url: ['ldap://dc1.example.test', 'ldap://dc2.example.test'],
              startTls: true,
              ...SERVICE,
            },
            {
              createClient: (options) =>
                Object.assign(all.createClient(options), failing),
              clientCertificate: () => presented,
            },
          ).authenticate('alice', 'alice-password'),
        );
        expect(all.options).toHaveLength(2);
        // Only suspected: the servers said nothing about the certificate.
        expect(error).toMatchObject({
          stage: 'tls',
          code: presented
            ? 'CLIENT_CERT_MAYBE_REJECTED'
            : 'CLIENT_CERT_REQUIRED',
        });
      }
    }

    // When one server fails another way, the certificate is not named: the last failure is reported as such.
    const refused = () =>
      Promise.reject(
        Object.assign(new Error('connect ECONNREFUSED'), {
          code: 'ECONNREFUSED',
        }),
      );
    for (const order of [
      [{ startTLS: handshake }, { startTLS: refused }],
      [{ startTLS: refused }, { startTLS: handshake }],
    ]) {
      const mixed = scriptedClients();
      let opened = 0;
      const error = await failure(
        directory(
          {
            url: ['ldap://dc1.example.test', 'ldap://dc2.example.test'],
            startTls: true,
            ...SERVICE,
          },
          {
            createClient: (options) =>
              Object.assign(mixed.createClient(options), order[opened++]),
            clientCertificate: () => certificate,
          },
        ).authenticate('alice', 'alice-password'),
      );
      expect(mixed.options).toHaveLength(2);
      expect(error).not.toMatchObject({
        code: expect.stringMatching(/^CLIENT_CERT_/u),
      });
      expect(error).toMatchObject({ stage: 'connect' });
    }

    // A file that cannot be read is a configuration problem, found before connecting.
    const unreadable = scriptedClients();
    expect(
      await failure(
        directory(
          { url: 'ldaps://dc.example.test', ...SERVICE },
          {
            createClient: unreadable.createClient,
            clientCertificate: () => {
              throw new Error('ENOENT');
            },
          },
        ).authenticate('alice', 'alice-password'),
      ),
    ).toMatchObject({ stage: 'config', code: 'CLIENT_CERT_UNREADABLE' });
    expect(unreadable.options).toEqual([]);
  });

  it('starts no operation once the deadline has passed', async () => {
    let now = 1_000_000;
    const clients = scriptedClients({
      userBind: async () => {
        // The bind itself takes the rest of the budget.
        now += 5_000;
      },
    });
    const error = await failure(
      directory(
        {
          url: 'ldaps://dc.example.test',
          deadline: 2_000,
          groups: { nested: true },
          ...SERVICE,
        },
        { createClient: clients.createClient, now: () => now },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({ code: 'DEADLINE_EXCEEDED' });
    // Neither the service account's second bind nor the group search started.
    expect(
      clients.calls.filter((call) => call.startsWith('bind')),
    ).toHaveLength(2);
    expect(clients.calls.some((call) => call.includes('member:'))).toBe(false);
  });

  it('bounds the cleanup of a connection whose unbind never finishes', async () => {
    const clients = scriptedClients({
      userBind: () => new Promise(() => undefined),
      unbind: () => new Promise(() => undefined),
    });
    const started = Date.now();
    const error = await failure(
      directory(
        {
          url: 'ldaps://dc.example.test',
          deadline: 1_000,
          timeout: 60_000,
          ...SERVICE,
        },
        { createClient: clients.createClient, closeTimeout: 200 },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({ code: 'DEADLINE_EXCEEDED' });
    expect(Date.now() - started).toBeLessThan(2_500);
    // Closed once, however many paths asked for it.
    expect(clients.calls.filter((call) => call === 'unbind')).toHaveLength(1);
  });

  it('gives up when the deadline passes, however many operations remain', async () => {
    const clients = scriptedClients({
      userBind: () => new Promise(() => undefined),
    });
    const started = Date.now();
    const error = await failure(
      directory(
        {
          url: 'ldaps://dc.example.test',
          deadline: 1_000,
          timeout: 60_000,
          ...SERVICE,
        },
        { createClient: clients.createClient },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({ code: 'DEADLINE_EXCEEDED' });
    expect(Date.now() - started).toBeLessThan(3_000);
  });
});

describe('signing in', () => {
  it('reads groups only after the password is proven, as the service account, without following references', async () => {
    const clients = scriptedClients({
      groups: ['CN=Staff,DC=example,DC=test'],
    });
    const ldap = directory(
      { url: 'ldaps://dc.example.test', groups: { nested: true }, ...SERVICE },
      { createClient: clients.createClient },
    );
    expect(await failure(ldap.authenticate('alice', 'wrong'))).toMatchObject({
      reason: 'invalid-credentials',
      detail: 'invalid credentials',
    });
    expect(clients.calls.some((call) => call.includes('member:'))).toBe(false);

    clients.calls.length = 0;
    const user = await ldap.authenticate('CORP\\alice', 'alice-password');
    expect(user).toMatchObject({
      dn: ALICE.dn,
      id: 'f81d4fae-7dec-11d0-a765-00a0c91e6bf6',
      username: 'alice',
      login: 'alice',
      groups: ['CN=Staff,DC=example,DC=test'],
    });
    expect(clients.calls.map((call) => call.split(' ')[0])).toEqual([
      'bind',
      'search',
      'bind',
      'bind',
      'search',
      'unbind',
    ]);
    expect(clients.calls[2]).toBe(`bind ${ALICE.dn}`);
    expect(clients.calls[3]).toBe(`bind ${SERVICE.bindDn}`);
  });

  it('reads a group search with the username the directory returned, never the name that was typed', async () => {
    const clients = scriptedClients({
      groups: ['cn=staff,ou=groups,dc=example,dc=test'],
    });
    const ldap = directory(
      {
        url: 'ldaps://dc.example.test',
        groups: {
          mode: 'search',
          searchFilter: '(&(objectClass=posixGroup)(memberUid={{username}}))',
        },
        ...SERVICE,
      },
      { createClient: clients.createClient, lookupHost: async () => undefined },
    );
    // Signed in by an alias: the user principal name.
    const user = await ldap.authenticate(
      'alice@example.test',
      'alice-password',
    );
    expect(user).toMatchObject({
      login: 'alice@example.test',
      username: 'alice',
    });
    expect(clients.calls).toContain(
      'search (&(objectClass=posixGroup)(memberUid=alice))',
    );
    expect(clients.calls.join('\n')).not.toContain(
      'memberUid=alice@example.test',
    );
    expect(await ldap.probe('alice@example.test')).toMatchObject({
      ok: true,
      stages: expect.arrayContaining([
        expect.objectContaining({ stage: 'groups', code: 'GROUPS_COUNTED' }),
      ]),
    });
    expect(
      clients.calls.filter((call) => call.includes('memberUid=alice@')),
    ).toEqual([]);

    const nameless = scriptedClients({
      entry: { ...ALICE, sAMAccountName: undefined },
    });
    const withoutName = directory(
      {
        url: 'ldaps://dc.example.test',
        groups: {
          mode: 'search',
          searchFilter: '(&(objectClass=posixGroup)(memberUid={{username}}))',
        },
        ...SERVICE,
      },
      {
        createClient: nameless.createClient,
        lookupHost: async () => undefined,
      },
    );
    expect(
      await failure(
        withoutName.authenticate('alice@example.test', 'alice-password'),
      ),
    ).toMatchObject({
      stage: 'groups',
      code: 'GROUPS_USERNAME_MISSING',
      params: { attribute: 'sAMAccountName' },
    });
    expect(nameless.calls.some((call) => call.includes('memberUid'))).toBe(
      false,
    );
    expect(await withoutName.probe('alice@example.test')).toMatchObject({
      ok: false,
      stages: expect.arrayContaining([
        expect.objectContaining({
          stage: 'groups',
          code: 'GROUPS_USERNAME_MISSING',
        }),
      ]),
    });
  });

  it('refuses incomplete membership: a group search with continuation references, a range it cannot finish, or a page that fails', async () => {
    const referred = scriptedClients({
      groups: ['CN=Staff,DC=example,DC=test'],
      references: ['ldap://elsewhere.example.test/DC=other'],
    });
    expect(
      await failure(
        directory(
          {
            url: 'ldaps://dc.example.test',
            groups: { nested: true },
            ...SERVICE,
          },
          { createClient: referred.createClient },
        ).authenticate('alice', 'alice-password'),
      ),
    ).toMatchObject({ stage: 'groups', code: 'GROUPS_INCOMPLETE' });

    const failing = scriptedClients({
      groupSearch: () => Promise.reject(new BusyError('second page failed')),
    });
    expect(
      await failure(
        directory(
          {
            url: 'ldaps://dc.example.test',
            groups: { nested: true },
            ...SERVICE,
          },
          { createClient: failing.createClient },
        ).authenticate('alice', 'alice-password'),
      ),
    ).toMatchObject({
      stage: 'groups',
      code: 'GROUPS_FAILED',
      params: { result: 51 },
    });

    const ranged = {
      ...ALICE,
      'memberOf;range=0-1': [
        'CN=G0,DC=example,DC=test',
        'CN=G1,DC=example,DC=test',
      ],
    };
    const complete = scriptedClients({
      entry: ranged,
      rangeSearch: (attributes) =>
        attributes[0] === 'memberOf;range=2-*'
          ? { dn: ALICE.dn, 'memberOf;range=2-*': ['CN=G2,DC=example,DC=test'] }
          : undefined,
    });
    expect(
      (
        await directory(
          { url: 'ldaps://dc.example.test', ...SERVICE },
          { createClient: complete.createClient },
        ).authenticate('alice', 'alice-password')
      ).groups,
    ).toEqual([
      'CN=G0,DC=example,DC=test',
      'CN=G1,DC=example,DC=test',
      'CN=G2,DC=example,DC=test',
    ]);
    const unfinished = scriptedClients({
      entry: ranged,
      rangeSearch: () => undefined,
    });
    expect(
      await failure(
        directory(
          { url: 'ldaps://dc.example.test', ...SERVICE },
          { createClient: unfinished.createClient },
        ).authenticate('alice', 'alice-password'),
      ),
    ).toMatchObject({ stage: 'groups', code: 'GROUPS_INCOMPLETE' });
  });

  it.each<
    [
      string,
      Record<string, unknown>,
      (
        | ((
            attributes: readonly string[],
          ) => Record<string, unknown> | undefined)
        | undefined
      ),
      readonly string[],
    ]
  >([
    [
      'a first range that does not start at 0',
      { 'memberOf;range=1-*': ['CN=G1,DC=example,DC=test'] },
      undefined,
      [],
    ],
    [
      'a gap between ranges',
      {
        'memberOf;range=0-1': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      () => ({
        dn: ALICE.dn,
        'memberOf;range=3-*': ['CN=G3,DC=example,DC=test'],
      }),
      [],
    ],
    [
      'overlapping ranges',
      {
        'memberOf;range=0-1': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      () => ({
        dn: ALICE.dn,
        'memberOf;range=1-*': ['CN=G1,DC=example,DC=test'],
      }),
      [],
    ],
    [
      'a range holding fewer values than it names',
      {
        'memberOf;range=0-2': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      () => ({ dn: ALICE.dn, 'memberOf;range=3-*': [] }),
      [],
    ],
    [
      'a numeric range whose count includes a blank value',
      {
        'memberOf;range=0-2': [
          'CN=G0,DC=example,DC=test',
          '',
          'CN=G2,DC=example,DC=test',
        ],
      },
      () => ({
        dn: ALICE.dn,
        'memberOf;range=3-*': ['CN=G3,DC=example,DC=test'],
      }),
      [],
    ],
    [
      'two ranges of the attribute in one entry',
      {
        'memberOf;range=0-*': ['CN=G0,DC=example,DC=test'],
        'memberOf;range=0-1': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      undefined,
      [],
    ],
    [
      'two ranges of the attribute in a range response',
      {
        'memberOf;range=0-1': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      () => ({
        dn: ALICE.dn,
        'memberOf;range=2-*': ['CN=G2,DC=example,DC=test'],
        'memberOf;range=2-3': [
          'CN=G2,DC=example,DC=test',
          'CN=G3,DC=example,DC=test',
        ],
      }),
      [],
    ],
    [
      'a range response with continuation references',
      {
        'memberOf;range=0-1': [
          'CN=G0,DC=example,DC=test',
          'CN=G1,DC=example,DC=test',
        ],
      },
      () => ({ dn: ALICE.dn, 'memberOf;range=2-*': [] }),
      ['ldap://elsewhere.example.test/DC=other'],
    ],
  ])(
    'refuses %s as incomplete membership',
    async (_case, attributes, rangeSearch, rangeReferences) => {
      const clients = scriptedClients({
        entry: { ...ALICE, ...attributes },
        ...(rangeSearch ? { rangeSearch } : { rangeSearch: () => undefined }),
        rangeReferences,
      });
      expect(
        await failure(
          directory(
            { url: 'ldaps://dc.example.test', ...SERVICE },
            { createClient: clients.createClient },
          ).authenticate('alice', 'alice-password'),
        ),
      ).toMatchObject({ stage: 'groups', code: 'GROUPS_INCOMPLETE' });
    },
  );

  it('tests the DN a direct bind would use, and says when it cannot read it', async () => {
    const template = {
      url: 'ldaps://dc.example.test',
      userDnTemplate: 'CN={{username}},OU=Staff,DC=example,DC=test',
      // Configured, but a direct bind never searches it: the test does not read it either.
      userSearch: { base: 'OU=Nowhere,DC=example,DC=test' },
    };
    const searches: string[] = [];
    /** The scripted client, with every search's base and scope recorded and `read` answering the reads. */
    const recording =
      (read?: (base: string) => Promise<unknown>) =>
      (options: ClientOptions): Client => {
        const client = scriptedClients().createClient(options);
        const search = client.search.bind(client);
        return Object.assign(client, {
          search: async (
            base: string,
            options: { scope?: string; filter: string },
          ) => {
            searches.push(`${options.scope} ${base}`);
            if (base === template.userSearch.base)
              throw new NoSuchObjectError('no such object');
            return read
              ? read(base)
              : search(base, options as Parameters<Client['search']>[1]);
          },
        });
      };
    const probe = (
      createClient: (options: ClientOptions) => Client,
      username?: string,
    ) =>
      directory(template, {
        createClient,
        lookupHost: async () => undefined,
      }).probe(username);
    const searchStage = (result: Awaited<ReturnType<typeof probe>>) =>
      result.stages.find((stage) => stage.stage === 'search');

    const untested = await probe(recording());
    expect(untested.ok).toBe(true);
    expect(searchStage(untested)).toMatchObject({
      status: 'skipped',
      code: 'DN_TEMPLATE_NOT_TESTED',
    });
    expect(searches).toEqual([]);

    const found = await probe(recording(), 'Alice');
    expect(found.ok).toBe(true);
    expect(searchStage(found)).toMatchObject({
      status: 'ok',
      code: 'USER_FOUND',
    });
    expect(searches).toEqual(['base CN=Alice,OU=Staff,DC=example,DC=test']);

    // An entry the probe identity may not read: an empty answer or an explicit refusal, told apart from nothing.
    for (const read of [
      async () => ({ searchEntries: [], searchReferences: [] }),
      () => Promise.reject(new InsufficientAccessError('hidden')),
    ]) {
      const result = await probe(recording(read), 'Alice');
      expect(result.ok).toBe(true);
      expect(searchStage(result)).toMatchObject({
        status: 'skipped',
        code: 'DN_TEMPLATE_UNREADABLE',
        params: { dn: 'CN=Alice,OU=Staff,DC=example,DC=test' },
      });
      expect(result.stages.some((stage) => stage.stage === 'groups')).toBe(
        false,
      );
    }

    // Any other answer is still a failure.
    const busy = await probe(
      recording(() => Promise.reject(new BusyError('busy'))),
      'Alice',
    );
    expect(busy.ok).toBe(false);
    expect(searchStage(busy)).toMatchObject({
      status: 'failed',
      code: 'SEARCH_FAILED',
      params: { result: 51 },
    });
  });

  it('refuses account-specific bind answers like a wrong password, and reports other answers as unavailable', async () => {
    const refusing = scriptedClients({
      userBind: () =>
        Promise.reject(new UnwillingToPerformError('account state')),
    });
    expect(
      await failure(
        directory(
          { url: 'ldaps://dc.example.test', ...SERVICE },
          { createClient: refusing.createClient },
        ).authenticate('alice', 'alice-password'),
      ),
    ).toBeInstanceOf(DirectoryRefusedError);
    const busy = scriptedClients({
      userBind: () => Promise.reject(new BusyError('busy')),
    });
    const error = await failure(
      directory(
        { url: 'ldaps://dc.example.test', ...SERVICE },
        { createClient: busy.createClient },
      ).authenticate('alice', 'alice-password'),
    );
    expect(error).toMatchObject({
      stage: 'bind',
      code: 'BIND_FAILED',
      params: { result: 51 },
    });
    expect((error as Error).message).not.toContain('busy');
  });

  it('names a directory that refuses simple binds on the connection (strongerAuthRequired), for the service account and a direct bind', async () => {
    const strong = (options: ClientOptions): Client =>
      Object.assign(scriptedClients().createClient(options), {
        bind: () =>
          Promise.reject(
            new StrongAuthRequiredError('00002028: requires integrity'),
          ),
      });
    for (const config of [
      SERVICE,
      { userDnTemplate: 'CN={{username}},OU=Staff,DC=example,DC=test' },
    ]) {
      const error = await failure(
        directory(
          { url: 'ldap://dc.example.test', ...config },
          { createClient: strong },
        ).authenticate('alice', 'alice-password'),
      );
      expect(error).toBeInstanceOf(DirectoryUnavailableError);
      expect(error).toMatchObject({
        stage: 'bind',
        code: 'STRONGER_AUTH_REQUIRED',
      });
    }
  });
});

describe('reading a whole directory', () => {
  type Page = {
    readonly entries?: readonly Record<string, unknown>[];
    readonly references?: readonly string[];
  };
  const LIMITS = { users: 3, units: 2 };
  /** A directory whose searches answer `pages`, by the start of their filter; an error or a function runs instead. */
  const holding = (
    pages: Readonly<Record<string, readonly (Page | Error | (() => void))[]>>,
    config: Partial<LdapConfig> = {},
  ) => {
    const scripted = scriptedClients();
    const searches: {
      base: string;
      filter: string;
      attributes: string[];
      paged: unknown;
      sizeLimit?: number;
    }[] = [];
    const access = directory(
      { url: 'ldaps://dc1.test', ...SERVICE, ...config },
      {
        createClient: (options) =>
          Object.assign(scripted.createClient(options), {
            async *searchPaginated(
              base: string,
              search: (typeof searches)[number],
            ) {
              searches.push({ ...search, base });
              const kind = Object.keys(pages).find((start) =>
                search.filter.startsWith(start),
              );
              for (const page of pages[kind ?? ''] ?? []) {
                if (page instanceof Error) throw page;
                if (typeof page === 'function') page();
                else
                  yield {
                    searchEntries: [...(page.entries ?? [])],
                    searchReferences: [...(page.references ?? [])],
                  };
              }
            },
          }) as Client,
      },
    );
    return {
      ...scripted,
      searches,
      read: (options: Partial<DirectoryReadOptions> = {}) =>
        access.readAll({
          baseDn: 'DC=example,DC=test',
          userFilter: '(objectClass=user)',
          units: true,
          limits: LIMITS,
          signal: new AbortController().signal,
          ...options,
        }),
    };
  };
  const guid = (last: number) =>
    Buffer.from(
      `ae4f1df8ec7dd011a76500a0c91e6b${last.toString(16).padStart(2, '0')}`,
      'hex',
    );
  const user = (index: number, change: object = {}) => ({
    dn: `CN=u${index},DC=example,DC=test`,
    objectGUID: guid(index),
    sAMAccountName: `u${index}`,
    ...change,
  });
  const UNITS = '(objectClass=organizationalUnit)';
  const USERS = '(objectClass=user)';

  it('reads the units and then the users, page by page, over one connection', async () => {
    const { read, searches, options, calls } = holding({
      [UNITS]: [
        {
          entries: [
            { dn: 'OU=Staff,DC=example,DC=test', objectGUID: guid(9) },
            { dn: 'OU=New,DC=example,DC=test' },
          ],
          references: ['ldap://a.test/DC=a,DC=example,DC=test'],
        },
      ],
      [USERS]: [
        { entries: [user(1), user(2, { mail: ' two@example.test ' })] },
        {
          entries: [
            user(3, { displayName: 'Three', userAccountControl: '514' }),
          ],
          references: ['ldap://a.test/DC=a,DC=example,DC=test'],
        },
      ],
    });
    expect(await read()).toEqual({
      units: [
        {
          dn: 'OU=Staff,DC=example,DC=test',
          id: formatObjectGuid(guid(9)),
        },
        { dn: 'OU=New,DC=example,DC=test' },
      ],
      users: [
        {
          dn: 'CN=u1,DC=example,DC=test',
          id: formatObjectGuid(guid(1)),
          username: 'u1',
          disabled: false,
        },
        expect.objectContaining({ email: 'two@example.test', disabled: false }),
        expect.objectContaining({ name: 'Three', disabled: true }),
      ],
      references: ['ldap://a.test/DC=a,DC=example,DC=test'],
    });
    expect(options).toHaveLength(1);
    expect(calls.at(-1)).toBe('unbind');
    // No size limit of its own: ldapts would take a truncated answer for a complete one.
    expect(searches).toEqual([
      expect.objectContaining({
        filter: UNITS,
        attributes: ['objectGUID'],
        paged: { pageSize: 500 },
      }),
      expect.objectContaining({
        base: 'DC=example,DC=test',
        scope: 'sub',
        filter: USERS,
        attributes: [
          'objectGUID',
          'sAMAccountName',
          'mail',
          'displayName',
          'userAccountControl',
        ],
        explicitBufferAttributes: ['objectGUID'],
      }),
    ]);
    expect(searches.every((search) => !('sizeLimit' in search))).toBe(true);
  });

  it('reads only what is asked for', async () => {
    const { read, searches } = holding({ [USERS]: [{ entries: [user(1)] }] });
    expect(await read({ units: false })).toMatchObject({ units: [] });
    expect(await read({ userFilter: undefined })).toMatchObject({ users: [] });
    expect(searches.map(({ filter }) => filter)).toEqual([USERS, UNITS]);
  });

  it.each([
    [new SizeLimitExceededError(), 'server-limit'],
    [new AdminLimitExceededError(), 'server-limit'],
    [new TimeLimitExceededError(), 'server-limit'],
    [new NoSuchObjectError(), 'base-missing'],
    [new UnknownStatusCodeError(10), 'base-missing'],
    [new InappropriateMatchingError(), 'filter-refused'],
    [new InsufficientAccessError(), 'access-denied'],
    [new OperationsError(), 'interrupted'],
    [new Error('Connection closed before message response'), 'interrupted'],
  ])(
    'keeps nothing when the server ends it with %s',
    async (error, problem) => {
      const { read, options } = holding(
        { [USERS]: [{ entries: [user(1)] }, error] },
        { url: ['ldaps://dc1.test', 'ldaps://dc2.test'] },
      );
      expect(await failure(read())).toMatchObject({
        name: 'DirectoryReadError',
        problem,
      });
      // The second server is not asked for the rest.
      expect(options).toHaveLength(1);
    },
  );

  it('takes the refusal of an anonymous search for a missing service account', async () => {
    const { read } = holding(
      { [UNITS]: [new OperationsError()] },
      { bindDn: undefined, bindPassword: undefined },
    );
    expect(await failure(read())).toMatchObject({ problem: 'access-denied' });
  });

  it('stops as soon as there is more than one sync takes', async () => {
    const next = vi.fn();
    const people = holding({
      [USERS]: [{ entries: [user(1), user(2), user(3), user(4)] }, next],
    });
    expect(await failure(people.read())).toMatchObject({
      problem: 'too-many-users',
    });
    const units = holding({
      [UNITS]: [
        { entries: [1, 2, 3].map((i) => ({ dn: `OU=${i},DC=example` })) },
        next,
      ],
    });
    expect(await failure(units.read())).toMatchObject({
      problem: 'too-many-units',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('stops when it is cancelled, and closes the connection', async () => {
    const controller = new AbortController();
    const reason = new Error('cancelled');
    const { read, calls } = holding({
      [USERS]: [
        { entries: [user(1)] },
        () => controller.abort(reason),
        { entries: [user(2)] },
      ],
    });
    expect(await failure(read({ signal: controller.signal }))).toBe(reason);
    expect(calls.at(-1)).toBe('unbind');
    expect(await failure(read({ signal: controller.signal }))).toBe(reason);
  });
});
