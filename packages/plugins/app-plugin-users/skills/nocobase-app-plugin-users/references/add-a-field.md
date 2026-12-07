# Add a field to user management

A worked example: a `phone` shown as a column of the Users list and a line of the phone-width card, editable in New user and Edit user, loaded with the user and saved in the same request and database transaction as the rest of the form. Every file below compiled, linted and passed its tests in the Default template; follow it step by step, renaming `phone` to your field.

What changes, all application-owned:

| File                                                                                   | Change                                   |
| -------------------------------------------------------------------------------------- | ---------------------------------------- |
| `database/main/migrations/<timestamp>_create_user_profiles.ts`                         | New: the table the field is stored in    |
| `server/providers/user-profiles.ts`                                                    | New: the field's schemas, read and write |
| `server/overrides/@nocobase/app-plugin-users/routes/users/{list,get,create,update}.ts` | Ejected, a few lines added each          |
| `client/overrides/@nocobase/app-plugin-users/pages/users/{users,user-form}.tsx`        | Ejected, a few lines added each          |
| `client/locales/en-US.ts`, `zh-CN.ts` (and every other locale the application has)     | The field's label and error              |
| `tests/database/`, `tests/server/`, `tests/client/`                                    | One test file each                       |

## 1. Store the field

Put the field in an application-owned table keyed by the user's id, not in Authentication's `user` table. The plugin owns and migrates `user`, the Users service writes only the fields it knows (so a column there would need a raw write anyway), and a table of your own takes the next field without touching either plugin. Check that the table name is free, because the installed plugins' tables share the database: the verification plugin already owns `userPhones`, which this command finds:

```bash
grep -rRl --include='*.ts' --include='*.js' "createCollection('userPhones'" node_modules/@nocobase/*/database node_modules/@nocobase/*/dist/database
```

Name the migration file with the current date and a sequence number, `YYYYMMDDNNNN_<what it does>.ts`; `202612070001` below is only the example's date. Its exported `name` must equal the file name without `.ts`.

```ts
// database/main/migrations/202612070001_create_user_profiles.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

// The application's own fields of a user, one row per user that has any, keyed by the user's id. Kept out of
// Authentication's `user` table, which the plugin owns and migrates, and named apart from the verification plugin's
// `userPhones`. No foreign key: users are disabled, never deleted, and the table stays independent of the plugin's
// migration history.
const migration: MigrationDefinition = defineMigration({
  name: '202612070001_create_user_profiles',
  async up({ builder }) {
    await builder.createCollection('userProfiles', (collection) => {
      collection.string('userId', { length: 64 }).notNull();
      collection.string('phone', { length: 32 }).nullable();
      collection.primary('userId', { name: 'pk_user_profiles' });
    });
  },
  async down({ builder }) {
    await builder.dropCollection('userProfiles');
  },
});
export default migration;
```

`userId` is `string(64)` because Authentication's user ids are. The table has a row only for users that have a field set. A foreign key to `user` would make the migration's test depend on locating the authentication plugin's migrations, which sit in `database/migrations` in a workspace and `dist/database/migrations` once published.

## 2. Eject the units

```bash
pnpm nocobase plugin eject users --list
pnpm nocobase plugin eject @nocobase/app-plugin-users settingsUsers settingsUserCreate settingsUserEdit usersListUsers usersGetUser usersCreateUser usersUpdateUser
```

It writes six copies (the create and edit routes share `user-form.tsx`) and regenerates `client/overrides/index.ts` and `server/overrides/index.ts`; `--list` then ends each ejected unit's line with `, ejected to <copy path>`. The copies compile and behave exactly like the plugin's before you change them. Leave the first line of each copy and both `index.ts` files alone; if an `index.ts` was edited or lost, `pnpm nocobase plugin eject --sync` regenerates both from the copies.

## 3. One module for the field

The four routes share the field's schemas and its reads and writes, so they live in one application module that takes the connection to use: the request's for a read, the transaction's for a write. A copy imports application code by a relative path (the application has no server `#` alias), five levels up from `server/overrides/@nocobase/app-plugin-users/routes/users/`.

```ts
// server/providers/user-profiles.ts
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

/**
 * A phone number as user management sends it: digits with an optional leading `+`, spaces, dashes and parentheses.
 * An empty string clears it, which is what the user form sends for an empty field.
 */
export const PhoneInput: z.ZodString = z
  .string()
  .trim()
  .max(32)
  .regex(/^(?:\+?[0-9][0-9 ()-]*)?$/u, 'Enter a valid phone number.')
  .describe('The phone number; an empty string removes it.');

/** The phone a user record carries in responses: `null` when the user has none. */
export const PhoneField: z.ZodNullable<z.ZodString> = z
  .string()
  .nullable()
  .describe('The phone number, or null.');

/** The phones of `userIds`, from the application's `userProfiles`; a user without one is absent from the map. */
export async function readPhones(
  connection: DatabaseConnection,
  userIds: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  if (!userIds.length) return new Map();
  const rows = await connection.query
    .selectFrom('userProfiles')
    .select(['userId', 'phone'])
    .where('userId', 'in', [...userIds])
    .execute();
  return new Map(
    // `select()` types its rows loosely, so the columns are narrowed here.
    rows.flatMap((row): [string, string][] =>
      typeof row.phone === 'string' && row.phone
        ? [[String(row.userId), row.phone]]
        : [],
    ),
  );
}

/** Stores `userId`'s phone (`''` or `null` removes it). Pass the transaction of the user change it belongs to. */
export async function writePhone(
  connection: DatabaseConnection,
  userId: string,
  phone: string | null,
): Promise<string | null> {
  const value = phone || null;
  const existing = await connection.query
    .selectFrom('userProfiles')
    .select(['userId'])
    .where('userId', '=', userId)
    .executeTakeFirst();
  if (existing)
    await connection.query
      .updateTable('userProfiles')
      .set({ phone: value })
      .where('userId', '=', userId)
      .execute();
  else if (value !== null)
    await connection.query
      .insertInto('userProfiles')
      .values({ userId, phone: value })
      .execute();
  return value;
}
```

The rule is: an optional leading `+`, then a digit, then any digits, spaces, parentheses and dashes, at most 32 characters after trimming. So `+1 555 0100` and `555-0100` pass, while `(555) 0100` and `call me` are refused: start test numbers with `+` or a digit. The input accepts `''` because the form sends an empty text field as `''`; `writePhone` stores both `''` and `null` as no phone.

## 4. The four API routes

Rules for each copy: keep every middleware in place and in order, extend the plugin's schemas with `.extend()` rather than redefining them, declare the added field in the `describeRoute()` response so the API document shows it, and only add to what the endpoint accepts and returns. Each copy already imports the schemas it extends (`ManagedUserSchema`, `CreateUserInput`, `UpdateUserInput`) from `@nocobase/app-plugin-users/server/route-kit`; add only the imports below.

`list.ts` and `get.ts` read the field for the users they return. In `list.ts`:

```diff
 import { userManagementServiceToken } from '@nocobase/app-plugin-users/server/tokens';
+import { databaseManagerToken } from '@nocobase/db';
+
+import {
+  PhoneField,
+  readPhones,
+} from '../../../../../providers/user-profiles.js';
+
+const UserWithPhone = ManagedUserSchema.extend({ phone: PhoneField });

 /** `GET /api/users`: a page of users. */
 const usersListUsers: AppApiRouteContribution<AppPluginApplication> =
   defineApiRoutes(({ container }) => {
     const users = container.resolve(userManagementServiceToken);
+    const database = container.resolve(databaseManagerToken);
 ...
-          200: listResponse(ManagedUserSchema, UsersPageMeta),
+          200: listResponse(UserWithPhone, UsersPageMeta),
 ...
+        const phones = await readPhones(
+          database.connection(),
+          page.items.map((user) => user.id),
+        );
         return context.json({
-          data: page.items,
+          data: page.items.map((user) => ({
+            ...user,
+            phone: phones.get(user.id) ?? null,
+          })),
```

In `get.ts`, after the same two imports, the `UserWithPhone` line and the `database` line as `list.ts`:

```diff
-          200: dataResponse(ManagedUserSchema),
+          200: dataResponse(UserWithPhone),
 ...
-      async (context) =>
-        context.json({
-          data: await users.get(context.req.valid('param').userId),
-        }),
+      async (context) => {
+        const user = await users.get(context.req.valid('param').userId);
+        const phones = await readPhones(database.connection(), [user.id]);
+        return context.json({
+          data: { ...user, phone: phones.get(user.id) ?? null },
+        });
+      },
```

`create.ts` and `update.ts` accept the field and write it with the transaction `submitUserChange(..., { transaction: true })` hands the callback, so the user change and the field commit or roll back together. Pass the whole request body as `submitUserChange`'s third argument, so a retry with the same `Idempotency-Key` but another phone is refused rather than replayed, and give the whole body to `authorizeUserUpdate()`, which counts an added field as a profile field that needs `update`. In `create.ts`:

```diff
+import {
+  PhoneField,
+  PhoneInput,
+  writePhone,
+} from '../../../../../providers/user-profiles.js';
+
+const UserWithPhone = ManagedUserSchema.extend({ phone: PhoneField });
+const CreateUserWithPhone = CreateUserInput.extend({
+  phone: PhoneInput.optional(),
+});
 ...
-          201: dataResponse(ManagedUserSchema, 'The created user.'),
+          201: dataResponse(UserWithPhone, 'The created user.'),
 ...
-      apiValidator('json', CreateUserInput),
+      apiValidator('json', CreateUserWithPhone),
       async (context) => {
-        const input = context.req.valid('json');
+        const { phone = null, ...input } = context.req.valid('json');
         const user = await submitUserChange(
           container,
           context,
-          input,
-          (users) => users.create(input),
+          context.req.valid('json'),
+          async (users, transaction) => {
+            const created = await users.create(input);
+            return {
+              ...created,
+              phone: await writePhone(transaction, created.id, phone),
+            };
+          },
+          { transaction: true },
         );
```

In `update.ts`:

```diff
+import {
+  PhoneField,
+  PhoneInput,
+  readPhones,
+  writePhone,
+} from '../../../../../providers/user-profiles.js';
+
+const UserWithPhone = ManagedUserSchema.extend({ phone: PhoneField });
+const UpdateUserWithPhone = UpdateUserInput.extend({
+  phone: PhoneInput.nullable().optional(),
+});
 ...
-          200: dataResponse(ManagedUserSchema),
+          200: dataResponse(UserWithPhone),
 ...
-      apiValidator('json', UpdateUserInput),
+      apiValidator('json', UpdateUserWithPhone),
       async (context) => {
         const { userId } = context.req.valid('param');
-        const input = context.req.valid('json');
-        await authorizeUserUpdate(context, userId, input);
+        const { phone, ...input } = context.req.valid('json');
+        await authorizeUserUpdate(context, userId, context.req.valid('json'));
         const user = await submitUserChange(
           container,
           context,
-          input,
-          (users) => users.update(userId, input, actorOf(context)),
+          context.req.valid('json'),
+          async (users, transaction) => {
+            const updated = await users.update(userId, input, actorOf(context));
+            return {
+              ...updated,
+              phone:
+                phone === undefined
+                  ? ((await readPhones(transaction, [userId])).get(userId) ??
+                    null)
+                  : await writePhone(transaction, userId, phone),
+            };
+          },
+          { transaction: true },
         );
```

An update without `phone` keeps the stored one; `phone: null` or `''` removes it.

## 5. The two pages

`users.tsx` widens the row type, adds a column before Status, and adds a Phone line to the phone-width card of a user who has a phone (a user without one gets no empty line):

```diff
   UserCard,
+  UserCardField,
 ...
-import { useTranslation } from '@nocobase/i18n/client';
+import { APP_NS, useTranslation } from '@nocobase/i18n/client';
 ...
-type User = ManagedUser;
+type User = ManagedUser & { readonly phone: string | null };
 ...
       {
+        accessorKey: 'phone',
+        header: t('userManagement.phone', { ns: APP_NS }),
+        enableSorting: false,
+      },
+      {
         id: 'status',
 ...
-      <UserCard user={row.original} roles={assignedRoles(row.original)} />
+      <UserCard user={row.original} roles={assignedRoles(row.original)}>
+        {row.original.phone ? (
+          <UserCardField label={t('userManagement.phone', { ns: APP_NS })}>
+            {row.original.phone}
+          </UserCardField>
+        ) : null}
+      </UserCard>
     ),
-    [assignedRoles],
+    [t, assignedRoles],
```

`user-form.tsx` declares the field with `extraFields` (its value loads with the user and is sent in the same create or update request), checks it with `validate` so a bad value is marked on the field rather than at form level, and renders it:

```diff
-import { useTranslation } from '@nocobase/i18n/client';
+import { APP_NS, useTranslation } from '@nocobase/i18n/client';
 ...
-type User = ManagedUser;
+type User = ManagedUser & { readonly phone: string | null };
+
+// The same rule as the server's `PhoneInput`; empty clears the phone.
+const PHONE = /^(?:\+?[0-9][0-9 ()-]*)?$/u;
 ...
-  const form = useUserForm<User>();
+  const form = useUserForm<User, { phone: string }>({
+    extraFields: (user) => ({ phone: user?.phone ?? '' }),
+    validate: ({ phone }) =>
+      phone.trim().length <= 32 && PHONE.test(phone.trim())
+        ? undefined
+        : { phone: t('userManagement.invalidPhone', { ns: APP_NS }) },
+  });
 ...
         type='email'
         required
       />
+      <UserFormTextField
+        form={form}
+        name='phone'
+        label={t('userManagement.phone', { ns: APP_NS })}
+        type='tel'
+      />
       {form.creating && (
```

## 6. Translations

A copy renders under the plugin's route and keeps `useTranslation('@nocobase/app-plugin-users')` for the plugin's keys. Every key the application adds is the application's own: call it with `{ ns: APP_NS }` (`APP_NS` from `@nocobase/i18n/client`), as the diffs above do, so a key the plugin later adds under the same name cannot take its place, and put it in a group of the application's locale files, in every locale the application has, inside the exported object after its spreads. `zh-CN.ts` is typed by `en-US.ts`, so a key missing there fails typecheck:

```ts
// client/locales/en-US.ts
  // The fields this application adds to the Users plugin's User management pages (`client/overrides/`).
  userManagement: {
    phone: 'Phone',
    invalidPhone: 'Enter a valid phone number.',
  },

// client/locales/zh-CN.ts
  userManagement: {
    phone: '电话',
    invalidPhone: '请输入有效的电话号码。',
  },
```

Do not put new keys in an `overrides['@nocobase/app-plugin-users']` block: overrides reword the plugin's existing keys only. `tests/client/app-locale-coverage.test.ts` checks a copy's own keys (those called with `{ ns: APP_NS }`, and any the plugin's `en-US` lacks) against the application's locale files and leaves the plugin's keys to the plugin.

## 7. Tests

The template already tests two things for every copy, with no work from you: `tests/server/plugin-route-overrides.test.ts` sends an anonymous request to every overridden endpoint and expects `401`, and `tests/project/plugin-overrides.test.ts` runs the same consistency check as `pnpm nocobase plugin eject --check`. What the application tests itself is what it added: the migration, the field through the four endpoints (including who may change it), and the two pages. The three files below are complete and pass as they are. Like the rest of the suite they carry no `// @vitest-environment` line: the application's Vitest projects pick the environment from the directory (`tests/client/` runs in jsdom, `tests/server/` and `tests/database/` in Node), and its testing reference says not to add per-file overrides, even where an older test has one.

`tests/database/user-profiles-migration.test.ts`:

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

describeMigration('202612070001_create_user_profiles', {
  sources: [
    {
      packageName: 'user-profiles-test',
      directory: path.resolve(
        import.meta.dirname,
        '../../database/main/migrations',
      ),
    },
  ],
  up: async ({ connection, expectCollection }) => {
    const profiles = await expectCollection('userProfiles').toExist();
    expect(profiles.primaryKey).toEqual(['userId']);
    await expectCollection('userProfiles').toHaveField('phone', {
      type: 'string',
      nullable: true,
      length: 32,
    });
    await connection.query
      .insertInto('userProfiles')
      .values({ userId: 'u1', phone: null })
      .execute();
    await expect(
      connection.query
        .insertInto('userProfiles')
        .values({ userId: 'u1', phone: '+1 555 0100' })
        .execute(),
    ).rejects.toThrow();
  },
  down: async ({ expectCollection }) => {
    await expectCollection('userProfiles').not.toExist();
  },
});
```

`tests/server/user-phone.test.ts` starts the whole application and signs in through its own routes, so it exercises the overrides as they are mounted. The second test covers who may change the field. `PATCH /api/users/:userId` refuses in two places: its route guard `requireUserPermission(['update', 'assign-role'])` admits a user with either action, so a user who may only read users is refused there before the body is read; then `authorizeUserUpdate()` requires `update` for any field other than `roleScopes`, so a user who may only assign roles is refused there. Both answer `403`.

```ts
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { createAppTest } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

import { createStandaloneServer } from '../../server/standalone.js';

// The phone this application adds to the Users plugin's user management, through the ejected copies of
// `usersListUsers`, `usersGetUser`, `usersCreateUser` and `usersUpdateUser` under `server/overrides/`. That every
// override refuses an anonymous request is `tests/server/plugin-route-overrides.test.ts`.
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
    'Idempotency-Key': `${Date.now()}.${randomUUID()}`,
  },
  body: JSON.stringify(body),
});
const password = 'Phone-test-123!';

test('user management reads and writes the phone with the user', async ({
  testApp,
}) => {
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const created = await admin.fetch(
    '/users',
    json({
      name: 'Ann',
      email: 'ann@example.test',
      password,
      phone: '+1 555 0100',
    }),
  );
  expect(created.status).toBe(201);
  const ann = (await created.json()).data;
  expect(ann).toMatchObject({ name: 'Ann', phone: '+1 555 0100' });
  const bob = (
    await (
      await admin.fetch(
        '/users',
        json({ name: 'Bob', email: 'bob@example.test', password, phone: '' }),
      )
    ).json()
  ).data;
  expect(bob.phone).toBeNull();

  const list = (await (await admin.fetch('/users?q=example.test')).json()).data;
  expect(list).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: ann.id, phone: '+1 555 0100' }),
      expect.objectContaining({ id: bob.id, phone: null }),
    ]),
  );

  const updated = await admin.fetch(
    `/users/${ann.id}`,
    json({ name: 'Ann Lee', phone: '+1 555 0199' }, 'PATCH'),
  );
  expect(updated.status).toBe(200);
  expect((await updated.json()).data).toMatchObject({
    name: 'Ann Lee',
    phone: '+1 555 0199',
  });
  // An update without `phone` keeps it.
  expect(
    (
      await (
        await admin.fetch(`/users/${ann.id}`, json({ name: 'Ann' }, 'PATCH'))
      ).json()
    ).data.phone,
  ).toBe('+1 555 0199');

  const invalid = await admin.fetch(
    `/users/${ann.id}`,
    json({ name: 'Not saved', phone: 'call me' }, 'PATCH'),
  );
  expect(invalid.status).toBe(400);
  const unknown = await admin.fetch(
    `/users/${ann.id}`,
    json({ nickname: 'Annie' }, 'PATCH'),
  );
  expect(unknown.status).toBe(400);
  expect(
    (await (await admin.fetch(`/users/${ann.id}`)).json()).data,
  ).toMatchObject({ name: 'Ann', phone: '+1 555 0199' });

  const cleared = await admin.fetch(
    `/users/${ann.id}`,
    json({ phone: null }, 'PATCH'),
  );
  expect((await cleared.json()).data.phone).toBeNull();
});

test('only a user who may update users can change the phone', async ({
  testApp,
  app,
}) => {
  const sets = app.container.resolve(authorizationToken).permissionSets;
  const userGrant = (actions: readonly string[]) => [
    {
      resource: { type: 'user', id: '*' },
      actions: actions.map((action) => ({ action })),
    },
  ];
  await sets.create({ key: 'reader', grants: userGrant(['read']) });
  await sets.create({
    key: 'roleAssigner',
    grants: userGrant(['read', 'assign-role']),
  });
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const createUser = async (username: string, role: string) =>
    (
      await (
        await admin.fetch(
          '/users',
          json({
            name: username,
            username,
            email: `${username}@example.test`,
            password,
            roleScopes: { app: [role] },
          }),
        )
      ).json()
    ).data;
  const reader = await createUser('reader', 'reader');
  await createUser('assigner', 'roleAssigner');

  // The route's guard admits `update` or `assign-role`; a reader has neither and is refused before the body is read.
  const readerSession = await signIn(testApp, { username: 'reader', password });
  expect(
    (await (await readerSession.fetch(`/users/${reader.id}`)).json()).data,
  ).toMatchObject({ id: reader.id, phone: null });
  expect(
    (
      await readerSession.fetch(
        `/users/${reader.id}`,
        json({ phone: '+1 555 0100' }, 'PATCH'),
      )
    ).status,
  ).toBe(403);

  // `assign-role` passes the guard, but `authorizeUserUpdate()` counts `phone` as a profile field, which needs `update`.
  const assignerSession = await signIn(testApp, {
    username: 'assigner',
    password,
  });
  expect(
    (
      await assignerSession.fetch(
        `/users/${reader.id}`,
        json({ phone: '+1 555 0100' }, 'PATCH'),
      )
    ).status,
  ).toBe(403);
  expect(
    (await (await admin.fetch(`/users/${reader.id}`)).json()).data.phone,
  ).toBeNull();
});
```

`tests/client/user-management-phone.test.tsx` renders the two copies with the real locale files and answers the API with `answerApi()`. The copies render in the plugin's namespace, so `namespace` and `namespaces` give the plugin's locales, and `application` gives the application's, which `{ ns: APP_NS }` reads. The labels and buttons it looks for are the plugin's English wording (`Name *`, `Email *`, `Initial password *`, `Create`, `Save`):

```tsx
// The phone this application adds to the Users plugin's User management pages, through the ejected copies under
// `client/overrides/@nocobase/app-plugin-users/`. The API is answered here; `tests/server/user-phone.test.ts` covers it.
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { answerApi } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';

import UserForm from '../../client/overrides/@nocobase/app-plugin-users/pages/users/user-form.js';
import UsersPage from '../../client/overrides/@nocobase/app-plugin-users/pages/users/users.js';
import packageMetadata from '../../package.json' with { type: 'json' };
import enUS from '../../client/locales/en-US.js';
import locales from '../../client/locales/index.js';
import clientPlugins from '../../client/plugins.js';
import { renderSettingsClient } from '../helpers/settings-client.js';

const namespace = '@nocobase/app-plugin-users';
const usersPlugin = clientPlugins.plugins.find(
  (plugin) => plugin.packageName === namespace,
)!;

interface Call {
  readonly path: string;
  readonly method?: string;
  readonly json?: Record<string, unknown>;
}

async function renderUsers(route: string, locale = 'en-US') {
  let alice: Record<string, unknown> = {
    id: 'alice',
    name: 'Alice',
    username: 'alice',
    email: 'alice@example.test',
    disabledAt: null,
    roleScopes: {},
    phone: '+1 555 0100',
  };
  // A user without a phone: her phone card has no Phone line.
  const carol = {
    id: 'carol',
    name: 'Carol',
    username: 'carol',
    email: 'carol@example.test',
    disabledAt: null,
    roleScopes: {},
    phone: null,
  };
  const calls = vi.fn(({ path, method, json }: Call) => {
    if (path === 'authorization/permissions')
      return { data: { unrestricted: true, permissions: [] } };
    if (path === 'users/options') return { data: { roleScopes: [] } };
    if (path === 'users' && method === 'POST')
      return { data: { ...json, id: 'bob', disabledAt: null, roleScopes: {} } };
    if (path === 'users/alice') {
      if (method === 'PATCH') alice = { ...alice, ...json };
      return { data: alice };
    }
    return { data: [alice, carol], meta: { total: 2 } };
  });
  await renderSettingsClient(
    <Routes>
      <Route path='/users' element={<UsersPage />}>
        <Route path='create' element={<UserForm />} />
        <Route path=':userId/edit' element={<UserForm />} />
      </Route>
    </Routes>,
    {
      route,
      locale,
      // The copies render under the plugin's route, in its namespace.
      namespace,
      namespaces: { [namespace]: usersPlugin.locales! },
      // The application's own locale files, which the keys a copy adds with `{ ns: APP_NS }` come from.
      application: { namespace: packageMetadata.name, resources: locales },
      services: (app: ClientApplication) =>
        app.container.instance(
          authorizationClientToken,
          new AuthorizationClient(app.container.resolve(apiClientToken)),
        ),
      fetch: answerApi(calls),
    },
  );
  const writes = () =>
    calls.mock.calls
      .map(([call]) => call)
      .filter((call) => call.method === 'POST' || call.method === 'PATCH');
  return { writes };
}

it('shows the phone in the list', async () => {
  await renderUsers('/users');
  const table = await screen.findByRole('table');
  expect(
    within(table).getByRole('columnheader', { name: 'Phone' }),
  ).toBeVisible();
  const row = (
    await within(table).findByRole('link', { name: 'Alice' })
  ).closest('tr')!;
  expect(within(row).getByText('+1 555 0100')).toBeVisible();
});

afterEach(() => vi.unstubAllGlobals());

it('shows a Phone line on a phone-width card only for a user who has a phone', async () => {
  // A narrow screen: the list renders a card per user instead of the table.
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  await renderUsers('/users');
  const card = (await screen.findByRole('link', { name: 'Alice' })).closest(
    'li',
  )!;
  expect(within(card).getByText('Phone')).toBeVisible();
  expect(within(card).getByText('+1 555 0100')).toBeVisible();
  const without = screen.getByRole('link', { name: 'Carol' }).closest('li')!;
  expect(within(without).queryByText('Phone')).toBeNull();
});

it('shows the phone column in Chinese', async () => {
  await renderUsers('/users', 'zh-CN');
  expect(
    await screen.findByRole('columnheader', { name: '电话' }),
  ).toBeVisible();
});

it('sends the phone in the same create request', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users/create');
  await user.type(
    await screen.findByRole('textbox', { name: 'Name *' }),
    'Bob',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Email *' }),
    'bob@example.test',
  );
  await user.type(
    screen.getByLabelText('Initial password *'),
    'long-enough-password',
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Phone' }),
    '+1 555 0199',
  );
  await user.click(screen.getByRole('button', { name: 'Create', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.writes()).toEqual([
    expect.objectContaining({
      path: 'users',
      method: 'POST',
      json: expect.objectContaining({ name: 'Bob', phone: '+1 555 0199' }),
    }),
  ]);
});

it('loads the phone with the user and saves it in the same update', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users/alice/edit');
  const phone = await screen.findByRole('textbox', { name: 'Phone' });
  await waitFor(() => expect(phone).toHaveValue('+1 555 0100'));
  await user.clear(phone);
  await user.type(phone, '+1 555 0142');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  await waitFor(() =>
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
  );
  expect(view.writes()).toEqual([
    expect.objectContaining({
      path: 'users/alice',
      method: 'PATCH',
      json: expect.objectContaining({ name: 'Alice', phone: '+1 555 0142' }),
    }),
  ]);
});

it('marks an invalid phone on the field and sends nothing', async () => {
  const user = userEvent.setup();
  const view = await renderUsers('/users/alice/edit');
  const phone = await screen.findByRole('textbox', { name: 'Phone' });
  await waitFor(() => expect(phone).toHaveValue('+1 555 0100'));
  await user.clear(phone);
  await user.type(phone, 'call me');
  await user.click(screen.getByRole('button', { name: 'Save', exact: true }));
  expect(
    await screen.findByText(enUS.userManagement.invalidPhone),
  ).toBeVisible();
  expect(view.writes()).toEqual([]);
});
```

## 8. Verify

The application's `AGENTS.md` asks for checks scoped to the change and its affected consumers rather than an aggregate `pnpm check`. For this change the consumers include files you did not touch: the template's tests that load every copy (`tests/client/client-runtime.test.ts` loads each ejected page, `tests/server/plugin-route-overrides.test.ts` requests each overridden route, `tests/project/plugin-overrides.test.ts` checks the registrations, `tests/client/app-locale-coverage.test.ts` checks the keys the copies add) and the tests that start the server without plugins (`tests/server/app-server.test.ts` and `tests/server/repository-audit.test.ts`, through `runtimeWithoutPlugins()`). Run exactly these:

```bash
# Lint and format the files you changed or added.
pnpm exec oxlint --type-aware --deny-warnings client/overrides server/overrides server/providers/user-profiles.ts database/main/migrations tests/client/user-management-phone.test.tsx tests/server/user-phone.test.ts tests/database/user-profiles-migration.test.ts
pnpm exec prettier --check client/overrides server/overrides server/providers/user-profiles.ts database/main/migrations client/locales tests/client/user-management-phone.test.tsx tests/server/user-phone.test.ts tests/database/user-profiles-migration.test.ts
# The change spans the client, server and database projects, which this script checks together.
pnpm typecheck
# Your three tests, and the tests that cover every copy or start without plugins.
pnpm exec vitest run tests/database/user-profiles-migration.test.ts tests/server/user-phone.test.ts tests/client/user-management-phone.test.tsx tests/client/client-runtime.test.ts tests/server/plugin-route-overrides.test.ts tests/project/plugin-overrides.test.ts tests/client/app-locale-coverage.test.ts tests/server/app-server.test.ts tests/server/repository-audit.test.ts
pnpm nocobase plugin eject --check
pnpm nocobase plugin eject --status
# The copies reach a deployment only through the build: Vite bundles the page copies, and tsc compiles the route copies.
pnpm build
```

`--check` answers `6 ejected copies, registrations consistent.` and `--status` lists each copy with `upstream unchanged`. A test of your own that starts the server runtime with fewer plugins builds it with `runtimeWithoutPlugins()` from `tests/helpers/reduced-runtime.ts`, which also leaves the overrides out; an override whose plugin is missing fails start with `API route override ... could not build its router: ...`.

Then start `pnpm dev`, sign in, and check the real thing: the Phone column on `/settings/users`, the field in New user and Edit user, and the phone in `GET /api/users`, `GET /api/users/:userId`, and the responses of `POST /api/users` and `PATCH /api/users/:userId`. `/api/swagger` documents `phone` on `usersListUsers`, `usersGetUser`, `usersCreateUser` and `usersUpdateUser`.
