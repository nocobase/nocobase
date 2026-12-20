import { expect, it } from 'vitest';

import { returnedChanges } from '../../client/lib/document-history.js';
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
