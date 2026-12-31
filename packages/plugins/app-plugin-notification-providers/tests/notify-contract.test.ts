import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import {
  MailSenderFactory,
  mailSenderFactoryToken,
} from '@nocobase/app-server/mailers';
import { ServiceContainer } from '@nocobase/service-provider';
import { expect, it, vi } from 'vitest';

import { ResendChannel } from '../server/email/providers/resend.js';
import { SmtpChannel } from '../server/email/providers/smtp.js';
import { EmailChannel } from '../server/email/reference.js';
import { DingTalkWebhookChannel } from '../server/im/providers/dingtalk.js';
import { WeComWebhookChannel } from '../server/im/providers/wecom.js';
import { FeishuWebhookChannel } from '../server/im/providers/feishu.js';

const content = {
  kind: 'approval.requested',
  category: 'approvals',
  title: 'Approve budget',
  body: 'Alice asks for approval.',
  key: 'request-1',
};

function container(withUsers: boolean) {
  const services = new ServiceContainer();
  services.instance(
    mailSenderFactoryToken,
    new MailSenderFactory({
      default: 'shared',
      shared: { provider: 'resend', apiKey: 'key', from: 'a@example.test' },
    }),
  );
  const list = vi.fn(async ({ userIds }: { userIds: readonly string[] }) => ({
    items: userIds
      .filter((id) => id !== 'nobody')
      .map((id) => ({ id, email: id === 'bob' ? null : `${id}@example.test` })),
  }));
  if (withUsers)
    services.instance(userAdministrationServiceToken, { list } as never);
  return { services, list };
}

it('resolves users to their account email and composes one email to them', async () => {
  const { services, list } = container(true);
  const email = new EmailChannel(
    { channelName: 'mail', container: services },
    { type: 'email' },
  );
  const external = email.resolveExternalRecipients([
    'Alice <a@example.test>',
    'b@example.test',
  ]);
  expect(external.map((r) => email.recipientKey(r))).toEqual([
    'a@example.test',
    'b@example.test',
  ]);
  expect(() =>
    email.resolveExternalRecipients(['a@example.test,b@example.test']),
  ).toThrow();
  const html = email.compose(
    {
      ...content,
      title: '<script>',
      body: '<img>&',
      target: { type: 'url', url: 'https://example.test/a?a=1&b=2' },
    },
    external,
  ).html;
  expect(html).toContain('&lt;script&gt;');
  expect(html).toContain('&lt;img&gt;&amp;');
  expect(html).toContain('href="https://example.test/a?a=1&amp;b=2"');
  const found = await email.resolveUsers(['alice', 'bob', 'nobody']);
  expect(Object.fromEntries(found)).toEqual({
    alice: [{ address: 'alice@example.test' }],
  });
  expect(list).toHaveBeenCalledWith(
    expect.objectContaining({ status: 'enabled', kind: 'person' }),
  );
  expect(
    email.compose({ ...content, html: '<p>Hi</p>' }, [
      { address: 'alice@example.test' },
    ]),
  ).toEqual({
    subject: 'Approve budget',
    to: ['alice@example.test'],
    text: 'Alice asks for approval.',
    html: '<p>Hi</p>',
  });
  await email.close?.();
});

const route = { type: 'route', path: '/approvals/42?tab=items#total' } as const;
const recipients = [{ address: 'alice@example.test' }];
const publicOrigin = 'https://apps.example.test:8443';

it('sends the rendered text and HTML unchanged on all email channels with a valid public origin', async () => {
  const context = {
    channelName: 'mail',
    container: container(false).services,
    publicOrigin: publicOrigin + '/',
    publicBasePath: '/main',
  };
  const channels = [
    new EmailChannel(context, { type: 'email' }),
    new SmtpChannel(context, {
      type: 'smtp',
      host: 'mail.example.test',
      port: 587,
      from: 'a@example.test',
    }),
    new ResendChannel(context, {
      type: 'resend',
      apiKey: 'key',
      from: 'a@example.test',
    }),
  ];
  try {
    for (const channel of channels) {
      expect(channel.diagnose()).toEqual([]);
      const message = channel.compose(
        { ...content, target: route, html: '<p>Hi</p>' },
        recipients,
      );
      expect(message.text).toBe(content.body);
      expect(message.html).toBe('<p>Hi</p>');
      const htmlOnly = channel.compose(
        {
          ...content,
          body: '',
          html: '<p>Details</p>',
          target: { type: 'url', url: 'https://docs.example.test/task' },
        },
        recipients,
      );
      expect(htmlOnly.text).toBe('');
      expect(htmlOnly.html).toBe('<p>Details</p>');
    }
  } finally {
    await Promise.all(channels.map((channel) => channel.close()));
  }
});

it.each([
  undefined,
  '',
  'invalid',
  'ftp://apps.example.test',
  'http://localhost:13000',
  'https://user:pass@apps.example.test',
  publicOrigin + '/path',
  publicOrigin + '?tenant=team',
  publicOrigin + '#fragment',
  'https://apps.example.test\\other',
])(
  'sends without a route link and keeps tests available for origin %s',
  async (origin) => {
    const email = new EmailChannel(
      {
        channelName: 'mail',
        container: container(false).services,
        publicOrigin: origin,
      },
      { type: 'email' },
    );
    try {
      const message = email.compose({ ...content, target: route }, recipients);
      expect(email.validateMessage(message).message.text).toBe(content.body);
      expect(email.diagnose()).toEqual([
        {
          message: expect.objectContaining({
            key: 'issues.emailOrigin',
            defaultValue: expect.stringMatching(
              /app\.publicOrigin.*APP_PUBLIC_ORIGIN/u,
            ),
          }),
        },
      ]);
    } finally {
      await email.close();
    }
  },
);

it('reaches nobody by email without the authentication plugin', async () => {
  const { services } = container(false);
  const email = new EmailChannel(
    { channelName: 'mail', container: services },
    { type: 'email' },
  );
  expect((await email.resolveUsers(['alice'])).size).toBe(0);
  await email.close?.();
});

it('summarizes channel settings without any secret', () => {
  const summaries = JSON.stringify([
    EmailChannel.summarize({ type: 'email', mailer: 'support' }),
    SmtpChannel.summarize({
      type: 'smtp',
      host: 'smtp.example.test',
      port: 465,
      secure: true,
      auth: { user: 'robot', pass: 'smtp-password' },
      from: 'robot@example.test',
    } as never),
    ResendChannel.summarize({
      type: 'resend',
      apiKey: 're_secret',
      from: 'robot@example.test',
    } as never),
    FeishuWebhookChannel.summarize({
      type: 'feishu-webhook',
      webhookUrl: 'https://open.feishu.cn/open-apis/bot/v2/hook/hook-token',
      secret: 'sign-secret',
    } as never),
    DingTalkWebhookChannel.summarize({
      type: 'dingtalk-webhook',
      webhookUrl: 'https://oapi.dingtalk.com/robot/send?access_token=tk',
    } as never),
    WeComWebhookChannel.summarize({
      type: 'wecom-webhook',
      webhookUrl:
        'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=wecom-key',
    }),
  ]);
  expect(summaries).toContain('https://qyapi.weixin.qq.com/…');
  expect(summaries).toContain('smtp.example.test:465');
  expect(summaries).toContain('https://open.feishu.cn/…');
  expect(summaries).not.toMatch(
    /smtp-password|re_secret|hook-token|sign-secret|access_token|wecom-key/u,
  );
  expect(EmailChannel.contributor).toBe(
    '@nocobase/app-plugin-notification-providers',
  );
  expect(
    DingTalkWebhookChannel.summarize({
      type: 'dingtalk-webhook',
      webhookUrl: 'https://oapi.dingtalk.com/robot/send?access_token=tk',
    } as never),
  ).toContainEqual({
    label: expect.objectContaining({ key: 'summary.signingSecret' }),
    value: 'not set',
    status: 'unset',
  });
  // Feishu calls its signing option signature verification, so its secret is labelled after it.
  expect(
    FeishuWebhookChannel.fields.find((field) => field.key === 'secret')?.label,
  ).toMatchObject({ key: 'summary.signatureVerificationSecret' });
  expect(
    DingTalkWebhookChannel.fields.find((field) => field.key === 'secret')
      ?.label,
  ).toMatchObject({ key: 'summary.signingSecret' });
  // A WeCom bot signs nothing, so nothing is asked for besides its address.
  expect(WeComWebhookChannel.fields.map(({ key }) => key)).toEqual([
    'webhookUrl',
  ]);
});

it('asks for the signing secret of a DingTalk robot without one', () => {
  const dingtalk = (secret?: string) =>
    new DingTalkWebhookChannel(
      { channelName: 'ops', container: new ServiceContainer() },
      {
        type: 'dingtalk-webhook',
        webhookUrl: 'https://oapi.dingtalk.com/robot/send?access_token=tk',
        ...(secret ? { secret } : {}),
      } as never,
    );
  expect(dingtalk().diagnose()).toEqual([
    {
      message: expect.objectContaining({ key: 'issues.dingtalkSecret' }),
    },
  ]);
  expect(dingtalk('sign-secret').diagnose()).toEqual([]);
});

it('composes a group message with the title, the body and an external link', () => {
  const feishu = new FeishuWebhookChannel(
    { channelName: 'ops', container: new ServiceContainer() },
    {
      type: 'feishu-webhook',
      webhookUrl: 'https://open.feishu.cn/open-apis/bot/v2/hook/x',
    } as never,
  );
  expect(
    feishu.compose({
      ...content,
      target: { type: 'url', url: 'https://example.test/a' },
    }),
  ).toEqual({
    title: 'Approve budget',
    text: 'Alice asks for approval.',
    target: { type: 'url', url: 'https://example.test/a' },
  });
  expect('resolveUsers' in feishu).toBe(false);
});
