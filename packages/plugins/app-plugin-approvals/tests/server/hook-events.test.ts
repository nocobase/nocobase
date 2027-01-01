import { appliesToNode, nodeHookPhases } from '../../shared/definition.js';
import { ApprovalExtensionRegistry } from '../../server/spi.js';
import { describe, expect, it } from 'vitest';
import { approvalPackage, checkContext } from '../fixtures/approval-package.js';
import {
  compileHooks,
  checkApprovalHooks,
  hookManifest,
  validateHookDeclarations,
  HOOKS_GLOBAL,
} from '../../server/code/hooks.js';
import { executeHook } from '../../server/code/sandbox.js';

const eventFile = (
  moment: string,
  body: string,
) => `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
import type {Values} from '../approval-env';
export default defineHook<Values, '${moment}'>({id:'${moment}',title:'Review',description:'Review request',kind:'custom',${body}});`;

describe('one handler per moment', () => {
  it('discovers modules without an index, checks ctx, and runs matching code regardless of obsolete switches', async () => {
    const pkg = approvalPackage({
      'hooks/beforeStart.ts': eventFile(
        'beforeStart',
        'run(ctx){return {set:{urgent:(ctx.values.total ?? 0)>50}};}',
      ),
      'hooks/afterEnd.ts': eventFile(
        'afterEnd',
        "when:{outcome:['approved']}, async run(ctx){await ctx.setRefKey(ctx.document.id);}",
      ),
      'hooks.config.json': { hooks: { afterEnd: { enabled: false } } },
    });
    expect(await checkApprovalHooks(pkg, checkContext)).toEqual([]);
    expect(await hookManifest(pkg.files)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          moment: 'beforeStart',
          file: 'hooks/beforeStart.ts',
          detectedEffects: expect.objectContaining({ setFields: ['urgent'] }),
        }),
        expect.objectContaining({
          moment: 'afterEnd',
          file: 'hooks/afterEnd.ts',
          detectedEffects: expect.objectContaining({ setsRefKey: true }),
        }),
      ]),
    );
    const wrongNode = approvalPackage({
      'hooks/node.unknown.afterEnter.ts': eventFile(
        'node.unknown.afterEnter',
        'run(){}',
      ),
    });
    expect(await checkApprovalHooks(wrongNode, checkContext)).toContainEqual(
      expect.objectContaining({
        code: 'HOOKS_UNKNOWN_NODE',
        file: 'hooks/node.unknown.afterEnter.ts',
      }),
    );
    const calls: string[] = [];
    const run = async (name: string, before: boolean, outcome = 'approved') =>
      executeHook(
        await compileHooks(pkg.files),
        HOOKS_GLOBAL,
        {
          name,
          before,
          context: {
            messages: {},
            values: { total: 51 },
            document: { id: 'doc' },
            outcome,
          },
        },
        (method) => {
          calls.push(method);
          return null;
        },
      );
    expect(await run('beforeStart', true)).toEqual({ set: { urgent: true } });
    await run('afterEnd', false, 'rejected');
    expect(calls).toEqual([]);
    await run('afterEnd', false);
    expect(calls).toEqual(['setRefKey']);
  });
  it('rejects retired metadata at runtime', async () => {
    const pkg = approvalPackage({
      'hooks/beforeStart.ts': eventFile(
        'beforeStart',
        'toggleable:false,run(){}',
      ),
    });
    await expect(validateHookDeclarations(pkg.files)).rejects.toThrow(
      /toggleable/,
    );
  });
  it('rejects handler arrays, extra parameters and mixed entry formats', async () => {
    const src = eventFile('afterEnd', 'run(ctx){ctx.log.info(ctx.outcome);}');
    for (const [files, code] of [
      [
        {
          'hooks/afterEnd.ts': src
            .replace('export default defineHook', 'export default [defineHook')
            .replace('});', '})];'),
        },
        'HOOKS_SHAPE',
      ],
      [
        { 'hooks/afterEnd.ts': src.replace('run(ctx)', 'run(ctx, params)') },
        'HOOKS_TYPE',
      ],
      [
        {
          'hooks/afterEnd.ts': src.replace(
            'run(ctx)',
            'toggleable:true,run(ctx)',
          ),
        },
        'HOOKS_METADATA_REQUIRED',
      ],
      [
        { 'hooks/afterEnd.ts': src.replace('run(ctx)', 'params:{},run(ctx)') },
        'HOOKS_METADATA_REQUIRED',
      ],
      [
        { 'hooks/afterEnd.ts': src, 'hooks.ts': 'export default {}' },
        'HOOKS_SHAPE',
      ],
      [
        {
          'hooks/beforeStart.ts': eventFile(
            'beforeStart',
            'run(ctx){ctx.log.info(ctx.outcome);}',
          ),
        },
        'HOOKS_TYPE',
      ],
    ] as const) {
      expect(
        await checkApprovalHooks(approvalPackage(files), checkContext),
      ).toContainEqual(expect.objectContaining({ code }));
    }
  });
});
it('projects literal effects in imported event definitions and their helper functions', async () => {
  const pkg = approvalPackage({
    'hooks/afterEnd.ts':
      "import {event} from '../lib/business'; export default event;",
    'lib/business.ts': `import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
    import { update } from './update';
    export const event=defineHook<object, 'afterEnd'>({id:'save',title:'Save',description:'Record result',kind:'write',run:async(ctx)=>update(ctx)});`,
    'lib/update.ts':
      "export async function update(ctx){await ctx.db.repository('orders').updateMany({});await ctx.fn('audit.record',{});}",
  });
  expect(await hookManifest(pkg.files)).toMatchObject([
    {
      file: 'hooks/afterEnd.ts',
      line: 1,
      detectedEffects: { writes: ['orders'], functions: ['audit.record'] },
    },
  ]);
});

it('reports the helper field identified by the event manifest at its source location', async () => {
  const pkg = approvalPackage({
    'hooks/beforeStart.ts': `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
      import type {Values} from '../approval-env';
      import {patch} from '../lib/patch';
      export default defineHook<Values, 'beforeStart'>({id:'compute',title:'Compute',description:'Set title',kind:'compute',run(ctx){return patch(ctx);}});`,
    'lib/patch.ts': `import type {StartContext} from '@nocobase/app-plugin-approvals/hooks';
       export async function patch(ctx:StartContext<{title?:string|null}>){await ctx.fn('business.write', {}); return {set:{title:ctx.values.title ?? 'x'}};}`,
  });
  expect(await hookManifest(pkg.files)).toMatchObject([
    {
      detectedEffects: { functions: ['business.write'], setFields: ['title'] },
    },
  ]);
  const problems = await checkApprovalHooks(pkg, {
    ...checkContext,
    functions: [
      {
        name: 'business.write',
        title: 'Write',
        readOnly: false,
        args: { type: 'object' },
        result: { type: 'null' },
      },
    ],
  });
  for (const code of ['HOOKS_FUNCTION_NOT_READONLY', 'HOOKS_SET_FORBIDDEN']) {
    expect(problems).toContainEqual(
      expect.objectContaining({ code, file: 'lib/patch.ts', line: 2 }),
    );
  }
});

const nodeEvent = (moment: string, id: string, action: string, run: string) =>
  eventFile(moment, `when:{action:['${action}']},run(ctx){${run}}`).replace(
    "id:'" + moment + "'",
    "id:'" + id + "'",
  );

it.each(['node.*.afterAct', 'node._.afterAct'])(
  'rejects unsupported wildcard hook module %s',
  async (name) => {
    const pkg = approvalPackage({
      [`hooks/${name}.ts`]: eventFile(name, 'run(){}'),
    });
    expect(await checkApprovalHooks(pkg, checkContext)).toContainEqual(
      expect.objectContaining({ level: 'error', file: `hooks/${name}.ts` }),
    );
  },
);

it('supplies the required comment and the return target during a return probe', async () => {
  const pkg = approvalPackage({
    'hooks/node.mgr.beforeAct.ts': nodeEvent(
      'node.mgr.beforeAct',
      'reason',
      'return',
      "if (!ctx.comment!.trim() || ctx.target?.node !== 'applicant') throw new Error('Invalid return');",
    ),
  });
  expect(await checkApprovalHooks(pkg, checkContext)).toEqual([]);
});

it('accepts transfer hook conditions only once an extension registers the action, then rejects its patch', async () => {
  const transferHook = nodeEvent(
    'node.mgr.beforeAct',
    'transfer',
    'transfer',
    'return {set:{urgent:true}};',
  );
  const communityProblems = await checkApprovalHooks(
    approvalPackage({ 'hooks/node.mgr.beforeAct.ts': transferHook }),
    checkContext,
  );
  expect(communityProblems).toEqual([
    expect.objectContaining({ code: 'HOOKS_WHEN_INVALID' }),
  ]);

  // Registered as Approvals Pro does: a hook action, a probe and the hook type.
  const runtime = new ApprovalExtensionRegistry();
  runtime.taskActions.set('transfer', {
    run: async () => {},
    hookActions: { transfer: null },
    probes: () => [{ action: 'transfer', target: { user: { id: '1' } } }],
  });
  runtime.hookTypes.push(
    'declare module "@nocobase/app-plugin-approvals/hooks" { interface HookActions { transfer: true } }',
  );
  for (const event of [
    transferHook,
    eventFile(
      'node.mgr.beforeAct',
      `run(ctx){if (ctx.action === 'transfer') return {set:{urgent:true}};}`,
    ).replace("id:'node.mgr.beforeAct'", "id:'transfer'"),
  ]) {
    const pkg = approvalPackage({
      'hooks/node.mgr.beforeAct.ts': event,
    });
    expect(
      await checkApprovalHooks(pkg, {
        ...checkContext,
        extensions: runtime.checks(),
      }),
    ).toContainEqual(
      expect.objectContaining({
        code: 'HOOKS_EMPTY_RUN',
        message: expect.stringContaining('(transfer)'),
        params: { moment: 'node.mgr.beforeAct', hookId: 'transfer' },
      }),
    );
  }
});

it.each([
  ['return await derive()', ['title']],
  ['const result = await derive(); return result', ['title']],
  ['await derive()', []],
] as const)(
  'attributes only the set returned by run: %s',
  async (statement, fields) => {
    const pkg = approvalPackage({
      'hooks/beforeStart.ts': `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
      import type {Values} from '../approval-env';
      import {derive} from '../lib/derive';
      export default defineHook<Values, 'beforeStart'>({id:'derive',title:'Derive',
        description:'Derive title',kind:'compute',async run(){${statement}}});`,
      'lib/derive.ts':
        'export async function derive(){const set = {title:"derived"}; return {set};}',
    });
    expect(
      (await hookManifest(pkg.files))[0]?.detectedEffects.setFields,
    ).toEqual(fields);
    expect(
      (await checkApprovalHooks(pkg, checkContext)).map((p) => p.code),
    ).toEqual(fields.length ? ['HOOKS_SET_FORBIDDEN'] : []);
  },
);

it('keeps host calls but ignores the patch from a discarded helper result', async () => {
  const pkg = approvalPackage({
    'hooks/beforeStart.ts': `import {defineHook, type StartContext} from '@nocobase/app-plugin-approvals/hooks';
      import type {Values} from '../approval-env';
      function inspect(ctx: StartContext<Values>){void ctx.db.repository('orders').findMany({limit:1}); return {set:{title:'unused'}}}
      export default defineHook<Values, 'beforeStart'>({id:'inspect',title:'Inspect',
        description:'Inspect context',kind:'validate',run(ctx){inspect(ctx)}});`,
  });
  expect((await hookManifest(pkg.files))[0]?.detectedEffects).toMatchObject({
    reads: ['orders'],
    dataAccess: [
      { connection: 'main', collection: 'orders', operations: ['read'] },
    ],
    setFields: [],
  });
  expect(await checkApprovalHooks(pkg, checkContext)).toEqual([]);
});

it("checks the conditions and calls of an extension's task actions only with the extension", async () => {
  const pkg = approvalPackage({
    'flow.json': {
      nodes: [
        { key: 'mgr', type: 'approve', assignee: { type: 'env' } },
        { key: 'fin', type: 'handle', assignee: { type: 'env' } },
      ],
    },
    'hooks/node.mgr.beforeAct.ts': nodeEvent(
      'node.mgr.beforeAct',
      'next',
      'escalate',
      'return {set:{urgent:true}}',
    ),
    'hooks/node.fin.beforeAct.ts': nodeEvent(
      'node.fin.beforeAct',
      'back',
      'escalate',
      'return {set:{urgent:true}}',
    ),
  });
  expect(
    (await checkApprovalHooks(pkg, checkContext)).map(({ code, params }) => [
      code,
      params?.['hookId'],
    ]),
  ).toEqual(
    expect.arrayContaining([
      ['HOOKS_WHEN_INVALID', 'next'],
      ['HOOKS_WHEN_INVALID', 'back'],
    ]),
  );
  const runtime = new ApprovalExtensionRegistry();
  runtime.taskActions.set('escalate', {
    run: async () => {},
    hookActions: { escalate: null },
    probes: (node, _actor, other) => [
      {
        action: 'escalate',
        target: { users: [other] },
        canSet: node.type === 'approve',
      },
    ],
  });
  expect(
    await checkApprovalHooks(pkg, {
      ...checkContext,
      extensions: runtime.checks(),
    }),
  ).toEqual([
    expect.objectContaining({
      code: 'HOOKS_EMPTY_RUN',
      params: { moment: 'node.fin.beforeAct', hookId: 'back' },
    }),
  ]);
});

it('distinguishes unsupported branches and cc phases from missing nodes in incomplete flows', async () => {
  const pkg = approvalPackage({
    'flow.json': {
      nodes: [
        null,
        {
          key: 'path',
          type: 'branch',
          branches: [
            null,
            { nodes: {} },
            { nodes: [{ key: 'copy', type: 'cc' }] },
          ],
        },
      ],
    },
    'hooks/node.path.afterEnter.ts': '',
    'hooks/node.copy.beforeAct.ts': '',
    'hooks/node.copy.afterAct.ts': '',
    'hooks/node.missing.afterLeave.ts': '',
  });
  const problems = await checkApprovalHooks(pkg, checkContext);
  expect(problems).toHaveLength(4);
  expect(problems).toContainEqual(
    expect.objectContaining({
      code: 'HOOKS_SHAPE',
      message: expect.stringMatching(/path.*branch.*does not support/),
    }),
  );
  for (const phase of ['beforeAct', 'afterAct'])
    expect(problems).toContainEqual(
      expect.objectContaining({
        code: 'HOOKS_SHAPE',
        file: `hooks/node.copy.${phase}.ts`,
        message: expect.stringMatching(/copy.*afterEnter.*afterLeave/),
      }),
    );
  expect(problems).toContainEqual(
    expect.objectContaining({
      code: 'HOOKS_UNKNOWN_NODE',
      file: 'hooks/node.missing.afterLeave.ts',
    }),
  );
});

it('keeps plugin keys in the environment and matches only supported node events', async () => {
  const pkg = approvalPackage({
    'flow.json': {
      nodes: [
        { key: 'seal', type: 'verification' },
        { key: 'copy', type: 'cc' },
      ],
    },
    'hooks/node.copy.afterLeave.ts':
      "import type {NodeKey} from '../approval-env';\n" +
      eventFile(
        'node.copy.afterLeave',
        "when:{outcome:['approved']},run(){const key:NodeKey='seal';void key}",
      ),
  });
  expect(await checkApprovalHooks(pkg, checkContext)).toEqual([]);
  const [item] = await hookManifest(pkg.files);
  expect(nodeHookPhases('verification')).toEqual([]);
  for (const type of ['approve', 'handle', 'cc'])
    expect(appliesToNode(item, type)).toBe(true);
  expect(appliesToNode({ ...item, when: undefined }, 'verification')).toBe(
    false,
  );
  const plugins = {
    nodeTypes: new Map([
      ['verification', { hooks: ['afterLeave'] as const, outcomes: ['done'] }],
    ]),
  };
  expect(nodeHookPhases('verification', plugins.nodeTypes)).toEqual([
    'afterLeave',
  ]);
  for (const [outcome, applies] of [
    ['done', true],
    ['approved', false],
  ] as const)
    expect(
      appliesToNode(
        { ...item, when: { outcome: [outcome] } },
        'verification',
        plugins,
      ),
    ).toBe(applies);
  const action = {
    ...item,
    moment: 'node.review.afterAct',
    when: { action: ['done'] },
  };
  expect(appliesToNode(action, 'handle')).toBe(true);
  expect(appliesToNode(action, 'approve')).toBe(false);
  expect(appliesToNode({ ...action, when: undefined }, 'cc')).toBe(false);
  expect(
    appliesToNode({ ...action, when: { action: ['autoApprove'] } }, 'approve'),
  ).toBe(true);
});
