import type {
  ApprovalDocument,
  ApprovalDocumentSummary,
  ApprovalTaskView,
} from '../../shared/views.js';

export const ALICE = { id: '11', nickname: 'Alice' };
export const BOB = { id: '12', nickname: 'Bob' };

export function task(
  overrides: Partial<ApprovalTaskView> = {},
): ApprovalTaskView {
  return {
    id: '501',
    kind: 'main',
    status: 'pending',
    nodeKey: 'manager',
    nodeName: 'Manager',
    assignee: BOB,
    workStartedAt: null,
    comment: null,
    actedAt: null,
    createdAt: '2026-11-28T02:00:00.000Z',
    allowed: ['approve', 'reject', 'return', 'transfer', 'addSigners'],
    addSignersMode: 'next',
    returnTargets: [
      { target: 'applicant', name: 'Applicant' },
      { target: 'start', name: 'Start' },
    ],
    needsComment: { approve: false, reject: true, return: true },
    ...overrides,
  };
}

const actions: ApprovalDocument['actions'] = {
  submit: false,
  resubmit: false,
  edit: false,
  delete: false,
  cancel: false,
  comment: true,
  withdraw: { allowed: false },
  terminate: false,
  manage: false,
};

export function document(
  overrides: Partial<ApprovalDocument> = {},
): ApprovalDocument {
  const mine = task();
  return {
    id: '7',
    refKey: null,
    approvalKey: 'trip',
    name: 'Business trip',
    icon: 'plane',
    status: 'running',
    title: 'Trip to Berlin',
    summary: {},
    initiator: ALICE,
    version: { id: '3', no: 2 },
    run: {
      id: '90',
      revision: 0,
      seq: 1,
      status: 'running',
      currentNodeKey: 'manager',
      startedAt: '2026-11-28T01:00:00.000Z',
      endedAt: null,
      nodes: [
        {
          key: 'manager',
          name: 'Manager',
          type: 'approve',
          status: 'active',
          tasks: [mine],
        },
      ],
    },
    values: { reason: 'Customer visit', amount: 1200 },
    fields: [
      {
        name: 'reason',
        title: 'Reason',
        interface: 'string',
        permission: 'read',
      },
      {
        name: 'amount',
        title: 'Amount',
        interface: 'integer',
        permission: 'edit',
      },
    ],
    initialValues: { reason: 'Customer visit', amount: 1200 },
    myTasks: [mine],
    actions,
    ui: null,
    ...overrides,
  };
}

export function summary(
  overrides: Partial<ApprovalDocumentSummary> = {},
): ApprovalDocumentSummary {
  return {
    id: '7',
    approvalKey: 'trip',
    name: 'Business trip',
    icon: 'plane',
    title: 'Trip to Berlin',
    summary: { amount: 1200 },
    summaryTitles: { amount: 'Amount' },
    status: 'running',
    initiator: ALICE,
    versionNo: 2,
    currentNodeKey: 'manager',
    currentNodeName: 'Manager',
    startedAt: '2026-11-28T01:00:00.000Z',
    endedAt: null,
    ...overrides,
  };
}
