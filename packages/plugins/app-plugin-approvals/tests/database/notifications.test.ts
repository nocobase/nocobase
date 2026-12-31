import { expect, it, vi } from 'vitest';
import {
  approve,
  createEngineHarness,
  flowPackage,
  USERS,
} from '../support/engine.js';
import * as people from '../../server/notifications/people.js';
import type { ApprovalNotice } from '../../server/engine/engine.js';

it('notice.transitions: notifies todo tasks, copies, and final approval in order', async ({
  onTestFinished,
}) => {
  const notices: ApprovalNotice[] = [];
  const h = await createEngineHarness({
    notifier: {
      channelTypes: ['in-app'],
      send(batch) {
        notices.push(...batch);
        return Promise.resolve();
      },
    },
  });
  onTestFinished(() => h.destroy());
  const pkg = flowPackage(
    {
      nodes: [
        approve('first', { type: 'env' }),
        approve('second', { type: 'env' }),
        {
          key: 'receipt',
          type: 'cc',
          to: [{ type: 'applicant' }],
        },
      ],
    },
    {
      start: { users: [] },
      nodes: {
        first: { users: ['li.min'] },
        second: { users: ['liu.zong'] },
      },
    },
  );
  await h.install(pkg);
  const id = await h.draft();
  await h.submit(id);
  expect(notices.map((n) => [n.type, n.nodeKey, n.userIds])).toEqual([
    ['todo', 'first', [USERS.li]],
  ]);
  await h.act(id, USERS.li, 'approve', { comment: 'Reviewed' });
  expect(notices.slice(1).map((n) => [n.type, n.nodeKey, n.userIds])).toEqual([
    ['todo', 'second', [USERS.liu]],
  ]);
  await h.act(id, USERS.liu, 'approve');
  expect(notices.slice(2).map((n) => [n.type, n.nodeKey, n.userIds])).toEqual([
    ['cc', 'receipt', [USERS.lin]],
    ['approved', null, [USERS.lin]],
  ]);
  expect(
    (await h.tasks(id)).filter((t) => t.kind === 'cc').map((t) => t.nodeKey),
  ).toEqual(['receipt']);
});

it('shares the applicant profile within a parallel task operation', async ({
  onTestFinished,
}) => {
  const h = await createEngineHarness({
    notifier: { channelTypes: ['in-app'], async send() {} },
  });
  onTestFinished(() => h.destroy());
  await h.install(
    flowPackage(
      { nodes: [approve('team', { type: 'env' }, { mode: 'all' })] },
      {
        start: { users: [] },
        nodes: { team: { users: ['li.min', 'liu.zong'] } },
      },
    ),
  );
  const id = await h.draft();
  const profile = vi.spyOn(people, 'noticePerson');
  onTestFinished(() => profile.mockRestore());
  await h.submit(id);
  expect(profile.mock.calls.map(([, user]) => user)).toEqual([USERS.lin]);
});
