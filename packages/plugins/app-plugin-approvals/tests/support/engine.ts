// The engine on a real database: the plugin's migrations, a `purchases` business collection, users and roles, an
// approval imported from a flow written for the test, and helpers that act as one person or another.
import type { TestDatabase } from '@nocobase/app-testing/server';

import type { DocumentFields } from '../../server/documents/lifecycle.js';
import { ApprovalViews } from '../../server/documents/views.js';
import { FlowCompiler } from '../../server/compiler/index.js';
import { ApprovalDefinitionsService } from '../../server/definitions/service.js';
import type { ApprovalHookRuntime } from '../../server/code/hook-runtime.js';
import {
  ApprovalEngine,
  type EngineActor,
  type ApprovalNotifier,
  type TaskAction,
  type TaskActionInput,
} from '../../server/engine/engine.js';
import {
  createPeopleDirectory,
  type ApprovalPeopleDirectory,
} from '../../server/engine/people.js';
import type {
  EventRow,
  NodeRunRow,
  RunRow,
  TaskRow,
} from '../../server/engine/rows.js';
import { COLLECTIONS } from '../../shared/names.js';
import { approvalPackage, checkContext } from '../fixtures/approval-package.js';
import { createDatabaseHarness } from './database.js';

export const USERS = {
  lin: 'u-lin',
  mgr: 'u-mgr',
  gm: 'u-gm',
  it: 'u-it',
  li: 'u-li',
  liu: 'u-liu',
  off1: 'u-off1',
  off2: 'u-off2',
  zhao: 'u-zhao',
  admin: 'u-admin',
  gone: 'u-gone',
} as const;

export const USERNAMES: Record<string, string> = {
  [USERS.lin]: 'lin.xiao',
  [USERS.mgr]: 'mgr.wang',
  [USERS.gm]: 'gm.chen',
  [USERS.it]: 'it.sun',
  [USERS.li]: 'li.min',
  [USERS.liu]: 'liu.zong',
  [USERS.off1]: 'office.one',
  [USERS.off2]: 'office.two',
  [USERS.zhao]: 'zhao.lei',
  [USERS.admin]: 'admin',
  [USERS.gone]: 'gone',
};

export const ROLES: Record<string, string[]> = {
  member: [USERS.lin, USERS.zhao],
  purchaser: [],
  'dept-manager': [USERS.mgr],
  gm: [USERS.gm],
  it: [USERS.it],
  office: [USERS.off1, USERS.off2],
};

type Json = Record<string, unknown>;

/** The keys of the nodes that have a column in permissions.json, inside branches too. */
function nodeKeys(nodes: readonly Json[]): string[] {
  return nodes.flatMap((node) => [
    ...(!['approve', 'handle', 'cc'].includes(String(node['type']))
      ? []
      : [node['key'] as string]),
    ...((node['branches'] as Json[] | undefined) ?? []).flatMap((branch) =>
      nodeKeys(branch['nodes'] as Json[]),
    ),
  ]);
}

/** An approval package for `flow`: every field editable when starting, readable on every node. */
export function flowPackage(
  flow: Json,
  env: Json = { start: { users: [] }, nodes: {} },
  key = 'purchase',
) {
  const columns = Object.fromEntries(
    nodeKeys(flow['nodes'] as Json[]).map((nodeKey) => [nodeKey, 'read']),
  );
  const field = { start: 'edit', resubmit: 'edit', ...columns };
  return approvalPackage(
    {
      'flow.json': {
        start: {
          draft: true,
          initiators: [{ type: 'role', params: { roles: ['member'] } }],
        },
        ...flow,
      },
      'env.json': env,
      'permissions.json': {
        fields: { title: field, total: field, supplier: field, note: field },
      },
      'steps/fin.tsx': undefined,
      'steps/start.tsx': undefined,
    },
    key,
  );
}

export const approve = (
  key: string,
  users: Json = { type: 'role', params: { roles: ['dept-manager'] } },
  extra: Json = {},
): Json => ({
  key,
  type: 'approve',
  name: key,
  assignee: users,
  ...extra,
});

export const handle = (
  key: string,
  users: Json = { type: 'role', params: { roles: ['office'] } },
  extra: Json = {},
): Json => ({
  key,
  type: 'handle',
  name: key,
  assignee: users,
  ...extra,
});

export interface EngineHarness {
  readonly testDatabase: TestDatabase;
  readonly engine: ApprovalEngine;
  readonly definitions: ApprovalDefinitionsService;
  readonly views: ApprovalViews;
  readonly people: ApprovalPeopleDirectory;
  /** Imports and enables the approval. */
  install(pkg: ReturnType<typeof flowPackage>): Promise<void>;
  /** A draft purchase started by `as`; returns its document id. */
  draft(values?: Json, as?: string): Promise<string>;
  submit(documentId: string, as?: string): Promise<void>;
  /** The document's row. */
  document(documentId: string): Promise<DocumentFields>;
  /** The open task of `userId` on the record, or throws. */
  taskOf(recordId: string, userId: string, status?: string): Promise<TaskRow>;
  act(
    recordId: string,
    userId: string,
    action: TaskAction,
    input?: Partial<TaskActionInput>,
  ): Promise<void>;
  status(recordId: string): Promise<string>;
  runs(recordId: string): Promise<RunRow[]>;
  tasks(recordId: string): Promise<TaskRow[]>;
  nodeRuns(recordId: string): Promise<NodeRunRow[]>;
  events(
    recordId: string,
  ): Promise<Array<Omit<EventRow, 'data'> & { data: Json }>>;
  /** Pending assignees of the last run, by node. */
  pending(recordId: string): Promise<Record<string, string[]>>;
  destroy(): Promise<void>;
}

let requests = 0;
export const requestId = (): string =>
  `req-${++requests}-${Math.random().toString(36).slice(2)}`;

export async function createEngineHarness(
  options: {
    extensions?: import('../../server/spi.js').ApprovalExtensionRegistry;
    migrations?: typeof import('./database.js').migrationSources;
    clock?: () => Date;
    timeZone?: string;
    notifier?: ApprovalNotifier;
    hookRuntime?: ApprovalHookRuntime;
  } = {},
): Promise<EngineHarness> {
  const holder: { engine?: ApprovalEngine } = {};
  const { testDatabase, runtime } = await createDatabaseHarness({
    migrations: options.migrations,
    clock: options.clock,
    hooks: () => holder.engine?.hooks() ?? {},
  });
  const { builder } = testDatabase.connection;
  await builder.createCollection('user', (table) => {
    table.string('id', { length: 64 }).primary().notNull();
    table.string('username');
    table.string('nickname');
    table.datetimeTz('disabledAt');
    table.datetimeTz('deletedAt');
    table.string('kind').notNull().defaultTo('person');
  });
  const users = testDatabase.connection.repository('user');
  for (const [id, username] of Object.entries(USERNAMES))
    await users.createOne({
      values: {
        id,
        username,
        nickname: username,
        disabledAt: id === USERS.gone ? new Date('2026-01-01T00:00:00Z') : null,
      },
    });

  const database = testDatabase.database;
  const definitions = new ApprovalDefinitionsService({
    database,
    compiler: new FlowCompiler(),
    lock: (_name, work) => work(),
    extensions: options.extensions,
    checkContext: () =>
      Promise.resolve({
        ...checkContext,
        extensions: options.extensions?.checks(),
      }),
    envFile: undefined,
  });
  const people = createPeopleDirectory({
    connection: () => database.connection(),
    roleMembers: (role) => Promise.resolve(ROLES[role] ?? []),
  });
  const engine = new ApprovalEngine({
    extensions: options.extensions,
    database,
    runtime,
    definitions,
    people,
    ...(options.notifier ? { notifier: () => options.notifier } : {}),
    ...(options.clock ? { clock: options.clock } : {}),
    ...(options.timeZone ? { timeZone: options.timeZone } : {}),
    ...(options.hookRuntime ? { hookRuntime: options.hookRuntime } : {}),
  });
  holder.engine = engine;
  const connection = () => database.connection();

  const runs = async (documentId: string) => [
    ...(await connection()
      .repository<RunRow>(COLLECTIONS.runs)
      .findMany({
        filter: { documentId },
        sort: (s) => s.field('seq').asc(),
      })),
  ];
  const lastRun = async (recordId: string) => {
    const all = await runs(recordId);
    return all[all.length - 1];
  };
  const tasks = async (recordId: string) => {
    const run = await lastRun(recordId);
    if (!run) return [];
    const rows = [
      ...(await connection()
        .repository<TaskRow>(COLLECTIONS.tasks)
        .findMany({
          filter: { runId: run.id },
          sort: (s) => s.field('id').asc(),
        })),
    ];
    return options.extensions?.seats?.hydrate(connection(), rows) ?? rows;
  };
  const harness: EngineHarness = {
    testDatabase,
    engine,
    views: new ApprovalViews({
      extensions: engine.kernel.options.extensions,
      database,
      engine,
      definitions,
    }),
    definitions,
    people,
    async install(pkg) {
      const result = await definitions.importPackage(pkg, { activate: true });
      if (result.status !== 'created' || !result.activated)
        throw new Error(
          `The test package did not import: ${JSON.stringify(result.problems)}`,
        );
      await connection()
        .repository(COLLECTIONS.settings)
        .updateMany({ filter: { key: pkg.key }, values: { enabled: true } });
    },
    async draft(values = {}, as = USERS.lin) {
      const { documentId } = await engine.start({
        key: 'purchase',
        actor: { id: as },
        requestId: requestId(),
        submit: false,
        values: { title: 'Laptops', total: 5000, supplier: 'Acme', ...values },
      });
      return documentId;
    },
    async submit(documentId, as = USERS.lin) {
      await engine.submit({
        documentId,
        actor: { id: as },
        requestId: requestId(),
      });
    },
    async document(documentId) {
      const row = await connection()
        .repository<DocumentFields>(COLLECTIONS.documents)
        .findOne({ filter: { id: documentId } });
      if (!row) throw new Error(`There is no document ${documentId}.`);
      return row;
    },
    async taskOf(recordId, userId, status = 'pending') {
      const task = (await tasks(recordId)).find(
        (row) => row.assigneeId === userId && row.status === status,
      );
      if (!task)
        throw new Error(`${userId} has no ${status} task on ${recordId}.`);
      return task;
    },
    async act(recordId, userId, action, input = {}) {
      const task = await harness.taskOf(
        recordId,
        userId,
        action === 'markRead' ? 'unread' : 'pending',
      );
      const actor: EngineActor = { id: userId };
      await engine.act(String(task.id), action, actor, {
        requestId: requestId(),
        revision: (await lastRun(recordId))?.revision ?? 0,
        ...input,
      });
    },
    async status(documentId) {
      return (await harness.document(documentId)).status;
    },
    runs,
    tasks,
    async nodeRuns(recordId) {
      const run = await lastRun(recordId);
      return [
        ...(await connection()
          .repository<NodeRunRow>(COLLECTIONS.nodeRuns)
          .findMany({
            filter: { runId: run!.id },
            sort: (s) => s.field('id').asc(),
          })),
      ];
    },
    async events(recordId) {
      const all: EventRow[] = [];
      for (const run of await runs(recordId))
        all.push(
          ...(await connection()
            .repository<EventRow>(COLLECTIONS.events)
            .findMany({
              filter: { runId: run.id },
              sort: (s) => s.field('id').asc(),
            })),
        );
      return all.map((event) => ({
        ...event,
        data: JSON.parse(event.data) as Json,
      }));
    },
    async pending(recordId) {
      const result: Record<string, string[]> = {};
      for (const task of await tasks(recordId))
        if (task.status === 'pending' && task.assigneeId)
          (result[task.nodeKey] ??= []).push(task.assigneeId);
      return result;
    },
    destroy: () => testDatabase.destroy(),
  };
  return harness;
}
