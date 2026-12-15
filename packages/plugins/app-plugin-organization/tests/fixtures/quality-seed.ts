import { randomUUID } from 'node:crypto';
import { actionAccess } from '@nocobase/authorization/core/access';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { userAdministrationServiceToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createTestApp, type TestApp } from '@nocobase/app-testing/server';
import type { DatabaseConnection, Row } from '@nocobase/db';
import {
  businessDepartmentsToken,
  organizationQueryServiceToken,
  organizationServiceToken,
} from '../../server/index.js';
import {
  listAllMembers,
  listDepartments,
  listMembers,
} from '../../server/route-kit.js';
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

export async function insertFixtureRows(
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

export async function seedOrganization(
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
      name: isHead ? 'Department manager' : 'Member',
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
    await insertFixtureRows(session, 'user', generatedUsers);
    await insertFixtureRows(session, 'organizationDepartments', departments);
    await insertFixtureRows(session, 'organizationPositions', positions);
    await insertFixtureRows(session, 'organizationAssignments', assignments);
    // Sign-up can have populated the empty snapshot before the seed ran.
    await session.query
      .updateTable('organizationRevision')
      .set({ revision: randomUUID() })
      .where('id', '=', 1)
      .execute();
  });
  return {
    organizationWriteLock: [{ id: '1' }],
    // The migration owns this singleton. Business lookups return its opaque revision.
    organizationRevision: [{ id: '1' }],
    departments: departments.map(({ id, parentId, name }) => ({
      id,
      parentId,
      name,
    })),
    positions: positions.map(({ id, departmentId, name, isHead }) => ({
      id,
      departmentId,
      name,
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

export async function qualityAccounts(app: TestApp, password: string) {
  await app.database.builder().createCollection('contracts', (table) => {
    table.string('id', { length: 36 }).primary();
    table.string('ownerId', { length: 64 }).notNull();
    table.string('departmentId', { length: 36 }).notNull();
    table.integer('amount');
    table.string('state', { length: 20 });
  });
  const authz = app.application.container.resolve(authorizationToken);
  const fields = ['id', 'ownerId', 'departmentId', 'state', 'amount'];
  authz.resources.define({
    id: 'contracts',
    title: 'Contracts',
    collections: { contracts: 'contracts' },
    recordAccess: [
      'organization.myDepartments',
      'organization.myDepartmentsAndBelow',
      'allRecords',
      'customFilter',
    ],
    actions: {
      view: {
        title: 'View',
        scopes: [{ slot: 'contracts', on: 'read', fields }],
      },
      create: {
        title: 'Create',
        requires: ['view'],
        scopes: [{ slot: 'contracts', on: 'create', fields }],
      },
      transfer: {
        title: 'Transfer',
        requires: ['view'],
        scopes: [{ slot: 'contracts', on: 'update', fields: ['departmentId'] }],
      },
      administer: { title: 'Administer' },
    },
  });
  const business = app.application.container.resolve(businessDepartmentsToken);
  business.register('contracts.list', {
    scenario: 'filter',
    action: actionAccess('contracts', 'view'),
    scope: 'membershipsAndBelow',
  });
  business.register('contracts.create', {
    scenario: 'create',
    action: actionAccess('contracts', 'create'),
  });
  business.register('contracts.admin', {
    scenario: 'admin',
    action: actionAccess('contracts', 'administer'),
  });
  business.register('contracts.transfer', {
    scenario: 'transfer',
    action: actionAccess('contracts', 'transfer'),
    scope: () => ({ ids: [staffId] }),
  });
  await authz.permissionSets.create({ key: 'member', grants: [] });
  // Page access opens a settings page; the organization resource's actions read and change its data.
  const both = ['departments', 'members'] as const;
  const accounts: {
    key: string;
    pages: readonly ('departments' | 'members')[];
    actions: string[];
  }[] = [
    { key: 'manager', pages: both, actions: ['read', 'manage'] },
    { key: 'reader', pages: both, actions: ['read'] },
    { key: 'outsider', pages: [], actions: [] },
    { key: 'spare', pages: [], actions: [] },
    // Opens the Members page only, so the Departments page and its link stay out of reach.
    { key: 'members-reader', pages: ['members'], actions: ['read'] },
  ];
  const identities = [];
  for (const { key, pages, actions } of accounts) {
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
    const scopedAction = (action: string) => ({
      action,
      policy: {
        type: 'composite',
        scopes: {
          contracts:
            key === 'manager' ? 'allRecords' : 'organization.myDepartments',
        },
      },
    });
    const businessActions =
      key === 'manager'
        ? [scopedAction('view'), { action: 'administer' }]
        : key === 'spare'
          ? [
              scopedAction('view'),
              { action: 'create' },
              scopedAction('transfer'),
            ]
          : key === 'reader'
            ? [scopedAction('view')]
            : [];
    const grants = [
      ...(businessActions.length
        ? [
            {
              resource: { type: 'resource', id: 'contracts' },
              actions: businessActions,
            },
          ]
        : []),
      ...pages.map((page) => ({
        resource: { type: 'page', id: `settings.organization.${page}` },
        actions: [{ action: 'access' }],
      })),
      ...(actions.length
        ? [
            {
              resource: { type: 'resource', id: 'organization' },
              actions: actions.map((action) => ({ action })),
            },
          ]
        : []),
    ];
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

export function organizationFixtureDialect(tier: 'quality' | 'perf'): string {
  const dialect = process.env.NOCOBASE_TEST_DB_DIALECT || 'sqlite';
  const host = process.env.POSTGRES_HOST ?? process.env.PGHOST ?? '127.0.0.1';
  const localBenchmark =
    tier === 'perf' &&
    dialect === 'postgres' &&
    !process.argv.includes('--serve') &&
    (['localhost', '127.0.0.1', '::1'].includes(host) ||
      (path.isAbsolute(host) && host === process.env.TMPDIR));
  if (dialect !== 'sqlite' && !localBenchmark) {
    throw new Error(
      'Organization fixtures require isolated SQLite or a local PostgreSQL test schema for benchmarking.',
    );
  }
  return dialect;
}

// Keep the seed, measured operations and sampling stable between runs.
export async function benchmarkOrganizationQueries(app: TestApp) {
  const service = app.application.container.resolve(organizationServiceToken);
  const queries = app.application.container.resolve(
    organizationQueryServiceToken,
  );
  const writes: number[] = [];
  const rebuilds: number[] = [];
  const hits: number[] = [];
  // Warm up once. Each real rename invalidates the previous snapshot.
  for (let i = 0; i <= 5; i++) {
    const started = performance.now();
    const result = await service.mutate(
      { actorId: userId(1), summary: 'Rename the benchmark department' },
      (model) => renameDepartment(model, teamId, `Benchmark Engineering ${i}`),
    );
    if (i) writes.push(performance.now() - started);
    if (result.changes.length !== 1 || !result.changed)
      throw new Error('Expected one department rename.');
    for (let j = 0; j <= 20; j++) {
      const start = performance.now();
      const rows = await queries.membershipsOf([userId(2)]);
      if (i) (j ? hits : rebuilds).push(performance.now() - start);
      if (rows.get(userId(2))?.[0]?.departmentId !== teamId)
        throw new Error('Expected membership in the benchmark department.');
    }
  }
  const median = (values: number[]) => {
    values.sort((a, b) => a - b);
    return (
      (values[Math.floor(values.length / 2)]! +
        values[Math.floor((values.length - 1) / 2)]!) /
      2
    );
  };
  const mutationMs = median(writes);
  const rebuildMs = median(rebuilds);
  const hitMs = median(hits);
  return { mutationMs, rebuildMs, hitMs };
}

async function main(): Promise<void> {
  const tier = process.env.APP_TEST_DATA;
  if (tier !== 'quality' && tier !== 'perf')
    throw new Error('Set APP_TEST_DATA to quality or perf.');
  const dialect = organizationFixtureDialect(tier);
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
              write: [],
              readBack:
                '/api/organization/departmentSources/contracts.list/options',
              boundary: 'container',
            },
            {
              entity: 'departments',
              id: teamId,
              markers: ['Quality Engineering'],
              read: ['manager', 'reader', 'members-reader'],
              write: ['manager'],
              readBack: '/api/organization/departments',
              boundary: 'container',
            },
            {
              entity: 'positions',
              id: id(10002),
              markers: ['Quality Engineering'],
              read: ['manager', 'reader', 'members-reader'],
              write: ['manager'],
              readBack: '/api/organization/departments',
              boundary: 'container',
            },
            {
              entity: 'assignments',
              id: id(30000),
              markers: ['Organization reader'],
              read: ['manager', 'reader', 'members-reader'],
              write: ['manager'],
              readBack: `/api/organization/departments/${teamId}/members`,
              boundary: 'container',
            },
          ],
          bindings: {
            values: {
              source: 'contracts.list',
              departmentId: teamId,
              userId: readerId ?? userId(1),
              q: 'Quality Engineering',
            },
            writes: {
              'POST /api/organization/departmentSources/{source}/resolveNames':
                { ids: [teamId] },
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
              // The protected member keeps heading the team and also joins Quality Operations.
              'PUT /api/organization/users/{userId}/departments': {
                rows: [
                  { departmentId: teamId, isMain: true, isHead: true },
                  { departmentId: staffId, isMain: false, isHead: false },
                ],
              },
              // The spare account, without a department, gets the team as its primary department.
              'POST /api/organization/members/transfer': {
                userIds: [spareId ?? userId(1)],
                departmentId: teamId,
                previousMain: 'keep',
              },
            },
            paths: {
              'DELETE /api/organization/departments/{departmentId}': {
                departmentId: staffId,
              },
            },
          },
          // Each page opens with its own page access and shows data with `organization:read`. Changing departments and
          // adding members need `organization:manage` on top of it, and never the Users plugin's read permission: the
          // picker lists people through `/organization/members`.
          declarations: [
            // The API document has no single action for these application-defined sources.
            {
              resource:
                'GET /api/organization/departmentSources/{source}/options',
              action: 'contracts/view',
            },
            {
              resource:
                'POST /api/organization/departmentSources/{source}/resolveNames',
              action: 'contracts/view',
            },
            {
              resource: '/settings/organization/departments',
              action: 'page:settings.organization.departments/access',
            },
            {
              resource: '/settings/organization/members',
              action: 'page:settings.organization.members/access',
            },
          ],
        },
        null,
        2,
      ),
    );
    const seedMs = Math.round(performance.now() - seedStarted);
    if (tier === 'perf') {
      const { mutationMs, rebuildMs, hitMs } =
        await benchmarkOrganizationQueries(app);
      const service = app.application.container.resolve(
        organizationServiceToken,
      );
      // The department list reads every member through the authentication plugin's user service.
      const users = app.application.container.resolve(
        userAdministrationServiceToken,
      );
      const listStarted = performance.now();
      const listed = await service.read((model, connection) =>
        listDepartments(model, users.withConnection(connection), false),
      );
      const listMs = Math.round(performance.now() - listStarted);
      if (!listed.some(({ memberCount }) => memberCount > 0))
        throw new Error('Expected the department list to count members.');
      // The member list of the root with its sub-departments covers every generated person.
      const membersStarted = performance.now();
      const page = await service.read((model, connection) =>
        listMembers(model, users.withConnection(connection), rootId, {
          includeDescendants: true,
          page: 1,
          pageSize: 20,
        }),
      );
      const membersMs = Math.round(performance.now() - membersStarted);
      // The first page of All people, and of the people without a department, each with both tab counts.
      const allPeople = async (unassigned: boolean) => {
        const started = performance.now();
        const result = await service.read((model, connection) =>
          listAllMembers(model, users.withConnection(connection), {
            unassigned,
            page: 1,
            pageSize: 20,
          }),
        );
        return { ms: Math.round(performance.now() - started), result };
      };
      const everyone = await allPeople(false);
      const unassigned = await allPeople(true);
      if (everyone.result.meta.counts.all !== entities.users.length)
        throw new Error('Expected All people to count every person.');
      console.log(
        JSON.stringify({
          tier,
          seedMs,
          mutationMs,
          dialect,
          rebuildMs,
          hitMs,
          listMs,
          membersMs,
          memberTotal: page.meta.total,
          allPeopleMs: everyone.ms,
          unassignedMs: unassigned.ms,
          unassignedTotal: unassigned.result.meta.total,
          departments: entities.departments.length,
          positions: entities.positions.length,
          users: entities.users.length,
          assignments: entities.assignments.length,
        }),
      );
      if (
        mutationMs > 1000 ||
        rebuildMs > 200 ||
        (dialect === 'sqlite' && hitMs > 1)
      )
        process.exitCode = 1;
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

if (import.meta.main) await main();
