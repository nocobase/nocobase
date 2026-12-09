# Frontend testing

## Where tests go

```text
tests/client/      Pages, components, route declarations, client services and pure client functions (Vitest, jsdom)
tests/playwright/  Browser behavior against a running application (Playwright)
```

Tests never go beside the source. The client Vitest project discovers `tests/client/**/*.test.{ts,tsx}` in jsdom; the Node project discovers server, database, CLI and project tests, with no client setup files. Both projects leave `tests/playwright/` to its own runner (`vitest.config.ts`); Playwright discovers `tests/playwright/**/*.test.ts` (`playwright.config.ts`). Use `tests/playwright/` for browser behavior and complete browser-to-API flows. A real server, database or sign-in alone belongs in a Node test with `createAppTest()` from `@nocobase/app-testing/server`; it does not require Playwright. Applications created from the Default template have Playwright set up; an application without it, before its first end-to-end test, adds `@playwright/test` to `devDependencies`, a `playwright.config.ts` with `testDir: './tests/playwright'` and `testMatch: '**/*.test.ts'`, a `test:e2e` script running `playwright test --pass-with-no-tests`, Vitest include patterns that leave `tests/playwright/**` out (or an explicit exclusion in every applicable project), and `playwright.config.ts` and `tests/playwright/**/*.ts` to the `include` of `tsconfig.node.json`.

## What to test

| What changed          | Test at least                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page or component     | What it renders in each state (loading, empty, no results, failed) and what happens after an interaction: the request sent, the state change, the toast, the error shown where the action started                                                                                                                                                                                                                                                                                                                                                                                         |
| Overlay (child route) | Opening its URL renders the overlay over the parent; closing returns to the parent URL with the query kept; with a dirty form, Cancel, Esc and browser back each ask before discarding and "Keep editing" keeps the input and URL; opened from a view other than the first one the page shows — every tab of a page whose header opens it — the URL keeps that view and closing returns to it                                                                                                                                                                                             |
| Covering child page   | Opening its URL covers the parent: the parent's content stays in the document, and `RouteChildPage` makes what it covers `inert`, so `expect(screen.getByRole('heading', { name: parentTitle }).closest('[inert]')).not.toBeNull()` passes, and fails for a child route that renders inline below the parent's content; the back button returns to the parent URL with the query kept; with a form changed, Cancel, the back button and browser back each ask before discarding — a test that cancels and only checks that the input comes back from a draft is not a passing cancel path |
| Route declarations    | `tests/client/client-routes.test.ts` already checks that every page loads and pins each page's resolved `authz`; when you add a page that requires sign-in, add it to the test's page grant list, as [`page.md`](page.md) describes                                                                                                                                                                                                                                                                                                                                                       |
| Copy                  | `tests/client/app-locale-coverage.test.ts` passes: every key the application's code passes to `t()` or names as a route `title`, and every dynamic key family, exists in both locale files. Component tests render with the real i18n runtime (below) rather than a mocked `t`, so both languages show real text, not keys                                                                                                                                                                                                                                                                |
| A bug fix             | A test that fails before the fix and passes after it, when jsdom can reproduce the bug                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

## Building the test harness

Also run `tests/client/page-permission-titles.test.ts` when adding or changing routes. It requires translated names for every application page permission, including overlays without navigation/breadcrumbs, and preserves the complete resource/action identity list. See [`page.md`](page.md).

For a page or component that uses application services, start from the [complete `@nocobase/app-testing/client` example](../../testing/client/page.md). `renderWithApp()` supplies the real API client, router, translations and toaster. Supply HTTP responses through `answerApi()`, load the application's locale map, and assert visible state and `view.toasts()`. Register the client plugins or service doubles that the page actually consumes; avoid mocking the whole `@nocobase/app-client` module.

`tests/client/page-harness.test.tsx` in the official templates uses `renderWithApp()` with real API, authorization, translation and toaster hooks. It covers a pending request, the request payload, a `403` without retry, a `401` with session refresh, allowed and denied actions, and a child route opened by URL and closed with a success toast. It replaces the authentication service through `services` while keeping its provider and hooks real. When adapting those cases, import the real page and supply its required plugins or services. Put new files in the application's current test layout; the worked example uses `tests/client/` with an explicit React config.

The template's local Vitest inline rules transform client plugins in any scope, including `@acme/app-plugin-*`, alongside `app-client` and the client test helper. Preserve that scope coverage when changing the configuration so installed plugins share application contexts and service tokens. Keep server and database modules external. The shared React preset handles native router resolution; preserve its package export conditions and router externalization when adjusting local rules.

`renderWithApp()` takes an application-relative `route`: use `/orders` for `/main/orders` under a server mounted at `/main`; router links and navigation include that mount path. Its returned `rerender()` preserves providers, translations and component state. Initialization failures remove the helper's runtime configuration immediately without removing configuration supplied by the test.

For anything else, start from the test that already sets it up:

- **A second language**: pass the `client/locales/index.ts` loader map and switch with `changeLanguage` inside `act`, as the next section shows; `tests/client/primitive-labels.test.tsx` renders in Chinese from the start with `locale: 'zh-CN'`.
- **Overlay behavior in depth** (staying open while saving, `beforeClose`, nested layers, focus): `tests/client/route-overlay.test.tsx`. Staying open while a `FeedbackForm` saves is the overlay's own behavior, tested there; a page writes no `beforeClose` for it.
- **A UI Library item**: it passes its English as `defaultValue`, but the strict runtime still fails on a key `client/locales/` lacks, so add the keys the item's README lists before testing a page that renders it.

- Assert what the user can see: text, roles and accessible names, the result of a click (`@testing-library/react`, `@testing-library/user-event` and the jest-dom assertions are set up). Do not assert internal state.
- To assert a toast from `renderWithApp()`, use `await waitFor(() => expect(view.toasts()).toMatchObject([...]))` with the expected `type`, `title` or `description`. The fixture registers a test toaster and also renders its messages as text; assertions do not depend on Base UI internals.
- When a button contains a `Spinner`, the spinner's "Loading" label becomes part of the button's name, so use a regular expression when you query by name.
- An open `RouteDialog` or `RouteDrawer` hides the page behind it from the accessibility tree, so a role query for something behind it, such as the selected tab, passes `hidden: true`: `getByRole('link', { name: 'Orders', hidden: true })`.
- A `Button` rendered as a `Link` (`nativeButton={false}`) has the `button` role, not `link`; query "New project" with `getByRole('button', …)`. Test an absence together with the presence case, as the harness does, so the assertion can fail.
- jsdom does not lay out the page or run an input method. Leave layout, narrow screens and IME input to the browser check (the screenshot tool, [`../scripts/capture.md`](../scripts/capture.md)), and do not simulate pointer geometry for hover menus (see [`shell.md`](shell.md)).
- A Vite server that a test starts itself (including one started by a helper) must use its own temporary `cacheDir`, deleted afterward. Do not delete or rebuild the dependency cache of a running development server; lazily loaded pages then stop working until the server is restarted.

## A minimal component test

The [complete component example](../../testing/client/page.md) includes the React config, component, English and Chinese locale files, and five cases covering bilingual submission and retry, plus pending state. Reuse that setup for a component that calls `useApiClient()`, `useTranslation()` or `useToaster()`.

For a primitive that needs translations alone, `createTestI18nRuntime()` and `TestI18nProvider` from `@nocobase/i18n/testing` can provide the smaller context. Give that runtime the application's actual namespace and locale resources and keep its strict translation checks enabled. Keep this narrower setup for components that do not consume application services.

- **Do not mock `@nocobase/i18n/client`.** A mocked `t` returns what the test told it to, so a misspelt key, a key the locale file lacks, or a component reading the wrong namespace all pass. The test runtime is strict: a key missing from the whole fallback chain throws, even when the call passes a `defaultValue`.
- When a strict runtime throws, fix the locale file or the component, not the test. Pass `strict: false` only for strings that are not keys, such as route titles passed through as their own `defaultValue`.
- Omit `namespace` on `TestI18nProvider` for a component a plugin exports for the application to render, so the test proves the component names its own namespace.
- To check a second language with `renderWithApp()`, pass the loader map in `namespaces` and set `locale: 'zh-CN'`. With a directly created i18n runtime, pass the loader map instead of one resource and call `runtime.changeLanguage('zh-CN')` inside `act`.

`packages/libs/i18n/README.md` in the `@nocobase/i18n` package documents every option.

## Asynchronous transitions

Choose cases for the changed behavior rather than applying a complete matrix to every edit. Hold relevant requests pending: assert that navigation and the current overlay remain present, then release success or failure and retry. Cover empty results, rapid switching and late responses where applicable. Same-resource refresh should preserve drafts, selection and scroll; record, user or permission changes must clear content that no longer belongs to the current scope.

The [complete component example](../../testing/client/page.md#test-submission-failure-retry-and-pending-state) demonstrates `Promise.withResolvers<Response>()` with `answerApi()` and cleanup in `finally`. Adapt that setup to the real page. For an overlay expected to keep its container, add this pattern after arranging its pending response and rendering through `renderWithApp()`; `screen`, `act` and `waitFor` come from Testing Library, and `response` is the deferred response supplied to the relevant endpoint:

```tsx
try {
  const panel = await screen.findByRole('dialog', { name: 'Project details' });
  expect(screen.getByText('Loading project')).toBeInTheDocument();
  await act(async () => {
    response.resolve(Response.json({ data: project }));
    await response.promise;
  });
  await waitFor(() =>
    expect(screen.getByText(project.name)).toBeInTheDocument(),
  );
  expect(screen.getByRole('dialog', { name: 'Project details' })).toBe(panel);
} finally {
  await act(async () => {
    response.resolve(Response.json({ data: project }));
    await response.promise;
  });
}
```

A control's accessible name is in the DOM before the component that owns it can respond: the label of a menu, popover, select or dialog trigger renders while the trigger is still mounting, and a click that lands then does nothing. Find such a trigger by the state that proves it is ready, such as `findByRole('button', { name, expanded: false })` for a menu, and click what that returned; then wait for the result, such as `findByRole('menu')`. Never click straight from `findByRole('button', { name })` or `getByText(label)` and then expect the overlay, because it passes on a fast machine and fails under CI load.

Use the page's actual translated labels and response shape. Node identity is useful when stable ownership is the intended contract; a deliberate container handoff instead needs assertions for uninterrupted presentation and correct focus. Check failure → retry → success, cancellation, unsaved-close protection, repeat opening and nested layers as relevant. Backdrop counts must match intended layers, not always one. Never use arbitrary sleeps to stand in for controlled responses.

jsdom verifies DOM continuity and request behavior, not layout or visible animation. In the actual application browser, exercise the affected flow from its entry through loading, completion and closing, with controlled slow responses or failures where relevant. Observe layout, animation, focus and scroll throughout; inspect animation events or computed animation when checking entrance replay. A final screenshot or CSS class assertion is insufficient. Distinguish component or synthetic fixture checks from actual application checks, which also cover routing, permissions and business APIs. Follow the workflow's session rules and report unavailable browser checks as unverified.

### Browser stability

Assert the final result a user sees with auto-retrying locators; do not wait for an uncontrolled intermediate state or sleep a fixed duration, because a fast response can skip that state and a slow one can outlast the sleep. Right: `await expect(page.getByText('Project saved')).toBeVisible()`; wrong: waiting for a brief spinner before asserting success, or `await page.waitForTimeout(1000)`. Controlled pending-state tests above deliberately hold the response, so their loading assertions are deterministic.

Retry geometry assertions with `expect.poll` or `toPass` until the intended layout settles; one `boundingBox()` snapshot can capture an animation frame. For example, with a `panel` locator and the expected content edge `contentRight`:

```ts
// Right: re-read geometry on each attempt.
await expect
  .poll(async () => (await panel.boundingBox())?.x)
  .toBeGreaterThanOrEqual(contentRight);
// Wrong: const box = await panel.boundingBox(); expect(box!.x).toBe(600);
```

After navigation or opening an overlay, wait for an existing control's interactive signal before clicking: visible markup or a changed URL can precede loaded controls and the end of an opening transition. Right: `await expect(saveButton).toBeEnabled(); await saveButton.click()` when Save is enabled after loading, or `await expect(nameInput).toBeFocused()` when focus is placed after opening; wrong: click immediately after `page.goto()` or seeing the dialog shell. Use the application's existing enabled state or focus behavior rather than adding a test-only ready marker or a fixed wait.

Register a request interceptor once per page-scoped test, let subsequent traffic through with `route.fallback()`, and release every held request in `finally`: failed assertions otherwise leave requests blocked and hang teardown. Do not call `unroute` or replace a handler while it is running. This schematic gate holds all matching requests; `appUrl` is the running application's entry URL:

```ts
const gate = Promise.withResolvers<void>();
const handlers = new Set<Promise<void>>();
let holding = true;
await page.route('**/api/projects*', (route) => {
  const done = (async () => {
    if (holding) await gate.promise;
    await route.fallback();
  })();
  handlers.add(done);
  return done.finally(() => {
    handlers.delete(done);
  });
});
try {
  await page.goto(appUrl);
  // Exercise the controlled pending state, then allow final results.
  holding = false;
  gate.resolve();
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
} finally {
  holding = false;
  gate.resolve();
  await Promise.allSettled([...handlers]);
}
// Keep the fallback handler until the page fixture closes.
// Wrong: page.unroute(pattern) while its handler is still awaiting the gate.
```

Use `Promise.allSettled` during cleanup so a fallback failure after the page closes does not replace the original assertion failure.

Investigate intermittent failures as possible product races first: if a late response overwrites the current record, fix response ownership in the product and keep a regression test. Right: reproduce with controlled response ordering and correct the product; wrong: add retries, increase timeouts or weaken the assertion so the race passes unnoticed.

## Running tests

Run the related test files with the application's matching React configuration, then lint them. Inspect its tsconfig includes before claiming the tests were typechecked; many templates exclude Vitest tests from their build configs. The complete client example uses `--config vitest.client.config.ts`:

```bash
pnpm exec vitest run <related-test-files>
```

```bash
pnpm exec oxlint --type-aware --deny-warnings <related-test-files>
```

Before delivering, run the whole `pnpm lint` once as well ([the UI baseline](../ui-baseline.md#run-before-delivering)).

In a project with `eslint.config.js`, run `pnpm exec eslint --max-warnings 0 <related-test-files>` for the scoped check.

`vitest.config.ts` sets `passWithNoTests: true`, so a mistyped or missing path prints "No test files found" and exits 0 without running anything. Confirm that the summary line counts every file you named (`Test Files  N passed (N)`).

End-to-end tests run against a running application. `playwright.config.ts` sets no `baseURL` or `webServer`, so start `pnpm dev` first and have each test read the application URL, including the deployment base path, from `APP_URL` (defaulting to the `Local:` URL `pnpm dev` prints, such as `http://127.0.0.1:13000/main/`). Sign in once, not in every test. The template's `playwright.config.ts` has neither of the two settings this needs, so add them: `globalSetup: './tests/playwright/global-setup.ts'`, whose default export opens `/login`, signs in with a development account read from `E2E_USERNAME` and `E2E_PASSWORD` (so no credentials are committed) and saves the context's `storageState` to `storage/e2e/auth.json`, which `storage/` keeps out of git; and `use: { storageState: 'storage/e2e/auth.json' }` in the config. Tests then create and remove their own data with `page.request`, which sends the same session cookie:

```bash
pnpm test:e2e
```

Each case creates and cleans up its own records and can run alone or in any order; depending on an earlier test's data makes failures order-dependent. Right: create a uniquely named project in that case's fixture; wrong: edit the project created by the previous case. Parallel workers must not write a shared state file: use a per-worker path such as `storage/e2e/auth-${workerIndex}.json` for mutable authentication state. A single global setup may produce a read-only authentication snapshot shared by independent contexts; cases must not overwrite it or mutate shared account settings.

To find unstable cases, run the whole suite N times on the same runner, then use `--repeat-each` for suspects: isolated repetition alone misses interference from other cases. Keep each run's raw reporter output, including full `testId`, project, repeat index, retry and error/trace attachments; abbreviated titles lose the identity needed to compare failures. For example, with an authenticated application already running and `N` set to the desired suite count:

```bash
mkdir -p storage/e2e/results
for run in $(seq 1 "$N"); do
  PLAYWRIGHT_BLOB_OUTPUT_FILE="storage/e2e/results/suite-$run.zip" \
    pnpm test:e2e --reporter=blob --retries=0
done
PLAYWRIGHT_BLOB_OUTPUT_FILE=storage/e2e/results/suspect.zip \
  pnpm test:e2e tests/playwright/projects.test.ts --repeat-each=20 --reporter=blob --retries=0
```

Right: retain all blob reports (which carry full test ids) and their failures, plus the tested commit and command; wrong: rerun until green and keep only a title-only summary. Repetition diagnoses failures; it is not a retry policy for accepting them.
