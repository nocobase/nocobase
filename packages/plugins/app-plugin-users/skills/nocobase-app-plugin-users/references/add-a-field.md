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

Put the field in an application-owned table keyed by the user's id, not in Authentication's `user` table. The plugin owns and migrates `user`, the Users service writes only the fields it knows (so a column there would need a raw write anyway), and a table of your own takes the next field without touching either plugin. Check that the table name is free: the verification plugin already owns `userPhones`.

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

`userId` is `string(64)` because Authentication's user ids are. A foreign key to `user` would make the migration's test depend on locating the authentication plugin's migrations, which sit in `database/migrations` in a workspace and `dist/database/migrations` once published.

## 2. Eject the units

```bash
pnpm nocobase plugin eject users --list
pnpm nocobase plugin eject @nocobase/app-plugin-users settingsUsers settingsUserCreate settingsUserEdit usersListUsers usersGetUser usersCreateUser usersUpdateUser
```

It writes six copies (the create and edit routes share `user-form.tsx`) and regenerates `client/overrides/index.ts` and `server/overrides/index.ts`. The copies compile and behave exactly like the plugin's before you change them. Leave the first line of each copy and both `index.ts` files alone.

## 3. One module for the field

The four routes share the field's schemas and its reads and writes. A copy imports application code by a relative path (the application has no server `#` alias), five levels up from `server/overrides/@nocobase/app-plugin-users/routes/users/`.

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

The input accepts `''` because the form sends an empty text field as `''`; do not use a Zod `.transform()` in a route schema, which the API document cannot describe.

## 4. The four API routes

Rules for each copy: keep every middleware in place and in order, extend the plugin's schemas with `.extend()` rather than redefining them, declare the added field in the `describeRoute()` response so the API document shows it, and only add to what the endpoint accepts and returns.

`list.ts` and `get.ts` read the field for the users they return:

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

(`get.ts` gets the same imports, `UserWithPhone` and `database` lines as `list.ts`.)

`create.ts` and `update.ts` accept the field and write it with the transaction `submitUserChange(..., { transaction: true })` hands the callback, so the user change and the field commit or roll back together. Pass the whole request body as `submitUserChange`'s third argument, so a retry with the same `Idempotency-Key` but another phone is refused rather than replayed, and give the whole body to `authorizeUserUpdate()`, which counts an added field as a profile field that needs `update`:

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

`users.tsx` widens the row type and adds a column and a card line; `user-form.tsx` declares the field with `extraFields` (its value loads with the user and is sent in the same create or update request), checks it with `validate` so a bad value is marked on the field rather than at form level, and renders it:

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
+        <UserCardField label={t('userManagement.phone', { ns: APP_NS })}>
+          {row.original.phone}
+        </UserCardField>
+      </UserCard>
     ),
-    [assignedRoles],
+    [t, assignedRoles],
```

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

A copy renders under the plugin's route and translates in the plugin's namespace (`useTranslation('@nocobase/app-plugin-users')`). Keep the plugin's keys as they are, and look up every key the application adds in the application's namespace with `{ ns: APP_NS }` (`APP_NS` from `@nocobase/i18n/client`), so a key the plugin later adds under the same name cannot take its place. Put the keys in a group of the application's locale files, in every locale the application has:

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

Do not put new keys in an `overrides['@nocobase/app-plugin-users']` block: overrides reword the plugin's existing keys only. `tests/client/app-locale-coverage.test.ts` does not read files that translate in a plugin's namespace, so the page test below, which renders with the real locale files, is what catches a missing key.

## 7. Tests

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

`tests/server/user-phone.test.ts` starts the whole application and signs in through its own routes, so it exercises the overrides as mounted:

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
```

Its cases, each asserting on the response and then on a fresh `GET /users/:userId`: create with a phone answers `201` with it, and with `phone: ''` answers `phone: null`; the list returns both; `PATCH { name, phone }` changes both, and `PATCH { name }` keeps the phone; `PATCH { name: 'Not saved', phone: 'call me' }` is `400` and leaves the name unchanged; an unknown field (`{ nickname }`) is still `400`; `phone: null` clears it; all four endpoints answer an anonymous request `401`; and a user holding only `read` on `user` (a Permission Set created with `app.container.resolve(authorizationToken).permissionSets.create(...)`, assigned through `roleScopes: { app: ['reader'] }`) reads `phone: null` but gets `403` for `PATCH { phone }`.

`tests/client/user-management-phone.test.tsx` renders the two copies with the real locale files and answers the API with `answerApi()`:

```tsx
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { answerApi } from '@nocobase/app-testing/client';
import { BASE_NAMESPACE } from '@nocobase/i18n/client';
import { Route, Routes } from 'react-router';

import UserForm from '../../client/overrides/@nocobase/app-plugin-users/pages/users/user-form.js';
import UsersPage from '../../client/overrides/@nocobase/app-plugin-users/pages/users/users.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';
import clientPlugins from '../../client/plugins.js';
import { renderSettingsClient } from '../helpers/settings-client.js';

const namespace = '@nocobase/app-plugin-users';
const usersPlugin = clientPlugins.plugins.find(
  (plugin) => plugin.packageName === namespace,
)!;

// Inside the test: `calls` is a vi.fn that answers `authorization/permissions`, `users/options`, `users` and
// `users/alice` the way the server does, `phone` included.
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
    namespaces: {
      [namespace]: usersPlugin.locales!,
      // The application's copy, which `{ ns: APP_NS }` reads. `renderWithApp` takes no application namespace, and
      // `APP_NS` resolves to the base namespace without one.
      [BASE_NAMESPACE]: locale === 'zh-CN' ? zhCN : enUS,
    },
    services: (app: ClientApplication) =>
      app.container.instance(
        authorizationClientToken,
        new AuthorizationClient(app.container.resolve(apiClientToken)),
      ),
    fetch: answerApi(calls),
  },
);
```

Its cases: the list shows a `Phone` column header and the row's phone, and `电话` with `locale: 'zh-CN'`; New user sends one `POST users` whose body has `phone`; Edit user shows the loaded phone and sends one `PATCH users/alice` with the changed phone; an invalid phone shows `enUS.userManagement.invalidPhone` on the field and sends nothing. The New user password label is the plugin's `Initial password *`.

## 8. Verify

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm exec vitest run tests/database/user-profiles-migration.test.ts tests/server/user-phone.test.ts tests/client/user-management-phone.test.tsx
pnpm nocobase plugin eject --check
pnpm nocobase plugin eject --status
pnpm build
```

`--check` answers `6 ejected copies, registrations consistent.` and `--status` lists each copy with `upstream unchanged`. Run the application's whole `pnpm test` once before delivering: a template test that starts the server runtime with `{ ...appRuntime, plugins: defineServerPlugins([]) }` now fails with `Service "@nocobase/app/authentication" is not registered.` from `requireSignIn`, because the overrides it inherits replace routes of plugins it removed; add `apiRouteOverrides: []` beside `plugins` in that test (the Default template has two, in `tests/server/app-server.test.ts` and `tests/server/repository-audit.test.ts`).

Then start `pnpm dev`, sign in, and check the real thing: the Phone column on `/settings/users`, the field in New user and Edit user, and the phone in `GET /api/users`, `GET /api/users/:userId`, and the responses of `POST /api/users` and `PATCH /api/users/:userId`. `/api/swagger` documents `phone` on `usersListUsers`, `usersGetUser`, `usersCreateUser` and `usersUpdateUser`.
