# Server routes

HTTP endpoints live in `server/routes/` and are listed in the array `server/routes/index.ts` exports, which `server/runtime.ts` passes to the application.

## Two kinds

| Function             | Path in code     | Final URL        | For                                              |
| -------------------- | ---------------- | ---------------- | ------------------------------------------------ |
| `defineApiRoutes()`  | `/orders`        | `/api/orders`    | Application APIs the browser calls               |
| `defineRootRoutes()` | `/callbacks/pay` | `/callbacks/pay` | Webhooks, OAuth callbacks, protocol entry points |

Do not repeat `/api` in the path, and never write the deployment base path such as `/main` — both are added by the runtime.

Name paths, shape responses and errors, validate input and declare each route for the API document as [HTTP API design](http-api.md) describes. Every `/api` route carries a `describeRoute()` and validates its input with `apiValidator()`, both from `@nocobase/app-server/router`; a route without a declaration is a defect.

## An authenticated endpoint

```ts
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import type { Application } from '@nocobase/app-server/application';
import {
  apiErrorResponse,
  apiValidator,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

import { ListOrdersQuery, OrderSchema } from './schemas.js';

export const apiRoutes: AppApiRouteContribution<Application> = defineApiRoutes(
  (app) => {
    const router = new Hono();
    const auth = app.container.resolve(authenticationToken);
    const orders = app.container.resolve(orderServiceToken);

    router.use('/orders', auth.required());
    router.get(
      '/orders',
      describeRoute({
        tags: ['Orders'],
        summary: 'List orders',
        operationId: 'listOrders',
        responses: {
          '200': listResponse(OrderSchema),
          // It requires a session but checks no permission, so it lists its statuses instead of spreading apiErrorResponses.
          // The query validator adds the 400 for invalid input.
          '401': apiErrorResponse(401),
          '500': apiErrorResponse(500),
        },
      }),
      apiValidator('query', ListOrdersQuery),
      async (context) => {
        const { page, pageSize } = context.req.valid('query');
        const result = await orders.list({ page, pageSize });
        return context.json({
          data: result.rows,
          meta: { page, pageSize, total: result.total },
        });
      },
    );

    return router;
  },
);
```

The factory creates and returns its own router. Resolve dependencies from `app.container` inside the factory. `ListOrdersQuery` and `OrderSchema` are zod schemas in `server/routes/schemas.ts`; [HTTP API design](http-api.md#declaring-a-route) describes how to write them and what each part of `describeRoute()` means.

## Every route owns its own security

**Mounting under `/api` does not authenticate anything.** `/api` is a location. A route with no `auth.required()` is public regardless of where it mounts.

Never depend on middleware installed by another route, or on the order contributions happen to be registered in. Contribution order changes when a plugin is added, and a route protected only by someone else's middleware silently becomes public.

`auth.required()` rejects anonymous requests with `401 UNAUTHENTICATED`, reason `AUTHENTICATION_REQUIRED`. `auth.optional()` attaches the session when present without rejecting.

## Authorization, when identity is not enough

Authentication answers who is calling. Authorization answers whether they may perform this action. Sensitive operations need both:

```ts
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import {
  ApiError,
  apiErrorResponses,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';

export const orderAdminRoutes: AppApiRouteContribution<Application> =
  defineApiRoutes((app) => {
    const router = new Hono();
    const routes = new Hono<AuthorizationEnv>();
    const auth = app.container.resolve(authenticationToken);
    const authorization = app.container.resolve(authorizationToken);

    routes.use('*', auth.required(), authorization.middleware());
    routes.get(
      '/',
      describeRoute({
        tags: ['Orders'],
        summary: 'List orders for administration',
        operationId: 'listAdministeredOrders',
        responses: {
          '200': listResponse(OrderSchema),
          // 401, 403 and 500: authenticated, with a permission check. No validator, so no 400.
          ...apiErrorResponses,
        },
      }),
      async (context) => {
        const allowed = await context.get('authz').can({
          resource: { type: 'settings', id: 'orders-admin' },
          action: 'read',
        });
        if (!allowed) {
          throw new ApiError({
            status: 'PERMISSION_DENIED',
            reason: 'ORDERS_ADMIN_DENIED',
            domain: 'orders',
            message: 'Reading the order administration is not allowed.',
          });
        }

        const { rows, total } = await listOrders();
        return context.json({ data: rows, meta: { total } });
      },
    );

    router.route('/orderAdmin', routes);
    return router;
  });
```

Use a stable `resource`/`action` pair per operation — `read` and `create` are distinct decisions. The pair must be registered: `settings`, `composite` and `database.collection` deny an item or action nobody added, so this route's owner calls `authz.settings.add({ id: 'orders-admin', title, actions: [{ name: 'read' }] })` in its provider's `boot` and may list it in an administration subsection with `authz.ui.place({ type: 'settings', id: 'orders-admin' }, { section })`; an unplaced item is listed under Administration's "Other". `can` is true only for an unconditional permit; a check that depends on records, such as a `database.collection` grant with record access, is conditional and needs the policy flow below.

### Enforce record, field and relation policies

Read [application permission development](authorization.md) and the installed `nocobase-app-plugin-authorization` Skill before building data access. Register each governed collection explicitly in the owning provider with `authz.database.collections.add({ name, title, actions? })`; the database supplies field/relation metadata. Unregistered collections are denied even to unrestricted users.

For ordinary collection CRUD, resolve and bind the policy:

```ts
const policy = await authz.database.policyFor(
  'customers',
  context.get('authz'),
);
if (policy.read === false) {
  throw new ApiError({
    status: 'PERMISSION_DENIED',
    reason: 'CUSTOMERS_READ_DENIED',
    domain: 'customers',
    message: 'Reading customers is not allowed.',
  });
}
const customers = database.repository('customers').withPolicy(policy);
return context.json({ data: await customers.findMany() });
```

For a business operation, call the request context's `authorize({ resource: { type: 'composite', id }, action })` once, reject denied or missing policies, and bind each table's `decision.conditions.database[collection]` policy. Do not replace it with aggregate collection authorization: grants from another business operation could widen the result. `require` rejects conditional decisions; `can` reports feature visibility rather than access to a specific record.

Bound repositories enforce rows, fields and relations together. Keep multi-table writes transactional and business-state predicates in the update. Map out-of-scope `RECORD_NOT_FOUND` errors consistently without exposing hidden records. Never fetch unrestricted rows and filter them in the browser.

### Repository API endpoints

Keep `defineRepositoryApiRoutes` and its static policies. For business authorization, follow the installed authorization Skill’s `references/repository-routes.md`: `authz.database.authorizeRepository({ repository, resource, actions })` binds Repository methods to typed business actions and narrows the existing policy through middleware. Authenticate first and cover every action of the protected exposure. Use the shortcut when one Repository operation and one data scope complete the action with standard input/output; independent type/length validation can remain middleware. Persisted-state checks, side effects, multiple scopes and enriched responses require custom handlers: project title/notes editing fits the shortcut, while draft quote editing, quote submission and order delivery do not. One resource can use both styles for different actions. Do not substitute collection-aggregated grants for a business-action decision.

Static endpoint policies only narrow user grants. Read/write relation capabilities must be explicitly granted; a relation in the static shape does not create permission. Use the authorization Skill's `references/business-module.md` for the full workflow and `references/fluent-registration.md` for field/relation declarations. The installable authorization example demonstrates quote submission and delivery responsibilities.

## Scope middleware to paths you own

Use the explicit path, or an isolated sub-router mounted at your prefix as above. A `router.use('*', ...)` on the top-level router leaks into contributions mounted later and is the way an unrelated endpoint accidentally becomes protected — or, worse, the way yours accidentally is not.

## Deliberately public routes

A third-party webhook cannot present a login session, so it is public by design. Public still requires a security boundary:

```ts
router.post('/callbacks/payment', async (context) => {
  const signature = context.req.header('x-payment-signature');
  const body = await context.req.text();

  if (!signature || !verify(body, signature)) {
    return context.json({ code: 'INVALID_SIGNATURE' }, 401);
  }

  await acceptPayment(body);
  return context.json({ accepted: true }, 202);
});
```

A root route is not under `/api`, so its responses are whatever the third party's protocol expects rather than the standard `/api` body, and it is not part of the API document.

A public route under `/api`, such as a status probe or data the sign-in page reads before anyone is signed in, still declares itself, and adds `security: []` to its `describeRoute()` so the document does not claim it needs a session or an API key.

Verify the signature, and handle timestamps, replay protection, and idempotency as the third-party protocol requires. Record in a comment why the route is public. Test anonymous requests with a missing signature, a wrong signature, a valid signature, and a duplicate delivery.

## Structuring larger routes

One or two handlers belong directly in the factory. When a domain grows several handlers or shared error handling, extract a function that returns its own `Hono` and mount it:

```ts
export function createOrderRoutes(options: CreateOrderRoutesOptions): Hono {
  const routes = new Hono();
  routes.use('*', options.auth.required());
  routes.get(
    '/:orderId',
    describeRoute({
      tags: ['Orders'],
      summary: 'Get an order',
      operationId: 'getOrder',
      responses: {
        '200': dataResponse(OrderSchema),
        '401': apiErrorResponse(401),
        '404': apiErrorResponse(404),
        '500': apiErrorResponse(500),
      },
    }),
    apiValidator('param', OrderParams),
    async (context) =>
      context.json({
        data: await options.orders.get(context.req.valid('param').orderId),
      }),
  );
  return routes;
}
```

Do not write a helper that mutates a router passed in by its caller. Returning a router you own keeps the security boundary inside the thing being tested.

## Lists and statistics: a fixed number of queries

A route that answers many rows or figures reads them with a fixed number of queries, whatever the row count. The database API is in the `nocobase-db` Skill.

- Read each kind of data once for all rows: one query with `IN (...)` over the row ids, then join the results in memory. Never call a per-item function or Repository read inside a loop or a `Promise.all` over rows.
- When per-item database work genuinely cannot be batched, bound its concurrency to a small number rather than starting one query per item at once: an unbounded `Promise.all` can exhaust the connection pool and stall every other request, not just this one.
- A list row carries only what the row shows. Expensive per-item work — diagnostics, "why is this waiting", full histories — belongs to the item's own detail endpoint, which the client usually reads when a detail view opens. When you add a field to a list response, check how much it adds to the response size across a full page of rows.
- A detail endpoint computes only what its consumer displays. Put expensive optional sections behind a separate endpoint or an explicit, validated option, and do not compute them before checking the option: unused enrichment can dominate a frequently refreshed detail read. Right: `includeProgress ? await computeProgress(id) : undefined`; wrong: always computing progress and then dropping it from the browser response. A caller hint in a request log is not a permission or a substitute for the declared response contract.
- A component that needs one small fact, such as whether the viewer follows an item, gets a small endpoint answering that fact rather than reading a whole list or overview.
- Aggregate in the database: `COUNT`, `SUM`, `GROUP BY` through the Repository's `count`/`groupBy` or the query builder. Never load rows to count or sum them in JavaScript.
- One chart is one request, so charts load, fail, refresh and cache on their own. Each chart's request computes its figures with a fixed number of aggregate queries: one `GROUP BY` day, not a query per day or per item.
- Bound every statistic by a time range or a limit. A column a large table is filtered or grouped by needs an index — see [migrations](migrations.md).
- An aggregate that is expensive and read often is cached briefly with the application's cache (`cachingToken` from `@nocobase/app-server/caching`) rather than recomputed per request.
- Test it with query-count upper bounds at small and large row/group counts, not elapsed time: machine speed can hide duplicated work. Right: `expect(queryCount).toBeLessThanOrEqual(3)` for both ten and a thousand rows; wrong: `expect(elapsedMs).toBeLessThan(100)`. See [testing](testing.md#what-to-test-by-change).

The browser side — refreshing such a list or chart from realtime events — is in [client API requests](frontend/references/api.md#keeping-lists-and-charts-live).

## Frequently called endpoints

An endpoint called on a timer — polling, a heartbeat, a status badge every open page reads — costs its per-call price times its call frequency across every client, so a few milliseconds per call can add up to a large share of the database's time. Estimate both before writing one.

- Usually keep it read-only, without writes or a transaction. Work that has to write, such as recording last-seen times or cleaning up, can often move to a less frequent place: a scheduled job (see [services and jobs](services-and-jobs.md#work-that-runs-on-a-schedule)), or a write only when the value actually changed.
- Read-only code usually needs no transaction, here or anywhere else. A transaction holds a connection for its whole duration and can make reads cost more; use one only for writes that must succeed or fail together.
- Prefer answering a small fact over a list or overview, as the section above describes, and consider caching it briefly when many clients ask the same question.
- Publish one realtime signal per domain change, with affected ids and changed fields (within the topic's authorization scope), rather than publishing the same change on several topics: a page subscribed to all of them otherwise multiplies its reads. Right: one `orders` event with `{ ids: [id], changed: ['status'] }`; wrong: that same change on `orders`, `orderDetails` and `orderStats`. Consumers use the payload as described in [client refresh rules](frontend/references/api.md#keeping-lists-and-charts-live).

Measure before and after with request logs on the same dataset and action sequence. Group completion entries by `req.method`, route template `req.path`, safe `req.query` and `req.caller` to separate filters and browser, CLI and runner traffic; caller labels are transport hints, not authenticated identities. Query logging omits unsafe values, so do not infer an absent filter or add raw URLs, secrets or free text to recover it. Compare queries per request and requests per event per open tab, accounting separately for initial loads and background polling: time-window totals change with tab count and activity. Right: 30 browser reads / 5 events / 2 subscribed tabs = 3 reads per event per tab; wrong: claiming an improvement because one minute had fewer total requests. Lock the resulting request bound in the [frontend tests](frontend/references/api.md#keeping-lists-and-charts-live).

## Keep the layers apart

Routes handle HTTP: parsing input, checking permission, shaping the response and status. Domain logic goes in a service under `server/providers/` — see [services and jobs](services-and-jobs.md). A service should not read a Hono context or decide status codes.

## Registering

Export the contributions in order from `server/routes/index.ts`:

```ts
const routes: readonly AppRouteContribution<Application>[] = [
  apiRoutes,
  rootRoutes,
];

export default routes;
```

Declaration modules must not connect to the database, start workers, or execute route factories at import time.

## Take over a plugin's API route

Never register a plugin's endpoint again in `server/routes/`: start fails with `Duplicate API route`, and the message says to use `nocobase plugin eject`. When a plugin lists the endpoint as ejectable (`pnpm nocobase plugin eject <package> --list`; a server unit is named by its OpenAPI `operationId`, such as `usersUpdateUser`), eject it:

```bash
pnpm nocobase plugin eject @nocobase/app-plugin-users usersUpdateUser
```

The copy lands in `server/overrides/<package>/<path below the plugin's server/>`, such as `server/overrides/@nocobase/app-plugin-users/routes/users/update.ts`, and the command regenerates `server/overrides/index.ts`, which `server/runtime.ts` passes to `defineAppRuntime()` as `apiRouteOverrides`. An override replaces the plugin's endpoint with the same method and path where the plugin mounted it, so matching order is unchanged and every other route of the plugin, its router-level middleware included, stays the plugin's. The API document, the CLI route metadata and `app.overriddenApiRoutes` describe the override.

Rules for a copy:

- Keep the header line, the method and the path, and do not edit `server/overrides/index.ts`; the command owns both.
- Keep every middleware inline on the route, in order: authentication and authorization first, then audit and the validators. Do not remove a guard, add a `use()` or a wildcard, or register a second path in the file: an override registers its one endpoint and nothing else.
- Only add to the contract: extend the plugin's Zod schemas with `.extend()` for an accepted or returned field, declare it in `describeRoute()`, and keep every field, status and error the endpoint already has. Unknown fields stay rejected.
- Write what the route adds in the transaction the plugin's helper provides, so it commits with the plugin's change; the plugin's Skill names the helper, such as `submitUserChange(..., { transaction: true })` for users.
- Import application code by a relative path from the copy; the server has no `#` alias.
- Test what the copy adds through the started application, as [testing through the whole application](testing.md#testing-through-the-whole-application) describes: the added field, the unpermitted `403`, and an unknown field still `400`. The template's `tests/server/plugin-route-overrides.test.ts` already sends an anonymous request to every override and expects `401`, and `tests/project/plugin-overrides.test.ts` runs the `--check` consistency check. A test that starts the runtime without the plugins builds it with `runtimeWithoutPlugins()` from `tests/helpers/reduced-runtime.ts`, which leaves the overrides out too.

What start-up errors about overrides mean:

| Message contains                                                                     | Cause and fix                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overrides nothing: no plugin registers <METHOD> <path>`                             | The plugin no longer has that endpoint (an upgrade renamed or removed it), or the plugin is not registered. Run `pnpm nocobase plugin eject --status`, compare the copy with the installed source and re-eject or remove it.                                                 |
| `one of the application's own routes`                                                | An override targets an application route; change that route where it is defined.                                                                                                                                                                                             |
| `is overridden twice`                                                                | Two overrides replace one endpoint; remove one.                                                                                                                                                                                                                              |
| `answers every method`, `registers no endpoint`, `which is not one of its endpoints` | The copy registers more or other than its one endpoint; restore the plugin's shape with inline middleware.                                                                                                                                                                   |
| `API route override ... could not build its router: ...`                             | The override's factory failed, most often because the plugin whose route it overrides is not registered, as in a test started with a reduced plugin list; leave that plugin's overrides out of `apiRouteOverrides` (`runtimeWithoutPlugins()` in the template's tests does). |

`pnpm nocobase plugin eject <package> <unit...> --remove` gives the endpoint back to the plugin.

## Calling from the browser

In React components and custom Hooks, use `useApiClient()` from `@nocobase/app-client` to obtain the application's HTTP client so requests follow the configured `api.baseURL`. Outside React, resolve `apiClientToken` from the application's services or pass the client explicitly. Request paths are relative to that base; do not hardcode `/api` or the deployment mount path. See [client API requests](frontend/references/api.md) for client resolution, custom requests, uploads, cancellation, errors and remote Repository operations.

## Verify

- An anonymous request returns `401`.
- An authenticated request without permission returns `403`.
- A caller restricted to their own records cannot read, update, or delete someone else's — verified by request, not by reading the code.
- A permitted request returns the expected payload.
- Middleware does not leak into other routes.
- Every `/api` route is declared: after `app.start()`, `findUndeclaredApiRoutes(app)` is empty, and the route appears in `GET /api/swagger` with its `operationId`. See the Verify section of [HTTP API design](http-api.md#verify).
- A public route rejects missing and invalid signatures, and handles duplicate delivery.
- A list or statistics route makes the same number of queries for ten rows as for a thousand.
- A frequently called route stays read-only and outside a transaction, or its writes have a reason to be there.
