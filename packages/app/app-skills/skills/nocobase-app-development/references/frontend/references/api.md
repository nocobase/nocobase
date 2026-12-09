# Calling backend endpoints

Every endpoint request goes through the HTTP client the application provides:

- **Do not** create your own client, do not use `fetch` or axios, do not hard-code `/api`, and do not build endpoint URLs from `location`. The client's base URL (the configuration key `api.baseURL`, by default `resolveAppUrl('/api')`) already includes the deployment base path (for example `/main`).
- For a URL served by the application, such as an API download `href`, an API-backed image or a page link, use `resolveAppUrl('/api/…')` from `@nocobase/app-client`, which adds the runtime deployment base path. Keep runtime-generated resources on this helper.
- For a static file shipped in the frontend build, use `resolveAssetUrl('/assets/logo.png')` from `@nocobase/app-client`. Paths are relative to the client output root (`dist/client/assets/logo.png` in this example), with or without a leading slash. The helper uses Vite's absolute HTTP(S) `base` when configured, and otherwise falls back to `resolveAppUrl`; existing absolute, protocol-relative, data and blob URLs are preserved. The templates set `base` from `CDN_BASE_URL` during the build, and Vite writes it into the client code as `import.meta.env.BASE_URL`. Changing CDN settings requires rebuilding and uploading the matching files. Business code should call the helper rather than read the build variable itself.
- Import `useApiClient`, `apiClientToken`, the `ApiClient` type and `ApiClientError` from `@nocobase/app-client`. That way the application and plugins share one runtime and one error class, which is what makes `instanceof ApiClientError` reliable.

## Endpoints and types used in the examples

The examples use a "projects" domain: `GET` and `POST /api/projects`, `GET`, `PATCH` and `DELETE /api/projects/:id`, with a 409 `ALREADY_EXISTS` error, reason `PROJECT_NAME_TAKEN`, for a duplicate name. They follow the application's HTTP API rules ([`../../http-api.md`](../../http-api.md)): ids are strings, a list answers `{ data, meta }`, and a failure carries a `reason`. The `Project` and `ProjectList` types are those of the UI reference's [`model.ts`](../../../assets/ui-reference/client/pages/ui-reference/model.ts).

## Getting the client

| Where                               | How                                         |
| ----------------------------------- | ------------------------------------------- |
| Components, custom hooks            | `useApiClient()`                            |
| Methods of a client ServiceProvider | `this.app.services.resolve(apiClientToken)` |
| Plain functions                     | Passed in by the caller, typed `ApiClient`  |

- `useApiClient()` is the same as `useService(apiClientToken)`: both return the current application's one client, and both can only be called inside the application (below `AppClientRoot`). It does not create a client and does not manage request state (see "Loading data in a component").
- Do not create or resolve the client at module top level.

### In components and custom hooks

Like any other hook, `useApiClient()` can only be called at the top level of a component or custom hook; the `api` it returns can be used in event handlers, effects and returned functions. Here is a custom hook in the page folder (`client/pages/projects/use-set-project-status.ts`):

```ts
import { useApiClient } from '@nocobase/app-client';
import { useCallback } from 'react';

import type { Project, ProjectStatus } from './types.js';

/** The page's own hook: returns a function that changes a project's status. */
export function useSetProjectStatus(): (
  id: string,
  status: ProjectStatus,
) => Promise<Project> {
  // Get the client at the top level of the hook; the returned function can be called from event handlers.
  const api = useApiClient();
  return useCallback(
    async (id: string, status: ProjectStatus) => {
      const { data } = await api.request<{ data: Project }>({
        path: `projects/${encodeURIComponent(id)}`,
        method: 'PATCH',
        json: { status },
      });
      return data;
    },
    [api],
  );
}
```

### In a client ServiceProvider

Resolve it with `this.app.services.resolve(apiClientToken)` in methods such as `boot()` and `start()`. During `register()` the providers are still registering their services, so do not resolve it there, in a constructor or at module top level. The following adds a provider to `client/service-provider.ts`:

```ts
import { apiClientToken, ClientApplication } from '@nocobase/app-client';
import type { ClientServiceProviderConstructor } from '@nocobase/app-client/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

// …

/** Reports once after the application starts (assumes the backend provides POST /api/clientEvents). */
export class ClientEventsProvider extends ServiceProvider<ClientApplication> {
  // Name a provider after the application's package, as client/service-provider.ts does.
  public readonly name: string = 'my-app/client-events';

  public override start(): Promise<void> {
    // Resolve in methods such as boot() and start(): by then every provider has finished register().
    const api = this.app.services.resolve(apiClientToken);
    // Do not wait for the result; a failure is only logged and does not affect application startup.
    void api
      .request({
        path: 'clientEvents',
        method: 'POST',
        json: { type: 'app-started' },
      })
      .catch((error: unknown) => {
        console.warn('Failed to report the client start', error);
      });
    return Promise.resolve();
  }
}

const serviceProviders: readonly ClientServiceProviderConstructor[] = [
  DefaultClientServiceProvider,
  ClientEventsProvider,
];

export default serviceProviders;
```

- If the Promise returned by `start()` rejects, the whole application fails to start; awaiting a request also delays startup. Do not await requests the application can do without, and handle their failures yourself.

### In plain functions

Plain functions cannot call hooks. When one needs the client, the caller passes it in, with the parameter typed `ApiClient`. When the same request repeats across several components of a page, you can write it as a function like this in the page folder (`client/pages/projects/project-api.ts`):

```ts
import type { ApiClient } from '@nocobase/app-client';

import type { Project, ProjectStatus } from './types.js';

export interface ProjectChanges {
  readonly name?: string;
  readonly owner?: string | null;
  readonly status?: ProjectStatus;
}

// A plain function cannot call hooks: the caller passes the client in.
export async function fetchProject(
  api: ApiClient,
  id: string,
  signal?: AbortSignal,
): Promise<Project> {
  const { data } = await api.request<{ data: Project }>({
    path: `projects/${encodeURIComponent(id)}`,
    signal,
  });
  return data;
}

export async function updateProject(
  api: ApiClient,
  id: string,
  changes: ProjectChanges,
): Promise<Project> {
  const { data } = await api.request<{ data: Project }, ProjectChanges>({
    path: `projects/${encodeURIComponent(id)}`,
    method: 'PATCH',
    json: changes,
  });
  return data;
}
```

- In a component, first `const api = useApiClient()`, then call `fetchProject(api, id, controller.signal)`.
- The second type parameter of `request` constrains the type of `json`, for example `ProjectChanges` above.

## Calling an endpoint

`api.request(options)` sends one request and returns the parsed response body.

### HTTP methods

`method` is uppercase and defaults to `GET`; the choices are `GET`, `POST`, `PUT`, `PATCH`, `DELETE` and `HEAD` (`OPTIONS` is not supported). The method only decides what request is sent: which methods an endpoint accepts, what request body it takes and what it returns are decided by the server route.

| Method          | Use                                                                  | Notes                                                                                                                                                |
| --------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET` (default) | Read data                                                            | Parameters go in `query`; cannot carry `json` or `body`                                                                                              |
| `POST`          | Create a record, or trigger an action                                | The request body goes in `json`; whether a body is needed depends on the endpoint                                                                    |
| `PUT`           | Replace as a whole (when the endpoint defines replacement semantics) | Send all the writable fields the endpoint requires; do not assume omitted fields are kept                                                            |
| `PATCH`         | Partial update (when the endpoint supports it)                       | `json` is a plain object with only the changed fields, not a JSON Patch operation list                                                               |
| `DELETE`        | Delete                                                               | When the endpoint returns 204, type it `void`; when it returns JSON, declare the actual shape; send no request body unless the endpoint requires one |
| `HEAD`          | Only success or failure matters                                      | No response body; the result on success is `undefined`; cannot carry `json` or `body`                                                                |

The project endpoints are called like this (`id` is the record id, `json` is the request body):

| Operation | Code                                                                                                      |
| --------- | --------------------------------------------------------------------------------------------------------- |
| List      | `api.request<ProjectList>({ path: 'projects', query: { q, status: 'active', page: 1, pageSize: 20 } })`   |
| Get one   | ``api.request<{ data: Project }>({ path: `projects/${encodeURIComponent(id)}` })``                        |
| Create    | `api.request<{ data: Project }>({ path: 'projects', method: 'POST', json })`                              |
| Update    | ``api.request<{ data: Project }>({ path: `projects/${encodeURIComponent(id)}`, method: 'PATCH', json })`` |
| Delete    | ``api.request<void>({ path: `projects/${encodeURIComponent(id)}`, method: 'DELETE' })``                   |

- Encode every id with `encodeURIComponent` before putting it into `path`; ids are strings and may come from a URL parameter or user input.
- A list takes `q` for search, `orderBy` for ordering, and `page` with `pageSize` (20 by default, at most 100), and answers `{ data, meta: { page, pageSize, total } }`, typed like `ProjectList`. A feed or log pages with `pageSize` and `pageToken` instead, and its `meta` carries `nextPageToken` until the last page.
- Read row summaries with the list response or one batch request for the visible ids, never a child-resource request from every row: client N+1 multiplies network and server work as the page grows. Right: render `row.linkCount` supplied by the list; wrong: each row calls `projects/{id}/links` just to count links. The server batches that summary as [server routes](../../server-routes.md#lists-and-statistics-a-fixed-number-of-queries) describes.

### Parameters and response bodies

- `path` is relative to the API base URL: **do not** include `/api`, and do not include the deployment base path (such as `/main`).
- `query` holds URL parameters and works with every method. Values can only be strings, numbers, booleans, `null` or arrays of these, not nested objects. A parameter whose value is `undefined` is not sent, `null` is sent as an empty string, and an array is sent as several parameters with the same name. So for "no filter", pass `undefined`.
- `json` is the request body; the client serializes it and sets `Content-Type: application/json`.
- The options are named `query` and `json`, not axios's `params` and `data`.
- `GET` and `HEAD` cannot carry `json` or `body`. Type checking does not catch this, but the browser's fetch throws right away.
- The return value is the response body itself, not a fetch `Response`, and `data` is not unwrapped automatically: when the endpoint returns `{ data: Project }`, type it `{ data: Project }`; a list returns `{ data: [...], meta }`, so type both, such as `ProjectList`. An endpoint that answers `204` resolves to `undefined`; type it `void`. The type parameter is only a declaration; nothing is validated at runtime.
- The status code and headers of a successful response are not available; do not read `response.status` or `response.headers`. An empty response (204, `HEAD`) resolves to `undefined`, and a response that is not JSON resolves to text.
- A response that is not 2xx throws `ApiClientError`; see "Error handling".

### File uploads

Pass `FormData` in `body` (`client/pages/projects/upload-attachment.ts`):

```ts
import type { ApiClient } from '@nocobase/app-client';

export interface ProjectAttachment {
  readonly id: string;
  readonly filename: string;
}

/** Assumes the backend provides POST /api/projects/:id/attachments, which accepts a multipart form. */
export async function uploadProjectAttachment(
  api: ApiClient,
  projectId: string,
  file: File,
): Promise<ProjectAttachment> {
  const body = new FormData();
  body.append('file', file);
  // Pass FormData in body; do not also pass json, and do not set Content-Type yourself:
  // the browser generates the multipart type with its boundary.
  const { data } = await api.request<{ data: ProjectAttachment }>({
    path: `projects/${encodeURIComponent(projectId)}/attachments`,
    method: 'POST',
    body,
  });
  return data;
}
```

- Use either `json` or `body`, not both. `body` can also be a `Blob`, a string or any other type fetch supports.
- For business attachments (file collections, upload, download, preview), prefer the registered `@nocobase/app-plugin-file`, and read its Skill first. This section only covers sending a file to a custom endpoint.

### Request options

| Option        | Description                                                                                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `headers`     | Extra request headers; they override defaults with the same name. The client already sends `Accept` and `Accept-Language` (the current UI language) automatically |
| `credentials` | Defaults to `'include'`, so requests carry the sign-in session cookie                                                                                             |
| `signal`      | An `AbortSignal` for canceling the request (see the next section)                                                                                                 |

- Authentication uses the application's existing integration. Having the client does not bypass the server's authentication, authorization or the endpoint's own requirements.

## Loading data in a component

Read a list or a record with `useListData(path, options)` from `#hooks/use-list-data`, as the UI reference's [`list.tsx`](../../../assets/ui-reference/client/pages/ui-reference/list.tsx) and [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx) do; lists add the `resolveListState` pattern in [`table.md`](table.md). Do not reach for TanStack Query in a page. The options are `keepPreviousData` (keep the last data while a new query loads), `active` (`false` for a covered view: it keeps its data, defers reads and reads again when shown), and `scopes` and `merge` ("Keeping views current after a write" below). A result belongs to the query and refresh that produced it, so a late response from a superseded request is discarded, and `reload()` reads again.

When a read cannot use `useListData`, write it with `useApiClient()`, `useEffect` and an `AbortController` the same way:

```tsx
const api = useApiClient();
const [reloadCount, setReloadCount] = useState(0);
const requestKey = `${projectId}:${reloadCount}`;
// Store each result together with the request that produced it.
const [result, setResult] = useState<{
  readonly key: string;
  readonly project?: Project;
  readonly error?: unknown;
}>();

useEffect(() => {
  const controller = new AbortController();
  const key = `${projectId}:${reloadCount}`;
  api
    .request<{ data: Project }>({
      path: `projects/${encodeURIComponent(projectId)}`,
      signal: controller.signal,
    })
    .then(
      ({ data }) => {
        if (!controller.signal.aborted) setResult({ key, project: data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, error });
      },
    );
  return () => controller.abort();
}, [api, projectId, reloadCount]);

const loading = result?.key !== requestKey;
const error = loading ? undefined : result?.error;
const project = result?.project; // the last successful data, kept during a reload
```

- **No synchronous `setState` in an effect**: `setLoading(true)` at the start of an effect fails lint (`react-hooks/set-state-in-effect`). Loading is derived: a result whose `key` is not the current `requestKey` means the current request has not answered yet.
- **Abort the old request** in the cleanup, and check `signal.aborted` in the callbacks, so an old result never overwrites a new one. A cancellation is not a failure and shows no error.
- **Rebuild with `key` when the record changes**: the parent renders `<ProjectSummary key={projectId} projectId={projectId} />`, so another record's data is never kept. A request key identifies a fetch; it is not automatically the React key of an overlay or form, which can stay mounted while its record-specific content resets ([`overlay.md`](overlay.md), [transition tests](testing.md#asynchronous-transitions)).
- **Check in order**: 404, 403, other errors, then no data (loading), then data; checking "no data" first leaves the skeleton showing forever after a failure.
- **Retry** increments `reloadCount`, which changes `requestKey` and reruns the effect.
- List every dependency: `useApiClient()` returns the same object every time, so it causes no repeated requests.
- A Repository request (see "Remote Repository") cannot take a `signal`; still check `controller.signal.aborted` in the callbacks to discard stale results.
- User, tenant or permission changes invalidate protected data and drafts according to the application contract, even if this requires unmounting; kept content must never bypass a 401 or 403 or show a previous identity's data. Query-specific counts and facets belong to their query: do not keep them as current for another one.

For the edit form's loading of the latest record, see [`form.md`](form.md); for the detail drawer, see [`overlay.md`](overlay.md).

## Keeping lists and charts live

For live updates, read the installed `nocobase-realtime` Skill in `.agents/skills/` for server authorization, snapshot recovery, retries, distributed delivery and polling decisions. Otherwise data reloads only when the user acts (a search, Retry) or after the page's own writes. Declare the server Topic during provider boot and reuse the host client through `useRealtimeTopic` or `useRealtimeRefresh` from `@nocobase/app-client`. A watch's `onReady` runs after that Topic is acknowledged, including reconnects; `onOpen` only describes the transport. Refresh authoritative API data on readiness because disconnected events are not replayed. Use `enabled: false` for inactive pages, return the refresh promise for burst coalescing and one in-flight follow-up, and use `refreshRealtimeQueries(queryClient, filters, signal)` for TanStack Query snapshots. It matches exact keys, prefixes and predicates, waits for pre-event reads (including initial loading), and follows them with a fresh read without repeatedly cancelling slow requests. Bare `invalidateQueries` with `cancelRefetch: false` can reuse a pre-event response and lose the change. For lower-level code, resolve `realtimeClientToken` and call `watch(topic, { onEvent, onReady, onError })`; close its handle on cleanup. Personal inbox usage is documented in the `nocobase-app-plugin-notification-in-app` Skill.

When realtime events refresh what a page shows:

- An event that names items refreshes those items: use its changed fields to select affected sections, gather the ids of a burst (a few hundred milliseconds), read only those rows, keep one such request in flight, and merge the answer into what the page holds. Right: a `name` change refreshes the named row but leaves a status chart alone; wrong: every event refreshes the row, history and every chart. Read the whole list again only when its membership changed (an item joined or left it, or moved between its groups) or the event names nothing.
- Recompute a chart's figures at most every few seconds while it is visible, or update only the figure the event affects.
- Read nothing for a page that is not shown (`document.visibilityState`, a covered view); read once when it is shown again.
- A component that needs one small fact reads the small endpoint that answers it, not the list that happens to contain it. This matters most for components mounted on every page, such as navigation or a header badge, which run in every open tab.
- Keep realtime subscriptions in one place, such as the page or a hook it owns, rather than one per row or card, and subscribe only to the topics the page shows.
- When a refresh is triggered while a request for the same data is still in flight, usually let it finish and read once more afterwards; repeated aborts under a stream of events can mean no request ever completes. Abort when the parameters change or the component unmounts.
- Build request keys from the parameters that decide the data, not from values that change on every render or tick, such as the current time.

Test a complete event-driven refresh cycle with a request spy and an explicit completion signal, excluding the initial load: assert an upper bound on reads per event per open tab, including any follow-up read. Right: `expect(refreshRequests.length).toBeLessThanOrEqual(1)` after the cycle completes and the changed row is visible; wrong: asserting only that a request occurred or that the refresh finished quickly.

The server side of these reads is in [list and statistics rules](../../server-routes.md#lists-and-statistics-a-fixed-number-of-queries); normalized log measurements are in [frequently called endpoints](../../server-routes.md#frequently-called-endpoints).

## Error handling

### ApiClientError

When the response is not 2xx, `api.request` throws `ApiClientError`:

| Field           | Contents                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------ |
| `status`        | The HTTP status code                                                                       |
| `reason`        | The error reason from the standard error body, such as `PROJECT_NAME_TAKEN`; may be absent |
| `domain`        | Who defined `reason`, such as `projects` or `app`; may be absent                           |
| `payload`       | The complete parsed response body, typed `unknown`                                         |
| `requestId`     | The request's id, for matching the error with server logs; may be absent                   |
| `method`, `url` | The request method and full URL                                                            |
| `message`       | Taken from the error message the backend returned; **do not show it to users**             |

- Network errors (offline, server unreachable) and cancellations do not throw `ApiClientError`; they throw fetch's own errors. In `catch`, write `error: unknown`, narrow it with `error instanceof ApiClientError` first, and only then read these fields.
- Handle only the errors you can handle; rethrow the rest for the caller.

### Handling each kind of error

Write the checks directly in the component that uses them; extract them only when several pages share them ([`../frontend-dev.md`](../frontend-dev.md)). The UI reference's [`detail-page.tsx`](../../../assets/ui-reference/client/pages/ui-reference/detail-page.tsx) tells 404, 403, 401 and other failures apart.

| Case                       | Check                                                                                            | Handling                                                                                                          |
| -------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Session ended              | `error instanceof ApiClientError && error.status === 401`                                        | No Retry; offer "Sign in again" (below)                                                                           |
| Record not found           | `error instanceof ApiClientError && error.status === 404`                                        | Say the record does not exist, offer a way back (close the overlay, go to the list), announce its scope; no Retry |
| No permission              | `error instanceof ApiClientError && error.status === 403`                                        | Say the user does not have permission; no Retry                                                                   |
| Invalid input or filters   | `error instanceof ApiClientError && error.status === 400`                                        | Say which input or filter needs correcting when known and keep the input; do not retry the unchanged request      |
| Business error reason      | `error instanceof ApiClientError && error.reason === 'PROJECT_NAME_TAKEN'`                       | Show it below the matching field with `form.setError(...)`; see [`form.md`](form.md)                              |
| Conflict                   | `error instanceof ApiClientError && error.status === 409 && error.reason === 'VERSION_CONFLICT'` | Keep the input and offer "Load latest", not Retry (below)                                                         |
| Other (network, 5xx, etc.) | None of the above                                                                                | Say "The request failed. Please try again."; when loading data, offer Retry                                       |

- **Conflict (409)**: the server rejects a write because the record changed after it was loaded (reason `VERSION_CONFLICT` from a Repository write, or your endpoint's own conflict reason). Keep the input, say that someone else changed the record, and offer "Load latest" (reload the record, then let the user reapply the change); Retry would fail again.
- **Session ended (401)**: a loader, form or dialog shows an alert with a "Sign in again" button; a single-click write puts the same button in the toast's `action`. The button calls `refresh()` from `useAuthentication()` (`@nocobase/app-plugin-authentication/client`). While it runs, `AuthenticationGuard` renders nothing, so the signed-in pages and their input unmount, and `RequiredAuthentication` then sends the user to sign in. That is why the user starts it: never call `refresh()` from an effect or a `catch` on your own.
- **Do not show raw messages from the backend**: `error.message` and `payload` may hold an English exception, a stack trace or SQL.
- Error copy goes in the feature's own copy group, for example `projects.error.notFound`, `projects.error.forbidden` and `projects.error.requestFailed`, in every language (see [`i18n.md`](i18n.md)).

## Write operations

A write happens once, when the user clicks:

| State      | Form                                                                                     | Confirmation dialog, single button                                                |
| ---------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Submitting | `submission.submitting` from `useSubmission` (see [`form.md`](form.md))                  | `submission.submitting` from `useSubmission`, as `status-flow.tsx` does           |
| Failed     | `form.setError(...)` below the field, or `FeedbackForm`'s `error` at the top of the form | A one-line error in the confirmation dialog; an `error` toast for a single button |

Forms are in [`form.md`](form.md) and the UI reference's [`form-dialog.tsx`](../../../assets/ui-reference/client/pages/ui-reference/form-dialog.tsx); a single-click write with a confirmation, a success toast and `announceDataChange` is `ProjectStatusActions` in [`status-flow.tsx`](../../../assets/ui-reference/client/pages/ui-reference/status-flow.tsx). On success, the current view takes the data the endpoint returned and related views refresh through one `announceDataChange` call (next section); do not just call `reload()`, which shows old values until it answers. Before editing, request the record by id again and fill the form from it: when the backend replaces fields as a whole, saving stale data overwrites someone else's changes. A 404 during a delete counts as a successful delete. What the user sees in each case is judged by R1–R3 and T3.6–T3.8 in [the rules](../ui-rules.md).

## Keeping views current after a write

One record often appears at once in a list, its detail, a dashboard card and a count. After a create, edit or delete the server confirmed, every view that reads it shows the new data the next time it is visible. The Default template ships the mechanism as application source: `client/hooks/use-data-changes.ts` (`announceDataChange`, `useDataChange`) and the `scopes` and `merge` options of `client/hooks/use-list-data.ts`. The UI reference uses it on every page.

- **Views declare what they read** as scopes: slash-separated paths named after the business entity and its relations, such as `orders`, `orders/42` or `customers/7/contacts`. Pass them to `useListData(path, { scopes })`. Name scopes after the data, never after a route or a page.
- **A write names what it changed** with `announceDataChange({ scopes, results })`, once, after the request settles. Scopes overlap when one is a whole-segment prefix of the other, so `orders/42` affects views reading `orders` and `orders/42`, but not `orders/43` or `ordersArchive`. A write that moves a record between relations names both sides, such as `customers/7/contacts` and `customers/8/contacts`.
- **Results carry the server's final value**: `results[scope]` is the success response for that exact scope, in the shape a read of it returns, or `null` when the record no longer exists. A view declaring exactly that one scope (an open detail) shows the result at once and sends no request; for `null` it drops the record's data at once and reports a 404 `ApiClientError` (reason `RECORD_REMOVED`), so a slow or failed read can never show it again. A page that deleted its own record keeps its last value on screen while it returns.
- **Other affected views read again**: a visible view reads immediately; a covered view (`active: false`, under a detail page, dialog or drawer) sends nothing and reads once when shown again. `merge(current, change)` may apply the results to the shown rows first, building on the latest merged rows so changes announced together accumulate, such as adding a created row in the default order or dropping a deleted one; the verification read still follows. Do not merge into searched or re-sorted rows where the server decides placement.
- **Newer results win**: a result or a new read cancels every read started before it, so a slow earlier response never replaces a later write. Writes from one form are already serialized by its `useSubmission` lock.
- **Unaffected and unmounted views do nothing**: no global refresh, no polling. A view that mounts later reads fresh data anyway. This is not realtime: changes made in another tab or by another user arrive through realtime topics ("Keeping lists and charts live" above) when the business needs them.

| Write outcome                                     | Feedback                                             | Announce                                             |
| ------------------------------------------------- | ---------------------------------------------------- | ---------------------------------------------------- |
| Success                                           | Success toast; close or return                       | `scopes` and `results` from the response             |
| Delete success, or 404 on delete                  | Success (or "already deleted"); return to the source | `results: { [scope]: null }`                         |
| 404 on edit or a missing record                   | Missing-record message, no Retry                     | `scopes` only, so stale views show the missing state |
| Network failure, timeout, 5xx, or failed recovery | Unknown-result message; keep input and operation key | `scopes` only, so views read what actually happened  |
| Validation, 403 or other definite rejection       | Error where the action started; keep input           | Nothing: no data changed                             |

Never show success before the server confirms it, and never resubmit automatically after an unknown result: retrying is the person's choice and reuses the original operation key ([submission protection](../../submission.md)).

```tsx
// client/pages/orders/scopes.ts: one place names the entity.
export const ordersScope = 'orders';
export const orderScope = (id: string) => `${ordersScope}/${id}`;

// The list and a count card both read every order; the list keeps its URL query.
const list = useListData<OrderList>(`orders?${query}`, {
  active,
  keepPreviousData: true,
  scopes: [ordersScope],
  merge: (current, change) => dropDeletedRows(current, change),
});
const count = useListData<{ data: { total: number } }>('orders/summary', {
  active,
  keepPreviousData: true,
  scopes: [ordersScope],
});

// The detail reads one order and takes a saved result without a request.
const detail = useListData<{ data: Order }>(`orders/${id}`, {
  scopes: [orderScope(id)],
  active: !deleted,
});

// The edit dialog, after a confirmed save:
const scope = orderScope(saved.data.id);
announceDataChange({ scopes: [scope], results: { [scope]: saved } });

// The detail, after a confirmed delete: stop reading it, announce, then return.
setDeleted(true);
announceDataChange({ scopes: [scope], results: { [scope]: null } });
await navigate({ pathname: owner, search: routeSearches.get(owner) ?? '' });
```

A child route needs no `reload` or `onSaved` callbacks through `<Outlet context>`; keep the context only for state that is not server data, such as the selected rows of a batch action. A view that is not a `useListData` read, such as a TanStack Query snapshot or a chart adapter, subscribes with `useDataChange(scopes, onChange)` and refetches there, honoring its own visibility.

A covered list keeps its search, filters, ordering, page, page size and source tab, and reads once on return; an emptied last page then follows the page correction in [`table.md`](table.md). A deleted detail returns to its source with `useRouteSearches()`, which also covers a directly opened detail URL: it returns to the list's default query, and the list, which was never read while covered, reads once. A detail whose record is gone or forbidden shows the missing or denied state and never its earlier content.

Test with a list, a detail and a count of the same entity: create, edit from the detail and delete from the detail, then return. Assert the detail shows the saved value before any return read, the list keeps its query and page, the count changes, covered views send no request until shown, unaffected views send none, a held earlier read cannot replace a later result, and failed, denied, missing and unknown outcomes show no success and repeat no write.

## Page data freshness

A page needs no Refresh action that only reads its data again (R4 in [the rules](../ui-rules.md)): writes keep views current as above, and a failed read offers a Retry that repeats that read, never a possibly committed write. A browser reload restores the route, the record and the URL-backed search, filters, ordering and page without replaying a write. Do not assume mobile pull-to-refresh is available or install a custom gesture. Keep existing realtime subscriptions, reconnect and visibility recovery; a progress view receives completion through its event or snapshot mechanism, not through added high-frequency polling.

Rescan, synchronize, recheck, regenerate and reset sample data are business operations, not reads: keep their authorization, confirmation where required, pending state and automatic result update, name the actual operation, and distinguish their requests from pure reads.

Existing applications: upgrading a dependency does not rewrite application-owned pages or installed UI Library recipes. To remove an existing Refresh control, take a template release through the [template upgrade workflow](../../../../nocobase-app-upgrade/SKILL.md), reconcile copied pages and customizations, and run `pnpm nocobase skills sync`; never edit synchronized Skill copies as the source fix. Merge installed Registry source explicitly; the Registry is a source recipe, not a versioned runtime dependency.

## Toasts

Get the toaster with `const toaster = useToaster()` from `@nocobase/app-client` at the top of the component, and call `toaster.show({ type, title })` in event handlers:

| `type`      | Use                                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'success'` | The action succeeded                                                                                                                               |
| `'info'`    | Information, for example that the record to delete has already been deleted by someone else                                                        |
| `'error'`   | A single-click action without a dialog, or a background operation, failed                                                                          |
| `'warning'` | Something succeeded with a caveat the user should know about                                                                                       |
| `'loading'` | A background operation is running and never closes by itself: `show` returns an id, and a second `show` with that `id` replaces it with the result |

- `description` adds a second line, `action: { label, onClick }` a button that leaves the toast open when clicked, and `duration` how long the toast stays in milliseconds (`0` keeps it open). `show` returns the toast's id, and `toaster.close(id)` closes it.
- The call says what happened, not how it is presented. `client/lib/toaster.ts` decides that for every toast in the application, plugins' included — for example, that a plain-text error is announced to screen readers at once. Call the Base UI `toast` manager in `#components/ui/toast` directly only for what `show` cannot express, such as `toast.promise`.
- `client/service-provider.ts` registers the toaster service and `client/react-providers.ts` mounts the one `Toaster` component that renders it. Do not mount another `Toaster` yourself ([`styling.md`](styling.md) explains the shell's part).
- Copy goes through translation, for example `t('projects.complete.success', { name: project.name })`. Failures inside a form or dialog show there, not in a toast.

## Remote Repository

`api.repository(name)` is also an HTTP call from the frontend; it does not access the database directly. Use it only when the server exposes standard Repository actions with `defineRepositoryApiRoutes`: `name` is the exposed resource name, not an arbitrary table name, and the server decides which actions are exposed, as well as validation, authorization and write policy. For custom endpoints with their own contract (such as the project REST endpoints above), use `request()`.

The following assumes the server has exposed the projects Collection as a Repository resource named `projectRecords` (`client/pages/projects/project-repository.ts`). The name is the first path segment of every data endpoint, so it is a camelCase word that no REST route uses; naming it `projects` would put its endpoints beside `/api/projects/:id`.

```ts
import { type ApiClient, buildFindManyOptions } from '@nocobase/app-client';

import type { Project, ProjectStatus } from './types.js';

// Assumes the server exposes the projects Collection as projectRecords with defineRepositoryApiRoutes.
// These requests go to paths such as POST /api/projectRecords/findMany, not to the REST endpoints above.

export async function listProjectsByStatus(
  api: ApiClient,
  status: ProjectStatus,
): Promise<Project[]> {
  // The query object findMany returns sends the request only when awaited; the result is already unwrapped from data and is an array.
  return api.repository<Project>('projectRecords').findMany({
    filter: (f) => f.string('status').eq(status),
    sort: (s) => s.field('updatedAt').desc(),
    limit: 50,
  });
}

export async function findProject(
  api: ApiClient,
  id: string,
): Promise<Project | undefined> {
  // Returns undefined when nothing is found; no 404 is thrown.
  return api.repository<Project>('projectRecords').findOne({ filter: { id } });
}

export async function createProject(
  api: ApiClient,
  name: string,
): Promise<Project> {
  const { record } = await api.repository<Project>('projectRecords').createOne({
    values: { name, owner: null, status: 'planning' },
  });
  // createOne and updateOne return { record, ... }; the record is in record.
  return record;
}

export async function renameProject(
  api: ApiClient,
  id: string,
  name: string,
): Promise<Project> {
  const { record } = await api.repository<Project>('projectRecords').updateOne({
    filter: { id },
    values: { name },
  });
  return record;
}

export async function deleteProject(api: ApiClient, id: string): Promise<void> {
  await api.repository<Project>('projectRecords').deleteOne({ filter: { id } });
}

/** Sends the same query manually with request: convert the builder callbacks to JSON first. */
export async function listActiveProjectsByRequest(
  api: ApiClient,
): Promise<Project[]> {
  const { data } = await api.request<{ data: Project[] }>({
    path: 'projectRecords/findMany',
    method: 'POST',
    json: buildFindManyOptions<Project>({
      filter: (f) => f.string('status').eq('active'),
      limit: 50,
    }),
  });
  // request does not unwrap anything; the response body is { data: [...] }.
  return data;
}
```

Every Repository method sends `POST /{name}/{action}` (relative to the API base URL), and its return value is already unwrapped from the response's `data`:

| Method                                    | Returns                                                                                                    |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `findMany`                                | A lazy query object; `await` it to get an array                                                            |
| `findOne`                                 | The record, or `undefined` when nothing is found                                                           |
| `createOne`, `updateOne`                  | `{ record, createdTargets, version? }`; the record is in `record`, and the result is not the record itself |
| `deleteOne`                               | `{ deleted: true, record? }`                                                                               |
| `count`, `exists`, `aggregate`, `groupBy` | A count, whether records exist, aggregate results; available only when the server exposes these actions    |

- **`findMany()` is lazy**: it sends the request only on `await`, and yields the complete array; you can also read records one by one as a stream with `for await`. Using `await` on the same query object several times reuses the same Promise and does not send a new request; to query again, call `findMany()` again. The same query cannot be used with both `await` and `for await`, and cannot be iterated twice.
- Set `limit` explicitly on list queries.
- For a collection with optimistic locking (`optimisticLock('<field>')` in its migration), pass the lock field's value from the loaded record as `ifVersion` to `updateOne` or `deleteOne`; the result's `version` is the new value. A write against a record changed since then fails with 409 `VERSION_CONFLICT` ("Conflict (409)" above).
- The options are data-operation options, not HTTP options: you cannot pass `signal` or `headers`.
- Options such as `filter` and `sort` accept a builder callback or plain JSON (such as `filter: { id }`). A callback runs locally and synchronously when the method is called, and is sent as JSON; changing the variables the callback uses afterwards does not affect a query already created.
- `request({ json })` does not convert callbacks. To send `findMany` options manually, first convert them to JSON with `buildFindManyOptions`, the only builder `@nocobase/app-client` exports (see the last function above); for every other action, call the Repository method instead of `request()`.

## Verify

- Requests go through the client the application configures and still work under a subpath (such as `/main`): no hard-coded `/api` or `/main`, no `fetch` or axios.
- Request parameters and response types match the server route; the complete response body `request()` returns is kept distinct from the Repository's already unwrapped results.
- Canceled requests and stale responses never update a view; 401, 403 and 404 offer no Retry; no raw backend message appears in the UI.
- After a write, the current view shows the returned data and related views refresh through `announceDataChange`.
- Every read and write endpoint enforces authentication and authorization on the server; checks in the frontend cannot replace that.
