# @nocobase/app-plugin-routes-example

This full-stack Routes example is the normative reference for the Route types
contributed by an application plugin:

- `server/routes/root.ts` contributes authenticated
  `GET /routes-example/root` with `defineRootRoutes()`;
- `server/routes/api.ts` contributes authenticated
  `GET /api/routesExample`, answering `{ data }`, with `defineApiRoutes()`;
- `client/routes.ts` declares the business page with `defineAppRoutes()` and an independent settings entry with `defineSystemSettingsRoutes()` and `pageAccess('settings.routesExample')`.
- `client/routes.ts` also declares the request desk at `/routes-workspace`, a module with its own sidebar (`sidebar`): inside it the Default shell replaces the main menu with the desk's pages, Back, the `New request` primary action and a footer shortcut to the settings page; `client/pages/workspace/` holds its pages, and the request detail keeps the box it was opened from selected with `useNavigationSelection`.
- `client/routes.ts` also declares the document library at `/routes-library`, whose sidebar draws its own content (`sidebar.contentLoader`): `client/pages/library/library-sidebar.tsx` shows a folder tree and colored labels from the library's data in place of the menu of the route's children, follows the desktop icon mode through `collapsed` and closes the phone drawer through `closeMobile`, while Back, the `New document` primary action and the settings shortcut stay the shell's. The shell loads it only once the viewer enters the library.
- `client/react-providers.ts` contributes a synchronous React Provider with
  `defineClientReactProviders`;
- `client/components/` contains React Provider component implementations;
- `client/contexts/` contains shared React contexts and their hooks;
- `client/pages/routes-example-page.tsx` is loaded only when that page route is
  visited and calls the server route through the Application's API client,
  resolved from `@nocobase/app-client`.

The plugin owns its required shadcn primitives under `client/components/ui`.
Add more with `pnpm exec shadcn add <name>`, then retain explicit exported
types and relative `.js` imports required by this declaration-emitting ESM
package.

The Client plugin declaration statically contributes `routes` and
`reactProviders`; route page components remain lazy through `componentLoader()`.

`defineAppRoutes()` accepts `navigation` for menu entries and `children`
for nested pages or navigation groups. Omit `navigation` for a page without a
menu entry, as the App page in this example does. Pages with children must place
`<Outlet />` at the intended content location; pure navigation groups have no
`componentLoader`.

Each entry page declares `authz`; nothing is inferred from the route name. Nested pages inherit it, and an entry page that omits it registers with a development warning and a default of `'unrestricted'` (root only) on protected pages or `'skip'` on guest and optional pages. The App page checks a page grant:

```ts
import { defineAppRoutes, pageAccess } from '@nocobase/app-client/plugins';

defineAppRoutes([
  {
    name: 'index',
    path: '/routes-example',
    auth: 'required',
    authz: pageAccess('index'),
    componentLoader: () => import('./pages/routes-example-page.js'),
  },
]);
```

The Root Route and API Route each resolve the public Authentication Token and
install `auth.required()` on their own router. Neither depends on App
middleware, the other Route, or Server contribution order. The App Route guard
protects browser navigation; Client checks do not replace Server authentication
or authorization.

Every `/api` route declares itself for the application's API document, which a signed-in user reads at `/api/swagger/docs`. The API Route does it with `describeRoute()` from `@nocobase/app-server/router`, placed after the authentication middleware and before the handler; its response schema lives in `server/routes/schemas.ts` and carries `.meta({ ref })` so the document names it:

```ts
router.get(
  '/routesExample',
  describeRoute({
    tags: ['RoutesExample'],
    summary: 'Get the routes example greeting',
    operationId: 'routesExampleGetGreeting',
    responses: {
      200: dataResponse(RoutesExampleGreeting),
      401: apiErrorResponse(401),
      500: apiErrorResponse(500),
    },
  }),
  (context) => context.json({ data: { scope: 'api', ... } }),
);
```

The tag is the plugin's namespace in PascalCase and the `operationId` is the namespace, a verb and the resource in camelCase, unique across the application. The route takes no input and checks no permission, so it lists only `401` and `500` rather than spreading `apiErrorResponses`. A route that reads input validates it with `apiValidator(target, schema)`, which answers `400 INVALID_INPUT` and documents both the schema and that `400`, so the route never lists `400` for its input; the Root Route is outside `/api` and is not part of the document.

The two small Server Routes are declared directly inside their production
contribution factories, and their tests execute the real `createRouter()`
functions with a test container. Complex domains may instead extract a focused
factory that returns its own `Hono`; do not add a helper that mutates a caller's
router only to make tests easier.

To enable this plugin in a workspace App, run from the repository root, choosing the target with `--app`:

```bash
pnpm nocobase plugin register @nocobase/app-plugin-routes-example --workspace-root . --app app-template-default --dry-run --json
pnpm nocobase plugin register @nocobase/app-plugin-routes-example --workspace-root . --app app-template-default
```

Registration updates the App's package dependency and adds explicit entries to
`client/plugins.ts` and `server/plugins.ts`. Setting `enabled: true` in
`package.json#nocobase.plugins` alone does not register the routes.

The Client entry imports the factory from
`@nocobase/app-plugin-routes-example/client` and adds `routesExample()` to
`defineClientPlugins()`. The Server entry imports the definition from
`@nocobase/app-plugin-routes-example/server` and adds `routesExample` to
`defineServerPlugins()` without calling it. Keep the App's existing registrations,
including authentication.

The page URL includes the App's configured basename. For example, with
`APP_BASE_PATH=/main`, open `/main/routes-example`; its API request is sent to
`/main/api/routesExample`.
