import { notificationServiceToken } from '@nocobase/notification';
import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import type { Application } from '@nocobase/app-server/application';
import { createAppTest } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';
import { expect, vi } from 'vitest';
import { z } from 'zod';

import { checkApprovalPackageFully } from '../../server/code/check.js';
import {
  defineApprovalFunction,
  approvalFunctionsToken,
} from '../../server/index.js';
import {
  approvalDefinitionsServiceToken,
  approvalEngineToken,
  approvalExtensionsToken,
} from '../../server/tokens.js';
import type { ApprovalNodeType } from '../../server/node-types.js';
import { Transitions } from '../../server/engine/transitions.js';
import { COLLECTIONS } from '../../shared/names.js';
import { createApprovalFlowsTestServer, testConfig } from '../fixtures/app.js';
import { account, request } from '../helpers/http.js';

// Oracle DDL and requests are slow; the scenario makes many of them.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 300_000 });
else vi.setConfig({ testTimeout: 60_000 });

const test = createAppTest({
  createServer: createApprovalFlowsTestServer().create,
  config: {
    ...testConfig,
  },
  scope: 'test',
});

const hooks = (moments: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(moments).map(([moment, run]) => [
      `hooks/${moment}.ts`,
      `import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
        import type { Values } from '../approval-env';
        export default defineHook<Values, ${JSON.stringify(moment)}>({
          id: ${JSON.stringify(moment.replaceAll('.', '-'))},
          title: 'Test event', description: 'Run the test event', kind: 'custom',
          ${run}
        });`,
    ]),
  );

function files(
  nodes: object[],
  source: Record<string, string> | '',
  settings: object = {},
) {
  const json = {
    'approval.json': { name: 'Hook approvals' },
    'model.json': {
      fields: [
        { name: 'reason', type: 'string' },
        { name: 'amount', type: 'integer' },
        { name: 'computed', type: 'integer' },
        { name: 'decision', type: 'string' },
      ],
    },
    'permissions.json': {
      fields: {
        reason: { start: 'req', resubmit: 'req', lead: 'read', fin: 'read' },
        amount: { start: 'edit', resubmit: 'edit', lead: 'read' },
        computed: {
          start: 'read',
          resubmit: 'read',
          lead: 'read',
          fin: 'read',
        },
        decision: { lead: 'edit', fin: 'edit' },
      },
    },
    'flow.json': {
      start: {
        draft: true,
        initiators: [{ type: 'role', params: { roles: ['hook-tester'] } }],
      },
      settings,
      nodes,
    },
    'locales/en-US.json': { 'hook.invalid': 'Check your reason.' },
  };
  for (const columns of Object.values(json['permissions.json'].fields)) {
    for (const column of ['lead', 'fin'] as const)
      if (!JSON.stringify(nodes).includes(`"key":"${column}"`))
        Reflect.deleteProperty(columns, column);
  }
  return new Map([
    ...Object.entries(json).map(([name, value]): [string, string] => [
      name,
      JSON.stringify(value),
    ]),
    ...(source ? Object.entries(source) : []),
  ]);
}

const node = (
  key: string,
  type: 'approve' | 'handle' = 'approve',
  extra: object = {},
) => ({
  key,
  type,
  name: key,
  assignee: { type: 'env' },
  ...extra,
});

async function setup(app: Application, testApp: Parameters<typeof signIn>[0]) {
  const db = app.container.resolve(databaseManagerToken).connection();
  const engine = app.container.resolve(approvalEngineToken);
  const registry = app.container.resolve(approvalFunctionsToken);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const role = await admin.fetch(
    '/authorization/permissionSets',
    request({ key: 'hook-tester', title: 'Hook tester', grants: [] }),
  );
  expect(role.status).toBe(201);
  const people: {
    id: string;
    username: string;
    session: () => ReturnType<typeof signIn>;
  }[] = [];
  for (const name of ['applicant', 'lead', 'finance']) {
    const user = account(`hooktest${name}`, 'hook-tester');
    const response = await admin.fetch('/users', request(user));
    const body = (await response.json()) as { data: { id: string } };
    expect({ status: response.status, body }).toMatchObject({ status: 201 });
    people.push({
      id: String(body.data.id),
      username: user.username,
      session: () => signIn(testApp, user),
    });
  }
  const [applicant, lead, finance] = people;
  await db.builder.createCollection('hookLedger', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('entry');
  });
  await db.builder.createCollection('hookOther', (table) => {
    table.bigInt('id').primary().autoIncrement().notNull();
    table.string('entry');
  });
  const ledger = db.repository<{ id: number | string; entry: string }>(
    'hookLedger',
  );
  const trail = async () =>
    (await ledger.findMany({ sort: (s) => s.field('id').asc() })).map(
      (row) => row.entry,
    );
  const publish = async (
    source: Record<string, string> | '',
    nodes: object[] = [node('lead')],
    assignments: Record<string, string[]> = {
      lead: [lead.id],
      fin: [finance.id],
    },
    settings: object = {},
    extraFiles: Record<string, unknown> = {},
  ) => {
    const archive = files(nodes, source, settings);
    for (const [path, content] of Object.entries(extraFiles))
      archive.set(
        path,
        typeof content === 'string' ? content : JSON.stringify(content),
      );
    archive.set(
      'env.json',
      JSON.stringify({
        nodes: Object.fromEntries(
          Object.entries(assignments)
            .filter(
              ([key, ids]) =>
                ids.length && JSON.stringify(nodes).includes(`"key":"${key}"`),
            )
            .map(([key, ids]) => [
              key,
              {
                users: ids.map(
                  (id) => people.find((person) => person.id === id)!.username,
                ),
              },
            ]),
        ),
      }),
    );
    const definitions = app.container.resolve(approvalDefinitionsServiceToken);
    const result = await definitions.importPackage(
      { key: 'hooks', files: archive },
      { activate: true },
    );
    if (!result.activated) throw new Error(JSON.stringify(result));
    await db.repository(COLLECTIONS.settings).updateMany({
      filter: { key: 'hooks' },
      values: { enabled: true },
    });
    return result;
  };
  const start = (
    values: { reason: string; amount: number | null } = {
      reason: 'leave',
      amount: 2,
    },
    submit = true,
  ) =>
    engine.start({
      actor: applicant,
      key: 'hooks',
      requestId: randomUUID(),
      submit,
      values,
    });
  const tasks = async (runId: string) =>
    db
      .repository<{
        id: number | string;
        nodeKey: string;
        status: string;
        assigneeId: string;
      }>(COLLECTIONS.tasks)
      .findMany({ filter: { runId } });
  const act = async (
    runId: string,
    person = lead,
    action: Parameters<typeof engine.act>[1] = 'approve',
    input: Partial<Parameters<typeof engine.act>[3]> = {},
  ) => {
    const task = (await tasks(runId)).find(
      (item) => item.assigneeId === person.id && item.status === 'pending',
    );
    expect(task).toBeDefined();
    const run = await db
      .repository<{ revision: number }>(COLLECTIONS.runs)
      .findOne({ filter: { id: runId } });
    return engine.act(String(task!.id), action, person, {
      requestId: randomUUID(),
      revision: run!.revision,
      ...input,
    });
  };
  return {
    db,
    engine,
    registry,
    admin,
    applicant,
    lead,
    finance,
    publish,
    start,
    tasks,
    act,
    ledger,
    trail,
  };
}

const trace = (label: string) =>
  `await ctx.db.repository('hookLedger').createOne({ values: { entry: ${label} } });`;
const recordContext = `async run(ctx) { ${trace('JSON.stringify([ctx.event, ctx.actor, ctx.changes])')} }`;

test('hook context carries plugin saves through resume and synchronous submission', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  let waiting = true;
  let nodeRunId = '';
  const result = {
    kind: 'complete' as const,
    outcome: 'ok',
    save: { decision: 'checked' },
  };
  app.container.resolve(approvalExtensionsToken).nodeTypes.set('audit', {
    type: 'audit',
    schema: { type: 'object' },
    outcomes: ['ok'],
    compile: () => null,
    async enter({ nodeRun }) {
      nodeRunId = String(nodeRun.id);
      return waiting
        ? { kind: 'wait' }
        : { ...result, save: { ...result.save, amount: 5 } };
    },
  });
  const audit = { key: 'verify', type: 'audit', name: 'Verify', config: {} };
  const resume = (save = true) =>
    f.engine.kernel.resumeNode({
      nodeRunId,
      requestId: randomUUID(),
      result: save ? result : { kind: 'complete', outcome: 'ok' },
    });
  const trail = async () => (await f.trail()).map((entry) => JSON.parse(entry));
  const changes = { decision: { from: null, to: 'checked' } };
  const system = { system: true };
  await f.publish(hooks({ afterEnd: recordContext }), [audit]);
  await f.start();
  await resume();
  expect.soft(await trail()).toEqual([['afterEnd', system, changes]]);
  await f.start();
  await resume(false);
  expect.soft((await trail()).at(-1)).toEqual(['afterEnd', system, {}]);
  waiting = false;
  await f.start();
  expect.soft((await trail()).at(-1)).toEqual([
    'afterEnd',
    expect.objectContaining({ id: f.applicant.id }),
    {
      reason: { from: null, to: 'leave' },
      amount: { from: null, to: 5 },
      ...changes,
    },
  ]);
  const draft = await f.start({ reason: 'leave', amount: 5 }, false);
  await f.engine.submit({
    documentId: draft.documentId,
    actor: f.applicant,
    requestId: randomUUID(),
    values: { amount: 2 },
  });
  expect
    .soft((await trail()).at(-1))
    .toEqual([
      'afterEnd',
      expect.objectContaining({ id: f.applicant.id }),
      changes,
    ]);
  waiting = true;
  for (const next of [
    node('lead'),
    node('lead', 'handle'),
    { key: 'copy', type: 'cc', name: 'Copy', to: [{ type: 'applicant' }] },
  ]) {
    const event = `node.${next.key}.afterEnter`;
    await f.publish(hooks({ [event]: recordContext }), [audit, next]);
    const before = (await trail()).length;
    await f.start();
    await resume();
    expect
      .soft((await trail()).slice(before))
      .toEqual([[event, system, changes]]);
  }
});

test('hooks of container children carry the acting person, the system and the container saves', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  let nodeRunId = '';
  const result = {
    kind: 'complete' as const,
    outcome: 'ok',
    save: { decision: 'checked' },
  };
  app.container.resolve(approvalExtensionsToken).nodeTypes.set('group', {
    type: 'group',
    schema: { type: 'object' },
    outcomes: ['ok'],
    compile: () => null,
    async enter({ container, nodeRun }) {
      nodeRunId = String(nodeRun.id);
      await container!.enterChildren(await container!.matched());
      return { kind: 'wait' };
    },
    container: { onChildSettle: async () => result },
  });
  await f.publish(
    hooks(
      Object.fromEntries(
        ['node.lead.afterLeave', 'node.fin.afterLeave', 'afterEnd'].map(
          (event) => [event, recordContext],
        ),
      ),
    ),
    [
      {
        key: 'group',
        type: 'group',
        config: { branches: [{ node: node('lead') }, { node: node('fin') }] },
      },
    ],
  );
  const trail = async () => (await f.trail()).map((entry) => JSON.parse(entry));
  const ending = (actor: object, changes: object) => [
    ['node.lead.afterLeave', actor, changes],
    ['node.fin.afterLeave', actor, changes],
    ['afterEnd', actor, { decision: { from: null, to: 'checked' } }],
  ];
  // One approval closes the other child; the container saves over what the person entered.
  await f.act((await f.start()).runId!, f.lead, 'approve', {
    values: { decision: 'yes' },
  });
  expect(await trail()).toEqual(
    ending(expect.objectContaining({ id: f.lead.id }), {
      decision: { from: null, to: 'yes' },
    }),
  );
  await f.start();
  await f.engine.kernel.resumeNode({
    nodeRunId,
    requestId: randomUUID(),
    result,
  });
  expect((await trail()).slice(3)).toEqual(ending({ system: true }, {}));
});

test('hook context distinguishes plugin termination from human actions', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({ 'node.lead.afterLeave': recordContext, afterEnd: recordContext }),
    [node('lead')],
    undefined,
    { withdraw: 'beforeEnd' },
  );
  const trail = async () => (await f.trail()).map((entry) => JSON.parse(entry));
  const ending = (actor: object, changes: object = {}) => [
    ['node.lead.afterLeave', actor, changes],
    ['afterEnd', actor, changes],
  ];
  const stop = async () => ({
    documentId: (await f.start()).documentId,
    reason: 'Stopped',
    requestId: randomUUID(),
  });
  await f.engine.kernel.terminateDocument({
    ...(await stop()),
    source: 'audit',
  });
  expect.soft(await trail()).toEqual(ending({ system: true }));
  const lead = expect.objectContaining({ id: f.lead.id });
  await f.engine.terminate({
    ...(await stop()),
    actor: { ...f.lead, admin: true },
  });
  expect((await trail()).slice(-2)).toEqual(ending(lead));
  await f.act((await f.start()).runId!, f.lead, 'approve', {
    values: { decision: 'yes' },
  });
  expect((await trail()).slice(-2)).toEqual(
    ending(lead, { decision: { from: null, to: 'yes' } }),
  );
  await f.engine.withdraw({
    documentId: (await f.start()).documentId,
    actor: f.applicant,
    requestId: randomUUID(),
  });
  expect((await trail()).at(-1)).toEqual([
    'node.lead.afterLeave',
    expect.objectContaining({ id: f.applicant.id }),
    {},
  ]);
});

test('hooks.start.reject and hooks.precheck: HTTP fields, rollback and computed preview', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      beforeStart: `run(ctx) {
      if (ctx.values.reason === 'invalid') return ctx.reject({ field: 'reason', message: ctx.t('hook.invalid') });
      return { set: { computed: (ctx.values.amount ?? 0) * 2 } };
    }`,
      afterStart: `async run(ctx) { ${trace("'submitted'")} }`,
    }),
  );
  const participant = await f.applicant.session();
  const {
    data: { versionId, revision },
  } = await (await participant.fetch('/approvalFlows/hooks/startForm')).json();
  const direct = await participant.fetch(
    '/approvalFlows/hooks/documents',
    request({
      requestId: randomUUID(),
      versionId,
      revision,
      submit: true,
      values: { reason: 'invalid' },
    }),
  );
  expect(direct.status).toBe(400);
  expect(await direct.json()).toMatchObject({
    error: {
      reason: 'HOOK_REJECTED',
      fieldViolations: [
        { field: 'values.reason', description: 'Check your reason.' },
      ],
      metadata: { event: 'beforeStart' },
    },
  });
  expect(await f.db.repository(COLLECTIONS.documents).findMany()).toEqual([]);
  const draft = await f.start(undefined, false);
  const path = `/approvalFlows/documents/${draft.documentId}/precheck`;
  const rejected = await participant.fetch(
    path,
    request({ event: 'start', values: { reason: 'invalid' } }),
  );
  expect(rejected.status).toBe(200);
  expect(await rejected.json()).toMatchObject({
    data: { ok: false, fieldViolations: [{ field: 'values.reason' }], set: {} },
  });
  const accepted = await participant.fetch(
    path,
    request({ event: 'start', values: { amount: 9 } }),
  );
  expect(accepted.status).toBe(200);
  expect(await accepted.json()).toEqual({
    data: { ok: true, fieldViolations: [], set: { computed: 18 } },
  });
  expect((await f.engine.documentRow(f.db, draft.documentId)).data).toBe(
    '{"reason":"leave","amount":2}',
  );
  expect(await f.db.repository(COLLECTIONS.runs).findMany()).toEqual([]);
  expect(
    await f.db
      .repository(COLLECTIONS.versions)
      .findOne({ filter: { id: versionId } }),
  ).toMatchObject({ firstUsedAt: null });
  expect(await f.trail()).toEqual([]);
  const outsider = await f.finance.session();
  expect((await outsider.fetch(path, request({ event: 'start' }))).status).toBe(
    403,
  );
});

test('hooks.start.set: computed field is in the snapshot, event and branch input', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      beforeStart: `run() { return { set: { computed: 4 } }; }`,
    }),
    [
      {
        key: 'check',
        type: 'branch',
        name: 'Check',
        branches: [
          {
            key: 'matched',
            name: 'Matched',
            when: 'values.computed == 4',
            nodes: [node('lead')],
          },
          { key: 'else', name: 'Else', else: true, nodes: [node('fin')] },
        ],
      },
    ],
  );
  const { runId } = await f.start();
  expect((await f.tasks(runId!)).map((item) => item.nodeKey)).toEqual(['lead']);
  const run = await f.db
    .repository<{ initialData: string }>(COLLECTIONS.runs)
    .findOne({ filter: { id: runId! } });
  expect(JSON.parse(run!.initialData)).toMatchObject({ computed: 4 });
  const event = await f.db
    .repository<{ data: string }>(COLLECTIONS.events)
    .findOne({ filter: { runId, action: 'submit' } });
  expect(JSON.parse(event!.data)).toMatchObject({
    changes: { computed: { from: null, to: 4, computed: true } },
  });
});

test('hooks.start.auto: automatic approvals run post hooks in order on the same connection', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      beforeStart: `run(ctx) { return { set: { computed: ctx.event === 'beforeStart' ? 4 : 0 } }; }`,
      afterStart: `async run(ctx) { ${trace("ctx.event + ':' + ctx.values.computed")} }`,
      'node.lead.afterEnter': `async run(ctx) { ${trace('ctx.event')} }`,
      'node.lead.afterAct': `async run(ctx) { ${trace("ctx.event + ':' + ctx.auto")} }`,
      'node.lead.afterLeave': `async run(ctx) { ${trace("ctx.event + ':' + ctx.outcome")} }`,
      afterEnd: `async run(ctx) { ${trace("ctx.event + ':' + ctx.outcome")} }`,
    }),
    [node('lead')],
    { lead: [f.applicant.id] },
    { onApplicant: 'autoApprove' },
  );
  expect((await f.start()).status).toBe('approved');
  expect(await f.trail()).toEqual([
    'afterStart:4',
    'node.lead.afterEnter',
    'node.lead.afterAct:applicant',
    'node.lead.afterLeave:approved',
    'afterEnd:approved',
  ]);
});

test('hooks.node.single and hooks.node.handle: decision changes and next entry', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      'node.lead.beforeAct': `run(ctx) {
      if (ctx.event === 'node.lead.beforeAct' && ctx.completes && ctx.node.policy?.name === 'any' && ctx.node.verdict?.kind === 'pass')
        return { set: { computed: 6 } };
    }`,
      'node.lead.afterAct': `async run(ctx) { ${trace("ctx.changes.decision?.to + ':' + ctx.changes.computed?.to")} }`,
      'node.lead.afterLeave': `async run(ctx) { ${trace("'lead:' + ctx.outcome")} }`,
      'node.fin.afterEnter': `async run(ctx) { ${trace("'fin:' + ctx.values.computed")} }`,
      'node.fin.beforeAct': `run(ctx) { if (ctx.action === 'done' && ctx.values.decision !== 'filed') return ctx.reject({ message: 'File it first.' }); }`,
      'node.fin.afterAct': `async run(ctx) { ${trace('ctx.action')} }`,
      'node.fin.afterLeave': `async run(ctx) { ${trace('ctx.outcome')} }`,
    }),
    [node('lead'), node('fin', 'handle')],
  );
  const { runId, documentId } = await f.start();
  await f.act(runId!, f.lead, 'approve', { values: { decision: 'checked' } });
  expect(await f.trail()).toEqual(['checked:6', 'lead:approved', 'fin:6']);
  const assignee = await f.finance.session();
  const precheck = await assignee.fetch(
    `/approvalFlows/documents/${documentId}/precheck`,
    request({ event: 'act', action: 'done' }),
  );
  expect(await precheck.json()).toMatchObject({
    data: { ok: false, fieldViolations: [{ description: 'File it first.' }] },
  });
  await expect(f.act(runId!, f.finance, 'complete')).rejects.toMatchObject({
    code: 'HOOK_REJECTED',
  });
  expect(
    (
      await f.act(runId!, f.finance, 'complete', {
        values: { decision: 'filed' },
      })
    ).status,
  ).toBe('approved');
  expect(await f.trail()).toEqual([
    'checked:6',
    'lead:approved',
    'fin:6',
    'done',
    'approved',
  ]);
});

for (const event of ['node.lead.afterLeave', 'afterEnd']) {
  test(
    'termination can bypass a failing ' + event,
    async ({ app, testApp }) => {
      const f = await setup(app, testApp);
      await f.publish(
        hooks({ [event]: "run() { throw new Error('failed'); }" }),
      );
      const { runId, documentId } = await f.start();
      const input = {
        documentId,
        actor: { id: f.lead.id, admin: true },
        reason: 'Stopped',
        requestId: randomUUID(),
      };
      await expect(f.engine.terminate(input)).rejects.toMatchObject({
        code: 'HOOK_FAILED',
      });
      expect((await f.tasks(runId!))[0]?.status).toBe('pending');
      expect(
        await f.engine.terminate({ ...input, skipHooks: true }),
      ).toMatchObject({ status: 'terminated' });
      expect((await f.tasks(runId!))[0]?.status).toBe('cancelled');
    },
  );
}
test('concurrent retries share the decision and run its effects once', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({ afterEnd: `async run(ctx){ ${trace('ctx.outcome')} }` }),
  );
  const { runId } = await f.start();
  const send = vi.spyOn(
    app.container.resolve(notificationServiceToken),
    'send',
  );
  const input = { requestId: randomUUID(), revision: 0 };
  const [task] = await f.tasks(runId!);
  const decide = () => f.engine.act(String(task!.id), 'approve', f.lead, input);
  // SQLite serializes writes. Give both transactions the same initial receipt
  // miss so the loser must resolve a real revision conflict after rollback.
  const receipt = vi
    .spyOn(Transitions.prototype, 'request')
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(undefined);
  try {
    const results = await Promise.all([decide(), decide()]);
    expect(results.map((r) => r.replayed).sort()).toEqual([false, true]);
    expect(results[0]).toEqual({
      ...results[1],
      replayed: results[0].replayed,
    });
  } finally {
    receipt.mockRestore();
  }
  expect(await f.trail()).toEqual(['approved']);
  expect(
    send.mock.calls.filter(
      ([input]) =>
        'template' in input && input.template === 'approvalFlows.approved',
    ),
  ).toHaveLength(1);
});
test('hooks.node.countersign: rejected stale revision runs no hooks, retry leaves once', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      'node.lead.afterAct': `async run(ctx) { ${trace('String(ctx.completes)')} }`,
      'node.lead.afterLeave': `async run(ctx) { ${trace('ctx.outcome')} }`,
    }),
    [node('lead', 'approve', { mode: 'all' })],
    { lead: [f.lead.id, f.finance.id] },
  );
  const { runId } = await f.start();
  const results = await Promise.allSettled([
    f.act(runId!, f.lead, 'approve', { revision: 0 }),
    f.act(runId!, f.finance, 'approve', { revision: 0 }),
  ]);
  expect(
    results.filter((result) => result.status === 'fulfilled'),
  ).toHaveLength(1);
  expect(results.find((result) => result.status === 'rejected')).toMatchObject({
    reason: { code: 'DOCUMENT_CHANGED' },
  });
  expect(await f.trail()).toEqual(['false']);
  const pending = (await f.tasks(runId!)).find(
    (task) => task.status === 'pending',
  )!;
  await f.act(runId!, pending.assigneeId === f.lead.id ? f.lead : f.finance);
  expect(await f.trail()).toEqual(['false', 'true', 'approved']);
});

test('keeps an unverified hook reference internal even when notifications fire', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const send = vi.spyOn(
    app.container.resolve(notificationServiceToken),
    'send',
  );
  await f.publish(
    hooks({
      afterEnd: `async run(ctx){await ctx.setRefKey('leave:'+ctx.values.decision);}`,
    }),
    [node('lead')],
    { lead: [f.lead.id] },
  );
  const { documentId, runId } = await f.start();
  await f.act(String(runId), f.lead, 'approve', {
    values: { decision: 'PrivateHookMarker' },
  });
  expect(
    await f.db
      .repository(COLLECTIONS.documents)
      .findOne({ filter: { id: documentId } }),
  ).toMatchObject({ refKey: 'leave:PrivateHookMarker' });
  const session = await f.applicant.session();
  expect(
    await (
      await session.fetch('/approvalFlows/documents/' + documentId)
    ).json(),
  ).toMatchObject({ data: { refKey: null } });
  expect(
    await (
      await session.fetch(
        '/approvalFlows/documents?refKey=leave:PrivateHookMarker',
      )
    ).json(),
  ).toMatchObject({ meta: { total: 0 } });
  expect(
    send.mock.calls.some(
      ([input]) =>
        'template' in input && input.template === 'approvalFlows.approved',
    ),
  ).toBe(true);
  expect(JSON.stringify(send.mock.calls)).not.toContain('PrivateHookMarker');
  const numeric = await f.start();
  await f.act(String(numeric.runId), f.lead, 'approve', {
    values: { decision: '837423' },
  });
  expect(
    await (
      await session.fetch('/approvalFlows/documents?refKey=leave:837423')
    ).json(),
  ).toMatchObject({ meta: { total: 0 } });
  expect(JSON.stringify(send.mock.calls)).not.toContain('leave:837423');
});

test('hooks.end.business: function writes and refKey commit together on SQLite, failure rolls back and drops callbacks', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const committed: string[] = [];
  f.registry.register(
    defineApprovalFunction({
      name: 'hr.consume',
      title: 'Consume leave',
      readOnly: false,
      args: z.object({ amount: z.number() }),
      result: z.object({ remaining: z.number() }),
      async run(
        { transaction, afterCommit, setRefKey, idempotencyKey },
        { amount },
      ) {
        afterCommit(async () => {
          committed.push(idempotencyKey);
          throw new Error('Best effort notification failed');
        });
        const { record } = await transaction
          .repository('hookLedger')
          .createOne({ values: { entry: 'consumed' } });
        await setRefKey(`leave:${String(record['id'])}`);
        if (amount > 2) throw new Error('Insufficient leave');
        return { remaining: 2 - amount };
      },
    }),
  );
  await f.publish(
    hooks({
      afterStart: `async run(ctx) { await ctx.setRefKey('pending'); }`,
      afterEnd: `run: async (ctx) => {
      if (ctx.outcome === 'approved') await ctx.fn('hr.consume', { amount: ctx.values.amount ?? 0 });
    }`,
    }),
  );
  const list = await f.admin.fetch('/approvalFlows/functions');
  expect(list.status).toBe(200);
  expect(await list.json()).toMatchObject({
    data: [
      {
        name: 'hr.consume',
        readOnly: false,
        args: { type: 'object' },
        result: { type: 'object' },
      },
    ],
  });
  expect(
    (await (await f.applicant.session()).fetch('/approvalFlows/functions'))
      .status,
  ).toBe(403);
  const refused = await f.start({ reason: 'long', amount: 3 });
  await expect(f.act(refused.runId!)).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: { event: 'afterEnd', kind: 'function' },
  });
  expect(await f.trail()).toEqual([]);
  expect(committed).toEqual([]);
  expect(await f.engine.documentRow(f.db, refused.documentId)).toMatchObject({
    status: 'running',
    refKey: 'pending',
  });
  expect((await f.tasks(refused.runId!))[0].status).toBe('pending');
  const accepted = await f.start();
  expect((await f.act(accepted.runId!)).status).toBe('approved');
  expect(await f.trail()).toEqual(['consumed']);
  expect(committed).toHaveLength(1);
  expect(await f.engine.documentRow(f.db, accepted.documentId)).toMatchObject({
    refKey: expect.stringMatching(/^leave:/),
  });
});

test('hooks.return and hooks.withdraw: new rounds, cancellation and final state', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      beforeStart: `run(ctx){if(ctx.values.reason==='invalid')return ctx.reject({field:'reason',message:ctx.t('hook.invalid')});}`,
      'node.lead.afterEnter': `async run(ctx) { ${trace("ctx.node.key + ':' + ctx.round")} }`,
      'node.fin.afterEnter': `async run(ctx) { ${trace("ctx.node.key + ':' + ctx.round")} }`,
      'node.lead.afterLeave': `async run(ctx) { ${trace("ctx.outcome + ':' + (ctx.target?.node ?? '')")} }`,
      'node.fin.afterLeave': `async run(ctx) { ${trace("ctx.outcome + ':' + (ctx.target?.node ?? '')")} }`,
      afterEnd: `async run(ctx) { ${trace('ctx.outcome')} }`,
    }),
    [
      node('lead', 'approve', { actions: { return: ['applicant'] } }),
      node('fin', 'approve', { actions: { return: ['applicant'] } }),
    ],
    undefined,
    { withdraw: 'beforeEnd' },
  );
  const { runId, documentId } = await f.start();
  await f.act(runId!);
  await f.act(runId!, f.finance, 'return', {
    target: 'applicant',
    comment: 'Ask applicant',
  });
  expect(await f.trail()).toEqual([
    'lead:1',
    'approved:',
    'fin:1',
    'returned:applicant',
  ]);
  const retry = { documentId, actor: f.applicant, requestId: randomUUID() };
  await expect(
    f.engine.resubmit({ ...retry, values: { reason: 'invalid' } }),
  ).rejects.toMatchObject({ code: 'HOOK_REJECTED' });
  for (const table of [COLLECTIONS.requests, COLLECTIONS.transitions])
    expect(
      await f.db
        .repository(table)
        .count({ filter: { requestId: retry.requestId } }),
    ).toBe(0);
  await f.engine.resubmit(retry);
  await expect(f.engine.resubmit(retry)).resolves.toMatchObject({
    replayed: true,
  });
  await f.engine.withdraw({
    documentId,
    actor: f.applicant,
    requestId: randomUUID(),
  });
  // Withdrawn to change it, the document has not ended; canceling it does, once.
  expect((await f.trail()).slice(4)).toEqual(['lead:1', 'cancelled:']);
  const cancel = { documentId, actor: f.applicant, requestId: randomUUID() };
  await f.engine.cancel(cancel);
  await expect(f.engine.cancel(cancel)).resolves.toMatchObject({
    replayed: true,
  });
  expect((await f.trail()).slice(6)).toEqual(['withdrawn']);
});

for (const [kind, source] of [
  ['error', "throw new Error('broken');"],
  ['timeout', 'while (true) {}'],
  [
    'function',
    "try { await ctx.fn('hr.removed', {}); } catch { /* still rolls back */ }",
  ],
])
  test(`hooks.error: ${kind} rolls back direct writes and approval events`, async ({
    app,
    testApp,
  }) => {
    const f = await setup(app, testApp);
    // A computed name models a function no longer registered after publication.
    const code = source.replace("'hr.removed'", "['hr', 'removed'].join('.')");
    await f.publish(
      hooks({
        afterStart: `async run(ctx) { ${trace("'partial'")} ${code} }`,
      }),
    );
    await expect(f.start()).rejects.toMatchObject({
      code: 'HOOK_FAILED',
      details: { event: 'afterStart', kind },
    });
    expect(await f.trail()).toEqual([]);
    expect(await f.db.repository(COLLECTIONS.documents).findMany()).toEqual([]);
    expect(await f.db.repository(COLLECTIONS.events).findMany()).toEqual([]);
  });

test('hooks.data: reserved writes roll back and business writes have audit entries', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      afterStart: `async run(ctx) {
    const table = ctx.values.reason === 'denied' ? 'approvalFlowDocuments' : 'hookLedger';
    if(ctx.values.reason === 'denied'){
      await ctx.db.repository('hookOther').createOne({values:{entry:'rollback'}});
      await ctx.db.repository(table).deleteMany({filter:{id:'1'}});
    }
    const repo = ctx.db.repository(table);
    const { record } = await repo.createOne({ values: { entry: 'created' } });
    await repo.updateMany({ filter: { id: String(record['id']) }, values: { entry: 'updated' } });
  }`,
    }),
  );
  await expect(f.start({ reason: 'denied', amount: 1 })).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    message: expect.stringContaining('reserved'),
  });
  expect(await f.db.repository('hookOther').findMany()).toEqual([]);
  expect(await f.db.repository(COLLECTIONS.documents).findMany()).toEqual([]);
  const { runId } = await f.start();
  expect(await f.trail()).toEqual(['updated']);
  const audit = await f.db
    .repository<{ data: string; actorId: string }>(COLLECTIONS.events)
    .findMany({
      filter: { runId, action: 'hook_write' },
      sort: (s) => s.field('id').asc(),
    });
  expect(audit.map(({ actorId }) => actorId)).toEqual([
    f.applicant.id,
    f.applicant.id,
  ]);
  expect(audit.map(({ data }) => JSON.parse(data))).toMatchObject([
    {
      collection: 'hookLedger',
      operation: 'createOne',
      affectedRows: 1,
      event: 'afterStart',
    },
    {
      collection: 'hookLedger',
      operation: 'updateMany',
      affectedRows: 1,
      event: 'afterStart',
    },
  ]);
});

test('hooks.data: interceptors cannot write even when the table is writable by post hooks', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      beforeStart: `async run(ctx) {
    if (!ctx.values.reason) return;
    // @ts-expect-error interceptors are read-only at compile time too
    await ctx.db.repository('hookLedger').createOne({ values: { entry: 'cannot write' } });
  }`,
    }),
  );
  await expect(f.start()).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: {
      kind: 'data',
      collection: 'hookLedger',
      reason: 'Interceptors may only read.',
    },
  });
  expect(await f.trail()).toEqual([]);
  expect(await f.db.repository(COLLECTIONS.documents).count()).toBe(0);
});

test('hooks.data: unscoped writes beyond 200 rows are rolled back', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const rows = Array.from({ length: 201 }, () => ({ entry: 'original' }));
  await f.ledger.createMany({ values: [rows[0]!, ...rows.slice(1)] });
  await f.publish(
    hooks({
      afterStart: `async run(ctx) {
    await ctx.db.repository('hookLedger').updateMany({
      filter: { entry: 'original' },
      values: { entry: 'changed' },
    });
  }`,
    }),
  );
  await expect(f.start()).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: {
      kind: 'data',
      collection: 'hookLedger',
      operation: 'updateMany',
    },
  });
  expect(await f.ledger.count({ filter: { entry: 'original' } })).toBe(201);
  expect(await f.db.repository(COLLECTIONS.documents).count()).toBe(0);
});

test('hooks.version: running document keeps its original hook and model', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.publish(
    hooks({
      afterEnd: `run: async (ctx) => { ${trace("'version:' + ctx.document.version")} }`,
    }),
  );
  const original = await f.start();
  await f.publish(
    hooks({
      afterEnd: `run: async (ctx) => { ${trace("'new:' + ctx.document.version")} }`,
    }),
  );
  const newer = await f.start();
  await f.act(original.runId!);
  await f.act(newer.runId!);
  expect(await f.trail()).toEqual(['version:1', 'new:2']);
});

test('checks delivery modes and rejects enqueue without an adapter even for dynamic calls', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  for (const delivery of ['sync', 'async'] as const)
    f.registry.register(
      defineApprovalFunction({
        name: 'hr.' + delivery,
        title: 'Notify',
        delivery,
        readOnly: false,
        args: z.object({}),
        result: z.null(),
        run: () => null,
      }),
    );
  const results = await checkApprovalPackageFully(
    {
      key: 'hooks',
      files: files(
        [node('lead')],
        hooks({
          afterStart:
            "async run(ctx){const sync='hr.sync',queued='hr.async';await ctx.enqueue(sync,{});await ctx.fn(queued,{});const {enqueue}=ctx; await enqueue('hr.async',{});await ctx['enqueue']('hr.async',{});}",
        }),
      ),
    },
    { functions: f.registry.list() },
  );
  expect(results.filter((p) => p.code === 'FEATURE_UNAVAILABLE')).toHaveLength(
    3,
  );
  expect(
    results.filter((p) => p.message.includes('Invalid delivery mode')),
  ).toHaveLength(2);
  const checked = await checkApprovalPackageFully(
    {
      key: 'hooks',
      files: files(
        [node('lead')],
        hooks({
          afterStart: `async run(ctx) {
          interface Payload { readonly people: readonly {id: string}[] }
          const payload: Payload = {people: [ctx.document.applicant]};
          const optional: boolean | undefined = ctx.document.version > 1 ? true : undefined;
          await ctx.enqueue('hr.async', ctx.document.applicant);
          await ctx.enqueue('hr.async', ctx.document);
          await ctx.enqueue('hr.async', ctx.actor);
          await ctx.enqueue('hr.async', payload, {optional});
          await ctx.enqueue('hr.async', {bad: new Date()});
          await ctx.enqueue('hr.async', {bad: () => true});
          await ctx.enqueue('hr.async', {bad: undefined});
          await ctx.enqueue('hr.async', {bad: 1n});
          await ctx.enqueue('hr.async', {bad: Symbol()});
        }`,
        }),
      ),
    },
    { functions: f.registry.list() },
  );
  expect(
    checked.filter((p) => p.code === 'HOOKS_TYPE').map((p) => p.line),
  ).toEqual([14, 15, 16, 17, 18]);
  await f.publish(
    hooks({
      afterStart:
        "async run(ctx){const method=['en','queue'].join('') as 'enqueue';const cycle: {self?:object}={};cycle.self=cycle;await ctx[method]('hr.async',cycle);}",
    }),
  );
  await expect(f.start()).rejects.toMatchObject({
    code: 'FEATURE_UNAVAILABLE',
  });
});

test('function timeout aborts the call and rolls back', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  let aborted = false;
  f.registry.register(
    defineApprovalFunction({
      name: 'hr.slow',
      title: 'Slow',
      timeoutMs: 10,
      readOnly: false,
      args: z.object({}),
      result: z.null(),
      run: ({ signal }) =>
        new Promise<null>((resolve) =>
          signal.addEventListener('abort', () => {
            setImmediate(() => {
              aborted = true;
              resolve(null);
            });
          }),
        ),
    }),
  );
  await f.publish(
    hooks({ afterStart: "async run(ctx){ await ctx.fn('hr.slow',{});}" }),
  );
  await expect(f.start()).rejects.toMatchObject({ code: 'HOOK_FAILED' });
  expect(aborted).toBe(true);
  expect(await f.db.repository(COLLECTIONS.documents).count()).toBe(0);
});

test('hooks.readonly: publish and runtime checks reject write functions and changes to editable fields', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const write = vi.fn(() => null);
  f.registry.register(
    defineApprovalFunction({
      name: 'hr.write',
      title: 'Write',
      readOnly: false,
      args: z.object({}),
      result: z.null(),
      run: write,
    }),
  );
  const invalid = hooks({
    beforeStart: `async run(ctx) {
    await ctx.fn('hr.write', {});
    return { set: { reason: 'forbidden' } };
  }`,
  });
  const results = await checkApprovalPackageFully(
    {
      key: 'hooks',
      files: files([node('lead')], invalid),
    },
    {
      functions: f.registry.list(),
    },
  );
  expect(results.map(({ code }) => code)).toEqual(
    expect.arrayContaining([
      'HOOKS_FUNCTION_NOT_READONLY',
      'HOOKS_SET_FORBIDDEN',
    ]),
  );
  const dynamic = hooks({
    beforeStart: `async run(ctx) {
    const field = ctx.values.reason;
    if (field === 'reason') return { set: { [field]: 'forbidden' } };
    const functionName = ['hr', 'write'].join('.') as 'hr.write';
    await ctx.fn(functionName, {});
  }`,
  });
  await f.publish(dynamic);
  await expect(f.start({ reason: 'reason', amount: 1 })).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: { kind: 'set' },
  });
  await expect(f.start({ reason: 'write', amount: 1 })).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: { kind: 'function' },
  });
  expect(write).not.toHaveBeenCalled();
});

test('hooks.readonly: interceptors read business fields without actor access', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  await f.ledger.createOne({ values: { entry: 'existing' } });
  await f.publish(
    hooks({
      beforeStart: `async run(ctx) {
    if (!ctx.values.reason) return;
    const rows = await ctx.db.repository('hookLedger').findMany({ fields: ['entry'], limit: 1 });
    return { set: { computed: rows.length } };
  }`,
    }),
  );
  const draft = await f.start(undefined, false);
  const participant = await f.applicant.session();
  const path = `/approvalFlows/documents/${draft.documentId}/precheck`;
  const allowed = await participant.fetch(path, request({ event: 'start' }));
  expect(await allowed.json()).toMatchObject({
    data: { ok: true, set: { computed: 1 } },
  });
  expect(await f.trail()).toEqual(['existing']);
});

test('hooks.error: timeout during an in-flight DB capability waits for it before rolling back without unhandled rejections', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const timeline: string[] = [];
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => {
    unhandled.push(reason);
  };
  process.on('unhandledRejection', onUnhandled);
  try {
    f.registry.register(
      defineApprovalFunction({
        name: 'hr.slowDbWrite',
        title: 'Slow DB write',
        readOnly: false,
        args: z.object({}),
        result: z.null(),
        async run({ transaction, signal }) {
          transaction.afterRollback(() => {
            timeline.push('tx:rollback');
          });
          signal.addEventListener('abort', () => {
            timeline.push('signal:abort');
          });
          timeline.push('fn:start');
          // Ignores AbortSignal and finishes slightly after the 3s hook budget expires.
          await new Promise((resolve) => setTimeout(resolve, 3150));
          await transaction
            .repository('hookLedger')
            .createOne({ values: { entry: 'late-write' } });
          timeline.push('fn:db-write-done');
          return null;
        },
      }),
    );
    await f.publish(
      hooks({
        afterStart: `async run(ctx) {
          ${trace("'before-slow'")}
          await ctx.fn('hr.slowDbWrite', {});
        }`,
      }),
    );
    await expect(f.start()).rejects.toMatchObject({
      code: 'HOOK_FAILED',
      details: { event: 'afterStart', kind: 'timeout' },
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(timeline).toEqual([
      'fn:start',
      'signal:abort',
      'fn:db-write-done',
      'tx:rollback',
    ]);
    expect(await f.trail()).toEqual([]);
    expect(await f.db.repository(COLLECTIONS.documents).findMany()).toEqual([]);
    expect(await f.db.repository(COLLECTIONS.runs).findMany()).toEqual([]);
    expect(unhandled).toEqual([]);
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
});

test('hooks.error: multiple hooks cumulatively exceeding the operation budget fail with timeout and roll back the whole transaction', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  f.registry.register(
    defineApprovalFunction({
      name: 'hr.slowCheck',
      title: 'Slow read-only check',
      readOnly: true,
      args: z.object({ ms: z.number() }),
      result: z.boolean(),
      async run(_ctx, { ms }) {
        await new Promise((resolve) => setTimeout(resolve, ms));
        return true;
      },
    }),
  );
  // Each individual hook (1200ms) is well below the 3000ms limit, but three serial hooks exceed the shared 3000ms operation budget.
  await f.publish(
    hooks({
      beforeStart: `async run(ctx) {
        if (!ctx.values.reason) return;
        await ctx.fn('hr.slowCheck', { ms: 1200 });
      }`,
      afterStart: `async run(ctx) {
        ${trace("'afterStart'")}
        await ctx.fn('hr.slowCheck', { ms: 1200 });
      }`,
      'node.lead.afterEnter': `async run(ctx) {
        ${trace("'afterEnter'")}
        await ctx.fn('hr.slowCheck', { ms: 1200 });
      }`,
    }),
  );
  const notify = vi.spyOn(
    app.container.resolve(notificationServiceToken),
    'send',
  );
  await expect(f.start()).rejects.toMatchObject({
    code: 'HOOK_FAILED',
    details: { event: 'node.lead.afterEnter', kind: 'timeout' },
  });
  expect(notify).not.toHaveBeenCalled();
  expect(await f.trail()).toEqual([]);
  expect(await f.db.repository(COLLECTIONS.documents).findMany()).toEqual([]);
  expect(await f.db.repository(COLLECTIONS.runs).findMany()).toEqual([]);
});

test('events.split and events.version.freeze: locked event modules, conditional execution and atomic rollback', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const source = `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
    import type {Values} from '../approval-env';
    export default defineHook<Values,'afterEnd'>({id:'record',title:'Record',description:'Record approval',kind:'write',when:{outcome:['approved']},
      async run(ctx){${trace("'old'")} if(ctx.values.reason==='fail') throw new Error('Roll back'); ${trace("'audit'")}}});`;
  const publish = (text: string) =>
    f.publish('', undefined, undefined, {}, { 'hooks/afterEnd.ts': text });
  await publish(source);
  const old = await f.start();
  await publish(source.replace("'old'", "'new'"));
  const newer = await f.start();
  const failed = await f.start({ reason: 'fail', amount: 1 });
  await expect(f.act(failed.runId!)).rejects.toMatchObject({
    code: 'HOOK_FAILED',
  });
  expect(await f.trail()).toEqual([]);
  await f.act(old.runId!);
  await f.act(newer.runId!);
  expect(await f.trail()).toEqual(['old', 'audit', 'new', 'audit']);
});

test('one handler sees reference changes and retains its event key on retry', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const seen: { sandbox: string; host: string; ref: string | null }[] = [];
  let fail = true;
  f.registry.register(
    defineApprovalFunction({
      name: 'test.link',
      title: 'Link',
      readOnly: false,
      args: z.object({ key: z.string(), ref: z.string().nullable() }),
      result: z.string(),
      async run({ idempotencyKey, setRefKey }, args) {
        seen.push({ host: idempotencyKey, sandbox: args.key, ref: args.ref });
        await setRefKey('registered');
        if (args.ref === 'registered' && fail) throw new Error('Retry');
        return 'ok';
      },
    }),
  );
  const source = `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
    import type {Values} from '../approval-env';
    export default defineHook<Values,'afterEnd'>({id:'record',title:'Record',description:'Record approval',kind:'function',async run(ctx){
      await ctx.setRefKey('direct');
      await ctx.fn('test.link',{key:ctx.idempotencyKey,ref:ctx.document.refKey});
      await ctx.fn('test.link',{key:ctx.idempotencyKey,ref:ctx.document.refKey});
    }});`;
  await f.publish(
    '',
    undefined,
    undefined,
    {},
    { 'hooks/afterEnd.ts': source },
  );
  const doc = await f.start();
  await expect(f.act(doc.runId!)).rejects.toMatchObject({
    code: 'HOOK_FAILED',
  });
  fail = false;
  await f.act(doc.runId!);
  expect(seen.map((call) => call.ref)).toEqual([
    'direct',
    'registered',
    'direct',
    'registered',
  ]);
  expect(seen.every((call) => call.host === call.sandbox)).toBe(true);
  expect(seen[0].host).toBe(seen[1].host);
  expect(seen.slice(0, 2)).toEqual(seen.slice(2));
});

test('container entry is atomic and every active child leaves once on interruption', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  const settle = vi.fn(async () => ({
    kind: 'complete' as const,
    outcome: 'ok',
  }));
  app.container.resolve(approvalExtensionsToken).nodeTypes.set('group', {
    type: 'group',
    schema: { type: 'object' },
    outcomes: ['ok'],
    compile: () => null,
    async enter({ container }) {
      await container!.enterChildren(await container!.matched());
      return (await container!.children()).some(
        (row) => row.status === 'active',
      )
        ? { kind: 'wait' }
        : { kind: 'complete', outcome: 'ok' };
    },
    container: { onChildSettle: settle },
  });
  const group = (when?: string) => [
    {
      type: 'group',
      key: 'group',
      config: {
        branches: [
          { node: node('lead'), when },
          { node: node('fin'), when },
        ],
      },
    },
  ];
  const source = hooks(
    Object.fromEntries(
      ['lead', 'fin'].map((key) => [
        'node.' + key + '.afterLeave',
        `async run(ctx){ ${trace("ctx.event + ':' + ctx.outcome")} }`,
      ]),
    ),
  );
  await f.publish(source, group());
  const first = await f.start();
  await f.engine.withdraw({
    actor: f.applicant,
    documentId: first.documentId,
    requestId: randomUUID(),
  });
  const second = await f.start();
  await f.engine.terminate({
    actor: { id: f.lead.id, admin: true },
    documentId: second.documentId,
    requestId: randomUUID(),
    reason: 'Stopped',
  });
  // In the order the steps were entered, on a withdrawal and on a termination.
  expect(await f.trail()).toEqual([
    'node.lead.afterLeave:cancelled',
    'node.fin.afterLeave:cancelled',
    'node.lead.afterLeave:cancelled',
    'node.fin.afterLeave:cancelled',
  ]);
  await f.publish('', group('values.amount > 3'));
  expect((await f.start()).status).toBe('approved');
  const uncertain = await f.start({ reason: 'Empty', amount: null });
  expect(await f.tasks(uncertain.runId!)).toHaveLength(2);
  const auto = group();
  auto[0].config.branches[0].node = node('lead', 'approve', {
    assignee: { type: 'applicant' },
  });
  await f.publish(
    '',
    auto,
    { fin: [f.finance.id] },
    { onApplicant: 'autoApprove' },
  );
  const partial = await f.start();
  expect((await f.tasks(partial.runId!)).map((t) => t.status).sort()).toEqual([
    'approved',
    'pending',
  ]);
  auto[0].config.branches[1].node = node('fin', 'approve', {
    assignee: { type: 'applicant' },
  });
  await f.publish('', auto, {}, { onApplicant: 'autoApprove' });
  expect((await f.start()).status).toBe('approved');
  expect(settle).not.toHaveBeenCalled();
  const empty = group();
  empty[0].config.branches[1].node = node('fin', 'approve', {
    assignee: { type: 'role', params: { roles: ['vacant'] } },
  });
  await f.admin.fetch(
    '/authorization/permissionSets',
    request({ key: 'vacant', title: 'Vacant', grants: [] }),
  );
  await f.publish('', empty, { lead: [f.lead.id] });
  const count = () => f.db.repository(COLLECTIONS.tasks).count({});
  const before = await count();
  await expect(f.start()).rejects.toMatchObject({ code: 'NO_ASSIGNEE' });
  expect(await count()).toBe(before);
});

test('a plugin step runs the hooks its type declares on every way in and out', async ({
  app,
  testApp,
}) => {
  const f = await setup(app, testApp);
  type Settled = Awaited<ReturnType<ApprovalNodeType['enter']>>;
  let entered: Settled = { kind: 'wait' };
  let settled: Settled = { kind: 'wait' };
  app.container.resolve(approvalExtensionsToken).nodeTypes.set('group', {
    type: 'group',
    schema: { type: 'object' },
    outcomes: ['ok', 'none'],
    hooks: ['afterEnter', 'afterLeave'],
    compile: () => null,
    async enter({ container }) {
      if (entered.kind === 'wait')
        await container!.enterChildren(await container!.matched());
      return entered;
    },
    container: { onChildSettle: async () => settled },
  });
  const moments = ['group', 'lead', 'fin'].flatMap((key) => [
    [
      `node.${key}.afterEnter`,
      `async run(ctx) { ${trace("ctx.node.type + ' ' + ctx.node.key + ' entered'")} }`,
    ],
    [
      `node.${key}.afterLeave`,
      `async run(ctx) { ${trace("[ctx.node.type, ctx.node.key, ctx.outcome, ctx.target?.node, ctx.document.status].filter(Boolean).join(' ')")} }`,
    ],
  ]);
  const group = [
    {
      type: 'group',
      key: 'group',
      config: { branches: [{ node: node('lead') }, { node: node('fin') }] },
    },
  ];
  await f.publish(hooks(Object.fromEntries(moments)), group);
  const opened = [
    'group group entered',
    'approve lead entered',
    'approve fin entered',
  ];
  let seen = 0;
  /** What the hooks recorded since the last call. */
  const recorded = async () => {
    const entries = await f.trail();
    const added = entries.slice(seen);
    seen = entries.length;
    return added;
  };
  for (const [result, left] of [
    [{ kind: 'complete', outcome: 'ok' }, 'group group ok running'],
    [{ kind: 'reject' }, 'group group rejected rejected'],
    [{ kind: 'return' }, 'group group returned applicant returned'],
    [{ kind: 'cancel' }, 'group group cancelled withdrawn'],
  ] as const) {
    settled = result;
    await f.act((await f.start()).runId!);
    expect
      .soft(await recorded())
      .toEqual([
        ...opened,
        'approve lead approved running',
        'approve fin cancelled running',
        left,
      ]);
  }

  const returned = await f.start();
  await f.act(returned.runId!, f.lead, 'return', {
    target: 'applicant',
    comment: 'Fix it',
  });
  expect
    .soft(await recorded())
    .toEqual([
      ...opened,
      'approve lead returned applicant running',
      'approve fin cancelled running',
      'group group cancelled applicant running',
    ]);

  const withdrawn = await f.start();
  await f.engine.withdraw({
    actor: f.applicant,
    documentId: withdrawn.documentId,
    requestId: randomUUID(),
  });
  const terminated = await f.start();
  await f.engine.terminate({
    actor: { id: f.lead.id, admin: true },
    documentId: terminated.documentId,
    requestId: randomUUID(),
    reason: 'Stopped',
  });
  expect
    .soft(await recorded())
    .toEqual(
      ['returned', 'terminated'].flatMap((status) => [
        ...opened,
        `approve lead cancelled ${status}`,
        `approve fin cancelled ${status}`,
        `group group cancelled ${status}`,
      ]),
    );

  entered = { kind: 'complete', outcome: 'none' };
  await f.publish(
    hooks({
      'node.group.afterEnter': moments[0][1],
      'node.group.afterLeave': `when: { outcome: ['none'] }, ${moments[1][1]}`,
    }),
    group,
  );
  expect((await f.start()).status).toBe('approved');
  expect
    .soft(await recorded())
    .toEqual(['group group entered', 'group group none running']);
});
