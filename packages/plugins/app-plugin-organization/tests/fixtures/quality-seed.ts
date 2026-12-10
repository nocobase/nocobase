import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import type { DatabaseConnection, Row } from '@nocobase/db';
import { organizationServiceToken } from '../../server/index.js';
import { renameDepartment } from '../../shared/index.js';
import { organizationServer } from './app.js';

const rootId = id(1);
const teamId = id(2);
const staffId = id(3);
const now = new Date('2026-12-10T12:00:00.000Z');
const stamp = { createdAt: now, updatedAt: now };

function id(n: number): string {
  return `ca8083bf-196c-4efb-8c90-${n.toString(16).padStart(12, '0')}`;
}

function userId(n: number): string {
  return `organization-fixture-user-${n}`;
}

async function insert(
  connection: DatabaseConnection,
  table: string,
  rows: readonly Row[],
): Promise<void> {
  // Keep inserts under each driver's parameter limits.
  for (let i = 0; i < rows.length; i += 50) {
    await connection.query
      .insertInto(table)
      .values(rows.slice(i, i + 50))
      .execute();
  }
}

async function seedOrganization(
  connection: DatabaseConnection,
  size: { departments: number; users: number },
  existingUsers: readonly string[] = [],
) {
  const departments = Array.from({ length: size.departments }, (_, index) => {
    const n = index + 1;
    return {
      id: id(n),
      name:
        n === 1
          ? 'Quality Organization'
          : n === 2
            ? 'Quality Engineering'
            : n === 3
              ? 'Quality Operations'
              : `Organization Fixture ${n}`,
      parentId: n === 1 ? null : n <= 3 ? rootId : id(Math.floor(n / 2)),
      sort: n,
      status: 'active',
      ...stamp,
    };
  });
  const positions = departments.flatMap(({ id: departmentId }, index) =>
    [true, false].map((isHead) => ({
      id: id(10000 + index * 2 + Number(!isHead)),
      departmentId,
      name: isHead ? 'Head' : 'Member',
      isHead,
      isDefault: true,
      sort: Number(!isHead),
      status: 'active',
      ...stamp,
    })),
  );
  const generatedUsers = Array.from({ length: size.users }, (_, index) => ({
    id: userId(index + 1),
    name: `Organization Person ${index + 1}`,
    username: null,
    email: `organization-fixture-${index + 1}@example.test`,
    emailVerified: false,
    image: null,
    kind: 'person',
    ...stamp,
  }));
  // Keep the fixture reader as head. The designated spare account may be added to any team.
  const assigned = [
    ...existingUsers.slice(0, 2),
    ...generatedUsers.map((row) => row.id),
  ];
  const assignments = assigned.map((userId, index) => ({
    id: id(30000 + index),
    userId,
    positionId:
      index === 0 && existingUsers.length
        ? id(10002)
        : id(10001 + 2 * (index % size.departments)),
    isPrimary: true,
    startDate: '2026-12-10',
    endDate: null,
    status: 'active',
    ...stamp,
  }));
  await connection.transaction(async (session) => {
    for (const table of [
      'organizationDepartments',
      'organizationPositions',
      'organizationAssignments',
    ]) {
      if (await session.repository(table).exists())
        throw new Error(
          `Organization fixtures require an empty ${table} table.`,
        );
    }
    const users = await session.repository<{ id: string }>('user').findMany();
    if (users.some(({ id }) => !existingUsers.includes(id))) {
      throw new Error('Organization fixtures require an isolated user table.');
    }
    await insert(session, 'user', generatedUsers);
    await insert(session, 'organizationDepartments', departments);
    await insert(session, 'organizationPositions', positions);
    await insert(session, 'organizationAssignments', assignments);
  });
  return {
    organizationWriteLock: [{ id: '1' }],
    departments: departments.map(({ id, parentId, name }) => ({
      id,
      parentId,
      name,
    })),
    positions: positions.map(({ id, departmentId, isHead }) => ({
      id,
      departmentId,
      isHead,
    })),
    assignments: assignments.map(({ id, positionId, userId }) => ({
      id,
      positionId,
      userId,
    })),
    users: [...existingUsers, ...generatedUsers.map((row) => row.id)].map(
      (id) => ({ id }),
    ),
  };
}

async function qualityAccounts(app: TestApp, password: string) {
  const authz = app.application.container.resolve(authorizationToken);
  await authz.permissionSets.create({ key: 'member', grants: [] });
  const accounts = [
    { key: 'manager', actions: ['read', 'manage'] },
    { key: 'reader', actions: ['read'] },
    { key: 'outsider', actions: [] },
    { key: 'spare', actions: [] },
  ];
  const identities = [];
  for (const { key, actions } of accounts) {
    const email = `organization-${key}@example.com`;
    const response = await app.request('/auth/sign-up/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify({ email, name: `Organization ${key}`, password }),
    });
    if (!response.ok)
      throw new Error(
        `Fixture account creation failed for ${key} (${response.status}): ${await response.text()}`,
      );
    const { user } = (await response.json()) as { user: { id: string } };
    const grants = actions.length
      ? [authz.settings.grant('organization', actions)]
      : [];
    if (grants.length) {
      await authz.permissionSets.create({ key, grants });
      await authz.permissionSets.assign({
        subject: { type: 'user', id: user.id },
        permissionSet: key,
      });
    }
    identities.push({
      key,
      id: user.id,
      grants,
      signIn: { email, passwordEnv: 'ORGANIZATION_QUALITY_PASSWORD' },
    });
  }
  return identities;
}

async function main(): Promise<void> {
  const tier = process.env.APP_TEST_DATA;
  if (tier !== 'quality' && tier !== 'perf')
    throw new Error('Set APP_TEST_DATA to quality or perf.');
  if (
    process.env.NOCOBASE_TEST_DB_DIALECT &&
    process.env.NOCOBASE_TEST_DB_DIALECT !== 'sqlite'
  ) {
    throw new Error(
      'Organization fixtures only run on an isolated SQLite database.',
    );
  }
  const qualityPassword = process.env.ORGANIZATION_QUALITY_PASSWORD ?? '';
  if (tier === 'quality' && qualityPassword.length < 12) {
    throw new Error(
      'Set ORGANIZATION_QUALITY_PASSWORD to a synthetic password of at least 12 characters.',
    );
  }
  const app = await createTestApp({
    createServer: organizationServer([], tier === 'quality'),
    config: {
      database: { connections: { main: { seeds: { autoRun: false } } } },
    },
  });
  const seedStarted = performance.now();
  try {
    const identities =
      tier === 'quality' ? await qualityAccounts(app, qualityPassword) : [];
    const readerId = identities.find(({ key }) => key === 'reader')?.id;
    const managerId = identities.find(({ key }) => key === 'manager')?.id;
    const spareId = identities.find(({ key }) => key === 'spare')?.id;
    const identityIds = [
      readerId,
      managerId,
      ...identities
        .filter(({ key }) => key !== 'reader' && key !== 'manager')
        .map(({ id }) => id),
    ].filter((id) => id !== undefined);
    const entities = await seedOrganization(
      app.connection,
      tier === 'perf'
        ? { departments: 2000, users: 20000 }
        : { departments: 3, users: 0 },
      identityIds,
    );
    const directory = path.join(
      app.config.directory,
      tier === 'quality' ? 'quality' : 'performance',
    );
    await mkdir(directory, { recursive: true });
    const manifest = path.join(directory, 'manifest.json');
    await writeFile(
      manifest,
      JSON.stringify(
        {
          identities,
          projects: [],
          entities,
          authentication: { method: 'session' },
          protected: [
            {
              entity: 'departments',
              id: teamId,
              markers: ['Quality Engineering'],
              read: ['manager', 'reader'],
              write: ['manager'],
              readBack: '/api/organization/departments',
              boundary: 'container',
            },
            {
              entity: 'positions',
              id: id(10002),
              markers: ['Quality Engineering'],
              read: ['manager', 'reader'],
              write: ['manager'],
              readBack: '/api/organization/departments',
              boundary: 'container',
            },
            {
              entity: 'assignments',
              id: id(30000),
              markers: ['Organization reader'],
              read: ['manager', 'reader'],
              write: ['manager'],
              readBack: `/api/organization/departments/${teamId}/members`,
              boundary: 'container',
            },
          ],
          bindings: {
            values: {
              departmentId: teamId,
              userId: readerId ?? userId(1),
              q: 'Quality Engineering',
            },
            writes: {
              'POST /api/organization/departments': {
                name: 'Quality New Department',
                parentId: rootId,
              },
              'PATCH /api/organization/departments/{departmentId}': {
                name: 'Quality Renamed Department',
              },
              'POST /api/organization/departments/{departmentId}/move': {
                parentId: staffId,
              },
              'POST /api/organization/departments/{departmentId}/members': {
                userIds: [spareId ?? userId(1)],
              },
              'PATCH /api/organization/departments/{departmentId}/members/{userId}':
                { isHead: false },
            },
            paths: {
              'DELETE /api/organization/departments/{departmentId}': {
                departmentId: staffId,
              },
            },
          },
          declarations: [],
        },
        null,
        2,
      ),
    );
    const seedMs = Math.round(performance.now() - seedStarted);
    if (tier === 'perf') {
      const service = app.application.container.resolve(
        organizationServiceToken,
      );
      const started = performance.now();
      const result = await service.mutate(
        { actorId: userId(1), summary: 'Rename the benchmark department' },
        (model) => renameDepartment(model, teamId, 'Benchmark Engineering'),
      );
      const mutationMs = Math.round(performance.now() - started);
      if (result.changes.length !== 1 || !result.changed)
        throw new Error('Expected one department rename.');
      console.log(
        JSON.stringify({
          tier,
          seedMs,
          mutationMs,
          departments: entities.departments.length,
          positions: entities.positions.length,
          users: entities.users.length,
          assignments: entities.assignments.length,
        }),
      );
      if (mutationMs > 1000) process.exitCode = 1;
    }
    if (process.argv.includes('--serve')) {
      const server = serve({
        hostname: '127.0.0.1',
        port: 0,
        fetch: app.fetch,
      });
      await once(server, 'listening');
      const address = server.address();
      if (!address || typeof address === 'string')
        throw new Error('The fixture listener did not open.');
      console.log(
        JSON.stringify({
          tier,
          seedMs,
          manifest,
          url: `http://127.0.0.1:${address.port}${app.publicBasePath}/api`,
        }),
      );
      await new Promise<void>((resolve) => {
        const stop = (): void => {
          server.close(() => resolve());
        };
        process.once('SIGINT', stop);
        process.once('SIGTERM', stop);
      });
    } else if (tier === 'quality') {
      console.log(
        JSON.stringify({
          tier,
          seedMs,
          departments: entities.departments.length,
          assignments: entities.assignments.length,
        }),
      );
    }
  } finally {
    await app.close();
  }
}

await main();
