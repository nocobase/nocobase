import * as transports from '@nocobase/mailer';
import { createServer } from 'node:http';
import { afterEach, expect, it, vi } from 'vitest';
import { createTestApp } from '@nocobase/app-testing/server';
import { DatabaseProvider } from '@nocobase/app-server/database';
import { AuthenticationProvider } from '@nocobase/app-plugin-authentication/server';
import {
  notificationServiceToken,
  type NotificationLogEvent,
} from '@nocobase/notification';
import { databaseManagerToken } from '@nocobase/db';
import type { AppConfig } from '@nocobase/app-server/config';
import { UsersProvider } from '../server/providers/users.js';
import { userManagementServiceToken } from '../server/tokens.js';
import { createNotificationServer } from './fixtures/mail-app/server/notification-standalone.js';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('drains real Auth, invitation bookkeeping and Notification Jobs, each closing only its own sender, before database shutdown', async () => {
  const events: string[] = [];
  const gates = {
    auth: Promise.withResolvers<void>(),
    users: Promise.withResolvers<void>(),
    notification: Promise.withResolvers<void>(),
  };
  const acknowledgements = {
    auth: Promise.withResolvers<void>(),
    users: Promise.withResolvers<void>(),
    notification: Promise.withResolvers<void>(),
  };
  const received: string[] = [];
  const roleOf = (subject: string): keyof typeof gates =>
    subject === 'Shutdown notification'
      ? 'notification'
      : subject.includes('Reset your password')
        ? 'auth'
        : 'users';
  const createTransport = transports.createMailTransport;
  vi.spyOn(transports, 'createMailTransport').mockImplementation((config) => {
    const transport = createTransport(config);
    // Each consumer owns an exclusive sender, so each transport serves exactly one role.
    let owner = 'unused';
    return {
      async send(message, options) {
        const role = roleOf(message.subject);
        owner = role;
        const result = await transport.send(message, options);
        events.push(`submitted:${role}`);
        await gates[role].promise;
        events.push(`completed:${role}`);
        return result;
      },
      async close() {
        events.push(`${owner}:transport:closing`);
        await transport.close();
        events.push(`${owner}:transport:closed`);
      },
    };
  });
  for (const [role, Provider] of [
    ['users', UsersProvider],
    ['auth', AuthenticationProvider],
    ['database', DatabaseProvider],
  ] as const) {
    const close = Provider.prototype.shutdown;
    vi.spyOn(Provider.prototype, 'shutdown').mockImplementation(
      async function () {
        events.push(`${role}:stopping`);
        await close.call(this);
        events.push(`${role}:stopped`);
      },
    );
  }
  const receiver = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const message = JSON.parse(Buffer.concat(chunks).toString()) as {
      subject: string;
    };
    const role = roleOf(message.subject);
    received.push(role);
    await acknowledgements[role].promise;
    if (response.destroyed) return;
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ id: 'synthetic-id' }));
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
    createServer: createNotificationServer,
    config: {
      mailers: {
        default: 'main',
        jobs: {
          provider: 'resend',
          apiKey: 'synthetic-jobs',
          from: 'jobs@example.test',
        },
        main: {
          provider: 'resend',
          apiKey: 'synthetic-key',
          from: 'sender@example.test',
        },
      },
      notification: {
        channels: { 'system-email': { type: 'email', mailer: 'jobs' } },
      },
      logging: {
        level: 'silent',
        file: { enabled: false },
        console: { enabled: false },
      },
      jobs: { default: 'memory', backends: { memory: { adapter: 'memory' } } },
    },
  });
  const json = (body: object) => ({
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify(body),
  });
  let shutdown: Promise<void> | undefined;
  try {
    const signedUp = await app.request(
      '/auth/sign-up/email',
      json({
        name: 'Inviter',
        email: 'inviter@example.test',
        password: 'synthetic-password',
      }),
    );
    expect(signedUp.status).toBe(200);
    const { user } = (await signedUp.json()) as { user: { id: string } };
    const users = app.application.container.resolve(userManagementServiceToken);
    const invite = users
      .invite({ emails: ['invitee@example.test'], invitedBy: user.id })
      .then((result) => {
        events.push('invitation:recorded');
        return result;
      });
    expect(
      (
        await app.request(
          '/auth/request-password-reset',
          json({
            email: 'inviter@example.test',
            redirectTo: 'http://localhost/main/reset-password',
          }),
        )
      ).status,
    ).toBe(200);
    const notifications = app.application.container.resolve(
      notificationServiceToken,
    );
    await notifications.send({
      idempotencyKey: 'shutdown',
      to: { channel: 'system-email' },
      message: {
        to: 'recipient@example.test',
        subject: 'Shutdown notification',
        text: 'Synthetic',
      },
    });
    await vi.waitFor(() => expect(received).toHaveLength(3));
    expect(
      events.filter((event) => event.startsWith('submitted:')),
    ).toHaveLength(0);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    shutdown = app.application.shutdown();
    acknowledgements.notification.resolve();
    gates.notification.resolve();
    await vi.waitFor(() => expect(events).toContain('users:stopping'));
    expect(
      (await notifications.getByIdempotencyKey('shutdown'))?.summary.accepted,
    ).toBe(1);
    await vi.advanceTimersByTimeAsync(5001);
    expect(events).not.toContain('users:stopped');
    expect(events).not.toContain('database:stopping');
    expect(events).toContain('users:transport:closing');
    // A send admitted before shutdown may still need to resolve its template.
    const render = (template: string) =>
      notifications.templates.render({
        template,
        locale: 'en-US',
        data: { app: 'Workspace' },
      });
    await expect(render('users.invitation')).resolves.toMatchObject({
      title: expect.stringContaining('Workspace'),
    });
    await expect(
      users.invite({ emails: ['late@example.test'], invitedBy: user.id }),
    ).rejects.toThrow(/stopping/u);
    gates.users.resolve();
    const [invitation] = await invite;
    expect(invitation.emailSent).toBe(false);
    await vi.waitFor(() => expect(events).toContain('auth:stopping'));
    await vi.advanceTimersByTimeAsync(5001);
    expect(events).not.toContain('auth:stopped');
    expect(events).toContain('auth:transport:closing');
    expect(notifications.templates.get('users.invitation')).toBeUndefined();
    for (const id of ['auth.password-reset', 'auth.email-verification']) {
      await expect(render(id)).resolves.toMatchObject({
        title: expect.stringContaining('Workspace'),
      });
    }
    expect(events.indexOf('users:transport:closing')).toBeLessThan(
      events.indexOf('completed:users'),
    );
    gates.auth.resolve();
    await shutdown;
    expect(notifications.templates.get('auth.password-reset')).toBeUndefined();
    expect(
      notifications.templates.get('auth.email-verification'),
    ).toBeUndefined();
    expect(events.indexOf('invitation:recorded')).toBeLessThan(
      events.indexOf('database:stopping'),
    );
    expect(events.indexOf('completed:auth')).toBeLessThan(
      events.indexOf('database:stopping'),
    );
    expect(events.indexOf('completed:notification')).toBeLessThan(
      events.indexOf('database:stopping'),
    );
    expect(events.indexOf('completed:notification')).toBeLessThan(
      events.indexOf('notification:transport:closing'),
    );
    expect(events.indexOf('auth:transport:closing')).toBeLessThan(
      events.indexOf('completed:auth'),
    );
    for (const role of ['notification', 'users', 'auth'])
      expect(events.indexOf(`completed:${role}`)).toBeLessThan(
        events.indexOf('database:stopping'),
      );
    expect(
      events.filter((event) => event.endsWith(':transport:closing')).sort(),
    ).toEqual([
      'auth:transport:closing',
      'notification:transport:closing',
      'users:transport:closing',
    ]);
    expect(received).toHaveLength(3);
  } finally {
    for (const gate of [
      ...Object.values(gates),
      ...Object.values(acknowledgements),
    ])
      gate.resolve();
    vi.useRealTimers();
    await shutdown;
    await app.close();
    receiver.closeAllConnections();
    await new Promise<void>((resolve) => receiver.close(() => resolve()));
  }
});

it.each(['direct', 'explicit', 'independent', 'inline'])(
  'applies edited account and invitation templates on the next %s emails without delivery records',
  async (mode) => {
    const messages: {
      subject: string;
      text: string;
      html: string;
      from: string;
    }[] = [];
    vi.stubGlobal('fetch', async (_url: string, options: RequestInit) => {
      messages.push(JSON.parse(String(options.body)));
      return Response.json({ id: 'synthetic-submission' });
    });
    const mailer = {
      provider: 'resend',
      apiKey: 'synthetic-key',
      from: 'sender@example.test',
    };
    const explicit =
      mode === 'explicit' || mode === 'independent' ? { mailer: 'main' } : {};
    const app = await createTestApp({
      createServer: createNotificationServer,
      config: {
        config: { store: { type: 'memory' } },
        mailers: {
          default: 'main',
          main: mailer,
          other: { ...mailer, from: 'other@example.test' },
        },
        auth: {
          emailAndPassword: { enabled: true, requireEmailVerification: true },
          passwordReset: {
            enabled: true,
            ...explicit,
          },
          ...(mode === 'inline'
            ? { email: { ...mailer, from: 'inline@example.test' } }
            : {}),
        },
        users: {
          invitations: explicit,
        },
        notification: {
          channels: {
            disabled: { type: 'email', enabled: false },
            'system-email': {
              type: 'email',
              ...(mode === 'explicit'
                ? { mailer: 'main' }
                : mode === 'independent'
                  ? { mailer: 'other' }
                  : {}),
            },
          },
        },
        jobs: {
          default: 'memory',
          backends: { memory: { adapter: 'memory' } },
        },
        logging: {
          level: 'silent',
          file: { enabled: false },
          console: { enabled: false },
        },
      },
    });
    try {
      const { container } = app.application;
      const service = container.resolve(notificationServiceToken);
      const events: NotificationLogEvent[] = [];
      service.logs.addSink({
        name: 'test',
        write(event) {
          events.push(event);
        },
      });
      const ids = [
        'auth.email-verification',
        'auth.password-reset',
        'users.invitation',
      ];
      for (const template of ids) {
        const view = service.templates.get(template);
        expect(view?.deliveryMode).toBe('direct-only');
        expect(view?.policies).toBeUndefined();
        expect(view?.category).toEqual(
          service.templates.get('users.invitation')?.category,
        );
        expect(view?.locales).toHaveLength(12);
        expect(() =>
          service.send({
            template,
            to: { channel: 'system-email', recipients: ['mail@example.test'] },
          }),
        ).toThrow(
          expect.objectContaining({
            code: 'NOTIFICATION_TEMPLATE_DIRECT_ONLY',
          }),
        );
        const key = { template, locale: 'en-US' };
        const edit = await service.templates.save({
          ...key,
          expectedRevision: 0,
          title: 'Edited ' + template,
          body: 'New <script> {{app}} {{url}}',
        });
        expect(edit.status).toBe('saved');
        expect((await service.templates.preview(key))?.content.title).toBe(
          'Edited ' + template,
        );
      }
      const json = (body: object) => ({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(body),
      });
      const email = 'inviter@example.test';
      const signed = await app.request(
        '/auth/sign-up/email',
        json({ name: 'Inviter', email, password: 'synthetic-password' }),
      );
      expect(signed.status).toBe(200);
      const { user } = (await signed.json()) as { user: { id: string } };
      await vi.waitFor(() => expect(messages).toHaveLength(1));
      expect(
        (await app.request('/auth/request-password-reset', json({ email })))
          .status,
      ).toBe(200);
      await vi.waitFor(() => expect(messages).toHaveLength(2));
      const users = container.resolve(userManagementServiceToken);
      const invite = async (email: string) =>
        users.invite({ emails: [email], invitedBy: user.id });
      expect((await invite('first@example.test'))[0].emailSent).toBe(true);
      expect(messages.map((m) => m.subject)).toEqual(
        ids.map((id) => 'Edited ' + id),
      );
      for (const m of messages) {
        expect(m.text).toContain('New <script>');
        expect(m.text).toContain('http://localhost');
        expect(m.html).toContain('&lt;script&gt;');
        expect(m.html).not.toContain('<script>');
      }
      if (mode === 'inline')
        expect(messages.map((m) => m.from)).toEqual([
          'inline@example.test',
          'inline@example.test',
          mailer.from,
        ]);
      const expected =
        mode === 'direct' || mode === 'explicit'
          ? ids
          : mode === 'inline'
            ? ids.slice(2)
            : [];
      await vi.waitFor(() =>
        expect(events.map((event) => event.template)).toEqual(expected),
      );
      expect(
        events.every(
          (event) =>
            event.mode === 'direct' &&
            event.status === 'accepted' &&
            event.channel === 'system-email',
        ),
      ).toBe(true);
      expect(JSON.stringify(events)).not.toMatch(/http|@|Edited|script/u);
      if (mode === 'direct') {
        const config = app.application.config as AppConfig;
        await config.update(
          [{ op: 'set', path: 'mailers.default', value: 'other' }],
          { expectedRevision: config.revisions().store! },
        );
        await invite('second@example.test');
        expect(messages[3].from).toBe('other@example.test');
        await config.update(
          [
            {
              op: 'set',
              path: 'mailers.other',
              value: { ...mailer, apiKey: 'rotated', from: 'new@example.test' },
            },
          ],
          { expectedRevision: config.revisions().store! },
        );
        await invite('third@example.test');
        expect(messages[4].from).toBe('new@example.test');
        await app.request('/auth/request-password-reset', json({ email }));
        await vi.waitFor(() =>
          expect(messages[5]?.from).toBe('new@example.test'),
        );
        expect(messages[5].subject).toBe('Edited auth.password-reset');
      }
      const db = container.resolve(databaseManagerToken).connection();
      for (const table of [
        'notificationDispatches',
        'notificationDeliveries',
        'notificationDeliveryAttempts',
      ]) {
        expect(await db.query.selectFrom(table).selectAll().execute()).toEqual(
          [],
        );
      }
      for (const template of ids)
        expect(
          (
            await service.templates.reset({
              template,
              locale: 'en-US',
              expectedRevision: 1,
            })
          ).status,
        ).toBe('saved');
    } finally {
      await app.close();
    }
  },
);
