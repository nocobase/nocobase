import { expect, it, vi } from 'vitest';

import { WebPushChannel } from '../../server/channel.js';
import { webPushServiceToken } from '../../server/tokens.js';

function channel(
  ready = true,
  base = '/',
  readiness = { configured: true, placeholderContact: false },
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
    readiness: () => readiness,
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

it('turns the channel test off until a VAPID key is set and warns about a placeholder contact', () => {
  const unconfigured = channel(true, '/', {
    configured: false,
    placeholderContact: true,
  }).push.diagnose();
  expect(unconfigured).toEqual([
    {
      message: expect.objectContaining({ key: 'issues.unconfigured' }),
      blocksTest: true,
    },
  ]);
  expect(
    channel(true, '/', {
      configured: true,
      placeholderContact: true,
    }).push.diagnose(),
  ).toEqual([
    { message: expect.objectContaining({ key: 'issues.placeholderContact' }) },
  ]);
  expect(channel().push.diagnose()).toEqual([]);
});
