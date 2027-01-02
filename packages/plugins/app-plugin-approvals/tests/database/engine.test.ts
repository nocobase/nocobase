// M1.2 / M2.1 engine against a real database: the scenarios of docs/approval/spec/scenarios/engine.md and the
// automated tests engine.md section 10 asks for.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COLLECTIONS } from '../../shared/names.js';
import { ApprovalFlowsError } from '../../server/errors.js';
import {
  approve,
  createEngineHarness,
  flowPackage,
  handle,
  requestId,
  USERS,
  type EngineHarness,
} from '../support/engine.js';

if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 240_000 });
else vi.setConfig({ testTimeout: 60_000 });

import type { DatabaseConnection } from '@nocobase/db';
import { randomUUID } from 'node:crypto';
import { ApprovalManagement } from '../../server/definitions/management.js';
import { checkContext } from '../fixtures/approval-package.js';
import { ApprovalExtensionRegistry } from '../../server/spi.js';
import type { ApprovalNotice } from '../../server/engine/engine.js';
const notices: ApprovalNotice[] = [];
let extensions: ApprovalExtensionRegistry;
let h: EngineHarness;

beforeEach(async () => {
  extensions = new ApprovalExtensionRegistry();
  notices.length = 0;
  h = await createEngineHarness({
    extensions,
    notifier: {
      channelTypes: ['in-app'],
      async send(batch) {
        notices.push(...batch);
      },
    },
  });
});

afterEach(async () => {
  await h.destroy();
});

const reason = async (promise: Promise<unknown>): Promise<string> => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApprovalFlowsError) return error.code;
    throw error;
  }
  throw new Error('Expected the operation to fail.');
};

/** env.json for nodes whose assignee is `users`, by username. */
const env = (nodes: Record<string, string[]>) => ({
  start: { users: [] },
  nodes: Object.fromEntries(
    Object.entries(nodes).map(([key, names]) => [key, { users: names }]),
  ),
});

describe('engine', () => {
  it('compares results marked as numbers by value and other results as text', async () => {
    extensions.nodeTypes.set('quote', {
      type: 'quote',
      schema: { type: 'object' },
      outcomes: ['ok'],
      resultFields: () => ({ amount: 'number', code: 'string' }),
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
    });
    const quote = (key: string) => ({
      type: 'quote',
      key,
      name: key,
      config: {},
    });
    const when = (name: string) =>
      `steps.first.values.${name} > steps.second.values.${name}`;
    await h.install(
      flowPackage({
        nodes: [
          quote('first'),
          quote('second'),
          {
            type: 'branch',
            key: 'gate',
            branches: [
              { key: 'amount', when: when('amount'), nodes: [approve('fin')] },
              { key: 'code', when: when('code'), nodes: [approve('mgr')] },
              { key: 'no', else: true, nodes: [] },
            ],
          },
        ],
      }),
    );
    const result = (amount: string, code: string) => ({
      kind: 'complete' as const,
      outcome: 'ok',
      values: { amount, code },
      numbers: ['amount'],
    });
    const model = await h.engine.startable('purchase', USERS.lin);
    for (const [first, second, branch] of [
      [result('900.00', '10'), result('1000.00', '10'), 'no'],
      [result('1000.00', '10'), result('900.00', '10'), 'amount'],
      [result('900.0', '9'), result('900.00', '10'), 'code'],
    ] as const) {
      const step = { amount: 'fin', code: 'mgr', no: undefined }[branch];
      const path = await h.engine.previewPath(
        model,
        {},
        USERS.lin,
        undefined,
        [],
        false,
        new Map([
          ['first', first],
          ['second', second],
        ]),
      );
      expect(path[2]?.nodeKey).toBe(step);
      const id = await h.draft();
      await h.submit(id);
      for (const answer of [first, second]) {
        const row = (await h.nodeRuns(id)).find((r) => r.status === 'active')!;
        await h.engine.kernel.resumeNode({
          nodeRunId: String(row.id),
          requestId: requestId(),
          result: answer,
        });
      }
      const rows = await h.nodeRuns(id);
      expect(rows.find((r) => r.nodeKey === 'gate')?.outcome).toBe(branch);
      expect(rows[0].ext?.values).toEqual(first.values);
    }
  });

  it('commits plugin values, changes and cancellation once and arbitrates a racing withdrawal', async () => {
    const ended: string[] = [];
    extensions.onDocumentEnd.add(async (event) => {
      ended.push(event.documentId + ':' + event.status);
    });
    let processed = false;
    let rollback = true;
    const checked = vi.fn();
    extensions.nodeTypes.set('audit', {
      type: 'audit',
      schema: { type: 'object' },
      outcomes: ['ok'],
      publishResults: true,
      resultFields: () => ({ score: 'number' }),
      async check(config, context) {
        checked(config, context);
        return [];
      },
      compile: () => null,
      async enter({ values }) {
        expect(values['title']).toBe('Laptops');
        return { kind: 'wait' };
      },
      async preview() {
        return { values: { score: 7 } };
      },
      async hasProcessed() {
        return processed;
      },
      async leave(_, reason) {
        if (rollback && reason === 'completed') throw new Error('rollback');
      },
    });
    await h.install(
      flowPackage({
        nodes: [
          { type: 'audit', name: 'Audit', key: 'verify', config: {} },
          {
            type: 'branch',
            key: 'gate',
            branches: [
              {
                key: 'yes',
                when: 'steps.verify.values.score > 5 or values.total == 123',
                nodes: [approve('fin')],
              },
              { key: 'no', else: true, nodes: [] },
            ],
          },
        ],
      }),
    );
    expect(checked).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        approvalKey: 'purchase',
        nodeKey: 'verify',
        flow: expect.objectContaining({
          nodes: [
            expect.objectContaining({ key: 'verify' }),
            expect.objectContaining({ key: 'gate' }),
          ],
        }),
        documentModel: expect.objectContaining({
          properties: expect.objectContaining({ title: expect.anything() }),
        }),
      }),
    );
    const model = await h.engine.startable('purchase', USERS.lin);
    expect(
      (await h.engine.previewPath(model, {}, USERS.lin)).map((s) => s.nodeKey),
    ).toContain('fin');
    const simulate = (
      result: Parameters<typeof h.engine.kernel.resumeNode>[0]['result'],
    ) =>
      h.engine
        .previewPath(
          model,
          {},
          USERS.lin,
          undefined,
          [],
          false,
          new Map([['verify', result]]),
        )
        .then((path) => path.map((step) => step.nodeKey));
    expect(
      await simulate({ kind: 'complete', outcome: 'ok', values: { score: 1 } }),
    ).toEqual(['verify']);
    expect(
      await simulate({
        kind: 'complete',
        outcome: 'ok',
        values: { score: 1 },
        save: { total: 123 },
      }),
    ).toEqual(['verify', 'fin']);
    expect(await simulate({ kind: 'cancel' })).toEqual(['verify']);
    await expect(
      simulate({ kind: 'complete', outcome: 'unknown' }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    const start = async () => {
      const id = await h.draft();
      await h.submit(id);
      const row = (await h.nodeRuns(id))[0];
      const input = { nodeRunId: String(row.id), requestId: requestId() };
      return {
        id,
        input,
        withdraw: () =>
          h.engine.withdraw({
            documentId: id,
            actor: { id: USERS.lin },
            requestId: requestId(),
          }),
      };
    };
    const { id, input, withdraw } = await start();
    const hasProcessed = () =>
      h.engine.kernel.hasProcessed(h.testDatabase.connection, id);
    expect(await hasProcessed()).toBe(false);
    processed = true;
    expect(await hasProcessed()).toBe(true);
    await expect(withdraw()).rejects.toMatchObject({
      code: 'WITHDRAW_NOT_ALLOWED',
    });
    processed = false;
    const { kernel } = h.engine;
    const resume = () =>
      kernel.resumeNode({
        ...input,
        result: {
          kind: 'complete',
          outcome: 'ok',
          values: { score: 7 },
          save: { title: 'Updated' },
        },
      });
    await expect(
      kernel.resumeNode({
        ...input,
        result: {
          kind: 'complete',
          outcome: 'ok',
          save: { total: 'not a number' },
        },
      }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(resume()).rejects.toThrow('rollback');
    expect((await h.nodeRuns(id))[0].status).toBe('active');
    expect(JSON.parse((await h.document(id)).data)).toMatchObject({
      title: 'Laptops',
    });
    expect(ended).toEqual([]);
    rollback = false;
    await resume();
    await resume();
    expect((await h.nodeRuns(id))[0].ext?.values).toEqual({ score: 7 });
    expect(JSON.parse((await h.document(id)).data)).toMatchObject({
      title: 'Updated',
    });
    expect(JSON.parse((await h.runs(id))[0].initialData)).toMatchObject({
      title: 'Laptops',
    });
    expect(
      (await h.events(id)).filter(
        (e) => e.data['changes'] && e.action === 'extension',
      ),
    ).toMatchObject([
      {
        data: {
          values: { score: 7 },
          changes: { title: { from: 'Laptops', to: 'Updated' } },
        },
      },
    ]);
    expect(await h.pending(id)).toEqual({ fin: [USERS.mgr] });
    const cancelled = await start();
    const cancel = () =>
      kernel.resumeNode({
        ...cancelled.input,
        result: { kind: 'cancel', comment: 'Stopped' },
      });
    await cancel();
    await cancel();
    expect(await h.status(cancelled.id)).toBe('withdrawn');
    expect(ended).toEqual([cancelled.id + ':withdrawn']);
    expect(
      notices.filter((n) => String(n.document.id) === cancelled.id),
    ).toMatchObject([
      { status: 'withdrawn', action: { type: 'cancel', comment: 'Stopped' } },
    ]);
    expect((await h.document(id)).title).toContain('Updated');
    const race = await start();
    const results = await Promise.allSettled([
      race.withdraw(),
      kernel.resumeNode({ ...race.input, result: { kind: 'cancel' } }),
    ]);
    expect(results.some((r) => r.status === 'fulfilled')).toBe(true);
    const state = await h.status(race.id);
    expect(['returned', 'withdrawn']).toContain(state);
    expect((await h.nodeRuns(race.id))[0].status).toBe(
      state === 'returned' ? 'cancelled' : 'completed',
    );
    expect(ended.filter((s) => s.startsWith(race.id + ':'))).toHaveLength(
      state === 'returned' ? 0 : 1,
    );
  });
  it('commits plugin cleanup with draft deletion or keeps both when submission wins or cleanup fails', async () => {
    await h.install(flowPackage({ nodes: [approve('fin')] }));
    const { kernel } = h.engine;
    const { versionId, revision } = await h.engine.startable(
      'purchase',
      USERS.lin,
    );
    const source = 'example';
    const start = (expected = revision) =>
      kernel.startDocument({
        source,
        key: 'purchase',
        applicantId: USERS.lin,
        versionId,
        revision: expected,
        submit: false,
        values: { title: 'A', supplier: 'Acme', total: 1 },
        requestId: requestId(),
      });
    await expect(start(revision + 1)).rejects.toMatchObject({
      code: 'DOCUMENT_CHANGED',
    });
    const ended = vi.fn(async () => {});
    extensions.onDocumentEnd.add(ended);
    const db = h.testDatabase.connection;
    await db.builder.createCollection('draftLinks', (table) => {
      table.string('documentId').primary().notNull();
    });
    const links = (connection: DatabaseConnection) =>
      connection.repository<{ documentId: string }>('draftLinks');
    const unlink = vi.fn(
      async (connection: DatabaseConnection, documentId: string) => {
        await links(connection).deleteMany({ filter: { documentId } });
      },
    );
    const draft = async () => {
      const { documentId } = await start();
      await links(db).createOne({ values: { documentId } });
      return {
        documentId,
        source,
        onDelete: (connection: DatabaseConnection) =>
          unlink(connection, documentId),
      };
    };
    const submitted = await draft();
    await h.submit(submitted.documentId);
    await expect(kernel.deleteDraft(submitted)).rejects.toMatchObject({
      code: 'INVALID_DOCUMENT_STATE',
    });
    expect(await h.status(submitted.documentId)).toBe('running');
    expect(
      await links(db).findOne({ filter: { documentId: submitted.documentId } }),
    ).toBeTruthy();
    const pending = await draft();
    await expect(
      kernel.deleteDraft({ ...pending, source: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_PARTICIPANT' });
    expect(unlink).not.toHaveBeenCalled();
    await expect(
      kernel.deleteDraft({
        ...pending,
        async onDelete(connection) {
          await pending.onDelete(connection);
          throw new Error('cleanup failed');
        },
      }),
    ).rejects.toThrow('cleanup failed');
    const filter = { documentId: pending.documentId };
    expect(await h.status(pending.documentId)).toBe('draft');
    expect(await links(db).findOne({ filter })).toBeTruthy();
    expect(ended).not.toHaveBeenCalled();
    await kernel.deleteDraft(pending);
    expect(await links(db).findOne({ filter })).toBeFalsy();
    expect(ended).toHaveBeenCalledTimes(1);
    await expect(h.submit(pending.documentId)).rejects.toMatchObject({
      code: 'DOCUMENT_NOT_FOUND',
    });
    const racing = await draft();
    const [submission, deletion] = await Promise.allSettled([
      h.submit(racing.documentId),
      kernel.deleteDraft(racing),
    ]);
    expect(
      [submission, deletion].filter((r) => r.status === 'fulfilled'),
    ).toHaveLength(1);
    const linked = await links(db).findOne({
      filter: { documentId: racing.documentId },
    });
    if (submission.status === 'fulfilled') {
      expect(linked).toBeTruthy();
      expect(await h.status(racing.documentId)).toBe('running');
    } else {
      expect(linked).toBeFalsy();
      await expect(h.submit(racing.documentId)).rejects.toMatchObject({
        code: 'DOCUMENT_NOT_FOUND',
      });
    }
  });
  it('lists only the applicant’s plugin draft and only lets its source delete it', async () => {
    await h.install(
      flowPackage({
        start: {
          draft: false,
          initiators: [{ type: 'role', params: { roles: ['member'] } }],
        },
        nodes: [approve('fin')],
      }),
    );
    const { kernel } = h.engine;
    const applicant = { id: USERS.lin };
    const deleted: string[] = [];
    extensions.onDocumentEnd.add(async (e) => {
      deleted.push(e.status);
    });
    await expect(h.draft()).rejects.toMatchObject({
      code: 'ACTION_NOT_ALLOWED',
    });
    const draft = () =>
      kernel.startDocument({
        key: 'purchase',
        source: 'example',
        applicantId: USERS.lin,
        values: { title: 'A', supplier: 'Acme', total: 1 },
        submit: false,
        skipDraft: true,
        requestId: requestId(),
      });
    const { documentId } = await draft();
    expect(await h.views.counts(applicant)).toMatchObject({ toRevise: 1 });
    expect(await h.views.counts({ id: USERS.gm })).toMatchObject({
      toRevise: 0,
    });
    // It waits among the drafts, never beside the returned documents.
    const listed = async (status: string) =>
      (
        await h.views.documents(applicant, {
          mine: true,
          status: [status],
          page: 1,
          pageSize: 10,
        })
      ).data;
    expect(await listed('returned')).toEqual([]);
    expect(await listed('draft')).toMatchObject([
      { id: documentId, status: 'draft', pluginDraft: true },
    ]);
    expect((await h.views.taskGroups(applicant)).mine).toMatchObject([
      { count: 1, alert: 1, drafts: 0, toSubmit: 1 },
    ]);
    // Other data in the extension column does not make a draft a plugin's.
    const documents = h.testDatabase.connection.repository(
      COLLECTIONS.documents,
    );
    const { ext, pluginSource } = (await documents.findOne({
      filter: { id: documentId },
    }))!;
    await documents.updateMany({
      filter: { id: documentId },
      values: { ext: { trustedPeople: ['owner'] }, pluginSource: null },
    });
    expect(await h.views.counts(applicant)).toMatchObject({ toRevise: 0 });
    expect((await h.views.taskGroups(applicant)).mine).toMatchObject([
      { count: 0, alert: 0, drafts: 1, toSubmit: 0 },
    ]);
    const [own] = await listed('draft');
    expect(own).toMatchObject({ id: documentId, status: 'draft' });
    expect(own).not.toHaveProperty('pluginDraft');
    await documents.updateMany({
      filter: { id: documentId },
      values: { ext, pluginSource },
    });
    await expect(
      kernel.deleteDraft({ documentId, source: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_PARTICIPANT' });
    await kernel.deleteDraft({ documentId, source: 'example' });
    expect(deleted).toEqual(['deleted']);
    const submitted = (await draft()).documentId;
    await h.submit(submitted);
    expect(await h.views.counts(applicant)).toMatchObject({ toRevise: 0 });
    // Once submitted, it is revised under Returned like any other request.
    await h.engine.withdraw({
      documentId: submitted,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    expect(await listed('draft')).toEqual([]);
    expect(await listed('returned')).toMatchObject([{ id: submitted }]);
    expect((await h.views.taskGroups(applicant)).mine).toMatchObject([
      { count: 1, alert: 1, drafts: 0, toSubmit: 0 },
    ]);
  });
  it('removes inaccessible plugin drafts from both badge and task groups when a flow is deleted', async () => {
    await h.install(flowPackage({ nodes: [approve('fin')] }));
    const viewer = { id: USERS.lin };
    await h.engine.kernel.startDocument({
      key: 'purchase',
      source: 'example',
      applicantId: viewer.id,
      submit: false,
      values: { title: 'Draft', total: 1, supplier: 'Acme' },
      requestId: requestId(),
    });
    expect((await h.views.taskGroups(viewer)).mine).toMatchObject([
      { count: 1, alert: 1, drafts: 0 },
    ]);
    await management().remove('purchase');
    expect((await h.views.taskGroups(viewer)).mine).toEqual([]);
    expect((await h.views.counts(viewer)).toRevise).toBe(0);
  });
  it('commits a plugin link with its document and skips the callback on replay', async () => {
    await h.install(flowPackage({ nodes: [approve('fin')] }));
    const onCreated = vi.fn(async (db: DatabaseConnection, id: string) => {
      expect(
        await db.repository(COLLECTIONS.documents).findOne({ filter: { id } }),
      ).toBeTruthy();
    });
    const input = {
      key: 'purchase',
      applicantId: USERS.lin,
      source: 'test',
      submit: true,
      requestId: requestId(),
      values: { title: 'Order', total: 1 },
      onCreated,
    };
    onCreated.mockRejectedValueOnce(new Error('Link closed'));
    await expect(h.engine.kernel.startDocument(input)).rejects.toThrow(
      'Link closed',
    );
    expect(
      await h.testDatabase.connection
        .repository(COLLECTIONS.documents)
        .count({}),
    ).toBe(0);
    const { documentId } = await h.engine.kernel.startDocument(input);
    expect(await h.engine.kernel.startDocument(input)).toMatchObject({
      documentId,
      replayed: true,
    });
    expect(onCreated).toHaveBeenCalledTimes(2);
  });

  it('allows missing top-level fields only on plugin drafts until submission and identifies stale options', async () => {
    const pkg = flowPackage({ nodes: [approve('fin')] });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    model.fields.push(
      { name: 'contractNo', type: 'integer', nullable: false },
      { name: 'category', type: 'enum', values: ['new', 'other'] },
    );
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.contractNo = permissions.fields.category = {
      start: 'edit',
      fin: 'read',
    };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const actor = { id: USERS.lin };
    const values = { title: 'Order', total: 1 };
    const start = (category: string) =>
      h.engine.kernel.startDocument({
        key: 'purchase',
        source: 'example',
        applicantId: actor.id,
        submit: false,
        skipDraft: true,
        trustedValues: true,
        values: { ...values, category },
        requestId: requestId(),
      });
    await expect(h.draft()).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await expect(start('old')).rejects.toMatchObject({
      details: {
        fieldViolations: expect.arrayContaining([
          expect.objectContaining({ field: 'values.category' }),
        ]),
      },
    });
    const { documentId } = await start('new');
    const edit = { documentId, actor };
    await expect(
      h.engine.save({ ...edit, values: { contractNo: 'bad' } }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await h.engine.save({ ...edit, values: { title: 'Edited' } });
    await expect(h.submit(documentId)).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
    await h.engine.submit({
      ...edit,
      values: { contractNo: 12 },
      requestId: requestId(),
    });
    expect(JSON.parse((await h.document(documentId)).data)).toMatchObject({
      title: 'Edited',
      category: 'new',
      contractNo: 12,
    });
  });

  it('keeps a cleared required field empty in a saved draft and misses it on submission', async () => {
    const pkg = flowPackage({ nodes: [approve('fin')] });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    model.fields.push(
      { name: 'days', type: 'integer', nullable: false },
      { name: 'nights', type: 'integer', nullable: false, defaultValue: 1 },
    );
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.days = permissions.fields.nights = {
      start: 'edit',
      fin: 'read',
    };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const actor = { id: USERS.lin };
    const documentId = await h.draft({ days: 3 });
    const edit = { documentId, actor };
    const reopened = async () =>
      (await h.views.document(documentId, actor)).values;
    // A new draft still starts with the default.
    expect(await reopened()).toMatchObject({ days: 3, nights: 1 });
    await h.engine.save({ ...edit, values: { nights: 2 } });
    expect(await reopened()).toMatchObject({ days: 3, nights: 2 });

    const values = { days: null, nights: null };
    await h.engine.save({ ...edit, values });
    expect(await reopened()).toMatchObject(values);
    // Requests that leave the fields out neither restore the old value nor fill in the default.
    await h.engine.save({ ...edit, values: { title: 'Edited' } });
    expect(await reopened()).toMatchObject({ title: 'Edited', ...values });
    await expect(
      h.engine.save({ ...edit, values: { days: 'bad' } }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });

    await expect(
      h.engine.submit({ ...edit, requestId: requestId() }),
    ).rejects.toMatchObject({
      details: {
        fieldViolations: ['days', 'nights'].map((name) =>
          expect.objectContaining({
            field: 'values.' + name,
            reason: 'REQUIRED',
          }),
        ),
      },
    });
    expect((await h.document(documentId)).status).toBe('draft');
    await h.engine.save({ ...edit, values: { days: 4, nights: 3 } });
    expect(await reopened()).toMatchObject({ days: 4, nights: 3 });
    await h.engine.submit({ ...edit, requestId: requestId() });
    expect(JSON.parse((await h.document(documentId)).data)).toMatchObject({
      days: 4,
      nights: 3,
    });
  });

  it('applies defaults to trusted starts and protects server fields across draft edits and submission', async () => {
    const pkg = flowPackage({ nodes: [approve('fin')] });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    model.fields.push({
      name: 'today',
      type: 'date',
      nullable: false,
      defaultValue: '{{today}}',
    });
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.today = permissions.fields.supplier = {
      start: 'read',
      fin: 'read',
    };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const actor = { id: USERS.lin };
    const values = { title: 'Order', total: '1', supplier: 'Acme' };
    const start = (submit: boolean) =>
      h.engine.kernel.startDocument({
        key: 'purchase',
        source: 'example',
        applicantId: actor.id,
        submit,
        trustedValues: true,
        values,
        requestId: requestId(),
      });
    const data = async (id: string) => JSON.parse((await h.document(id)).data);
    const expected = {
      ...values,
      today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    };
    expect(await data((await start(true)).documentId)).toEqual(expected);
    await expect(h.draft()).rejects.toMatchObject({
      code: 'FIELD_NOT_WRITABLE',
    });
    const { documentId } = await start(false);
    const draft = await data(documentId);
    expect(draft).toMatchObject(expected);
    const edit = { documentId, actor, values: { supplier: 'Tampered' } };
    await expect(h.engine.save(edit)).rejects.toMatchObject({
      code: 'FIELD_NOT_WRITABLE',
    });
    await expect(
      h.engine.submit({ ...edit, requestId: requestId() }),
    ).rejects.toMatchObject({ code: 'FIELD_NOT_WRITABLE' });
    await expect(
      h.engine.save({ ...edit, values: { total: 'invalid' } }),
    ).rejects.toMatchObject({ code: 'INVALID_ARGUMENT' });
    await h.engine.save({ ...edit, values: { total: 3 } });
    await h.submit(documentId);
    expect(await data(documentId)).toEqual({
      ...values,
      today: draft.today,
      total: '3',
    });
    expect(JSON.parse((await h.runs(documentId))[0].initialData)).toEqual(
      await data(documentId),
    );
  });
  it('leaves the document untouched when an approver changes nothing beside a person the plugin supplied', async () => {
    const pkg = flowPackage({ nodes: [approve('fin'), approve('gm')] });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    model.fields.push({ name: 'owner', type: 'belongsTo', target: 'users' });
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.owner = { start: 'read', fin: 'edit', gm: 'edit' };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const { documentId } = await h.engine.kernel.startDocument({
      key: 'purchase',
      source: 'example',
      applicantId: USERS.lin,
      submit: true,
      trustedValues: true,
      values: {
        title: 'Order',
        total: 1,
        supplier: 'Acme',
        owner: { id: 'former', nickname: 'Former employee' },
      },
      requestId: requestId(),
    });
    const documents = h.testDatabase.connection.repository(
      COLLECTIONS.documents,
    );
    const updatedAt = new Date('2026-01-01T00:00:00Z');
    await documents.updateMany({
      filter: { id: documentId },
      values: { updatedAt },
    });
    const before = await documents.findOne({ filter: { id: documentId } });
    expect(before).toMatchObject({ ext: { trustedPeople: ['owner'] } });
    await h.act(documentId, USERS.mgr, 'approve');
    expect(await documents.findOne({ filter: { id: documentId } })).toEqual(
      before,
    );
    // Clearing the person ends the trust.
    await h.act(documentId, USERS.mgr, 'approve', {
      values: { owner: null },
    });
    expect(
      await documents.findOne({ filter: { id: documentId } }),
    ).toMatchObject({
      ext: { pluginStart: { source: 'example' }, trustedPeople: [] },
    });
  });
  it('guards flow deletion and copies trusted attachments and relation snapshots into a new document', async () => {
    const pkg = flowPackage({ nodes: [approve('fin')] });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    model.fields.push(
      { name: 'owner', type: 'belongsTo', target: 'users' },
      {
        name: 'attachment',
        type: 'belongsTo',
        target: 'files',
        ui: { widget: 'file' },
      },
      {
        name: 'vendor',
        type: 'belongsTo',
        target: 'vendors',
        targetKey: 'id',
        snapshot: [{ name: 'name', type: 'string', nullable: false }],
      },
    );
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.owner = { start: 'read', fin: 'read' };
    permissions.fields.attachment = { start: 'edit', fin: 'read' };
    permissions.fields.vendor = { start: 'edit', fin: 'read' };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const manager = management();
    extensions.beforeDeleteFlow.add(async (_, key) => {
      throw new Error('Referenced ' + key);
    });
    await expect(manager.remove('purchase')).rejects.toThrow(
      'Referenced purchase',
    );
    const fileId = randomUUID();
    const attachment = {
      fileId,
      filename: 'a.txt',
      size: 1,
      mimeType: 'text/plain',
    };
    const db = h.testDatabase.connection;
    const now = new Date();
    await db.repository(COLLECTIONS.attachments).createOne({
      values: {
        filename: 'a.txt',
        size: 1,
        mimeType: 'text/plain',
        id: fileId,
        documentId: null,
        uploadedById: USERS.lin,
        key: 'file',
        disk: 'local',
        ext: 'txt',
        createdAt: now,
        updatedAt: now,
      },
    });
    const source = await h.draft({ attachment });
    await h.submit(source);
    const owner = { id: 'former', nickname: 'Former employee' };
    const vendor = { id: 1, name: 'Snapshot' };
    const input = {
      key: 'purchase',
      source: 'example',
      applicantId: USERS.lin,
      submit: true,
      values: {
        title: 'B',
        total: 2,
        supplier: 'Acme',
        attachment,
        vendor,
        owner,
      },
    };
    const { documentId } = await h.engine.kernel.startDocument({
      ...input,
      requestId: requestId(),
      trustedValues: true,
    });
    const copy = JSON.parse((await h.document(documentId)).data);
    const draft = await h.engine.kernel.startDocument({
      ...input,
      submit: false,
      requestId: requestId(),
      trustedValues: true,
    });
    await h.submit(draft.documentId);
    expect(
      JSON.parse((await h.document(draft.documentId)).data).owner,
    ).toMatchObject(owner);
    for (const id of [documentId, draft.documentId]) {
      await h.act(id, USERS.mgr, 'approve');
      expect(JSON.parse((await h.document(id)).data).owner).toMatchObject(
        owner,
      );
    }
    expect(copy.owner).toMatchObject(owner);
    expect(copy.vendor).toMatchObject(vendor);
    expect(copy.attachment.fileId).not.toBe(fileId);
    expect(
      await db
        .repository(COLLECTIONS.attachments)
        .findOne({ filter: { id: copy.attachment.fileId } }),
    ).toMatchObject({ key: 'file', sourceId: fileId });
    await expect(h.draft({ attachment })).rejects.toMatchObject({
      code: 'INVALID_ARGUMENT',
    });
  });
  it('lets a trusted plugin step archive a reviewer attachment hidden from the applicant', async () => {
    extensions.nodeTypes.set('archive', {
      type: 'archive',
      schema: { type: 'object' },
      outcomes: ['ok'],
      compile: () => null,
      async enter({ values }) {
        return {
          kind: 'complete',
          outcome: 'ok',
          save: { archived: values['evidence'] },
        };
      },
    });
    const pkg = flowPackage({
      nodes: [
        approve('fin'),
        { type: 'archive', key: 'store', name: 'Archive', config: {} },
      ],
    });
    const files = new Map(pkg.files);
    const model = JSON.parse(files.get('model.json')!);
    for (const name of ['evidence', 'archived'])
      model.fields.push({ name, type: 'belongsTo', target: 'files' });
    files.set('model.json', JSON.stringify(model));
    const permissions = JSON.parse(files.get('permissions.json')!);
    permissions.fields.evidence = { fin: 'edit' };
    permissions.fields.archived = { fin: 'read' };
    files.set('permissions.json', JSON.stringify(permissions));
    await h.install({ ...pkg, files });
    const id = await h.draft();
    await h.submit(id);
    const fileId = randomUUID();
    const evidence = {
      fileId,
      filename: 'review.txt',
      mimeType: 'text/plain',
      size: 1,
    };
    const now = new Date();
    await h.testDatabase.connection
      .repository(COLLECTIONS.attachments)
      .createOne({
        values: {
          id: fileId,
          filename: evidence.filename,
          mimeType: evidence.mimeType,
          size: 1,
          documentId: null,
          uploadedById: USERS.mgr,
          key: 'review',
          disk: 'local',
          ext: 'txt',
          createdAt: now,
          updatedAt: now,
        },
      });
    await h.act(id, USERS.mgr, 'approve', { values: { evidence } });
    expect(await h.status(id)).toBe('approved');
    expect(JSON.parse((await h.document(id)).data)).toMatchObject({
      evidence,
      archived: evidence,
    });
    const applicant = await h.views.document(id, { id: USERS.lin });
    expect(applicant.values).not.toHaveProperty('evidence');
    expect(applicant.values).not.toHaveProperty('archived');
  });

  it('checks, previews and resumes a plugin step once, including cancellation and scoped starts', async () => {
    const leaves: string[] = [];
    let immediate = false;
    extensions.nodeTypes.set('review', {
      type: 'review',
      schema: { type: 'string' },
      outcomes: ['ok'],
      compile: (value) => String(value).toUpperCase(),
      async preview(compiled) {
        return { description: String(compiled) };
      },
      async enter({ compiled }) {
        expect(compiled).toBe('CHECK');
        return immediate
          ? {
              kind: 'complete',
              outcome: 'ok',
              save: { title: 'Immediately confirmed' },
            }
          : { kind: 'wait' };
      },
      async leave(_, reason) {
        leaves.push(reason);
      },
      async view() {
        return 'In review';
      },
    });
    const pkg = flowPackage({
      nodes: [
        { type: 'review', key: 'verify', name: 'Verify', config: 'check' },
        {
          type: 'branch',
          key: 'gate',
          branches: [
            {
              key: 'yes',
              when: 'steps.verify.outcome == "ok"',
              nodes: [approve('fin')],
            },
            { key: 'no', else: true, nodes: [] },
          ],
        },
      ],
    });
    await h.install(pkg);
    const { kernel } = h.engine;
    const model = await h.engine.startable('purchase', USERS.lin);
    expect(
      (await h.engine.previewPath(model, {}, USERS.lin))[0]?.description,
    ).toBe('CHECK');
    for (const action of [
      'complete',
      'return',
      'reject',
      'withdraw',
      'terminate',
    ] as const) {
      const id = await h.draft();
      await h.submit(id);
      const row = (await h.nodeRuns(id))[0];
      expect(row.status).toBe('active');
      expect(
        (await h.views.document(id, { id: USERS.lin })).run?.nodes[0]
          .pluginView,
      ).toBe('In review');
      if (action === 'withdraw')
        await h.engine.withdraw({
          documentId: id,
          actor: { id: USERS.lin },
          requestId: requestId(),
        });
      if (action === 'terminate')
        await h.engine.terminate({
          documentId: id,
          actor: { id: USERS.mgr, admin: true },
          skipHooks: true,
          requestId: requestId(),
          reason: 'Stopped',
        });
      const input = {
        nodeRunId: String(row.id),
        requestId: requestId(),
        result:
          action === 'reject' || action === 'return'
            ? { kind: action, comment: 'Vendor not confirmed' }
            : { kind: 'complete' as const, outcome: 'ok' },
      };
      await kernel.resumeNode(input);
      await kernel.resumeNode(input);
      expect(await h.status(id)).toBe(
        {
          complete: 'running',
          return: 'returned',
          reject: 'rejected',
          terminate: 'terminated',
          withdraw: 'returned',
        }[action],
      );
      if (action === 'withdraw') {
        // The next round asks the step again; the withdrawn round's callback cannot answer for it.
        await h.engine.resubmit({
          documentId: id,
          actor: { id: USERS.lin },
          requestId: requestId(),
        });
        await kernel.resumeNode({ ...input, requestId: requestId() });
        expect(
          (await h.nodeRuns(id)).map((node) => node.status).slice(-1),
        ).toEqual(['active']);
        expect(await h.status(id)).toBe('running');
      }
      if (action === 'return' || action === 'reject')
        expect(notices.at(-1)?.action).toEqual({
          type: action,
          comment: 'Vendor not confirmed',
          actorId: null,
        });
      if (action === 'complete')
        expect(await h.pending(id)).toEqual({ fin: [USERS.mgr] });
    }
    expect(leaves).toEqual([
      'completed',
      'completed',
      'completed',
      'cancelled',
      'cancelled',
    ]);
    await h.testDatabase.connection
      .repository(COLLECTIONS.settings)
      .updateMany({ filter: { key: 'purchase' }, values: { enabled: false } });
    await expect(h.draft()).rejects.toMatchObject({
      code: 'APPROVAL_DISABLED',
    });
    const input = {
      key: 'purchase',
      applicantId: USERS.gm,
      values: { title: 'Test', supplier: 'Acme', total: 1 },
      source: 'example',
      skipEnabled: true,
      skipInitiator: true,
    };
    await expect(
      kernel.startDocument({
        ...input,
        skipInitiator: false,
        submit: true,
        requestId: requestId(),
      }),
    ).rejects.toMatchObject({ code: 'NOT_INITIATOR' });
    immediate = true;
    const draft = await kernel.startDocument({
      ...input,
      submit: false,
      requestId: requestId(),
    });
    await expect(
      h.views.startForm(
        'purchase',
        { id: USERS.gm },
        undefined,
        draft.documentId,
      ),
    ).resolves.toMatchObject({ key: 'purchase' });
    await expect(
      h.views.startForm(
        'purchase',
        { id: USERS.lin },
        undefined,
        draft.documentId,
      ),
    ).rejects.toMatchObject({ code: 'APPROVAL_DISABLED' });
    await expect(
      kernel.startDocument({
        ...input,
        key: 'missing',
        submit: true,
        requestId: requestId(),
      }),
    ).rejects.toMatchObject({ code: 'NO_CURRENT_VERSION' });
    await h.submit(draft.documentId, USERS.gm);
    expect((await h.document(draft.documentId)).title).toContain(
      'Immediately confirmed',
    );
    expect(await h.pending(draft.documentId)).toEqual({ fin: [USERS.mgr] });
    immediate = false;
    const direct = await kernel.startDocument({
      ...input,
      submit: true,
      requestId: requestId(),
    });
    extensions.nodeTypes.clear();
    expect(
      (await h.views.document(direct.documentId, { id: USERS.gm })).run
        ?.nodes[0].unavailable,
    ).toBe(true);
    const invalid = await h.definitions.importPackage(pkg, { activate: true });
    expect(invalid.activated).toBe(false);
    expect(invalid.problems).toContainEqual(
      expect.objectContaining({ file: 'flow.json', level: 'error' }),
    );
  });
  it('keeps why a plugin step ended for each reader and what every visit of it showed', async () => {
    extensions.nodeTypes.set('vendor', {
      type: 'vendor',
      schema: { type: 'object' },
      outcomes: ['ok'],
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
      async view(run, viewer) {
        return {
          visit: String(run.id),
          ...(viewer.id === USERS.lin && run.ext?.cause
            ? { why: run.ext.cause['why'] }
            : {}),
        };
      },
      async describe(run, { userId, locale }) {
        return userId === USERS.lin
          ? `${locale}: ${String(run.ext?.cause?.['why'])}`
          : undefined;
      },
    });
    await h.install(
      flowPackage({
        nodes: [
          { type: 'vendor', key: 'verify', name: 'Verify', config: {} },
          approve('fin'),
        ],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    const settle = async (actorId?: string) => {
      const row = (await h.nodeRuns(id)).at(-1)!;
      await h.engine.kernel.resumeNode({
        nodeRunId: String(row.id),
        requestId: requestId(),
        result: {
          kind: 'return',
          ...(actorId ? { actorId } : {}),
          comment: 'Only for hooks',
          cause: { why: 'No contract' },
        },
      });
      return String(row.id);
    };
    const first = await settle();
    const notice = notices.at(-1)!;
    expect(notice.action).toEqual({
      type: 'return',
      comment: null,
      actorId: null,
    });
    expect(notice.actor).toBeUndefined();
    await expect(
      notice.describe!({ userId: USERS.lin, locale: 'zh-CN' }),
    ).resolves.toBe('zh-CN: No contract');
    await expect(
      notice.describe!({ userId: USERS.gm, locale: 'zh-CN' }),
    ).resolves.toBeUndefined();
    await h.engine.resubmit({
      documentId: id,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    // The person the step names, although nobody of the approval acted.
    const second = await settle(USERS.gm);
    expect(notices.at(-1)).toMatchObject({
      action: { type: 'return', comment: null, actorId: USERS.gm },
      actor: { id: USERS.gm },
    });
    const recorded = async (viewer: { id: string; canView?: boolean }) =>
      (await h.views.events(id, viewer, { pageSize: 50 })).data.filter(
        (event) => event.action === 'extension',
      );
    const mine = await recorded({ id: USERS.lin });
    expect(mine.map((event) => event.pluginView)).toEqual([
      { visit: first, why: 'No contract' },
      { visit: first, why: 'No contract' },
      { visit: second, why: 'No contract' },
      { visit: second, why: 'No contract' },
    ]);
    extensions.counts.add(async (_, viewer) =>
      viewer.canManage ? { vendorIssues: 2 } : {},
    );
    await expect(
      h.views.counts({ id: USERS.gm, canManage: true }),
    ).resolves.toMatchObject({ vendorIssues: 2 });
    await expect(h.views.counts({ id: USERS.lin })).resolves.not.toHaveProperty(
      'vendorIssues',
    );
    const others = await recorded({ id: USERS.gm, canView: true });
    expect(JSON.stringify(others)).not.toMatch(/No contract|Only for hooks/);
    // An event only shows a step of its own document, and only a plugin step's own events carry its view.
    const other = await h.draft();
    await h.submit(other);
    const visit = String((await h.nodeRuns(other)).at(-1)!.id);
    const events = h.testDatabase.connection.repository<{
      id: string;
      action: string;
      data: string;
    }>(COLLECTIONS.events);
    const [entered, ended] = (
      await h.views.events(id, { id: USERS.lin }, { pageSize: 50 })
    ).data.filter((event) => event.action === 'extension');
    await events.updateOne({
      filter: { id: entered.id },
      values: { data: JSON.stringify({ nodeRunId: visit }) },
    });
    await events.updateOne({
      filter: { id: ended.id },
      values: { action: 'cancel' },
    });
    const views = (
      await h.views.events(id, { id: USERS.lin }, { pageSize: 50 })
    ).data;
    for (const changed of [entered, ended])
      expect(views.find((event) => event.id === changed.id)).not.toHaveProperty(
        'pluginView',
      );
  });
  it('stops at a missing plugin after an earlier reviewer approves', async () => {
    const leave = vi.fn(async () => {});
    extensions.nodeTypes.set('external', {
      leave,
      type: 'external',
      schema: { type: 'string' },
      outcomes: ['ok'],
      compile: (value) => value,
      async enter() {
        return { kind: 'complete', outcome: 'ok' };
      },
    });
    await h.install(
      flowPackage({
        nodes: [
          approve('first'),
          { key: 'verify', type: 'external', config: 'test' },
          approve('last'),
        ],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    const plugin = extensions.nodeTypes.get('external')!;
    extensions.nodeTypes.clear();
    await h.act(id, USERS.mgr, 'approve');
    const detail = await h.views.document(id, { id: USERS.lin });
    expect(detail.run?.nodes.at(-1)).toMatchObject({
      type: 'external',
      unavailable: true,
      status: 'active',
    });
    expect(await h.pending(id)).toEqual({});
    extensions.nodeTypes.set('external', plugin);
    expect(
      (await h.views.document(id, { id: USERS.lin })).run?.nodes.at(-1)
        ?.unavailable,
    ).toBe(true);
    await h.engine.kernel.terminateDocument({
      documentId: id,
      source: 'example',
      requestId: requestId(),
      reason: 'Restart after installation',
      describe: async ({ locale }) => 'Restarted in ' + locale,
    });
    await expect(
      notices.at(-1)!.describe!({ userId: USERS.lin, locale: 'de-DE' }),
    ).resolves.toBe('Restarted in de-DE');
    expect(leave).not.toHaveBeenCalled();
  });
  it.each([{ mode: 'all', sequential: true }, { mode: 'seq' }])(
    'sequential countersign dispatches the next task only after approval (%j)',
    async (policy) => {
      await h.install(
        flowPackage(
          {
            nodes: [approve('fin', { type: 'env' }, policy), handle('office')],
          },
          env({ fin: ['li.min', 'liu.zong'] }),
        ),
      );
      const id = await h.draft();
      await h.submit(id);
      expect(await h.status(id)).toBe('running');
      expect(await h.pending(id)).toEqual({ fin: [USERS.li] });
      await h.act(id, USERS.li, 'approve');
      expect(await h.pending(id)).toEqual({ fin: [USERS.liu] });
      await h.act(id, USERS.liu, 'approve');
      expect(await h.pending(id)).toEqual({ office: [USERS.off1, USERS.off2] });
      const [run] = await h.runs(id);
      expect(run).toMatchObject({
        currentNodeKey: 'office',
        cursor: ['office'],
      });
      // Either office person completes the any-mode handling node; the other task is cancelled.
      await h.act(id, USERS.off2, 'complete');
      expect(await h.status(id)).toBe('approved');
      const tasks = await h.tasks(id);
      expect(tasks.find((t) => t.assigneeId === USERS.off1)?.status).toBe(
        'cancelled',
      );
      expect((await h.runs(id))[0]).toMatchObject({
        status: 'approved',
        currentNodeKey: null,
      });
    },
  );

  it('engine.all: a countersign node waits for everyone', async () => {
    await h.install(
      flowPackage(
        {
          nodes: [
            approve('fin', { type: 'env' }, { mode: 'all' }),
            handle('office'),
          ],
        },
        env({ fin: ['li.min', 'liu.zong'] }),
      ),
    );
    const id = await h.draft();
    await h.submit(id);
    expect(await h.pending(id)).toEqual({ fin: [USERS.li, USERS.liu] });
    await h.act(id, USERS.liu, 'approve');
    expect(await h.pending(id)).toEqual({ fin: [USERS.li] });
    await h.act(id, USERS.li, 'approve');
    expect(await h.pending(id)).toEqual({ office: [USERS.off1, USERS.off2] });
    const [run] = await h.runs(id);
    expect(run).toMatchObject({
      currentNodeKey: 'office',
      cursor: ['office'],
    });
    // Either office person completes the any-mode handling node; the other task is cancelled.
    await h.act(id, USERS.off2, 'complete');
    expect(await h.status(id)).toBe('approved');
    const tasks = await h.tasks(id);
    expect(tasks.find((t) => t.assigneeId === USERS.off1)?.status).toBe(
      'cancelled',
    );
    expect((await h.runs(id))[0]).toMatchObject({
      status: 'approved',
      currentNodeKey: null,
    });
  });

  it('engine.branch: conditions are evaluated when the flow gets there, nested and empty branches included', async () => {
    const flow = {
      nodes: [
        {
          key: 'g1',
          type: 'branch',
          name: 'Amount',
          branches: [
            {
              key: 'big',
              when: 'values.total > 10000',
              nodes: [
                approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
                {
                  key: 'g2',
                  type: 'branch',
                  name: 'Supplier',
                  branches: [
                    {
                      key: 'lenovo',
                      when: 'steps.g1.outcome == "big" and steps.ceo.outcome == "approved" and values.supplier == "联想直营"',
                      nodes: [
                        approve('it', {
                          type: 'role',
                          params: { roles: ['it'] },
                        }),
                      ],
                    },
                    { key: 'other', else: true, nodes: [] },
                  ],
                },
              ],
            },
            {
              key: 'lenovo',
              when: 'values.supplier == "联想直营"',
              nodes: [
                approve('it2', { type: 'role', params: { roles: ['it'] } }),
              ],
            },
            { key: 'else', else: true, nodes: [] },
          ],
        },
        approve('mgr'),
      ],
    };
    await h.install(flowPackage(flow));

    const model = await h.engine.startable('purchase', USERS.lin);
    const preview = await h.engine.previewPath(
      model,
      { total: 20000, supplier: '联想直营' },
      USERS.lin,
    );
    expect(preview.map((step) => step.nodeKey)).toEqual(['ceo', 'it', 'mgr']);

    const big = await h.draft({ total: 20000, supplier: '联想直营' });
    await h.submit(big);
    expect(await h.pending(big)).toEqual({ ceo: [USERS.gm] });
    expect((await h.runs(big))[0]?.cursor).toEqual(['g1', 'big', 'ceo']);
    const remaining = await h.engine.previewPath(
      model,
      { total: 20000, supplier: '联想直营' },
      USERS.lin,
      model.places.get('g2')!.node,
      await h.nodeRuns(big),
    );
    expect(remaining.map((step) => step.nodeKey)).toEqual(['it', 'mgr']);
    await h.act(big, USERS.gm, 'approve');
    expect(await h.pending(big)).toEqual({ it: [USERS.it] });
    expect((await h.runs(big))[0]?.cursor).toEqual([
      'g1',
      'big',
      'g2',
      'lenovo',
      'it',
    ]);
    await h.act(big, USERS.it, 'approve');
    // The nested branch ends, then the outer one: on to the node after g1.
    expect(await h.pending(big)).toEqual({ mgr: [USERS.mgr] });

    const lenovo = await h.draft({ total: 100, supplier: '联想直营' });
    await h.submit(lenovo);
    expect(await h.pending(lenovo)).toEqual({ it2: [USERS.it] });

    const plain = await h.draft({ total: 100, supplier: 'Acme' });
    await h.submit(plain);
    expect(await h.pending(plain)).toEqual({ mgr: [USERS.mgr] });
    const branchEvents = (await h.events(plain)).filter(
      (e) => e.action === 'branch',
    );
    expect(branchEvents.map((e) => e.data)).toEqual([{ branch: 'else' }]);

    // An empty amount cannot be compared: the branch is not taken and the event says why.
    const empty = await h.draft({ total: null, supplier: 'Acme' });
    await h.submit(empty);
    const [event] = (await h.events(empty)).filter(
      (e) => e.action === 'branch',
    );
    expect(event?.data).toMatchObject({
      branch: 'else',
      errors: [{ branch: 'big' }],
    });
  });

  it('engine.reject: a rejection ends the document', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('mgr'),
          approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
        ],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    expect(await reason(h.act(id, USERS.mgr, 'reject'))).toBe(
      'COMMENT_REQUIRED',
    );
    await h.act(id, USERS.mgr, 'reject', { comment: 'Too expensive' });
    expect(await h.status(id)).toBe('rejected');
    expect((await h.runs(id))[0]?.status).toBe('rejected');
    expect(await reason(h.submit(id))).toBe('INVALID_DOCUMENT_STATE');
    expect(
      await reason(
        h.engine.resubmit({
          documentId: id,
          actor: { id: USERS.lin },
          requestId: requestId(),
        }),
      ),
    ).toBe('INVALID_DOCUMENT_STATE');
  });

  it('engine.return: back to a node visited before, re-running what follows with conditions evaluated again', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('mgr'),
          {
            key: 'g1',
            type: 'branch',
            name: 'Amount',
            branches: [
              {
                key: 'big',
                when: 'values.total > 10000',
                nodes: [
                  approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
                ],
              },
              { key: 'else', else: true, nodes: [] },
            ],
          },
          {
            key: 'check-outcome',
            type: 'branch',
            branches: [
              { key: 'large', when: 'steps.g1.outcome == "big"', nodes: [] },
              { key: 'normal', else: true, nodes: [] },
            ],
          },
          handle(
            'office',
            { type: 'role', params: { roles: ['office'] } },
            { actions: { return: ['applicant', 'previous', 'visited'] } },
          ),
        ],
      }),
    );
    const id = await h.draft({ total: 20000 });
    await h.submit(id);
    await h.act(id, USERS.mgr, 'approve');
    await h.act(id, USERS.gm, 'approve');
    const office = await h.taskOf(id, USERS.off1);
    const run = (await h.runs(id))[0]!;
    const nodeRuns = await h.nodeRuns(id);
    const targets = await h.engine.returnTargets(
      h.testDatabase.connection,
      run,
      await h.definitions.model(run.versionId),
      nodeRuns.find((n) => n.nodeKey === 'office')!,
      (await h.definitions.model(run.versionId)).places.get('office')!
        .node as never,
    );
    expect(targets).toEqual(['applicant', 'ceo', 'mgr']);
    expect(
      await reason(
        h.act(id, USERS.off1, 'return', { target: 'nowhere', comment: 'x' }),
      ),
    ).toBe('INVALID_RETURN_TARGET');
    // The amount changes meanwhile: going through the branch again takes the other way.
    const row = await h.document(id);
    await h.testDatabase.connection
      .repository(COLLECTIONS.documents)
      .updateMany({
        filter: { id },
        values: {
          data: JSON.stringify({ ...JSON.parse(row.data), total: 100 }),
        },
      });
    await h.act(id, USERS.off1, 'return', {
      target: 'mgr',
      comment: 'Check the amount',
    });
    expect(await h.status(id)).toBe('running');
    expect(await h.pending(id)).toEqual({ mgr: [USERS.mgr] });
    expect((await h.tasks(id)).find((t) => t.id === office.id)?.status).toBe(
      'returned',
    );
    const mgrRuns = (await h.nodeRuns(id)).filter((n) => n.nodeKey === 'mgr');
    expect(mgrRuns.map((n) => n.attempt)).toEqual([1, 2]);
    await h.act(id, USERS.mgr, 'approve');
    expect(await h.pending(id)).toEqual({ office: [USERS.off1, USERS.off2] });
    const branches = (await h.events(id))
      .filter((e) => e.action === 'branch')
      .map((e) => e.data['branch']);
    expect(branches).toEqual(['big', 'large', 'else', 'normal']);
  });

  it('engine.resubmit confirms an automatic conclusion and only acknowledges legacy transitions', async () => {
    await h.install(
      flowPackage({
        nodes: [
          {
            key: 'amount',
            type: 'branch',
            name: 'Amount',
            branches: [
              {
                key: 'big',
                when: 'values.total > 100',
                nodes: [approve('mgr')],
              },
              { key: 'small', else: true, nodes: [] },
            ],
          },
        ],
      }),
    );
    const documentId = await h.draft();
    const processed = () =>
      h.engine.kernel.hasProcessed(h.testDatabase.connection, documentId);
    expect(await processed()).toBe(false);
    await h.submit(documentId);
    expect(await processed()).toBe(false);
    await h.act(documentId, USERS.mgr, 'return', {
      target: 'applicant',
      comment: 'Reduce',
    });
    expect(await processed()).toBe(true);
    // A fresh round permits withdrawal, but earlier processing still counts for observers.
    const again = await h.draft();
    await h.submit(again);
    await h.act(again, USERS.mgr, 'return', {
      target: 'applicant',
      comment: 'Revise',
    });
    const own = () => ({
      documentId: again,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    await h.engine.resubmit(own());
    expect(
      await h.engine.kernel.hasProcessed(h.testDatabase.connection, again),
    ).toBe(true);
    await h.engine.withdraw(own());
    const automatic = await h.draft({ total: 10 });
    await h.submit(automatic);
    expect(
      await h.engine.kernel.hasProcessed(h.testDatabase.connection, automatic),
    ).toBe(true);
    const packet = {
      documentId,
      actor: { id: USERS.lin },
      requestId: requestId(),
      values: { total: 10 },
    };
    await expect(h.engine.resubmit(packet)).resolves.toMatchObject({
      status: 'approved',
    });
    await expect(h.engine.resubmit(packet)).resolves.toMatchObject({
      replayed: true,
      status: 'approved',
    });
    const db = h.testDatabase.connection;
    await db.repository(COLLECTIONS.transitions).updateMany({
      filter: { recordId: documentId, requestId: packet.requestId },
      values: { input: { viaAgent: false } },
    });
    await expect(
      h.engine.resubmit({ ...packet, values: { total: 1234 } }),
    ).resolves.toMatchObject({ replayed: true, reviewRequired: true });
    expect(JSON.parse((await h.document(documentId)).data).total).toBe('10');
    expect(await h.runs(documentId)).toHaveLength(2);
  });

  it('engine.withdraw: before anyone acts the applicant may withdraw; after, they may not', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('mgr'),
          approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
        ],
      }),
    );
    const withdraw = (recordId: string, as = USERS.lin) =>
      h.engine.withdraw({
        documentId: recordId,
        actor: { id: as },
        requestId: requestId(),
      });
    const early = await h.draft();
    await h.submit(early);
    expect(await reason(withdraw(early, USERS.zhao))).toBe('NOT_INITIATOR');
    await withdraw(early);
    expect(await h.status(early)).toBe('returned');
    expect((await h.runs(early))[0]).toMatchObject({
      status: 'returned',
      revisionCause: 'withdraw',
    });
    expect((await h.tasks(early)).map((t) => t.status)).toEqual(['cancelled']);
    // Canceling ends it: nothing brings it back.
    const own = (documentId: string) => ({
      documentId,
      actor: { id: USERS.lin },
      requestId: requestId(),
    });
    await h.engine.cancel(own(early));
    expect(await h.status(early)).toBe('withdrawn');
    expect(await reason(h.engine.resubmit(own(early)))).toBe(
      'INVALID_DOCUMENT_STATE',
    );

    const late = await h.draft();
    await h.submit(late);
    await h.act(late, USERS.mgr, 'approve');
    expect(await reason(withdraw(late))).toBe('WITHDRAW_NOT_ALLOWED');
    expect(await h.status(late)).toBe('running');
  });

  it('resolves role assignees using changes in the current transaction', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('review', { type: 'role', params: { roles: ['office'] } }),
        ],
      }),
    );
    const model = await h.engine.startable('purchase', USERS.lin);
    const node = model.places.get('review')!.node;
    if (node.type !== 'approve') throw new Error('Expected approval');
    const db = h.testDatabase.connection;
    expect(
      await h.engine.kernel.resolveAssignees(db, model, node, {}, USERS.lin),
    ).toEqual([USERS.off1, USERS.off2]);
    await db.transaction(async (tx) => {
      await tx.repository('user').updateMany({
        filter: { id: USERS.off1 },
        values: { disabledAt: new Date() },
      });
      expect(
        await h.engine.kernel.resolveAssignees(tx, model, node, {}, USERS.lin),
      ).toEqual([USERS.off2]);
    });
  });

  it('resolves the applicant and honors the explicit fail policy without extensions', async () => {
    await h.install(
      flowPackage({
        nodes: [approve('self', { type: 'applicant' })],
        settings: { onEmpty: 'fail' },
      }),
    );
    const model = await h.engine.startable('purchase', USERS.lin);
    const node = model.places.get('self')!.node;
    if (node.type !== 'approve') throw new Error('Expected approval');
    expect(
      await h.engine.kernel.resolveAssignees(
        h.testDatabase.connection,
        model,
        node,
        {},
        USERS.lin,
      ),
    ).toEqual([USERS.lin]);
    const id = await h.draft();
    await h.submit(id);
    expect(await h.tasks(id)).toMatchObject([
      { assigneeId: USERS.lin, status: 'pending' },
    ]);
    await h.act(id, USERS.lin, 'approve');
    expect(await h.status(id)).toBe('approved');
  });
  it('engine.empty: fails fast with NO_ASSIGNEE in community edition when no assignee resolves', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('pur', { type: 'role', params: { roles: ['purchaser'] } }),
          approve('mgr'),
        ],
      }),
    );
    const id = await h.draft();
    expect(await reason(h.submit(id))).toBe('NO_ASSIGNEE');
    expect(await h.status(id)).toBe('draft');
  });

  it('engine.applicant: onApplicant autoApprove approves the applicant automatically', async () => {
    await h.install(
      flowPackage({
        settings: { onApplicant: 'autoApprove' },
        nodes: [
          approve(
            'self',
            { type: 'role', params: { roles: ['member'] } },
            { mode: 'all' },
          ),
        ],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    // lin (the applicant) is approved automatically; zhao still has to.
    expect(await h.pending(id)).toEqual({ self: [USERS.zhao] });
    expect(
      (await h.tasks(id)).find((t) => t.assigneeId === USERS.lin),
    ).toMatchObject({ auto: 'applicant', status: 'approved' });
    await h.act(id, USERS.zhao, 'approve');
    expect(await h.status(id)).toBe('approved');
  });

  it('engine.cc: copies go out when the document is approved, unread until read', async () => {
    await h.install(
      flowPackage(
        {
          nodes: [
            approve('mgr'),
            {
              key: 'cc',
              type: 'cc',
              name: 'Copy',
              to: [{ type: 'env' }, { type: 'applicant' }],
            },
          ],
        },
        env({ cc: ['zhao.lei'] }),
      ),
    );
    const id = await h.draft();
    await h.submit(id);
    await h.act(id, USERS.mgr, 'approve');
    expect(await h.status(id)).toBe('approved');
    const copies = (await h.tasks(id)).filter((t) => t.kind === 'cc');
    expect(copies.map((t) => [t.assigneeId, t.status])).toEqual([
      [USERS.zhao, 'unread'],
      [USERS.lin, 'unread'],
    ]);
    const before = await h.runs(id);
    const taskId = String(copies[0]!.id);
    const key = requestId();
    const mark = (read = true, token = requestId()) =>
      h.engine.act(
        taskId,
        'markRead',
        { id: USERS.zhao },
        { requestId: token, read },
      );
    const results = await Promise.all([
      mark(true, key),
      mark(true, key),
      mark(),
    ]);
    expect(results.filter((r) => r.replayed)).toHaveLength(1);
    expect((await h.taskOf(id, USERS.zhao, 'read')).actedAt).toBeTruthy();
    await expect(mark(false, key)).rejects.toMatchObject({
      code: 'REQUEST_ID_REUSED',
    });
    await mark(false);
    // A receipt written by the old server proves only that this task was once marked read.
    const oldKey = requestId();
    await h.testDatabase.connection.repository(COLLECTIONS.requests).createOne({
      values: {
        requestId: oldKey,
        runId: before[0]!.id,
        operation: 'markRead',
        response: { taskId },
        createdAt: new Date(),
      },
    });
    await expect(mark(true, oldKey)).resolves.toMatchObject({ replayed: true });
    await expect(mark(false, oldKey)).rejects.toMatchObject({
      code: 'REQUEST_ID_REUSED',
    });
    await expect(
      h.engine.act(
        String(copies[1]!.id),
        'markRead',
        { id: USERS.lin },
        { requestId: oldKey },
      ),
    ).rejects.toMatchObject({ code: 'REQUEST_ID_REUSED' });
    await expect(mark(true, key)).resolves.toMatchObject({ replayed: true });
    expect(
      (await h.tasks(id))
        .filter((t) => t.kind === 'cc')
        .map((t) => [t.status, t.actedAt]),
    ).toEqual([
      ['unread', null],
      ['unread', null],
    ]);
    const changes = async () =>
      (await h.events(id))
        .filter((e) => e.action === 'read' || e.action === 'unread')
        .map((e) => e.action);
    expect(await changes()).toEqual(['read', 'unread']);
    await Promise.all([mark(), mark(false)]);
    const history = await changes();
    const last = (await h.tasks(id)).find((t) => String(t.id) === taskId)!;
    expect(history).toEqual(
      last.status === 'read'
        ? ['read', 'unread', 'read']
        : ['read', 'unread', 'read', 'unread'],
    );
    expect(await h.runs(id)).toEqual(before);
  });

  it.each(['reject', 'withdraw'])(
    'engine.cc: copies remain editable after %s',
    async (action) => {
      await h.install(
        flowPackage({
          nodes: [
            {
              key: 'notify',
              type: 'cc',
              name: 'Notify',
              to: [{ type: 'applicant' }],
            },
            approve('mgr'),
          ],
        }),
      );
      const id = await h.draft();
      await h.submit(id);
      const input = { documentId: id, requestId: requestId() };
      if (action === 'reject')
        await h.act(id, USERS.mgr, 'reject', { comment: 'No' });
      else if (action === 'withdraw')
        await h.engine.withdraw({ ...input, actor: { id: USERS.lin } });
      else
        await h.engine.execute('terminate', {
          ...input,
          actor: { id: USERS.mgr, admin: true },
          reason: 'Stop',
        });
      const runs = await h.runs(id);
      await h.act(id, USERS.lin, 'markRead');
      await h.engine.act(
        String((await h.taskOf(id, USERS.lin, 'read')).id),
        'markRead',
        { id: USERS.lin },
        { requestId: requestId(), read: false },
      );
      expect(await h.runs(id)).toEqual(runs);
      expect(await h.taskOf(id, USERS.lin, 'unread')).toMatchObject({
        actedAt: null,
      });
    },
  );

  it('engine.cc: a CC between two steps goes out when the flow gets there, and the flow carries on', async () => {
    await h.install(
      flowPackage(
        {
          nodes: [
            approve('mgr'),
            {
              key: 'notify',
              type: 'cc',
              name: 'Notify',
              to: [{ type: 'env' }],
            },
            approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
          ],
        },
        env({ notify: ['zhao.lei'] }),
      ),
    );
    const id = await h.draft();
    await h.submit(id);
    expect((await h.tasks(id)).some((t) => t.kind === 'cc')).toBe(false);
    await h.act(id, USERS.mgr, 'approve');
    expect(await h.status(id)).toBe('running');
    expect(await h.pending(id)).toEqual({ ceo: [USERS.gm] });
    const copies = (await h.tasks(id)).filter((t) => t.kind === 'cc');
    expect(copies.map((t) => [t.nodeKey, t.assigneeId, t.status])).toEqual([
      ['notify', USERS.zhao, 'unread'],
    ]);
    const runs = await h.runs(id);
    const nodes = await h.nodeRuns(id);
    const document = await h.document(id);
    await h.act(id, USERS.zhao, 'markRead');
    expect(await h.runs(id)).toEqual(runs);
    expect(await h.nodeRuns(id)).toEqual(nodes);
    expect(await h.document(id)).toEqual(document);
    await h.act(id, USERS.gm, 'approve', { revision: runs[0]!.revision });
    expect(await h.status(id)).toBe('approved');
  });

  it('10.1 two countersigners at once conclude only once', async () => {
    await h.install(
      flowPackage(
        { nodes: [approve('fin', { type: 'env' }, { mode: 'all' })] },
        env({ fin: ['li.min', 'liu.zong'] }),
      ),
    );
    const id = await h.draft();
    await h.submit(id);
    const li = await h.taskOf(id, USERS.li);
    const liu = await h.taskOf(id, USERS.liu);
    const results = await Promise.allSettled([
      h.engine.act(
        String(li.id),
        'approve',
        { id: USERS.li },
        { requestId: requestId(), revision: 0 },
      ),
      h.engine.act(
        String(liu.id),
        'approve',
        { id: USERS.liu },
        { requestId: requestId(), revision: 0 },
      ),
    ]);
    const failed = results.filter((r) => r.status === 'rejected');
    for (const r of failed)
      expect((r.reason as ApprovalFlowsError).code).toBe('DOCUMENT_CHANGED');
    if (failed.length === 0) expect(await h.status(id)).toBe('approved');
    else {
      expect(await h.status(id)).toBe('running');
      await h.act(
        id,
        failed.length && (await h.pending(id))['fin']?.[0] === USERS.li
          ? USERS.li
          : USERS.liu,
        'approve',
      );
      expect(await h.status(id)).toBe('approved');
    }
    const concluded = await h.testDatabase.connection
      .repository('approvalFlowTransitions')
      .count({ filter: { recordId: id, transition: 'approve' } });
    expect(concluded).toBe(1);
  });

  it('10.2 a withdrawal and an approval at once: one succeeds, the other is told the document changed', async () => {
    await h.install(
      flowPackage({
        settings: { withdraw: 'beforeEnd' },
        nodes: [approve('mgr')],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    const task = await h.taskOf(id, USERS.mgr);
    const results = await Promise.allSettled([
      h.engine.withdraw({
        documentId: id,
        actor: { id: USERS.lin },
        requestId: requestId(),
      }),
      h.engine.act(
        String(task.id),
        'approve',
        { id: USERS.mgr },
        { requestId: requestId(), revision: 0 },
      ),
    ]);
    const ok = results.filter((r) => r.status === 'fulfilled');
    expect(ok.length).toBeGreaterThanOrEqual(1);
    const status = await h.status(id);
    expect(['returned', 'approved']).toContain(status);
    for (const r of results)
      if (r.status === 'rejected')
        expect([
          'DOCUMENT_CHANGED',
          'INVALID_DOCUMENT_STATE',
          'TASK_NOT_PENDING',
        ]).toContain((r.reason as ApprovalFlowsError).code);
    if (ok.length === 2)
      throw new Error('Both the withdrawal and the approval succeeded.');
  });

  it.each([false, true])(
    'confirms a concurrent start only for the original intent (submit=%s)',
    async (submit) => {
      await h.install(flowPackage({ nodes: [approve('mgr')] }));
      const values = { title: 'Laptops', total: 5000, supplier: 'Acme' };
      const original = {
        key: 'purchase',
        actor: { id: USERS.lin },
        requestId: requestId(),
        submit,
        values,
        refKey: 'purchase:1',
      };
      const [a, b] = await Promise.all([
        h.engine.start(original),
        h.engine.start(original),
      ]);
      expect(a.documentId).toBe(b.documentId);
      expect(a.replayed).not.toBe(b.replayed);
      const id = a.documentId;
      if (!submit)
        await expect(
          h.engine.submit({
            documentId: id,
            actor: original.actor,
            requestId: original.requestId,
          }),
        ).rejects.toMatchObject({ code: 'REQUEST_ID_REUSED' });
      await expect(
        h.engine.start({
          ...original,
          values: { supplier: 'Acme', total: 5000, title: 'Laptops' },
        }),
      ).resolves.toMatchObject({ documentId: id, replayed: true });
      for (const change of [
        { submit: !submit },
        { actor: { id: USERS.zhao } },
        { refKey: 'purchase:2' },
        { values: { ...values, total: 9000 } },
        { revision: 77 },
        { versionId: '99' },
      ]) {
        await expect(
          h.engine.start({ ...original, ...change }),
        ).rejects.toMatchObject({ code: 'REQUEST_ID_REUSED', details: {} });
      }
      const db = h.testDatabase.connection;
      expect(await db.repository(COLLECTIONS.documents).count()).toBe(1);
      expect(await h.runs(id)).toHaveLength(submit ? 1 : 0);
      expect(await h.tasks(id)).toHaveLength(submit ? 1 : 0);
      expect(await h.events(id)).toHaveLength(submit ? 1 : 0);
      await db.repository(COLLECTIONS.requests).updateMany({
        filter: { requestId: original.requestId },
        values: { response: { documentId: id } },
      });
      await expect(h.engine.start(original)).rejects.toMatchObject({
        code: 'REQUEST_ID_REUSED',
      });
    },
  );

  it('10.3 the same requestId takes effect once', async () => {
    await h.install(
      flowPackage(
        { nodes: [approve('fin', { type: 'env' }, { mode: 'all' })] },
        env({ fin: ['li.min', 'liu.zong'] }),
      ),
    );
    const id = await h.draft();
    const submitKey = requestId();
    const submit = () =>
      h.engine.submit({
        documentId: id,
        actor: { id: USERS.lin },
        requestId: submitKey,
      });
    await Promise.all([submit(), submit()]);
    for (const [actor, code] of [
      [USERS.zhao, 'NOT_PARTICIPANT'],
      [USERS.lin, 'REQUEST_ID_REUSED'],
    ] as const)
      await expect(
        h.engine.submit({
          documentId: id,
          actor: { id: actor },
          requestId: submitKey,
          values: { total: 100 },
        }),
      ).rejects.toMatchObject({ code });
    await expect(submit()).resolves.toMatchObject({
      replayed: true,
      status: 'running',
    });
    expect(await h.runs(id)).toHaveLength(1);
    const task = await h.taskOf(id, USERS.li);
    const key = requestId();
    const once = () =>
      h.engine.act(
        String(task.id),
        'approve',
        { id: USERS.li },
        { requestId: key, revision: 0 },
      );
    await once();
    await expect(once()).resolves.toMatchObject({ replayed: true });
    expect(
      (await h.events(id)).filter((e) => e.action === 'approve'),
    ).toHaveLength(1);
    const liu = await h.taskOf(id, USERS.liu);
    expect(
      await reason(
        h.engine.act(
          String(liu.id),
          'transfer',
          { id: USERS.liu },
          { requestId: key, userId: USERS.zhao },
        ),
      ),
    ).toBe('REQUEST_ID_REUSED');
  });

  it('10.4 a document runs to the end on the version it was submitted with', async () => {
    await h.install(
      flowPackage({
        nodes: [
          approve('mgr'),
          approve('ceo', { type: 'role', params: { roles: ['gm'] } }),
        ],
      }),
    );
    const id = await h.draft();
    await h.submit(id);
    const result = await h.definitions.importPackage(
      flowPackage({ nodes: [approve('mgr')] }),
      { activate: true },
    );
    expect(result.activated).toBe(true);
    await h.act(id, USERS.mgr, 'approve');
    expect(await h.pending(id)).toEqual({ ceo: [USERS.gm] });
    // A document submitted now runs on the new version.
    const later = await h.draft();
    await h.submit(later);
    await h.act(later, USERS.mgr, 'approve');
    expect(await h.status(later)).toBe('approved');
  });

  it('starting needs an enabled approval and an initiator', async () => {
    await h.install(flowPackage({ nodes: [approve('mgr')] }));
    expect(await reason(h.draft({}, USERS.mgr))).toBe('NOT_INITIATOR');
    const id = await h.draft();
    expect(await reason(h.submit(id, USERS.zhao))).toBe('NOT_PARTICIPANT');
    await h.testDatabase.connection
      .repository('approvalFlowSettings')
      .updateMany({ filter: { key: 'purchase' }, values: { enabled: false } });
    expect(await reason(h.submit(id))).toBe('APPROVAL_DISABLED');
    expect(await h.status(id)).toBe('draft');
  });
});

function management() {
  return new ApprovalManagement({
    extensions,
    definitions: h.definitions,
    database: h.testDatabase.database,
    people: h.people,
    config: { mode: 'development', agent: false },
    lock: (_, work) => work(),
    checkContext: async () => checkContext,
  });
}
