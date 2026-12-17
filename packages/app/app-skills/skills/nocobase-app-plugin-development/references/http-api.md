# HTTP API rules for plugins

Every route a plugin contributes with `defineApiRoutes()` follows these rules. They are Google's API design guidelines with custom methods separated by a slash, `/users/{userId}/disable`, instead of a colon. The application-level source of truth is `packages/app/app-skills/skills/nocobase-app-development/references/http-api.md`; this page applies it to plugin development. Root routes from `defineRootRoutes()` answer whatever their protocol requires, such as a payment provider's webhook, and are not bound by these rules.

## Paths

- **Every segment is camelCase.** `/apiKeys`, never `/api-keys` or `/api_keys`. Collections are plural nouns.
- **Every route starts with the plugin's namespace:** the package name without `app-plugin-`, in camelCase, in its singular or plural form. All of the plugin's resources live under that one namespace.
- **When the main resource has the plugin's name, the segment appears once.** The users plugin serves `/users` and `/users/{userId}/disable`, never `/users/users`.
- **When the resource word differs, it follows the namespace.** The scheduler plugin serves `/scheduler/schedules`; `@nocobase/app-plugin-notification-in-app` serves `/notificationInApp/...`.
- **A plugin mounted through another plugin's dispatcher keeps the host's namespace.** The authorization rule plugins use `defineApiRoutes` and answer under `/authorization/defaultAccess`, `/authorization/sharingRules` and `/authorization/restrictionRules`; their errors use the domain `authorization`.
- **`/auth`, `/healthz` and `/swagger` are reserved** for Better Auth, the health check and the API documentation.
- **Register fixed segments before path parameters.** Hono matches in registration order and the first match wins silently, so `/orders/archived` goes before `/orders/:orderId`. A user-chosen id must never equal a fixed sibling segment: reject it at creation with `400 INVALID_ARGUMENT` and a field violation, or a record whose chosen id is `archived` becomes unreachable.
- **Do not repeat `/api`** or a deployment base path in the source path; the runtime adds both.

## Methods

| Operation                         | Method   | Path                         | Success                  |
| --------------------------------- | -------- | ---------------------------- | ------------------------ |
| List                              | `GET`    | `/orders`                    | `200 { data: [], meta }` |
| Get one                           | `GET`    | `/orders/{orderId}`          | `200 { data }`           |
| Create                            | `POST`   | `/orders`                    | `201 { data }`           |
| Update some fields                | `PATCH`  | `/orders/{orderId}`          | `200 { data }`           |
| Replace a singleton configuration | `PUT`    | `/orders/configuration`      | `200 { data }`           |
| Delete                            | `DELETE` | `/orders/{orderId}`          | `204`, no body           |
| Custom method on one resource     | `POST`   | `/orders/{orderId}/cancel`   | `200 { data }`, `202` or `204` |
| Custom method on a collection     | `POST`   | `/orders/archiveCompleted`   | `200 { data }`, `202` or `204` |

- A custom method is a camelCase verb or verb + noun with no preposition (`/send` with `{ userId }`, not `/sendToUser`) and never `get`, `list`, `create`, `update` or `delete`. Paired operations take paired verbs: `/enable` and `/disable`.
- A custom method answers `200 { data }` when it has a result, `202` when the work continues asynchronously, and `204` when there is nothing to return.
- One operation has exactly one URL. Remove a second route that does the same thing.
- `GET` never changes state. Marking a message read when a list opens is a separate `POST` custom method, and a `GET` does not delete expired rows or rewrite the session or its cookies as a side effect; cleanup belongs to the writers or a scheduled job.
- `DELETE` carries no body; a confirmation is `?confirm=true`. A delete whose work continues after the response may answer `202`.

## Responses

A success is `{ data }` and a list is `{ data: [...], meta }`. Never answer a bare array or object. A list pages one of two ways: `page` and `pageSize` with `meta: { page, pageSize, total }` for administrative tables, or `pageSize` and `pageToken` with `meta: { nextPageToken }` for feeds, logs and inboxes. `pageSize` defaults to 20 and is capped at 100; a route that needs a larger cap says why in a comment. Search is `q`, ordering is `orderBy`. A bounded configuration list, such as providers, roles, templates or catalogs, may skip paging but still answers `{ data, meta }` with at least `meta.total`; every other list pages. `meta` may carry fields beyond the standard ones. Ids are strings in responses and inputs, times are RFC 3339 strings (`z.iso.datetime()` on input), booleans are real booleans, and field names are camelCase.

## Errors

Throw `ApiError` from `@nocobase/app-server/router`; never write an error body by hand.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

The application renders it as `{ error: { code, status, reason, domain, message, requestId } }`, with optional `localizedMessage`, `fieldViolations` and `metadata`. `domain` is the plugin's namespace exactly as its URLs spell it, and a plugin has one domain even when it serves several URL prefixes: every AI knowledge base error is `aiKnowledgeBases`. An error passed through from another plugin keeps the domain of the plugin that defined its reason, so the users plugin passing on `LAST_ASSIGNMENT` answers with domain `authorization`. `reason` is UPPER_SNAKE_CASE, unique within the domain and stable once released; keep an existing reason when you change a route. Facts a client needs about the failure, such as an upload offset, go in `metadata`.

| `status`              | HTTP | Use for                                                   |
| --------------------- | ---- | --------------------------------------------------------- |
| `INVALID_ARGUMENT`    | 400  | The request is malformed or a field is invalid            |
| `FAILED_PRECONDITION` | 400  | The request is valid, but the resource's state forbids it |
| `UNAUTHENTICATED`     | 401  | No valid session or API key                               |
| `PERMISSION_DENIED`   | 403  | Not allowed                                               |
| `NOT_FOUND`           | 404  | Allowed, but the resource does not exist                  |
| `ALREADY_EXISTS`      | 409  | Creating something that already exists                    |
| `ABORTED`             | 409  | A concurrent change, idempotency or offset conflict won   |
| `RESOURCE_EXHAUSTED`  | 429  | A rate limit or quota                                     |
| `UNAVAILABLE`         | 503  | A dependency is down; retrying later may succeed          |

`413` and `415` are the only statuses outside the table, both an `INVALID_ARGUMENT` with `httpStatus: 413` or `httpStatus: 415`: `413` only for an oversized request body, `415` only for an unsupported request content type. A generated output that grows too large is `400 FAILED_PRECONDITION`, and a file with the wrong extension is `400 INVALID_ARGUMENT`. There is no `422` (use `INVALID_ARGUMENT` or `FAILED_PRECONDITION`) and no `502` (use `UNAVAILABLE`). `500 INTERNAL` is never thrown on purpose; the application answers an unexpected error with it.

Which resource is missing decides the status. The resource the URL names is missing: `404 NOT_FOUND`, never a 400 or 500. A resource the body or query refers to is missing: `400 INVALID_ARGUMENT` with a `fieldViolations` entry naming the field. Check permission before existence, so a caller without access gets `403` whether the resource exists or not. Check it before input validation too: authorization goes in middleware ahead of `apiValidator()`, and nothing, a stored record or an uploaded file, is written before the permission check passes.

A router's own `onError` may only turn the plugin's own domain errors into `ApiError`, and hands everything else to `apiErrorHandler` from `@nocobase/app-server/router`: it renders what the framework recognizes — `ApiError`, `HTTPException`, an error carrying a 4xx `status` such as `AuthorizationDeniedError`, and a Repository error the caller can act on — and rethrows the rest. Use it even though the application would render the same errors: a router tested on a bare Hono has no `/api` handler, and its tests should still see the standard body. Never translate a Repository error yourself; let it propagate.

## Input

Validate every path parameter, query, header and JSON body with zod through `apiValidator(target, schema)` from `@nocobase/app-server/router`, and read input only through `context.req.valid(...)`. A JSON body uses `z.strictObject`, so an unknown field is rejected; query and path parameters use `z.object`. An invalid request is answered `400 INVALID_ARGUMENT` with reason `INVALID_INPUT` and a field violation per problem before the handler runs. `apiValidator()` also declares the input in the [API document](#api-documentation), so it replaces `validator(target, (value) => parseApiInput(schema, value))`; `parseApiInput()` answers the same error but declares nothing and is superseded.

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

import { CancelOrderInput, OrderParams, OrderSchema } from './schemas.js';

router.post(
  '/orders/:orderId/cancel',
  requireOrderUpdate,
  describeRoute({
    tags: ['Orders'],
    summary: 'Cancel an order',
    operationId: 'ordersCancelOrder',
    responses: {
      '200': dataResponse(OrderSchema, 'The cancelled order.'),
      // 401, 403 and 500. The validators below add the 400 for invalid input.
      ...apiErrorResponses,
      // A 400 for another reason than invalid input is listed by the route.
      '400': apiErrorResponse(
        400,
        'The order is already cancelled (`ORDER_NOT_OPEN`).',
      ),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

Here `requireOrderUpdate` stands for the route's permission middleware, which runs before `describeRoute()` and the validators.

Keep schemas in `server/routes/schemas.ts`, or a `server/routes/schemas/` directory, and derive service types with `z.infer` rather than a second interface. Exported schemas in generated plugins need explicit annotations for `isolatedDeclarations`, including input schemas, not only response schemas. Preserve the schema shape so `apiValidator()` retains typed input; for example:

```ts
export const PreviewQuery: z.ZodObject<{ text: z.ZodString }> = z.object({
  text: z.string().trim().min(1).max(200),
});
export type PreviewInput = z.infer<typeof PreviewQuery>;
```

Check the annotation against the installed Zod version and run the plugin’s typecheck and declaration build. Never use `z.any()`; use `z.unknown()` only for a value that is genuinely free-form, such as a user-defined JSON payload, with a comment saying why it cannot be described precisely. `zod` is a `dependency` of the plugin. A binary or multipart body validates its headers, path parameters and query the same way and its body in code, answering `413` or `415` through `httpStatus` when it is too large or of the wrong type.

A size limit on the request body is optional. Set one on a route that needs it, such as an upload or a route whose input should stay small, with `bodyLimit` from `hono/body-limit`, and answer an oversized body in the standard shape; the application may also set a ceiling over every route with `api.bodyLimit` in `config.yml`, off by default. A route applies its own like this:

```ts
bodyLimit({
  maxSize: 10 * 1024 * 1024,
  onError: (context) =>
    apiErrorHandler(
      new ApiError({
        status: 'INVALID_ARGUMENT',
        reason: 'BODY_TOO_LARGE',
        domain: 'orders',
        message: 'The request body exceeds 10 MiB.',
        httpStatus: 413,
      }),
      context,
    ),
});
```

## API documentation

The application generates an OpenAPI 3.1 document from every `/api` route and serves it at `GET <APP_BASE_PATH>/api/swagger` (JSON) and `GET <APP_BASE_PATH>/api/swagger/docs` (Swagger UI) to a signed-in session or a valid API key; with no access check registered both answer `404`. To learn what an application or another plugin already serves, read that document rather than route sources: `curl -H "x-api-key: <key>" http://127.0.0.1:13000/main/api/swagger`, with `/main` replaced by the application's base path. The full rules are in the "API documentation" section of `packages/app/app-skills/skills/nocobase-app-development/references/http-api.md`; a plugin follows them like this:

- **Every hand-written route declares itself** with `describeRoute()` after its authentication and permission middleware and before its `apiValidator()`s: `tags` is the plugin name in PascalCase (`Scheduler`, `Users`), `summary` an English verb phrase, `operationId` the namespace, a verb and the resource in camelCase, unique across the application (`schedulerListOccurrences`). A route that declares nothing is a defect.
- **CLI and MCP commands** come from the same document. A route without `cliRoute({ command })` is named after its tag, path and method (`GET /api/users/{userId}` → `users get`). The CLI and MCP group commands by their first word, so once one route of a tag names its command (`user list`), give every route of the tag whose derived command would start with another word a command in the same group (`...cliRoute({ command: 'user get' })`), or keep it off the command line with `...cliRoute(false)`. Otherwise it forms a group of its own, and `openapi check` reports it with the command to add.
- **Responses** use `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()` for `204`, and `apiErrorResponse(status, description?)` for each error status. Do not list `400` for input validation: a route that uses `apiValidator` gets the `400` automatically. List `400` yourself only for another reason, such as a failed precondition. `apiErrorResponses` is `401`, `403` and `500`, for an authenticated route with a permission check; otherwise list each status the route can return with `apiErrorResponse(code)`.
- **Schemas** live in `server/routes/schemas.ts`. A schema several routes share carries `.meta({ ref: '<PluginName><Thing>' })`, public fields carry `.meta({ description })`, and a response schema describes what the handler returns, annotated with the service's view type (`export const OrderSchema: z.ZodType<OrderView> = z.object({ ... })`) so the two cannot drift apart without failing `typecheck`.
- **A route reached without a credential** declares `security: []`; every other route inherits the session cookie or `x-api-key` requirement.
- **Hide a route** with `describeRoute({ hide: true })` and a one-line comment saying why, only when it is (a) part of the application's shell or build, such as locale bundles, asset serving or development-only routes; (b) a browser-only flow such as an OAuth redirect or callback; (c) a documentation route; (d) a transport that is not HTTP request and response, such as a WebSocket upgrade; or (e) a fallback router registered only while the plugin is unconfigured, answering `503` until the real routes replace it. Admin and settings routes are documented.
- **Data endpoints** are documented by the framework. A field the exposure adds to every returned record that the Collection does not have is declared in the exposure's `computedFields: { name: schema }`.
- **Existing extensions on the authorization dispatcher** may be registered as `authz.routes.add(path, createRouteHandler(router))`, with `createRouteHandler` from `@nocobase/app-plugin-authorization/server/extension`, and each route of `router` declares itself; they are documented automatically at their full path and checked like any other route.
- **A plugin's own runtime dispatcher**, a catch-all that hands each request to a router chosen at request time, hides those routes from the document, so the plugin registers each router with `container.resolve(apiDocsToken).addApiRouter({ owner, prefix, scope?, router })`: `prefix` is the full path the router's paths follow, such as `/api/authorization`, and `scope` the sub-path the dispatcher actually forwards to it, such as `/sharingRules`; a route outside `prefix` + `scope` is never reached and is reported as undeclared. A target that is not a Hono router, such as a plain function, is registered with `addUndeclaredApiRoute({ owner, method, path, reason })` and is always reported, never documented.
- **Streaming routes** document their media type, `text/event-stream` or `application/x-ndjson`, with a description of the frame format.
- **Never depend on `hono-openapi`.** Import `describeRoute`, `apiValidator` and the response helpers from `@nocobase/app-server/router`; the declarations are attached under a symbol only the application's copy reads, and `pnpm peers:check` fails a plugin that declares `hono-openapi`.

## Exceptions

- **Data endpoints from `defineRepositoryApiRoutes`** are `POST /api/{name}/{action}`, such as `POST /api/salesOrders/findMany`. The exposure name is a camelCase segment matching `/^[a-z][a-zA-Z0-9]*$/` and is checked when the routes are declared; name it after its Collection, never after a plugin namespace whose first segment it would share. Errors use the standard body with domain `app`. The file plugin's `POST /api/{name}/uploadOne` and `POST /api/{name}/uploadMany` on a file exposure belong to this exception and take a multipart body.
- **Better Auth's routes under `/api/auth/`** stay as the library defines them.
- **`GET /api/healthz`** keeps the body probes read.
- **Streaming responses** (server-sent events, NDJSON) stay streaming and keep their frame format once the stream has started; their path, method and input validation follow the rules above. Everything detectable before the stream opens — invalid input, a missing resource, a refused permission, an exceeded limit — is answered with the standard error body before the first frame, never as an error frame inside a `200` stream.

## Clients

`ApiClientError` from `@nocobase/app-client` exposes `status`, `reason`, `domain` and `requestId`. Branch on `reason`, never on `message` and never by reading `payload` yourself.

## Verify

- Every failure is the standard body; tests assert `error.reason`, not the message.
- An invalid body is `400` with the field in `fieldViolations`, and an unknown body field is rejected.
- A missing path resource is `404`, a missing referenced resource is `400`, and a forbidden one is `403` whether it exists or not.
- A caller without permission gets `403` before input validation and before anything is written.
- Where a route sets a body limit, a body over it is `413` with reason `BODY_TOO_LARGE`.
- A `GET` changes nothing, not even expired rows or the session, and a list returns `{ data, meta }` with its paging parameters honored and capped.
- Every route is declared. A test starts the application and expects `findUndeclaredApiRoutes(app)` and `findApiDocumentSchemaProblems(document)` from `@nocobase/app-server/router` to be empty and the document to contain the plugin's `operationId`s. Source contributors also follow the repository-local OpenAPI validation rules.
