# HR example

An HR system as a source of [User sync](../../README.md). The HR system only provides data, so the source always has its own connection. It is the smallest complete source: start from it to connect a system of your own.

This directory is example source inside the plugin, for demonstrations and tests. It is no package, nothing exports it, and the published package contains neither the source nor a build of it. An application has it only after adding it as described below.

- `hr-source.ts` describes the connection, tests it and turns what the HR system answers into the format user sync reads.
- `provider.ts` registers the source at `boot()` and removes it at `shutdown()`.
- `demo-hr.ts` stands in for the HR system with fictional people, at `GET /api/userSyncExample/organization`. A real source plugin has no such route.
- `index.ts` adds all of it to an application. A real source plugin lists its provider and locales in `defineServerPlugin()` instead.

## Run the tests

From the root of the repository:

```bash
pnpm --filter @nocobase/app-plugin-user-sync exec vitest run tests/server/hr-example.test.ts
```

They test the source against a local HTTP server, and sync the demo organization in an application that adds the example.

## Try it

1. In the root of the repository, install the dependencies and configure the Default template, here with SQLite:

   ```bash
   pnpm install
   cd packages/templates/app-template-default
   pnpm nocobase config init --dialect sqlite
   ```

2. Register user sync and copy the example into the application:

   ```bash
   pnpm nocobase plugin register user-sync --workspace-root ../../.. --app app-template-default
   cp -R ../../plugins/app-plugin-user-sync/examples/hr server/hr-example
   ```

3. Add the example in `server/app.ts`, after the plugins, and start the application with `pnpm dev`:

   ```ts
   import { addHrExample } from './hr-example/index.js';

   // In createApp():
   app.addRuntimeContributions(runtime);
   addHrExample(app);
   ```

4. Open System settings › User sync, choose **Add source** and the source type **HR system**.
5. Enter the application's own address followed by `/api/userSyncExample` as the API URL, such as `http://localhost:13000/main/api/userSyncExample`, and `demo-hr-key` as the API key.
6. Choose **Test connection**. Another key shows why the connection failed.
7. Turn on **Sync departments**, choose **Save and start sync**, look through the preview and choose **Confirm and write**.

These steps change the template's manifest, plugin list and `server/app.ts` and the lockfile. Restore them and delete `server/hr-example` before committing.

The demo people show what a sync has to deal with: somebody without an email address, two people who share one, a username an account cannot have, and somebody who has left. Create a user with the username `emma.wilson` or the email `liam.chen@example.com` first, under another name, to see step **Review users**, and a department named `Sales` to see step **Review departments**. Sync a second time to see that nothing is written twice.
