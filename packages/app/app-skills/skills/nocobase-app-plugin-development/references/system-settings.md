# Design and develop system settings

Give administration its own HTTP operations, response schemas and resource ID. Reuse internal services where appropriate. Keep validation and transactions in the service and use migrations for schema and seeds for initial defaults. Never rewrite source or environment variables to save user-editable settings.

## Register administration capabilities

Use `defineSystemSettingsRoutes` with `authz: pageAccess('settings.delivery')` for the [settings page](client-routing.md#settings-pages). Register the resource in provider boot with localized labels. Import `actionAccess` and `pageAccess` from `@nocobase/authorization/core` and share the constants between layers.

```ts
authz.resources.define({
  id: 'delivery.configuration',
  surface: 'settings',
  title: label('delivery.title'),
  usedOn: ['settings.delivery'],
  actions: {
    read: { title: label('delivery.read'), defaultFor: ['settings.delivery'] },
    manage: { title: label('delivery.manage'), requires: ['read'], risk: 'high' },
  },
});
```

Choose `risk: 'sensitive'` for a change that is easy to undo and `risk: 'high'` for one that changes permissions, secrets or data that cannot be recovered. The permission editors never tick either automatically, and a `high` one asks first.

For a table use `view`, `create`, `edit` and `delete` with [collection policies](authorization.md). Omit `usedOn` for a standalone capability.

## Protect each endpoint

In the isolated `defineApiRoutes` router authenticate before guarding each operation. Keep the page grant independent.

```ts
router.use('*', authentication.required({ scopedKeys: true }));
router.get(
  '/delivery/configuration',
  authz.guard(actionAccess('delivery.configuration', 'read')),
  describeRoute({
    tags: ['Delivery'],
    summary: 'Get the delivery configuration',
    operationId: 'deliveryGetConfiguration',
    responses: {
      '200': dataResponse(DeliveryConfigurationView),
      ...apiErrorResponses,
    },
  }),
  async (c) => c.json({ data: await service.read() }),
);
router.put(
  '/delivery/configuration',
  authz.guard(actionAccess('delivery.configuration', 'manage')),
  describeRoute({
    tags: ['Delivery'],
    summary: 'Replace the delivery configuration',
    operationId: 'deliveryReplaceConfiguration',
    responses: {
      '200': dataResponse(DeliveryConfigurationView),
      ...apiErrorResponses,
    },
  }),
  apiValidator('json', DeliveryConfiguration),
  async (c) => c.json({ data: await service.save(c.req.valid('json')) }),
);
```

Here `service`, the `DeliveryConfiguration` zod schema (a `z.strictObject`) and the `DeliveryConfigurationView` response schema, both in `server/routes/schemas.ts`, belong to the feature; `describeRoute`, `apiValidator` and the response helpers from `@nocobase/app-server/router`. The path starts with the plugin's namespace, and a singleton configuration is replaced with `PUT`, as the [HTTP API rules](http-api.md) describe. `AuthorizationDeniedError` is answered `403` with reason `AUTHORIZATION_DENIED` by the application; a router tested on its own renders it with `router.onError(apiErrorHandler)`. Never return secrets from the read endpoint; define explicit public read shapes for settings containing credentials, and let the response schema describe that shape rather than the stored one. A read grant does not authorize PUT/DELETE. Protect options, record search, uploads and subject resolution as well as main CRUD endpoints.

If a selector queries another module's directory, it needs that directory's authorization and record constraints. Selection does not authorize assignment.

Use a separate guarded `defineApiRoutes` contribution per ejectable rule endpoint. See [ejectable units](ejectable-units.md).

## Editor state and feedback

These rules apply to the page an application builds over the API. Read through the application's API client (`useApiClient`); resolve permission clients inside components/hooks. Keep one saved baseline and one editable draft per independently saved section. Derive dirty state from them; preserve the draft on save failure, replace the baseline with the server result on success, and distinguish loading, empty, failed and unavailable data.

Gate mutations with `useCan` for their actual action and server checks. Render read-only data for readers. Protect unsaved work on route navigation and browser unload; avoid duplicate confirmation flows or multiple overlapping dirty-state implementations. Preserve unknown fields and translation descriptors when editing unrelated properties. Hide or disable protected operations based on server metadata, not hard-coded special record names.

Keep lists/selection and dependent views consistent after create/update/delete. Paginate and search large directories on the server. Prefer shared filter/subject controls when contracts match; avoid speculative component abstractions for a single form. Use the repository's shadcn components and theme tokens, translated text and accessible labels. See [client routing](client-routing.md) and [components](client-components.md).

## Verify the complete surface

Test the production route contribution's `createRouter` output: anonymous denial, read-only access, mutation denial, granted writes, invalid payloads and protected records. Test option/search endpoints and direct child URLs too. For transactional multi-entity changes, verify rollback and concurrent invariants. For an application page built over the API, verify deep links, back/forward, dirty navigation, failed saves, read-only presentation, session changes and updated data after successful save.

Run the owning package and relevant consumer checks. Keep package README API examples and its published Skill aligned with the final configuration workflow. Refer to the authorization plugin's server routes and the optional rule plugins' routes for maintained examples; copy their patterns only where the new settings domain has the same needs.
