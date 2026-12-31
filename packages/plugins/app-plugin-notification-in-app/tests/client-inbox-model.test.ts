import { describe, expect, it } from 'vitest';

import type { InboxItem } from '../client/api.js';
import {
  entriesOf,
  groupEntries,
  mergeWaiting,
  shownEntries,
  type InboxCategory,
  type InboxEntry,
  type InboxNotice,
} from '../client/inbox-page/model.js';
import { combineInboxSources } from '../client/inbox-page/extensions.js';
import {
  defaultInboxRegistry,
  fillableRegistry,
} from '../client/inbox-page/registry.js';
import type { InboxSource } from '../client/inbox-page/source.js';

const label = () => 'label';

const CATEGORIES: readonly InboxCategory[] = [
  {
    type: 'entries',
    id: 'decisions',
    label,
    title: label,
    empty: label,
    match: (entry) => entry.notice?.kind === 'decision',
    waits: true,
  },
  {
    type: 'entries',
    id: 'notifications',
    label,
    title: label,
    empty: label,
    match: () => true,
  },
];

function item(id: string, readAt?: string): InboxItem {
  return {
    id,
    deliveryId: `delivery-${id}`,
    notificationId: `notification-${id}`,
    title: id,
    body: '',
    category: 'approvals',
    ...(readAt ? { readAt } : {}),
    createdAt: '2026-11-22T00:00:00.000Z',
  };
}

function waitingApproval(readAt?: string): InboxEntry {
  const notice: InboxNotice = {
    notificationId: 'notification-approval',
    source: 'approvals',
    kind: 'decision',
    type: 'approval_requested',
    subject: null,
    decisionKey: 'approval-1',
    data: null,
    count: 1,
    resolvedAt: null,
    outcome: null,
  };
  return { item: item('approval', readAt), notice };
}

describe('inbox list model', () => {
  it('leaves a read waiting approval out of Unread but keeps it in To do and All', () => {
    // The server already narrowed the unread page; the waiting source lists the approval whatever its read state.
    const read = waitingApproval('2026-11-22T01:00:00.000Z');
    const unreadPage = entriesOf([item('fresh')], []);
    const groups = groupEntries(mergeWaiting([read], unreadPage), CATEGORIES);

    expect(
      shownEntries({ view: 'unread', kind: 'all' }, groups, CATEGORIES).map(
        (entry) => entry.item.id,
      ),
    ).toEqual(['fresh']);
    expect(
      shownEntries({ view: 'todo', kind: 'all' }, groups, CATEGORIES).map(
        (entry) => entry.item.id,
      ),
    ).toEqual(['approval']);
    expect(
      shownEntries({ view: 'all', kind: 'all' }, groups, CATEGORIES).map(
        (entry) => entry.item.id,
      ),
    ).toEqual(['approval', 'fresh']);
  });

  it('still lists an unread waiting approval in Unread', () => {
    const groups = groupEntries(
      mergeWaiting([waitingApproval()], []),
      CATEGORIES,
    );
    expect(
      shownEntries(
        { view: 'unread', kind: 'all', category: 'approvals' },
        groups,
        CATEGORIES,
      ).map((entry) => entry.item.id),
    ).toEqual(['approval']);
  });
});

describe('the categories sources can fill', () => {
  const notices = (): Promise<readonly InboxNotice[]> => Promise.resolve([]);
  const feed = { id: 'plans' } as never;
  it.each<[string, readonly InboxSource[], boolean, never[]?]>([
    ['no source', [], false],
    ['only refresh topics', [{ id: 'a', refreshTopics: ['a'] }], false],
    ['information only', [{ id: 'a', notices, noticeKinds: ['info'] }], false],
    ['any kind', [{ id: 'a', notices }], true],
    [
      'decisions from one of two',
      [
        { id: 'a', notices, noticeKinds: ['info'] },
        { id: 'b', notices, noticeKinds: ['decision'] },
      ],
      true,
    ],
    [
      'any kind from one of two',
      [
        { id: 'a', notices, noticeKinds: ['info'] },
        { id: 'b', notices },
      ],
      true,
    ],
    ['a feed of decisions', [], true, [feed]],
  ])('with %s', (_name, sources, offered, feeds = []) => {
    const { categories } = fillableRegistry(
      { ...defaultInboxRegistry, feeds },
      combineInboxSources(sources),
    );
    expect(categories?.map(({ id }) => id)).toEqual(
      offered ? ['decision', 'today', 'info'] : ['today', 'info'],
    );
  });
});
