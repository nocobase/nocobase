import { randomUUID } from 'node:crypto';
const createOperationKey = () => `${Date.now()}.${randomUUID()}`;
// @vitest-environment node
import { expect, onTestFinished } from 'vitest';
import { createAppTest } from '@nocobase/app-testing/server';
import {
  signIn,
  DEFAULT_ADMIN_CREDENTIALS,
} from '@nocobase/app-plugin-authentication/testing';
import { definePermissionSet } from '@nocobase/authorization';
import { USERS_ACTIONS } from '@nocobase/app-plugin-users/server/route-kit';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
import {
  authenticationToken,
  userAdministrationServiceToken,
} from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createStandaloneServer } from '../../server/standalone.js';

const test = createAppTest({
  createServer: createStandaloneServer,
  config: {
    app: { publicOrigin: 'http://localhost' },
    auth: { secret: 'test-auth-secret-at-least-32-characters' },
  },
});
const json = (body: unknown, method = 'POST') => ({
  method,
  headers: {
    'content-type': 'application/json',
    origin: 'http://localhost',
    'Idempotency-Key': createOperationKey(),
  },
  body: JSON.stringify(body),
});

test('saved roles control direct API access while account basics remain usable', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const sets = app.container.resolve(authorizationToken).permissionSets;
  const grants = [
    {
      resource: { type: 'resource', id: 'users' },
      actions: [
        {
          action: 'view',
          policy: { type: 'composite', scopes: { user: 'allRecords' } },
        },
      ],
    },
  ];
  const original = (await sets.get('member'))!;
  onTestFinished(async () => {
    await sets.update('member', original);
  });
  await sets.update('member', { key: 'member', grants });
  await sets.create({ key: 'reader', grants });
  const create = async (
    name: string,
    roleScopes?: Record<string, string[]>,
  ) => {
    const response = await admin.fetch(
      '/users',
      json({
        name,
        username: name,
        email: `${name}@example.test`,
        password: 'Member-test-123!',
        ...(roleScopes === undefined ? {} : { roleScopes }),
      }),
    );
    expect(response.status).toBe(201);
    return (await response.json()).data;
  };
  const member = await create('membercase');
  expect(member.roleScopes.app).toEqual(['member']);
  expect((await create('emptycase', { app: [] })).roleScopes.app).toEqual([]);
  expect(
    (await create('replacecase', { app: ['reader'] })).roleScopes.app,
  ).toEqual(['reader']);
  expect(
    (
      await create('appendcase', { app: ['member', 'reader'] })
    ).roleScopes.app.sort(),
  ).toEqual(['member', 'reader']);
  expect((await create('omittedscope', {})).roleScopes.app).toEqual(['member']);
  let session = await signIn(testApp, {
    username: 'membercase',
    password: 'Member-test-123!',
  });
  expect((await session.fetch('/users')).status).toBe(200);
  expect(
    (
      await admin.fetch(
        `/users/${member.id}`,
        json({ roleScopes: { app: [] } }, 'PATCH'),
      )
    ).status,
  ).toBe(200);
  expect((await session.fetch('/users')).status).toBe(403);
  expect(
    (
      await admin.fetch(
        `/users/${member.id}`,
        json({ name: 'Updated member' }, 'PATCH'),
      )
    ).status,
  ).toBe(200);
  expect(
    (await (await admin.fetch(`/users/${member.id}`)).json()).data.roleScopes
      .app,
  ).toEqual([]);
  session = await signIn(testApp, {
    username: 'membercase',
    password: 'Member-test-123!',
  });
  expect((await session.fetch('/users')).status).toBe(403);
  expect((await session.fetch('/users/me/preferences')).status).toBe(200);
  expect(
    (
      await session.fetch(
        `/users/${member.id}`,
        json({ roleScopes: { app: ['root'] } }, 'PATCH'),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await session.fetch(
        `/users/${admin.user.id}`,
        json({ name: 'Forbidden' }, 'PATCH'),
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await session.fetch(
        '/auth/change-password',
        json({
          currentPassword: 'Member-test-123!',
          newPassword: 'Changed-test-123!',
        }),
      )
    ).status,
  ).toBe(200);
  expect((await session.fetch('/auth/sign-out', json({}))).status).toBe(200);
  session = await signIn(testApp, {
    username: 'membercase',
    password: 'Changed-test-123!',
  });
  expect((await session.fetch('/users')).status).toBe(403);
  expect(
    (
      await admin.fetch(
        `/users/${member.id}`,
        json({ roleScopes: { app: ['reader'] } }, 'PATCH'),
      )
    ).status,
  ).toBe(200);
  expect((await session.fetch('/users')).status).toBe(200);
  const protectedRole = await admin.fetch(
    `/users/${member.id}`,
    json({ roleScopes: { app: ['root'] } }, 'PATCH'),
  );
  expect(protectedRole.status).toBe(400);
  expect((await protectedRole.json()).error.reason).toBe(
    'PROTECTED_ROLE_ASSIGNMENT',
  );
  await expect(
    sets.assign({
      subject: { type: 'authenticated', id: '*' },
      permissionSet: 'member',
    }),
  ).rejects.toThrow();
});

test('registration and trusted external identity creation receive defaults atomically', async ({
  testApp,
  app,
  connection,
}) => {
  const response = await testApp.request(
    '/auth/sign-up/email',
    json({
      name: 'Signup',
      email: 'signup@example.test',
      password: 'Signup-test-123!',
      roleScopes: { app: ['root'] },
    }),
  );
  expect(response.status).toBe(200);
  const registered = (await response.json()).user;
  const roles = async (id: string) =>
    (
      await connection.query
        .selectFrom('authorizationPermissionSetAssignments')
        .select('permissionSetKey')
        .where('subjectType', '=', 'user')
        .where('subjectId', '=', id)
        .execute()
    ).map((r) => r.permissionSetKey);
  expect(await roles(registered.id)).toEqual(['member']);
  const auth = app.container.resolve(authenticationToken);
  const context = await auth.administrationContext();
  const external = await context.internalAdapter.createUser({
    name: 'External',
    email: 'external@example.test',
    emailVerified: true,
  });
  expect(await roles(external.id)).toEqual(['member']);
  const service = await app.container
    .resolve(userAdministrationServiceToken)
    .createServiceAccount({ name: 'Service verification' });
  expect(await roles(service.id)).toEqual([]);
  const remove = auth.addUserInitializer(async () => {
    throw new Error('Synthetic initialization failure');
  });
  try {
    await expect(
      context.internalAdapter.createUser({
        name: 'Failed',
        email: 'failed@example.test',
        emailVerified: true,
      }),
    ).rejects.toThrow('Synthetic initialization failure');
    expect(
      await connection.query
        .selectFrom('user')
        .select('id')
        .where('email', '=', 'failed@example.test')
        .execute(),
    ).toEqual([]);
  } finally {
    remove();
  }
});

test('an invitation grant needs no record scope and cannot assign roles', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const authz = app.container.resolve(authorizationToken);
  const { key, grants } = definePermissionSet('recruiter')
    .grant(USERS_ACTIONS.view, { scope: 'allRecords' })
    .grant(USERS_ACTIONS.invite)
    .build();
  await authz.permissionSets.create({ key, grants });
  const username = 'recruiter';
  const password = 'Invite-test-123!';
  const account = await admin.fetch(
    '/users',
    json({
      username,
      password,
      name: 'Recruiter',
      email: 'recruiter@example.test',
      roleScopes: { app: [key] },
    }),
  );
  expect(account.status).toBe(201);
  const recruiter = await signIn(testApp, { username, password });
  const emails = ['candidate@example.test'];
  const invite = await recruiter.fetch('/users/invitations', json({ emails }));
  expect(invite.status).toBe(201);
  expect(await invite.json()).toMatchObject({
    data: [{ email: emails[0], outcome: 'invited' }],
  });
  expect(authz.resources.getAction('users', 'invite')?.dataScopes).toEqual([]);
  const withRole = await recruiter.fetch(
    '/users/invitations',
    json({
      emails: ['another@example.test'],
      roleScopes: { app: ['member'] },
    }),
  );
  expect(withRole.status).toBe(403);
});

test('invitations preserve explicit empty roles and existing account decisions', async ({
  testApp,
  app,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const users = app.container.resolve(userManagementServiceToken);
  await app.container.resolve(authorizationToken).permissionSets.create({
    key: 'invitation-reader',
    grants: [],
  });
  for (const [name, scopes, expected] of [
    ['invite-default', undefined, ['member']],
    ['invite-empty', { app: [] }, []],
    ['invite-replace', { app: ['invitation-reader'] }, ['invitation-reader']],
  ] as const) {
    const [invitation] = await users.invite({
      emails: [`${name}@example.test`],
      invitedBy: admin.user.id,
      origin: 'http://localhost',
      sendEmail: false,
      ...(scopes ? { roleScopes: scopes } : {}),
    });
    const token = invitation.inviteUrl!.split('/').at(-1)!;
    const accepted = await users.acceptInvitation({
      token,
      name,
      password: 'Invite-test-123!',
    });
    expect((await users.get(accepted.userId)).roleScopes.app).toEqual(expected);
    await expect(
      users.acceptInvitation({ token, name, password: 'Invite-test-123!' }),
    ).rejects.toThrow();
    await users.update(accepted.userId, { roleScopes: { app: [] } });
    const [again] = await users.invite({
      emails: [`${name}@example.test`],
      invitedBy: admin.user.id,
      origin: 'http://localhost',
      sendEmail: false,
    });
    expect(again.outcome).toBe('existingUser');
    expect((await users.get(accepted.userId)).roleScopes.app).toEqual([]);
  }
  const [pending] = await users.invite({
    emails: ['preaccepted@example.test'],
    invitedBy: admin.user.id,
    origin: 'http://localhost',
    sendEmail: false,
  });
  const existing = await users.create({
    name: 'Existing',
    email: 'preaccepted@example.test',
    password: 'Existing-test-123!',
    roleScopes: { app: [] },
  });
  await users.acceptInvitation(
    {
      token: pending.inviteUrl!.split('/').at(-1)!,
      name: 'Existing',
      password: 'Existing-test-123!',
    },
    existing.id,
  );
  expect((await users.get(existing.id)).roleScopes.app).toEqual([]);
  const created = await Promise.all(
    Array.from({ length: 4 }, (_, index) =>
      users.create({
        name: `Concurrent ${index}`,
        email: `concurrent-${index}@example.test`,
        password: 'Concurrent-test-123!',
        ...(index % 2 ? { roleScopes: { app: [] } } : {}),
      }),
    ),
  );
  expect(created.map((user) => user.roleScopes.app)).toEqual([
    ['member'],
    [],
    ['member'],
    [],
  ]);
});

test('limits directory queries and account changes to the records of each action', async ({
  testApp,
  app,
  connection,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const password = 'Directory-test-123!';
  const create = async (username: string, roles: string[] = []) => {
    const response = await admin.fetch(
      '/users',
      json({
        username,
        name: username,
        email: username + '@example.test',
        password,
        roleScopes: { app: roles },
      }),
    );
    expect(response.status).toBe(201);
    return (await response.json()).data.id as string;
  };
  const editable = await create('directoryeditable');
  const visible = await create('directoryvisible');
  const role = 'directory-manager';
  const scoped = (action: string, ...ids: string[]) => ({
    action,
    policy: { type: 'composite', scopes: { user: { type: 'records', ids } } },
  });
  const sets = app.container.resolve(authorizationToken).permissionSets;
  await sets.create({
    key: role,
    grants: [
      {
        resource: { type: 'resource', id: 'users' },
        actions: [
          scoped('view', editable, visible),
          scoped('edit', editable),
          scoped('assignRole', visible),
          { action: 'create' },
        ],
      },
    ],
  });
  // The operator can delegate Member only while holding it themselves.
  await create('directoryoperator', [role, 'member']);
  const operator = await signIn(testApp, {
    username: 'directoryoperator',
    password,
  });
  for (const path of ['/users', '/users/scopes/candidates']) {
    const response = await operator.fetch(path + '?pageSize=1');
    expect(response.status).toBe(200);
    const { data, meta } = await response.json();
    expect(meta.total).toBe(2);
    expect(data).toHaveLength(1);
    expect([editable, visible]).toContain(data[0].id);
  }
  expect((await operator.fetch('/users/' + admin.user.id)).status).toBe(404);
  const conditions = [
    { type: 'users', params: { userIds: [editable, admin.user.id] } },
  ];
  const resolved = await operator.fetch(
    '/users/scopes/resolve',
    json({ conditions }),
  );
  expect(await resolved.json()).toMatchObject({
    data: { userIds: [editable], total: 1 },
  });
  const preview = (subjectId: string) =>
    operator.fetch('/users/scopes/resolve', json({ conditions, subjectId }));
  expect((await preview(editable)).status).toBe(200);
  expect((await preview(visible)).status).toBe(403);
  for (const subjectId of [admin.user.id, randomUUID()]) {
    const denied = await preview(subjectId);
    expect(denied.status).toBe(404);
    expect((await denied.json()).error.reason).toBe('USER_NOT_FOUND');
  }
  const patch = (id: string, body: unknown) =>
    operator.fetch('/users/' + id, json(body, 'PATCH'));
  expect((await patch(editable, { name: 'Allowed edit' })).status).toBe(200);
  expect((await patch(visible, { name: 'Forbidden edit' })).status).toBe(403);
  const hidden = await patch(admin.user.id, { name: 'Hidden' });
  const missing = await patch(randomUUID(), { name: 'Missing' });
  expect(hidden.status).toBe(404);
  expect(missing.status).toBe(404);
  expect((await hidden.json()).error.reason).toBe(
    (await missing.json()).error.reason,
  );
  expect(
    (
      await patch(editable, {
        name: 'Mixed edit',
        roleScopes: { app: ['member'] },
      })
    ).status,
  ).toBe(403);
  await sets.create({ key: 'outside-directory', grants: [] });
  expect(
    (await patch(visible, { roleScopes: { app: ['outside-directory'] } }))
      .status,
  ).toBe(403);
  expect(
    (await patch(visible, { roleScopes: { app: ['member'] } })).status,
  ).toBe(200);
  expect(
    (await (await admin.fetch('/users/' + editable)).json()).data,
  ).toMatchObject({ name: 'Allowed edit', roleScopes: { app: [] } });

  const account = {
    name: 'New directory account',
    username: 'directorynew',
    email: 'directorynew@example.test',
    password,
    roleScopes: { app: ['member'] },
  };
  // The new account is outside Assign roles. Even the account insert must roll back.
  const deniedCreate = await operator.fetch('/users', json(account));
  expect(deniedCreate.status).toBe(403);
  expect((await deniedCreate.json()).error.reason).toBe('AUTHORIZATION_DENIED');
  expect(
    await connection.query
      .selectFrom('user')
      .select('id')
      .where('email', '=', account.email)
      .execute(),
  ).toEqual([]);
  const createRequest = json(account);
  const all = { type: 'composite', scopes: { user: 'allRecords' } };
  const changeView = (view: unknown) =>
    sets.update(role, {
      key: role,
      grants: [
        {
          resource: { type: 'resource', id: 'users' },
          actions: [
            {
              action: 'view',
              policy: { type: 'composite', scopes: { user: view } },
            },
            { action: 'create' },
            { action: 'assignRole', policy: all },
          ],
        },
      ],
    });
  await changeView('allRecords');
  expect((await operator.fetch('/users', createRequest)).status).toBe(201);
  await changeView({ type: 'records', ids: [visible] });
  expect((await operator.fetch('/users', createRequest)).status).toBe(404);
});
