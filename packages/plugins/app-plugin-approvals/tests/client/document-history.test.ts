import { expect, it } from 'vitest';

import { formatPeople } from '../../client/lib/format.js';
import {
  eventPollInterval,
  returnedChanges,
} from '../../client/lib/document-history.js';
import type { ApprovalEventView } from '../../shared/views.js';

it('ui.detail.resubmitFields: highlights visible approver edits in the returned round', () => {
  const event: ApprovalEventView = {
    id: '1',
    runId: '2',
    runSeq: 2,
    nodeKey: 'review',
    nodeName: 'Review',
    taskId: '3',
    actor: null,
    viaAgent: false,
    action: 'return',
    at: '2026-12-02T10:00:00Z',
    data: {
      changes: {
        amount: { from: 120, to: 100 },
        calculated: { from: null, to: 105, computed: true },
      },
    },
  };
  expect(
    returnedChanges(
      [
        {
          ...event,
          runId: '1',
          data: { changes: { reason: { from: 'Old', to: 'New' } } },
        },
        {
          ...event,
          taskId: null,
          data: { changes: { name: { from: 'A', to: 'B' } } },
        },
        { ...event, data: { changes: {} } },
        event,
      ],
      '2',
    ),
  ).toEqual(new Set(['amount']));
});

it('names two of more than three people and counts only the rest', () => {
  const t = (key: string, values?: object) =>
    key === 'center.people.separator'
      ? ', '
      : `${key} ${JSON.stringify(values)}`;
  const people = ['Alex', 'Mia', 'Omar', 'Yuki'].map((nickname, index) => ({
    id: String(index),
    nickname,
  }));
  expect(formatPeople(t, people.slice(0, 3)).text).toBe('Alex, Mia, Omar');
  expect(formatPeople(t, people)).toEqual({
    text: 'center.people.more {"names":"Alex, Mia","count":2}',
    title: 'Alex, Mia, Omar, Yuki',
  });
});

it('backs off pending hook history, stops at completion or the retry limit and starts fresh for a new query', () => {
  expect(
    Array.from({ length: 10 }, (_, i) => eventPollInterval(true, i + 1)),
  ).toEqual([
    2000,
    4000,
    8000,
    16000,
    30000,
    30000,
    30000,
    30000,
    false,
    false,
  ]);
  expect(eventPollInterval(false, 2)).toBe(false);
  expect(eventPollInterval(true, 1)).toBe(2000);
});
