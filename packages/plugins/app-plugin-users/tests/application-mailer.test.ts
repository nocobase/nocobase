import * as transports from '@nocobase/mailer';
import { createServer } from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { createTestApp } from '@nocobase/app-testing/server';
import type { AppConfig } from '@nocobase/app-server/config';
import { mailSenderFactoryToken } from '@nocobase/app-server/mailers';
import {
  authenticationSettingsAccessToken,
  authenticationSettingsConfigureAccessToken,
} from '@nocobase/app-plugin-authentication/server';
import type { AuthenticationSettings } from '@nocobase/app-plugin-authentication/client';
import type { MiddlewareHandler } from 'hono';
import { userManagementServiceToken } from '../server/tokens.js';
import { createStandaloneServer } from './fixtures/mail-app/server/standalone.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('submits and accepts an invitation with the default mailer and no Notification or mailbox plugin', async () => {
  const createTransport = vi.spyOn(transports, 'createMailTransport');
  const requests: { body: { text: string }; key?: string }[] = [];
  const receiver = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push({
      body: JSON.parse(Buffer.concat(chunks).toString()),
      key: request.headers['idempotency-key'] as string | undefined,
    });
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ id: 'synthetic-submission' }));
  });
  await new Promise<void>((resolve) =>
    receiver.listen(0, '127.0.0.1', resolve),
  );
  const address = receiver.address();
  if (!address || typeof address === 'string')
    throw new Error('No fixture port.');
  const nativeFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (url: string, options: RequestInit) => {
    expect(url).toBe('https://api.resend.com/emails');
    return nativeFetch(`http://127.0.0.1:${address.port}/emails`, options);
  });
  const app = await createTestApp({
    createServer: createStandaloneServer,
    config: {
      auth: { emailAndPassword: { enabled: true, maxPasswordLength: 16 } },
      mailers: {
        default: 'system',
        system: {
          provider: 'resend',
          apiKey: 'synthetic-key',
          from: 'sender@example.test',
        },
      },
    },
  });
  try {
    expect(
      app.application.registeredServerPlugins.map(
        (plugin) => plugin.packageName,
      ),
    ).toEqual([
      '@nocobase/app-plugin-authentication',
      '@nocobase/app-plugin-users',
    ]);
    const signedUp = await app.request('/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Inviter',
        email: 'inviter@example.test',
        password: 'a'.repeat(16),
      }),
    });
    expect(signedUp.status).toBe(200);
    const { user } = (await signedUp.json()) as { user: { id: string } };
    const users = app.application.container.resolve(userManagementServiceToken);
    const [invitation] = await users.invite({
      emails: ['invitee@example.test'],
      invitedBy: user.id,
    });
    expect(invitation.emailSent).toBe(true);
    expect(requests).toHaveLength(1);
    const token = requests[0].body.text.match(/\/main\/invite\/([\w-]+)/u)?.[1];
    expect(token).toBeTruthy();
    const submit = (path: string, body: unknown) =>
      app.request(path, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
    const accept = (length: number) =>
      submit('/users/invitations/accept', {
        token,
        name: 'Invitee',
        password: 'b'.repeat(length),
      });
    expect(await (await accept(17)).text()).toContain('PASSWORD_TOO_LONG');
    expect(await (await accept(16)).json()).toMatchObject({
      data: { email: 'invitee@example.test' },
    });
    await expect(
      users.acceptInvitation({
        token: token!,
        name: 'Again',
        password: 'synthetic-invitee-password',
      }),
    ).rejects.toThrow();
    const reset = await app.request('/auth/request-password-reset', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify({
        email: 'inviter@example.test',
        redirectTo: 'http://localhost/main/reset-password',
      }),
    });
    expect(reset.status).toBe(200);
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1].body.text).toContain('/api/auth/reset-password/');
    const resetToken = requests[1].body.text.match(
      /\/api\/auth\/reset-password\/([\w-]+)/u,
    )?.[1];
    expect(resetToken).toBeTruthy();
    const replace = (length: number) =>
      submit('/auth/reset-password', {
        token: resetToken,
        newPassword: 'c'.repeat(length),
      });
    expect(await (await replace(17)).json()).toMatchObject({
      code: 'PASSWORD_TOO_LONG',
    });
    expect((await replace(16)).status).toBe(200);
    // Another consumer creates its own sender from the same factory; it shares configuration, not transports.
    const sender = app.application.container
      .resolve(mailSenderFactoryToken)
      .create();
    expect(
      await sender.send({
        to: 'other@example.test',
        subject: 'Notice',
        text: 'Synthetic',
      }),
    ).toMatchObject({ status: 'accepted' });
    await sender.close();
    expect(requests).toHaveLength(3);
    // Users and Auth each allocated one transport for their own sender, plus the extra consumer.
    expect(createTransport).toHaveBeenCalledTimes(3);
  } finally {
    await app.close();
    await new Promise<void>((resolve) => receiver.close(() => resolve()));
  }
});

it('sends invitations through the first mailer added at runtime, without a restart', async () => {
  const requests: { body: { text: string } }[] = [];
  const receiver = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push({ body: JSON.parse(Buffer.concat(chunks).toString()) });
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ id: 'synthetic-submission' }));
  });
  await new Promise<void>((resolve) =>
    receiver.listen(0, '127.0.0.1', resolve),
  );
  const address = receiver.address();
  if (!address || typeof address === 'string')
    throw new Error('No fixture port.');
  const nativeFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (_url: string, options: RequestInit) =>
    nativeFetch(`http://127.0.0.1:${address.port}/emails`, options),
  );
  const app = await createTestApp({
    createServer: createStandaloneServer,
    // Settings saved on a page go to the configuration store; the fixture keeps one in memory.
    config: { config: { store: { type: 'memory' } } },
  });
  try {
    const signedUp = await app.request('/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Inviter',
        email: 'inviter@example.test',
        password: 'synthetic-password',
      }),
    });
    const { user } = (await signedUp.json()) as { user: { id: string } };
    const users = app.application.container.resolve(userManagementServiceToken);
    const [unsent] = await users.invite({
      emails: ['first@example.test'],
      invitedBy: user.id,
    });
    expect(unsent.emailSent).toBe(false);

    // The first mailer, as System settings › Notifications adds it, becomes the default.
    const config = app.application.config as AppConfig;
    await config.update(
      [
        {
          op: 'set',
          path: 'mailers.system',
          value: {
            provider: 'resend',
            apiKey: 'synthetic-key',
            from: 'sender@example.test',
          },
        },
        { op: 'set', path: 'mailers.default', value: 'system' },
      ],
      { expectedRevision: config.revisions().store! },
    );
    const [sent] = await users.invite({
      emails: ['second@example.test'],
      invitedBy: user.id,
    });
    expect(sent.emailSent).toBe(true);
    expect(requests).toHaveLength(1);
    expect(requests[0].body.text).toMatch(/\/main\/invite\//u);
  } finally {
    await app.close();
    await new Promise<void>((resolve) => receiver.close(() => resolve()));
  }
});

it('saves the invitation mailer from System settings › Authentication and sends the next invitation through it', async () => {
  const requests: { body: { from: string; text: string } }[] = [];
  const receiver = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    requests.push({ body: JSON.parse(Buffer.concat(chunks).toString()) });
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ id: 'synthetic-submission' }));
  });
  await new Promise<void>((resolve) =>
    receiver.listen(0, '127.0.0.1', resolve),
  );
  const address = receiver.address();
  if (!address || typeof address === 'string')
    throw new Error('No fixture port.');
  const nativeFetch = globalThis.fetch;
  vi.stubGlobal('fetch', (_url: string, options: RequestInit) =>
    nativeFetch(`http://127.0.0.1:${address.port}/emails`, options),
  );
  const mailer = (from: string) => ({
    provider: 'resend',
    apiKey: 'synthetic-key',
    from,
  });
  const app = await createTestApp({
    createServer: createStandaloneServer,
    config: {
      config: { store: { type: 'memory' } },
      mailers: {
        default: 'first',
        first: mailer('first@example.test'),
        second: mailer('second@example.test'),
      },
    },
  });
  try {
    // Whoever may configure Authentication changes it; this application has no authorization plugin to decide.
    const allow: MiddlewareHandler = (_context, next) => next();
    app.application.container.instance(
      authenticationSettingsAccessToken,
      allow,
    );
    app.application.container.instance(
      authenticationSettingsConfigureAccessToken,
      allow,
    );
    const signedUp = await app.request('/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Inviter',
        email: 'inviter@example.test',
        password: 'synthetic-password',
      }),
    });
    const cookie = signedUp.headers.get('set-cookie')!;
    const { user } = (await signedUp.json()) as { user: { id: string } };
    const read = async () =>
      (
        (await (
          await app.request('/authentication/settings', { headers: { cookie } })
        ).json()) as { data: AuthenticationSettings }
      ).data;
    const before = await read();
    expect(before.registration.invitations).toMatchObject({
      mailer: { value: null, editable: true },
      fallback: { kind: 'mailer', mailer: 'first', followsDefault: true },
    });
    const saved = await app.request('/authentication/settings', {
      method: 'PATCH',
      headers: {
        cookie,
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify({
        revision: before.configuration!.revision,
        invitationMailer: 'second',
      }),
    });
    expect(saved.status).toBe(200);
    expect(app.application.config.get('users.invitations.mailer')).toBe(
      'second',
    );
    expect((await read()).registration.invitations).toMatchObject({
      mailer: { value: 'second', origin: { source: 'store' } },
      sender: { kind: 'mailer', mailer: 'second', followsDefault: false },
    });
    const users = app.application.container.resolve(userManagementServiceToken);
    const [invitation] = await users.invite({
      emails: ['invitee@example.test'],
      invitedBy: user.id,
    });
    expect(invitation.emailSent).toBe(true);
    expect(requests.at(-1)?.body.from).toBe('second@example.test');
  } finally {
    await app.close();
    await new Promise<void>((resolve) => receiver.close(() => resolve()));
  }
});
