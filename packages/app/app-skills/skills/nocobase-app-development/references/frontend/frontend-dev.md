# Frontend development handbook

This handbook routes a frontend task to the document that says how to write its code. Start every page from [the UI baseline](ui-baseline.md) and the [UI reference](../../assets/ui-reference/INDEX.md), follow [the workflow](ui-workflow.md), and judge the result by [the rules](ui-rules.md). The topic references below hold the how-to with focused snippets on an example "projects" domain: take the technique, not the domain's fields, copy keys or widths. The translation keys a snippet calls are not all in the template: add the shared keys listed in [`references/i18n.md`](references/i18n.md) and your feature's own group first.

## Basic conventions

**Directories**

| Location                  | Contents                                                                                                                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client/routes.ts`        | Route and menu declarations                                                                                                                                                                                 |
| `client/pages/<feature>/` | Pages: `index.tsx` is the entry; child route pages go in the same folder, following their paths (a child page with child routes of its own gets a folder); the page's own components and types also go here |
| `client/components/`      | Components shared across the whole application                                                                                                                                                              |
| `client/components/ui/`   | shadcn primitives; add a missing one with the CLI ([`references/shadcn.md`](references/shadcn.md)); never hand-write one, and change one only as that page allows                                           |
| `client/locales/`         | Copy: `en-US.ts`, `zh-CN.ts`, each spreading the template's own copy from `system/`, which a template upgrade replaces                                                                                      |
| `tests/`                  | Tests; never beside the source                                                                                                                                                                              |

Where shared logic goes: write it in the component first. When the same logic would be copied unchanged into a second place, move it into one hook: inside one feature, a file in the feature folder (`client/pages/projects/use-project.ts`); across features, `client/hooks/` (`use-url-search.ts`). Loaders that react differently to their result, such as a detail drawer refreshing the list on a 404 while an edit dialog notifies the drawer, stay in their components. Components follow the same rule and move to `client/components/`.

**Imports**: use package-local subpaths such as `#components/ui/button`, `#hooks/use-mobile` and `#extensions/nocobase-auth-forms/form-parts`. `package.json#imports` maps them to this application's `client/` files; do not add a Vite alias or TypeScript `paths` mapping. Add an exact mapping for a directory entry point. Relative imports use the `.js` extension (the source files are `.ts`/`.tsx`).

**Primitives**: add a missing one before a file imports it, as [`references/shadcn.md`](references/shadcn.md#1-what-the-template-ships-and-how-to-add-the-rest) describes, and otherwise keep it as the CLI writes it. The `DatePicker` and `DataTable` are the application's own components built on primitives. Base UI composition differs from the Radix examples on the web ([section 2 of `references/styling.md`](references/styling.md#2-components-are-built-on-base-ui-not-radix)); toasts come from `useToaster()` ([section 6 of `references/styling.md`](references/styling.md#6-toasts)).

## Browser API compatibility

Check browser support and secure-context requirements before choosing a browser API, including APIs called by third-party libraries. HTTPS-only APIs are allowed when a feature needs them: detect availability and permission failures, and show a localized explanation of the requirement and how the user can proceed. Keep unrelated actions working. Do not silently do nothing or show a success message when an API is unavailable. A LAN IP served over HTTP is not a secure context, while localhost is treated as trustworthy, so test the unavailable state instead of relying on localhost alone.

UUID generation and copying text must work on ordinary HTTP, including LAN IP access. Use the public `createUuid()` and `copyText()` utilities from `@nocobase/app-client` rather than duplicating browser-specific implementations in pages. `createUuid()` returns a cryptographically random UUID v4 using `crypto.getRandomValues`, with the standard version, variant and encoding; it does not require `crypto.randomUUID`. Server-side `node:crypto` is unaffected.

### Copy and clipboard actions

Call `copyText(text)` directly from the user's click handler and await its boolean result. It uses the [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) when available and falls back to selection-based copying on HTTP or after a rejected write. It returns `false` when programmatic copying is refused or unsupported. Only show a copied confirmation when it returns `true`; on `false`, present the exact text in a selectable field with localized manual-copy instructions. Do not use optional chaining on `navigator.clipboard` that silently skips copying.

For a dialog or other focus trap, pass `copyText(text, { container: dialogElement })` when the trigger does not take focus. Otherwise the helper selects the nearest dialog containing the active element, or the document body. Its temporary field is removed and the previous focus and selection are restored. The HTTP fallback uses the [deprecated `document.execCommand('copy')` compatibility mechanism](https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand); browser policy can still reject it, so keep the manual-copy path.

Verify UUID generation and copy actions on a non-secure HTTP origin where `window.isSecureContext` is `false`, including missing clipboard APIs, permission denial and copying from a dialog. Verify copied content by pasting into a normal input, including multiline and non-ASCII text; do not rely only on another secure-context-only API such as `navigator.clipboard.readText()`. Report browser checks that could not be performed.

## Look up by task

| Task                                                                                           | Read                                                                                                                                              |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| A page's pattern and the example to copy                                                       | The page types table at the top of [`ui-baseline.md`](ui-baseline.md); components in the [UI reference index](../../assets/ui-reference/INDEX.md) |
| A new page, its route and menu entry, page permissions, settings pages, back and breadcrumbs   | [`page.md`](references/page.md)                                                                                                                   |
| Showing actions by permission (`useCan`), disabling a feature, customizing a plugin's pages    | [`page.md`](references/page.md), [`shell.md`](references/shell.md)                                                                                |
| Child pages, tabs, covering child pages, navigation groups, a record's page with tabs          | [`child-routes.md`](references/child-routes.md)                                                                                                   |
| Dialogs and drawers, confirmations, temporary panels, a record opened from another page        | [`overlay.md`](references/overlay.md)                                                                                                             |
| Forms: fields, dependent fields and steps, validation, server errors, file uploads             | [`form.md`](references/form.md); [`ui-library.md`](references/ui-library.md) for `file-component-ui` and `attachment-list`                        |
| Calling endpoints, loading data, errors, writes, toasts, keeping views current after a write   | [`api.md`](references/api.md)                                                                                                                     |
| Lists: search and filters in the URL, states, columns and row actions, selection, phone layout | [`table.md`](references/table.md)                                                                                                                 |
| Which primitives ship, adding one, a primitive's API                                           | [`shadcn.md`](references/shadcn.md); one primitive's docs with `pnpm exec shadcn docs <name>`                                                     |
| Components, tokens, buttons, icons, charts, dark mode, changing a template component           | [`styling.md`](references/styling.md)                                                                                                             |
| Theme tokens and presets                                                                       | [`theme.md`](references/theme.md)                                                                                                                 |
| Copy, dynamic keys, dates and numbers, languages                                               | [`i18n.md`](references/i18n.md)                                                                                                                   |
| Frontend tests                                                                                 | [`testing.md`](references/testing.md)                                                                                                             |
| Which component to use, the component checker                                                  | [`component-selection.md`](component-selection.md)                                                                                                |
| Designs or original UI references supplied by the user                                         | [`design-contract.md`](design-contract.md)                                                                                                        |

## Common mistakes

Each is explained in the linked document:

- A hook called outside a component or custom hook, in a handler, a condition or a loop; `useRouteOverlay()` called in the component that renders the overlay instead of one inside it ([`overlay.md`](references/overlay.md)).
- Overlays recreated during loading or retry ([`overlay.md`](references/overlay.md)).
- Navigation metadata cleared with every list request, or old results kept across resource or authorization changes ([`api.md`](references/api.md)).
- A detail page or drawer opened from component state, so it has no URL of its own (I6 in [the rules](ui-rules.md)). Create and edit dialogs open as child routes by default too, but their URL is not a delivery condition ([`overlay.md`](references/overlay.md)).
- A child route that returns its own `PageContainer` without `RouteChildPage`: it renders at the parent's `Outlet`, below the parent's content, instead of covering it ([`child-routes.md`](references/child-routes.md)).
- A link from a dashboard, a board or another page to a record's URL under the record's own module, instead of the drawer or page declared under the current page ([`overlay.md`](references/overlay.md), [`child-routes.md`](references/child-routes.md)).
- A row menu's "Edit" linking to the route stacked on the drawer (`` `${id}/edit` ``), which opens the drawer as well ([`table.md`](references/table.md)).
- A link with a bare segment (`edit`) in the header of a page with tabs: it resolves beside the tabs, so the tab unmounts behind the dialog. Declare the overlay under every tab and link to `` `${tab}/edit` `` ([`child-routes.md`](references/child-routes.md)).
- An overlay that returns to the view it opened from through `closeTo`, `location.state` or a query parameter, instead of being declared under that view; a tab with no `<Outlet />` ([`overlay.md`](references/overlay.md)).
- A link into a child page that keeps only part of the query string, or a child page that reuses its parent's parameter names: going back loses the parent's search and filters ([`page.md`](references/page.md), [`table.md`](references/table.md)).
- A fixed tab or button added to `client/pages/auth/login.tsx` for a social or OIDC authenticator, which `useAuthenticatorSignInMethods()` and `useAuthenticatorSignInButtons()` already show; or, in an application that declares `authentication({ signInMethods, signInButtons })` in `client/plugins.ts`, one added without naming it there: `signInMethods` lists the ids other plugins register their methods under (`ldap` for the LDAP tab, for example) and `signInButtons` the single sign-on and social provider ids. Add the new id to what is already declared, such as `authentication({ signInButtons: ['github'], signInMethods: ['ldap', 'platform-sso'] })`; otherwise System settings › Authentication reports it as enabled but not on the sign-in page ([client session and pages](../../../nocobase-app-plugin-authentication/references/client-session-and-pages.md#offering-more-than-one-sign-in-method)).
- `client/routes.ts` rewritten instead of appended to, which drops the home and sign-in pages; a new page missing from the route test's page grant list; a first page without `authz`, which then only root can open ([`page.md`](references/page.md)).
- A shared key the template does not have yet ([`i18n.md`](references/i18n.md)).
- A primitive imported before it is added, left with its built-in English, or edited beyond formatting and translation; a shadcn skill instruction followed where this application departs from it, such as `npx shadcn@latest`, `shadcn apply`, `--preset` or a `Sheet` for record details ([`shadcn.md`](references/shadcn.md)).
- `/api` or `/main` in an `api.request` path; `setState` called synchronously in an effect, which fails lint (`react-hooks/set-state-in-effect`) ([`api.md`](references/api.md)).
- `useForm<z.infer<typeof schema>>` instead of letting the resolver infer the type ([`form.md`](references/form.md)).
- A search box whose `value` comes straight from the URL, which breaks Chinese input ([`table.md`](references/table.md)).
- A confirmation dialog that clears its target when closing, so its title flickers ([`overlay.md`](references/overlay.md)).

## Scoped checks

[The workflow](ui-workflow.md) says what to run before delivering. While you work, scope the commands to the changed files and the tests that cover them:

```bash
pnpm exec tsc -p tsconfig.json --noEmit
pnpm exec oxlint --type-aware --deny-warnings <changed-files>
pnpm exec prettier --check <changed-files>
pnpm exec vitest run <related-test-files>
```

- Before delivering a frontend page, run the whole `pnpm lint` once, without file arguments: it runs oxlint on the application and then the [component checker](component-selection.md#run-the-targeted-check) on the business pages under `client/pages/`, and it takes no file list (arguments reach only the component check). Run the checker by hand for changed files outside `client/pages/`, such as shared components.
- In a project with `eslint.config.js`, use `pnpm exec eslint --max-warnings 0 <changed-files>` for the scoped lint. Changed test files are linted like any other. Prettier takes every changed file, CSS and Markdown too; primitives the change added are changed files too.
- `tsconfig.json` includes only `client/`, so the type check does not cover `tests/client/`; do not claim tests were type-checked without checking the includes. When you changed server or database code as well, also run `pnpm exec tsc -p tsconfig.server.json --noEmit`; when you changed a browser test under `tests/playwright/`, also run `pnpm exec tsc -p tsconfig.node.json --noEmit`.
- Choose the related tests by searching `tests/` for the changed component, page or route name. A changed route always includes `tests/client/client-routes.test.ts`; a changed `t()` key or route title always includes `tests/client/app-locale-coverage.test.ts`. Confirm that every test file you named ran ([`testing.md`](references/testing.md#running-tests)).
- A component test with `matchMedia` stubbed to a phone locks the phone list: the table stays, the filters open in their sheet, and header sort and row actions work by tap (the template's `tests/client/data-table-cards.test.tsx` shows the stub). Check in the browser at 390px that the table scrolls sideways inside its frame and the page does not; lock cards and the Sort menu only on a list that passes `renderCard`.

Passing these commands shows only that the code compiles and that the assertions hold. In your report, state what you ran, the results, and what you did not verify and why.
