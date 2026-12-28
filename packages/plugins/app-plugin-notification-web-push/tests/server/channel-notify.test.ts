import { expect, it, vi } from 'vitest';

import { pushSummary, WebPushChannel } from '../../server/channel.js';
import type { PushReadiness } from '../../server/service.js';
import { webPushServiceToken } from '../../server/tokens.js';

function channel(
  ready = true,
  base = '/',
  readiness: Partial<PushReadiness> = {},
) {
  const forUsers = vi.fn(async (userIds: readonly string[]) =>
    [
      { id: 'phone', userId: 'alice' },
      { id: 'laptop', userId: 'alice' },
      { id: 'tablet', userId: 'carol' },
    ].filter((row) => userIds.includes(row.userId)),
  );
  const service = {
    subscriptions: { ready, forUsers },
    base,
    readiness: (): PushReadiness => ({
      privateKey: true,
      keyStore: true,
      placeholderContact: false,
      ...readiness,
    }),
  };
  const context = {
    container: {
      resolve: (token: unknown) => {
        expect(token).toBe(webPushServiceToken);
        return service;
      },
    },
  };
  return { push: new WebPushChannel(context as never), forUsers };
}

it('resolves each user to their enabled devices in one lookup', async () => {
  const { push, forUsers } = channel();
  const found = await push.resolveUsers(['alice', 'bob', 'carol']);
  expect(Object.fromEntries(found)).toEqual({
    alice: [
      { id: 'phone', userId: 'alice' },
      { id: 'laptop', userId: 'alice' },
    ],
    carol: [{ id: 'tablet', userId: 'carol' }],
  });
  expect(forUsers).toHaveBeenCalledOnce();
});

it('reaches nobody while its keys are not ready', async () => {
  const { push, forUsers } = channel(false);
  expect((await push.resolveUsers(['alice'])).size).toBe(0);
  expect(forUsers).not.toHaveBeenCalled();
});

it('composes a push that opens the route, or the home page for an external link', () => {
  const { push } = channel();
  const device = { id: 'phone', userId: 'alice' };
  const base = {
    kind: 'approval.requested',
    category: 'approvals',
    title: 'Approve budget',
    body: 'Alice asks',
    key: 'request-1',
  };
  expect(
    push.compose({ ...base, target: { type: 'route', path: '/approvals/1' } }, [
      device,
    ]),
  ).toEqual({
    to: [device],
    title: 'Approve budget',
    body: 'Alice asks',
    url: '/approvals/1',
    dedupeKey: 'approval.requested:request-1',
  });
  expect(
    push.compose(
      { ...base, target: { type: 'url', url: 'https://example.com/x' } },
      [device],
    ).url,
  ).toBe('/');
});

it('opens routes inside a non-root base path, including the home page', () => {
  const { push } = channel(true, '/main');
  const device = { id: 'phone', userId: 'alice' };
  const content = { kind: 'task.assigned', title: 'Task', body: '', key: '1' };
  expect(
    push.compose(
      { ...content, target: { type: 'route', path: '/tasks/1?tab=a' } },
      [device],
    ).url,
  ).toBe('/main/tasks/1?tab=a');
  expect(push.compose(content, [device]).url).toBe('/main/');
  expect(
    push.compose(
      { ...content, target: { type: 'url', url: 'https://example.com' } },
      [device],
    ).url,
  ).toBe('/main/');
});

it('shortens long titles and bodies to fit the push payload without splitting emoji', () => {
  const { push } = channel(true, '/main');
  const message = push.compose(
    {
      kind: 'chat.message',
      title: `${'标'.repeat(199)}🙂🙂`,
      body: '😀'.repeat(2000),
      key: 'long',
      target: { type: 'route', path: '/chat' },
    },
    [{ id: 'phone', userId: 'alice' }],
  );
  expect(message.title.length).toBeLessThanOrEqual(200);
  expect(message.title.endsWith('…')).toBe(true);
  expect(message.body!.endsWith('😀…')).toBe(true);
  expect(message.body).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/u);
  const { to: _to, ...payload } = message;
  expect(
    Buffer.byteLength(JSON.stringify(payload), 'utf8'),
  ).toBeLessThanOrEqual(3993);
});

it('files each push delivery under its device id', () => {
  const { push } = channel();
  expect(push.recipientKey({ id: 'phone', userId: 'alice' })).toBe('phone');
  expect(push.recipientKey({ id: 'laptop', userId: 'alice' })).toBe('laptop');
});

it('tells a missing key and a placeholder contact apart, ignoring the key store', () => {
  const keys = (readiness: Partial<PushReadiness>) =>
    channel(true, '/', readiness)
      .push.diagnose()
      .map((issue) => [
        (issue.message as { key: string }).key,
        issue.blocksTest === true,
      ]);
  expect(keys({ privateKey: false, placeholderContact: true })).toEqual([
    ['issues.unconfigured', true],
    ['issues.placeholderContact', false],
  ]);
  expect(keys({ keyStore: false })).toEqual([]);
  expect(keys({})).toEqual([]);
});

it('summarizes the push setup without exposing keys or proxy credentials', () => {
  const lines = (readiness: PushReadiness) =>
    pushSummary(readiness).map(({ label, value, status }) => [
      (label as { key: string }).key,
      value,
      status,
    ]);
  expect(
    lines({
      privateKey: true,
      keyStore: true,
      placeholderContact: false,
      contact: 'mailto:o***@company.test',
      proxy: 'http://proxy.company.test:3128',
    }),
  ).toEqual([
    ['summary.privateKey', '••••••', 'set'],
    ['summary.contact', 'mailto:o***@company.test', undefined],
    ['summary.proxy', 'http://proxy.company.test:3128', undefined],
  ]);
  expect(
    lines({ privateKey: false, keyStore: false, placeholderContact: false }),
  ).toEqual([
    ['summary.privateKey', '••••••', 'unset'],
    ['summary.contact', '', 'unset'],
    ['summary.proxy', '', 'unset'],
  ]);
  const Bound = WebPushChannel.forApplication(() => ({
    privateKey: true,
    keyStore: true,
    placeholderContact: false,
  }));
  expect(Bound.type).toBe('web-push');
  expect(Bound.summarize()).toHaveLength(3);
});

it.each([
  ['PUSH_SUBSCRIPTION_EXPIRED', 'recipient', 'expired', undefined],
  ['PUSH_KEY_CHANGED', 'recipient', 'keyChanged', undefined],
  ['PUSH_NOT_CONFIGURED', 'configuration', 'notConfigured', 'push.privateKey'],
  ['PUSH_AUTH_REJECTED', 'authentication', 'authRejected', 'push.contact'],
  ['PUSH_ABORTED', 'timeout', undefined, undefined],
  // Logged before pushes had codes: a refused recipient has several causes, a network failure one.
  [undefined, 'recipient', undefined, undefined],
  [undefined, 'network', 'unreachable', undefined],
] as const)(
  'explains a failed push %s (%s) as %s, linked to the setting %s',
  (code, category, name, field) => {
    const guidance = WebPushChannel.describeError({ code, category });
    expect(guidance?.summary).toEqual(
      name && expect.objectContaining({ key: `errors.${name}.summary` }),
    );
    expect(guidance?.link?.path).toBe(
      field && `/settings/notifications?tab=runtime&field=${field}`,
    );
  },
);
