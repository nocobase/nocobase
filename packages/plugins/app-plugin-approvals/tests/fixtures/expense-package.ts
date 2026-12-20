// A small expense approval with test cases (docs/approval/spec/agent-and-dev.md section 5): the manager approves, the
// general manager too above 5000, then both finance members. The package-test tests change one thing at a time.
import type { ApprovalPackage } from '../../server/definitions/check.js';

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

export function expenseFiles(): Record<string, unknown> {
  return {
    'approval.json': {
      name: 'Expense',
      title: '{{title}}',
      summary: ['amount'],
    },
    'model.json': {
      fields: [
        { name: 'title', type: 'string' },
        { name: 'amount', type: 'decimal' },
        { name: 'financeNote', type: 'string' },
      ],
    },
    'flow.json': {
      start: { initiators: [{ type: 'role', params: { roles: ['staff'] } }] },
      nodes: [
        {
          key: 'mgr',
          type: 'approve',
          name: 'Manager',
          assignee: { type: 'role', params: { roles: ['manager'] } },
        },
        {
          key: 'amount',
          type: 'branch',
          name: 'Amount',
          branches: [
            {
              key: 'large',
              name: 'Large',
              when: 'values.amount > 5000',
              nodes: [
                {
                  key: 'gm',
                  type: 'approve',
                  name: 'General manager',
                  assignee: { type: 'role', params: { roles: ['gm'] } },
                },
              ],
            },
            { key: 'other', name: 'Other', else: true, nodes: [] },
          ],
        },
        {
          key: 'fin',
          type: 'approve',
          name: 'Finance',
          mode: 'all',
          assignee: { type: 'role', params: { roles: ['finance'] } },
        },
      ],
    },
    'permissions.json': {
      fields: {
        title: {
          start: 'req',
          resubmit: 'req',
          mgr: 'read',
          gm: 'read',
          fin: 'read',
        },
        amount: {
          start: 'req',
          resubmit: 'req',
          mgr: 'read',
          gm: 'read',
          fin: 'read',
        },
        financeNote: { mgr: 'hide', gm: 'read', fin: 'edit' },
      },
    },
    'tests/fixtures/people.json': {
      actors: {
        alice: { roles: ['staff'] },
        mike: { roles: ['manager'] },
        grace: { roles: ['gm'] },
        fiona: { roles: ['finance'] },
        frank: { roles: ['finance'] },
      },
      defaultApplicant: 'alice',
    },
    'tests/fixtures/documents.json': {
      small: { title: 'Taxi', amount: 320 },
    },
    'tests/approve/small.test.json': {
      title: 'A small claim',
      tags: ['smoke'],
      steps: [
        { action: 'submit', valuesFrom: 'small' },
        { expect: 'pendingExactly', tasks: { mgr: ['mike'] } },
        { action: 'approve', as: 'mike' },
        { action: 'approve', as: 'fiona', values: { financeNote: 'Checked' } },
        { action: 'approve', as: 'frank' },
        {
          expect: 'document',
          status: 'approved',
          data: { financeNote: 'Checked' },
        },
      ],
    },
    'tests/approve/amount-at-limit.test.json': {
      title: 'Exactly 5000 skips the general manager',
      steps: [
        { action: 'submit', valuesFrom: 'small', values: { amount: 5000 } },
        { action: 'approve', as: 'mike' },
        { expect: 'pendingExactly', tasks: { fin: ['fiona', 'frank'] } },
      ],
    },
  };
}

/** The package from files: objects as JSON, `undefined` leaves a file out. */
export function expensePackage(
  overrides: Record<string, unknown> = {},
  key = 'expense',
): ApprovalPackage {
  const files = new Map<string, string>();
  for (const [file, content] of Object.entries({
    ...expenseFiles(),
    ...overrides,
  }))
    if (content !== undefined)
      files.set(file, typeof content === 'string' ? content : json(content));
  return { key, files };
}
