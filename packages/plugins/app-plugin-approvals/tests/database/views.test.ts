import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApprovalExtensionRegistry } from '../../server/spi.js';
import { ApprovalViews } from '../../server/documents/views.js';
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
  vi.setConfig({ testTimeout: 180_000 });

type Statement = { sql: string; bindings: readonly unknown[] };
type QueryListener = (query: Statement) => void;

let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

async function setupViews(clock?: () => Date): Promise<{
  harness: EngineHarness;
  views: ApprovalViews;
  captureQueries: <T>(work: () => Promise<T>) => Promise<{
    result: T;
    queries: Statement[];
  }>;
}> {
  const harness = await createEngineHarness(clock ? { clock } : {});
  cleanup = () => harness.destroy();
  const views = new ApprovalViews({
    database: harness.testDatabase.database,
    engine: harness.engine,
    definitions: harness.definitions,
  });
  const captureQueries = async <T>(work: () => Promise<T>) => {
    const db = harness.testDatabase.database.connection();
    const client = await db.client<{
      on(event: 'query', listener: QueryListener): void;
      removeListener(event: 'query', listener: QueryListener): void;
    }>();
    const queries: Statement[] = [];
    const listener: QueryListener = (query) => {
      if (/^\s*select\b/i.test(query.sql)) queries.push(query);
    };
    client.on('query', listener);
    try {
      const result = await work();
      return { result, queries };
    } finally {
      client.removeListener('query', listener);
    }
  };
  return { harness, views, captureQueries };
}

function normalizeSql(sql: string): string {
  return sql.replaceAll('_', '').toLowerCase();
}

function isTableDataQuery(sql: string, table: string): boolean {
  const normalized = normalizeSql(sql);
  if (
    normalized.includes('tablename') ||
    normalized.includes('informationschema') ||
    normalized.includes('usertab') ||
    normalized.includes('alltab') ||
    normalized.includes('sqlitemaster') ||
    normalized.includes('pragma')
  )
    return false;
  return normalized.includes(table);
}

describe('ApprovalViews query pushdown', () => {
  it('keeps real CC, completed task and administrator reads separate from resubmit writes and the applicant list', async () => {
    const { harness: h, views } = await setupViews();
    const pkg = flowPackage({
      nodes: [
        { key: 'copy', type: 'cc', name: 'Copy', to: [{ type: 'applicant' }] },
        approve('self', { type: 'role', params: { roles: ['member'] } }),
        approve('mgr'),
      ],
    });
    const files = new Map(pkg.files);
    files.set(
      'approval.json',
      JSON.stringify({
        name: 'Purchase',
        summary: ['title', 'supplier', 'note', 'total'],
      }),
    );
    files.set(
      'permissions.json',
      JSON.stringify({
        fields: {
          title: { start: 'edit', copy: 'read' },
          supplier: { self: 'edit' },
          note: { mgr: 'edit' },
          total: { resubmit: 'edit' },
        },
      }),
    );
    await h.install({ ...pkg, files });
    const { documentId: id } = await h.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      values: { title: 'Actual copy' },
      submit: true,
      refKey: 'purchase:12',
    });
    await h.act(id, USERS.lin, 'approve', { values: { supplier: 'Handled' } });
    await h.act(id, USERS.mgr, 'return', {
      target: 'applicant',
      comment: 'Add total',
      values: { note: 'For admin' },
    });
    const viewer = { id: USERS.lin };
    const detail = await views.document(id, viewer);
    expect(
      Object.fromEntries(
        detail.fields.map((field) => [field.name, field.permission]),
      ),
    ).toEqual({ title: 'read', supplier: 'read', total: 'edit' });
    expect(
      (await views.document(id, { ...viewer, canView: true })).fields,
    ).toContainEqual(
      expect.objectContaining({ name: 'note', permission: 'read' }),
    );
    const page = { page: 1, pageSize: 10 };
    expect(
      (await views.documents(viewer, { ...page, mine: true })).data[0]?.summary,
    ).toEqual({ total: null });
    expect(
      (
        await views.documents(viewer, {
          ...page,
          mine: false,
          refKey: 'purchase:12',
        })
      ).data[0]?.summary,
    ).toMatchObject({ title: 'Actual copy', supplier: 'Handled' });
  });

  it('pushes document list filtering, sorting, pagination and status counts to the database and scopes waitingSince to the page', async () => {
    let tick = Date.parse('2026-12-01T00:00:00.000Z');
    const nextTick = () => {
      tick += 60_000;
      return new Date(tick);
    };
    const { harness, views, captureQueries } = await setupViews(nextTick);

    await harness.install(
      flowPackage(
        {
          nodes: [
            approve(
              'mgr',
              { type: 'role', params: { roles: ['dept-manager'] } },
              { actions: { return: ['applicant'], reject: true } },
            ),
          ],
        },
        undefined,
        'purchase',
      ),
    );
    await harness.install(
      flowPackage(
        {
          nodes: [
            approve(
              'mgr',
              { type: 'role', params: { roles: ['dept-manager'] } },
              { actions: { return: ['applicant'], reject: true } },
            ),
          ],
        },
        undefined,
        'travel',
      ),
    );

    const startDoc = async (
      key: string,
      title: string,
      applicant = USERS.lin,
    ) =>
      harness.engine.start({
        key,
        actor: { id: applicant },
        requestId: requestId(),
        submit: true,
        values: { title, total: 10 },
      });

    // Version 1 documents across both approvals and applicants.
    const docs: { id: string; runId: string; title: string; status: string }[] =
      [];
    for (let i = 1; i <= 12; i++) {
      const applicant = i % 3 === 0 ? USERS.zhao : USERS.lin;
      const key = i % 4 === 0 ? 'travel' : 'purchase';
      const title = `Order ${String(i).padStart(2, '0')}`;
      const created = await startDoc(key, title, applicant);
      let status = 'running';
      if (i === 2 || i === 6) {
        await harness.act(created.documentId, USERS.mgr, 'approve');
        status = 'approved';
      } else if (i === 4) {
        await harness.act(created.documentId, USERS.mgr, 'reject', {
          comment: 'No',
        });
        status = 'rejected';
      } else if (i === 5) {
        await harness.act(created.documentId, USERS.mgr, 'return', {
          target: 'applicant',
          comment: 'Fix',
        });
        status = 'returned';
      }
      docs.push({
        id: created.documentId,
        runId: created.runId!,
        title,
        status,
      });
    }

    // Publish version 2 of purchase and submit 2 more documents on v2.
    await harness.install(
      flowPackage(
        {
          nodes: [
            approve(
              'mgr',
              { type: 'role', params: { roles: ['dept-manager'] } },
              { actions: { return: ['applicant'], reject: true } },
            ),
          ],
          settings: { withdraw: 'beforeEnd' },
        },
        undefined,
        'purchase',
      ),
    );
    const v2a = await startDoc('purchase', 'V2 Laptop', USERS.lin);
    const v2b = await startDoc('purchase', 'V2 Monitor', USERS.zhao);
    docs.push(
      {
        id: v2a.documentId,
        runId: v2a.runId!,
        title: 'V2 Laptop',
        status: 'running',
      },
      {
        id: v2b.documentId,
        runId: v2b.runId!,
        title: 'V2 Monitor',
        status: 'running',
      },
    );

    // Also add 2 drafts for lin to test mine=true draft merging.
    const draft1 = await harness.draft({ title: 'Draft Alpha' }, USERS.lin);
    const draft2 = await harness.draft({ title: 'Draft Beta' }, USERS.lin);

    const admin = { id: USERS.admin, canView: true, canManage: true };

    // 1. Default submitted sort, page 2 of 3: verify SQL pagination, GROUP BY counts, and page-scoped waitingSince().
    const { result: page2, queries } = await captureQueries(() =>
      views.documents(admin, {
        mine: false,
        page: 2,
        pageSize: 3,
      }),
    );
    expect(page2.meta.total).toBe(14);
    expect(page2.meta.counts).toEqual({
      running: 11, // 10 running + 1 returned
      returned: 1,
      finished: 3, // 2 approved + 1 rejected
      all: 14,
    });
    expect(page2.data).toHaveLength(3);
    // Submitted newest first: docs[13], docs[12], docs[11] on page 1; docs[10], docs[9], docs[8] on page 2.
    expect(page2.data.map((item) => item.id)).toEqual([
      docs[10]!.id,
      docs[9]!.id,
      docs[8]!.id,
    ]);

    const runTable = normalizeSql(COLLECTIONS.runs);
    const nodeRunTable = normalizeSql(COLLECTIONS.nodeRuns);
    const runQueries = queries.filter((q) => isTableDataQuery(q.sql, runTable));
    // One GROUP BY count query + one paginated page query.
    expect(
      runQueries.some((q) => /group\s+by/i.test(q.sql) && /count/i.test(q.sql)),
    ).toBe(true);
    expect(
      runQueries.some((q) =>
        /\b(limit|offset|fetch\s+next|rownum)\b/i.test(q.sql),
      ),
    ).toBe(true);
    expect(
      runQueries.every(
        (q) =>
          /group\s+by/i.test(q.sql) ||
          /\b(limit|offset|fetch\s+next|rownum)\b/i.test(q.sql),
      ),
    ).toBe(true);

    const nodeRunQueries = queries.filter((q) =>
      isTableDataQuery(q.sql, nodeRunTable),
    );
    expect(nodeRunQueries).toHaveLength(1);
    expect(normalizeSql(nodeRunQueries[0]!.sql)).toContain('runid');
    const page2RunIds = [
      docs[10]!.runId,
      docs[9]!.runId,
      docs[8]!.runId,
    ].sort();
    expect(
      nodeRunQueries[0]!.bindings
        .map(String)
        .filter((value) => /^\d+$/.test(value))
        .sort(),
    ).toEqual(page2RunIds);

    // 2. Filter combinations: approvalKey, versionNo, status, q (title case-insensitive, doc id, applicant nickname, huge number).
    const travel = await views.documents(admin, {
      mine: false,
      approvalKey: 'travel',
      page: 1,
      pageSize: 20,
    });
    expect(travel.meta.total).toBe(3);
    expect(travel.meta.counts).toEqual({
      running: 2,
      returned: 0,
      finished: 1,
      all: 3,
    });

    const v2Only = await views.documents(admin, {
      mine: false,
      approvalKey: 'purchase',
      versionNo: 2,
      page: 1,
      pageSize: 20,
    });
    expect(v2Only.data.map((item) => item.id)).toEqual([
      v2b.documentId,
      v2a.documentId,
    ]);
    expect(v2Only.meta.counts).toEqual({
      running: 2,
      returned: 0,
      finished: 0,
      all: 2,
    });

    const byTitle = await views.documents(admin, {
      mine: false,
      q: 'v2 laptop',
      page: 1,
      pageSize: 10,
    });
    expect(byTitle.data.map((item) => item.id)).toEqual([v2a.documentId]);

    const byId = await views.documents(admin, {
      mine: false,
      q: docs[3]!.id,
      page: 1,
      pageSize: 10,
    });
    expect(byId.data.map((item) => item.id)).toEqual([docs[3]!.id]);

    const byApplicant = await views.documents(admin, {
      mine: false,
      q: 'ZHAO.LEI',
      page: 1,
      pageSize: 20,
    });
    expect(byApplicant.meta.total).toBe(5);
    expect(
      byApplicant.data.every((item) => item.initiator?.id === USERS.zhao),
    ).toBe(true);

    const hugeNumber = await views.documents(admin, {
      mine: false,
      q: '999999999999999999999999999999',
      page: 1,
      pageSize: 10,
    });
    expect(hugeNumber.data).toEqual([]);
    expect(hugeNumber.meta.total).toBe(0);

    // 3. sort=ended: finished runs first by endedAt desc, then live runs by startedAt desc (across page boundary).
    const endedPage1 = await views.documents(admin, {
      mine: false,
      sort: 'ended',
      page: 1,
      pageSize: 2,
    });
    const endedPage2 = await views.documents(admin, {
      mine: false,
      sort: 'ended',
      page: 2,
      pageSize: 2,
    });
    // Finished order by endedAt desc: docs[5] (i=6, approved latest), docs[3] (i=4, rejected), docs[1] (i=2, approved earliest).
    // Then live order by startedAt desc: docs[13].
    expect(
      [...endedPage1.data, ...endedPage2.data].map((item) => item.id),
    ).toEqual([docs[5]!.id, docs[3]!.id, docs[1]!.id, docs[13]!.id]);

    // 4. sort=waiting: live runs first (longest waiting first), then finished runs (newest submitted first).
    const waitingAll = await views.documents(admin, {
      mine: false,
      sort: 'waiting',
      page: 1,
      pageSize: 20,
    });
    // First 11 are live (docs[0] oldest live, docs[4] returned, ..., docs[13] newest live), last 3 are finished (docs[5], docs[3], docs[1]).
    expect(waitingAll.data.slice(0, 2).map((item) => item.id)).toEqual([
      docs[0]!.id,
      docs[2]!.id,
    ]);
    expect(waitingAll.data.slice(-3).map((item) => item.id)).toEqual([
      docs[5]!.id,
      docs[3]!.id,
      docs[1]!.id,
    ]);
    // Page 2 of waiting (offset 11, pageSize 3) hits only finished runs directly in DB.
    const { result: waitingFinishedPage, queries: waitingFinishedQueries } =
      await captureQueries(() =>
        views.documents(admin, {
          mine: false,
          sort: 'waiting',
          page: 5,
          pageSize: 3,
        }),
      );
    expect(waitingFinishedPage.data.map((item) => item.id)).toEqual([
      docs[3]!.id,
      docs[1]!.id,
    ]);
    expect(
      waitingFinishedQueries.filter((q) =>
        isTableDataQuery(q.sql, nodeRunTable),
      ),
    ).toEqual([]);

    // 5. mine=true: drafts first (id asc), then my runs (startedAt desc), no counts.
    const minePage1 = await views.documents(
      { id: USERS.lin },
      { mine: true, page: 1, pageSize: 3 },
    );
    expect(minePage1.meta.counts).toBeUndefined();
    expect(minePage1.meta.total).toBe(11); // 2 drafts + 9 runs by lin
    expect(minePage1.data.map((item) => item.id)).toEqual([
      draft1,
      draft2,
      v2a.documentId,
    ]);

    const mineDraftsOnly = await views.documents(
      { id: USERS.lin },
      { mine: true, status: ['draft'], page: 1, pageSize: 10 },
    );
    expect(mineDraftsOnly.meta.total).toBe(2);
    expect(mineDraftsOnly.data.map((item) => item.id)).toEqual([
      draft1,
      draft2,
    ]);

    const { result: secondDraft, queries: draftQueries } = await captureQueries(
      () =>
        views.documents(
          { id: USERS.lin },
          { mine: true, status: ['draft'], page: 2, pageSize: 1 },
        ),
    );
    expect(secondDraft.meta.total).toBe(2);
    expect(secondDraft.data.map((row) => row.id)).toEqual([draft2]);
    expect(
      draftQueries.some(
        ({ sql }) =>
          isTableDataQuery(sql, normalizeSql(COLLECTIONS.documents)) &&
          /\b(limit|offset|fetch\s+next|rownum)\b/i.test(sql),
      ),
    ).toBe(true);

    const mineDraftExact = await views.documents(
      { id: USERS.lin },
      {
        mine: true,
        status: ['draft'],
        q: 'Draft Alpha',
        page: 1,
        pageSize: 10,
      },
    );
    expect(mineDraftExact.data.map((item) => item.id)).toEqual([draft1]);
    const mineDraftWrongCase = await views.documents(
      { id: USERS.lin },
      {
        mine: true,
        status: ['draft'],
        q: 'draft alpha',
        page: 1,
        pageSize: 10,
      },
    );
    expect(mineDraftWrongCase.data).toEqual([]);

    const mineV2 = await views.documents(
      { id: USERS.lin },
      { mine: true, versionNo: 2, page: 1, pageSize: 10 },
    );
    // versionNo excludes drafts.
    expect(mineV2.data.map((item) => item.id)).toEqual([v2a.documentId]);
  });

  it('supports applicant search via subquery fallback when more than 200 users match q', async () => {
    const { harness, views } = await setupViews();
    const db = harness.testDatabase.database.connection();
    const bulkUsers = [
      ...Array.from({ length: 205 }, (_, i) => ({
        id: `u-bulk-${i + 1}`,
        username: `bulkuser.${i + 1}`,
        nickname: `BulkUser ${i + 1}`,
        disabledAt: null,
      })),
      {
        id: 'u-bulk-shadowed',
        username: 'bulkuser.shadowed',
        nickname: 'Display Only',
        disabledAt: null,
      },
    ];
    await db.repository('user').createMany({ values: bulkUsers });
    await harness.install(
      flowPackage(
        {
          start: {
            draft: true,
            initiators: [
              { type: 'role', params: { roles: ['member'] } },
              { type: 'env' },
            ],
          },
          nodes: [approve('mgr')],
        },
        {
          start: { users: ['bulkuser.205', 'bulkuser.shadowed'] },
          nodes: {},
        },
        'purchase',
      ),
    );
    const started = await harness.engine.start({
      key: 'purchase',
      actor: { id: 'u-bulk-205' },
      requestId: requestId(),
      submit: true,
      values: { title: 'Unrelated title', total: 1 },
    });
    await harness.engine.start({
      key: 'purchase',
      actor: { id: 'u-bulk-shadowed' },
      requestId: requestId(),
      submit: true,
      values: { title: 'Unrelated shadowed', total: 1 },
    });
    await harness.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      submit: true,
      values: { title: 'Other doc', total: 1 },
    });

    const found = await views.documents(
      { id: USERS.admin, canView: true },
      { mine: false, q: 'bulkuser', page: 1, pageSize: 10 },
    );
    expect(found.meta.total).toBe(1);
    expect(found.meta.counts).toEqual({
      running: 1,
      returned: 0,
      finished: 0,
      all: 1,
    });
    expect(found.data.map((item) => item.id)).toEqual([started.documentId]);
  });

  it('pages visible drafts of the exact reference before submitted records', async () => {
    const { harness: h, views, captureQueries } = await setupViews();
    await h.install(flowPackage({ nodes: [approve('mgr')] }));
    const create = async (id: string) =>
      (
        await h.engine.start({
          key: 'purchase',
          actor: { id },
          requestId: requestId(),
          submit: false,
          values: { title: 'Desk' },
          refKey: 'purchases:Desk',
        })
      ).documentId;
    await create(USERS.zhao);
    const first = await create(USERS.lin);
    const second = await create(USERS.lin);
    const submitted = await create(USERS.lin);
    await h.submit(submitted);
    const query = {
      refKey: 'purchases:Desk',
      mine: false,
      pageSize: 1,
      page: 2,
    };
    const { result, queries } = await captureQueries(() =>
      views.documents({ id: USERS.lin }, query),
    );
    expect(result.meta.total).toBe(3);
    expect(result.data.map((row) => row.id)).toEqual([second]);
    expect(
      queries.some(
        ({ sql }) =>
          isTableDataQuery(sql, normalizeSql(COLLECTIONS.documents)) &&
          /\b(limit|offset|fetch\s+next|rownum)\b/i.test(sql),
      ),
    ).toBe(true);
    expect(
      (
        await views.documents(
          { id: USERS.lin },
          { ...query, page: 1, q: 'Desk' },
        )
      ).data[0]?.id,
    ).toBe(first);
    expect(
      (await views.documents({ id: USERS.lin }, { ...query, page: 3 })).data[0]
        ?.id,
    ).toBe(submitted);
    expect(
      (await views.documents({ id: USERS.mgr }, { ...query, page: 1 })).meta
        .total,
    ).toBe(1);
    expect(
      (await views.documents({ id: USERS.admin, canView: true }, query)).meta
        .total,
    ).toBe(4);
  });

  it('ui.todo.list: filters overdue and handled tasks, pages by number and says what a list may decide', async () => {
    const { harness: h, views } = await setupViews();
    const pkg = flowPackage({
      nodes: [
        approve('mgr'),
        approve('fin', { type: 'role', params: { roles: ['gm'] } }),
      ],
    });
    const files = new Map(pkg.files);
    files.set(
      'permissions.json',
      JSON.stringify({
        fields: {
          title: { start: 'edit', resubmit: 'edit', mgr: 'read', fin: 'read' },
          note: { fin: 'req' },
        },
      }),
    );
    await h.install({ ...pkg, files });
    const start = async (title: string) =>
      (
        await h.engine.start({
          key: 'purchase',
          actor: { id: USERS.lin },
          requestId: requestId(),
          values: { title },
          submit: true,
        })
      ).documentId;
    const [late, turn, fresh] = [
      await start('Late'),
      await start('Turn'),
      await start('Fresh'),
    ];
    const manager = { id: USERS.mgr };
    const list = async (query: object) =>
      (
        await views.tasks(manager, { box: 'pending', pageSize: 10, ...query })
      ).data.map((item) => item.document.id);
    const tasks = h.testDatabase.connection.repository<{ id: string }>(
      COLLECTIONS.tasks,
    );
    const age = async (documentId: string, values: object) => {
      const { data } = await views.tasks(manager, {
        box: 'pending',
        pageSize: 10,
      });
      const { task } = data.find((item) => item.document.id === documentId)!;
      await tasks.updateMany({ filter: { id: task.id }, values });
    };
    const longAgo = new Date(Date.now() - 73 * 3_600_000);
    await age(late, { createdAt: longAgo, workStartedAt: null });
    // It waited its turn: the assignee could only start now.
    await age(turn, { createdAt: longAgo, workStartedAt: new Date() });
    expect(await list({ overdue: true })).toEqual([late]);
    expect(await list({ q: fresh })).toEqual([fresh]);
    expect((await views.taskGroups(manager)).pending).toMatchObject([
      { approvalKey: 'purchase', count: 3, alert: 1 },
    ]);
    expect((await views.taskGroups({ id: USERS.lin })).mine).toMatchObject([
      { count: 3, alert: 0, drafts: 0 },
    ]);

    const [item] = (
      await views.tasks(manager, {
        box: 'pending',
        pageSize: 10,
        overdue: true,
      })
    ).data;
    expect(item).toMatchObject({
      overdue: true,
      batch: { actions: ['approve', 'reject', 'return'] },
    });
    await h.act(late, USERS.mgr, 'approve');
    await h.act(turn, USERS.mgr, 'reject', { comment: 'No' });
    expect(await list({ box: 'done', result: 'approved' })).toEqual([late]);
    expect(await list({ box: 'done', result: 'rejected' })).toEqual([turn]);
    expect(await list({ box: 'done', result: 'returned' })).toEqual([]);
    const second = await views.tasks(manager, {
      box: 'done',
      pageSize: 1,
      page: 2,
    });
    expect(second.meta).toEqual({ total: 2, page: 2, pageSize: 1 });
    expect(second.data.map((row) => row.document.id)).toEqual([late]);
    // The next step asks for a value, so its task cannot be decided from the list.
    const [asks] = (
      await views.tasks({ id: USERS.gm }, { box: 'pending', pageSize: 10 })
    ).data;
    expect(asks).not.toHaveProperty('batch');
  });

  it.each(['pending', 'custom'])(
    'tasks?q= finds a document by its number but not by a title its approval hides, in the %s box',
    async (box) => {
      const { harness: h } = await setupViews();
      const pkg = flowPackage({ nodes: [approve('mgr'), approve('fin')] });
      await h.install(pkg);
      // Importing refuses such a version now; one stored by an earlier release still runs.
      const permissions = JSON.parse(pkg.files.get('permissions.json')!);
      permissions.fields.title.fin = 'hide';
      await h.testDatabase.connection
        .repository(COLLECTIONS.versions)
        .updateMany({
          filter: { key: 'purchase' },
          values: {
            hash: 'earlier-release',
            files: JSON.stringify({
              ...Object.fromEntries(pkg.files),
              'permissions.json': JSON.stringify(permissions),
            }),
          },
        });
      const start = async (title: string) =>
        (
          await h.engine.start({
            key: 'purchase',
            actor: { id: USERS.lin },
            requestId: requestId(),
            values: { title },
            submit: true,
          })
        ).documentId;
      const chosen = await start('Raise');
      await start('Raise');
      const extensions = new ApprovalExtensionRegistry();
      extensions.boxes.set('custom', {
        box: 'custom',
        async page({ tasks }) {
          const rows = await tasks
            .select('t.id as id')
            .execute<{ id: string | number }>();
          return { taskIds: rows.map((row) => String(row.id)) };
        },
      });
      const views = new ApprovalViews({
        database: h.testDatabase.database,
        engine: h.engine,
        definitions: h.definitions,
        extensions,
      });
      const found = async (q: string) =>
        (
          await views.tasks({ id: USERS.mgr }, { box, q, pageSize: 10 })
        ).data.map((item) => item.document.id);
      expect(await found(chosen)).toEqual([chosen]);
      expect(await found(`#${chosen}`)).toEqual([chosen]);
      expect(await found('Raise')).toEqual([]);
    },
  );

  it('tasks?q= finds matches across more than 1000 matching runs without truncation and escapes LIKE wildcards', async () => {
    const { harness, views, captureQueries } = await setupViews();
    await harness.install(
      flowPackage({ nodes: [approve('mgr')] }, undefined, 'purchase'),
    );
    const db = harness.testDatabase.database.connection();
    const version = await db
      .repository<{ id: string | number }>(COLLECTIONS.versions)
      .findOne({ filter: { key: 'purchase', no: 1 } });
    expect(version).toBeDefined();

    const now = new Date('2026-12-01T00:00:00.000Z');
    const total = 1050;
    const lifecycle = lifecycleDefinitionName();
    for (let start = 0; start < total; start += 200) {
      const batch = Array.from(
        { length: Math.min(200, total - start) },
        (_, offset) => {
          const n = start + offset + 1;
          return {
            approvalKey: 'purchase',
            refKey: null,
            applicantId: USERS.lin,
            versionId: version!.id,
            runId: null,
            status: 'running',
            statusChangedAt: now,
            lifecycleVersion: 1,
            lifecycle,
            title: `Quarterly Budget #${n}`,
            data: JSON.stringify({ title: `Quarterly Budget #${n}`, total: n }),
            createdAt: now,
            updatedAt: now,
          };
        },
      );
      await db.repository(COLLECTIONS.documents).createMany({ values: batch });
    }
    const docIds = (
      await db
        .repository<{ id: string | number }>(COLLECTIONS.documents)
        .findMany({
          sort: (s) => s.field('id').asc(),
          select: (s) => s.fields('id'),
        })
    ).map((r) => r.id);
    expect(docIds).toHaveLength(total);

    for (let start = 0; start < total; start += 200) {
      const batch = Array.from(
        { length: Math.min(200, total - start) },
        (_, offset) => {
          const n = start + offset + 1;
          return {
            approvalKey: 'purchase',
            versionId: version!.id,
            documentId: docIds[start + offset]!,
            recordVersion: 1,
            seq: 1,
            latest: true,
            initiatorId: USERS.lin,
            status: 'running',
            cursor: ['mgr'],
            currentNodeKey: 'mgr',
            title: `Quarterly Budget #${n}`,
            initialData: JSON.stringify({
              title: `Quarterly Budget #${n}`,
              total: n,
            }),
            params: {},
            revision: 0,
            startedAt: now,
            endedAt: null,
          };
        },
      );
      await db.repository(COLLECTIONS.runs).createMany({ values: batch });
    }
    const runIds = (
      await db.repository<{ id: string | number }>(COLLECTIONS.runs).findMany({
        sort: (s) => s.field('id').asc(),
        select: (s) => s.fields('id'),
      })
    ).map((r) => r.id);
    expect(runIds).toHaveLength(total);

    for (let start = 0; start < total; start += 200) {
      const batch = Array.from(
        { length: Math.min(200, total - start) },
        (_, offset) => ({
          runId: runIds[start + offset]!,
          nodeKey: 'mgr',
          nodeType: 'approve',
          attempt: 1,
          status: 'active',
          outcome: null,
          auto: null,
          startedAt: now,
          endedAt: null,
        }),
      );
      await db.repository(COLLECTIONS.nodeRuns).createMany({ values: batch });
    }
    const nodeRunIds = (
      await db
        .repository<{ id: string | number }>(COLLECTIONS.nodeRuns)
        .findMany({
          sort: (s) => s.field('id').asc(),
          select: (s) => s.fields('id'),
        })
    ).map((r) => r.id);
    expect(nodeRunIds).toHaveLength(total);

    // Assign ONLY the oldest (#1) and newest (#1050) matching runs to USERS.mgr; the middle 1048 go to USERS.gm.
    for (let start = 0; start < total; start += 200) {
      const batch = Array.from(
        { length: Math.min(200, total - start) },
        (_, offset) => {
          const index = start + offset;
          const isTarget = index === 0 || index === total - 1;
          return {
            runId: runIds[index]!,
            nodeRunId: nodeRunIds[index]!,
            approvalKey: 'purchase',
            nodeKey: 'mgr',
            kind: 'main',
            assigneeId: isTarget ? USERS.mgr : USERS.gm,
            status: 'pending',
            auto: null,
            seq: null,
            parentTaskId: null,
            completionMode: null,
            fromTaskId: null,
            comment: null,
            actedAt: null,
            createdAt: now,
            updatedAt: now,
          };
        },
      );
      await db.repository(COLLECTIONS.tasks).createMany({ values: batch });
    }

    // Both #1050 (newest) and #1 (oldest, beyond the former 1000-row cap) must be found.
    const found = await views.tasks(
      { id: USERS.mgr },
      { box: 'pending', q: 'quarterly budget', pageSize: 10 },
    );
    expect(found.data.map((item) => item.document.title)).toEqual([
      'Quarterly Budget #1050',
      'Quarterly Budget #1',
    ]);
    expect(found.meta.nextPageToken).toBeUndefined();

    // Cursor pagination with pageSize=1 visits #1050 then #1.
    const p1 = await views.tasks(
      { id: USERS.mgr },
      { box: 'pending', q: 'quarterly budget', pageSize: 1 },
    );
    expect(p1.data.map((item) => item.document.title)).toEqual([
      'Quarterly Budget #1050',
    ]);
    expect(p1.meta.nextPageToken).toBeDefined();
    const p2 = await views.tasks(
      { id: USERS.mgr },
      {
        box: 'pending',
        q: 'quarterly budget',
        pageSize: 1,
        pageToken: p1.meta.nextPageToken,
      },
    );
    expect(p2.data.map((item) => item.document.title)).toEqual([
      'Quarterly Budget #1',
    ]);
    expect(p2.meta.nextPageToken).toBeUndefined();

    // Wildcard characters in q match literally rather than as SQL LIKE wildcards.
    const wildcardDoc = await harness.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      submit: true,
      values: { title: 'Discount 100%_! off', total: 1 },
    });
    await harness.engine.start({
      key: 'purchase',
      actor: { id: USERS.lin },
      requestId: requestId(),
      submit: true,
      values: { title: 'Discount 1000 off', total: 1 },
    });
    const literalPercent = await views.tasks(
      { id: USERS.mgr },
      { box: 'pending', q: '100%', pageSize: 10 },
    );
    expect(literalPercent.data.map((item) => item.document.id)).toEqual([
      wildcardDoc.documentId,
    ]);

    const extensions = new ApprovalExtensionRegistry();
    extensions.boxes.set('custom', {
      box: 'custom',
      async page({ tasks }, viewer, query) {
        const rows = await tasks
          .where('t.assigneeId', '=', viewer.id)
          .select('t.id as id')
          .orderBy('t.id', 'desc')
          .limit(query.pageSize)
          .execute<{ id: string | number }>();
        return { taskIds: rows.map((row) => String(row.id)) };
      },
    });
    const extended = new ApprovalViews({
      database: harness.testDatabase.database,
      engine: harness.engine,
      definitions: harness.definitions,
      extensions,
    });
    for (const box of ['pending', 'custom']) {
      for (const q of ['%', '_', '%_!']) {
        const result = await extended.tasks(
          { id: USERS.mgr },
          { box, q, pageSize: 10 },
        );
        expect(result.data.map((row) => row.document.id)).toEqual([
          wildcardDoc.documentId,
        ]);
        const { result: empty, queries } = await captureQueries(() =>
          extended.tasks({ id: USERS.gm }, { box, q, pageSize: 10 }),
        );
        expect(empty.data).toEqual([]);
        expect(
          queries.filter(
            ({ sql }) =>
              isTableDataQuery(sql, normalizeSql(COLLECTIONS.tasks)) &&
              /like/i.test(sql),
          ),
        ).toHaveLength(1);
      }
    }

    // Also verify waitingSince() batches > 200 live runs safely within dialect parameter limits.
    const { result: waitingSorted, queries: waitingQueries } =
      await captureQueries(() =>
        views.documents(
          { id: USERS.admin, canView: true },
          { mine: false, sort: 'waiting', page: 1, pageSize: 5 },
        ),
      );
    expect(waitingSorted.data).toHaveLength(5);
    expect(waitingSorted.meta.total).toBe(total + 2);
    const nodeRunTable = normalizeSql(COLLECTIONS.nodeRuns);
    const nodeRunQueries = waitingQueries.filter((q) =>
      isTableDataQuery(q.sql, nodeRunTable),
    );
    // 1052 live runs batched in chunks of 200 => 6 queries, each binding <= 200 runIds
    // (dialects like PostgreSQL/Oracle may bind an extra timezone parameter alongside status).
    expect(nodeRunQueries.length).toBeGreaterThanOrEqual(6);
    for (const q of nodeRunQueries) {
      expect(normalizeSql(q.sql)).toContain('runid');
      const runIdBindings = q.bindings
        .map(String)
        .filter((value) => /^\d+$/.test(value));
      expect(runIdBindings.length).toBeGreaterThan(0);
      expect(runIdBindings.length).toBeLessThanOrEqual(200);
    }
  });
});
