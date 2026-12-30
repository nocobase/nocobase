# User sync example

Adds an HR system as a source of [User sync](../../plugins/app-plugin-user-sync/README.md). The HR system only provides data, so the source always has its own connection. It is the smallest complete source plugin: copy it to connect a system of your own. This package is not published.

- `server/hr-source.ts` describes the connection, tests it and turns what the HR system answers into the format user sync reads.
- `server/provider.ts` registers the source at `boot()` and removes it at `shutdown()`.
- `server/demo-hr.ts` stands in for the HR system with fictional people, at `GET /api/userSyncExample/organization`. A real source plugin has no such route.
- `tests/hr-source.test.ts` tests the source against a local HTTP server.

## Try it

1. Register this plugin and `@nocobase/app-plugin-user-sync` in an application and start it.
2. Open System settings › User sync, choose **Add source** and the source type **HR system**.
3. Enter the application's own address followed by `/api/userSyncExample` as the API URL, such as `http://localhost:13000/main/api/userSyncExample`, and `demo-hr-key` as the API key.
4. Choose **Test connection**. Another key shows why the connection failed.
5. With the department plugin registered, turn on **Sync departments**.
6. Choose **Save and start sync**, look through the preview and choose **Confirm and write**.

The demo people show what a sync has to deal with: somebody without an email address, two people who share one, a username an account cannot have, and somebody who has left. Create a user with the username `emma.wilson` or the email `liam.chen@example.com` first, under another name, to see step **Review users**, and a department named `Sales` to see step **Review departments**. Sync a second time to see that nothing is written twice.
