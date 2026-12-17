# Serve runtime settings from a plugin's own routes

Own the settings page, its page grant, a resource with action permissions and the routes that read and change the settings. Return only the fields the caller can view. For example, Mailboxes manages mail providers and runtime settings at `/settings/mail`. Interface and appearance handles the application shell and default language at `/settings/appearance`.

Use the following methods on the server's `app.config` accessor.

| Method                                                 | Use                                                                                                                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `items()`, `namedEntries()`, `status()`, `revisions()` | Read settings, their sources, pending restarts and the store revision. Values are redacted.                        |
| `update(changes, { expectedRevision, dryRun, actor })` | Validate, save, apply live values, announce the change to other instances and record the audit event.              |
| `toApiError(error)`                                    | Turn an error `update()` or `requestRestart()` threw into the standard `/api` error, or `undefined` for any other. |
| `requestRestart({ scope, force, actor })`              | Ask the registered restart orchestrator to restart for the settings online instances wait for.                     |

They are optional on the plugin application type because a hand-composed application may use another accessor. The standard runtime provides all of them.

## Example

`readingList` declares `pageSize` writable, and the plugin defines a `readingList.settings` resource with `read` and `manage` actions for its own settings page.

```ts
const settings = defineApiRoutes<AppPluginApplication>(
  ({ config, container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const path = 'readingList.pageSize';
    const read = () => ({
      pageSize: config.items!().find((item) => item.path === path),
      revision: config.status!().revision,
    });
    const router = new Hono<AuthorizationEnv>()
      .onError(async (error, context) =>
        apiErrorHandler((await config.toApiError!(error)) ?? error, context),
      )
      .use(
        '/readingList/settings',
        authentication.required(),
        requireSignInSession(),
        authorization.middleware(),
      )
      .get(
        '/readingList/settings',
        allow('read'),
        describeRoute({
          /* Include operation metadata and response schemas. */
          'x-agent-read-opt-out':
            'Only administrators may inspect the deployment settings.',
        }),
        (context) => context.json({ data: read() }),
      )
      .patch(
        '/readingList/settings',
        allow('manage'),
        describeRoute({/* … */}),
        // The configuration records the change itself, without values.
        describeAudit(false),
        apiValidator(
          'json',
          z.strictObject({ revision: z.string(), pageSize: z.number().int() }),
        ),
        async (context) => {
          const { revision, pageSize } = context.req.valid('json');
          const { takesEffect, hint } = await config.update!(
            [{ op: 'set', path, value: pageSize }],
            {
              expectedRevision: revision,
              actor: context.get('authz').identity.principal.id,
            },
          );
          return context.json({ data: { ...read(), takesEffect, hint } });
        },
      );
    return new Hono().route('/', router);
  },
);
```

`allow()` is the plugin's own permission middleware. Declare the routes as `references/http-api.md` in `nocobase-app-development` describes.

## Rules

- Accept the plugin's own fields and map them to fixed paths. Never take a configuration path from the request.
- Return the store revision with the form and send it back as `expectedRevision`. After `409 CONFIG_REVISION_CONFLICT`, read again and let the user reconcile.
- Offer an editor only for an item with `storeWritable: true` and show `readonlyReason` otherwise. With `shadowedByEnv` a write is stored, but the environment variable keeps its value.
- A secret reads as `[redacted]`. Sending `[redacted]` back keeps the stored value.
- Set a named entry, such as `mail.providers.work`, as one complete object. `{ op: 'unset', path }` removes the override and returns to the deployment value.
- Use `dryRun: true` to validate and preview without writing or auditing.
- Report a change as in effect only when `takesEffect` is `now`. `restart` and `restartAll` wait for a restart, `shadowed` means a higher layer wins, and `hint` says what to do.
- With `config.store.type: none`, `update()` fails with `CONFIG_STORE_DISABLED`. Check `status().store.name` and show the settings read-only.

## Restart

`requestRestart({ scope: 'auto' })` restarts every instance when a waiting setting needs it and one at a time otherwise. Without an orchestrator it fails with `CONFIG_RESTART_UNAVAILABLE`: tell the administrator to restart the application. `CONFIG_RESTART_NOT_NEEDED` means nothing waits.

## Plan a named entry change

Use the named-entry operations exported by `@nocobase/app-server/config` on the standard server accessor. Keep the group path fixed in the route. Validate the entry name and allowed fields for the selected variant, then check domain permissions, uniqueness and dependencies before planning a write.

```ts
import {
  commitNamedEntryChanges,
  namedEntryConfig,
  planLeafPatch,
} from '@nocobase/app-server/config';

const providers = namedEntryConfig(app.config, 'delivery.providers');
const existing = providers.inspectOne(name);
const provider = existing
  ? providers.planPatch(name, validatedPatch)
  : providers.planCreate(name, validatedEntry);
const settings = planLeafPatch(app.config, 'delivery', validatedSettings);
const result = await commitNamedEntryChanges(
  app.config,
  {
    changes: [...provider.changes, ...settings.changes],
    shadowed: [...provider.shadowed, ...settings.shadowed],
  },
  { expectedRevision: revision, actor },
);
```

Use `inspect()` to list entry policies, including locked optional fields, pending restarts and whether deletion is allowed. A create-only route should reject an existing name with its own domain error before calling `planCreate()`. For deletion, map a failed `planDelete(name)` to a domain error using its `reason`. Pass a successful plan to `providers.commit(plan, { expectedRevision: revision, actor })`.

To change the discriminator (such as `type`) of an existing entry, submit a complete replacement with `{ op: 'set', path: entryPath, value: fullEntry }`. A leaf-by-leaf `planPatch()` cannot change the discriminator and rejects fields unique to the new variant. The store recalculates which fields need sealing for the new variant and updates their sealed state.

Patches skip unchanged values and masked secrets. Send `null` to remove an override. Returning to the deployment value also removes the stored copy. Never save an empty string as a reset marker. Commit even an empty plan to check the revision and store availability. Return the resulting revision, `takesEffect`, `hint` and permitted shadowing details. Keep the raw deployment layer, patches and plans server-side.

By default, set `'x-agent-read-opt-out'` on configuration reads with a reason explaining the administrative data they expose. Require an authenticated interactive session with `requireSignInSession()` from `@nocobase/app-plugin-api-keys/server` for writes. Check the plugin's action permission before validating input. Use `describeAudit(false)` from `@nocobase/audit` on configuration mutations because the configuration service already records a value-free audit event.
