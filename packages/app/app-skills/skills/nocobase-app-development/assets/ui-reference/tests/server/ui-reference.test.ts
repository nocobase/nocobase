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
const write = (body: unknown, method = 'POST'): RequestInit => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': key(),
  },
  body: body === undefined ? undefined : JSON.stringify(body),
});

test('gates every route with the page grant and validates projects', async ({
  testApp,
  request,
}) => {
  expect((await request('/uiReferenceProjects')).status).toBe(401);
  const member = {
    email: 'ui-reference-member@example.test',
    password: 'test-member-password',
    name: 'Member',
  };
  await request('/auth/sign-up/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify(member),
  });
  const denied = await signIn(testApp, member);
  expect((await denied.fetch('/uiReferenceProjects')).status).toBe(403);
  expect(
    (await denied.fetch('/uiReferenceProjects', write({ name: 'Denied' })))
      .status,
  ).toBe(403);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  for (const body of [
    { name: '  ' },
    { name: 'Dated', dueDate: '2027/01/15' },
    { name: 'Priced', amount: 1.234 },
    { name: 'Negative', amount: -1 },
  ])
    expect(
      (await admin.fetch('/uiReferenceProjects', write(body))).status,
    ).toBe(400);
  const created = (await (
    await admin.fetch(
      '/uiReferenceProjects',
      write({
        name: ' Alpha ',
        owner: '',
        dueDate: '2027-01-15',
        amount: 1200.5,
        description: '  ',
      }),
    )
  ).json()) as { data: { id: string } };
  // No status: the settings' default; empty optional text is stored as null.
  expect(created.data).toMatchObject({
    name: 'Alpha',
    status: 'planning',
    owner: null,
    dueDate: '2027-01-15',
    amount: 1200.5,
    description: null,
  });
  const path = `/uiReferenceProjects/${created.data.id}`;
  expect(
    await (
      await admin.fetch(
        path,
        write({ name: 'Alpha', status: 'done', amount: null }, 'PATCH'),
      )
    ).json(),
  ).toMatchObject({ data: { status: 'done', amount: null } });
});

test('filters, sorts, saves settings card by card and exports a project to a file in the background', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const tag = randomUUID().slice(0, 8);
  for (const [name, amount, status] of [
    ['Gamma', 300, 'active'],
    ['Alpha', 100, 'planning'],
    ['Beta', 200, 'active'],
  ] as const)
    await admin.fetch(
      '/uiReferenceProjects',
      write({ name: `${tag} ${name}`, amount, status }),
    );
  const names = async (query: string) =>
    (
      (await (
        await admin.fetch(`/uiReferenceProjects?q=${tag}&${query}`)
      ).json()) as {
        data: { name: string }[];
      }
    ).data.map((row) => row.name.slice(tag.length + 1));
  expect(await names('sort=amount&order=desc')).toEqual([
    'Gamma',
    'Beta',
    'Alpha',
  ]);
  expect(await names('status=active&sort=name')).toEqual(['Beta', 'Gamma']);
  expect((await admin.fetch('/uiReferenceProjects?sort=owner')).status).toBe(
    400,
  );

  expect(
    await (
      await admin.fetch(
        '/uiReferenceProjects/settings',
        write({ defaultStatus: 'active' }, 'PATCH'),
      )
    ).json(),
  ).toEqual({ data: { defaultStatus: 'active', exportPrefix: 'project' } });
  expect(
    (
      await admin.fetch(
        '/uiReferenceProjects/settings',
        write({ exportPrefix: 'Bad Prefix' }, 'PATCH'),
      )
    ).status,
  ).toBe(400);
  await admin.fetch(
    '/uiReferenceProjects/settings',
    write({ exportPrefix: 'acme' }, 'PATCH'),
  );
  const project = (await (
    await admin.fetch(
      '/uiReferenceProjects',
      write({ name: `${tag} Export`, description: '=1+1' }),
    )
  ).json()) as { data: { id: string; status: string } };
  expect(project.data.status).toBe('active');
  const path = `/uiReferenceProjects/${project.data.id}`;
  expect(await (await admin.fetch(`${path}/attachments`)).json()).toEqual({
    data: [],
  });
  expect((await admin.fetch(`${path}/exports`, write(undefined))).status).toBe(
    200,
  );
  await expect
    .poll(async () => {
      const exports = (await (await admin.fetch(`${path}/exports`)).json()) as {
        data: { status: string; processed: number; total: number }[];
      };
      return exports.data[0];
    })
    .toMatchObject({ status: 'completed', processed: 6, total: 6 });
  const files = (await (await admin.fetch(`${path}/attachments`)).json()) as {
    data: { id: string; name: string }[];
  };
  expect(files.data).toHaveLength(1);
  expect(files.data[0]!.name).toMatch(/^acme-[0-9a-f]{8}\.csv$/u);
  const file = await admin.fetch(
    `${path}/attachments/${files.data[0]!.id}/file`,
  );
  expect(file.headers.get('content-disposition')).toContain('attachment');
  // A cell starting with a formula character is neutralized.
  expect(await file.text()).toContain(`"Description","'=1+1"`);
  expect(
    (await admin.fetch(`${path}/attachments/${randomUUID()}/file`)).status,
  ).toBe(404);
});
