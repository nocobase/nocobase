import { randomUUID } from 'node:crypto';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { actionAccess, pageAccess } from '@nocobase/authorization/core';
import { definePermissionSet } from '@nocobase/authorization/permission-sets';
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
    agents: { cli: { enabled: true } },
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

test('gates the shared dataset with separate read and management actions and validates projects', async ({
  app,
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
  const session = await signIn(testApp, member);
  const sets = app.container.resolve(authorizationToken).permissionSets;
  const subject = { type: 'user', id: session.user.id };
  const pageOnly = definePermissionSet('example-browser')
    .grant(pageAccess('ui-reference'))
    .build();
  await sets.create(pageOnly);
  await sets.assign({ permissionSet: pageOnly.key, subject });
  expect((await session.fetch('/uiReferenceProjects')).status).toBe(403);
  expect(
    (await session.fetch('/uiReferenceProjects', write({ name: 'Denied' })))
      .status,
  ).toBe(403);
  const reader = definePermissionSet('example-reader')
    .grant(actionAccess('uiReference', 'read'))
    .build();
  await sets.create(reader);
  await sets.assign({ permissionSet: reader.key, subject });
  expect((await session.fetch('/uiReferenceProjects')).status).toBe(200);
  expect(
    (await session.fetch('/uiReferenceProjects', write({ name: 'Denied' })))
      .status,
  ).toBe(403);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  // The list and detail reads are the Agent's read commands, offered to whoever holds `uiReference/read`.
  const manifest = await admin.fetch('/cli/manifest');
  expect(manifest.status).toBe(200);
  expect(await manifest.json()).toMatchObject({
    data: {
      commands: expect.arrayContaining(
        ['projects:list', 'projects:get', 'tasks:list', 'tasks:get'].map(
          (command) =>
            expect.objectContaining({
              id: `ui-reference:${command}`,
              action: 'uiReference/read',
            }),
        ),
      ),
    },
  });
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
      await admin.fetch(path, write({ name: 'Alpha', amount: null }, 'PATCH'))
    ).json(),
  ).toMatchObject({ data: { status: 'planning', amount: null } });
  // The form cannot change the status; the status flow does, one allowed step at a time, into the history.
  expect(
    (await admin.fetch(path, write({ name: 'Alpha', status: 'done' }, 'PATCH')))
      .status,
  ).toBe(400);
  const complete = await admin.fetch(
    `${path}/transitions`,
    write({ transition: 'complete' }),
  );
  expect(complete.status).toBe(400);
  expect(await complete.json()).toMatchObject({
    error: { reason: 'TRANSITION_NOT_ALLOWED' },
  });
  for (const transition of ['start', 'complete'])
    await admin.fetch(`${path}/transitions`, write({ transition }));
  expect(await (await admin.fetch(path)).json()).toMatchObject({
    data: { status: 'done' },
  });
  const history = (await (await admin.fetch(`${path}/history`)).json()) as {
    data: { fromStatus: string | null; toStatus: string; transition: string }[];
  };
  expect(
    history.data.map(({ fromStatus, toStatus, transition }) => [
      transition,
      fromStatus,
      toStatus,
    ]),
  ).toEqual([
    ['complete', 'active', 'done'],
    ['start', 'planning', 'active'],
    ['create', null, 'planning'],
  ]);
  expect(await (await admin.fetch(`${path}/files`)).json()).toEqual({
    data: [],
  });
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
  ).toEqual({
    data: {
      defaultStatus: 'active',
      exportPrefix: 'project',
      defaultOwner: null,
    },
  });
  // A status a project cannot start in is not a default.
  expect(
    (
      await admin.fetch(
        '/uiReferenceProjects/settings',
        write({ defaultStatus: 'done' }, 'PATCH'),
      )
    ).status,
  ).toBe(400);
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

test('replaces a budget with its total as the amount, batch-edits projects, and keeps a wizard draft per person', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const tag = randomUUID().slice(0, 8);
  const create = async (name: string) =>
    (
      (await (
        await admin.fetch(
          '/uiReferenceProjects',
          write({ name: `${tag} ${name}` }),
        )
      ).json()) as { data: { id: string } }
    ).data.id;
  const first = await create('First');
  const second = await create('Second');
  const budget = `/uiReferenceProjects/${first}/budget`;
  expect(
    (
      await admin.fetch(
        budget,
        write({ lines: [{ item: 'Bad', quantity: 0, unitPrice: 1 }] }, 'PUT'),
      )
    ).status,
  ).toBe(400);
  // Counted in cents: 3 × 0.10 + 1.5 × 19.99 = 30.285, rounded per line to 0.30 + 29.99.
  const saved = (await (
    await admin.fetch(
      budget,
      write(
        {
          lines: [
            { item: 'Bolts', quantity: 3, unitPrice: 0.1 },
            { item: ' Labour ', quantity: 1.5, unitPrice: 19.99 },
          ],
        },
        'PUT',
      ),
    )
  ).json()) as { data: { lines: { item: string }[]; total: number } };
  expect(saved.data.total).toBe(30.29);
  expect(saved.data.lines.map((line) => line.item)).toEqual([
    'Bolts',
    'Labour',
  ]);
  expect(
    await (await admin.fetch(`/uiReferenceProjects/${first}`)).json(),
  ).toMatchObject({ data: { amount: 30.29 } });

  const missing = randomUUID();
  expect(
    await (
      await admin.fetch(
        '/uiReferenceProjects/batch',
        write({
          ids: [first, second, missing],
          values: { dueDate: '2027-03-01' },
        }),
      )
    ).json(),
  ).toEqual({ data: { updated: 2, missing: [missing] } });
  expect(
    (
      await admin.fetch(
        '/uiReferenceProjects/batch',
        write({ ids: [first], values: { status: 'done' } }),
      )
    ).status,
  ).toBe(400);
  await admin.fetch(
    '/uiReferenceProjects/batch',
    write({ ids: [second], values: { owner: '  ' } }),
  );
  expect(
    await (await admin.fetch(`/uiReferenceProjects/${second}`)).json(),
  ).toMatchObject({ data: { dueDate: '2027-03-01', owner: null } });

  const draft = '/uiReferenceProjects/drafts/current';
  expect(await (await admin.fetch(draft)).json()).toEqual({ data: null });
  await admin.fetch(
    draft,
    write({ step: 1, values: { name: `${tag} Wizard`, amount: '' } }, 'PUT'),
  );
  expect(await (await admin.fetch(draft)).json()).toMatchObject({
    data: { step: 1, values: { name: `${tag} Wizard` } },
  });
  const completed = (await (
    await admin.fetch(`${draft}/complete`, write({ name: `${tag} Wizard` }))
  ).json()) as { data: { id: string; name: string } };
  expect(completed.data.name).toBe(`${tag} Wizard`);
  // Creating the project removed the draft.
  expect(await (await admin.fetch(draft)).json()).toEqual({ data: null });

  const overview = (await (
    await admin.fetch('/uiReferenceProjects/overview')
  ).json()) as { data: { projects: { status: string; count: number }[] } };
  // The three projects above, whatever status the settings start them in.
  expect(
    overview.data.projects.reduce((sum, group) => sum + group.count, 0),
  ).toBeGreaterThanOrEqual(3);
});

test('links tasks to an existing project and moves them through their statuses', async ({
  testApp,
  connection,
  request,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const tag = randomUUID().slice(0, 8);
  const project = (
    (await (
      await admin.fetch('/uiReferenceProjects', write({ name: `${tag} Home` }))
    ).json()) as { data: { id: string } }
  ).data.id;
  expect(
    (
      await admin.fetch(
        '/uiReferenceTasks',
        write({ title: 'Orphan', projectId: randomUUID() }),
      )
    ).status,
  ).toBe(400);
  const task = (await (
    await admin.fetch(
      '/uiReferenceTasks',
      write({ title: `${tag} Task`, projectId: project, assigneeId: null }),
    )
  ).json()) as { data: { id: string } };
  // Only people holding the assignee role can be assigned, and only they are listed.
  const email = `${tag}@example.test`;
  await request('/auth/sign-up/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify({
      email,
      password: 'test-member-password',
      name: `${tag} Member`,
    }),
  });
  const members = await connection
    .repository<{ id: string; name: string }>('user')
    .findMany({ filter: { email }, limit: 1 });
  const adminUser = members[0]!;
  expect(
    (
      await admin.fetch(
        `/uiReferenceTasks/${task.data.id}`,
        write(
          {
            title: `${tag} Task`,
            projectId: project,
            assigneeId: adminUser.id,
          },
          'PATCH',
        ),
      )
    ).status,
  ).toBe(400);
  expect(
    await (await admin.fetch('/uiReferenceTasks/assignees')).json(),
  ).toEqual({
    data: [],
  });
  await connection
    .repository('authorizationPermissionSetAssignments')
    .createOne({
      values: {
        id: randomUUID(),
        permissionSetKey: 'ui-reference-member',
        subjectType: 'user',
        subjectId: adminUser.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });
  expect(
    await (await admin.fetch('/uiReferenceTasks/assignees')).json(),
  ).toEqual({
    data: [{ id: adminUser.id, name: adminUser.name }],
  });
  const other = (
    (await (
      await admin.fetch('/uiReferenceProjects', write({ name: `${tag} Other` }))
    ).json()) as { data: { id: string } }
  ).data.id;
  expect(
    await (
      await admin.fetch(
        `/uiReferenceTasks/${task.data.id}`,
        write(
          {
            title: `${tag} Task`,
            projectId: project,
            assigneeId: adminUser.id,
            relatedProjectIds: [other, project],
          },
          'PATCH',
        ),
      )
    ).json(),
  ).toMatchObject({
    data: {
      assigneeId: adminUser.id,
      assignee: adminUser.name,
      // The task's own project is not linked twice.
      relatedProjects: [{ id: other, name: `${tag} Other` }],
    },
  });
  // A cancelled project can no longer be chosen.
  await admin.fetch(
    `/uiReferenceProjects/${other}/transitions`,
    write({ transition: 'cancel' }),
  );
  expect(
    (
      await admin.fetch(
        `/uiReferenceTasks/${task.data.id}`,
        write(
          { title: `${tag} Task`, projectId: other, assigneeId: null },
          'PATCH',
        ),
      )
    ).status,
  ).toBe(400);
  expect(
    await (await admin.fetch(`/uiReferenceTasks/${task.data.id}`)).json(),
  ).toMatchObject({
    data: {
      status: 'open',
      assignee: adminUser.name,
      projectId: project,
      projectName: `${tag} Home`,
    },
  });
  expect(
    await (
      await admin.fetch(
        `/uiReferenceTasks/${task.data.id}/status`,
        write({ status: 'blocked' }),
      )
    ).json(),
  ).toMatchObject({ data: { status: 'blocked' } });
  const listed = (await (
    await admin.fetch(`/uiReferenceTasks?q=${tag}&status=blocked`)
  ).json()) as { data: { id: string }[]; meta: { total: number } };
  expect(listed.data.map((row) => row.id)).toEqual([task.data.id]);
  expect(
    (
      await admin.fetch(
        `/uiReferenceTasks/${randomUUID()}/status`,
        write({ status: 'done' }),
      )
    ).status,
  ).toBe(404);
});
