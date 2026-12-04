import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import {
  signIn,
  type TestSession,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { TABLE_VIEWS_RESOURCE } from '@nocobase/app-plugin-table-views/server';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createStandaloneServer } from '../../server/standalone.js';
import { resetProcurement } from '../../server/providers/procurement-reset.js';
import { createTableViewsServer } from '../fixtures/table-views-server.js';

const config = {
  logging: { enabled: false },
  app: { publicOrigin: 'http://localhost' },
  auth: {
    secret: 'test-auth-secret-at-least-32-characters',
    emailAndPassword: { disableSignUp: false },
  },
};
const write = (input: unknown, method = 'POST') => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  },
  ...(input === undefined ? {} : { body: JSON.stringify(input) }),
});
const table = 'procurement.requests';
const view = (filters: unknown[] = []) => ({
  version: 1,
  columns: [
    { id: 'title', visible: true },
    { id: 'status', visible: true },
    { id: 'totalMinor', visible: false },
  ],
  freezeFirst: false,
  freezeCount: 1,
  sort: [{ id: 'createdAt', desc: false }],
  filters,
  density: 'compact',
  pageSize: 50,
});

/** `applicant` and `reviewer` hold the procurement roles; `customizer` and `publisher` also hold table settings. */
async function people(app: TestApp) {
  const authz = app.application.container.resolve(authorizationToken);
  const operations = (...actions: string[]) => [
    {
      resource: TABLE_VIEWS_RESOURCE,
      actions: actions.map((action) => ({ action })),
    },
  ];
  const caseId = randomUUID().slice(0, 8);
  for (const [key, grants] of [
    ['customize', operations('customize')],
    ['publish', operations('customize', 'publish')],
  ] as const)
    await authz.permissionSets.create({ key: `${key}-${caseId}`, grants });
  const sessions: Record<string, TestSession> = {};
  for (const [name, sets] of [
    ['applicant', ['procurement-applicant']],
    ['reviewer', ['procurement-reviewer']],
    ['customizer', ['procurement-applicant', `customize-${caseId}`]],
    ['publisher', ['procurement-applicant', `publish-${caseId}`]],
    ['member', []],
  ] as const) {
    const credentials = {
      name,
      email: `${name}-${caseId}@procurement.example.test`,
      password: 'test-procurement-password',
    };
    expect(
      (await app.request('/auth/sign-up/email', write(credentials))).status,
    ).toBe(200);
    sessions[name] = await signIn(app, credentials);
    for (const permissionSet of sets)
      await authz.permissionSets.assign({
        id: randomUUID(),
        permissionSet,
        subject: { type: 'user', id: sessions[name].user.id },
      });
  }
  return sessions;
}

const it = createAppTest({
  createServer: createStandaloneServer,
  connections: ['main', 'analytics'],
  config,
});

it('adds no table, route or permission to the procurement list when it is not registered', async ({
  testApp,
}) => {
  const { applicant } = await people(testApp);
  // No migration of the plugin ran, so its table does not exist.
  await expect(
    testApp.connection.query.selectFrom('tableViews').selectAll().execute(),
  ).rejects.toThrow(/tableViews|table_views/u);
  // The same query on the registered application succeeds (below), so the refusal is the missing table.
  for (const path of [`/tableViewSettings?table=${table}`, '/procurementTable'])
    expect((await applicant.fetch(path)).status).toBe(404);
  expect((await applicant.fetch('/procurement')).status).toBe(200);
  const document = await generateApiDocument(testApp.application, {
    info: { title: 'Examples', version: 'test' },
  });
  expect(
    Object.keys(document.paths ?? {}).filter((path) =>
      /tableView|procurementTable/u.test(path),
    ),
  ).toEqual([]);
});

const test = createAppTest({
  createServer: createTableViewsServer,
  connections: ['main', 'analytics'],
  config,
}).extend<{ resetData: void }>({
  resetData: [
    async ({ testApp }, use) => {
      await resetProcurement(testApp.connection, false);
      await use(undefined);
    },
    { auto: true },
  ],
});

test('declares the table list for the API document', async ({ testApp }) => {
  expect(
    await testApp.connection.query
      .selectFrom('tableViews')
      .selectAll()
      .execute(),
  ).toEqual([]);
  expect(findUndeclaredApiRoutes(testApp.application)).toEqual([]);
  const document = await generateApiDocument(testApp.application, {
    info: { title: 'Examples', version: 'test' },
  });
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  expect(document.paths?.['/api/procurementTable']?.get).toBeTruthy();
});

test('lists rows with the table conditions, search and sort inside the procurement scope', async ({
  testApp,
}) => {
  const { applicant, customizer, member } = await people(testApp);
  const record = (
    applicantId: string,
    title: string,
    status: string,
    createdAt: string,
  ) =>
    testApp.connection.query
      .insertInto('procurementRequests')
      .values({
        id: randomUUID(),
        title,
        applicantId,
        reviewerId: null,
        supplierId: null,
        status,
        statusChangedAt: new Date(createdAt),
        lifecycleVersion: 0,
        totalMinor: 100,
        createdAt: new Date(createdAt),
      })
      .execute();
  await record(applicant.user.id, 'Paper', 'draft', '2026-01-01T00:00:00Z');
  await record(applicant.user.id, 'Pens', 'approved', '2026-01-02T00:00:00Z');
  await record(applicant.user.id, 'Paint', 'approved', '2026-01-03T00:00:00Z');
  await record(
    customizer.user.id,
    'Pencils',
    'approved',
    '2026-01-04T00:00:00Z',
  );
  const titles = async (query: string, session = applicant) => {
    const response = await session.fetch(`/procurementTable?${query}`);
    expect(response.status).toBe(200);
    return ((await response.json()) as { data: { title: string }[] }).data.map(
      (row) => row.title,
    );
  };
  expect(await titles('')).toEqual(['Paint', 'Pens', 'Paper']);
  expect(
    await titles(
      new URLSearchParams({
        filter: JSON.stringify([
          { field: 'status', op: 'eq', value: 'approved' },
        ]),
        orderBy: 'createdAt',
      }).toString(),
    ),
  ).toEqual(['Pens', 'Paint']);
  expect(await titles('search=Pa')).toEqual(['Paint', 'Paper']);
  const refused = await applicant.fetch(
    `/procurementTable?${new URLSearchParams({ filter: JSON.stringify([{ field: 'totalMinor', op: 'gte', value: 1 }]) })}`,
  );
  expect(refused.status).toBe(400);
  expect(await refused.json()).toMatchObject({
    error: { reason: 'TABLE_VIEW_FIELD_NOT_ALLOWED' },
  });
  expect((await member.fetch('/procurementTable')).status).toBe(403);
});

test('lets each role open, change and publish the settings it holds', async ({
  testApp,
}) => {
  const { applicant, reviewer, customizer, publisher, member } =
    await people(testApp);
  const settings = async (session: TestSession) => {
    const response = await session.fetch(`/tableViewSettings?table=${table}`);
    expect(response.status).toBe(200);
    return (
      (await response.json()) as {
        data: { canCustomize: boolean; canPublish: boolean };
      }
    ).data;
  };
  expect(await settings(applicant)).toMatchObject({
    canCustomize: false,
    canPublish: false,
  });
  expect(await settings(reviewer)).toMatchObject({ canCustomize: false });
  expect(await settings(customizer)).toMatchObject({
    canCustomize: true,
    canPublish: false,
  });
  expect(await settings(publisher)).toMatchObject({
    canCustomize: true,
    canPublish: true,
  });
  expect((await member.fetch(`/tableViewSettings?table=${table}`)).status).toBe(
    403,
  );
  const save = (session: TestSession) =>
    session.fetch(
      '/tableViewSettings',
      write({ table, config: view() }, 'PUT'),
    );
  expect((await save(applicant)).status).toBe(403);
  expect((await save(customizer)).status).toBe(200);
  expect(
    (
      await customizer.fetch(
        '/tableViewDefaults',
        write({ table, config: view() }, 'PUT'),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await publisher.fetch(
        '/tableViewDefaults',
        write(
          {
            table,
            config: view([{ field: 'status', op: 'eq', value: 'approved' }]),
          },
          'PUT',
        ),
      )
    ).status,
  ).toBe(200);
  const everyone = await applicant.fetch(`/tableViewSettings?table=${table}`);
  expect(await everyone.json()).toMatchObject({
    data: {
      personal: null,
      tableDefault: {
        config: { filters: [{ field: 'status', value: 'approved' }] },
      },
    },
  });
});

test('lists the two operations under Business on Roles and permissions', async ({
  testApp,
}) => {
  const authz = testApp.application.container.resolve(authorizationToken);
  const caseId = randomUUID();
  const credentials = {
    name: 'admin',
    email: `admin-${caseId}@procurement.example.test`,
    password: 'test-procurement-password',
  };
  await testApp.request('/auth/sign-up/email', write(credentials));
  const admin = await signIn(testApp, credentials);
  await authz.permissionSets.assign({
    id: randomUUID(),
    permissionSet: 'root',
    subject: { type: 'user', id: admin.user.id },
  });
  const response = await admin.fetch('/authorization/permissionSets/options');
  expect(response.status).toBe(200);
  const { data } = (await response.json()) as {
    data: {
      sections: {
        name: string;
        subsections: { name: string; resources: { id: string }[] }[];
      }[];
    };
  };
  expect(
    data.sections
      .find((section) => section.name === 'business')
      ?.subsections.find((entry) => entry.name === 'tableViews')
      ?.resources.map((resource) => resource.id),
  ).toEqual([TABLE_VIEWS_RESOURCE.id]);
});
