// M1.1 definitions against a real database: importing an approval package creates a version and activates it without
// changing its collection; versionFor gives the current version's model; a document's locked version keeps its own
// model.
import { UserScopeError } from '@nocobase/app-plugin-users/server/tokens';
import type { DatabaseConnection } from '@nocobase/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApprovalExtensionRegistry, envDifferences } from '../../server/spi.js';
import { FlowCompiler } from '../../server/compiler/index.js';
import type { ApprovalCheckContext } from '../../server/definitions/check.js';
import { envHash, versionEnv } from '../../server/definitions/env.js';
import { ApprovalDefinitionsService } from '../../server/definitions/service.js';
import { ApprovalFlowsError } from '../../server/errors.js';
import { COLLECTIONS } from '../../shared/names.js';
import {
  withoutOptionalActions,
  approvalPackage as baseApprovalPackage,
  changedFlow as baseChangedFlow,
  checkContext,
  exampleEnv,
} from '../fixtures/approval-package.js';
import {
  createDatabaseHarness,
  type DatabaseHarness,
} from '../support/database.js';

function communityFlow(change?: (flow: any) => void): Record<string, unknown> {
  return baseChangedFlow((flow) => {
    withoutOptionalActions(flow);
    delete flow.settings.dedupe;
    delete flow.settings.onEmpty;
    for (const node of flow.nodes) {
      if (node.mode === 'seq') node.mode = 'all';
      if (node.actions?.return) node.actions.return = ['applicant'];
    }
    change?.(flow);
  });
}

function approvalPackage(
  overrides: Record<string, unknown> = {},
  key = 'purchase',
) {
  return baseApprovalPackage(
    {
      'flow.json': communityFlow(),
      'steps/start.tsx': undefined,
      'steps/fin.tsx': undefined,
      ...overrides,
    },
    key,
  );
}

function changedFlow(change: (flow: any) => void): Record<string, unknown> {
  return communityFlow(change);
}

const startup = { startup: true };
// Each test migrates a fresh database, which takes Oracle close to the default 30 seconds.
if (process.env.NOCOBASE_TEST_DB_DIALECT === 'oracle')
  vi.setConfig({ testTimeout: 120_000 });

let harness: DatabaseHarness;

function definitions(
  options: {
    context?: ApprovalCheckContext;
    extensions?: ApprovalExtensionRegistry;
  } = {},
): ApprovalDefinitionsService {
  return new ApprovalDefinitionsService({
    database: harness.testDatabase.database,
    compiler: new FlowCompiler(),
    ...(options.extensions && { extensions: options.extensions }),
    lock: (_name, work) => work(),
    checkContext: () => Promise.resolve(options.context ?? checkContext),
    envFile: undefined,
  });
}

async function seedPeople(db: DatabaseConnection) {
  const { builder } = db;
  await builder.createCollection('user', (table) => {
    table.string('id', { length: 64 }).primary().notNull();
    table.string('username');
    table.string('kind').notNull().defaultTo('person');
    table.datetimeTz('disabledAt');
    table.datetimeTz('deletedAt');
  });
  const users = db.repository('user');
  for (const [id, username] of [
    ['u-lin', 'lin.xiao'],
    ['u-li', 'li.min'],
    ['u-liu', 'liu.zong'],
    ['u-zhao', 'zhao.lei'],
  ])
    await users.createOne({ values: { id, username } });
}

describe('definitions', () => {
  it('keeps declared lists independent through import, activation, compilation and export', async () => {
    const extensions = new ApprovalExtensionRegistry();
    extensions.fields.push({ settings: { reviewers: { type: 'array' } } });
    extensions.envLists.push(
      {
        owner: 'start',
        name: 'reviewers',
        requiredWhen: { 'reviewers[].type': 'env' },
      },
      { owner: 'approve', name: 'firstList', requiredWhen: { key: 'fin' } },
      { owner: 'approve', name: 'secondList', requiredWhen: { key: 'fin' } },
      { owner: 'handle', name: 'observers', requiredWhen: { key: 'office' } },
    );
    const service = definitions({
      extensions,
      context: { ...checkContext, extensions: extensions.checks() },
    });
    const flow = changedFlow((f) => {
      f.settings.reviewers = [{ type: 'env', params: {} }];
      f.start.allUsers = true;
    });
    const file = {
      start: { reviewers: ['lin.xiao'] },
      nodes: {
        fin: {
          users: ['li.min'],
          firstList: ['liu.zong'],
          secondList: ['zhao.lei'],
        },
        office: { observers: ['li.min'] },
        cc: { users: ['lin.xiao'] },
      },
    };
    const result = await service.importPackage(
      approvalPackage({ 'flow.json': flow, 'env.json': file }),
      startup,
    );
    expect(result.problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(result.missingEnv).toEqual([]);
    await service.activate('purchase', result.versionId!);
    const model = (await service.versionFor('purchase'))!;
    expect(model.env).toMatchObject({
      start: { reviewers: ['u-lin'] },
      nodes: {
        fin: { users: ['u-li'], firstList: ['u-liu'], secondList: ['u-zhao'] },
        office: { observers: ['u-li'] },
      },
    });
    const version = (await service.version(result.versionId!))!;
    expect(version.files).not.toHaveProperty(['env.json']);
    const changed = await service.directoryEnv(
      approvalPackage({
        'flow.json': flow,
        'env.json': {
          ...file,
          nodes: {
            ...file.nodes,
            fin: { ...file.nodes.fin, firstList: ['lin.xiao'] },
          },
        },
      }),
    );
    expect(envDifferences(version.env, changed)).toEqual([
      { node: 'fin', field: 'firstList', before: ['u-liu'], after: ['u-lin'] },
    ]);
    const imported = await service.importPackage(
      { key: 'copy', files: new Map(Object.entries(version.files)) },
      startup,
    );
    expect(imported.missingEnv).toEqual(
      expect.arrayContaining([
        { node: 'start', field: 'reviewers' },
        { node: 'fin', field: 'firstList' },
        { node: 'fin', field: 'secondList' },
        { node: 'office', field: 'observers' },
      ]),
    );
    expect(imported.problems).toContainEqual(
      expect.objectContaining({
        code: 'ENV_MISSING',
        params: { node: 'fin', field: 'firstList' },
      }),
    );
    await expect(
      service.activate('copy', imported.versionId!),
    ).rejects.toMatchObject({ code: 'ENV_MISSING' });
  });

  it('keeps the people a plugin step names in the environment, as a built-in step does', async () => {
    const extensions = new ApprovalExtensionRegistry();
    const compiled: unknown[] = [];
    extensions.nodeTypes.set('courier', {
      type: 'courier',
      schema: { type: 'object' },
      outcomes: ['sent'],
      envUsers: { requiredWhen: { 'config.to[].type': 'env' } },
      compile: (config, context) => {
        compiled.push(context);
        return config;
      },
      async enter() {
        return { kind: 'wait' };
      },
    });
    const service = definitions({
      extensions,
      context: { ...checkContext, extensions: extensions.checks() },
    });
    const flow = (to: string, extra: object = {}) =>
      changedFlow((f) => {
        f.nodes.unshift({
          key: 'send',
          type: 'courier',
          name: 'Send',
          config: { to: [{ type: to }] },
          ...extra,
        });
      });
    const people = {
      fin: { users: ['li.min'] },
      cc: { users: ['lin.xiao'] },
    };
    const missing = await service.importPackage(
      approvalPackage({
        'flow.json': flow('env'),
        'env.json': { nodes: people },
      }),
      startup,
    );
    expect(missing.missingEnv).toContainEqual({ node: 'send', field: 'users' });
    await expect(
      service.activate('purchase', missing.versionId!),
    ).rejects.toMatchObject({ code: 'ENV_MISSING' });
    const env = { nodes: { ...people, send: { users: ['zhao.lei'] } } };
    const complete = await service.importPackage(
      approvalPackage({ 'flow.json': flow('env'), 'env.json': env }),
      startup,
    );
    expect(complete.missingEnv).not.toContainEqual({
      node: 'send',
      field: 'users',
    });
    await service.model(complete.versionId!);
    expect(compiled).toContainEqual({ key: 'send', users: ['u-zhao'] });
    const refused = await service.importPackage(
      approvalPackage({
        'flow.json': flow('env', { users: ['zhao.lei'] }),
        'env.json': env,
      }),
      startup,
    );
    expect(refused.problems).toContainEqual(
      expect.objectContaining({ code: 'ENV_IN_FLOW', path: '/nodes/0/users' }),
    );
    // People the step no longer refers to are reported like a built-in step's.
    const unused = await service.importPackage(
      approvalPackage({ 'flow.json': flow('applicant'), 'env.json': env }),
      startup,
    );
    expect(unused.problems).toContainEqual(
      expect.objectContaining({
        code: 'ENV_UNUSED',
        path: '/nodes/send/users',
      }),
    );
  });

  it('restores checked scripts and keeps execution-only legacy scripts ineligible for activation', async () => {
    const { compileHooks, hookDataAccess, versionMap } =
      await import('../../server/code/hooks.js');
    const compiler = await import('../../server/code/typescript.js');
    const bundle = await import('../../server/code/compile.js');
    const pkg = approvalPackage({
      'hooks/beforeStart.ts': `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
      import type {Values} from '../approval-env';
      export default defineHook<Values,'beforeStart'>({id:'check',title:'Check',description:'Check title',kind:'custom',async run(ctx){await ctx.db.repository('purchases').count({});return {set:{}};}});`,
    });
    const service = definitions();
    const result = await service.importPackage(pkg, startup);
    expect(result.problems.filter((p) => p.level === 'error')).toEqual([]);
    const id = result.versionId!;
    const row = (await service.version(id))!;
    expect(row.compiledHooks).toBeTruthy();
    const available = vi.spyOn(compiler, 'hasCompiler').mockReturnValue(false);
    const build = vi.spyOn(bundle, 'compileCode');
    try {
      const fresh = definitions();
      await fresh.activate(pkg.key, id);
      const model = await fresh.model(id);
      expect(await compileHooks(model.files)).toContain('__approvalHooks');
      expect(build).not.toHaveBeenCalled();
      await harness.testDatabase.connection
        .repository(COLLECTIONS.versions)
        .updateMany({ filter: { id }, values: { compiledHooks: null } });
      await definitions().model(id);
      const legacy = (await service.version(id))!;
      expect(legacy.compiledHooks).toBeTruthy();
      expect(
        await hookDataAccess(
          versionMap(legacy.files, legacy.compiledHooks),
          undefined,
        ),
      ).toMatchObject([{ collection: 'purchases', operations: ['read'] }]);
      await expect(definitions().activate(pkg.key, id)).rejects.toMatchObject({
        code: 'DEFINITION_INVALID',
      });
      await definitions().model(id);
      await definitions().importPackage(pkg, startup);
      await definitions().activate(pkg.key, id);
    } finally {
      available.mockRestore();
      build.mockRestore();
    }
  });
  beforeEach(async () => {
    harness = await createDatabaseHarness();
    const { builder } = harness.testDatabase.connection;
    await builder.createCollection('purchases', (table) => {
      table.bigInt('id').primary().autoIncrement().notNull();
      table.string('title').notNull();
      table.decimal('total', { precision: 12, scale: 2 });
      table.string('supplier');
      table.text('note');
    });
    await seedPeople(harness.testDatabase.connection);
  });

  afterEach(async () => {
    await harness.destroy();
  });

  it('imports a new approval as a current version 1 that waits for an administrator, leaving its collection as it was', async () => {
    const service = definitions();
    const before =
      await harness.testDatabase.connection.collections.get('purchases');
    const result = await service.importPackage(approvalPackage(), startup);
    expect(result).toMatchObject({
      key: 'purchase',
      status: 'created',
      versionNo: 1,
      state: 'pendingActivation',
      activated: false,
      unknownUsers: [],
      missingEnv: [],
    });
    expect(
      await harness.testDatabase.connection.collections.get('purchases'),
    ).toEqual(before);

    const flow = await service.flow('purchase');
    expect(flow).toMatchObject({
      importHash: expect.stringMatching(/^[0-9a-f]{64}$/) as unknown,
    });
    expect(String(flow?.currentVersionId)).toBe(result.versionId);
    const settings = harness.testDatabase.connection.repository(
      COLLECTIONS.settings,
    );
    // Not open for starting until an administrator activates it.
    expect(
      await settings.findOne({ filter: { key: 'purchase' } }),
    ).toMatchObject({ enabled: false });
    await expect(service.versionFor('purchase')).resolves.toBeUndefined();
    await service.activate('purchase', result.versionId!);
    expect(
      await settings.findOne({ filter: { key: 'purchase' } }),
    ).toMatchObject({ enabled: true });

    const version = await service.version(result.versionId!);
    // The environment file is not part of the version's files; its people are stored by id.
    expect(Object.keys(version!.files)).not.toContain('env.json');
    expect(version!.env).toEqual({
      start: { users: ['u-lin'] },
      nodes: { fin: { users: ['u-li', 'u-liu'] }, cc: { users: ['u-lin'] } },
    });

    const model = await service.versionFor('purchase');
    expect(model).toMatchObject({
      versionId: result.versionId,
      key: 'purchase',
      documentModel: { type: 'object' },
      start: { draft: true, users: ['u-lin'] },
      settings: {
        withdraw: 'beforeFirstAction',
        onApplicant: 'normal',
      },
    });
    expect(model!.nodes.map((node) => node.key)).toEqual([
      'mgr',
      'g1',
      'fin',
      'office',
      'cc',
    ]);
    expect(model!.places.get('ceo')).toMatchObject({
      parent: { node: 'g1', branch: 'b1' },
      index: 0,
    });
    expect(model!.places.get('fin')?.node).toMatchObject({
      type: 'approve',
      users: ['u-li', 'u-liu'],
    });
    expect(model!.access('start', 'title')).toBe('req');
    expect(model!.access('office', 'note')).toBe('req');
    expect(model!.access('mgr', 'note')).toBe('hide');
    expect([...model!.columnFields('fin')]).toEqual([
      ['title', 'read'],
      ['total', 'read'],
      ['supplier', 'read'],
      ['note', 'edit'],
    ]);
    expect(model!.locales.get('en-US')?.['node.fin']).toBe('Finance');
  });

  it('skips content it imported last, environment files included, and keeps a locked version', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage());
    await expect(
      service.importPackage(approvalPackage()),
    ).resolves.toMatchObject({ status: 'skipped', activated: false });
    // Another environment file is not a change of content.
    await expect(
      service.importPackage(
        approvalPackage({
          'env.json': {
            ...exampleEnv(),
            nodes: { fin: { users: ['zhao.lei'] } },
          },
        }),
      ),
    ).resolves.toMatchObject({ status: 'skipped' });

    const second = await service.importPackage(
      approvalPackage({
        'flow.json': changedFlow((flow) => {
          (flow['settings'] as Record<string, unknown>)['withdraw'] = 'never';
        }),
        'env.json': {
          ...exampleEnv(),
          nodes: { fin: { users: ['zhao.lei'] }, cc: {} },
        },
      }),
    );
    expect(second).toMatchObject({
      status: 'created',
      versionNo: 2,
      activated: false,
    });
    await service.activate('purchase', second.versionId!);
    const current = await service.versionFor('purchase');
    expect(current?.versionId).toBe(second.versionId);
    expect(current?.settings.withdraw).toBe('never');
    // The people set here stay: the file only fills what is empty.
    expect(current?.places.get('fin')?.node).toMatchObject({
      users: ['u-li', 'u-liu'],
    });
    // A document locked to version 1 still runs on version 1.
    const locked = await service.model(first.versionId!);
    expect(locked.settings.withdraw).toBe('beforeFirstAction');
    const version = await service.version(second.versionId!);
    expect(String(version?.parentId)).toBe(first.versionId);
  });

  it('never activates an imported version by itself, whether imported at startup, from the directory or as a package', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage(), startup);
    await service.activate('purchase', first.versionId!);
    const pending = {
      status: 'created',
      activated: false,
      state: 'pendingActivation',
    };
    const imports = [
      () =>
        service.importPackage(
          approvalPackage({ 'note.md': 'deployment two' }),
          startup,
        ),
      () =>
        service.importPackage(
          approvalPackage({ 'note.md': 'deployment three' }),
        ),
      () =>
        service.importPackage(
          approvalPackage({ 'note.md': 'deployment four' }),
          {
            source: 'package',
            origin: { file: 'purchase.zip' },
          },
        ),
      () =>
        service.importPackage(
          approvalPackage({ 'note.md': 'deployment five' }),
          {
            origin: { cli: 'push' },
          },
        ),
    ];
    for (const imported of imports) {
      await expect(imported()).resolves.toMatchObject(pending);
      expect((await service.versionFor('purchase'))?.versionId).toBe(
        first.versionId,
      );
    }
  });

  it('keeps a version that misses required people pending, and activates it once they are there', async () => {
    const service = definitions();
    const result = await service.importPackage(
      approvalPackage({
        'env.json': {
          start: { users: ['lin.xiao'] },
          nodes: { fin: { users: ['nobody'] }, cc: { users: ['lin.xiao'] } },
        },
      }),
    );
    expect(result).toMatchObject({
      status: 'created',
      state: 'pendingActivation',
      activated: false,
      unknownUsers: [{ node: 'fin', username: 'nobody' }],
      missingEnv: [{ node: 'fin', field: 'users' }],
    });
    await expect(service.versionFor('purchase')).resolves.toBeUndefined();
    const error = await service.activate('purchase', result.versionId!).then(
      () => undefined,
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApprovalFlowsError);
    expect(error).toMatchObject({
      code: 'ENV_MISSING',
      details: { missing: [{ nodeKey: 'fin', field: 'users' }] },
    });
  });

  it('waits for an administrator to activate an import, and refuses an invalid package without writing anything', async () => {
    const service = definitions();
    const result = await service.importPackage(approvalPackage());
    expect(result).toMatchObject({
      status: 'created',
      state: 'pendingActivation',
      activated: false,
    });
    await service.activate('purchase', result.versionId!);
    expect((await service.versionFor('purchase'))?.versionId).toBe(
      result.versionId,
    );
    expect((await service.version(result.versionId!))?.state).toBe('ready');
    expect(
      await harness.testDatabase.connection
        .repository(COLLECTIONS.settings)
        .findOne({ filter: { key: 'purchase' } }),
    ).toMatchObject({ enabled: true, revision: 1 });

    const invalid = await service.importPackage(
      approvalPackage({ 'flow.json': '{' }, 'broken'),
    );
    expect(invalid.status).toBe('invalid');
    expect(invalid.problems.some((problem) => problem.level === 'error')).toBe(
      true,
    );
    await expect(service.flow('broken')).resolves.toBeUndefined();
    await expect(service.activate('purchase', '999999')).rejects.toMatchObject({
      code: 'VERSION_NOT_FOUND',
    });
  });

  it('keeps an online copy live and does not recreate a discarded deployment', async () => {
    const service = definitions();
    const original = approvalPackage();
    const first = await service.importPackage(original, startup);
    const version = (await service.version(first.versionId!))!;
    const copy = await harness.testDatabase.connection.transaction((tx) =>
      service.insertVersion(tx, {
        ...version,
        files: { ...version.files, 'note.md': 'Online' },
        source: 'copy',
        parentId: version.id,
        state: 'pendingActivation',
      }),
    );
    await service.activate('purchase', copy.id);
    await expect(
      service.importPackage(original, startup),
    ).resolves.toMatchObject({ status: 'skipped' });
    const next = approvalPackage({ 'note.md': 'New delivery' });
    const pending = await service.importPackage(next, startup);
    expect(pending).toMatchObject({ versionNo: 3, state: 'pendingActivation' });
    await harness.testDatabase.connection
      .repository(COLLECTIONS.versions)
      .deleteMany({ filter: { id: pending.versionId! } });
    await expect(service.importPackage(next, startup)).resolves.toMatchObject({
      status: 'skipped',
    });
    expect((await service.versionFor('purchase'))?.versionId).toBe(
      String(copy.id),
    );
    // An explicit import can still restore the discarded candidate.
    await expect(
      service.importPackage(next, { authorId: 'admin' }),
    ).resolves.toMatchObject({ status: 'created', versionNo: 4 });
  });

  it('keeps a manually selected ZIP across repeated starts', async () => {
    const service = definitions();
    const original = approvalPackage();
    const first = await service.importPackage(original, startup);
    if (!first.activated) await service.activate('purchase', first.versionId!);
    const zip = approvalPackage({ 'note.md': 'Selected manually' });
    const upload = { source: 'package', activate: false } as const;
    const candidate = await service.importPackage(zip, upload);
    expect(candidate).toMatchObject({ versionNo: 2, activated: false });
    await service.activate('purchase', candidate.versionId!);
    // Reimporting the live ZIP must not rewrite the startup fingerprint either.
    await service.importPackage(zip, upload);
    for (let i = 0; i < 2; i++) {
      const restarted = definitions();
      await expect(
        restarted.importPackage(original, startup),
      ).resolves.toMatchObject({
        status: 'skipped',
        skipReason: 'unchangedDelivery',
        activated: false,
      });
      expect((await restarted.versionFor('purchase'))?.versionId).toBe(
        candidate.versionId,
      );
    }
    expect((await service.flow('purchase'))?.lastVersionNo).toBe(2);
    const history = harness.testDatabase.connection.repository(
      COLLECTIONS.deliveries,
    );
    expect(
      await history.count({
        filter: { key: 'purchase', channel: 'startup' },
      }),
    ).toBe(2);
    expect(
      await history.count({ filter: { key: 'purchase', channel: 'zip' } }),
    ).toBe(2);
  });

  it('protects a rollback even when the next delivery changes', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage(), startup);
    await service.activate('purchase', first.versionId!);
    const next = approvalPackage({ 'note.md': 'Second' });
    const second = await service.importPackage(next, startup);
    await service.activate('purchase', second.versionId!);
    const changed = approvalPackage({
      'note.md': 'Second',
      'env.json': { nodes: { fin: { users: ['zhao.lei'] } } },
    });
    await expect(
      service.importPackage(changed, startup),
    ).resolves.toMatchObject({ status: 'skipped' });
    await service.activate('purchase', first.versionId!);
    await expect(
      service.importPackage(changed, startup),
    ).resolves.toMatchObject({ status: 'skipped' });
    expect((await service.versionFor('purchase'))?.versionId).toBe(
      first.versionId,
    );
    await expect(service.importPackage(next, startup)).resolves.toMatchObject({
      versionNo: 3,
      activated: false,
      state: 'pendingActivation',
    });
    expect((await service.versionFor('purchase'))?.versionId).toBe(
      first.versionId,
    );
  });

  it('records an online version returned to Git even when the delivery makes no version', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage(), startup);
    const online = approvalPackage({ 'note.md': 'Online' });
    await service.importPackage(online, { source: 'package', activate: true });
    await expect(service.importPackage(online, startup)).resolves.toMatchObject(
      { status: 'skipped' },
    );
    await service.activate('purchase', first.versionId!);
    await expect(service.importPackage(online, startup)).resolves.toMatchObject(
      { status: 'skipped' },
    );
    expect((await service.versionFor('purchase'))?.versionId).toBe(
      first.versionId,
    );
  });

  const namedManager = changedFlow((flow) => {
    flow.nodes[0].assignee = { type: 'env' };
  });

  it('honors discarded personnel deliveries', async () => {
    const type = 'users';
    const service = definitions();
    const flow = changedFlow((f) => {
      f.nodes[0].assignee = { type: 'env' };
    });
    const delivery = (person?: 'first' | 'second') =>
      approvalPackage({
        'flow.json': flow,
        'env.json': {
          start: { users: ['lin.xiao'] },
          nodes: {
            fin: { users: ['li.min'] },
            cc: { users: ['lin.xiao'] },
            ...(person
              ? {
                  mgr: {
                    users: [person === 'first' ? 'li.min' : 'liu.zong'],
                  },
                }
              : {}),
          },
        },
      });
    const first = await service.importPackage(delivery(), startup);
    expect(first).toMatchObject({
      versionNo: 1,
      missingEnv: [{ node: 'mgr', field: type }],
    });
    const filled = await service.importPackage(delivery('first'), startup);
    expect(filled).toMatchObject({
      versionNo: 2,
      activated: false,
      missingEnv: [],
    });
    const versions = harness.testDatabase.connection.repository(
      COLLECTIONS.versions,
    );
    await versions.deleteMany({ filter: { id: filled.versionId! } });
    const before = await service.flow('purchase');
    await expect(
      service.importPackage(delivery('first'), startup),
    ).resolves.toMatchObject({ status: 'skipped', activated: false });
    expect(await service.flow('purchase')).toEqual(before);
    expect(String(before?.currentVersionId)).toBe(first.versionId);
    const explicit = await service.importPackage(delivery('first'));
    expect(explicit).toMatchObject({ versionNo: 3, missingEnv: [] });
    await versions.deleteMany({ filter: { id: explicit.versionId! } });
    await expect(
      service.importPackage(delivery('second'), startup),
    ).resolves.toMatchObject({ versionNo: 4, missingEnv: [] });
  });

  it('ignores stale CC assignments on delivery and only inherits referenced slots', async () => {
    const service = definitions();
    const onlyApplicant = changedFlow((f) => {
      f.nodes.at(-1).to = [{ type: 'applicant' }];
    });
    const original = await service.importPackage(approvalPackage(), startup);
    const cleared = await service.importPackage(
      approvalPackage({
        'flow.json': onlyApplicant,
        'env.json': undefined,
      }),
      { activate: true },
    );
    const returned = await service.importPackage(
      approvalPackage({
        'flow.json': onlyApplicant,
        'env.json': {
          ...exampleEnv(),
        },
      }),
      startup,
    );
    expect(returned).toMatchObject({ status: 'skipped', activated: false });
    expect(
      returned.problems
        .filter((p) => p.code === 'ENV_UNUSED')
        .map((p) => p.path),
    ).toEqual(['/nodes/cc/users']);
    // The kept person takes no part in the version, and gives way to the file once the step reads people again.
    const kept = (await service.version(cleared.versionId!))!;
    expect(kept.env.nodes?.cc).toEqual({ users: ['u-lin'] });
    expect(versionEnv(kept, []).nodes?.cc).toBeUndefined();
    expect(
      (await service.model(original.versionId!)).places.get('cc')?.node,
    ).toMatchObject({ users: ['u-lin'] });
    const restored = await service.importPackage(
      approvalPackage({
        'env.json': { nodes: { cc: { users: ['zhao.lei'] } } },
      }),
      startup,
    );
    expect(restored).toMatchObject({ versionNo: 3, activated: false });
    await service.activate('purchase', restored.versionId!);
    expect(
      (await service.versionFor('purchase'))?.places.get('cc')?.node,
    ).toMatchObject({ users: ['u-zhao'] });
  });

  it('delivers a complete candidate after a missing username becomes available', async () => {
    const service = definitions();
    await service.importPackage(approvalPackage(), startup);
    const missing = approvalPackage({ 'flow.json': namedManager });
    const filled = approvalPackage({
      'flow.json': namedManager,
      'env.json': { nodes: { mgr: { users: ['new.manager'] } } },
    });
    await expect(
      service.importPackage(missing, startup),
    ).resolves.toMatchObject({ versionNo: 2, missingEnv: [{ node: 'mgr' }] });
    await expect(service.importPackage(filled, startup)).resolves.toMatchObject(
      { unknownUsers: [{ username: 'new.manager' }] },
    );
    await harness.testDatabase.connection
      .repository('user')
      .createOne({ values: { id: 'u-new', username: 'new.manager' } });
    const result = await service.importPackage(filled, startup);
    expect(result).toMatchObject({
      status: 'created',
      state: 'pendingActivation',
      missingEnv: [],
    });
    expect(
      (await service.version(result.versionId!))?.env.nodes?.['mgr'],
    ).toEqual({ users: ['u-new'] });
  });

  it('retains people added to a pending candidate in the designer across restarts', async () => {
    const service = definitions();
    await service.importPackage(approvalPackage(), startup);
    const next = approvalPackage({ 'flow.json': namedManager });
    const candidate = await service.importPackage(next, startup);
    const version = (await service.version(candidate.versionId!))!;
    const env = {
      ...version.env,
      nodes: { ...version.env.nodes, mgr: { users: ['u-li'] } },
    };
    await harness.testDatabase.connection
      .repository(COLLECTIONS.versions)
      .updateMany({
        filter: { id: version.id },
        values: { env, envHash: envHash(env) },
      });
    await expect(service.importPackage(next, startup)).resolves.toMatchObject({
      status: 'skipped',
    });
    expect((await service.flow('purchase'))?.lastVersionNo).toBe(2);
    await service.activate('purchase', version.id);
    const newer = approvalPackage({
      'flow.json': namedManager,
      'note.md': 'Next',
    });
    const third = await service.importPackage(newer, startup);
    expect(third).toMatchObject({
      versionNo: 3,
      activated: false,
      state: 'pendingActivation',
    });
    expect(
      (await service.version(third.versionId!))?.env.nodes?.['mgr'],
    ).toEqual({ users: ['u-li'] });
  });

  const appRole = (...roles: string[]) => ({
    type: 'role',
    params: { scope: 'app', roles },
  });
  const storeEnv = (id: string, env: Record<string, unknown>) =>
    harness.testDatabase.connection
      .repository(COLLECTIONS.versions)
      .updateMany({
        filter: { id },
        values: { env, envHash: envHash(env) },
      });

  it('carries the people set here to the next version while their step exists', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage(), startup);
    await service.activate('purchase', first.versionId!);
    const base = (await service.version(first.versionId!))!.env;
    await storeEnv(first.versionId!, {
      start: { ...base.start, initiators: [appRole('member')] },
      nodes: {
        ...base.nodes,
        mgr: { assignee: [appRole('gm')] },
        it: { assignee: [appRole('member')] },
      },
    });
    const next = await service.importPackage(
      approvalPackage({
        'flow.json': changedFlow((f) => {
          f.nodes[0].assignee = appRole('it');
          f.nodes[1].branches.splice(1, 1);
          f.start = { allUsers: true };
        }),
        'permissions.json': {
          fields: {
            title: {
              start: 'req',
              resubmit: 'edit',
              mgr: 'read',
              ceo: 'read',
              fin: 'read',
              office: 'read',
              cc: 'read',
            },
          },
        },
        'env.json': {
          ...exampleEnv(),
          nodes: { mgr: { assignee: [appRole('purchaser')] } },
        },
      }),
      startup,
    );
    expect(next.problems.filter((p) => p.level === 'error')).toEqual([]);
    const env = (await service.version(next.versionId!))!.env;
    expect(env.start).toEqual({
      ...base.start,
      initiators: [appRole('member')],
    });
    expect(env.nodes).toEqual({
      ...base.nodes,
      mgr: { assignee: [appRole('gm')] },
    });
    const model = await service.model(next.versionId!);
    expect(model.start).toMatchObject({ initiators: [appRole('member')] });
    expect(model.start.allUsers).toBeUndefined();
  });

  it('finds the package that is running again after a step it leaves to the environment goes to a role here', async () => {
    const service = definitions();
    const first = await service.importPackage(approvalPackage(), startup);
    await service.activate('purchase', first.versionId!);
    const base = (await service.version(first.versionId!))!.env;
    // Its env.json names users for the step; the replacement set here cleared them.
    expect(base.nodes?.fin?.users).not.toHaveLength(0);
    const env = {
      ...base,
      nodes: { ...base.nodes, fin: { assignee: [appRole('gm')] } },
    };
    await storeEnv(first.versionId!, env);
    expect(await service.importPackage(approvalPackage(), {})).toMatchObject({
      status: 'skipped',
      skipReason: 'sameAsCurrent',
    });
    const next = await service.importPackage(
      approvalPackage({ 'note.md': 'Next' }),
      {},
    );
    expect(next).toMatchObject({ status: 'created', versionNo: 2 });
    expect(next.changes?.reverted ?? []).toEqual([]);
    expect(
      (await service.version(next.versionId!))!.env.nodes?.fin?.assignee,
    ).toEqual([appRole('gm')]);
  });

  it('reads the scopes of older versions without making new ones after the upgrade', async () => {
    const service = definitions();
    const files = {
      'flow.json': changedFlow((f) => {
        f.nodes[0].assignee = [appRole('gm'), { type: 'envScope' }];
      }),
    };
    const first = await service.importPackage(approvalPackage(files), startup);
    const base = (await service.version(first.versionId!))!.env;
    const legacy = { ...base, scopes: { mgr: [appRole('member')] } };
    await storeEnv(first.versionId!, legacy);
    await service.activate('purchase', first.versionId!);
    const people = [appRole('gm'), appRole('member')];
    expect(
      (await service.model(first.versionId!)).places.get('mgr')?.node,
    ).toMatchObject({ assignee: people });
    // The same package again, at startup or by hand, is what is running.
    for (const options of [startup, {}])
      expect(
        await service.importPackage(approvalPackage(files), options),
      ).toMatchObject({ status: 'skipped' });
    // A candidate from before the upgrade is found again, in whichever form its people are stored.
    const changed = approvalPackage({ ...files, 'note.md': 'Next' });
    const candidate = await service.importPackage(changed, {});
    expect(candidate).toMatchObject({ status: 'created', versionNo: 2 });
    expect(candidate.changes?.reverted ?? []).toEqual([]);
    expect((await service.version(candidate.versionId!))!.env).toEqual({
      ...base,
      nodes: { ...base.nodes, mgr: { assignee: people } },
    });
    await storeEnv(candidate.versionId!, legacy);
    expect(await service.importPackage(changed, {})).toMatchObject({
      skipReason: 'matchingCandidate',
      versionNo: 2,
    });
    expect((await service.version(first.versionId!))!.env).toEqual(legacy);
  });

  it('imports a package that names something missing here, and runs it once its people are replaced', async () => {
    const missing = new Set(['d-1']);
    const service = definitions({
      context: {
        ...checkContext,
        userScopes: {
          has: (key) => key !== 'env' && key !== 'applicant',
          list: () =>
            ['role', 'users', 'department.members'].map((key) => ({
              key,
              title: key,
            })) as never,
          validate: (conditions) => conditions.map(() => ({ subject: false })),
          resolve: async (conditions) => {
            const index = conditions.findIndex(({ params }) =>
              (
                params as { departmentIds?: string[] } | undefined
              )?.departmentIds?.some((id) => missing.has(id)),
            );
            if (index >= 0)
              throw new UserScopeError(
                'USER_SCOPE_REFERENCE_NOT_FOUND',
                'The department does not exist.',
                { index, field: 'params.departmentIds.0' },
              );
            return [];
          },
        },
      },
    });
    const department = {
      type: 'department.members',
      params: { departmentIds: ['d-1'] },
    };
    const result = await service.importPackage(
      approvalPackage({
        'flow.json': changedFlow((f) => {
          f.nodes[0].assignee = department;
        }),
      }),
      { activate: true },
    );
    expect(result).toMatchObject({
      status: 'created',
      state: 'pendingActivation',
      activated: false,
    });
    expect(result.problems.filter((p) => p.level === 'error')).toEqual([
      expect.objectContaining({
        code: 'REFERENCE_NOT_FOUND',
        file: 'flow.json',
        path: '/nodes/0/assignee/params/departmentIds/0',
      }),
    ]);
    await expect(
      service.activate('purchase', result.versionId!),
    ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
    const { env } = (await service.version(result.versionId!))!;
    const withManager = (assignee: unknown[]) => ({
      ...env,
      nodes: { ...env.nodes, mgr: { assignee } },
    });
    await storeEnv(result.versionId!, withManager([department]));
    await expect(
      service.activate('purchase', result.versionId!),
    ).rejects.toMatchObject({ code: 'DEFINITION_INVALID' });
    await storeEnv(result.versionId!, withManager([appRole('gm')]));
    await service.activate('purchase', result.versionId!);
    expect((await service.versionFor('purchase'))?.versionNo).toBe(1);
  });
});

describe('compiler', () => {
  it('fills the defaults of flow-json.md and caches a model by version and hashes', async () => {
    const compiler = new FlowCompiler();
    const files = Object.fromEntries(
      [
        ...approvalPackage({
          'flow.json': {
            nodes: [
              {
                key: 'a',
                type: 'approve',
                assignee: { type: 'role', params: { roles: ['gm'] } },
              },
              {
                key: 'h',
                type: 'handle',
                assignee: { type: 'env' },
                actions: { return: false },
              },
            ],
          },
        }).files,
      ].filter(([path]) => path !== 'env.json'),
    );
    const version = {
      id: 7,
      key: 'purchase',
      hash: 'a'.repeat(64),
      envHash: 'b'.repeat(64),
      files,
      env: { nodes: { h: { users: ['u-li'] } } },
    };
    const model = compiler.compile(version);
    expect(compiler.compile({ ...version })).toBe(model);
    expect(model.start).toEqual({ draft: true, initiators: [], users: [] });
    expect(model.settings).toEqual({
      withdraw: 'beforeFirstAction',
      onApplicant: 'normal',
    });
    expect(model.nodes[0]).toMatchObject({
      name: 'node.a',
      mode: 'any',
      users: [],
      actions: {
        approveNeedsComment: false,
        rejectNeedsComment: true,
        reject: true,
        return: ['applicant'],
      },
    });
    expect(model.nodes[1]).toMatchObject({
      mode: 'any',
      users: ['u-li'],
      actions: { doneNeedsComment: false, return: [] },
    });
  });
});
