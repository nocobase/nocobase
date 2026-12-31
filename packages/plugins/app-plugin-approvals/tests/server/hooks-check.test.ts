// The checks of hook event files (hooks.md section 11.2): it compiles with lib/*.ts, type-checks against the collection and
// flow.json, and names only nodes and moments that exist.
import { NODE_HOOK_PHASES } from '../../shared/definition.js';
import { describe, expect, it } from 'vitest';

import { hookDataAccess, hookManifest } from '../../server/code/hooks.js';
import { hasErrors } from '../../shared/definition/problems.js';
import { checkApprovalPackageFully } from '../../server/code/check.js';
import {
  withoutOptionalActions,
  approvalPackage,
  changedFlow,
  checkContext,
  exampleChecks,
} from '../fixtures/approval-package.js';

const PRO_EXTENSIONS = exampleChecks();
const proContext = { ...checkContext, extensions: PRO_EXTENSIONS };

const check = (files: Record<string, string>, context = proContext) =>
  checkApprovalPackageFully(approvalPackage(files), context);

const hook = (
  moment: string,
  run: string,
  imports = '',
) => `import { defineHook, sum } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
${imports}export default defineHook<Values, '${moment}'>({
  id: '${moment.replaceAll('.', '-')}', title: 'Test event', description: 'Check the request', kind: 'custom',
  ${run}
});`;
const start = 'hooks/beforeStart.ts';
const limit = 'export const limit: number = 100000;\n';
const startHook = hook(
  'beforeStart',
  `run(ctx) {
  if ((ctx.values.total ?? 0) > limit)
    return ctx.reject({ field: 'total', message: ctx.t('approval.name') });
  return { set: { urgent: sum([ctx.values.total], (x) => x) > limit } };
}`,
  "import { limit } from '../lib/limits';\n",
);

describe('hook event files', () => {
  it('checks all seven hook phases and the helper they import', async () => {
    const files = Object.fromEntries(
      [
        'afterStart',
        'node.fin.afterEnter',
        'node.fin.beforeAct',
        'node.fin.afterAct',
        'node.cc.afterLeave',
        'afterEnd',
      ].map((moment) => [`hooks/${moment}.ts`, hook(moment, 'run() {}')]),
    );
    for (const context of [proContext, { extensions: PRO_EXTENSIONS }])
      expect(
        await check(
          { ...files, [start]: startHook, 'lib/limits.ts': limit },
          context,
        ),
      ).toEqual([]);
  });

  it('checks community packages with hooks cleanly without Pro extensions and gates Pro features', async () => {
    const flow = changedFlow((f) => {
      delete f.settings.dedupe;
      delete f.settings.onEmpty;
      delete f.nodes[2].mode;
      f.nodes[2].actions.return = ['applicant'];
      withoutOptionalActions(f);
      f.nodes[3].actions.return = ['applicant'];
    });
    const communityPkg = approvalPackage({
      'flow.json': flow,
      'steps/start.tsx': undefined,
      'steps/fin.tsx': undefined,
      [start]: startHook,
      'lib/limits.ts': limit,
    });
    expect(await checkApprovalPackageFully(communityPkg, checkContext)).toEqual(
      [],
    );
    expect(
      await checkApprovalPackageFully(
        approvalPackage({ [start]: startHook, 'lib/limits.ts': limit }),
        checkContext,
      ),
    ).toContainEqual(expect.objectContaining({ code: 'FEATURE_UNAVAILABLE' }));
  });

  it('reports a blocked import at its source', async () => {
    const problems = await check({
      [start]: `import dayjs from 'dayjs';\nexport const today = dayjs();\n${startHook}`,
      'lib/limits.ts': limit,
    });
    expect(problems).toEqual([
      expect.objectContaining({
        level: 'error',
        code: 'HOOKS_COMPILE',
        file: start,
        line: 1,
      }),
    ]);
    expect(hasErrors(problems)).toBe(true);
  });

  it('type-checks event files and imported helpers', async () => {
    const problems = await check({
      [start]: startHook.replace(
        'ctx.values.total ?? 0',
        'ctx.values.amount ?? 0',
      ),
      'lib/limits.ts': "export const limit: number = '100000';\n",
    });
    expect(problems.filter((p) => p.level === 'error')).toEqual([
      expect.objectContaining({ code: 'HOOKS_TYPE', file: start, line: 7 }),
      expect.objectContaining({
        code: 'HOOKS_TYPE',
        file: 'lib/limits.ts',
        line: 1,
      }),
    ]);
  });

  it('rejects each plugin hook once before compiling or checking conditions', async () => {
    const files = NODE_HOOK_PHASES.map(
      (phase) => `hooks/node.seal.${phase}.ts`,
    );
    const extensions = exampleChecks();
    extensions[0].runtime.nodeTypes.set('verification', {
      type: 'verification',
      schema: { type: 'object' },
      outcomes: ['done'],
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
    });
    const context = { ...checkContext, extensions };
    const flow = changedFlow((f) => {
      f.nodes[1].branches[0].nodes.unshift({
        key: 'seal',
        type: 'verification',
        name: 'Seal',
        config: {},
      });
    });
    expect(await check({ 'flow.json': flow }, context)).toEqual([]);
    const problems = await check(
      {
        'flow.json': flow,
        ...Object.fromEntries(
          files.map((file, i) => [
            file,
            hook(
              `node.seal.${NODE_HOOK_PHASES[i]}`,
              "when:{action:['approve']},run(){missingFunction()}",
            ),
          ]),
        ),
      },
      context,
    );
    expect(problems.map((p) => p.file).sort()).toEqual(files.sort());
    for (const issue of problems)
      expect(issue).toMatchObject({
        code: 'HOOKS_SHAPE',
        level: 'error',
        message: expect.stringMatching(
          /seal.*verification.*does not support node hooks.*afterEnter.*approve.*handle.*afterEnd/,
        ),
      });
  });

  it('accepts the hooks of the steps a container holds, but not those of the container', async () => {
    const extensions = exampleChecks();
    extensions[0].runtime.nodeTypes.set('group', {
      type: 'group',
      schema: { type: 'object' },
      outcomes: ['done'],
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
      container: {
        async onChildSettle() {
          return { kind: 'wait' };
        },
      },
    });
    const flow = changedFlow((f) => {
      f.nodes[0] = {
        key: 'group',
        type: 'group',
        name: 'Group',
        config: { branches: [{ node: f.nodes[0] }] },
      };
    });
    const child = flow.nodes[0].config.branches[0].node.key;
    const hooks = (key: string) =>
      Object.fromEntries(
        NODE_HOOK_PHASES.map((phase) => [
          `hooks/node.${key}.${phase}.ts`,
          hook(`node.${key}.${phase}`, 'run() {}'),
        ]),
      );
    const run = (key: string) =>
      check(
        { 'flow.json': flow, ...hooks(key) },
        { ...checkContext, extensions },
      );
    expect(await run(child)).toEqual([]);
    expect((await run('group')).map((p) => [p.file, p.code]).sort()).toEqual(
      Object.keys(hooks('group'))
        .sort()
        .map((file) => [file, 'HOOKS_SHAPE']),
    );
  });

  it('accepts the phases a plugin step type declares, with its own outcomes', async () => {
    const extensions = exampleChecks();
    extensions[0].runtime.nodeTypes.set('verification', {
      type: 'verification',
      schema: { type: 'object' },
      outcomes: ['done', 'unconfirmed'],
      hooks: ['afterEnter', 'afterLeave'],
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
    });
    const flow = changedFlow((f) => {
      f.nodes.unshift({
        key: 'seal',
        type: 'verification',
        name: 'Seal',
        config: {},
      });
    });
    const run = (phase: string, source: string) =>
      check(
        {
          'flow.json': flow,
          [`hooks/node.seal.${phase}.ts`]: hook(`node.seal.${phase}`, source),
        },
        { ...checkContext, extensions },
      );
    expect(
      await run(
        'afterEnter',
        "run(ctx) { void (ctx.node.type === 'verification'); }",
      ),
    ).toEqual([]);
    expect(
      await run(
        'afterLeave',
        "when: { outcome: ['unconfirmed', 'cancelled'] }, run(ctx) { void (ctx.outcome === 'unconfirmed'); }",
      ),
    ).toEqual([]);
    expect(
      await run('afterLeave', "run(ctx) { void (ctx.outcome === 'unknown'); }"),
    ).toEqual([expect.objectContaining({ code: 'HOOKS_TYPE' })]);
    expect(
      await run('afterLeave', "when: { outcome: ['unknown'] }, run() {}"),
    ).toEqual([expect.objectContaining({ code: 'HOOKS_WHEN_INVALID' })]);
    for (const phase of ['beforeAct', 'afterAct'])
      expect(await run(phase, 'run() {}')).toEqual([
        expect.objectContaining({
          code: 'HOOKS_SHAPE',
          level: 'error',
          file: `hooks/node.seal.${phase}.ts`,
          message: expect.stringMatching(
            /seal.*verification.*supports only afterEnter, afterLeave/,
          ),
        }),
      ]);
  });

  it('reports an unknown node at its hook file', async () => {
    const file = 'hooks/node.finance.afterEnter.ts';
    expect(
      await check({ [file]: hook('node.finance.afterEnter', 'run() {}') }),
    ).toContainEqual(
      expect.objectContaining({
        code: 'HOOKS_UNKNOWN_NODE',
        file,
        line: 1,
        params: { key: 'finance' },
      }),
    );
  });

  it.each([
    ['hooks/node.cc.beforeAct.ts', hook('node.cc.beforeAct', 'run() {}')],
    ['hooks/node.fin.enter.ts', 'export default () => {}'],
    ['hooks/node.fin.afterLeave.ts', 'export default 1'],
    ['hooks.ts', 'export default {}'],
  ])('rejects an invalid declaration in %s', async (file, source) => {
    expect(await check({ [file]: source })).toContainEqual(
      expect.objectContaining({ code: 'HOOKS_SHAPE', file }),
    );
  });

  it('reports errors loading event code', async () => {
    expect(
      await check({
        [start]:
          "throw new Error('broken');\n" + hook('beforeStart', 'run() {}'),
      }),
    ).toContainEqual(
      expect.objectContaining({
        code: 'HOOKS_SHAPE',
        message: expect.stringContaining('broken'),
      }),
    );
  });
});

it('infers operations from repositories and flags dynamic targets without requiring grants', async () => {
  const pkg = approvalPackage({
    'hooks/afterStart.ts': hook(
      'afterStart',
      `async run(ctx) {
      const balances = ctx.db.repository('balances');
      await balances.count({});
      const hold = async (table: typeof balances) => table.updateMany({filter:{id:1}, values:{held:1}});
      await hold(balances);
      await ctx.db.connection('erp').outbox('orders').deleteMany({filter:{id:1}});
      await ctx.db.repository(String(ctx.values.title)).createOne({values:{held:2}});
    }`,
    ),
  });
  expect(await checkApprovalPackageFully(pkg, proContext)).toEqual([]);
  expect(
    (await hookManifest(pkg.files))[0]?.detectedEffects.dataAccess,
  ).toEqual(
    expect.arrayContaining([
      {
        connection: 'main',
        collection: 'balances',
        operations: ['read', 'update'],
      },
      {
        connection: 'erp',
        collection: 'orders',
        operations: ['delete'],
        viaOutbox: true,
      },
      {
        connection: 'main',
        collection: '*',
        operations: ['create'],
        dynamic: true,
      },
    ]),
  );

  const access = (run: string) =>
    hookDataAccess(
      approvalPackage({ 'hooks/afterStart.ts': hook('afterStart', run) }).files,
      undefined,
    );
  const variable = await access(`async run(ctx) {
    const { db } = ctx;
    await db.repository('balances').updateMany({filter:{id:1}, values:{held:1}});
  }`);
  expect(variable).toEqual([
    { connection: 'main', collection: 'balances', operations: ['update'] },
  ]);
  const parameter = await access(`async run({ db: store }) {
    await store.repository('orders').deleteMany({filter:{id:1}});
    await store.connection('erp').outbox('orders').createOne({values:{id:1}});
  }`);
  expect(parameter).toEqual([
    { connection: 'main', collection: 'orders', operations: ['delete'] },
    {
      connection: 'erp',
      collection: 'orders',
      operations: ['create'],
      viaOutbox: true,
    },
  ]);
  const unknown = {
    connection: '*',
    collection: '*',
    dynamic: true,
    operations: ['read', 'create', 'update', 'delete'],
  };
  const computed = await access(`async run(ctx) {
    await ctx.db.repository('orders')['updateMany']({filter:{id:1}, values:{held:1}});
  }`);
  expect(computed).toEqual([unknown]);
  const mixed = await access(`async run({ db }) {
    const orders = db.repository('orders');
    await orders.count({});
    const helpers = { read: (store: typeof db) => store.repository('balances').count({}) };
    await helpers.read(db);
  }`);
  expect(mixed).toEqual([
    { connection: 'main', collection: 'orders', operations: ['read'] },
    unknown,
  ]);
});

it('allows reads and writes outside approvals without a database', async () => {
  expect(
    await check({
      'hooks/afterStart.ts': hook(
        'afterStart',
        `async run(ctx) {
    await ctx.db.repository('users').count({});
    await ctx.db.repository('session').count({});
    await ctx.db.repository('agSecrets').count({});
    await ctx.db.repository('authorizationPermissionSets').deleteMany({filter:{id:'example'}});
  }`,
      ),
    }),
  ).toEqual([]);
});

it('rejects writes to approval tables at the hook call', async () => {
  expect(
    await check({
      'hooks/afterStart.ts': hook(
        'afterStart',
        `async run(ctx) {
    await ctx.db.repository('approvalFlowDocuments').deleteMany({filter:{id:1}});
  }`,
      ),
    }),
  ).toContainEqual(
    expect.objectContaining({
      code: 'HOOKS_DATA_NOT_ALLOWED',
      file: 'hooks/afterStart.ts',
    }),
  );
});
