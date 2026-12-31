import { createRequire } from 'node:module';
import { createServer, type Socket } from 'node:net';
import path from 'node:path';

import {
  NotificationTemplateRegistry,
  createDatabaseNotificationStore,
  createNotificationManager,
  createNotificationRegistry,
  type NotificationChannelConfigInput,
} from '@nocobase/app-plugin-notification';
import {
  MailSenderFactory,
  mailSenderFactoryToken,
} from '@nocobase/app-server/mailers';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import { createTestDatabase } from '@nocobase/app-testing/server';
import { createLogger } from '@nocobase/logging';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, expect, it, vi } from 'vitest';
import addressparser from 'nodemailer/lib/addressparser';

import { registerBuiltInNotificationProviders } from '../server/bootstrap.js';
import { emailMailbox, validateEmailMessage } from '../server/email/channel.js';
import { InlineJobExecutor } from './helpers/inline-job-executor.js';

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** The message validation of the `email`, `smtp` and `resend` channels, which accept a display name. */
const builtInEmailValidation = {
  validateMessage: (value: unknown) => validateEmailMessage(value),
};

it('validates native email addresses and accepts HTML-only messages', async () => {
  const channel = builtInEmailValidation;
  const input = {
    to: ['a@example.com', 'b@example.com'] as const,
    subject: 'Approved',
    html: '<p>Approved</p>',
  };
  const validated = channel.validateMessage(input);
  expect(validated.recipients).toEqual([
    { address: 'a@example.com' },
    { address: 'b@example.com' },
  ]);
  expect(validated.message).toMatchObject(input);
  expect(
    channel.validateMessage({
      ...input,
      to: 'Jane Doe <jane@example.com>',
      from: '"Billing" <billing@example.com>',
    }).recipients,
  ).toEqual([{ address: 'Jane Doe <jane@example.com>' }]);
  for (const to of [
    undefined,
    [],
    '',
    'bad',
    ['valid@example.com', 'bad'],
    'Jane <bad>',
    'Jane <jane@example.com',
    'Jane\r\nBcc: x@example.com <jane@example.com>',
    { type: 'user', id: '123' },
  ]) {
    expect(() => channel.validateMessage({ ...input, to })).toThrow();
  }
  for (const message of [
    { ...input, subject: '' },
    { ...input, html: undefined },
    { ...input, text: 12 },
  ])
    expect(() => channel.validateMessage(message)).toThrow();
  expect(
    channel.validateMessage({ ...input, actionUrl: 'javascript:alert(1)' })
      .message,
  ).not.toHaveProperty('actionUrl');
});

it('accepts exactly one mailbox per address, so a parser never splits it into several recipients', async () => {
  const channel = builtInEmailValidation;
  const message = { subject: 'Approved', text: 'Approved' };
  for (const address of [
    'jane@example.com',
    'Jane Doe <jane@example.com>',
    '"Doe, Jane" <jane@example.com>',
    '"Jane \\"JD\\" Doe" <jane@example.com>',
  ]) {
    expect(
      channel.validateMessage({ ...message, to: address }).recipients,
    ).toEqual([{ address }]);
    expect(addressparser(address)).toHaveLength(1);
  }
  for (const address of [
    'a@example.com, Team <b@example.com>',
    'a@example.com,b@example.com',
    'a@example.com; b@example.com',
    'Team: a@example.com, b@example.com;',
    'b@example.com <a@example.com>',
    'Jane, Doe <jane@example.com>',
    'Jane (b@example.com) <jane@example.com>',
    '"Jane" <a@example.com>, b@example.com',
  ])
    for (const field of ['to', 'from', 'replyTo'] as const)
      expect(
        () =>
          channel.validateMessage({
            to: 'jane@example.com',
            ...message,
            [field]: address,
          }),
        `${field}: ${address}`,
      ).toThrow();
});

it('reads the bare mailbox of an address with or without a display name', () => {
  expect(emailMailbox('alice@example.test')).toBe('alice@example.test');
  expect(emailMailbox('Alice Smith <alice@example.test>')).toBe(
    'alice@example.test',
  );
  expect(emailMailbox('"Smith, Alice" <alice@example.test>')).toBe(
    'alice@example.test',
  );
});

/** A local SMTP server that keeps each message's envelope recipients and its data. */
async function smtpServer() {
  const sockets = new Set<Socket>();
  const messages: Array<{ rcpt: string[]; data: string }> = [];
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.write('220 local.test ESMTP\r\n');
    let input = '';
    let data: string | undefined;
    let rcpt: string[] = [];
    socket.on('data', (chunk) => {
      input += chunk.toString();
      while (input.includes('\r\n')) {
        const end = input.indexOf('\r\n');
        const line = input.slice(0, end);
        input = input.slice(end + 2);
        if (data !== undefined && line !== '.') data += `${line}\r\n`;
        else if (data !== undefined) {
          messages.push({ rcpt, data });
          data = undefined;
          rcpt = [];
          socket.write('250 queued\r\n');
        } else if (line.startsWith('EHLO'))
          socket.write('250-local.test\r\n250 PIPELINING\r\n');
        else if (line.startsWith('RCPT TO:')) {
          rcpt.push(line.slice('RCPT TO:'.length));
          socket.write('250 ok\r\n');
        } else if (line === 'DATA') {
          data = '';
          socket.write('354 send data\r\n');
        } else if (line === 'QUIT') socket.end('221 bye\r\n');
        else socket.write('250 ok\r\n');
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('No SMTP port.');
  cleanups.push(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
  return { port: address.port, messages };
}

/** A notification manager over a fresh database, with the built-in providers and whatever `register` adds. */
async function notificationManager(
  channels: Record<string, NotificationChannelConfigInput>,
  container = new ServiceContainer(),
  register?: (registry: ReturnType<typeof createNotificationRegistry>) => void,
  kinds = new NotificationTemplateRegistry(),
) {
  const db = await createTestDatabase({
    migrations: [
      {
        packageName: '@nocobase/app-plugin-notification',
        directory: path.join(
          path.dirname(
            createRequire(import.meta.url).resolve(
              '@nocobase/app-plugin-notification/package.json',
            ),
          ),
          'database/migrations',
        ),
      },
    ],
  });
  cleanups.push(() => db.destroy());
  const registry = createNotificationRegistry();
  registerBuiltInNotificationProviders(registry);
  register?.(registry);
  const manager = createNotificationManager({
    database: db.database,
    store: createDatabaseNotificationStore(db.database),
    executor: new InlineJobExecutor(),
    logger: createLogger({ level: 'silent' }),
    registry,
    kinds,
    publicOrigin: 'https://tasks.example.test',
    publicBasePath: '/main',
    container,
    defaultLocale: () => 'en-US',
    config: { channels },
  });
  cleanups.push(() => manager.close());

  return manager;
}

it('includes the target once in plain text and as an escaped link in SMTP HTML', async () => {
  const smtp = await smtpServer();
  const container = new ServiceContainer();
  container.instance(userAdministrationServiceToken, {
    list: async () => ({
      items: [
        { id: 'alice', email: 'alice@example.test' },
        // An identity provider gave no address, so there is nowhere to send to.
        { id: 'bob', email: 'ou_bob@feishu.invalid' },
      ],
    }),
  } as never);
  const kinds = new NotificationTemplateRegistry();
  kinds.register({
    id: 'tasks.reminder',
    contributor: 'tasks',
    category: 'Tasks',
    name: 'Reminder',
    trigger: 'Task due',
    recipients: 'The assignee',
    businessRule: 'Once',
    locales: ['en-US'],
    languagePolicy: 'English',
    variables: [],
    sample: {},
    channels: { email: 'required' },
    content: ({ channelType, data, targetUrl }) => ({
      title: 'Reminder',
      body:
        channelType === 'email' && data.includeLink && targetUrl
          ? `Open ${targetUrl} by Friday.`
          : 'Task due.',
    }),
  });
  const manager = await notificationManager(
    {
      mail: {
        type: 'smtp',
        host: '127.0.0.1',
        port: smtp.port,
        secure: false,
        from: 'tasks@example.test',
      } as never,
    },
    container,
    undefined,
    kinds,
  );
  for (const includeLink of [true, false]) {
    const { send } = await manager.notify('tasks.reminder', {
      to: ['alice', 'bob'],
      data: { includeLink },
      target: { type: 'route', path: '/tasks/42' },
    });
    await vi.waitFor(async () =>
      expect(
        (await manager.getNotification(send!.notificationId))!.deliveries[0]
          .status,
      ).toBe('accepted'),
    );
  }
  expect(smtp.messages).toHaveLength(2);
  const messages = smtp.messages.map(({ data }) =>
    data.replaceAll('=\r\n', '').replaceAll('=3D', '='),
  );
  const url = 'https://tasks.example.test/main/tasks/42';
  expect(messages[0]).toContain('Open ' + url + ' by Friday.\r\n--');
  expect(messages[1]).toContain('Task due.\r\n\r\n' + url);
  for (const message of messages)
    expect(message).toContain('<a href="' + url + '">Reminder</a>');
});

const NAMED_RECIPIENTS = [
  'Alice Smith <alice@example.test>',
  '"Smith, Alice" <alice@example.test>',
] as const;

it.each(NAMED_RECIPIENTS)(
  'sends to %s with its display name on every email channel, and the delivery log files and masks it by the bare mailbox',
  async (to) => {
    const smtp = await smtpServer();
    const resendBodies: Array<Record<string, unknown>> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        resendBodies.push(JSON.parse(String(init.body)));
        return Response.json({ id: 'resend-message-1' });
      }),
    );
    const smtpConfig = {
      host: '127.0.0.1',
      port: smtp.port,
      secure: false,
      from: 'sender@example.test',
    };
    const container = new ServiceContainer();
    container.instance(
      mailSenderFactoryToken,
      new MailSenderFactory({
        default: 'shared',
        shared: { provider: 'smtp', ...smtpConfig },
      } as never),
    );
    const channels: Record<string, NotificationChannelConfigInput> = {
      mail: { type: 'email' } as never,
      smtp: { type: 'smtp', ...smtpConfig } as never,
      resend: {
        type: 'resend',
        apiKey: 're_synthetic',
        from: 'sender@example.test',
      } as never,
    };
    const manager = await notificationManager(channels, container);

    const message = { to, subject: 'Approved', text: 'Approved' };
    const sent = await manager.send({
      idempotencyKey: `named-${NAMED_RECIPIENTS.indexOf(to)}`,
      messages: { mail: message, smtp: message, resend: message } as never,
    });
    await vi.waitFor(async () => {
      const status = await manager.getNotification(sent.notificationId);
      expect(status!.deliveries.map((delivery) => delivery.status)).toEqual([
        'accepted',
        'accepted',
        'accepted',
      ]);
    });

    // Sending keeps the display name: in the To header over SMTP and in Resend's `to`.
    expect(smtp.messages).toHaveLength(2);
    for (const { rcpt, data } of smtp.messages) {
      expect(rcpt).toEqual(['<alice@example.test>']);
      expect(addressparser(/^To: (.*)$/mu.exec(data)![1]!)).toEqual(
        addressparser(to),
      );
    }
    expect(resendBodies).toHaveLength(1);
    expect(resendBodies[0]!.to).toBe(to);

    // The log finds every delivery by the bare mailbox and shows it masked, in the list and in each detail.
    const list = await manager.logs.listDeliveryLog(
      { search: 'alice@example.test' },
      10,
    );
    expect(list.map((entry) => entry.delivery.channelName).sort()).toEqual([
      'mail',
      'resend',
      'smtp',
    ]);
    const details = await Promise.all(
      list.map((entry) => manager.logs.getDelivery(entry.delivery.id)),
    );
    for (const shown of [
      ...list.map((entry) => entry.delivery),
      ...details.map((detail) => detail!.delivery),
    ])
      expect(shown.recipientKey).toBe('al***@example.test');
    const visible = JSON.stringify([list, details]);
    expect(visible).not.toContain('alice@example.test');
    expect(visible).not.toContain('Alice');
  },
);

it.each(['provider', 'type'] as const)(
  'keeps a legacy email Provider configured by %s to bare addresses, so its delivery log never holds a display name',
  async (key) => {
    const sent: string[] = [];
    const manager = await notificationManager(
      { legacy: { [key]: 'custom-email' } as never },
      undefined,
      (registry) =>
        registry.registerProvider({
          type: 'custom-email',
          messageType: 'email',
          async createProvider() {
            return {
              type: 'custom-email',
              async send(input) {
                sent.push((input.message as { to: string }).to);
                return { status: 'accepted' as const };
              },
            };
          },
        }),
    );
    const message = { subject: 'Approved', text: 'Approved' };
    for (const to of NAMED_RECIPIENTS)
      await expect(
        manager.send({
          idempotencyKey: `legacy-${key}-${NAMED_RECIPIENTS.indexOf(to)}`,
          messages: { legacy: { ...message, to } } as never,
        }),
      ).rejects.toThrow('Email to must contain valid email addresses.');

    const accepted = await manager.send({
      idempotencyKey: `legacy-${key}-bare`,
      messages: { legacy: { ...message, to: 'alice@example.test' } } as never,
    });
    await vi.waitFor(async () => {
      const status = await manager.getNotification(accepted.notificationId);
      expect(status!.deliveries.map((delivery) => delivery.status)).toEqual([
        'accepted',
      ]);
    });
    expect(sent).toEqual(['alice@example.test']);
    const list = await manager.logs.listDeliveryLog(
      { search: 'alice@example.test' },
      10,
    );
    expect(list).toHaveLength(1);
    const detail = await manager.logs.getDelivery(list[0]!.delivery.id);
    expect(list[0]!.delivery.recipientKey).toBe('al***@example.test');
    expect(detail!.delivery.recipientKey).toBe('al***@example.test');
    expect(JSON.stringify([list, detail])).not.toContain('Alice');
  },
);
