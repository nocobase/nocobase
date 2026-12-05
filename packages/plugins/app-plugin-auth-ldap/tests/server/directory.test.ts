import { createServer, type Server, type Socket } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import {
  DirectoryRefusedError,
  DirectoryUnavailableError,
  LdapDirectory,
  resolveLdapSettings,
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

function directory(config: LdapConfig): LdapDirectory {
  return new LdapDirectory(
    resolveLdapSettings({
      enabled: true,
      userSearch: { base: 'DC=example,DC=test' },
      connectTimeout: 300,
      timeout: 300,
      ...config,
    }),
  );
}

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
    expect(error).toMatchObject({
      stage: 'connect',
      message: 'The server did not answer in time.',
    });
  });

  it('reports an unreadable CA file as a configuration problem', async () => {
    const error = await failure(
      directory({
        url: `ldaps://127.0.0.1:${await closedPort()}`,
        tls: { ca: '/no/such/ca.pem' },
      }).authenticate('alice', 'secret'),
    );
    expect(error).toMatchObject({ stage: 'config' });
  });

  it('stops the connection test at the first failing step', async () => {
    const port = await closedPort();
    expect(
      await directory({ url: `ldap://127.0.0.1:${port}` }).probe('alice'),
    ).toEqual({
      ok: false,
      stages: [
        { stage: 'dns', status: 'ok', message: 'Resolved.' },
        {
          stage: 'connect',
          status: 'failed',
          message: 'The server refused the connection.',
        },
        { stage: 'bind', status: 'skipped', message: 'Not reached.' },
        { stage: 'search', status: 'skipped', message: 'Not reached.' },
      ],
    });
  });
});
