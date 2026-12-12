import type { NotificationChannelContext } from '@nocobase/app-plugin-notification';
import { expect, it } from 'vitest';
import addressparser from 'nodemailer/lib/addressparser';
import { createEmailChannelDefinition } from '../server/email/channel.js';

it('validates native email addresses and accepts HTML-only messages', async () => {
  const channel = await createEmailChannelDefinition().createChannel(
    { logger: {} } as NotificationChannelContext,
    { provider: 'smtp', host: 'localhost', port: 587 },
  );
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
  const channel = await createEmailChannelDefinition().createChannel(
    { logger: {} } as NotificationChannelContext,
    { provider: 'smtp', host: 'localhost', port: 587 },
  );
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
