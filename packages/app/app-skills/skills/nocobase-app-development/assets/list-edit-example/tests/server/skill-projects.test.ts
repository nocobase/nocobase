import { randomUUID } from 'node:crypto';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  connections: ['main', 'analytics'],
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: {
      secret: 'test-auth-secret-at-least-32-characters',
      trustedOrigins: ['http://localhost'],
      emailAndPassword: { disableSignUp: false },
    },
  },
});
const key = () => `${Date.now()}.${randomUUID()}`;
const write = (
  name: string,
  method = 'POST',
  operationKey = key(),
): RequestInit => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': operationKey,
  },
  body: JSON.stringify({ name }),
});

test('persists validated projects, replays receipts and gates reads and writes with native access', async ({
  testApp,
  request,
}) => {
  expect((await request('/skillProjects')).status).toBe(401);
  expect((await request('/skillProjects', write('Anonymous'))).status).toBe(
    401,
  );
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const member = {
    email: 'project-member@example.test',
    password: 'test-member-password',
    name: 'Member',
  };
  expect(
    (
      await request('/auth/sign-up/email', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost',
        },
        body: JSON.stringify(member),
      })
    ).status,
  ).toBe(200);
  const denied = await signIn(testApp, member);
  expect((await denied.fetch('/skillProjects')).status).toBe(403);
  expect((await denied.fetch('/skillProjects', write('Denied'))).status).toBe(
    403,
  );
  expect((await request('/example')).status).toBe(200);
  expect((await admin.fetch('/skillProjects', write('   '))).status).toBe(400);
  expect(
    (await admin.fetch('/skillProjects', write('a'.repeat(101)))).status,
  ).toBe(400);
  const operation = key();
  const created = await admin.fetch(
    '/skillProjects',
    write(' Alpha ', 'POST', operation),
  );
  expect(created.status).toBe(200);
  const body = (await created.json()) as { data: { id: string; name: string } };
  expect(body.data.name).toBe('Alpha');
  // A create without a status starts at the column's default.
  expect(body.data).toMatchObject({ status: 'planning' });
  const replay = await admin.fetch(
    '/skillProjects',
    write(' Alpha ', 'POST', operation),
  );
  expect(replay.status).toBe(200);
  expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await replay.json()).toEqual(body);
  expect(
    (await admin.fetch('/skillProjects', write('Different', 'POST', operation)))
      .status,
  ).toBe(409);
  expect(await testApp.connection.repository('skillProjects').count()).toBe(1);
  const path = `/skillProjects/${body.data.id}`;
  expect((await denied.fetch(path, write('Denied edit', 'PATCH'))).status).toBe(
    403,
  );
  expect((await admin.fetch(path, write('Beta', 'PATCH'))).status).toBe(200);
  expect(await (await admin.fetch(path)).json()).toMatchObject({
    data: { name: 'Beta' },
  });
  expect(
    await testApp.connection
      .repository('skillProjects')
      .findOne({ filter: { id: body.data.id } }),
  ).toMatchObject({ name: 'Beta' });
  expect(await (await admin.fetch('/skillProjects')).json()).toMatchObject({
    data: [{ id: body.data.id, name: 'Beta' }],
    meta: { total: 1 },
  });
  expect((await admin.fetch(`/skillProjects/${randomUUID()}`)).status).toBe(
    404,
  );
  expect(
    (
      await admin.fetch(
        `/skillProjects/${randomUUID()}`,
        write('Gone', 'PATCH'),
      )
    ).status,
  ).toBe(404);
  const boundary = '项'.repeat(100);
  expect(
    (await admin.fetch(path, write(` ${boundary} `, 'PATCH'))).status,
  ).toBe(200);
  expect(
    (await admin.fetch(path, write('项'.repeat(101), 'PATCH'))).status,
  ).toBe(400);
  expect(await (await admin.fetch(path)).json()).toMatchObject({
    data: { name: boundary },
  });
  for (let index = 0; index < 98; index++) {
    await testApp.connection
      .repository('skillProjects')
      .createOne({ values: { id: randomUUID(), name: `Project ${index}` } });
  }
  for (const total of [99, 100, 101]) {
    if (total > 99)
      await testApp.connection
        .repository('skillProjects')
        .createOne({ values: { id: randomUUID(), name: `Project ${total}` } });
    const response = (await (await admin.fetch('/skillProjects')).json()) as {
      data: { id: string }[];
      meta: { total: number };
    };
    expect(response.meta.total).toBe(total);
    expect(response.data).toHaveLength(Math.min(total, 100));
    const ids = response.data.map((row) => row.id);
    expect(ids).toEqual([...ids].sort());
  }
});

test('reconciles deleted projects through positive and negative receipts without repeating a write', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch('/skillProjects', write('Original'));
  const { data: project } = (await created.json()) as { data: { id: string } };
  const path = `/skillProjects/${project.id}`;
  const committedKey = key();
  // Discard the successful response, as if it were lost before the client saw it.
  expect(
    (await admin.fetch(path, write('Committed', 'PATCH', committedKey))).status,
  ).toBe(200);
  await testApp.connection
    .repository('skillProjects')
    .deleteOne({ filter: { id: project.id } });
  const committed = await admin.fetch(
    path,
    write('Committed', 'PATCH', committedKey),
  );
  expect(committed.status).toBe(404);
  expect(committed.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await committed.json()).toMatchObject({
    error: { reason: 'PROJECT_UPDATE_COMMITTED_RECORD_MISSING' },
  });
  expect(
    await testApp.connection
      .repository('skillProjects')
      .findOne({ filter: { id: project.id } }),
  ).toBeUndefined();

  const notAppliedKey = key();
  const notApplied = await admin.fetch(
    path,
    write('Never applied', 'PATCH', notAppliedKey),
  );
  expect(notApplied.status).toBe(404);
  expect(await notApplied.json()).toMatchObject({
    error: { reason: 'PROJECT_UPDATE_NOT_APPLIED' },
  });
  // Reintroducing the same ID cannot make a delayed attempt with this key execute.
  await testApp.connection
    .repository('skillProjects')
    .createOne({ values: { id: project.id, name: 'Replacement' } });
  const delayed = await admin.fetch(
    path,
    write('Never applied', 'PATCH', notAppliedKey),
  );
  expect(delayed.status).toBe(404);
  expect(delayed.headers.get('Idempotency-Replayed')).toBe('true');
  expect(await delayed.json()).toMatchObject({
    error: { reason: 'PROJECT_UPDATE_NOT_APPLIED' },
  });
  expect(await (await admin.fetch(path)).json()).toMatchObject({
    data: { name: 'Replacement' },
  });
  expect(
    (await admin.fetch(path, write('Changed payload', 'PATCH', notAppliedKey)))
      .status,
  ).toBe(409);
});

test('searches, sorts, counts and deletes projects with replayable receipts', async ({
  testApp,
  request,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  // Earlier tests may leave projects behind; these names are unique to this test.
  const tag = randomUUID().slice(0, 8);
  const before = await testApp.connection.repository('skillProjects').count();
  const ids: Record<string, string> = {};
  for (const name of ['Gamma', 'Alpha', 'Beta', 'Other']) {
    const response = await admin.fetch(
      '/skillProjects',
      write(`${tag} ${name}`),
    );
    ids[name] = ((await response.json()) as { data: { id: string } }).data.id;
  }
  const names = async (query: string) =>
    (
      (await (await admin.fetch(`/skillProjects?${query}`)).json()) as {
        data: { name: string }[];
        meta: { total: number };
      }
    ).data.map((row) => row.name.slice(tag.length + 1));
  expect(await names(`sort=name&order=asc&q=${tag}`)).toEqual([
    'Alpha',
    'Beta',
    'Gamma',
    'Other',
  ]);
  expect(await names(`sort=name&order=desc&q=${tag}`)).toEqual([
    'Other',
    'Gamma',
    'Beta',
    'Alpha',
  ]);
  expect(
    await (await admin.fetch(`/skillProjects?q=${tag}%20Gam`)).json(),
  ).toMatchObject({ meta: { total: 1 } });
  expect((await admin.fetch('/skillProjects?sort=id')).status).toBe(400);
  const activated = await admin.fetch(`/skillProjects/${ids.Beta}`, {
    ...write(`${tag} Beta`, 'PATCH'),
    body: JSON.stringify({ name: `${tag} Beta`, status: 'active' }),
  });
  expect(await activated.json()).toMatchObject({ data: { status: 'active' } });
  expect(await names(`q=${tag}&status=active`)).toEqual(['Beta']);
  expect(await names(`q=${tag}&status=planning&sort=name`)).toEqual([
    'Alpha',
    'Gamma',
    'Other',
  ]);
  expect((await admin.fetch('/skillProjects?status=archived')).status).toBe(
    400,
  );
  expect(await (await admin.fetch('/skillProjects/summary')).json()).toEqual({
    data: { total: before + 4 },
  });
  expect((await request('/skillProjects/summary')).status).toBe(401);

  const remove = (id: string, operationKey = key()): RequestInit => ({
    method: 'DELETE',
    headers: { origin: 'http://localhost', 'Idempotency-Key': operationKey },
  });
  const path = `/skillProjects/${ids.Beta}`;
  expect(
    (
      await admin.fetch(path, {
        method: 'DELETE',
        headers: { origin: 'http://localhost' },
      })
    ).status,
  ).toBe(400);
  const operation = key();
  const deleted = await admin.fetch(path, remove(ids.Beta!, operation));
  expect(deleted.status).toBe(200);
  expect(await deleted.json()).toEqual({ data: { id: ids.Beta } });
  // A retry after a lost response replays the original result.
  const replay = await admin.fetch(path, remove(ids.Beta!, operation));
  expect(replay.status).toBe(200);
  expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
  // A new delete of the missing project is a plain 404.
  expect((await admin.fetch(path, remove(ids.Beta!))).status).toBe(404);
  expect((await admin.fetch(path)).status).toBe(404);
  expect(await (await admin.fetch('/skillProjects/summary')).json()).toEqual({
    data: { total: before + 3 },
  });
});

test('saves details and settings card by card, and exports a project to a CSV file in the background', async ({
  testApp,
  request,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const send = (
    path: string,
    body: unknown,
    method = 'POST',
    operationKey = key(),
  ) =>
    admin.fetch(path, {
      method,
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
        'Idempotency-Key': operationKey,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  expect(await (await admin.fetch('/skillProjects/settings')).json()).toEqual({
    data: { defaultStatus: 'planning', exportPrefix: 'project' },
  });
  expect((await request('/skillProjects/settings')).status).toBe(401);
  // Each card sends only its own field; the other keeps its value.
  expect(
    await (
      await send(
        '/skillProjects/settings',
        { defaultStatus: 'active' },
        'PATCH',
      )
    ).json(),
  ).toEqual({ data: { defaultStatus: 'active', exportPrefix: 'project' } });
  expect(
    (
      await send(
        '/skillProjects/settings',
        { exportPrefix: 'Bad Prefix' },
        'PATCH',
      )
    ).status,
  ).toBe(400);
  await send('/skillProjects/settings', { exportPrefix: 'acme' }, 'PATCH');

  expect(
    (await send('/skillProjects', { name: 'Dated', dueDate: '2026/12/31' }))
      .status,
  ).toBe(400);
  const created = (await (
    await send('/skillProjects', {
      name: 'Launch',
      dueDate: '2026-12-31',
      description: '  Ship the release.  ',
    })
  ).json()) as { data: { id: string } };
  // Without a status, a new project takes the settings' default.
  expect(created.data).toMatchObject({
    status: 'active',
    dueDate: '2026-12-31',
    description: 'Ship the release.',
  });
  const path = `/skillProjects/${created.data.id}`;
  // An empty description clears it.
  expect(
    await (
      await send(
        path,
        { name: 'Launch', description: '', dueDate: null },
        'PATCH',
      )
    ).json(),
  ).toMatchObject({ data: { description: null, dueDate: null } });
  await send(path, { name: 'Launch', description: '=1+1' }, 'PATCH');

  const started = await send(`${path}/exports`, undefined);
  expect(started.status).toBe(200);
  const exportId = ((await started.json()) as { data: { id: string } }).data.id;
  let latest:
    | {
        status: string;
        processed: number;
        total: number | null;
        fileName: string | null;
      }
    | undefined;
  await expect
    .poll(async () => {
      latest = (
        (await (await admin.fetch(`${path}/exports`)).json()) as {
          data: (typeof latest)[];
        }
      ).data[0];
      return latest?.status;
    })
    .toBe('completed');
  expect(latest).toMatchObject({ processed: 4, total: 4 });
  expect(latest?.fileName).toMatch(/^acme-[0-9a-f]{8}\.csv$/u);
  const file = await admin.fetch(`${path}/exports/${exportId}/file`);
  expect(file.headers.get('content-disposition')).toContain(latest!.fileName!);
  // A cell starting with a formula character is neutralized.
  expect(await file.text()).toBe(
    [
      '"Name","Launch"',
      '"Status","active"',
      '"Due date",""',
      `"Description","'=1+1"`,
    ].join('\n'),
  );
  expect((await request(`${path}/exports`)).status).toBe(401);

  // Deleting the project removes its exports too.
  await send(path, undefined, 'DELETE');
  expect((await admin.fetch(`${path}/exports/${exportId}/file`)).status).toBe(
    404,
  );
});
