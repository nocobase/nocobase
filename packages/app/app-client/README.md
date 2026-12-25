# @nocobase/app-client

Browser application runtime for NocoBase v3. It provides the stateful `ClientApplication`, application-scoped services, static Client plugin composition, React tree composition, routes, locale resources, and public runtime configuration.

## Browser utilities

```ts
import { copyText, createUuid } from '@nocobase/app-client';

const requestId = createUuid();
const copied = await copyText('Text to copy');
```

`createUuid(): string` generates a cryptographically random UUID v4 with `crypto.getRandomValues`, including on LAN HTTP origins where `crypto.randomUUID` is unavailable.

Call `copyText(text, options?): Promise<boolean>` directly from a user action. It uses the Clipboard API when available, falling back to selection-based copying if the API is absent or rejects the write. The fallback runs synchronously on HTTP to preserve user activation, removes its temporary text field and restores focus and selection. Pass `{ container: dialogElement }` for a focus trap whose trigger does not take focus; otherwise the helper uses the active element's nearest dialog or the document body.

Only show a copied confirmation when the result is `true`. A `false` result means browser policy or unsupported copying prevented the operation: show the original text and localized manual-copy instructions. The helper does not render UI or request permissions itself. Its HTTP fallback uses deprecated `document.execCommand('copy')`, so browser verification and a manual-copy path remain necessary.

## Architecture

```text
public HTML config + static declarations
                    ↓
          resolveAppRuntime()
                    ↓
          ClientApplication
          ├── config
          ├── ServiceContainer
          ├── ServiceProviders
          └── React render configuration
                    ↓
          start() → host render()
```

The Client and Server use the same explicit `serviceProviders` term for application services and lifecycle. Client React tree contributions are named `reactProviders`, so they cannot be confused with ServiceProviders.

## Application runtime declaration

Startup-required declarations use static imports. Lazy loading belongs at leaf
boundaries such as route pages, locale messages, heavy SDKs, and truly optional
features.

```ts
import { createAppClientConfig } from '@nocobase/app-client';
import { defineAppRuntime } from '@nocobase/app-client/runtime';

import locales from './locales/index.js';
import plugins from './plugins.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export default defineAppRuntime({
  packageName: '@example/app',
  config: createAppClientConfig,
  serviceProviders,
  reactProviders,
  routes,
  locales,
  plugins,
});
```

`plugins` is the complete value returned by `defineClientPlugins()`. Runtime resolution collects its route component overrides automatically. An application can explicitly pass `routeComponentOverrides` when it needs to replace an existing route's component; omit the option when no replacements are needed. The templates do not include empty route-override or source-extension entry files. UI Library source assets under `client/extensions/` are imported by the application where needed, without automatic extension discovery.

Set `systemSettingsRoutes: false` or `personalSettingsRoutes: false` in `defineAppRuntime()` to omit that settings surface before route paths are claimed. Both surfaces are enabled by default.

Static import makes the composition plan available to runtime resolution. It does not register a service, execute lifecycle hooks, render a React component, load a route page, or load locale messages. Declaration modules must therefore remain side-effect-free.

## Client entry

```tsx
import { AppClientRoot } from '@nocobase/app-client';
import { resolveAppRuntime } from '@nocobase/app-client/runtime';
import { createRoot } from 'react-dom/client';

import { createApp } from './app.js';
import appRuntime from './runtime.js';

const container = document.getElementById('root');
if (!container) throw new Error('Missing application root element.');
const root = createRoot(container);

const runtime = await resolveAppRuntime(appRuntime);
const app = createApp(runtime);

await app.start();
root.render(<AppClientRoot app={app} />);
```

`app.start()` performs the complete ServiceProvider lifecycle and finalizes the render configuration. The Browser host owns the React root and renders `AppClientRoot` only after startup succeeds. During disposal, the host unmounts its React root and `app.shutdown()` shuts down providers in reverse order.

`AppClientRoot` is a `BrowserRouter` around `AppClientProviders`, which mounts the application and its React providers around the routes. A test renders a page in `AppClientProviders` under a router of its own; `renderWithApp()` from `@nocobase/app-testing/client` does that for a started test application.

`new ClientApplication({ runtime, createRenderConfig, fetch })` sends the API client's requests through `fetch` instead of the global one. Production leaves it out; a test passes a server it runs in process. `resolveAppRuntime(definition, { i18n })` likewise runs the application on the i18n runtime it is given instead of building one from the locales; a test passes a strict one.

## ClientApplication

An application owns:

- the resolved Runtime;
- a read-only `app.config`;
- one application-scoped `ServiceContainer`;
- ServiceProvider instances and lifecycle state;
- the HTTP API client binding under `apiClientToken`;
- the WebSocket client binding under `realtimeClientToken`;
- finalized React render configuration consumed by `AppClientRoot`.

The application owns a separate lazy realtime service under `realtimeClientToken`. Its default WebSocket endpoint is the `/ws` sibling of `api.baseURL`; deployments can set `api.realtimeURL` explicitly. Use a topic watch's `onReady` to refetch after the server acknowledges the initial subscription and each reconnection. Topic events remain lightweight invalidations; the API supplies authoritative state.

Create an application directly when the default helper is sufficient:

```ts
import { createApp } from '@nocobase/app-client';

const app = createApp(runtime, (application) => {
  const { runtime } = application;
  return {
    basename: runtime.basename,
    reactProviders: runtime.reactProviders.map(({ component }) => component),
    routes: createRoutes(runtime.routes),
  };
});
```

The default template constructs `ClientApplication` directly because it adds
its own router and application-level i18n wrapper.

Resolve HTTP and WebSocket clients independently:

```ts
import { apiClientToken, realtimeClientToken } from '@nocobase/app-client';

const api = app.services.resolve(apiClientToken);
const realtime = app.services.resolve(realtimeClientToken);
type Order = { readonly id: string };

await api.request({ path: 'healthz' });
await api.repository<Order>('orders').findOne({
  filter: { id: 'order-1' },
});
const unsubscribe = realtime.subscribe('orders:changed', (event) => {
  console.log(event.payload);
});
```

`ApiClient` owns `request()`, `stream()`, and `repository()`. `RealtimeClient`
owns WebSocket connection lifecycle and subscriptions.

## ServiceProviders

Client ServiceProviders share `@nocobase/service-provider` with Server
applications:

```ts
import { ClientApplication } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';

export class AuditServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@example/audit/client';

  public override register(): void {
    this.app.container.singleton(auditToken, () =>
      createAuditService(this.app.config),
    );
  }

  public override async shutdown(): Promise<void> {
    await this.app.container.resolve(auditToken).close();
  }
}
```

The lifecycle order inside `app.start()` is:

```text
register all
→ boot all
→ finalize render configuration
→ validate authenticated-route prerequisites and Runtime
→ start all
→ ready all
```

Startup failure triggers reverse cleanup for providers that entered lifecycle.

React components and custom Hooks can obtain the application's HTTP client with `useApiClient()`:

```tsx
import { useApiClient } from '@nocobase/app-client';

const api = useApiClient();
```

This is a no-argument shorthand for `useService(apiClientToken)`. It returns the same application-scoped instance and requires application context; it does not create a client or manage request state. Non-React code continues to resolve the token from the application or receive the client explicitly.

Application components can resolve services through:

```tsx
import { useClientApplication, useService } from '@nocobase/app-client';

const app = useClientApplication();
const audit = useService(auditToken);
```

## Toasts

Code that reports a result, in a plugin or in the application, shows it through `useToaster()` and never through a toast library:

```tsx
import { useToaster } from '@nocobase/app-client';

const toaster = useToaster();

toaster.show({ type: 'success', title: t('orders.saved') });
```

`show` takes a `title` and, optionally, a `type` (`'success'`, `'info'`, `'warning'`, `'error'` or `'loading'`), a `description`, an `action` button, a `duration` in milliseconds (`0` keeps the toast open), an `id` and an `onClose` callback. Clicking the action runs its `onClick` and leaves the toast open. Showing a toast with the id of one still open replaces it, without running the replaced one's `onClose`. `show` returns the id, and `close(id)` closes the toast.

The contract says what a toast reports, not how it looks: where toasts appear, how long they stay by default and how assistive technology announces them are the application's decisions. The application makes them by registering a toaster service, a `Toaster`, under `toasterToken` from a client ServiceProvider's `register()`; the templates register one in `client/service-provider.ts` that forwards to the Base UI `Toaster` component their `client/react-providers.ts` mounts:

```ts
import { ClientApplication, toasterToken } from '@nocobase/app-client';
import { ServiceProvider } from '@nocobase/service-provider';

import { createToaster } from './lib/toaster.js';

export class DefaultClientServiceProvider extends ServiceProvider<ClientApplication> {
  public readonly name: string = '@example/app/client';

  public override register(): void {
    this.app.container.instance(toasterToken, createToaster());
  }
}
```

`@nocobase/app-client` registers none itself, because rendering toasts belongs to the application's UI. Without one, nothing throws: each toast is logged to the console instead, an error toast with `console.error`, and the first one says how to register a toaster. A page that reports something only through a toast then tells the user nothing, so an application with plugins registers one. `useToaster()` returns the same instance on every render, so it can be listed in hook dependencies. Outside React, `resolveToaster(app.services)` returns the same toaster, with the same fallback.

## Unsaved changes in dialogs

A dialog with a form asks "Discard unsaved changes?" before it closes (Escape, the backdrop, ×, Cancel) while the form holds input that has not been submitted. `@nocobase/app-client` keeps the state of that question so plugins that do not depend on each other ask it the same way; each plugin renders the question with its own UI.

```tsx
import {
  UnsavedChangesContext,
  useGuardedClose,
  useUnsavedChanges,
  useUnsavedChangesGuard,
} from '@nocobase/app-client';

function OrderDialog({ onClose }: { onClose: () => void }) {
  const guard = useUnsavedChangesGuard();
  const requestClose = useGuardedClose(guard, onClose);
  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <UnsavedChangesContext.Provider value={guard.scope}>
        <OrderForm onSaved={onClose} />
        <ConfirmDiscard open={guard.asking} onAnswer={guard.answer} />
      </UnsavedChangesContext.Provider>
    </Dialog>
  );
}

function OrderForm({ onSaved }: { onSaved: () => void }) {
  const [title, setTitle] = useState('');
  const markSaved = useUnsavedChanges(title.trim() !== '');
  // After a successful submit: markSaved(); onSaved();
}
```

Each form reports `useUnsavedChanges(dirty)`, where dirty means a field differs from what the form opened with, and calls the returned `markSaved()` before closing after a successful submit. A dialog that holds its form state itself passes `dirty` to `useUnsavedChangesGuard(dirty)` instead. A route dialog returns `guard.confirmDiscard()` from its `beforeClose`; a dialog held in component state closes through `useGuardedClose`. Outside a provider, `useUnsavedChanges` does nothing.

## Page navigation guards

`AppClientProviders` includes a stable `NavigationGuardProvider` below its router. A page calls `useNavigationGuard(() => !pending && (!dirty || guard.confirmDiscard()))` to register a leave decision returning a boolean or a promise of one, with the page rendering its existing unsaved-changes confirmation boundary. An asynchronous PUSH or REPLACE waits for the decision; concurrent link requests share the pending decision, and an answer from a superseded or unmounted boundary cannot navigate. A rejected promise declines navigation. The host scopes PUSH and REPLACE to its descendants and holds the accepted route during rejected history traversal, preserving the mounted editor even when the browser has already notified its router. The callback should read the latest committed state; unregistering happens on unmount. Keep `beforeunload` separate and subscribe only while dirty or pending, since document navigation is outside the client router. A custom host using `AppClientProviders` gets the boundary automatically; one composing its own router/providers must mount `NavigationGuardProvider` above its routes.

An overlay held in component state can give browser Back something to close by pushing an entry at the current URL: `navigate(location, { state: overlayEntryState(location, depth) })`, where `depth` counts the overlays open including this one, and `overlayEntryDepth(location.state)` reads it back. The state keeps the page's own state and records the depth with a base key: the `location.key` of the ordinary entry below every overlay, which a nested overlay inherits from the entry it opens over. The boundary passes a move between such entries without asking any guard, whether pushed, replaced, or reached by Back, Forward or `go(-n)`, so opening or closing the overlay never shows the page's unsaved-changes prompt. It passes only when the pathname, search and hash are equal, the depth changes and both ends share the base key: a pushed or replaced entry has no key yet, so its state must carry the base key of the current entry; an entry reached by traversal is compared by its own key or the base key it carries. The check is constant time and never reads the rest of the state. Another record at the same URL is another entry with its own key, so moving to it, or leaving the URL, is still guarded, from an overlay entry too. The page's state is carried over when it is none or a plain object; `overlayEntryState` returns any other state unmarked, so that push is guarded like any navigation. `isOverlayEntryChange(from, to)` tells such a move apart. Push only from a user's action, never on load or restore: browsers may skip entries pushed without one. When the overlay closes by its own controls, step back over the entries it pushed, unless a real navigation has already moved to another URL.

Index-based restoration is limited to entries observed in the same continuous history segment. For native hash entries or entries outside that segment, including history predating the mounted boundary, rejecting navigation replaces the current history entry with the accepted location instead of guessing a traversal distance. The draft remains mounted and subsequent navigation remains available, but the rejected history entry is replaced.

## React Providers

React Providers are synchronous React components that receive `children`:

```tsx
import {
  defineClientReactProviders,
  type AppClientReactProviderDefinition,
} from '@nocobase/app-client/plugins';

const reactProviders: readonly AppClientReactProviderDefinition[] =
  defineClientReactProviders([
    {
      name: 'audit-context',
      component: AuditContextProvider,
      layer: 'extension',
      after: ['theme'],
    },
  ]);

export default reactProviders;
```

React Providers are ordered outer-to-inner by layer and explicit `before`/`after` constraints. Their components render only when the Browser host renders `AppClientRoot` for a started application. Use a Wrapper for React Context or tree-local UI behavior; use a ServiceProvider for application services, Container bindings, connections, listeners, and lifecycle cleanup.

## Routes and locale resources

Route definitions are static, while page components remain lazy:

```ts
import { defineAppRoutes } from '@nocobase/app-client/plugins';

export default defineAppRoutes([
  {
    name: 'audit-log',
    path: '/audit-log',
    auth: 'required',
    authz: { resource: { type: 'page', id: 'audit-log' }, action: 'access' },
    componentLoader: () => import('./pages/audit-log.js'),
  },
]);
```

Set `layout: 'none'` on a signed-in App Route to render it without the application header and sidebar. Use `defineAppRoutes(routes, { layout: 'none' })` to set the default for every signed-in route in a contribution. The application still requires sign-in, prepares the session, and checks the route's `authz`. The registered route carries the resolved `layout` value. Omit the option to use the application's standard layout.

The standard layout centers each page within the theme's maximum content width (`--app-content-max-width`, 1440px by default in the Default template). Set `layout: 'fullWidth'` on a signed-in App Route or a system settings page whose content needs the whole column beside the sidebar, such as a board or a diagram; it keeps the header and sidebar. A covering child page takes the width of the shell it opens in, so in a `layout: 'none'` page it spans that page's width.

A group can set the layout for its descendants. A page and the children it renders through its `Outlet` share one layout, so declare `layout: 'none'` or `layout: 'fullWidth'` on the parent page for that branch. Guest, optional, and personal settings routes keep their existing layouts, and system settings routes accept only `fullWidth`. The application router in the Default template consumes this option.

Locale manifests are static, while each language module remains lazy:

```ts
export default {
  'en-US': () => import('./locales/en-US.js'),
  'zh-CN': () => import('./locales/zh-CN.js'),
};
```

Settings pages come in two kinds, declared mainly by plugins. System settings, declared with `defineSystemSettingsRoutes()`, configure the whole application and are mounted under `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`, `surface: 'systemSettings'`, `isSystemSettingsRoute()`). Personal settings, declared with `definePersonalSettingsRoutes()`, are where each signed-in person configures their own account and are mounted under `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`, `surface: 'personalSettings'`, `isPersonalSettingsRoute()`). Both take the same definitions as `defineAppRoutes()` and share the one route tree, authorization, breadcrumbs and component loading, so the application can show each in a navigation of its own. A group declared at the root of a settings contribution is a category shared by every package of the same surface: a page names it with a bare `parent`, and the application declares the categories it offers. A category without a path keeps its pages' URLs independent of it. `packageName:name` still names one package's group, such as a module whose pages are tabs, and a route cannot join a group of another surface.

```ts
import {
  definePersonalSettingsRoutes,
  defineSystemSettingsRoutes,
} from '@nocobase/app-client/plugins';

export const systemSettings = defineSystemSettingsRoutes([
  {
    parent: 'system',
    name: 'audit-settings',
    path: '/audit',
    authz: { resource: { type: 'settings', id: 'audit' }, action: 'read' },
    navigation: { title: 'nav.auditSettings' },
    componentLoader: () => import('./pages/audit-settings.js'),
  },
]);

export const personalSettings = definePersonalSettingsRoutes([
  {
    parent: 'preferences',
    name: 'audit-preferences',
    path: '/audit',
    navigation: { title: 'nav.auditPreferences' },
    componentLoader: () => import('./pages/my-audit-preferences.js'),
  },
]);
```

A settings page's `auth` defaults to `required`. A system settings page's `authz` defaults to `unrestricted`, as on any protected page; declare a grant to open it to other roles. A personal settings page's `authz` defaults to `skip`, so every signed-in person can open it and it stays out of role permissions; its data belongs to the current person, whom the server takes from the session. Route component overrides replace only a page component loader and keep the plugin-owned route identity, path, surface, authentication, navigation, and access metadata. An override drops the route's presentation unless it declares its own or `presentation: 'inherit'`, which keeps the route's dialog, drawer, child page or content container.

## Client plugin declaration

```ts
import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

import locales from './locales/index.js';
import serviceProviders from './providers/index.js';
import reactProviders from './react-providers/index.js';
import routes from './routes.js';

export interface AuditClientOptions {
  readonly resourceLabel?: string;
}

const audit: AppClientPluginFactory<AuditClientOptions> = defineClientPlugin({
  packageName: '@example/app-plugin-audit',
  config: [auditClientConfig],
  serviceProviders,
  reactProviders,
  routes,
  locales,
});

export default audit;
```

The target application enables plugins explicitly:

```ts
import audit from '@example/app-plugin-audit/client';
import { defineClientPlugins } from '@nocobase/app-client/plugins';

export default defineClientPlugins([audit({ resourceLabel: 'Audit logs' })]);
```

Array order is contribution order. Plugin options are immutable registration
configuration; they are not deployment secrets or mutable global state.

## Public runtime configuration

Server-rendered SPA HTML contains a versioned JSON data block:

```html
<script id="nocobase-runtime-config" type="application/json">
  { "version": 1, "config": { "app": { "title": "NocoBase" } } }
</script>
```

`resolveAppRuntime()` reads and validates this payload, then passes its public
`config` value to the application config loader. It then executes the application
TypeScript configuration factory with the runtime and merges its defaults below
the public values. Services read the assembled configuration through
`app.config.get()`; `app.config` and `runtime.config` reference the same object.

Only public Browser configuration belongs in this payload. Server secrets must never be copied into the HTML data block, Client plugin options, or logs.

## Verification

```bash
pnpm --filter @nocobase/app-client lint
pnpm --filter @nocobase/app-client typecheck
pnpm --filter @nocobase/app-client test
pnpm --filter @nocobase/app-client build
```

After changing a public contract, also validate the default template and the
plugins that consume the changed fields.

## Authorization

Application authorization is provided by `@nocobase/app-plugin-authorization/client`. Use `useCan` for reactive visibility checks and `useAuthorizationClient` or `authorizationClientToken` for the current application client.

Client route authentication uses `auth: 'required' | 'guest' | 'optional'`. Authorization uses `authz: 'skip' | 'unrestricted' | { resource: { type, id }, action }`. Declare it on the first page of every path. A nested page that omits it inherits the effective value of its nearest ancestor page, through any number of groups and levels, and a child that declares its own value overrides it for its subtree. A first page that omits it never stops the application: protected pages (`auth: 'required'`) default to `'unrestricted'`, which admits only identities with unrestricted access such as root and hides the page from everyone else's menus, while `guest` and `optional` pages default to `'skip'`. Development builds log one warning per defaulted page naming its id, path and default; production logs nothing. `'unrestricted'` may also be declared explicitly for a root-only page, and it is never offered as a grant. `'skip'` applies only to the current page and does not bypass parent guards. Route groups cannot declare `authz`. Malformed values, the removed `access` field and string resource declarations are rejected.

## Acknowledged realtime subscriptions

Use `useRealtimeTopic(topic, onEvent, { onReady, onError, enabled })` for payload-driven updates, `useRealtimeRefresh(topic, refresh, { enabled, delayMs })` for coalesced API refreshes, and `useRealtimeConnectionState()` to observe the transport. A null topic or `enabled: false` releases the component's subscription. `onReady` runs after the server acknowledges this topic, including reconnects; transport `onOpen` alone does not prove subscription success. Return the refresh promise so events arriving during that read schedule a follow-up instead of cancelling it. The non-React `createRealtimeRefresh(refresh)` helper exposes `request()` and `close()` with the same burst and visibility handling.

The host's client also exposes `watch(topic, callbacks)`, which returns a handle with `state`, `error`, `retry()` and `close()`. The existing `subscribe()` cleanup API remains available. See the [Realtime usage and migration guide](../../libs/realtime/README.md) for server declarations, personal and resource-authorized topics, identity changes, failure handling and delivery limits.

## Inspecting registered plugins

`runtime.registeredPlugins` is a frozen list of explicit Client plugin package names, including plugins that contribute only locales or services. It contains no plugin options or executable contributions. It describes registration, not configuration or actual use; older hand-composed runtimes may omit it.

## Form failure feedback

`FormFeedback` owns transient errors for one mounted form; it never changes input, attachments or navigation. Register stable field descriptors with live path/value/access getters and layout anchors. Capture `begin()` at submission, pass that attempt to `invalid()` or `failure()`, and call `focus(summaryElement)` after rendering the result. `clear(id)` clears an edited field; `clear()` invalidates pending attempts after success. `formFeedbackErrors()` adapts nested React Hook Form errors without adding a dependency on that library.

The templates' copied `FeedbackForm` component supplies native field discovery, a keyboard-accessible summary, inline errors and preserved `aria-describedby` help associations. Register explicit descriptors for unmounted tabs, collapses, repeated rows and extension controls; `reveal()` must resolve after controls mount, and access/editability are checked again before focus. Permissions/business hiding must be distinct from inactive layout. Server violations map by submitted path to stable identity and unchanged value, and only trusted application error mappings supply user copy. See the application Skills' form reference and form-feedback source-upgrade checklist for integration and compatibility.

## Pending feedback

`usePendingFeedback(busy, identity?)` is presentation only. It returns `{ visible, longWaiting }`: visible after 300ms and longWaiting after 10 seconds of actual continuous busy state. Completion clears both immediately. A changed stable identity (compared with `Object.is`) resets the display age; unmount clears timers. No minimum waiting period is imposed. Set locks, request state and `aria-busy` from the real lifecycle, never from this delayed result. Ten seconds is guidance rather than a timeout. The request owner remains responsible for permission boundaries, cancellation and stale responses. The UI Library Loading and PendingButton recipes and the Default template provide the default visual adapters.

## List placeholders

`ListEmpty`, `ListNoResults` and `ListError` replace a list that has no records, no matching records or no data because its first read failed. Each shows an icon, a title, one sentence and at most one outline button, on a transparent background without a card or border; `density` is `page` (the default) for a page's main list or `inline` inside a card, drawer or panel. Default text ships in every built-in language, and `icon`, `title` and `description` override it.

```tsx
const state = resolveListState(request, rows.length, filtered);

if (state === 'empty') {
  return <ListEmpty title={t('projects.empty.title')} />;
}
if (state === 'no-results') return <ListNoResults onClear={clearFilters} />;
if (state === 'failed') {
  return <ListError onRetry={request.reload} retrying={request.loading} />;
}
```

`resolveListState` keeps the states apart: `empty` needs a successful read with no search, filter, status or time range applied, so a query that matched nothing never shows first-use guidance. Keep the search and filters above `ListNoResults`, show no count or create action with `ListError`, and leave `onRetry` out when a retry cannot help, such as for a 403. Applications built from the template get all three through `DataTable` and `ListFeedback`.

## Correlating error notifications

When reporting an API failure, pass `...errorToastOptions(error)` from `@nocobase/app-client` into `toaster.show({ type: 'error', title, ...errorToastOptions(error) })`. The helper preserves `ApiClientError.requestId` for the host toaster to display and copy; ordinary local errors have no request ID. Keep the error's translated title and any existing action unchanged.

### Exclude application routes

Set `excludedRouteIds` in `defineAppRuntime()` to remove routes by package-qualified ID before the application claims paths. A route exclusion also removes its descendants and their component overrides. A header action may declare its target's `routeId` to hide it when its target is excluded. In a header action, `app:<routeName>` always targets the host application's route, including when a plugin declares the action. Use a package-qualified ID for a plugin's route. The standard shells also hide linked actions while page permissions are pending or denied. A missing route ID or a group used as a target raises an error during Client runtime setup. Set `placement: 'beforeAccount'` to keep an action beside the account menu on desktop and mobile, including when other actions move into More. To hide, reposition or replace an action, use the application's `headerActionOverrides`.

For system and personal settings, exclude individual pages or modules. Excluding a shared settings category ID raises an error. Categories emptied by exclusions disappear from navigation. To rearrange, flatten, or regroup settings entries without excluding routes, configure `client/config/settings-menu.ts`.

A plugin can offer an option that turns off its own pages, such as `agents({ chatRoutes: false })`, by passing `{ disabled: true }` to `defineAppRoutes()`, `defineSystemSettingsRoutes()` or `definePersonalSettingsRoutes()`. Disabled routes behave exactly like excluded ones: their paths stay free, and component overrides and header actions that target their IDs are dropped instead of failing. Prefer the plugin's option when it has one; use `excludedRouteIds` for any other page or for finer control. Both may name the same route.

Use `useHasRoute(routeId)` before rendering a link to another contributed page. It reports whether the page is registered after exclusions. The route still applies its normal access check. In development, an exclusion whose package is present but whose route is missing produces one warning per ID.
