// @vitest-environment node

import { createServer, type Socket } from 'node:net';
import { afterEach, expect, it, vi } from 'vitest';
import * as mailer from '@nocobase/mailer';

afterEach(() => vi.restoreAllMocks());
import { createTestApp } from '@nocobase/app-testing/server';
import { createStandaloneServer } from '../fixtures/reset-app/server/standalone.js';
import type { AppConfig } from '@nocobase/app-server/config';
import { authenticationToken } from '../../tokens.js';

async function receiver(stall = false) {
  const sockets = new Set<Socket>();
  const messages: string[] = [];
  let connections = 0;
  const server = createServer((socket) => {
    connections += 1;
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 local.test ESMTP\r\n');
    let input = '';
    let data = false;
    let message = '';
    socket.on('data', (chunk) => {
      input += chunk.toString();
      while (input.includes('\r\n')) {
        const end = input.indexOf('\r\n');
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (data && line !== '.') {
          message += `${line}\r\n`;
          continue;
        }
        if (data) {
          data = false;
          messages.push(message);
          if (!stall) socket.write('250 queued\r\n');
        } else if (line.startsWith('EHLO'))
          socket.write('250-local.test\r\n250 PIPELINING\r\n');
        else if (line === 'DATA') {
          data = true;
          message = '';
          socket.write('354 send data\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No SMTP port.');
  const close = async (): Promise<void> => {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  };
  return {
    port: address.port,
    messages,
    sockets,
    connections: () => connections,
    close,
  };
}

it.each([
  ['http://localhost', false],
  ['https://public.example.test', false],
  ['https://public.example.test', true],
  ['https://public.example.test', 'named'],
  ['https://public.example.test', 'default'],
] as const)(
  'resets through real SMTP without notification or authorization using public origin %s (independent %s)',
  async (publicOrigin, independent) => {
    const json = (body: unknown) => ({
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: publicOrigin },
      body: JSON.stringify(body),
    });
    const smtp = await receiver();
    const unselected = await receiver();
    const create = mailer.createMailTransport;
    const sends: Promise<mailer.MailResult>[] = [];
    vi.spyOn(mailer, 'createMailTransport').mockImplementation((...args) => {
      const transport = create(...args);
      const send = transport.send.bind(transport);
      vi.spyOn(transport, 'send').mockImplementation((...sendArgs) => {
        const completion = send(...sendArgs);
        sends.push(completion);
        return completion;
      });
      return transport;
    });
    const app = await createTestApp({
      createServer: createStandaloneServer,
      config: {
        app: { publicOrigin },
        ...(typeof independent === 'string'
          ? {
              mailers: {
                default: 'system',
                system: {
                  provider: 'smtp',
                  host: '127.0.0.1',
                  port: independent === 'named' ? unselected.port : smtp.port,
                  from: 'sender@example.test',
                },
                ...(independent === 'named'
                  ? {
                      marketing: {
                        provider: 'smtp',
                        host: '127.0.0.1',
                        port: smtp.port,
                        from: 'sender@example.test',
                      },
                    }
                  : {}),
              },
              ...(independent === 'named'
                ? { auth: { passwordReset: { mailer: 'marketing' } } }
                : {}),
            }
          : independent
            ? {
                auth: {
                  email: {
                    provider: 'smtp',
                    host: '127.0.0.1',
                    port: smtp.port,
                    from: 'sender@example.test',
                  },
                },
              }
            : {
                notification: {
                  channels: {
                    'system-email': {
                      provider: 'smtp',
                      host: '127.0.0.1',
                      port: smtp.port,
                      from: 'sender@example.test',
                    },
                  },
                },
              }),
      },
    });
    try {
      const capabilities = await app.request('/authentication/capabilities');
      expect(await capabilities.json()).toEqual({
        data: {
          passwordResetAvailable: true,
          passwordSignInAvailable: true,
          trustDeviceDays: 0,
        },
      });
      const signedUp = await app.request(
        '/auth/sign-up/email',
        json({
          email: 'synthetic@example.test',
          username: 'synthetic',
          name: 'Synthetic',
          password: 'original-password',
        }),
      );
      expect(signedUp.status).toBe(200);
      const cookie = signedUp.headers.get('set-cookie')!;
      const response = await app.request(
        '/auth/request-password-reset',
        json({
          email: 'synthetic@example.test',
          redirectTo: `${publicOrigin}/main/reset-password`,
        }),
      );
      expect(response.status).toBe(200);
      await vi.waitFor(() => expect(smtp.messages).toHaveLength(1));
      await expect(sends[0]).resolves.toMatchObject({ status: 'accepted' });
      await app.request(
        '/auth/request-password-reset',
        json({
          email: 'synthetic@example.test',
          redirectTo: `${publicOrigin}/main/reset-password`,
        }),
      );
      await vi.waitFor(() => expect(smtp.messages).toHaveLength(2));
      await expect(sends[1]).resolves.toMatchObject({ status: 'accepted' });
      // Both submissions reuse one pooled connection, released when the application closes its sender.
      expect(smtp.connections()).toBe(1);
      expect(unselected.connections()).toBe(0);
      const decoded = smtp.messages[1]!.replace(/=\r\n/gu, '').replace(
        /=([0-9A-F]{2})/gu,
        (_match, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)),
      );
      const token = decoded.match(
        /\/main\/api\/auth\/reset-password\/([A-Za-z0-9_-]+)/u,
      )?.[1];
      expect(token).toBeTruthy();
      const link = await app.request(
        `/auth/reset-password/${token}?callbackURL=${encodeURIComponent(`${publicOrigin}/main/reset-password`)}`,
      );
      expect(link.status).toBe(302);
      expect(link.headers.get('location')).toBe(
        `${publicOrigin}/main/reset-password?token=${token}`,
      );
      const reset = await app.request(
        '/auth/reset-password',
        json({ token, newPassword: 'replacement-password' }),
      );
      expect(reset.status).toBe(200);
      const duplicate = await app.request(
        '/auth/reset-password',
        json({ token, newPassword: 'another-password' }),
      );
      expect(duplicate.status).toBe(400);
      expect(
        (
          await app.request(
            '/auth/sign-in/email',
            json({
              email: 'synthetic@example.test',
              password: 'original-password',
            }),
          )
        ).status,
      ).toBe(401);
      expect(
        (
          await app.request(
            '/auth/sign-in/email',
            json({
              email: 'synthetic@example.test',
              password: 'replacement-password',
            }),
          )
        ).status,
      ).toBe(200);
      const auth = app.application.container.resolve(authenticationToken);
      expect(await auth.getSession(new Headers({ cookie }))).toBeNull();
      expect(
        await app.connection.collections.get('notifications'),
      ).toBeUndefined();
    } finally {
      await app.close();
      await vi.waitFor(() => expect(smtp.sockets.size).toBe(0));
      await smtp.close();
      await unselected.close();
    }
  },
);

it('sends reset and verification emails through the first mailer added at runtime, without a restart', async () => {
  const publicOrigin = 'https://public.example.test';
  const json = (body: unknown) => ({
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: publicOrigin },
    body: JSON.stringify(body),
  });
  const smtp = await receiver();
  const decode = (message: string): string =>
    message
      .replace(/=\r\n/gu, '')
      .replace(/=([0-9A-F]{2})/gu, (_match, hex: string) =>
        String.fromCharCode(Number.parseInt(hex, 16)),
      );
  const app = await createTestApp({
    createServer: createStandaloneServer,
    // Settings saved on a page go to the configuration store; the fixture keeps one in memory.
    config: { app: { publicOrigin }, config: { store: { type: 'memory' } } },
  });
  const config = app.application.config as AppConfig;
  const update = (changes: Parameters<typeof config.update>[0]) =>
    config.update(changes, { expectedRevision: config.revisions().store! });
  const capabilities = async () =>
    (
      (await (await app.request('/authentication/capabilities')).json()) as {
        data: {
          passwordResetAvailable: boolean;
          passwordSignInAvailable: true;
          trustDeviceDays: 0;
        };
      }
    ).data.passwordResetAvailable;
  try {
    // No mailer and no legacy channel: password reset has no sender, and email verification cannot be turned on.
    expect(await capabilities()).toBe(false);
    await expect(
      update([
        {
          op: 'set',
          path: 'auth.emailAndPassword.requireEmailVerification',
          value: true,
        },
      ]),
    ).rejects.toThrow(/needs a mail sender/u);
    const signedUp = await app.request(
      '/auth/sign-up/email',
      json({
        email: 'first@example.test',
        username: 'first',
        name: 'First',
        password: 'original-password',
      }),
    );
    expect(signedUp.status).toBe(200);

    // The first mailer, as System settings › Notifications adds it, becomes the default.
    await update([
      {
        op: 'set',
        path: 'mailers.system',
        value: {
          provider: 'smtp',
          host: '127.0.0.1',
          port: smtp.port,
          from: 'sender@example.test',
        },
      },
      { op: 'set', path: 'mailers.default', value: 'system' },
    ]);
    expect(await capabilities()).toBe(true);
    const reset = await app.request(
      '/auth/request-password-reset',
      json({
        email: 'first@example.test',
        redirectTo: `${publicOrigin}/main/reset-password`,
      }),
    );
    expect(reset.status).toBe(200);
    await vi.waitFor(() => expect(smtp.messages).toHaveLength(1));
    expect(decode(smtp.messages[0]!)).toContain(
      '/main/api/auth/reset-password/',
    );

    // Email verification sends through the same mailer once it is required.
    await update([
      {
        op: 'set',
        path: 'auth.emailAndPassword.requireEmailVerification',
        value: true,
      },
    ]);
    const second = await app.request(
      '/auth/sign-up/email',
      json({
        email: 'second@example.test',
        username: 'second',
        name: 'Second',
        password: 'original-password',
      }),
    );
    expect(second.status).toBe(200);
    await vi.waitFor(() => expect(smtp.messages).toHaveLength(2));
    const decoded = decode(smtp.messages[1]!);
    expect(decoded).toContain('Verify your main email address');
    const token = decoded.match(
      /\/main\/api\/auth\/verify-email\?token=([^&\s"]+)/u,
    )?.[1];
    expect(token).toBeTruthy();
    const unverified = await app.request(
      '/auth/sign-in/email',
      json({ email: 'second@example.test', password: 'original-password' }),
    );
    expect(unverified.status).toBe(403);
    expect(
      (await app.request(`/auth/verify-email?token=${token}`)).status,
    ).toBe(200);
    const verified = await app.request(
      '/auth/sign-in/email',
      json({ email: 'second@example.test', password: 'original-password' }),
    );
    expect(verified.status).toBe(200);
  } finally {
    await app.close();
    await smtp.close();
  }
});
