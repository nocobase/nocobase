---
name: nocobase-app-plugin-user-sync
description: >-
  Write a NocoBase 3 plugin that adds a sync source to System settings › User sync, so that users and departments come
  from an HR system, a directory or another platform: declare its settings, test the connection, read a complete
  snapshot, report errors and test it (同步来源插件、对接 HR 系统、同步用户和部门). Use it when an application has to take over
  users or departments from an external system. Not for signing in with an external account (use the authentication
  Skill) and not for importing a file once.
metadata:
  short-description: Write a sync source plugin
  domain-owner: '@nocobase/app-plugin-user-sync'
---

# Write a sync source

**The interface is experimental.** It can still change until a second platform uses it. Pin the version you tested and read the changelog of `@nocobase/app-plugin-user-sync` before an upgrade.

A source plugin only reads an external system and returns everything in one format. User sync owns the settings pages, the saved settings, matching accounts and writing. Never write users or departments from a source plugin.

The administrator chooses what a source syncs, so `read()` is called with `includeUsers`, `includeDepartments` or both. Departments can only be chosen in an application with the department plugin.

## Workflow

1. Create a plugin in the application and add `@nocobase/app-plugin-user-sync` to its `peerDependencies`. Register both plugins: `pnpm nocobase plugin register user-sync`, then your own.
2. Describe the source as a `UserSyncSourceType`.
3. Register it in `boot()` of a server service provider, and release it in `shutdown()`.
4. Test it against a local HTTP server.

```ts
import {
  UserSyncSourceError,
  type UserSyncSourceType,
} from '@nocobase/app-plugin-user-sync/server';

export const hrSource: UserSyncSourceType = {
  type: 'hr',
  label: text('title'),
  connectionFields: [
    { path: 'baseUrl', type: 'string', label: text('baseUrl'), required: true },
    {
      path: 'apiKey',
      type: 'string',
      label: text('apiKey'),
      required: true,
      secret: true,
    },
  ],
  optionFields: [],
  async test(connection, signal) {
    await request(connection, signal);
  },
  async read(connection, { includeUsers, includeDepartments, signal }) {
    const { departments, employees } = await request(connection, signal);
    return {
      ...(includeDepartments ? { departments } : {}),
      ...(includeUsers
        ? {
            users: employees.map((employee) => ({
              id: employee.id,
              username: employee.account,
              name: employee.name,
              email: employee.email,
              ...(includeDepartments
                ? {
                    departments: employee.departmentId
                      ? [{ id: employee.departmentId }]
                      : [],
                    primaryDepartmentId: employee.departmentId,
                  }
                : {}),
            })),
          }
        : {}),
      issues: [],
    };
  },
};
```

```ts
import { userSyncSourceTypesToken } from '@nocobase/app-plugin-user-sync/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

export class HrSyncProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = 'hr-sync';
  private release?: () => void;

  public override boot(): Promise<void> {
    this.release = this.app.container
      .resolve(userSyncSourceTypesToken)
      .register(hrSource);
    return Promise.resolve();
  }

  public override shutdown(): Promise<void> {
    this.release?.();
    return Promise.resolve();
  }
}
```

`text(key)` returns `{ ns, key, defaultValue }`, where `ns` is the package name of your plugin. Put the translations into the plugin's **server** locales: the server translates them for the page.

The complete source, with its request, error handling and translations, is `packages/plugins/app-plugin-user-sync/examples/hr` in the NocoBase repository, and its tests are `tests/server/hr-example.test.ts` of the same package. The published package does not contain them.

## Settings

- `type` matches `^[a-z][a-z0-9-]{0,63}$`. Never change it once a source uses it: the source would then say that its plugin is not enabled.
- `connectionFields` is how to reach the system; `optionFields` is what to sync from it, such as a part of a directory. The form is generated from both. A type needs `connectionFields`, `authenticator` or both.
- **Take addresses as full URLs with a scheme**, such as `https://hr.example.com/api`, never as a host and a port of their own, and check that in `validate`. User sync finds the servers of a connection by its URLs, and asks for every secret again when one is new. For multiple servers, declare a field with `type: 'array'` and validate each full URL separately. Never split one string into addresses. Changes to a string containing separators require re-entering secrets even when only the order changes. Apply the same validation before testing and reading saved settings, and refuse redirects.
- Mark every password, key and token `secret: true`. It is encrypted, never shown again, and arrives decrypted in `test()` and `read()`.
- Set `onlyFor: 'users'` or `onlyFor: 'departments'` on an option that means nothing without them, such as a user filter. It is shown, `required` and validated only while the source syncs them.
- List in `identityFields` the `connectionFields` that decide what the external ID of a person is, such as the attribute it is read from. They are fixed once data was written.
- Provide `authenticator` only when people also sign in through the same system. `toConnection()` turns the settings of the authenticator into a connection and throws `CONFIG_INVALID` when one is missing. The external ID has to be exactly the account ID that signing in stores, so use the same code for both.
- `defaultOptions()` and `toConnection()` run while the form is filled in. They must not contact the system.
- For a connection form of your own, register `{ type, connectionForm: () => import('./connection-form.js') }` with `clientUserSyncSourceTypesToken` from `@nocobase/app-plugin-user-sync/client`. Its component takes `UserSyncConnectionFormProps`:
  - `value`, `disabled` and `onChange`. A saved secret arrives empty, and leaving it empty keeps it; `savedSecrets` lists the paths where that is so.
  - `fields`, the `connectionFields` with their texts in the user's language.
  - `problems`, what is wrong by path. The page shows nothing about them itself: show each one next to its field, and give that field `aria-invalid`, which is where the page moves the focus.
  - `lockedFields`, the `identityFields` that cannot be changed any more, each with the reason to show.
- `@nocobase/app-plugin-auth-ldap` is the example with an authenticator and a connection form of its own.

## The snapshot

`read()` returns everything or throws. Read every page before returning, pass `signal` to every request and stop when it is aborted. Never return part of the data as if it were all of it: people missing from it look as if they had left.

- Return `users` only with `includeUsers`, and `departments` only with `includeDepartments`.
- One sync takes at most 10,000 users and 2,500 departments; more end it with an error that says to split the source. Offer an option that limits what is read when directories can be larger.
- `id` is the external ID: not empty, unique, at most 320 characters, and never different for the same person or department. Names, emails and account names change, so they are no ID.
- `parentId` is `null` for a top-level department. Otherwise it is a department of the same snapshot, and departments form no loop.
- With `includeDepartments`, every user has `departments`, an empty array when they belong to none. Each one is in `departments` of the snapshot, and `primaryDepartmentId` is required and one of them unless the array is empty.
- Return departments under the names the system has. A `/` is converted to `／`, because a department name cannot contain it. A name longer than 100 characters, or one that two departments below the same parent share, is reported as an error: that department and everything below it is not written.
- User sync does not use `isLeader` yet. Leaders are set in the department settings of the application.
- Break one of these rules and the whole snapshot is refused as `INVALID_DATA`. So is a snapshot with `departments` nobody asked for.
- Leave out a `name` the system does not have. Do not repeat the username: names decide whether an existing account is linked automatically.
- Return people who are disabled in the system with `disabled: true` instead of leaving them out.
- Put an entry that cannot be read into `issues`, with `MISSING_ID` or `UNREADABLE`, and return the others. The administrator sees them, and that sync does not report anybody as missing from the source.

## Errors

Throw `new UserSyncSourceError(code, text)`. The administrator sees `text`, a string or a translated text of at most 500 characters: say what to check, and never include a secret or a raw response.

| Code             | When                                                 |
| ---------------- | ---------------------------------------------------- |
| `CONFIG_INVALID` | The settings are incomplete or cannot be used        |
| `UNREACHABLE`    | The system cannot be reached or answers an error     |
| `ACCESS_DENIED`  | The credentials are wrong, or lack a permission      |
| `INCOMPLETE`     | Reading was cut off, timed out or reached a limit    |
| `INVALID_DATA`   | The answer has another format, or breaks a rule here |

Any other error is written to the server log and shown to the administrator only as an unspecified failure.

## Verification

- In the plugin's tests, start an HTTP server and check: a right and a wrong key, a server that does not answer, an answer in another format, `includeUsers` and `includeDepartments` on their own, and an aborted `signal`.
- In the application, System settings › User sync › Add source offers the type. A wrong key shows your text, and the right one shows "Connection succeeded".
- Save the source and open it again: the secret is empty and says that it is set. Change the address to another server: saving and testing both ask for the secret again.
- Choose **Start sync** in the menu of the source. The preview shows every department and user of the system that is new or changes, and nothing is written before **Confirm and write**. Syncing again right away says that everything is up to date.
- With **Sync departments** on, create a department with the name of a top-level one of the system first: the sync asks what to do with it, and **Rename existing** keeps both.
- The person needs the permission to manage user sync. Without it the page and the routes are refused.
