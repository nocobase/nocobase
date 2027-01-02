// flow-json.md section 6: check.schema, check.semantic, check.example; env.md section 9: env.flowjson.
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { withStoredPeople } from '../../../server/definitions/env.js';
import { hasErrors } from '../../../shared/definition/problems.js';
import { checkApprovalPackage } from '../../../server/definitions/check.js';
import { checkApprovalPackageFully } from '../../../server/code/check.js';
import {
  withoutOptionalActions,
  approvalPackage,
  baseFiles,
  changedFlow,
  checkContext,
  exampleChecks,
} from '../../fixtures/approval-package.js';

const PRO_EXTENSIONS = exampleChecks();
const proCheckContext = { ...checkContext, extensions: PRO_EXTENSIONS };

const check = (
  overrides: Record<string, unknown> = {},
  context = proCheckContext,
) => checkApprovalPackage(approvalPackage(overrides), context);

const codes = (problems: ReturnType<typeof check>) =>
  problems.map((problem) => problem.code);

describe('check.example', () => {
  it('rejects internal business relations even without a database', () => {
    const extensions = exampleChecks();
    extensions[0].runtime.reservedHookCollections.add('extensionLedger');
    for (const target of [
      'approvalFlowAttachments',
      'main.approvalFlowAttachments',
      'approvalFlowTasks',
      'main.extensionLedger',
    ]) {
      const problems = check(
        {
          'model.json': {
            fields: [
              { name: 'record', type: 'belongsTo', target, targetKey: 'id' },
            ],
          },
        },
        { ...checkContext, extensions },
      );
      expect(problems).toContainEqual(
        expect.objectContaining({
          code: 'MODEL_INVALID',
          path: '/fields/0/target',
          message: 'This collection is reserved for internal use.',
        }),
      );
    }
  });

  it('checks selections and reports problems supplied by installed extensions', () => {
    const extensions = exampleChecks();
    const path = '/settings/example';
    extensions[0].runtime.selectionCollectors.push(() => [
      {
        path,
        position: 'assignee',
        key: 'start',
        condition: { type: 'role', params: { roles: ['unknown'] } },
      },
    ]);
    extensions[0].runtime.flowChecks.push(() => [
      {
        file: 'flow.json',
        level: 'warning',
        path,
        code: 'EXAMPLE_WARNING',
        message: 'Example',
      },
    ]);
    expect(codes(check({}, { ...checkContext, extensions }))).toEqual(
      expect.arrayContaining(['ROLE_UNKNOWN', 'EXAMPLE_WARNING']),
    );
  });

  it('finds nothing wrong with the example package', () => {
    expect(check()).toEqual([]);
  });

  it('checks action syntax offline and installed node switches online', () => {
    const files = (key: string) => ({
      'flow.json': changedFlow((f) => {
        f.nodes[0].actions.extensions = { [key]: true };
      }),
    });
    expect(codes(check(files('invalid')))).toContain('SCHEMA');
    expect(check(files('team.ask'))).toEqual([]);
    const action = { key: 'team.ask', label: { 'en-US': 'Ask' } };
    expect(
      check(files(action.key), {
        ...proCheckContext,
        actionExtensions: [{ ...action, nodes: ['handle'] }],
      }),
    ).toContainEqual(
      expect.objectContaining({ path: '/nodes/0/actions/extensions/team.ask' }),
    );
    expect(
      check(files(action.key), {
        ...proCheckContext,
        actionExtensions: [{ ...action, nodes: ['approve'] }],
      }),
    ).toEqual([]);
  });
  it('checks the files alone without the application', () => {
    expect(check({}, { extensions: PRO_EXTENSIONS })).toEqual([]);
  });
});

describe('rules.ts', () => {
  it('refuses a package that still has a rules.ts: approvals no longer run it', () => {
    const problems = check({
      'rules.ts': 'export default { checks: [] };\n',
    });
    expect(problems).toEqual([
      expect.objectContaining({
        level: 'error',
        code: 'RULES_REMOVED',
        file: 'rules.ts',
      }),
    ]);
    expect(hasErrors(problems)).toBe(true);
  });
});

describe('check.schema', () => {
  it('reports a missing field with its file, line and path', () => {
    const flow = changedFlow((f) => delete f.nodes[0].assignee);
    const problems = check({ 'flow.json': flow });
    expect(problems).toEqual([
      expect.objectContaining({
        level: 'error',
        code: 'SCHEMA',
        file: 'flow.json',
        path: '/nodes/0',
        line: 34,
        column: 5,
        message: 'Missing property "assignee"',
      }),
    ]);
  });

  it('reports a wrong type and a property the schema does not have', () => {
    const flow = changedFlow((f) => {
      f.settings.dedupe = 'yes';
      f.nodes[0].when = 'values.total > 1';
    });
    const problems = check({ 'flow.json': flow });
    expect(problems).toEqual([
      expect.objectContaining({
        code: 'SCHEMA',
        path: '/settings/dedupe',
        message: 'Must be boolean',
      }),
      expect.objectContaining({
        code: 'FEATURE_UNAVAILABLE',
        path: '/nodes/0/when',
        message: '"when" is unknown or not provided by the installed plugins.',
      }),
    ]);
  });

  it('reports invalid selection parameters and limits types by position', () => {
    const flow = changedFlow((f) => {
      f.start.initiators[0] = { type: 'applicant' };
      f.nodes[0].assignee = { type: 'role', params: { roles: [''] } };
      f.nodes[2].assignee = { type: 'users' };
    });
    expect(
      check({ 'flow.json': flow })
        .filter((p) => p.level === 'error')
        .map((p) => p.path),
    ).toEqual([
      '/start/initiators/0/type',
      '/nodes/0/assignee/params/roles/0',
      '/nodes/2/assignee/params',
    ]);
  });
  it('rejects flat selection properties', () => {
    const flow = changedFlow((f) => {
      f.nodes[0].assignee.role = 'office';
    });
    expect(check({ 'flow.json': flow })).toContainEqual(
      expect.objectContaining({
        code: 'SCHEMA',
        path: '/nodes/0/assignee/role',
      }),
    );
  });

  it('reports a file that does not parse at its position', () => {
    const problems = check({
      'approval.json': '{\n  "name": "x",\n  "collection": purchases\n}\n',
    });
    expect(problems).toEqual([
      expect.objectContaining({
        code: 'JSON_SYNTAX',
        file: 'approval.json',
        line: 3,
        column: 17,
      }),
    ]);
  });

  it('reports a missing file and checks the others', () => {
    expect(codes(check({ 'permissions.json': undefined }))).toEqual([
      'FILE_MISSING',
    ]);
  });

  it('checks approval.json and permissions.json against their schemas', () => {
    expect(
      check({
        'approval.json': { name: 'x', collection: 'purchases' },
        'permissions.json': { fields: { total: { start: 'write' } } },
      }).map(({ file, path, message }) => ({ file, path, message })),
    ).toEqual([
      {
        file: 'approval.json',
        path: '/collection',
        message: 'Property "collection" is not allowed',
      },
      {
        file: 'permissions.json',
        path: '/fields/total/start',
        message: 'Must be one of "hide", "read", "edit", "req"',
      },
    ]);
  });

  it('reports field model errors at the offending field', () => {
    const model = {
      fields: [
        { name: 'total', type: 'decimal', ui: { decimals: 11 } },
        { name: 'code', type: 'string', unique: true },
      ],
    };
    expect(check({ 'model.json': model })).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'MODEL_INVALID',
          file: 'model.json',
          path: '/fields/0/ui/decimals',
        }),
        expect.objectContaining({
          code: 'MODEL_INVALID',
          file: 'model.json',
          path: '/fields/1/unique',
        }),
      ]),
    );
    expect(
      check({
        'model.json': {
          fields: [
            {
              name: 'locked',
              type: 'integer',
              readOnly: true,
              nullable: false,
            },
            {
              name: 'attachments',
              type: 'hasMany',
              target: 'files',
              fields: [],
            },
            {
              name: 'records',
              type: 'hasMany',
              target: 'erp.records',
              targetKey: 'id',
            },
            {
              name: 'lines',
              type: 'hasMany',
              fields: [{ name: 'nested', type: 'hasMany', fields: [] }],
            },
            {
              name: 'customer',
              type: 'belongsTo',
              target: 'customers',
              targetKey: 'code',
              snapshot: [{ name: 'phone', type: 'string' }],
              fields: [
                { name: 'phone', type: 'string' },
                { name: 'newPhone', type: 'string', from: 'missing' },
              ],
            },
          ],
        },
      }),
    ).toEqual(
      expect.arrayContaining([
        ...[
          '/fields/0/nullable',
          '/fields/1/fields',
          '/fields/2/target',
          '/fields/3/fields/0/fields',
          '/fields/4/fields/0/name',
          '/fields/4/fields/1/from',
        ].map((path) =>
          expect.objectContaining({
            code: 'MODEL_INVALID',
            file: 'model.json',
            path,
          }),
        ),
      ]),
    );
  });

  it('rejects a directory name that is not an approval key', () => {
    expect(
      codes(
        checkApprovalPackage(approvalPackage({}, 'Purchase'), proCheckContext),
      ),
    ).toEqual(['KEY_INVALID']);
  });
});

describe('check.semantic', () => {
  const one = (
    overrides: Record<string, unknown>,
    context = proCheckContext,
  ) => {
    const problems = check(overrides, context);
    expect(problems).toHaveLength(1);
    return problems[0]!;
  };

  it('1: node keys are unique across the tree', () => {
    const problem = one({
      'flow.json': changedFlow((f) => {
        f.nodes[1].branches[1].nodes[0].key = 'ceo';
      }),
      'approval.json': { name: 'Purchase' },
      'permissions.json': {
        fields: {
          total: { mgr: 'read', ceo: 'read', fin: 'read', office: 'read' },
        },
      },
    });
    expect(problem).toMatchObject({
      code: 'NODE_KEY_DUPLICATE',
      check: 1,
      path: '/nodes/1/branches/1/nodes/0/key',
    });
  });

  it('2: node keys are not reserved', () => {
    const problems = check({
      'flow.json': changedFlow((f) => {
        f.nodes[3].key = 'end';
      }),
    });
    expect(problems).toContainEqual(
      expect.objectContaining({ code: 'NODE_KEY_RESERVED', check: 2 }),
    );
  });

  it('3: one else branch, last, and unique branch keys', () => {
    const missing = check({
      'flow.json': changedFlow((f) => {
        f.nodes[1].branches[2] = {
          key: 'b3',
          name: 'Negative',
          when: 'values.total < 0',
          nodes: [],
        };
      }),
    });
    expect(codes(missing)).toEqual(['BRANCH_ELSE_MISSING']);
    const misplaced = check({
      'flow.json': changedFlow((f) => {
        f.nodes[1].branches.reverse();
        f.nodes[1].branches[1].key = 'else';
      }),
    });
    expect(codes(misplaced)).toEqual([
      'BRANCH_ELSE_NOT_LAST',
      'BRANCH_KEY_DUPLICATE',
    ]);
    const twice = check({
      'flow.json': changedFlow((f) => {
        f.nodes[1].branches[1] = { key: 'b2', else: true, nodes: [] };
      }),
      'approval.json': { name: 'Purchase' },
      'permissions.json': {
        fields: {
          total: { mgr: 'read', ceo: 'read', fin: 'read', office: 'read' },
        },
      },
    });
    expect(codes(twice)).toEqual([
      'BRANCH_ELSE_MULTIPLE',
      'BRANCH_ELSE_NOT_LAST',
    ]);
  });

  it('checks declared plugin result fields against the condition operators', () => {
    const extensions = exampleChecks();
    extensions[0].runtime.nodeTypes.set('review', {
      type: 'review',
      schema: { type: 'object' },
      outcomes: ['done'],
      resultFields: () => ({ score: 'number' }),
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
    });
    const problems = (when: string) =>
      codes(
        check(
          {
            'flow.json': changedFlow((flow) => {
              flow.nodes[1].branches[0].when = when;
              flow.nodes.unshift({
                key: 'review',
                type: 'review',
                name: 'Review',
                config: {},
              });
            }),
          },
          { ...checkContext, extensions },
        ),
      );
    expect(problems('steps.review.values.score > 2')).toEqual([]);
    expect(problems('steps.review.values.missing > 2')).toEqual([
      'WHEN_FIELD_UNKNOWN',
    ]);
    expect(problems('steps.review.values.score == true')).toEqual([
      'WHEN_TYPE',
    ]);
  });

  it('checks results against the types a node type looks up', async () => {
    const extensions = exampleChecks();
    const resolveResultFields = vi.fn(async () => ({
      amount: 'number' as const,
      code: 'string' as const,
      tags: 'list' as const,
      owner: 'relation' as const,
    }));
    extensions[0].runtime.nodeTypes.set('review', {
      type: 'review',
      schema: { type: 'object' },
      outcomes: ['done'],
      resultFields: () => ({ amount: 'unknown', gone: 'unknown' }),
      resolveResultFields,
      compile: () => null,
      async enter() {
        return { kind: 'wait' };
      },
    });
    const problems = async (when: string) =>
      (
        await checkApprovalPackageFully(
          approvalPackage({
            'flow.json': changedFlow((flow) => {
              flow.nodes[1].branches[0].when = when;
              flow.nodes.unshift({
                key: 'review',
                type: 'review',
                name: 'Review',
                config: { flow: 'other' },
              });
            }),
          }),
          { ...checkContext, extensions },
        )
      ).filter(({ code }) => code.startsWith('WHEN_'));
    const from = 'steps.review.values.';
    for (const when of [
      `${from}amount > 10 and ${from}amount != null`,
      `${from}code == "10" or ${from}tags hasAny ["a"]`,
      `(${from}amount * 2 - 1) / 3 >= values.total`,
    ])
      expect(await problems(when)).toEqual([]);
    expect(resolveResultFields).toHaveBeenCalledWith({ flow: 'other' });
    for (const when of [
      `${from}tags == "a"`,
      `${from}amount > "10"`,
      `${from}code < values.total`,
      `${from}code hasAny ["a"]`,
      `not (values.total > 1 and (${from}amount + ${from}code) * 2 > 3)`,
      `${from}owner == "42"`,
    ])
      expect(await problems(when)).toEqual([
        expect.objectContaining({
          code: 'WHEN_TYPE',
          level: 'error',
          path: '/nodes/2/branches/0/when',
          params: expect.objectContaining({ at: expect.any(Number) }),
        }),
      ]);
    // What it looked up is the whole answer.
    expect((await problems(`${from}gone == 1`)).map((p) => p.code)).toEqual([
      'WHEN_FIELD_UNKNOWN',
    ]);
  });

  it('4: a condition parses and its fields exist with fitting types', () => {
    const at = (when: string) =>
      check({
        'flow.json': changedFlow((f) => {
          f.nodes[1].branches[0].when = when;
        }),
      });
    expect(at('values.total >')).toEqual([
      expect.objectContaining({
        code: 'WHEN_SYNTAX',
        check: 4,
        path: '/nodes/1/branches/0/when',
      }),
    ]);
    expect(codes(at('total > 10'))).toEqual(['WHEN_SYNTAX']);
    expect(at('steps.mgr.outcome == "approved"')).toEqual([]);
    for (const source of [
      'steps.mgr.limit',
      'steps.g1.outcome',
      'steps.ceo.outcome',
      'steps.fin.outcome',
    ])
      expect(codes(at(source))).toEqual(['WHEN_FIELD_UNKNOWN']);
    expect(codes(at('values.amount > 10'))).toEqual(['WHEN_FIELD_UNKNOWN']);
    expect(codes(at('applicant.department == "it"'))).toEqual([
      'WHEN_FIELD_UNKNOWN',
    ]);
    expect(codes(at('values.supplier > 10 or values.urgent == 1'))).toEqual([
      'WHEN_TYPE',
      'WHEN_TYPE',
    ]);
    expect(codes(at('values.items == null'))).toEqual(['WHEN_TYPE']);
    expect(
      at(
        'values.total > 10000 and applicant.level >= 3 and values.neededBy < "2027-01-01"',
      ),
    ).toEqual([]);
    // Form fields are known offline.
    expect(
      check(
        {
          'flow.json': changedFlow(
            (f) => (f.nodes[1].branches[0].when = 'values.amount > 1'),
          ),
        },
        { extensions: PRO_EXTENSIONS },
      ),
    ).toMatchObject([{ code: 'WHEN_FIELD_UNKNOWN' }]);
  });

  it('checks availability inside a branch and after its join', () => {
    const atJoin = (when: string) =>
      check({
        'flow.json': changedFlow((f) =>
          f.nodes.push({
            key: 'joined',
            type: 'branch',
            name: 'Joined',
            branches: [
              { key: 'yes', name: 'Yes', when, nodes: [] },
              { key: 'other', else: true, nodes: [] },
            ],
          }),
        ),
      });
    expect(atJoin('steps.g1.outcome == "b1"')).toEqual([]);
    expect(codes(atJoin('steps.ceo.outcome == "approved"'))).toEqual([
      'WHEN_FIELD_UNKNOWN',
    ]);
  });

  it('5: cc nodes may go anywhere a node can, including between steps and in branches', () => {
    const problems = check({
      'flow.json': changedFlow((f) => {
        f.nodes.push({
          key: 'archive',
          type: 'handle',
          name: 'node.office',
          assignee: { type: 'role', params: { roles: ['office'] } },
        });
        f.nodes[1].branches[0].nodes.push({
          key: 'notify',
          type: 'cc',
          to: [{ type: 'applicant' }],
        });
      }),
      'approval.json': { name: 'Purchase' },
      'permissions.json': {
        fields: {
          total: {
            mgr: 'read',
            ceo: 'read',
            it: 'read',
            fin: 'read',
            office: 'read',
            archive: 'read',
            cc: 'read',
            notify: 'read',
          },
        },
      },
    });
    expect(problems).toEqual([]);
  });

  it('6: at least one approve or handle node', () => {
    const problems = check({
      'flow.json': {
        nodes: [{ key: 'cc', type: 'cc', to: [{ type: 'applicant' }] }],
      },
      'env.json': undefined,
      'approval.json': { name: 'Purchase' },
      'permissions.json': { fields: { total: { start: 'edit', cc: 'read' } } },
      'steps/fin.tsx': undefined,
      'locales/en-US.json': {
        'approval.name': 'Purchase',
        category: { purchase: 'Purchasing' },
      },
    });
    expect(codes(problems)).toEqual(['NO_ASSIGNEE_NODE']);
  });

  it('7: the permission columns match the nodes, and steps name a node', () => {
    const files = baseFiles() as {
      'permissions.json': { fields: Record<string, Record<string, string>> };
    };
    const fields = structuredClone(files['permissions.json'].fields);
    for (const row of Object.values(fields)) delete row['office'];
    fields['total']!['ghost'] = 'read';
    fields['supplier']!['cc'] = 'edit';
    fields['budget'] = { start: 'read' };
    const problems = check({
      'approval.json': { name: 'Purchase' },
      'permissions.json': { fields },
      'steps/ghost.tsx': 'export {};\n',
    });
    expect(
      problems.map(({ code, check: number, file }) => ({
        code,
        check: number,
        file,
      })),
    ).toEqual([
      {
        code: 'PERMISSIONS_COLUMN_UNKNOWN',
        check: 7,
        file: 'permissions.json',
      },
      { code: 'PERMISSIONS_CC_WRITABLE', check: 7, file: 'permissions.json' },
      { code: 'FIELD_UNKNOWN', check: 7, file: 'permissions.json' },
      {
        code: 'PERMISSIONS_COLUMN_MISSING',
        check: 7,
        file: 'permissions.json',
      },
      { code: 'STEP_UNKNOWN', check: 7, file: 'steps/ghost.tsx' },
    ]);
  });

  it('8: locale keys exist in the default language', () => {
    const problem = one({
      'flow.json': changedFlow((f) => {
        f.nodes[2].name = 'node.finance';
      }),
    });
    expect(problem).toMatchObject({
      code: 'LOCALE_KEY_MISSING',
      check: 8,
      path: '/nodes/2/name',
      params: { key: 'node.finance', locale: 'en-US' },
    });
    // Literal text is not a key; another default language reads its own file.
    expect(
      check({
        'flow.json': changedFlow((f) => (f.nodes[2].name = '财务会审')),
      }),
    ).toEqual([]);
    expect(
      codes(check({}, { ...proCheckContext, defaultLocale: 'zh-CN' })),
    ).toContain('LOCALE_KEY_MISSING');
  });

  it('9: role keys exist in the application, as a warning', () => {
    const problems = check(
      {},
      { ...proCheckContext, roles: new Set(['member']) },
    );
    expect(
      problems.every(
        (problem) =>
          problem.code === 'ROLE_UNKNOWN' &&
          problem.level === 'warning' &&
          problem.check === 9,
      ),
    ).toBe(true);
    expect(problems.map((problem) => problem.path)).toEqual([
      '/start/initiators/1/params/roles/0',
      '/nodes/0/assignee/params/roles/0',
      '/nodes/1/branches/0/nodes/0/assignee/params/roles/0',
      '/nodes/1/branches/1/nodes/0/assignee/params/roles/0',
      '/nodes/3/assignee/params/roles/0',
    ]);
    expect(hasErrors(problems)).toBe(false);
  });

  it('9: checks a users field that picks people, and refuses legacy or misplaced selections', () => {
    const extensions = exampleChecks();
    const { runtime } = extensions[0];
    runtime.userRelationScopes.add('formUsers');
    runtime.assignees.set('formUsers', {
      key: 'formUsers',
      params: z.object({ field: z.string() }),
      resolve: () => {
        throw new Error('unused');
      },
    });
    runtime.assignees.set('off', {
      key: 'off',
      params: z.undefined(),
      resolve: () => {
        throw new Error('unused');
      },
      unavailable: () => ({ code: 'FEATURE_UNAVAILABLE', message: 'Off.' }),
    });
    const model = baseFiles()['model.json'] as { fields: object[] };
    const problems = check(
      {
        'model.json': {
          fields: [
            ...model.fields,
            { name: 'reviewer', type: 'belongsTo', target: 'users' },
          ],
        },
        'flow.json': changedFlow((f) => {
          f.settings.onEmpty = 'fail';
          f.start.initiators = [{ type: 'off' }, { type: 'env', params: {} }];
          f.nodes[0].assignee = [
            { type: 'formUsers', params: { field: 'reviewer' } },
            { type: 'applicant' },
            { type: 'off' },
          ];
          f.nodes[2].assignee = { type: 'formUsers', params: {} };
        }),
      },
      { ...proCheckContext, extensions },
    );
    expect(
      problems.map(({ level, code, check: number, path }) =>
        [level, code, number, path].filter(Boolean).join(' '),
      ),
    ).toMatchInlineSnapshot(`
      [
        "error SCHEMA /start/initiators/0/type",
        "warning OPTIONAL_ASSIGNEE_FIELD 31 /nodes/0/assignee/0/params/field",
        "warning UNRESTRICTED_USER_FIELD 32 /nodes/0/assignee/0/params/field",
        "error FEATURE_UNAVAILABLE /nodes/0/assignee/2",
        "error SCHEMA /nodes/2/assignee/params/field",
        "warning ENV_UNUSED 24 /nodes/fin/users",
      ]
    `);
  });

  it('accepts the applicant among the people of a step, and still refuses its legacy form', () => {
    const role = { type: 'role', params: { roles: ['gm'] } };
    // The Users plugin registers the legacy type, so the package schema lets it through.
    const context = {
      ...proCheckContext,
      userScopes: {
        list: () => ['role', 'users', 'subjectId'].map((key) => ({ key })),
        validate: () => [],
      },
    } as unknown as typeof proCheckContext;
    const errors = (type: string, params?: object) =>
      check(
        {
          'flow.json': changedFlow((f) => {
            const person = { type, ...(params ? { params } : {}) };
            f.nodes[0].assignee = [person];
            f.nodes[2].assignee = [role, person];
            f.nodes[3].assignee = [person, role];
            f.nodes[4].to = [role, person];
          }),
        },
        context,
      )
        .filter((problem) => problem.level === 'error')
        .map(({ path }) => path);
    expect(errors('applicant')).toEqual([]);
    expect(errors('subjectId')).toHaveLength(4);
    expect(errors('applicant', {})).toHaveLength(4);
  });

  it('10: the first assignee node cannot return to an earlier one', () => {
    const problem = one({
      'flow.json': changedFlow((f) => {
        f.nodes[0].actions.return = ['applicant', 'previous'];
      }),
    });
    expect(problem).toMatchObject({
      level: 'warning',
      code: 'RETURN_NO_TARGET',
      check: 10,
      path: '/nodes/0/actions/return',
    });
    // Behind a branch that can pass without one, the nodes after it can be first too.
    const behindBranch = check({
      'flow.json': changedFlow((f) => {
        f.nodes.shift();
      }),
      'approval.json': { name: 'Purchase' },
      'permissions.json': {
        fields: {
          total: { ceo: 'read', it: 'read', fin: 'read', office: 'read' },
        },
      },
    });
    expect(behindBranch).toEqual([
      expect.objectContaining({
        code: 'RETURN_NO_TARGET',
        path: '/nodes/1/actions/return',
      }),
    ]);
  });

  it('11: opting a node out of a dedupe that is off has no effect', () => {
    const problem = one({
      'flow.json': changedFlow((f) => {
        f.settings.dedupe = false;
        f.nodes[0].dedupe = false;
      }),
    });
    expect(problem).toMatchObject({
      level: 'warning',
      code: 'DEDUPE_INEFFECTIVE',
      check: 11,
    });
  });

  it('rejects hidden title sources in every locale, private applicant attributes and hidden reference fields', () => {
    const problems = check({
      'approval.json': {
        name: 'Purchase',
        title: '{{note}}',
        localizedTitles: {
          'en-US': '{{applicant.username}}',
          'zh-CN': '{{note}}',
        },
        refKey: 'purchase:{{note}}',
      },
    });
    expect(
      problems
        .filter((p) => p.level === 'error')
        .map((p) => p.path)
        .sort(),
    ).toEqual([
      '/localizedTitles/en-US',
      '/localizedTitles/zh-CN',
      '/refKey',
      '/title',
    ]);
  });

  it('checks title, reference and summary against the form fields', () => {
    expect(
      codes(
        check({
          'approval.json': {
            name: 'approval.name',
            category: 'category.purchase',
            refKey: 'purchase:{{missing}}',
            title: '{{code}} {{applicant.mobile}}',
            summary: ['total', 'amount'],
          },
        }),
      ),
    ).toEqual([
      'FIELD_UNKNOWN',
      'FIELD_UNKNOWN',
      'FIELD_UNKNOWN',
      'FIELD_UNKNOWN',
    ]);
    expect(
      codes(
        check({
          'approval.json': {
            name: 'approval.name',
            category: 'category.purchase',
            collection: 'orders',
          },
        }),
      ),
    ).toEqual(['SCHEMA']);
  });

  it('reports a numbering that is not valid at its position, and takes documentNo in titles only with one', () => {
    const problems = (approval: object) =>
      check({ 'approval.json': { name: 'Purchase', ...approval } })
        .filter((p) => p.level === 'error')
        .map(({ code, path, line, params }) => ({ code, path, line, params }));
    expect(problems({ numbering: 'CG-{{YYYY-DD}}-{{0000}}' })).toEqual([
      {
        code: 'NUMBERING_INVALID',
        path: '/numbering',
        line: 3,
        params: { reason: 'monthMissing', position: 4, token: '{{YYYY-DD}}' },
      },
    ]);
    // The length is part of the same check, so the other problems of the file are still reported.
    expect(
      problems({
        numbering: '{{0000}}' + 'x'.repeat(60),
        title: '{{missing}}',
      }).map(({ code, params }) => [code, params?.reason]),
    ).toEqual(
      expect.arrayContaining([
        ['NUMBERING_INVALID', 'tooLong'],
        ['FIELD_UNKNOWN', undefined],
      ]),
    );
    const title = 'Purchase {{documentNo}}';
    const localizedTitles = { 'zh-CN': '采购 {{documentNo}}' };
    expect(
      problems({
        numbering: 'CG/{{YY}}/{{MM}}/{{0000}}',
        title,
        localizedTitles,
      }),
    ).toEqual([]);
    expect(problems({ title }).map((p) => p.code)).toEqual(['FIELD_UNKNOWN']);
  });

  it('warns when the summary lists more fields than a card shows', () => {
    const problems = check({
      'approval.json': {
        ...(baseFiles()['approval.json'] as object),
        summary: ['total', 'supplier', 'note', 'urgent'],
      },
    });
    expect(problems).toEqual([
      expect.objectContaining({
        level: 'warning',
        code: 'SUMMARY_TOO_MANY',
        file: 'approval.json',
        path: '/summary',
        params: { count: 4, max: 3 },
      }),
    ]);
  });

  it('warns about a branch or a branch arm without a display name', () => {
    const problems = check({
      'flow.json': changedFlow((f) => {
        delete f.nodes[1].name;
        delete f.nodes[1].branches[0].name;
      }),
    });
    expect(
      problems.map(({ level, code, path, params }) => ({
        level,
        code,
        path,
        params,
      })),
    ).toEqual([
      {
        level: 'warning',
        code: 'BRANCH_NAME_MISSING',
        path: '/nodes/1/name',
        params: { key: 'g1' },
      },
      {
        level: 'warning',
        code: 'BRANCH_NAME_MISSING',
        path: '/nodes/1/branches/0/name',
        params: { key: 'g1', branch: 'b1' },
      },
    ]);
  });

  it('21 / env.flowjson: people written in flow.json are reported, not as a schema error', () => {
    const problems = check({
      'flow.json': changedFlow((f) => {
        f.nodes[2].assignee.users = ['li.min'];
        f.start.initiators[2].users = ['lin.xiao'];
        f.nodes[4].users = ['lin.xiao'];
      }),
    });
    expect(
      problems.map(({ code, check: number, path, params }) => ({
        code,
        check: number,
        path,
        params,
      })),
    ).toEqual([
      {
        code: 'ENV_IN_FLOW',
        check: 21,
        path: '/start/initiators/2/users',
        params: { target: 'start.users' },
      },
      {
        code: 'ENV_IN_FLOW',
        check: 21,
        path: '/nodes/2/assignee/users',
        params: { target: 'nodes.fin.users' },
      },
      {
        code: 'ENV_IN_FLOW',
        check: 21,
        path: '/nodes/4/users',
        params: { target: 'nodes.cc.users' },
      },
    ]);
  });

  it('22: env files match their schema and hold only declared values', () => {
    const problems = check({
      'env.json': {
        start: { users: ['lin.xiao'] },
        nodes: { fin: { users: 'li.min' }, g1: { users: ['a'] } },
      },
      'env.prod.json': { nodes: { fin: { url: 'x' } } },
    });
    expect(
      problems.map(({ code, check: number, file, path }) => ({
        code,
        check: number,
        file,
        path,
      })),
    ).toEqual([
      {
        code: 'ENV_SCHEMA',
        check: 22,
        file: 'env.json',
        path: '/nodes/fin/users',
      },
      {
        code: 'ENV_SCHEMA',
        check: 22,
        file: 'env.prod.json',
        path: '/nodes/fin/url',
      },
    ]);
    const undeclared = check({
      'env.json': {
        ...(baseFiles()['env.json'] as object),
        nodes: {
          fin: { users: ['li.min'] },
          cc: { users: ['x'] },
          g1: { users: ['a'] },
        },
      },
    });
    expect(undeclared).toEqual([
      expect.objectContaining({
        code: 'ENV_FIELD_UNDECLARED',
        check: 22,
        path: '/nodes/g1/users',
      }),
    ]);
  });

  it('identifies missing extension lists without blaming initiators or assignees', () => {
    const problems = withStoredPeople(
      [],
      [
        { node: 'start', field: 'reviewers' },
        { node: 'fin', field: 'observers' },
      ],
    );
    expect(problems.map((problem) => problem.message)).toEqual([
      'start.reviewers is empty',
      'nodes.fin.observers is empty',
    ]);
  });

  it('23: the current environment file lacks required values, as a warning', () => {
    const problems = check({ 'env.json': { nodes: { fin: { users: [] } } } });
    expect(
      problems.map(({ level, code, check: number, params }) => ({
        level,
        code,
        check: number,
        params,
      })),
    ).toEqual([
      {
        level: 'warning',
        code: 'ENV_MISSING',
        check: 23,
        params: { node: 'start', field: 'users' },
      },
      {
        level: 'warning',
        code: 'ENV_MISSING',
        check: 23,
        params: { node: 'fin', field: 'users' },
      },
      {
        level: 'warning',
        code: 'ENV_MISSING',
        check: 23,
        params: { node: 'cc', field: 'users' },
      },
    ]);
    expect(hasErrors(problems)).toBe(false);
    // approvals.env.file picks the file; without it the values are all missing.
    expect(
      check(
        { 'env.prod.json': baseFiles()['env.json'] },
        { ...proCheckContext, envFile: 'prod' },
      ),
    ).toEqual([]);
    expect(codes(check({ 'env.json': undefined }))).toEqual([
      'ENV_MISSING',
      'ENV_MISSING',
      'ENV_MISSING',
    ]);
  });

  it('24: values nothing uses, as a warning', () => {
    const problems = check({
      'env.json': {
        start: { users: ['lin.xiao'] },
        nodes: {
          fin: { users: ['li.min'] },
          cc: { users: ['lin.xiao'] },
          mgr: { users: ['x'] },
          gone: { users: ['y'] },
        },
      },
      'flow.json': changedFlow((f) => {
        f.start.initiators.pop();
      }),
    });
    expect(
      problems.map(({ level, code, path }) => ({ level, code, path })),
    ).toEqual([
      { level: 'warning', code: 'ENV_UNUSED', path: '/start/users' },
      { level: 'warning', code: 'ENV_UNUSED', path: '/nodes/mgr/users' },
      { level: 'warning', code: 'ENV_UNUSED', path: '/nodes/gone' },
    ]);
  });

  it('23, 24: user scopes are reported when nothing uses them or a selection lacks them', () => {
    const scoped = {
      'flow.json': changedFlow((f) => {
        f.start.initiators = [{ type: 'envScope' }];
        f.nodes[0].assignee = { type: 'envScope' };
      }),
    };
    const list = (problems: ReturnType<typeof check>) =>
      problems.map(({ code, check: number, path, params }) =>
        [code, number, path, params?.node, params?.field]
          .filter(Boolean)
          .join(' '),
      );
    const role = [{ type: 'role', params: { scope: 'app', roles: ['gm'] } }];
    const env = baseFiles()['env.json'] as object;
    expect(list(check(scoped))).toMatchInlineSnapshot(`
      [
        "ENV_MISSING 23 /nodes mgr users",
      ]
    `);
    expect(
      list(
        check({
          ...scoped,
          'env.json': {
            ...env,
            scopes: { start: role, mgr: role, fin: role, gone: role, it: [] },
          },
        }),
      ),
    ).toMatchInlineSnapshot(`
      [
        "ENV_UNUSED 24 /scopes/fin fin scope",
        "ENV_UNUSED 24 /scopes/gone gone scope",
        "ENV_UNUSED 24 /start/users start users",
      ]
    `);
  });

  it('22, 24: the people that replace the defaults follow the rules of their position', () => {
    const list = (problems: ReturnType<typeof check>) =>
      problems.map(({ level, code, path }) => `${level} ${code} ${path}`);
    const role = { type: 'role', params: { roles: ['gm'] } };
    const envWith = (start: object, nodes: object) => ({
      'env.json': {
        start: { users: ['lin.xiao'], ...start },
        nodes: {
          fin: { users: ['li.min'] },
          cc: { users: ['lin.xiao'] },
          ...nodes,
        },
      },
    });
    expect(
      list(
        check(
          envWith(
            { initiators: [role] },
            {
              mgr: { assignee: [role] },
              office: { assignee: [role, { type: 'applicant' }] },
              cc: { to: [role, { type: 'applicant' }] },
            },
          ),
        ),
      ),
    ).toEqual(['warning ENV_UNUSED /start/users']);
    expect(
      list(
        check(
          envWith(
            { initiators: [{ type: 'applicant' }] },
            {
              mgr: { assignee: [{ type: 'env' }, { type: 'envScope' }] },
              fin: { assignee: [{ type: 'nobody.knows' }], to: [role] },
              cc: { to: [{ type: 'role', params: { roles: [] } }] },
            },
          ),
        ),
      ).filter((problem) => problem.startsWith('error')),
    ).toEqual([
      'error ENV_FIELD_UNDECLARED /nodes/fin/to',
      'error ENV_SCHEMA /start/initiators/0/type',
      'error ENV_SCHEMA /nodes/mgr/assignee/0/type',
      'error ENV_SCHEMA /nodes/mgr/assignee/1/type',
      'error ENV_SCHEMA /nodes/fin/assignee/0/type',
      'error ENV_SCHEMA /nodes/cc/to/0/params/roles',
    ]);
    // An environment only narrows who can start: it cannot open the approval to everyone.
    expect(list(check(envWith({ allUsers: true }, {})))).toContainEqual(
      expect.stringContaining('error ENV_SCHEMA /start'),
    );
  });

  it('warns about people flow.json names by id, which other environments do not have', () => {
    const named = { type: 'users', params: { userIds: ['1'] } };
    const problems = check({
      'flow.json': changedFlow((f) => {
        f.start.initiators.push(named);
        f.nodes[0].assignee = named;
        f.nodes.at(-1).to.push(named);
      }),
    }).filter((problem) => problem.code === 'PEOPLE_NOT_PORTABLE');
    expect(problems.map(({ level, params }) => [level, params?.node])).toEqual([
      ['warning', 'start'],
      ['warning', 'mgr'],
      ['warning', 'cc'],
    ]);
    expect(problems[0]?.message).toContain('{"type":"env"}');
  });

  it('checks the stored values instead of the file, without asking for what they lack', () => {
    const storedEnv = {
      nodes: { fin: { users: [] }, g1: { users: ['1'] }, gone: { users: [] } },
    };
    expect(
      check({}, { ...proCheckContext, storedEnv }).map(
        ({ level, code, path }) => ({ level, code, path }),
      ),
    ).toMatchInlineSnapshot(`
      [
        {
          "code": "ENV_UNUSED",
          "level": "warning",
          "path": "/nodes/g1/users",
        },
        {
          "code": "ENV_UNUSED",
          "level": "warning",
          "path": "/nodes/gone",
        },
      ]
    `);
  });
});

describe('notice.permission', () => {
  const template = {
    'notice.fin': '{{values.note}}',
    'notice.all': '{{document.title}}',
  };
  it('validates visibility only for enabled nodes inheriting each property', () => {
    const config = {
      events: {
        todo: {
          'in-app': { enabled: false, body: 'notice.fin', title: 'notice.all' },
        },
      },
    };
    const flow = (overrideBody: boolean) =>
      changedFlow((f) => {
        f.nodes[2].notifications = { todo: { 'in-app': true } };
        f.nodes[0].notifications = {
          todo: {
            'in-app': {
              enabled: true,
              ...(overrideBody ? { body: 'notice.all' } : {}),
            },
          },
        };
      });
    const input = {
      'flow.json': flow(true),
      'notifications.json': config,
      'locales/fr-FR.json': template,
    };
    expect(check(input)).toEqual([]);
    expect(
      check({
        ...input,
        'flow.json': flow(false),
      }),
    ).toContainEqual(
      expect.objectContaining({
        file: 'notifications.json',
        path: '/events/todo/in-app/body',
        params: expect.objectContaining({
          affectedNode: 'mgr',
          key: 'notice.fin',
        }),
      }),
    );
  });
  it('excludes nodes without delivery channels when checking an inherited field', () => {
    expect(
      check({
        'notifications.json': {
          events: {
            todo: { 'in-app': { enabled: false, body: 'notice.fin' } },
          },
        },
        'flow.json': changedFlow((f) => {
          f.nodes[0].notifications = {
            todo: false,
          };
          f.nodes[2].notifications = { todo: { 'in-app': true } };
        }),
        'locales/fr-FR.json': template,
      }),
    ).toEqual([]);
  });
  it('locates an invalid channel property and rejects the former shared template structure', () => {
    expect(
      check({
        'notifications.json': {
          events: { todo: { email: { enabled: 'yes' } } },
        },
      }),
    ).toContainEqual(
      expect.objectContaining({ path: '/events/todo/email/enabled' }),
    );
    expect(
      hasErrors(
        check({
          'notifications.json': {
            events: { todo: { channels: ['in-app'], title: 'shared' } },
          },
        }),
      ),
    ).toBe(true);
  });
  it('accepts channel types the application does not have', () => {
    expect(
      check({
        'notifications.json': {
          events: {
            todo: { sms: true, 'in-app': true },
            cc: false,
          },
        },
        'flow.json': changedFlow((f) => {
          f.nodes[0].notifications = { todo: { 'team-chat': true } };
        }),
      }),
    ).toEqual([]);
  });
  it('checks every translation, disallows expressions and points to bare fields and result node variables', () => {
    const errors = check({
      'notifications.json': {
        events: {
          approved: { email: { title: 'notice.title', body: 'missing' } },
        },
      },
      'locales/fr-FR.json': { 'notice.title': '{{document.title}}' },
      'locales/zh-CN.json': {
        'notice.title':
          '{{total}} {{values.missing}} {{node.key}} {{actor.username()}}',
      },
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        path: '/events/approved/email/title',
        params: expect.objectContaining({
          language: 'zh-CN',
          token: '{{total}}',
        }),
      }),
    );
    for (const text of [
      '{{values.total}}',
      '{{values.missing}}',
      '{{node.key}}',
      '{{actor.username()}}',
      'missing',
    ])
      expect(
        errors.some(
          (e) => e.file === 'notifications.json' && e.message.includes(text),
        ),
      ).toBe(true);
  });
  it('locates an invalid event and a missing translation on the nested node without an approval defaults file', () => {
    const nested = (notifications: unknown) =>
      changedFlow((f) => {
        f.nodes[1].branches[0].nodes.push({ ...f.nodes.pop(), notifications });
      });
    for (const [events, path] of [
      [{ todo: false }, 'todo'],
      [{ cc: { email: { body: 'missing' } } }, 'cc/email/body'],
    ] as const) {
      expect(check({ 'flow.json': nested(events) })).toContainEqual(
        expect.objectContaining({
          file: 'flow.json',
          path: '/nodes/1/branches/0/nodes/1/notifications/' + path,
          line: expect.any(Number),
        }),
      );
    }
  });
  it.each([
    { events: { bad: {} } },
    { events: { todo: { title: ' ' } } },
    { events: { todo: { default: false } } },
    { events: { todo: { enabled: true } } },
    { events: { todo: { enabled: { title: 'x' } } } },
    { channels: ['enabled'] },
    { events: { todo: { default: { enabled: true } } } },
    { events: { todo: { email: { enabled: 'false' } } } },
    { events: { todo: { channels: { email: true } } } },
    { events: { todo: { channels: ['email', 'email'] } } },
    { events: { todo: { channels: [1] } } },
    { events: { todo: { channels: [''] } } },
    { nodes: { mgr: { todo: false } } },
    { channels: {} },
  ])('rejects incompatible notification configuration %j', (config) => {
    expect(hasErrors(check({ 'notifications.json': config }))).toBe(true);
  });

  it('checks shared approval text against a step that only sends through a channel of its own', () => {
    // `values.note` is hidden from `mgr`, the only step that sends this event, and only through `team-chat`.
    const input = {
      'flow.json': changedFlow((f) => {
        f.nodes[0].notifications = { todo: { 'team-chat': true } };
      }),
      'notifications.json': {
        events: { todo: { enabled: false, default: { body: 'notice.fin' } } },
      },
      'locales/fr-FR.json': template,
    };
    expect(check(input)).toContainEqual(
      expect.objectContaining({
        path: '/events/todo/default/body',
        params: expect.objectContaining({ affectedNode: 'mgr' }),
      }),
    );
    // Without that step the event is not sent on any channel, so its kept text reaches nobody.
    expect(check({ ...input, 'flow.json': changedFlow(() => {}) })).toEqual([]);
  });

  it('respects node default-slot overrides and per-channel overrides when checking field visibility', () => {
    // `values.note` is hidden from `mgr` (nodes[0]) but visible to `fin` (nodes[2]).
    // When `mgr` overrides `todo.default.body`, approval-level `todo.default.body` must not flag `mgr`.
    expect(
      check({
        'flow.json': changedFlow((f) => {
          f.nodes[2].notifications = { todo: { 'in-app': true } };
          f.nodes[0].notifications = {
            todo: { 'in-app': true, default: { body: 'notice.all' } },
          };
        }),
        'notifications.json': {
          events: {
            todo: {
              'in-app': false,
              email: false,
              'web-push': false,
              default: { body: 'notice.fin' },
            },
          },
        },
        'locales/fr-FR.json': template,
      }),
    ).toEqual([]);

    // When `mgr` only delivers `email` and approval-level `todo` provides `email.body: 'notice.all'`,
    // approval-level `todo.default.body: 'notice.fin'` is not inherited by `email`, so `mgr` must not be flagged.
    expect(
      check({
        'flow.json': changedFlow((f) => {
          f.nodes[2].notifications = { todo: { 'in-app': true } };
          f.nodes[0].notifications = {
            todo: { email: true },
          };
        }),
        'notifications.json': {
          events: {
            todo: {
              'in-app': false,
              'web-push': false,
              default: { body: 'notice.fin' },
              email: { enabled: false, body: 'notice.all' },
            },
          },
        },
        'locales/fr-FR.json': template,
      }),
    ).toEqual([]);
  });
});

it('rejects a package referencing a missing installed approval event', () => {
  const problems = check(
    {
      'notifications.json': {
        events: { 'expense.overdue': { 'in-app': true } },
      },
    },
    { ...proCheckContext, noticeExtensions: [] },
  );
  expect(problems).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        file: 'notifications.json',
        path: '/events/expense.overdue',
      }),
    ]),
  );
});

describe('community edition gating', () => {
  const communityFlow = (change?: (flow: any) => void) =>
    changedFlow((f) => {
      delete f.settings.dedupe;
      delete f.settings.onEmpty;
      delete f.nodes[2].mode;
      f.nodes[2].actions.return = ['applicant'];
      withoutOptionalActions(f);
      f.nodes[3].actions.return = ['applicant'];
      change?.(f);
    });

  const checkCommunity = (overrides: Record<string, unknown> = {}) =>
    checkApprovalPackage(
      approvalPackage({
        'flow.json': communityFlow(),
        'steps/start.tsx': undefined,
        'steps/fin.tsx': undefined,
        ...overrides,
      }),
      checkContext,
    );

  it('passes a clean Community package without Pro extensions', () => {
    expect(checkCommunity()).toEqual([]);
  });

  it('reports FEATURE_UNAVAILABLE for Pro-only files and flow options without Pro extensions', () => {
    const problems = checkCommunity({
      'steps/start.tsx': 'export default function Start() { return null; }\n',
      'notifications.json': { events: { todo: { 'in-app': true } } },
      'flow.json': communityFlow((f) => {
        f.settings.dedupe = true;
        f.settings.onEmpty = 'admin';
        f.nodes[0].assignee = { type: 'manager' };
        f.nodes[2].mode = 'vote';
        f.nodes[2].actions.return = ['applicant', 'visited'];
        f.nodes[2].actions.transfer = false;
        f.nodes[2].actions.addSigner = 'next';
        f.nodes[3].actions.return = ['applicant', 'previous'];
      }),
    });
    expect(problems.filter((p) => p.code === 'FEATURE_UNAVAILABLE')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'notifications.json',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'steps/start.tsx',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/settings/dedupe',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/settings/onEmpty',
          message:
            '"admin" is unknown or not provided by the installed plugins.',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/nodes/0/assignee/type',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/nodes/2/mode',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/nodes/2/actions/transfer',
        }),
        expect.objectContaining({
          code: 'FEATURE_UNAVAILABLE',
          file: 'flow.json',
          path: '/nodes/2/actions/addSigner',
        }),
      ]),
    );
  });
});
