import { randomUUID } from 'node:crypto';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication/server';
import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  findUndeclaredApiRoutes,
  findApiDocumentSchemaProblems,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import { expect } from 'vitest';
import { organizationServiceToken } from '../../server/index.js';
import type { Assignment, Department } from '../../shared/index.js';
import { organizationServer } from '../fixtures/app.js';
import { commits, extension, planId } from '../fixtures/extension.js';

const test = createAppTest({ createServer: organizationServer([extension]) });
const live = '/organization';
const draft = `${live}/plans/${planId}`;

function json(method: string, body?: object): RequestInit {
  return {
    method,
    headers: {
      origin: 'http://localhost',
      'content-type': 'application/json',
      'accept-language': 'zh-CN',
    },
    ...(body && { body: JSON.stringify(body) }),
  };
}

async function person(
  app: TestApp,
  name: string,
  actions: readonly string[],
  settings = 'organization',
) {
  const key = `organization-${name.toLowerCase()}-${randomUUID().slice(0, 8)}`;
  const email = `${key}@example.com`;
  const password = 'organization-fixture-password';
  const response = await app.request(
    '/auth/sign-up/email',
    json('POST', { name, email, password }),
  );
  expect(response.status).toBe(200);
  const session = await signIn(app, { email, password });
  const authz = app.application.container.resolve(authorizationToken);
  if (actions.length) {
    await authz.permissionSets.create({
      key,
      grants: [authz.settings.grant(settings, [...actions])],
    });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: String(session.user.id) },
      permissionSet: key,
    });
  }
  return session;
}
type Session = Awaited<ReturnType<typeof person>>;

async function read<T>(response: Response, status = 200): Promise<T> {
  const body: unknown = await response.json();
  if (response.status !== status)
    throw new Error(
      `Expected ${status}, received ${response.status}: ${JSON.stringify(body)}`,
    );
  return body as T;
}

async function addDepartment(
  session: Session,
  name: string,
  parentId: string | null,
  options: { prefix?: string; label?: string } = {},
) {
  const response = await session.fetch(
    `${options.prefix ?? live}/departments`,
    json('POST', {
      name,
      parentId,
      ...(options.label && { label: options.label }),
    }),
  );
  return (await read<{ data: Department }>(response, 201)).data;
}

test('drives the live API, checks permissions first and serializes competing writers', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'Manager', ['read', 'manage']);
  const reader = await person(testApp, 'Reader', ['read']);
  const outsider = await person(testApp, 'Outsider', []);
  expect(
    (await testApp.request(`${live}/departments`, json('POST', {}))).status,
  ).toBe(401);
  expect((await outsider.fetch(`${live}/departments`)).status).toBe(403);
  expect(
    (await reader.fetch(`${live}/departments`, json('POST', {}))).status,
  ).toBe(403);

  const roots = await Promise.all([
    manager.fetch(
      `${live}/departments`,
      json('POST', { name: 'Organization', parentId: null }),
    ),
    manager.fetch(
      `${live}/departments`,
      json('POST', { name: 'Concurrent root', parentId: null }),
    ),
  ]);
  expect(roots.map(({ status }) => status).sort()).toEqual([201, 409]);
  const { data: root } = await read<{ data: Department }>(
    roots.find(({ status }) => status === 201)!,
    201,
  );
  const team = await addDepartment(manager, 'Engineering', root.id, {
    label: 'Engineering marker',
  });
  const nested = await addDepartment(manager, 'Platform', team.id);
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { id: team.id } }),
  ).toMatchObject({ label: 'Engineering marker' });
  expect(commits.at(-1)).toMatchObject({
    actorId: manager.user.id,
    summary: 'Create department “Platform”',
  });
  const positions = await testApp.connection
    .repository('organizationPositions')
    .findMany({ filter: { departmentId: team.id } });
  expect(positions.map((row) => row.name)).toEqual(
    expect.arrayContaining(['负责人', '成员']),
  );

  const retired = await addDepartment(manager, 'Retired Team', root.id);
  const retiredMembers = `${live}/departments/${retired.id}/members`;
  await read(
    await manager.fetch(
      retiredMembers,
      json('POST', { userIds: [outsider.user.id] }),
    ),
  );
  expect(
    (
      await manager.fetch(
        `${retiredMembers}/${outsider.user.id}`,
        json('DELETE'),
      )
    ).status,
  ).toBe(204);
  expect(
    (await manager.fetch(`${live}/departments/${retired.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  expect(
    await testApp.connection
      .repository('organizationPositions')
      .findMany({ filter: { departmentId: retired.id } }),
  ).toEqual([]);

  const members = `${live}/departments/${team.id}/members`;
  const deleted = await person(testApp, 'FormerEmployee', []);
  const nestedMembers = `${live}/departments/${nested.id}/members`;
  await read(
    await manager.fetch(
      nestedMembers,
      json('POST', { userIds: [deleted.user.id] }),
    ),
  );
  const search = `${live}/search?q=FormerEmployee`;
  expect(await read(await reader.fetch(search))).toMatchObject({
    data: { users: [expect.objectContaining({ id: deleted.user.id })] },
  });
  await testApp.application.container
    .resolve(userAdministrationServiceToken)
    .remove(deleted.user.id, manager.user.id);
  expect(await read(await reader.fetch(search))).toMatchObject({
    data: { users: [] },
  });
  expect(
    await read(
      await manager.fetch(
        members,
        json('POST', { userIds: [deleted.user.id] }),
      ),
      404,
    ),
  ).toMatchObject({ error: { reason: 'USER_NOT_FOUND' } });
  expect(
    await read(
      await manager.fetch(
        `${nestedMembers}/${deleted.user.id}`,
        json('PATCH', { isHead: true }),
      ),
      404,
    ),
  ).toMatchObject({ error: { reason: 'USER_NOT_FOUND' } });

  expect(
    await read(
      await manager.fetch(
        members,
        json('POST', { userIds: [reader.user.id, outsider.user.id] }),
      ),
    ),
  ).toEqual({
    data: { added: [reader.user.id, outsider.user.id], skipped: [] },
  });
  const beforeNoop = commits.length;
  expect(
    await read(
      await manager.fetch(members, json('POST', { userIds: [reader.user.id] })),
    ),
  ).toEqual({
    data: { added: [], skipped: [reader.user.id] },
  });
  expect(commits).toHaveLength(beforeNoop);
  await read(
    await manager.fetch(
      `${members}/${reader.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  await read(
    await manager.fetch(
      `${members}/${outsider.user.id}`,
      json('PATCH', { isHead: true }),
    ),
  );
  const { data: departments } = await read<{ data: unknown[] }>(
    await reader.fetch(`${live}/departments`),
  );
  expect(departments).toContainEqual(
    expect.objectContaining({
      id: team.id,
      head: { id: outsider.user.id, nickname: 'Outsider' },
      memberCount: 2,
    }),
  );
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/members`,
      json('POST', { userIds: [reader.user.id] }),
    ),
  );
  expect(
    await read(
      await reader.fetch(
        `${members}?includeDescendants=true&q=reader&pageSize=1`,
      ),
    ),
  ).toMatchObject({
    data: [
      {
        user: { id: reader.user.id },
        departments: [
          { id: team.id, isMain: true },
          { id: nested.id, isMain: false },
        ],
      },
    ],
    meta: { page: 1, pageSize: 1, total: 1 },
  });
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/members/${reader.user.id}`,
      json('PATCH', { isMain: true }),
    ),
  );
  expect(
    await read(
      await reader.fetch(`${live}/users/${reader.user.id}/departments`),
    ),
  ).toMatchObject({
    data: [
      expect.objectContaining({
        id: nested.id,
        isMain: true,
        path: [root.name, team.name, nested.name],
      }),
      expect.objectContaining({ id: team.id, isMain: false }),
    ],
  });
  expect(
    await read(await reader.fetch(`${live}/search?q=engineer`)),
  ).toMatchObject({ data: { departments: [{ id: team.id }] } });
  expect(
    (await manager.fetch(`${live}/departments/${team.id}`, json('DELETE')))
      .status,
  ).toBe(400);
  expect(
    (await manager.fetch(`${members}/${reader.user.id}`, json('DELETE')))
      .status,
  ).toBe(204);
  const assignments = await testApp.connection
    .repository<Assignment>('organizationAssignments')
    .findMany({ filter: { userId: reader.user.id } });
  expect(
    assignments.some((row) => row.status === 'ended' && row.endDate !== null),
  ).toBe(true);
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}/move`,
      json('POST', { parentId: root.id }),
    ),
  );
  await read(
    await manager.fetch(
      `${live}/departments/${nested.id}`,
      json('PATCH', { name: 'Infrastructure' }),
    ),
  );
});

test('uses all six extension points, rejects new errors, and rolls back when a commit hook fails', async ({
  testApp,
}) => {
  const manager = await person(testApp, 'LiveManager', ['read', 'manage']);
  const planner = await person(
    testApp,
    'Planner',
    ['read', 'manage'],
    'organization.plans',
  );
  const service = testApp.application.container.resolve(
    organizationServiceToken,
  );
  const { data: liveRows } = await read<{ data: Department[] }>(
    await manager.fetch(`${live}/departments`),
  );
  const root =
    liveRows.find((row) => row.parentId === null) ??
    (await addDepartment(manager, 'Live', null));
  expect((await manager.fetch(`${draft}/departments`)).status).toBe(403);
  expect((await planner.fetch(`${live}/departments`)).status).toBe(403);
  const before = commits.length;
  const planRoot = await addDepartment(planner, 'Planned Org', null, {
    prefix: draft,
    label: 'Plan-only marker',
  });
  expect(await read(await planner.fetch(`${draft}/departments`))).toMatchObject(
    { data: [{ id: planRoot.id }] },
  );
  expect(
    (
      await read<{ data: Department[] }>(
        await manager.fetch(`${live}/departments`),
      )
    ).data.map(({ id }) => id),
  ).not.toContain(planRoot.id);
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { id: planRoot.id } }),
  ).toBeUndefined();
  expect(commits).toHaveLength(before);

  const create = (name: string, label?: string) =>
    manager.fetch(
      `${live}/departments`,
      json('POST', { name, parentId: root.id, ...(label && { label }) }),
    );
  expect(await read(await create('New error', 'Invalid'), 400)).toMatchObject({
    error: {
      reason: 'VALIDATION_FAILED',
      metadata: { problems: [{ category: 'fixture' }] },
    },
  });
  expect(
    await read(await create('Reject in hook', 'Rolled back'), 400),
  ).toMatchObject({ error: { reason: 'FIXTURE_REJECTED' } });
  expect(
    await testApp.connection
      .repository('organizationFixtureMarkers')
      .findOne({ filter: { label: 'Rolled back' } }),
  ).toBeUndefined();
  expect(
    await testApp.connection
      .repository('organizationDepartments')
      .findOne({ filter: { name: 'Reject in hook' } }),
  ).toBeUndefined();

  const legacy = await addDepartment(manager, 'Legacy', root.id, {
    label: 'Initial',
  });
  const forced = await service.mutate(
    { actorId: manager.user.id, summary: 'Restore an existing marker' },
    (model) => {
      const marker = (model.markers as { id: string; label: string }[]).find(
        (row) => row.id === legacy.id,
      )!;
      marker.label = 'Invalid';
    },
    { force: true },
  );
  expect(forced.changes).toEqual([
    {
      collection: 'markers',
      id: legacy.id,
      op: 'update',
      field: 'label',
      from: 'Initial',
      to: 'Invalid',
    },
  ]);
  expect((await create('Allowed after existing error')).status).toBe(201);

  // R22 reads the same existing problem again. Bookkeeping alone is also a no-op.
  const changed = await service.mutate(
    { actorId: manager.user.id, summary: 'Compare assignment timestamps' },
    (model) => {
      for (const row of model.assignments)
        row.createdAt = '2024-01-01T00:00:00Z';
    },
  );
  expect(changed.changes).toEqual([]);
});

test('documents the protected live and draft routes and their added input field', async ({
  testApp,
}) => {
  const app = testApp.application;
  const document = await generateApiDocument(app, {
    info: { title: 'Organization', version: '1.0.0' },
  });
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  const entries = Object.entries(document.paths ?? {}).filter(([path]) =>
    path.includes('/organization'),
  );
  expect(
    entries.flatMap(([, path]) =>
      Object.values(path ?? {}).filter(
        (route) => typeof route === 'object' && route && 'operationId' in route,
      ),
    ),
  ).toHaveLength(22);
  expect(
    entries.find(([path]) => path.endsWith('/plans/{planId}/departments'))?.[1]
      ?.post,
  ).toMatchObject({
    operationId: 'organizationCreatePlanDepartment',
    'x-cli': { action: 'settings:organization.plans/manage' },
  });
  expect(JSON.stringify(entries)).toContain('A fixture marker.');
});
