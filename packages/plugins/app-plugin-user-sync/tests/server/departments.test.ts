/** Syncs with departments, against the department plugin itself. */
import { randomUUID } from 'node:crypto';

import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import {
  departmentExtensionsToken,
  type DirectoryDraft,
} from '@nocobase/app-plugin-department/server/tokens';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  userSyncSourceTypesToken,
  type UserSyncSnapshot,
  type UserSyncUser,
} from '../../server/index.js';
import { onCheckpoint, type Checkpoint } from '../../server/sync/checkpoint.js';
import type { SourceDetail } from '../../shared/contracts.js';
import type {
  DepartmentChoiceInput,
  ReviewDepartment,
  RunItem,
  RunView,
} from '../../shared/runs.js';
import {
  directory,
  directoryAnswer,
  memoryStore,
  userSyncServer,
} from './app.js';

interface Answer {
  readonly status: number;
  readonly body: any;
}
const store = memoryStore();
let testApp: TestApp;
let admin: Awaited<ReturnType<typeof signIn>>;

const call = async (
  method: string,
  path: string,
  json?: unknown,
): Promise<Answer> => {
  const response = await admin.fetch(path, {
    method,
    headers: {
      origin: 'http://localhost',
      ...(json === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(json === undefined ? {} : { body: JSON.stringify(json) }),
  });
  const body = await response.text();
  return { status: response.status, body: body ? JSON.parse(body) : undefined };
};
const send = (method: string, path: string, json?: unknown) =>
  call(method, `/userSync${path}`, json);

/** What a directory holds: departments as `id: [name, parentId]`, and people with the department they are in. */
interface Holds {
  readonly units?: Readonly<Record<string, readonly [string, string?]>>;
  readonly people?: Readonly<Record<string, string | null | undefined>>;
  /** Names of people, where they are not made from the ID. */
  readonly names?: Readonly<Record<string, string>>;
  readonly issues?: UserSyncSnapshot['issues'];
}
const titled = (id: string) => `${id[0].toUpperCase()}${id.slice(1)}`;
/** By base DN, so that two sources can read two directories. */
const holds: Record<string, Holds> = {};
const answer = ({
  units = {},
  people = {},
  names = {},
  issues = [],
}: Holds) => ({
  users: Object.entries(people).map(([id, department]): UserSyncUser => ({
    id,
    name: names[id] ?? titled(id),
    username: id,
    email: `${id}@example.com`,
    ...(department === undefined
      ? {}
      : department === null
        ? { departments: [] }
        : {
            departments: [{ id: department }],
            primaryDepartmentId: department,
          }),
  })),
  departments: Object.entries(units).map(([id, [name, parentId]]) => ({
    id,
    name,
    parentId: parentId ?? null,
    path: sourcePath(units, id),
  })),
  issues,
});
/** Where the directory has a department, the way LDAP names it. */
const sourcePath = (units: NonNullable<Holds['units']>, id: string): string => {
  const [name, parentId] = units[id];
  return `OU=${name},${parentId ? sourcePath(units, parentId) : 'DC=corp'}`;
};

const PLACE = {
  enabled: true,
  parentId: null as string | null,
  createDepartment: false,
  departmentName: null as string | null,
};
const ON = {
  enabled: true,
  linkByUsername: true,
  linkByEmail: true,
  createAccounts: true,
};
const addSource = async (
  name: string,
  departments: Partial<typeof PLACE> = {},
  change: object = {},
): Promise<SourceDetail> => {
  const { status, body } = await send('POST', '/sources', {
    name,
    sourceType: 'directory',
    connectionMode: 'authenticator',
    authenticator: name === 'Plant' ? 'spare' : 'corp',
    options: { baseDn: `dc=${name}` },
    users: ON,
    departments: { ...PLACE, ...departments },
    ...change,
  });
  expect({ status, body }).toMatchObject({ status: 201 });
  return body.data;
};
const update = async (id: string, change: object) => {
  const { version } = (await send('GET', `/sources/${id}`)).body.data;
  const answered = await send('PATCH', `/sources/${id}`, {
    version,
    ...change,
  });
  expect(answered).toMatchObject({ status: 200 });
};
const placed = (id: string, departments: Partial<typeof PLACE>) =>
  update(id, { departments: { ...PLACE, ...departments } });

const get = async (id: string): Promise<RunView> =>
  (await send('GET', `/runs/${id}`)).body.data;
const start = async ({ id }: { id: string }): Promise<string> => {
  const { status, body } = await send('POST', `/sources/${id}/startSync`);
  expect({ status, body }).toMatchObject({ status: 202 });
  return body.data.runId;
};
const until = (id: string, done: (run: RunView) => boolean): Promise<RunView> =>
  vi.waitFor(
    async () => {
      const run = await get(id);
      if (!done(run)) throw new Error(`Not yet: ${JSON.stringify(run)}`);
      return run;
    },
    { timeout: 20_000, interval: 10 },
  );
/** Waits for the source to be read, and for a sync without anything to write to end. */
const read = (source: { id: string }): Promise<RunView> =>
  start(source).then((id) =>
    until(
      id,
      (run) =>
        run.phase !== 'reading' &&
        (run.phase !== 'ready' ||
          run.hasWrites ||
          run.reviewCount + run.departmentReviewCount > 0),
    ),
  );
const review = async (id: string) =>
  (await send('GET', `/runs/${id}/review`)).body.data as {
    departments: ReviewDepartment[];
    levels: string[][];
    users: { position: number }[];
  };
type Choose = (
  departments: readonly ReviewDepartment[],
) => readonly DepartmentChoiceInput[];
const renameAll: Choose = (departments) =>
  departments.map(({ position, suggestedName }) => ({
    item: position,
    action: 'rename',
    newName: suggestedName,
  }));
const all =
  (action: DepartmentChoiceInput['action']): Choose =>
  (departments) =>
    departments.map(({ position }) => ({ item: position, action }));
const preview = async (id: string, choose: Choose = () => []) => {
  const { departments, users } = await review(id);
  const { status, body } = await send('POST', `/runs/${id}/preview`, {
    departments: choose(departments),
    users: users.map(({ position }) => ({ item: position, action: 'link' })),
  });
  expect({ status, body }).toMatchObject({ status: 200 });
  return body.data as { planVersion: string; hasWrites: boolean };
};
const itemsOf = async (
  id: string,
  kind: RunItem['kind'],
  planVersion?: string,
): Promise<Record<string, RunItem>> => {
  const { body } = await send(
    'GET',
    `/runs/${id}/items?pageSize=100&kind=${kind}${planVersion ? `&planVersion=${planVersion}` : ''}`,
  );
  return Object.fromEntries(
    body.data.map((item: RunItem) => [item.externalId, item]),
  );
};
interface Synced extends RunView {
  readonly users: Record<string, RunItem>;
  readonly units: Record<string, RunItem>;
}
const confirm = async (id: string, planVersion: string): Promise<Synced> => {
  const { status } = await send('POST', `/runs/${id}/confirm`, { planVersion });
  expect([200, 202]).toContain(status);
  return outcome(await until(id, (run) => run.status === 'finished'));
};
const outcome = async (run: RunView): Promise<Synced> => ({
  ...run,
  users: await itemsOf(run.id, 'user'),
  units: await itemsOf(run.id, 'department'),
});
/** A whole sync. Users that match an account are linked. */
const sync = async (
  source: { id: string },
  choose?: Choose,
): Promise<Synced> => {
  const run = await read(source);
  if (run.status === 'finished') return outcome(run);
  expect(run).toMatchObject({ status: 'draft', phase: 'ready' });
  return confirm(run.id, (await preview(run.id, choose)).planVersion);
};

interface UnitRow {
  readonly id: string;
  readonly name: string;
  readonly parentId: string | null;
}
const select = <T>(table: string, where: Record<string, unknown> = {}) => {
  let query = testApp.connection.query.selectFrom(table).selectAll();
  for (const [field, value] of Object.entries(where))
    query =
      value === null
        ? query.where(field, 'is', null)
        : query.where(field, '=', value as string);
  return query.execute<T>();
};
/** Every department with those above it, and its ID. */
const units = async (): Promise<Record<string, string>> => {
  const rows = await select<UnitRow>('departments', { deletedAt: null });
  const path = (id: string | null): string => {
    const row = rows.find((other) => other.id === id);
    return row ? `${path(row.parentId)}/${row.name}` : '';
  };
  return Object.fromEntries(rows.map(({ id }) => [path(id).slice(1), id]));
};
const userId = async (username: string): Promise<string> =>
  (await select<{ id: string }>('user', { username }))[0].id;
interface MembershipRow {
  readonly id: string;
  readonly departmentId: string;
  readonly isPrimary: boolean | number;
}
const membershipRows = async (username: string) =>
  select<MembershipRow>('departmentAssignments', {
    userId: await userId(username),
    endedAt: null,
  });
/** The departments of a person; the primary one is marked. */
const departmentsOf = async (username: string): Promise<string[]> => {
  const paths = Object.fromEntries(
    Object.entries(await units()).map(([path, id]) => [id, path]),
  );
  return (await membershipRows(username))
    .map(
      ({ departmentId, isPrimary }) =>
        `${isPrimary ? '*' : ''}${paths[departmentId]}`,
    )
    .sort();
};
const linkOf = async (source: { id: string }, externalId: string) =>
  (
    await select<{
      assignmentIds: string[];
      primaryDepartmentId: string | null;
      ownedUserId: string | null;
      sourceState: string;
    }>('userSyncUsers', { sourceId: source.id, externalId })
  )[0];
/** Which department is which one of the source, with where the source has it. */
const bindingsOf = async (source: { id: string }) =>
  Object.fromEntries(
    (
      await select<{
        id: string;
        externalId: string;
        departmentId: string;
        path: string | null;
      }>('userSyncDepartments', { sourceId: source.id, kind: 'source' })
    ).map(({ externalId, id, departmentId, path }) => [
      externalId,
      { id, departmentId, path },
    ]),
  );
/** The two tables of the department plugin, row by row. */
const directoryRows = async () => ({
  departments: (await select<UnitRow>('departments')).sort(byId),
  assignments: (await select<MembershipRow>('departmentAssignments')).sort(
    byId,
  ),
});
const byId = (left: { id: string }, right: { id: string }) =>
  left.id < right.id ? -1 : 1;

const addUnit = async (name: string, parentId: string | null = null) => {
  const { status, body } = await call('POST', '/departments', {
    name,
    parentId,
  });
  expect({ status, body }).toMatchObject({ status: 201 });
  return body.data.id as string;
};
/** Deletes a department the way its page does; nobody is in it. */
const removeUnit = async (id: string) => {
  const { memberCount: count, membersVersion } = (
    await call('GET', `/departments/${id}`)
  ).body.data;
  const answered = await call('POST', `/departments/${id}/remove`, {
    members: { groups: [], expected: { count, version: membersVersion } },
    records: { mode: 'archive' },
  });
  expect(answered).toMatchObject({ status: 204 });
};
type Rows = readonly {
  readonly departmentId: string;
  readonly isPrimary: boolean;
  readonly isLeader?: boolean;
}[];
/** What an administrator does on the page of the department plugin. */
const byHand = (change: (draft: DirectoryDraft) => void) =>
  testApp.application.container
    .resolve(departmentExtensionsToken)
    .mutate('admin', (draft) => {
      change(draft);
      return Promise.resolve();
    });
const assign = async (username: string, rows: Rows) => {
  const id = await userId(username);
  await byHand((draft) =>
    draft.assignments.set(id, [
      ...rows.map(({ departmentId, isPrimary, isLeader = false }) => ({
        departmentId,
        isPrimary,
        isLeader,
        jobTitleId: null,
      })),
    ]),
  );
};
const move = (id: string, parentId: string | null, name?: string) =>
  byHand((draft) => {
    const unit = draft.departments.get(id)!;
    draft.departments.set(id, {
      ...unit,
      ancestorIds: parentId ? [parentId] : [],
      ...(name ? { name } : {}),
    });
  });
const codes = (item: RunItem | undefined) =>
  (item?.notes ?? []).map(({ code }) => code);

const release: (() => void)[] = [];
const atCheckpoint = (name: Checkpoint, act: () => Promise<void> | void) => {
  let done = false;
  release.push(
    onCheckpoint(async (checkpoint) => {
      if (checkpoint !== name || done) return;
      done = true;
      await act();
    }),
  );
};

beforeAll(async () => {
  testApp = await createTestApp({
    createServer: userSyncServer(store),
    config: {
      app: { publicOrigin: 'http://localhost' },
      auth: { secret: randomUUID() },
    },
  });
  testApp.application.container
    .resolve(userSyncSourceTypesToken)
    .register(directory);
  directoryAnswer.read = (_, { options, includeUsers, includeDepartments }) => {
    const found = answer(holds[String(options.baseDn).slice(3)] ?? {});
    return Promise.resolve({
      issues: found.issues,
      ...(includeUsers
        ? {
            users: found.users.map(
              ({ departments, primaryDepartmentId, ...user }) =>
                includeDepartments && departments
                  ? {
                      ...user,
                      departments,
                      ...(primaryDepartmentId ? { primaryDepartmentId } : {}),
                    }
                  : user,
            ),
          }
        : {}),
      ...(includeDepartments ? { departments: found.departments } : {}),
    });
  };
  admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
}, 180_000);
afterAll(() => testApp?.close());

beforeEach(async () => {
  const { revision, entries } = await store.read();
  await store.write(
    [
      ...Object.keys(entries).map((path) => ({ op: 'unset' as const, path })),
      ...['corp', 'spare'].flatMap((name) =>
        Object.entries({
          type: 'corp',
          label: name,
          baseDn: 'dc=corp',
          idAttribute: 'objectGUID',
        }).map(([field, value]) => ({
          op: 'set' as const,
          path: `auth.authenticators.${name}.${field}`,
          value,
        })),
      ),
    ],
    { expectedRevision: revision },
  );
  await testApp.application.config.reload();
  const { query } = testApp.connection;
  for (const table of [
    'userSyncRunItems',
    'userSyncDecisions',
    'userSyncRuns',
    'userSyncUsers',
    'userSyncDepartments',
    'departmentAssignments',
    'departmentScopeEntries',
  ])
    await query.deleteFrom(table).allowAllRows().execute();
  await query
    .updateTable('user')
    .set({ departmentId: null })
    .allowAllRows()
    .execute();
  await query
    .updateTable('departments')
    .set({ parentId: null })
    .allowAllRows()
    .execute();
  await query.deleteFrom('departments').allowAllRows().execute();
  // The people of earlier tests, and nobody who signs in.
  const people = (await select<{ id: string; email: string }>('user')).filter(
    ({ email }) => email.endsWith('@example.com'),
  );
  for (const { id } of people) {
    await query.deleteFrom('account').where('userId', '=', id).execute();
    await query.deleteFrom('user').where('id', '=', id).execute();
  }
  for (const key of Object.keys(holds)) delete holds[key];
});
afterEach(() => {
  for (const undo of release.splice(0)) undo();
});

describe('departments of a source', () => {
  it('are created with who belongs to them, and need nothing the second time', async () => {
    holds.AD = {
      units: { rd: ['R&D'], web: ['Web', 'rd'], ab: ['A/B'] },
      people: { ada: 'web', grace: 'rd', linus: null },
    };
    const source = await addSource('AD');
    const run = await read(source);
    expect(run).toMatchObject({
      usersRead: 3,
      departmentsRead: 3,
      departmentReviewCount: 0,
    });
    const { planVersion } = await preview(run.id);
    expect(await itemsOf(run.id, 'department', planVersion)).toMatchObject({
      web: { result: 'create', path: ['R&D'], departmentWritten: false },
      ab: { name: 'A／B', notes: [{ code: 'DEPARTMENT_NAME_CONVERTED' }] },
    });
    const written = await confirm(run.id, planVersion);
    expect(written).toMatchObject({
      result: 'success',
      counts: { created: 6, errors: 0 },
      units: { web: { departmentWritten: true, path: ['R&D'] } },
      users: {
        ada: {
          accountWritten: true,
          departmentWritten: true,
          changes: [
            { field: 'primaryDepartment', from: null, to: 'R&D / Web' },
          ],
        },
        linus: { departmentWritten: false, changes: [] },
      },
    });
    const now = await units();
    expect(Object.keys(now).sort()).toEqual(['A／B', 'R&D', 'R&D/Web']);
    expect(await departmentsOf('ada')).toEqual(['*R&D/Web']);
    expect(await departmentsOf('linus')).toEqual([]);
    const [membership] = await membershipRows('ada');
    expect(await linkOf(source, 'ada')).toMatchObject({
      assignmentIds: [membership.id],
      primaryDepartmentId: now['R&D/Web'],
    });
    expect(
      (
        await select<{ externalId: string; departmentId: string }>(
          'userSyncDepartments',
          { sourceId: source.id, kind: 'source' },
        )
      ).find(({ externalId }) => externalId === 'web')!.departmentId,
    ).toBe(now['R&D/Web']);

    const before = await directoryRows();
    expect(await sync(source)).toMatchObject({
      result: 'success',
      users: {},
      units: {},
    });
    expect(await directoryRows()).toEqual(before);
  });

  it('are synced without users, and users without them', async () => {
    holds.AD = { units: { rd: ['R&D'] }, people: { ada: 'rd' } };
    const source = await addSource(
      'AD',
      {},
      { users: { ...ON, enabled: false } },
    );
    expect(await sync(source)).toMatchObject({
      result: 'success',
      usersRead: null,
      departmentsRead: 1,
      complete: true,
      counts: { created: 1 },
      users: {},
    });
    expect(await select('user', { username: 'ada' })).toEqual([]);

    // Turned on later: the user gets the department that is there already.
    await update(source.id, { users: ON });
    await sync(source);
    expect(await departmentsOf('ada')).toEqual(['*R&D']);

    await placed(source.id, { enabled: false });
    holds.AD = { units: {}, people: { ada: null, grace: null } };
    const before = await directoryRows();
    expect(await sync(source)).toMatchObject({
      departmentsRead: null,
      counts: { created: 1 },
    });
    expect(await directoryRows()).toEqual(before);
  });

  it('are kept, with everything else, when the source is deleted and added again', async () => {
    holds.AD = {
      units: { rd: ['R&D'], web: ['Web', 'rd'] },
      people: { ada: 'web' },
    };
    const first = await addSource('AD');
    const { id } = await sync(first);
    const before = await directoryRows();
    expect((await send('DELETE', `/sources/${first.id}`)).status).toBe(204);
    expect(await directoryRows()).toEqual(before);
    expect(await select('userSyncDepartments', { sourceId: first.id })).toEqual(
      [],
    );
    expect(await get(id)).toMatchObject({ result: 'success' });

    const second = await addSource('AD');
    const run = await sync(second, renameAll);
    // The account is found again, and no longer belongs to a synced department only.
    expect(run.users.ada).toMatchObject({ result: 'update' });
    expect(await select('user', { username: 'ada' })).toHaveLength(1);
    expect(Object.keys(await units()).sort()).toEqual([
      'R&D',
      'R&D (old)',
      'R&D (old)/Web',
      'R&D/Web',
    ]);
    expect(await departmentsOf('ada')).toEqual(['*R&D/Web', 'R&D (old)/Web']);
    // By the names they have now, not the one both had.
    expect(run.users.ada).toMatchObject({
      changes: [
        {
          field: 'primaryDepartment',
          from: 'R&D (old) / Web',
          to: 'R&D / Web',
        },
      ],
      notes: expect.arrayContaining([
        {
          code: 'MEMBERSHIP_KEPT',
          params: { departments: 'R&D (old) / Web' },
        },
      ]),
    });
  });

  it('swap their names, are renamed and moved, and keep who they are', async () => {
    holds.AD = {
      units: { a: ['One'], b: ['Two'], c: ['Three', 'a'] },
      people: { ada: 'c' },
    };
    const source = await addSource('AD');
    await sync(source);
    const before = await units();
    holds.AD = {
      ...holds.AD,
      units: { a: ['Two'], b: ['One'], c: ['Third', 'b'] },
    };
    expect(await sync(source)).toMatchObject({
      result: 'success',
      counts: { updated: 3 },
      units: {
        c: {
          changes: [
            { field: 'name', from: 'Three', to: 'Third' },
            { field: 'parent', from: 'One', to: 'One' },
          ],
        },
      },
    });
    expect(await units()).toEqual({
      Two: before.One,
      One: before.Two,
      'One/Third': before['One/Three'],
    });
  });

  it('keep where the source has them, also below one that was renamed or moved', async () => {
    holds.AD = {
      units: {
        rd: ['R&D'],
        web: ['Web', 'rd'],
        ui: ['UI', 'web'],
        ops: ['Ops'],
      },
      people: { ada: 'ui' },
    };
    const source = await addSource('AD');
    await sync(source);
    const first = await bindingsOf(source);
    const { assignments } = await directoryRows();
    expect(first).toMatchObject({
      web: { path: 'OU=Web,OU=R&D,DC=corp' },
      ui: { path: 'OU=UI,OU=Web,OU=R&D,DC=corp' },
    });

    holds.AD = {
      ...holds.AD,
      units: { ...holds.AD.units, web: ['Portal', 'rd'] },
    };
    expect(await sync(source)).toMatchObject({
      result: 'success',
      counts: { updated: 1 },
    });
    expect(await bindingsOf(source)).toEqual({
      ...first,
      web: { ...first.web, path: 'OU=Portal,OU=R&D,DC=corp' },
      ui: { ...first.ui, path: 'OU=UI,OU=Portal,OU=R&D,DC=corp' },
    });

    holds.AD = {
      ...holds.AD,
      units: { ...holds.AD.units, web: ['Portal', 'ops'] },
    };
    expect(await sync(source)).toMatchObject({
      result: 'success',
      counts: { updated: 1 },
    });
    expect(await bindingsOf(source)).toEqual({
      ...first,
      web: { ...first.web, path: 'OU=Portal,OU=Ops,DC=corp' },
      ui: { ...first.ui, path: 'OU=UI,OU=Portal,OU=Ops,DC=corp' },
    });
    expect(await units()).toEqual({
      'R&D': first.rd.departmentId,
      Ops: first.ops.departmentId,
      'Ops/Portal': first.web.departmentId,
      'Ops/Portal/UI': first.ui.departmentId,
    });
    expect((await directoryRows()).assignments).toEqual(assignments);
  });

  it('keep where the source has them when nothing else is to be written, and only when it changed', async () => {
    holds.AD = { units: { rd: ['R&D'], web: ['Web', 'rd'] } };
    const source = await addSource('AD');
    await sync(source);
    const first = await bindingsOf(source);
    // Somebody was faster than the sync, so the department has its new name already.
    await move(first.rd.departmentId, null, 'Research');
    holds.AD = { units: { rd: ['Research'], web: ['Web', 'rd'] } };
    const unchanged = { result: 'success', units: {} };
    expect(await sync(source)).toMatchObject(unchanged);
    const second = {
      rd: { ...first.rd, path: 'OU=Research,DC=corp' },
      web: { ...first.web, path: 'OU=Web,OU=Research,DC=corp' },
    };
    expect(await bindingsOf(source)).toEqual(second);

    const statements: string[] = [];
    const client = await testApp.connection.client<{
      on(event: 'query', listener: typeof observe): void;
      removeListener(event: 'query', listener: typeof observe): void;
    }>();
    const observe = ({ sql }: { sql: string }): void => {
      statements.push(sql);
    };
    client.on('query', observe);
    try {
      expect(await sync(source)).toMatchObject(unchanged);
    } finally {
      client.removeListener('query', observe);
    }
    expect(await bindingsOf(source)).toEqual(second);
    // Only when it was last seen.
    expect(
      statements.filter((sql) =>
        /^(?:insert|update|delete)\b.*user_?sync_?departments/isu.test(sql),
      ),
    ).toEqual([
      expect.stringMatching(/ set \W*last_?seen_?at\W* = \S+ where/iu),
    ]);
  });

  it('are reminded of once they left the source, and only lose who the sync put there', async () => {
    const product = await addUnit('Product');
    holds.AD = {
      units: { web: ['Web'], ops: ['Ops'] },
      people: { ada: 'web' },
    };
    const source = await addSource('AD');
    await sync(source);
    const { Web } = await units();
    await assign('ada', [
      { departmentId: Web, isPrimary: true },
      { departmentId: product, isPrimary: false },
    ]);
    holds.AD = { units: { ops: ['Ops'] }, people: { ada: null } };
    const run = await sync(source);
    expect(run).toMatchObject({
      result: 'success',
      units: {
        web: { result: 'reminder', notes: [{ code: 'SOURCE_MISSING' }] },
      },
      users: {
        ada: {
          changes: [{ field: 'primaryDepartment', from: 'Web', to: 'Product' }],
        },
      },
    });
    expect(await departmentsOf('ada')).toEqual(['*Product']);
    expect(await linkOf(source, 'ada')).toMatchObject({
      assignmentIds: [],
      primaryDepartmentId: null,
    });
    expect((await units()).Web).toBe(Web);
  });
});

describe('where departments go', () => {
  it('follows the parent of the settings, and undoes moves by hand', async () => {
    const hq = await addUnit('HQ');
    holds.AD = { units: { rd: ['R&D'], web: ['Web', 'rd'] } };
    const source = await addSource('AD');
    await sync(source);
    const { 'R&D': rd } = await units();

    await placed(source.id, { parentId: hq });
    const run = await sync(source);
    expect(run.units).toMatchObject({
      rd: { result: 'update', notes: [], path: ['HQ'] },
    });
    expect((await units())['HQ/R&D']).toBe(rd);

    await placed(source.id, {});
    await sync(source);
    expect((await units())['R&D']).toBe(rd);

    await move(rd, hq);
    expect(codes((await sync(source)).units.rd)).toEqual([
      'DEPARTMENT_MOVED_BACK',
    ]);
    expect((await units())['R&D']).toBe(rd);
  });

  it('is a department created once, also after that was renamed, until the settings change', async () => {
    const hq = await addUnit('HQ');
    const place = { parentId: hq, createDepartment: true };
    holds.AD = { units: { rd: ['R&D'] } };
    const source = await addSource('AD', { ...place, departmentName: 'Plant' });
    const containers = () =>
      select<{ departmentId: string }>('userSyncDepartments', {
        sourceId: source.id,
        kind: 'container',
      });
    // Before anything is synced.
    const { 'HQ/Plant': created } = await units();
    expect(await containers()).toMatchObject([{ departmentId: created }]);
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    expect(
      (
        await send(
          'GET',
          `/runs/${run.id}/items?kind=department&planVersion=${planVersion}`,
        )
      ).body.meta.root,
    ).toEqual({ path: ['HQ', 'Plant'], created: false });
    // It is not an item of the source.
    expect((await confirm(run.id, planVersion)).counts.created).toBe(1);
    const { 'HQ/Plant': plant, 'HQ/Plant/R&D': rd } = await units();
    expect(plant).toBe(created);

    await move(plant, hq, 'Factory');
    await update(source.id, { name: 'AD 2' });
    await placed(source.id, { ...place, departmentName: 'Plant' });
    expect((await sync(source)).units).toEqual({});
    expect((await units())['HQ/Factory/R&D']).toBe(rd);
    expect(await containers()).toHaveLength(1);

    // The settings may be given the name it has by now.
    await placed(source.id, { ...place, departmentName: 'Factory' });
    expect(await containers()).toMatchObject([
      { departmentId: plant },
      { departmentId: plant },
    ]);

    await placed(source.id, { ...place, departmentName: 'Plant 2' });
    expect(await units()).toMatchObject({ 'HQ/Plant 2': expect.any(String) });
    await sync(source);
    expect(await units()).toMatchObject({
      'HQ/Factory': plant,
      'HQ/Plant 2/R&D': rd,
    });
    expect(await containers()).toHaveLength(3);
  });

  it('is not created when its name is taken, and nothing is saved then', async () => {
    const hq = await addUnit('HQ');
    await addUnit('Plant', hq);
    const place = {
      ...PLACE,
      parentId: hq,
      createDepartment: true,
      departmentName: ' plant ',
    };
    const input = {
      name: 'AD',
      sourceType: 'directory',
      connectionMode: 'authenticator',
      authenticator: 'corp',
      options: { baseDn: 'dc=AD' },
      users: ON,
      departments: place,
    };
    const taken = {
      status: 409,
      body: {
        error: {
          reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN',
          metadata: { path: 'departments.departmentName' },
        },
      },
    };
    const state = async () => ({
      sources: (await send('GET', '/sources')).body.data,
      rows: await directoryRows(),
      bindings: await select('userSyncDepartments'),
    });
    const refused = async (attempt: () => Promise<unknown>) => {
      const before = await state();
      expect(await attempt()).toMatchObject(taken);
      expect(await state()).toEqual(before);
    };
    await refused(() => send('POST', '/sources', input));

    // The one of another source is in the way too, and so is a department this source itself synced.
    await addSource('Plant', { ...place, departmentName: 'Site' });
    holds.AD = { units: { rd: ['R&D'] } };
    const source = await addSource('AD', { parentId: hq });
    await sync(source);
    for (const departmentName of ['Site', 'R&D'])
      await refused(async () => {
        const { version } = (await send('GET', `/sources/${source.id}`)).body
          .data;
        return send('PATCH', `/sources/${source.id}`, {
          version,
          departments: { ...place, departmentName },
        });
      });
    expect((await sync(source)).units).toEqual({});
  });

  it('takes the settings back when somebody uses the name while they are saved', async () => {
    const hq = await addUnit('HQ');
    const place = { parentId: hq, createDepartment: true };
    const source = await addSource('AD', { ...place, departmentName: 'One' });
    const saved = (await send('GET', `/sources/${source.id}`)).body.data;
    atCheckpoint('change:saved', async () => {
      await addUnit('Two', hq);
    });
    expect(
      await send('PATCH', `/sources/${source.id}`, {
        version: saved.version,
        name: 'Renamed',
        departments: { ...PLACE, ...place, departmentName: 'Two' },
      }),
    ).toMatchObject({ status: 409 });
    expect((await send('GET', `/sources/${source.id}`)).body.data).toEqual(
      saved,
    );

    atCheckpoint('change:saved', async () => {
      await addUnit('Three', hq);
    });
    expect(
      await send('POST', '/sources', {
        name: 'Late',
        sourceType: 'directory',
        connectionMode: 'authenticator',
        authenticator: 'spare',
        options: { baseDn: 'dc=Plant' },
        users: ON,
        departments: { ...PLACE, ...place, departmentName: 'Three' },
      }),
    ).toMatchObject({ status: 409 });
    expect((await send('GET', '/sources')).body.data).toMatchObject([
      { id: source.id },
    ]);
    expect(Object.keys(await units()).sort()).toEqual([
      'HQ',
      'HQ/One',
      'HQ/Three',
      'HQ/Two',
    ]);
    expect(await select('userSyncDepartments')).toHaveLength(1);
  });

  it('stays the same when only the case of its name changes in the settings', async () => {
    const hq = await addUnit('HQ');
    holds.AD = { units: { rd: ['R&D'] } };
    const place = { parentId: hq, createDepartment: true };
    const source = await addSource('AD', { ...place, departmentName: 'Plant' });
    const { 'HQ/Plant': plant } = await units();
    const container = { sourceId: source.id, kind: 'container' };
    // As earlier versions recorded it.
    await testApp.connection.query
      .updateTable('userSyncDepartments')
      .set({ externalId: `${hq}/Plant` })
      .where('sourceId', '=', source.id)
      .execute();
    const recorded = await select('userSyncDepartments', container);

    await placed(source.id, { ...place, departmentName: 'plant' });
    expect(await units()).toEqual({ HQ: hq, 'HQ/Plant': plant });
    await move(plant, hq, 'Factory');
    await placed(source.id, { ...place, departmentName: 'PLANT' });
    expect(await select('userSyncDepartments', container)).toEqual(recorded);
    await sync(source);
    expect(await units()).toEqual({
      HQ: hq,
      'HQ/Factory': plant,
      'HQ/Factory/R&D': expect.any(String),
    });
    expect(await select('userSyncDepartments', container)).toMatchObject([
      { departmentId: plant },
    ]);

    // A sync that creates it again replaces what was recorded.
    await testApp.connection.query
      .updateTable('departments')
      .set({ deletedAt: new Date() })
      .where('id', '!=', hq)
      .execute();
    await sync(source);
    const { 'HQ/PLANT': again } = await units();
    expect(again).toBeDefined();
    expect(await select('userSyncDepartments', container)).toMatchObject([
      { departmentId: again },
    ]);
  });

  it('is not created when the source is changed or removed while it is saved', async () => {
    const hq = await addUnit('HQ');
    const place = { ...PLACE, parentId: hq, createDepartment: true };
    const input = {
      name: 'AD',
      sourceType: 'directory',
      connectionMode: 'authenticator',
      authenticator: 'corp',
      options: { baseDn: 'dc=AD' },
      users: ON,
      departments: { ...place, departmentName: 'Late' },
    };
    const changed = {
      status: 409,
      body: { error: { reason: 'USER_SYNC_SOURCE_CHANGED' } },
    };
    const sources = async () => (await send('GET', '/sources')).body.data;
    const removeAll = async () => {
      for (const { id } of await sources())
        expect(await send('DELETE', `/sources/${id}`)).toMatchObject({
          status: 204,
        });
    };

    atCheckpoint('change:saved', removeAll);
    expect(await send('POST', '/sources', input)).toMatchObject(changed);
    expect(await sources()).toEqual([]);
    expect(await units()).toEqual({ HQ: hq });

    const source = await addSource('AD');
    const save = async (departmentName: string) => {
      const { version } = (await send('GET', `/sources/${source.id}`)).body
        .data;
      return send('PATCH', `/sources/${source.id}`, {
        version,
        departments: { ...place, departmentName },
      });
    };
    atCheckpoint('change:saved', () =>
      update(source.id, { name: 'Theirs', departments: PLACE }),
    );
    expect(await save('Late')).toMatchObject(changed);
    expect(
      (await send('GET', `/sources/${source.id}`)).body.data,
    ).toMatchObject({ name: 'Theirs', departments: PLACE });
    expect(await units()).toEqual({ HQ: hq });

    atCheckpoint('change:saved', removeAll);
    expect(await save('Late')).toMatchObject(changed);
    expect(await sources()).toEqual([]);
    expect(await units()).toEqual({ HQ: hq });
    expect(await select('userSyncDepartments')).toEqual([]);
  });

  it('is finished before the source can be removed', async () => {
    const hq = await addUnit('HQ');
    let removal: Promise<Answer> | undefined;
    let configured = false;
    const { changeListeners } = testApp.application.container.resolve(
      departmentExtensionsToken,
    );
    // While the department is being written.
    const stop = changeListeners.add(async () => {
      const path = Object.keys((await store.read()).entries).find((entry) =>
        entry.startsWith('userSync.sources.'),
      )!;
      removal ??= send('DELETE', `/sources/${path.split('.')[2]}`);
      await new Promise((resolve) => setTimeout(resolve, 200));
      configured = path in (await store.read()).entries;
    });
    release.push(stop);
    await addSource('AD', {
      parentId: hq,
      createDepartment: true,
      departmentName: 'Plant',
    });
    expect(configured).toBe(true);
    expect(await removal).toMatchObject({ status: 204 });
    expect(await select('userSyncDepartments')).toEqual([]);
  });

  it('is created again when the source is saved after it was deleted, unless its name is taken', async () => {
    const hq = await addUnit('HQ');
    holds.AD = { units: { rd: ['R&D'] } };
    const place = { parentId: hq, createDepartment: true };
    const source = await addSource('AD', { ...place, departmentName: 'Plant' });
    const boundTo = async (name: string) =>
      (
        await select<{ externalId: string; departmentId: string }>(
          'userSyncDepartments',
          { sourceId: source.id, kind: 'container' },
        )
      )
        .filter(({ externalId }) => externalId === `${hq}/${name}`)
        .map(({ departmentId }) => departmentId);
    const { 'HQ/Plant': first } = await units();
    await removeUnit(first);
    await update(source.id, { name: 'AD 2' });
    const { 'HQ/Plant': second } = await units();
    expect(second).not.toBe(first);
    expect(await boundTo('plant')).toEqual([second]);

    // An unrelated change is refused too while another department has the name, and so are earlier settings.
    const refused = async (change: object) => {
      const state = async () => ({
        source: (await send('GET', `/sources/${source.id}`)).body.data,
        rows: await directoryRows(),
        bindings: await select('userSyncDepartments'),
      });
      const before = await state();
      expect(
        await send('PATCH', `/sources/${source.id}`, {
          version: before.source.version,
          ...change,
        }),
      ).toMatchObject({
        status: 409,
        body: { error: { reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN' } },
      });
      expect(await state()).toEqual(before);
    };
    await removeUnit(second);
    let other = await addUnit('Plant', hq);
    await refused({ name: 'AD 3' });
    await removeUnit(other);
    await update(source.id, { name: 'AD 3' });
    const { 'HQ/Plant': third } = await units();

    await placed(source.id, { ...place, departmentName: 'Site' });
    await removeUnit(third);
    other = await addUnit('Plant', hq);
    const back = {
      departments: { ...PLACE, ...place, departmentName: 'Plant' },
    };
    await refused(back);
    await removeUnit(other);
    await update(source.id, back);
    const { 'HQ/Plant': fourth, ...rest } = await units();
    expect(Object.keys(rest).sort()).toEqual(['HQ', 'HQ/Site']);
    expect([first, second, third, other]).not.toContain(fourth);
    expect(await boundTo('plant')).toEqual([fourth]);
    await sync(source);
    expect(await units()).toMatchObject({
      'HQ/Plant': fourth,
      'HQ/Plant/R&D': expect.any(String),
    });
  });

  it('is created again by the next sync once it was deleted, which writes nothing while its name is taken', async () => {
    const hq = await addUnit('HQ');
    holds.AD = { units: { rd: ['R&D'] }, people: { ada: 'rd' } };
    const source = await addSource('AD', {
      parentId: hq,
      createDepartment: true,
      departmentName: 'Plant',
    });
    const { 'HQ/Plant': plant } = await units();
    const accounts = () => select('user', { username: 'ada' });
    await removeUnit(plant);
    const other = await addUnit('Plant', hq);
    expect(await read(source)).toMatchObject({ phase: 'readFailed' });
    await move(other, hq, 'Other');

    // Also when it is taken only after the source was read.
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    await move(other, hq, 'Plant');
    const bindings = await select('userSyncDepartments');
    const rows = await directoryRows();
    expect(
      await send('POST', `/runs/${run.id}/confirm`, { planVersion }),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN' } },
    });
    expect(await get(run.id)).toMatchObject({ status: 'draft' });
    expect(await accounts()).toEqual([]);
    expect(await directoryRows()).toEqual(rows);
    expect(await select('userSyncDepartments')).toEqual(bindings);

    await move(other, hq, 'Other');
    expect(await confirm(run.id, planVersion)).toMatchObject({
      result: 'success',
    });
    const now = await units();
    expect(Object.keys(now).sort()).toEqual([
      'HQ',
      'HQ/Other',
      'HQ/Plant',
      'HQ/Plant/R&D',
    ]);
    expect(now['HQ/Plant']).not.toBe(plant);
    expect(await departmentsOf('ada')).toEqual(['*HQ/Plant/R&D']);
    expect(
      await select('userSyncDepartments', {
        sourceId: source.id,
        kind: 'container',
      }),
    ).toMatchObject([{ departmentId: now['HQ/Plant'] }]);
  });

  it('takes in what was planned when it is deleted and created again after the preview', async () => {
    const hq = await addUnit('HQ');
    holds.AD = {
      units: { rd: ['R&D'], web: ['Web', 'rd'] },
      people: { ada: 'rd', grace: 'web' },
    };
    const source = await addSource('AD', {
      parentId: hq,
      createDepartment: true,
      departmentName: 'Plant',
    });
    const { 'HQ/Plant': plant } = await units();
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    await removeUnit(plant);
    const other = await addUnit('Plant', hq);
    const rows = await directoryRows();
    expect(
      await send('POST', `/runs/${run.id}/confirm`, { planVersion }),
    ).toMatchObject({
      status: 409,
      body: { error: { reason: 'USER_SYNC_DEPARTMENT_NAME_TAKEN' } },
    });
    expect(await select('userSyncUsers')).toEqual([]);
    expect(await select('user', { username: 'ada' })).toEqual([]);
    expect(await directoryRows()).toEqual(rows);

    // The same draft goes on once the name is free.
    await move(other, hq, 'Other');
    expect(await confirm(run.id, planVersion)).toMatchObject({
      result: 'success',
      counts: { created: 4, errors: 0 },
    });
    const now = await units();
    expect(Object.keys(now).sort()).toEqual([
      'HQ',
      'HQ/Other',
      'HQ/Plant',
      'HQ/Plant/R&D',
      'HQ/Plant/R&D/Web',
    ]);
    expect([plant, other]).not.toContain(now['HQ/Plant']);
    const boundTo = async () =>
      select('userSyncDepartments', { sourceId: source.id, kind: 'container' });
    expect(await boundTo()).toMatchObject([{ departmentId: now['HQ/Plant'] }]);
    expect(await bindingsOf(source)).toMatchObject({
      rd: { departmentId: now['HQ/Plant/R&D'] },
      web: { departmentId: now['HQ/Plant/R&D/Web'] },
    });
    expect(await departmentsOf('ada')).toEqual(['*HQ/Plant/R&D']);
    expect(await departmentsOf('grace')).toEqual(['*HQ/Plant/R&D/Web']);
    for (const username of ['ada', 'grace'])
      expect(await select('user', { username })).toHaveLength(1);

    // Everything is there once: the next sync has nothing to write.
    const written = await directoryRows();
    expect(await read(source)).toMatchObject({
      status: 'finished',
      counts: { created: 0, updated: 0, errors: 0 },
    });
    expect(await directoryRows()).toEqual(written);

    // Without a conflict, and with departments that were synced before and had to be moved out first.
    holds.AD = {
      units: { ...holds.AD.units, lab: ['Lab'] },
      people: { ada: 'rd', grace: 'lab' },
    };
    const next = await read(source);
    const shown = await preview(next.id);
    await move(now['HQ/Plant/R&D'], hq);
    await removeUnit(now['HQ/Plant']);
    expect(await confirm(next.id, shown.planVersion)).toMatchObject({
      result: 'success',
      units: { lab: { result: 'create', departmentWritten: true } },
    });
    expect(await departmentsOf('grace')).toEqual(['*HQ/Plant/Lab']);
    await sync(source);
    expect(await units()).toMatchObject({
      'HQ/Plant/R&D': now['HQ/Plant/R&D'],
      'HQ/Plant/R&D/Web': now['HQ/Plant/R&D/Web'],
      'HQ/Plant/Lab': expect.any(String),
    });
    expect(await boundTo()).toHaveLength(1);
  });

  it('has to be chosen again once the parent is gone', async () => {
    const hq = await addUnit('HQ');
    holds.AD = { units: { rd: ['R&D'] } };
    const source = await addSource('AD', { parentId: hq });
    await testApp.connection.query
      .updateTable('departments')
      .set({ deletedAt: new Date() })
      .where('id', '=', hq)
      .execute();
    expect(await send('POST', `/sources/${source.id}/startSync`)).toMatchObject(
      {
        status: 400,
        body: {
          error: {
            reason: 'USER_SYNC_SOURCE_UNAVAILABLE',
            metadata: { problems: ['parentMissing'] },
          },
        },
      },
    );
    await placed(source.id, {});
    await sync(source);
    expect(Object.keys(await units())).toEqual(['R&D']);
  });
});

describe('a name another department has', () => {
  const marketing = async () => {
    const id = await addUnit('Marketing');
    const brand = await addUnit('Brand', id);
    holds.AD = {
      units: { m: ['Marketing'], b: ['Brand', 'm'] },
      people: { ada: 'b' },
    };
    return { id, brand, source: await addSource('AD') };
  };

  it('is given away by renaming that one, which keeps everything else', async () => {
    const { id, brand, source } = await marketing();
    const run = await read(source);
    expect(run).toMatchObject({ departmentReviewCount: 1 });
    expect(await review(run.id)).toMatchObject({
      departments: [
        {
          name: 'Marketing',
          parentPath: [],
          existing: { id, name: 'Marketing', memberCount: 0, sourceName: null },
          canRename: true,
          stays: false,
          suggestedName: 'Marketing (old)',
          children: [{ externalId: 'b', name: 'Brand', parentId: 'm' }],
        },
      ],
      levels: [['marketing']],
    });
    const written = await confirm(
      run.id,
      (await preview(run.id, renameAll)).planVersion,
    );
    expect(written.units.m.notes).toEqual([
      {
        code: 'DEPARTMENT_RENAMED',
        params: {
          oldName: 'Marketing',
          newName: 'Marketing (old)',
          memberCount: '0',
        },
      },
    ]);
    expect(await units()).toMatchObject({
      'Marketing (old)': id,
      'Marketing (old)/Brand': brand,
    });
    expect(await departmentsOf('ada')).toEqual(['*Marketing/Brand']);
    expect(
      await select('userSyncDecisions', { kind: 'department' }),
    ).toMatchObject([
      {
        action: 'rename',
        reason: 'sameName',
        targetId: id,
        newName: 'Marketing (old)',
        matches: [{ id, name: 'Marketing' }],
      },
    ]);
  });

  it('is asked about again when ignored, and catches up once it is renamed', async () => {
    const { source } = await marketing();
    const ignored = await sync(source, all('ignoreOnce'));
    expect(ignored).toMatchObject({
      result: 'success',
      counts: { created: 1, ignored: 1 },
      units: { m: { result: 'ignore', notes: [{ code: 'IGNORED_ONCE' }] } },
    });
    expect(ignored.users.ada).toMatchObject({
      notes: [{ code: 'DEPARTMENT_SKIPPED', params: { departments: 'Brand' } }],
    });
    expect(await departmentsOf('ada')).toEqual([]);

    const run = await sync(source, renameAll);
    expect(run).toMatchObject({ counts: { created: 2, updated: 1 } });
    expect(await departmentsOf('ada')).toEqual(['*Marketing/Brand']);
  });

  it('offers a rename that was not written again, but never for another conflict', async () => {
    const { id, source } = await marketing();
    const named: Choose = ([{ position }]) => [
      { item: position, action: 'rename', newName: 'Marketing 2' },
    ];
    atCheckpoint('write:departmentsSaved', () => {
      throw new Error('boom');
    });
    await sync(source, named);
    expect(await units()).toMatchObject({ Marketing: id });
    const asked = async () =>
      (await review((await read(source)).id)).departments;
    expect(await asked()).toMatchObject([
      {
        existing: { id },
        preset: { action: 'rename', newName: 'Marketing 2' },
      },
    ]);
    await sync(source, named);
    expect(await units()).toMatchObject({ 'Marketing 2': id });

    // The same department of the source, now in the way of another one.
    const support = await addUnit('Support');
    const rename = (name: string) => {
      holds.AD = {
        ...holds.AD,
        units: { ...holds.AD.units, m: [name] },
      };
    };
    rename('Support');
    expect(await asked()).toMatchObject([
      { existing: { id: support }, preset: null },
    ]);

    // In the way of the one that was renamed, under its new name. The rename is still the latest choice.
    rename('Marketing 2');
    expect(await asked()).toMatchObject([{ existing: { id }, preset: null }]);

    rename('Support');
    await sync(source);
    expect(await units()).toMatchObject({ Support: support });
    await sync(source, renameAll);
    expect(await units()).toMatchObject({
      'Marketing 2': id,
      'Support (old)': support,
    });
  });

  it('is never asked about again when always ignored, until that is restored', async () => {
    const { source } = await marketing();
    await sync(source, all('ignoreAlways'));
    expect(await sync(source)).toMatchObject({
      departmentReviewCount: 0,
      units: { m: { notes: [{ code: 'IGNORED_ALWAYS' }] } },
    });
    const { body } = await send('GET', `/sources/${source.id}/ignoredItems`);
    expect(body.data).toMatchObject([
      { kind: 'department', externalId: 'm', name: 'Marketing' },
    ]);
    await send('POST', `/sources/${source.id}/restoreIgnored`, {
      kind: 'department',
      externalIds: ['m'],
    });
    expect(await read(source)).toMatchObject({ departmentReviewCount: 1 });
  });

  it('is only accepted when it is free, and nothing is kept by checking', async () => {
    await addUnit('Sales');
    await addUnit('Sales (old)');
    await addUnit('Support');
    holds.AD = { units: { s: ['Sales'], h: ['Support'] } };
    const { id } = await read(await addSource('AD'));
    const { departments } = await review(id);
    expect(departments.map(({ suggestedName }) => suggestedName)).toEqual([
      'Sales (old 2)',
      'Support (old)',
    ]);
    const [sales, support] = departments.map(({ position }) => position);
    const before = await select('userSyncRunItems', { runId: id });
    const check = (first: string | undefined, second = 'Support (old)') =>
      send('POST', `/runs/${id}/checkReview`, {
        departments: [
          { item: sales, action: 'rename', newName: first },
          { item: support, action: 'rename', newName: second },
        ],
      });
    expect((await check('Sales 2')).status).toBe(204);
    const invalid = (items: number[]) => ({
      status: 400,
      body: {
        error: {
          reason: 'USER_SYNC_CHOICE_INVALID',
          metadata: { kind: 'department', items },
        },
      },
    });
    for (const name of [undefined, ' ', 'a/b', 'x'.repeat(101), 'sales (OLD)'])
      expect(await check(name)).toMatchObject(invalid([sales]));
    expect(await check('Same', 'same')).toMatchObject(
      invalid([sales, support]),
    );
    expect(await select('userSyncRunItems', { runId: id })).toEqual(before);
    // The page may not have checked at all.
    expect(
      await send('POST', `/runs/${id}/preview`, {
        departments: [{ item: sales, action: 'rename', newName: '' }],
      }),
    ).toMatchObject(invalid([sales]));
  });

  it('leaves a department that was synced before as it is when ignored', async () => {
    holds.AD = {
      units: { s: ['Shop'], w: ['Web', 's'] },
      people: { ada: 'w' },
    };
    const source = await addSource('AD');
    await sync(source);
    const { Shop } = await units();
    await addUnit('Store');
    holds.AD = {
      units: { s: ['Store'], w: ['Web', 's'], n: ['New', 's'] },
      people: { ada: 's' },
    };
    const run = await sync(source, all('ignoreOnce'));
    expect(run.units).toMatchObject({
      s: {
        name: 'Shop',
        notes: [{ code: 'IGNORED_ONCE' }, { code: 'DEPARTMENT_STAY' }],
      },
    });
    expect(await units()).toMatchObject({ Shop });
    expect(Object.keys(await units()).sort()).toEqual([
      'Shop',
      'Shop/Web',
      'Store',
    ]);
    // Who belongs to it goes on following the source.
    expect(await departmentsOf('ada')).toEqual(['*Shop']);
  });
});

describe('writing departments', () => {
  it('leaves out what changed since the review, and writes the rest', async () => {
    holds.AD = {
      units: { a: ['A'], b: ['B'] },
      people: { ada: 'a', grace: 'a', linus: 'a' },
    };
    const source = await addSource('AD');
    await sync(source);
    const { A, B } = await units();
    const other = await addUnit('Other');
    holds.AD = {
      units: { a: ['A 2'], b: ['B 2'], c: ['C'], d: ['D', 'c'] },
      people: { ada: 'b', grace: 'b', linus: 'd' },
    };
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    await move(A, null, 'Changed');
    await assign('ada', [{ departmentId: other, isPrimary: true }]);
    await addUnit('c');
    const written = await confirm(run.id, planVersion);
    const changed = {
      result: 'error',
      changes: [],
      departmentWritten: false,
      notes: [{ code: 'CHANGED_SINCE_REVIEW' }],
    };
    expect(written).toMatchObject({
      result: 'partial',
      units: {
        a: changed,
        b: { departmentWritten: true },
        c: changed,
        d: changed,
      },
      users: {
        ada: changed,
        grace: { result: 'update', departmentWritten: true },
        linus: changed,
      },
    });
    expect(await units()).toMatchObject({ Changed: A, 'B 2': B });
    expect(await departmentsOf('ada')).toEqual(['*Other']);
    expect(await departmentsOf('grace')).toEqual(['*B 2']);
  });

  it('keeps accounts and says so when no department can be written', async () => {
    holds.AD = { units: { rd: ['R&D'] }, people: { ada: 'rd' } };
    const source = await addSource('AD');
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    atCheckpoint('write:departmentsSaved', () => {
      throw new Error('boom');
    });
    expect(await confirm(run.id, planVersion)).toMatchObject({
      result: 'partial',
      counts: { created: 1, errors: 1 },
      units: { rd: { result: 'error', notes: [{ code: 'WRITE_FAILED' }] } },
      users: {
        ada: {
          result: 'create',
          accountWritten: true,
          departmentWritten: false,
          changes: [],
          notes: [{ code: 'MEMBERSHIP_NOT_WRITTEN' }],
        },
      },
    });
    expect(await units()).toEqual({});
    expect(await select('userSyncDepartments')).toEqual([]);
    expect(await linkOf(source, 'ada')).toMatchObject({
      assignmentIds: [],
      primaryDepartmentId: null,
    });
    // The next sync makes up for it.
    expect(await sync(source)).toMatchObject({ result: 'success' });
    expect(await departmentsOf('ada')).toEqual(['*R&D']);
  });

  it('keeps where the source had a department when the change to it is not written', async () => {
    holds.AD = {
      units: { rd: ['R&D'], web: ['Web', 'rd'] },
      people: { ada: 'web' },
    };
    const source = await addSource('AD');
    await sync(source);
    const bindings = await bindingsOf(source);
    const before = await directoryRows();
    holds.AD = {
      ...holds.AD,
      units: { rd: ['Research'], web: ['Web', 'rd'] },
    };
    atCheckpoint('write:departmentsSaved', () => {
      throw new Error('boom');
    });
    expect(await sync(source)).toMatchObject({
      units: { rd: { result: 'error', notes: [{ code: 'WRITE_FAILED' }] } },
    });
    expect(await bindingsOf(source)).toEqual(bindings);
    expect(await directoryRows()).toEqual(before);

    expect(await sync(source)).toMatchObject({ result: 'success' });
    expect(await bindingsOf(source)).toEqual({
      rd: { ...bindings.rd, path: 'OU=Research,DC=corp' },
      web: { ...bindings.web, path: 'OU=Web,OU=Research,DC=corp' },
    });
  });

  it('says who was only half written, and has only the departments left the next time', async () => {
    holds.AD = {
      units: { a: ['A'], b: ['B'] },
      people: { ada: 'a', grace: 'a' },
    };
    const source = await addSource('AD');
    await sync(source);
    holds.AD = {
      ...holds.AD,
      people: { ada: 'b', grace: 'b' },
      names: { ada: 'Ada Lovelace' },
    };
    atCheckpoint('write:departmentsSaved', () => {
      throw new Error('boom');
    });
    expect(await sync(source)).toMatchObject({
      result: 'partial',
      counts: { updated: 1, errors: 1 },
      users: {
        ada: {
          result: 'update',
          changes: [{ field: 'name', from: 'Ada', to: 'Ada Lovelace' }],
          notes: [{ code: 'MEMBERSHIP_NOT_WRITTEN' }],
        },
        grace: {
          result: 'error',
          changes: [],
          notes: [{ code: 'WRITE_FAILED' }],
        },
      },
    });
    expect(await departmentsOf('ada')).toEqual(['*A']);

    const moved = {
      result: 'update',
      changes: [{ field: 'primaryDepartment', from: 'A', to: 'B' }],
    };
    expect(await sync(source)).toMatchObject({
      result: 'success',
      users: { ada: moved, grace: moved },
    });
    expect(await departmentsOf('ada')).toEqual(['*B']);
  });

  it('is ended as interrupted without departments when the process stops before them', async () => {
    holds.AD = { units: { rd: ['R&D'] }, people: { ada: 'rd' } };
    const source = await addSource('AD');
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    const reached = Promise.withResolvers<void>();
    atCheckpoint('write:beforeDepartments', () => {
      reached.resolve();
      throw new Error('stopped');
    });
    await send('POST', `/runs/${run.id}/confirm`, { planVersion });
    await reached.promise;
    await testApp.connection.query
      .updateTable('userSyncRuns')
      .set({ deadlineAt: new Date('2026-01-01T00:00:00.000Z') })
      .where('id', '=', run.id)
      .execute();
    await send('POST', `/runs/${run.id}/settleInterrupted`);
    expect(await outcome(await get(run.id))).toMatchObject({
      result: 'failed',
      counts: { created: 1 },
      units: {},
      users: { ada: { notes: [{ code: 'MEMBERSHIP_NOT_WRITTEN' }] } },
    });
  });

  it('changes nothing when people would report to each other, and names them', async () => {
    holds.AD = {
      units: { rd: ['R&D'], ops: ['Ops'] },
      people: { ada: 'rd', grace: 'ops' },
    };
    const source = await addSource('AD');
    await sync(source);
    const { 'R&D': rd } = await units();
    await assign('ada', [
      { departmentId: rd, isPrimary: true, isLeader: true },
    ]);
    const [ada, grace] = [await userId('ada'), await userId('grace')];
    const extensions = testApp.application.container.resolve(
      departmentExtensionsToken,
    );
    // Ada reports to Grace, whom the source moves into the department Ada leads.
    const remove = extensions.superiorEdges.register({
      key: 'test',
      title: 'Test',
      edges: () => Promise.resolve({ [ada]: [grace] }),
      all: () => Promise.resolve({ [ada]: [grace] }),
    });
    release.push(remove);
    holds.AD = {
      units: { ...holds.AD.units, web: ['Web'] },
      people: { ada: 'rd', grace: 'rd', linus: 'web' },
    };
    const before = await directoryRows();
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    const cycle = {
      code: 'REPORTING_CYCLE',
      params: {
        people: expect.stringMatching(/Ada → Grace → Ada|Grace → Ada → Grace/u),
      },
    };
    expect(await itemsOf(run.id, 'user', planVersion)).toMatchObject({
      grace: { result: 'error', notes: [cycle] },
      linus: { result: 'create', notes: [cycle], changes: [] },
    });
    const written = await confirm(run.id, planVersion);
    expect(written).toMatchObject({
      result: 'partial',
      units: { web: { result: 'error', notes: [cycle] } },
      users: {
        grace: { result: 'error', notes: [cycle] },
        linus: { notes: [cycle, { code: 'MEMBERSHIP_NOT_WRITTEN' }] },
      },
    });
    expect(await directoryRows()).toEqual(before);

    remove();
    expect(await sync(source)).toMatchObject({ result: 'success' });
    expect(await departmentsOf('grace')).toEqual(['*R&D']);

    // It may also only come up once the preview was shown.
    holds.AD = {
      ...holds.AD,
      people: { ada: 'rd', grace: 'ops', linus: 'web' },
    };
    await sync(source);
    holds.AD = {
      ...holds.AD,
      people: { ada: 'rd', grace: 'rd', linus: 'web' },
    };
    const late = await read(source);
    const shown = await preview(late.id);
    release.push(
      extensions.superiorEdges.register({
        key: 'test',
        title: 'Test',
        edges: () => Promise.resolve({ [ada]: [grace] }),
        all: () => Promise.resolve({ [ada]: [grace] }),
      }),
    );
    expect(await confirm(late.id, shown.planVersion)).toMatchObject({
      result: 'failed',
      users: { grace: { result: 'error', notes: [cycle] } },
    });

    // With every account written, only their own items can still name them.
    holds.AD = { ...holds.AD, names: { grace: 'Grace Hopper' } };
    expect(await sync(source)).toMatchObject({
      result: 'partial',
      counts: { updated: 1, errors: 0 },
      users: {
        grace: {
          result: 'update',
          accountWritten: true,
          notes: [
            {
              code: 'REPORTING_CYCLE',
              params: {
                people: expect.stringMatching(/Ada → Grace|Grace.* → Ada/u),
              },
            },
            { code: 'MEMBERSHIP_NOT_WRITTEN' },
          ],
        },
      },
    });
  });

  it('names a department without a leader by who leads it when it is written', async () => {
    holds.AD = { units: { a: ['A'], b: ['B'] }, people: { ada: 'a' } };
    const source = await addSource('AD');
    await sync(source);
    const { A } = await units();
    holds.AD = { ...holds.AD, people: { ada: 'b' } };
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    expect(codes((await itemsOf(run.id, 'user', planVersion)).ada)).toEqual([]);
    await byHand((draft) => {
      for (const rows of draft.assignments.values())
        for (const row of rows)
          if (row.departmentId === A) Object.assign(row, { isLeader: true });
    });
    expect((await confirm(run.id, planVersion)).users.ada).toMatchObject({
      result: 'update',
      notes: [{ code: 'LEADER_VACANT', params: { departments: 'A' } }],
    });
  });

  it('skips who was disabled meanwhile instead of refusing everything', async () => {
    holds.AD = {
      units: { a: ['A'], b: ['B'] },
      people: { ada: 'a', grace: 'a' },
    };
    const source = await addSource('AD');
    await sync(source);
    holds.AD = { ...holds.AD, people: { ada: 'b', grace: 'b' } };
    const run = await read(source);
    const { planVersion } = await preview(run.id);
    await testApp.connection.query
      .updateTable('user')
      .set({ disabledAt: new Date() })
      .where('username', '=', 'ada')
      .execute();
    expect((await confirm(run.id, planVersion)).users).toMatchObject({
      ada: { result: 'error', notes: [{ code: 'CHANGED_SINCE_REVIEW' }] },
      grace: { result: 'update', departmentWritten: true },
    });
    expect(await departmentsOf('ada')).toEqual(['*A']);
  });

  it('remembers the primary department when the membership was added by hand', async () => {
    holds.AD = { units: { p: ['Production'] }, people: { ada: undefined } };
    const source = await addSource('AD');
    await sync(source);
    const { Production } = await units();
    await assign('ada', [{ departmentId: Production, isPrimary: true }]);
    holds.AD = { ...holds.AD, people: { ada: 'p' } };
    expect(await sync(source)).toMatchObject({
      result: 'success',
      counts: { updated: 0 },
      users: {},
    });
    expect(await linkOf(source, 'ada')).toMatchObject({
      assignmentIds: [],
      primaryDepartmentId: Production,
    });
    holds.AD = { ...holds.AD, people: { ada: null } };
    await sync(source);
    expect(await linkOf(source, 'ada')).toMatchObject({
      primaryDepartmentId: null,
    });
    expect(await departmentsOf('ada')).toEqual(['*Production']);
  });
});

describe('departments of two sources', () => {
  const pair = async () => {
    holds.AD = { units: { p: ['Production'] }, people: { roger: 'p' } };
    holds.Plant = { units: { x: ['Production'] }, people: { roger: 'x' } };
    return { company: await addSource('AD'), plant: await addSource('Plant') };
  };

  it('exist side by side once the second one has a place of its own', async () => {
    const { company, plant } = await pair();
    await sync(company);
    const { Production } = await units();
    const run = await read(plant);
    const { departments } = await review(run.id);
    expect(departments).toMatchObject([
      { canRename: false, existing: { sourceName: 'AD' } },
    ]);
    expect(
      await send('POST', `/runs/${run.id}/checkReview`, {
        departments: renameAll(departments),
      }),
    ).toMatchObject({ status: 400 });
    await confirm(run.id, (await preview(run.id)).planVersion);
    expect(await units()).toEqual({ Production });

    const hq = await addUnit('HQ');
    await placed(plant.id, {
      parentId: hq,
      createDepartment: true,
      departmentName: 'Suzhou plant',
    });
    await sync(plant);
    expect(Object.keys(await units()).sort()).toEqual([
      'HQ',
      'HQ/Suzhou plant',
      'HQ/Suzhou plant/Production',
      'Production',
    ]);
    // The first source updates the account, so its department stays the primary one.
    expect(await departmentsOf('roger')).toEqual([
      '*Production',
      'HQ/Suzhou plant/Production',
    ]);
    expect((await sync(company)).units).toEqual({});
  });

  it('may take a name over once the source it belonged to is deleted', async () => {
    const { company, plant } = await pair();
    await sync(company);
    const { Production } = await units();
    await send('DELETE', `/sources/${company.id}`);
    expect(await sync(plant, renameAll)).toMatchObject({ result: 'success' });
    expect(await units()).toEqual({
      'Production (old)': Production,
      Production: expect.not.stringMatching(Production),
    });
  });

  it('give the primary department by who syncs departments, and settle when both do', async () => {
    const { company, plant } = await pair();
    await placed(company.id, { enabled: false });
    holds.AD = { ...holds.AD, names: { roger: 'Roger Company' } };
    holds.Plant = {
      units: { x: ['Workshop'] },
      people: { roger: 'x' },
      names: { roger: 'Roger Plant' },
    };
    await sync(company);
    await sync(plant);
    const name = async () =>
      (await select<{ name: string }>('user', { username: 'roger' }))[0].name;
    expect(await name()).toBe('Roger Company');
    expect(await departmentsOf('roger')).toEqual(['*Workshop']);

    // Turned on later, the department of the source that updates the account becomes the primary one.
    await placed(company.id, {});
    await sync(company);
    const settled = ['*Production', 'Workshop'];
    expect(await departmentsOf('roger')).toEqual(settled);
    await sync(plant);
    const before = await directoryRows();
    for (const source of [company, plant, company, plant])
      expect(await sync(source)).toMatchObject({
        result: 'success',
        users: {},
        units: {},
      });
    expect(await directoryRows()).toEqual(before);
    expect(await name()).toBe('Roger Company');
  });

  it('change hands with the account, but only after a complete read', async () => {
    const { company, plant } = await pair();
    await placed(plant.id, {});
    holds.Plant = { units: { x: ['Workshop'] }, people: { roger: 'x' } };
    await sync(company);
    const linked = await sync(plant);
    expect(linked.users.roger).toMatchObject({
      result: 'link',
      notes: expect.arrayContaining([
        {
          code: 'PROFILE_KEPT',
          params: { sourceName: 'AD', withDepartment: 'true' },
        },
      ]),
    });
    expect(await departmentsOf('roger')).toEqual(['*Production', 'Workshop']);

    await send('DELETE', `/sources/${company.id}`);
    holds.Plant = {
      ...holds.Plant,
      issues: [{ item: 'x', code: 'UNREADABLE' }],
    };
    expect((await sync(plant)).users).toEqual({});
    expect(await departmentsOf('roger')).toEqual(['*Production', 'Workshop']);
    holds.Plant = { ...holds.Plant, issues: [] };
    expect((await sync(plant)).users.roger).toMatchObject({
      notes: expect.arrayContaining([
        {
          code: 'PROFILE_TAKEN',
          params: { sourceName: 'Plant', withDepartment: 'true' },
        },
      ]),
    });
    expect(await departmentsOf('roger')).toEqual(['*Workshop', 'Production']);

    // Added again, it is linked later and gets nothing back.
    const again = await addSource('AD');
    await sync(again, renameAll);
    expect((await departmentsOf('roger'))[0]).toBe('*Workshop');
  });
});
