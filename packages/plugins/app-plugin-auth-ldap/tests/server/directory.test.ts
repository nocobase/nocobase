import { createServer, type Server, type Socket } from 'node:net';

import {
  BusyError,
  InvalidCredentialsError,
  UnwillingToPerformError,
  type Client,
  type ClientOptions,
} from 'ldapts';
import { afterEach, describe, expect, it } from 'vitest';

import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  LdapDirectory,
  resolveLdapSettings,
  type DirectoryOptions,
  type LdapConfig,
} from '../../server/index.js';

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
        search: async (base: string, search: { filter: string }) => {
          calls.push(`search ${search.filter}`);
          if (search.filter.includes('member:'))
            return {
              searchEntries: (answers.groups ?? []).map((dn) => ({ dn })),
              searchReferences: ['ldap://elsewhere.example.test/DC=other'],
            };
          return { searchEntries: [ALICE], searchReferences: [] };
        },
        unbind: async () => {
          calls.push('unbind');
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
});
