import { randomUUID } from 'node:crypto';

import { signIn } from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
  generateApiDocument,
} from '@nocobase/app-server/router';
import { createAppTest, type TestApp } from '@nocobase/app-testing/server';
import { databaseManagerToken } from '@nocobase/db';

type App = Parameters<typeof findUndeclaredApiRoutes>[0];
import { expect } from 'vitest';

import {
  TABLE_VIEWS_RESOURCE,
  tableViewOperations,
} from '../../server/index.js';
import {
  systemViewConfig,
  type TableViewConfig,
  type TableViewSettings,
} from '../../shared/table-views.js';
import {
  createStandaloneServer,
  ordersSource,
  readOrders,
} from '../fixtures/app.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

type Session = Awaited<ReturnType<typeof signIn>>;
const table = ordersSource.key;

/** An operation key, as the browser's submissions make them. */
const operationKey = () => `${Date.now()}.${randomUUID()}`;
const write = (body?: unknown, method = 'PUT', key = operationKey()) => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': key,
  },
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
const config = (overrides: Partial<TableViewConfig> = {}): TableViewConfig => ({
  ...systemViewConfig([{ id: 'title' }, { id: 'status' }, { id: 'note' }]),
  ...overrides,
});

/**
 * Signs up one person per role: `reader` may open the orders list, `customizer` may also use table settings,
 * `publisher` may also set everyone's default, `outsider` holds nothing.
 */
async function people(app: App, testApp: TestApp) {
  const authz = app.container.resolve(authorizationToken);
  const read = { resource: readOrders.resource, actions: [{ action: 'read' }] };
  const operations = (...actions: string[]) => ({
    resource: TABLE_VIEWS_RESOURCE,
    actions: actions.map((action) => ({ action })),
  });
  const roles = {
    reader: [read],
    customizer: [read, operations('customize')],
    publisher: [read, operations('customize', 'publish')],
    outsider: [],
    root: [],
  };
  const sessions = {} as Record<keyof typeof roles, Session>;
  for (const [role, grants] of Object.entries(roles) as [
    keyof typeof roles,
    (typeof roles)[keyof typeof roles],
  ][]) {
    const name = `${role}${randomUUID().slice(0, 8)}`;
    const email = `${name}@example.com`;
    const password = 'table-views-test-only-password';
    const created = await testApp.request('/auth/sign-up/email', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        origin: 'http://localhost',
      },
      body: JSON.stringify({ name, email, password }),
    });
    expect(created.status).toBe(200);
    const session = await signIn(testApp, { email, password });
    // `root` is the application's unrestricted set, which holds every grant without listing any.
    const key = role === 'root' ? 'root' : name;
    if (role !== 'root') await authz.permissionSets.create({ key, grants });
    await authz.permissionSets.assign({
      subject: { type: 'user', id: String(session.user.id) },
      permissionSet: key,
    });
    sessions[role] = session;
  }
  return sessions;
}

const settingsOf = async (session: Session): Promise<TableViewSettings> => {
  const response = await session.fetch(`/tableViewSettings?table=${table}`);
  expect(response.status).toBe(200);
  return ((await response.json()) as { data: TableViewSettings }).data;
};
const save = (session: Session, body: TableViewConfig, key?: string) =>
  session.fetch(
    '/tableViewSettings',
    write({ table, config: body }, 'PUT', key),
  );
const reset = (session: Session) =>
  session.fetch(
    `/tableViewSettings?table=${table}`,
    write(undefined, 'DELETE'),
  );
const saveDefault = (session: Session, body: TableViewConfig) =>
  session.fetch('/tableViewDefaults', write({ table, config: body }));
const resetDefault = (session: Session) =>
  session.fetch(
    `/tableViewDefaults?table=${table}`,
    write(undefined, 'DELETE'),
  );

/** The stored rows of the table, as the database holds them. */
const rows = (app: App) =>
  app.container
    .resolve(databaseManagerToken)
    .connection()
    .repository('tableViews')
    .findMany({ filter: { tableKey: table } }) as Promise<
    { scope: string; ownerId: string }[]
  >;

test('declares every route for the API document', async ({ app }) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const document = await generateApiDocument(app, {
    info: { title: 'Table views', version: 'test' },
  });
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
  expect(document.paths?.['/api/tableViewSettings']?.put).toMatchObject({
    'x-cli': { action: 'tableViews/customize' },
  });
});

test('answers only signed-in people who may open a registered table', async ({
  app,
  testApp,
  request,
}) => {
  const { reader, outsider } = await people(app, testApp);
  expect((await request(`/tableViewSettings?table=${table}`)).status).toBe(401);
  const unknown = await reader.fetch(
    '/tableViewSettings?table=fixture.unknown',
  );
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toMatchObject({
    error: { reason: 'TABLE_NOT_FOUND' },
  });
  expect(
    (await outsider.fetch(`/tableViewSettings?table=${table}`)).status,
  ).toBe(403);
  expect((await save(outsider, config())).status).toBe(403);
});

test('refuses changes without the customize or publish permission', async ({
  app,
  testApp,
}) => {
  const { reader, customizer } = await people(app, testApp);
  expect(await settingsOf(reader)).toEqual({
    personal: null,
    tableDefault: null,
    canCustomize: false,
    canPublish: false,
  });
  const denied = await save(reader, config());
  expect(denied.status).toBe(403);
  expect(await denied.json()).toMatchObject({
    error: { reason: 'TABLE_VIEW_CUSTOMIZE_DENIED' },
  });
  expect((await reset(reader)).status).toBe(403);
  const publish = await saveDefault(customizer, config());
  expect(publish.status).toBe(403);
  expect(await publish.json()).toMatchObject({
    error: { reason: 'TABLE_VIEW_PUBLISH_DENIED' },
  });
  expect((await resetDefault(customizer)).status).toBe(403);
  expect(await rows(app)).toEqual([]);
});

test("keeps one record of a person's settings through saves, a replay and resets", async ({
  app,
  testApp,
}) => {
  const { customizer, publisher } = await people(app, testApp);
  expect((await settingsOf(customizer)).canCustomize).toBe(true);
  expect((await save(customizer, config({ density: 'compact' }))).status).toBe(
    200,
  );
  const key = operationKey();
  const second = await save(customizer, config({ pageSize: 50 }), key);
  expect(second.status).toBe(200);
  const replay = await save(customizer, config({ pageSize: 50 }), key);
  expect(replay.headers.get('Idempotency-Replayed')).toBe('true');
  expect((await settingsOf(customizer)).personal?.config.pageSize).toBe(50);
  expect(await rows(app)).toHaveLength(1);
  // Someone else's settings are their own record.
  await save(publisher, config());
  expect((await settingsOf(publisher)).personal?.config.density).toBe(
    'standard',
  );
  expect(await rows(app)).toHaveLength(2);
  for (let round = 0; round < 3; round++) {
    expect((await reset(customizer)).status).toBe(200);
    expect((await settingsOf(customizer)).personal).toBeNull();
    expect((await save(customizer, config())).status).toBe(200);
  }
  const cleared = await reset(customizer);
  expect(((await cleared.json()) as { data: unknown }).data).toMatchObject({
    scope: 'personal',
  });
  const again = await reset(customizer);
  expect(((await again.json()) as { data: unknown }).data).toBeNull();
  expect(
    (await rows(app)).filter(
      (row) => row.ownerId === String(customizer.user.id),
    ),
  ).toEqual([]);
});

test('turns two first saves at once into one record', async ({
  app,
  testApp,
}) => {
  const { customizer } = await people(app, testApp);
  const answers = await Promise.all([
    save(customizer, config({ pageSize: 10 })),
    save(customizer, config({ pageSize: 100 })),
  ]);
  expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
  expect(await rows(app)).toHaveLength(1);
});

test('refuses conditions and sort outside the allow list', async ({
  app,
  testApp,
}) => {
  const { customizer } = await people(app, testApp);
  const filtered = await save(
    customizer,
    config({ filters: [{ field: 'note', op: 'eq', value: 'x' }] }),
  );
  expect(filtered.status).toBe(400);
  expect(await filtered.json()).toMatchObject({
    error: { reason: 'TABLE_VIEW_FIELD_NOT_ALLOWED' },
  });
  const sorted = await save(
    customizer,
    config({ sort: [{ id: 'status', desc: false }] }),
  );
  expect(sorted.status).toBe(400);
  expect(await rows(app)).toEqual([]);
});

test('keeps one everyone default per table, which applies to people without settings of their own', async ({
  app,
  testApp,
}) => {
  const { publisher, customizer, reader } = await people(app, testApp);
  expect((await saveDefault(publisher, config({ pageSize: 50 }))).status).toBe(
    200,
  );
  expect((await saveDefault(publisher, config({ pageSize: 100 }))).status).toBe(
    200,
  );
  expect(await rows(app)).toEqual([
    expect.objectContaining({ scope: 'default', ownerId: '*' }),
  ]);
  expect((await settingsOf(reader)).tableDefault?.config.pageSize).toBe(100);
  await save(customizer, config({ pageSize: 10 }));
  const own = await settingsOf(customizer);
  expect(own.personal?.config.pageSize).toBe(10);
  expect(own.tableDefault?.config.pageSize).toBe(100);
  expect((await resetDefault(publisher)).status).toBe(200);
  expect((await settingsOf(reader)).tableDefault).toBeNull();
  expect(await rows(app)).toEqual([
    expect.objectContaining({ scope: 'personal' }),
  ]);
});

test('lists the two operations in the permission workspace', async ({
  app,
  testApp,
}) => {
  const { root } = await people(app, testApp);
  const response = await root.fetch('/authorization/permissionSets/options');
  expect(response.status).toBe(200);
  const { data } = (await response.json()) as {
    data: {
      sections: {
        name: string;
        subsections: {
          name: string;
          resources: {
            type: string;
            id: string;
            actions: { name: string }[];
          }[];
        }[];
      }[];
    };
  };
  const business = data.sections.find((section) => section.name === 'business');
  const subsection = business?.subsections.find(
    (entry) => entry.name === 'tableViews',
  );
  expect(subsection?.resources).toEqual([
    expect.objectContaining({
      type: tableViewOperations.customize.resource.type,
      id: tableViewOperations.customize.resource.id,
      actions: [
        expect.objectContaining({ name: 'customize' }),
        expect.objectContaining({ name: 'publish' }),
      ],
    }),
  ]);
});

test('reports oversized settings and defaults as API errors', async ({
  app,
  testApp,
}) => {
  const { publisher } = await people(app, testApp);
  for (const path of ['/tableViewSettings', '/tableViewDefaults']) {
    const response = await publisher.fetch(
      path,
      write({ table, value: 'x'.repeat(65536) }),
    );
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({
      error: { reason: 'BODY_TOO_LARGE' },
    });
  }
});
