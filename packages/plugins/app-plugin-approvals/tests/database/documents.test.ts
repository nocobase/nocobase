import { afterEach, describe, expect, it, vi } from 'vitest';

import { fieldChanges } from '../../server/documents/changes.js';
import { documentLifecycle } from '../../server/documents/lifecycle.js';
import { COLLECTIONS, lifecycleDefinitionName } from '../../shared/names.js';
import {
  approve,
  createEngineHarness,
  flowPackage,
  requestId,
  USERS,
  type EngineHarness,
} from '../support/engine.js';

if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 120_000 });

let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

async function engine(): Promise<EngineHarness> {
  const harness = await createEngineHarness();
  cleanup = () => harness.destroy();
  return harness;
}

describe('documents', () => {
  it('one lifecycle on the documents table, with the seven states and nine transitions', async () => {
    const definition = documentLifecycle();
    expect(definition.name).toBe(lifecycleDefinitionName());
    expect(definition.collection).toBe(COLLECTIONS.documents);
    expect(definition.states).toEqual([
      'draft',
      'running',
      'returned',
      'approved',
      'rejected',
      'withdrawn',
      'terminated',
    ]);
    expect(
      Object.fromEntries(
        [...definition.transitions].map(([name, transition]) => [
          name,
          [[...transition.from], [...transition.to], transition.manual],
        ]),
      ),
    ).toEqual({
      submit: [['draft'], ['running'], true],
      withdraw: [['running'], ['returned'], true],
      cancelByNode: [['running'], ['withdrawn'], false],
      cancel: [['returned'], ['withdrawn'], true],
      resubmit: [['returned'], ['running'], true],
      approve: [['running'], ['approved'], false],
      reject: [['running'], ['rejected'], false],
      return: [['running'], ['returned'], false],
      terminate: [['running', 'returned'], ['terminated'], true],
    });
  });

  it('data.document data.document.resubmit: keeps independent snapshots and hidden edits after return and resubmit', async () => {
    const h = await engine();
    const pkg = flowPackage({ nodes: [approve('mgr')] });
    const files = new Map(pkg.files);
    files.set(
      'permissions.json',
      JSON.stringify({
        fields: {
          title: { start: 'edit', resubmit: 'edit', mgr: 'read' },
          note: { mgr: 'edit' },
        },
      }),
    );
    await h.install({ ...pkg, files });
    const title = 'Chairs';
    const note = '页'.repeat(2000);
    const { documentId: id } = await h.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      submit: true,
      values: { title },
    });
    await h.act(id, USERS.mgr, 'return', {
      target: 'applicant',
      comment: 'Add a quote',
      values: { note },
    });
    await expect(
      h.engine.resubmit({
        documentId: id,
        actor: { id: USERS.lin },
        requestId: 'forged',
        values: { note: 'overwrite' },
      }),
    ).rejects.toMatchObject({ code: 'FIELD_NOT_WRITABLE' });
    expect(JSON.parse((await h.document(id)).data)).toMatchObject({
      title,
      note,
    });
    expect(await h.runs(id)).toHaveLength(1);
    await h.engine.resubmit({
      documentId: id,
      actor: { id: USERS.lin },
      requestId: 'resubmit',
      values: { title: 'Chairs and desks' },
    });
    await h.act(id, USERS.mgr, 'approve');
    await expect(
      h.engine.resubmit({
        documentId: id,
        actor: { id: USERS.lin },
        requestId: 'resubmit',
        values: { title: 'Chairs and desks' },
      }),
    ).resolves.toMatchObject({ replayed: true, status: 'approved' });
    const document = await h.document(id);
    expect(document.status).toBe('approved');
    expect(document.refKey).toBe('purchases:Chairs and desks');
    expect(JSON.parse(document.data)).toMatchObject({
      title: 'Chairs and desks',
      note,
    });
    expect(
      (await h.runs(id)).map((run) => JSON.parse(run.initialData)),
    ).toEqual([{ title }, { title: 'Chairs and desks', note }]);
    expect(
      (await h.events(id)).find((event) => event.action === 'return')?.data,
    ).toMatchObject({
      changes: { note: { from: null, to: note } },
    });
  });
});

describe('D22 decisions', () => {
  it('data.document.diff: equal structured fields are omitted and computed values are marked', () => {
    expect(
      fieldChanges(
        { amount: 3, total: 6, details: { a: 1, b: 2 } },
        { amount: 4, total: 6, details: { b: 2, a: 1 } },
        { amount: 4, total: 8, details: { b: 2, a: 1 } },
      ),
    ).toEqual({
      amount: { from: 3, to: 4 },
      total: { from: 6, to: 8, computed: true },
    });
  });

  it('data.document.blindCheck: a countersigner refreshes before deciding and routing uses the merged values', async () => {
    const h = await engine();
    const pkg = flowPackage({
      nodes: [
        approve(
          'review',
          { type: 'role', params: { roles: ['office'] } },
          { mode: 'all' },
        ),
        {
          key: 'route',
          type: 'branch',
          name: 'Amount',
          branches: [
            {
              key: 'high',
              when: 'values.total > 100',
              nodes: [approve('mgr')],
            },
            { key: 'other', else: true, nodes: [] },
          ],
        },
      ],
    });
    const files = new Map(pkg.files);
    files.set(
      'permissions.json',
      JSON.stringify({
        fields: {
          title: {
            start: 'edit',
            resubmit: 'read',
            review: 'edit',
            mgr: 'read',
          },
          total: { start: 'edit', review: 'edit', mgr: 'read' },
        },
      }),
    );
    await h.install({ ...pkg, files });
    const { documentId: id } = await h.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      submit: true,
      values: { title: 'Before', total: 50 },
    });
    const [opened] = await h.runs(id);
    const second = await h.taskOf(id, USERS.off2);
    await h.act(id, USERS.off1, 'approve', {
      revision: opened!.revision,
      values: { title: 'After', total: 200 },
    });
    const approveSecond = (revision: number) =>
      h.engine.act(
        String(second.id),
        'approve',
        { id: USERS.off2 },
        {
          requestId: requestId(),
          revision,
        },
      );
    await expect(approveSecond(opened!.revision)).rejects.toMatchObject({
      code: 'DOCUMENT_CHANGED',
    });
    const [latest] = await h.runs(id);
    expect(latest!.title).toContain('After');
    expect(JSON.parse(latest!.initialData)).toEqual({
      title: 'Before',
      total: '50',
    });
    expect(JSON.parse((await h.document(id)).data)).toEqual({
      title: 'After',
      total: '200',
    });
    expect(
      (await h.events(id))
        .filter((event) => event.action === 'approve')
        .map((event) => event.data),
    ).toEqual([
      {
        comment: null,
        changes: {
          title: { from: 'Before', to: 'After' },
          total: { from: '50', to: '200' },
        },
      },
    ]);
    await approveSecond(latest!.revision);
    expect(await h.pending(id)).toEqual({ mgr: [USERS.mgr] });
  });
});
