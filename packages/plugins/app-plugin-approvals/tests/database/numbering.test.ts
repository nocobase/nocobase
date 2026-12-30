// Document numbers on a real database: when a document takes one, how concurrent submissions share the sequence, and
// where the number shows.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ApprovalNotice } from '../../server/engine/engine.js';
import { COLLECTIONS } from '../../shared/names.js';
import {
  approve,
  createEngineHarness,
  flowPackage,
  requestId,
  USERS,
  type EngineHarness,
} from '../support/engine.js';

vi.setConfig({
  testTimeout:
    process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle' ? 240_000 : 60_000,
});

let h: EngineHarness;
let now: Date;
const notices: ApprovalNotice[] = [];

beforeEach(async () => {
  notices.length = 0;
  // Already 2027 in Shanghai, still 2026 in UTC.
  now = new Date('2026-12-31T16:30:00Z');
  h = await createEngineHarness({
    clock: () => now,
    timeZone: 'Asia/Shanghai',
    notifier: {
      channelTypes: ['in-app'],
      send: async (batch) => void notices.push(...batch),
    },
  });
});

afterEach(() => h.destroy());

const returnable = approve('mgr', undefined, {
  actions: { return: ['applicant'] },
});

function numbered(
  numbering: string | undefined,
  approval: object = {},
  key = 'purchase',
  node = returnable,
) {
  const pkg = flowPackage({ nodes: [node] }, undefined, key);
  pkg.files.set(
    'approval.json',
    JSON.stringify({ name: 'Purchase', numbering, ...approval }),
  );
  return pkg;
}

const start = (key = 'purchase', id = requestId(), refKey?: string) =>
  h.engine.start({
    key,
    actor: { id: USERS.lin },
    requestId: id,
    submit: true,
    values: { title: 'Laptops', total: 1, supplier: 'Acme' },
    ...(refKey ? { refKey } : {}),
  });
const numberOf = async (id: string) => (await h.document(id)).documentNo;
const next = async (key?: string) => numberOf((await start(key)).documentId);

describe('document numbers', () => {
  it('takes a number on the first submission only and keeps it through later rounds and versions', async () => {
    await h.install(numbered('CG-{{YYYYMM}}-{{0000}}'));
    await h.install(numbered('HT{{00}}', {}, 'contract'));
    const id = await h.draft();
    expect(await numberOf(id)).toBeNull();
    await h.submit(id);
    expect(await h.document(id)).toMatchObject({
      documentNo: 'CG-202701-0001',
      title: 'Purchase CG-202701-0001',
    });
    // Another approval counts on its own.
    expect(await next('contract')).toBe('HT01');

    await h.act(id, USERS.mgr, 'return', { comment: 'Again' });
    await h.engine.resubmit({
      documentId: id,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    expect((await h.runs(id)).map((run) => run.documentNo)).toEqual([
      'CG-202701-0001',
      'CG-202701-0001',
    ]);
    await h.act(id, USERS.mgr, 'reject', { comment: 'No' });
    // A rejected document keeps its number, and a new version goes on from it, however it writes the month.
    await h.definitions.importPackage(
      numbered('PO-{{YYYY-MM}}-{{000}}', {
        title: '{{documentNo}}: {{title}}',
      }),
      { activate: true },
    );
    const second = (await start()).documentId;
    expect(await h.document(second)).toMatchObject({
      documentNo: 'PO-2027-01-002',
      title: 'PO-2027-01-002: Laptops',
    });
    expect(await numberOf(id)).toBe('CG-202701-0001');
    expect(
      notices.findLast((notice) => notice.type === 'todo')?.document.documentNo,
    ).toBe('PO-2027-01-002');

    now = new Date('2027-01-31T16:00:00Z');
    expect(await next()).toBe('PO-2027-02-001');
  });

  it('leaves approvals without numbering and their documents as they were', async () => {
    await h.install(numbered(undefined));
    const { documentId } = await start();
    expect(await h.document(documentId)).toMatchObject({
      documentNo: null,
      title: `Purchase #${documentId}`,
    });
    // Turning numbering on does not number a document that is resubmitted.
    await h.act(documentId, USERS.mgr, 'return', { comment: 'Again' });
    await h.definitions.importPackage(numbered('CG-{{0}}'), {
      activate: true,
    });
    await h.engine.resubmit({
      documentId,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    expect(await numberOf(documentId)).toBeNull();
    expect(await next()).toBe('CG-1');
  });

  it('gives concurrent submissions their own numbers without gaps, and a repeated request the same one', async () => {
    await h.install(numbered('CG-{{YYYY}}-{{0}}'));
    const repeated = requestId();
    const [first, again, ...others] = await Promise.all([
      start('purchase', repeated),
      start('purchase', repeated),
      ...Array.from({ length: 11 }, () => start()),
    ]);
    expect(again.documentId).toBe(first.documentId);
    const ids = [first, ...others].map(({ documentId }) => documentId);
    const numbers = await Promise.all(ids.map(numberOf));
    expect(new Set(numbers)).toEqual(
      new Set(Array.from({ length: 12 }, (_, index) => `CG-2027-${index + 1}`)),
    );
  });

  it('gives a number back when the submission fails, and none to a check before submitting', async () => {
    const nobody = approve('mgr', {
      type: 'role',
      params: { roles: ['purchaser'] },
    });
    await h.install(numbered('CG-{{00}}', {}, 'purchase', nobody));
    const id = await h.draft();
    await expect(h.submit(id)).rejects.toMatchObject({ code: 'NO_ASSIGNEE' });
    expect(await numberOf(id)).toBeNull();
    expect(
      await h.testDatabase.connection
        .repository(COLLECTIONS.numberCounters)
        .count({}),
    ).toBe(0);
    await h.definitions.importPackage(numbered('CG-{{00}}'), {
      activate: true,
    });
    await h.submit(id);
    expect(await numberOf(id)).toBe('CG-01');
  });

  it('skips a number an earlier format already gave out', async () => {
    await h.install(numbered('{{YYYY}}{{00}}'));
    const counters = h.testDatabase.connection.repository(
      COLLECTIONS.numberCounters,
    );
    expect(await next()).toBe('202701');
    await counters.updateMany({
      filter: { approvalKey: 'purchase' },
      values: { value: 100 },
    });
    expect(await next()).toBe('2027101');
    expect(await next()).toBe('2027102');
    await h.definitions.importPackage(numbered('{{YYYYMM}}{{0}}'), {
      activate: true,
    });
    // In October this format's first two numbers would be 2027101 and 2027102.
    now = new Date('2027-10-05T00:00:00Z');
    expect(await next()).toBe('2027103');
    expect(await next()).toBe('2027104');
  });

  it('finds a document by its number and by its id in tasks and lists', async () => {
    await h.install(numbered('CG-{{0000}}', { title: '{{title}}' }));
    const { documentId } = await start('purchase', undefined, 'order:1');
    await start('purchase', undefined, 'order:1');
    const listed = async (q: string) => {
      const query = { mine: false, q, page: 1, pageSize: 10 };
      const viewer = { id: USERS.admin, canView: true };
      const documents = await h.views.documents(viewer, query);
      // The documents of one business record are searched on a path of their own.
      const related = await h.views.documents(viewer, {
        ...query,
        refKey: 'order:1',
      });
      expect(related.data).toEqual(documents.data);
      const tasks = await h.views.tasks(
        { id: USERS.mgr },
        { box: 'pending', q, pageSize: 10 },
      );
      return [
        documents.data.map(({ id, documentNo }) => [id, documentNo]),
        tasks.data.map(({ document }) => [document.id, document.documentNo]),
      ];
    };
    const found = [[documentId, 'CG-0001']];
    expect(await listed('cg-0001')).toEqual([found, found]);
    expect(await listed(`#${documentId}`)).toEqual([found, found]);
    expect(await h.views.document(documentId, { id: USERS.lin })).toMatchObject(
      { id: documentId, documentNo: 'CG-0001' },
    );
  });
});
