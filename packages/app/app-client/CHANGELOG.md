# @nocobase/app-client

## 4.0.0-beta.30

### Minor Changes

- 0760761: `@nocobase/app-client` exports `useFirstLoadFailure()`, which keeps a failed first load and its Retry on screen while the query tries again. `@nocobase/config/plugin-sections` resolves the configuration sections plugins contribute, with one implementation for the server and the browser.

### Patch Changes

- 15e0891: Add System settings › Edition and support to `@nocobase/app-plugin-foundation` for Community applications (`ce`): the edition in use, what Professional and Enterprise add, and links to upgrade in Customer Portal, compare prices, contact NocoBase or ask in the forum. `@nocobase/app-server` now publishes `edition` and `templateVersion` in `public.app` from the application's `package.json` so existing Community applications get the page automatically when upgrading while commercial editions never register it. A partner who provides the application sets `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`) to their referral code, and the Customer Portal link carries it without a change to the template or the image.
- Updated dependencies [0760761]
  - @nocobase/config@3.0.0-beta.3

## 4.0.0-beta.29

### Minor Changes

- 820f016: Simplify server and client plugin configuration with zero-template declarations, field-aggregated server rules, typed client configuration reads, and a high-level settings route facade.

  - Add `envNumber()` in `@nocobase/config` to parse finite floating-point and integer environment variables.
  - Add `config` (with `replaces`) on `defineServerPlugin()` and `defineClientPlugin()` so plugins register configuration sections without `templates/` or `nocobase.appConfig`, while keeping existing host templates and `server/config/` overrides backward compatible.
  - Support dual-mode host overrides on server sections: a lightweight `defineAppConfig(() => ({ ... }))` merges defaults while keeping plugin rules, and a full `defineAppConfig({ ... })` with rules replaces the plugin factory completely.
  - Allow co-locating `default`, `writable`, `readonly`, `apply`, `public`, `secret`, and `env` inside `defineAppConfig({ fields })`, merge top-level and field-level `apply` policies into one map, and change the default `liveMode` from `'subscribe'` to `'read-on-use'`.
  - Preserve startup subscription checks for i18n, concurrency, and LDAP. Isolate nested array defaults across factory calls and honor explicit field sensitivity in environment mappings.
  - Add `sectionSettings()` in `@nocobase/app-server/config` as a read/write facade for scalar settings routes.
  - Add `ClientAppConfig` module augmentation and typed `config.get()` overloads in `@nocobase/app-client`, and silence development warnings on `config.public.get(path, defaultValue)` when a default value is supplied.
  - Update plugin policy checks, `app-skills`, and add `@nocobase/app-plugin-config-example` demonstrating the neutral `example` configuration contract end to end.

- 65b6632: Hide Sign out in the account menu for visitors Demo Mode signed in automatically; people who signed in themselves keep it. Plugins can hide account menu entries for some viewers with `HideUserMenuItems`.
- e1c7a62: Show a list with no records, no matching records or a failed first load as one centered message on the page instead of an empty table with a zero count. Clear filters and Retry sit under the message, and a failed load no longer offers actions that need the list. System settings › Users and › Runtimes use it.

  `@nocobase/app-client` exports `ListEmpty`, `ListNoResults` and `ListError`, with `page` and `inline` densities and default text in every built-in language. `DataTable` and `ListFeedback` render them and take `placeholder` for a page's own icon, title, description and density.

  An application generated from the template now scans the installed `@nocobase/app-client` for Tailwind classes, which it silently skipped before. An existing application merges the new `tailwind.config.mjs` to get these messages styled; see the upgrade Skill's list feedback checklist.

### Patch Changes

- e9fb740: On a phone, a drawer or menu that opens right after another one on a busy device keeps its own Back step, so Back no longer skips the view between them.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
- Updated dependencies [1952789]
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 4.0.0-beta.28

### Patch Changes

- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
- Updated dependencies [062ab88]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/authorization@3.0.0-beta.3

## 4.0.0-beta.27

### Minor Changes

- 3892ceb: A route group without a path of its own no longer matches its parent's address on its own, so a heading group in a page's sidebar no longer leaves the page blank. Routes can declare `defaultChild` to open one of their pages in place of their own address, replacing it so Back skips it; start-up rejects a target that is not a descendant page with a static path. Opening the approval center at `/approvals` now shows Waiting for me at `/approvals/pending` instead of an empty page.
- ff6111f: Show Back and the primary action of a route's own sidebar on one row, and let that primary action run something in place, such as opening a composer, with `sidebar.primaryAction.useAction`. An application that edited its sidebar controls takes the template's `client/layouts/components/route-sidebar-controls.tsx` and `client/layouts/app-layout.tsx` to show such actions.

### Patch Changes

- Updated dependencies [4ba202d]
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 4.0.0-beta.26

### Minor Changes

- 5178479: Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
- 482bff9: Compose the header's right-hand buttons and the account menu from plain JSON configuration. `@nocobase/app-client` adds `visibility: 'default' | 'optional'` to header actions and user menu items, `routeId` to user menu items (validated at runtime setup, dropped when the page is excluded), the `headerAction`, `userMenuItem`, `userMenuGroup` and `hideItems` primitives, and the `resolveHeaderActionsMenu` and `resolveUserMenu` resolvers (also exported at `@nocobase/app-client/menu`). The Default template adds `client/config/header-menu.ts` (`headerActionsMenu`, `userMenu`, both `undefined` by default so nothing changes) and `client/user-menu.ts` for application-owned account menu entries, names its built-in entries (`systemSettings`; `personalSettings`, `language`, `theme`, `signOut`), draws header dividers only between shown buttons and never inside the phone's More popover, hides account menu groups and dividers left empty by entries that render nothing, and mounts an entry's overlay only while the composed menu holds it.
- ccb5801: Turn Mail into a workspace with its own sidebar. Inside `/mail` the application's sidebar now draws the Mail navigation (Back, Compose, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, each account's own folders and the labels, kept as icons with tooltips when the sidebar is collapsed and closing the phone drawer after a pick), with unread inbox mail counted in red and Team mailboxes, Mail settings and Mail administration in its footer for the people allowed to open them; the workspace shows only the message list and the conversation. Under All accounts, Archive, Spam and Trash now list those folders of every account. My mailboxes moves out of personal settings to Mail settings at `/mail/accounts`, which carries a red count while an account must be reconnected and offers Use now on each template to write a message from it; `/me/mail` redirects there keeping its query and hash, also reporting an older link's `status=success&accountId=…`, and `mail.oauthReturnUrl` now defaults to `/mail/accounts`. A person who may only read Team mailboxes opens Mail on Team mailboxes. The Mail navigation, its counts and the composer are shared across the Mail pages by a React provider that loads once a Mail page opens, keeps the composer open when the phone drawer closes or the person moves between Mail pages, follows changes made in other windows, and sends no request outside them; the Mail page's `templateVariables` reach that composer. A new header button opens Mail with the unread count; `mail({ headerAction: false })` leaves it out, and `workspaceRoutes: false` leaves out the workspace, the redirect and the button while Mail administration stays. `MailWorkspaceView` and the exported pages keep their own navigation when embedded elsewhere, and the `reload` a workspace action receives now reloads the accounts too. `MailComposerRequest` gains an optional `template`, and `MailTemplateManager` an optional `onUse`. Navigation and header badges accept a new `danger` tone, drawn in red, for something that stops working until the viewer acts. The Default template's configuration example and the Mail example's README describe the new places.
- 59fc924: Let a route sidebar draw its own content from data with `sidebar.contentLoader`. `@nocobase/app-client` adds the optional `contentLoader` to `route.sidebar`, a lazy loader shaped like `componentLoader` and validated at runtime setup, with the `AppClientRouteSidebarContentProps` and `AppClientRouteSidebarContentLoader` types. The Default template renders the loaded component in place of the menu of the route's children, only once the viewer enters the route and without remounting it across its pages, passing whether the desktop sidebar is collapsed and a callback that closes the phone drawer, showing a Retry when it fails to load, while Back, the primary action, the footer shortcuts and the sidebar footer stay; the footer shortcuts now also follow the entry a page selects with `useNavigationSelection`. The Routes example adds a document library whose sidebar shows a folder tree and labels from its data.
- e95ecfd: Give a business module its own left sidebar by declaring `sidebar` on its root route in `defineAppRoutes()`. `@nocobase/app-client` adds the `sidebar` route property (`true` or `{ primaryAction, footerItems, backLabel }`, with `routeId` qualified like header actions and validated at runtime setup; rejected on settings routes and inside another sidebar), the `SidebarMenusConfig` type, `useNavigationSelection` for a detail page to name the menu entry to highlight, and `useRouteSidebarActive` for a page to know whether the shell shows its module's sidebar. Inside such a route the Default template swaps the main menu for the route's permission-filtered subtree with Back, the primary action and the footer shortcuts, keeps the route as a single entry in the main menu, remembers the page Back returns to across route sidebars and settings, and adds `sidebarMenus` to `client/config/app-menu.ts` to arrange a route sidebar with the `appMenu` primitives or turn it off. The Routes example adds a request desk that shows the route sidebar in use.

## 4.0.0-beta.25

### Minor Changes

- ebf826a: Support dismissing nested mobile overlays with Back while preserving page navigation guards.

### Patch Changes

- ec289b2: Support layered right-swipe and Back navigation on the mobile Agent conversation panel: render the panel in a full-screen right-side `Drawer`, nest historical conversations opened from the list in a second right-side `Drawer` with a Back button on single-column history headers, replace the overlay entry on mobile full-screen handoff, and collapse orphaned overlay entries on backward history traversal in `NavigationGuardProvider`.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [cf23bfe]
  - @nocobase/api-client@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/realtime@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 4.0.0-beta.24

### Patch Changes

- 3965d60: CLI plugins can add commands to another plugin's topic with `extendsTopic`. The CLI reports mismatched manifest and entry declarations and skips extensions with a warning when their target plugin is missing, keeping help and other commands available. Client plugins can use `parent` to add children to layout routes that declare both `componentLoader` and `children`.

## 4.0.0-beta.23

### Minor Changes

- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- 7a3c815: Replace the fixed category-grouped settings sidebar and three-way `settingsMenuStyle` switcher with composable `item`, `submenu`, `group`, and `divider` primitives in `client/config/settings-menu.ts` (deprecating `defineSettingsCategories()`). By default, single-page settings entries flatten directly to top-level items while multi-page suites such as AI render as default-collapsed submenus that expand automatically when active or matched by search; legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently accepted without error.

## 4.0.0-beta.22

### Minor Changes

- 6dfdd78: System settings start with a new Application & appearance category. Its page, Interface and appearance, lets administrators change the application's name, logos, color scheme, theme, layout and default language through `/api/config/appearance`, with a permission a role can be granted (`config.appearance`).

  The default language applies without a restart in applications that declare `apply: 'live'` for `i18n`, as the Default template now does. People who chose a language themselves keep it. `I18nRuntime` gains `setDefaultLocale()`, and `SYSTEM_SETTINGS_CATEGORIES` gains `application`, ordered before `account`.

- dd7aa0a: Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.

### Patch Changes

- Updated dependencies [6dfdd78]
- Updated dependencies [1f2e5ee]
  - @nocobase/i18n@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.21

## 4.0.0-beta.21

### Patch Changes

- 5339f7b: Signed-in users enter the application without waiting for the WebSocket connection. Sign-in, sign-out and account switches still reconnect it as the current identity in the background, first permission and page reads go over HTTP at once instead of waiting up to ten seconds for a slow or blocked connection, and a later acknowledgement still revalidates permissions and refreshes data. The Default template replaces the full-screen "Unable to connect" page with a non-blocking warning notice below the header for offline devices and connections that cannot open, with a Retry now action, and hides it when the network recovers. On a phone the notice keeps to one line and unfolds to show its full message.
- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

## 4.0.0-beta.20

### Minor Changes

- 684ba17: Let overlays push history entries at the current URL that browser Back closes, without the page's unsaved-changes prompt.
- ff23220: Allow routes to accept alternative permissions, reserve page access for people, and share page and action checks between client and server. Apply an API key's selected record IDs only to their own collection. Keep database server sources out of browser type checks that use the shared authorization helpers.

### Patch Changes

- 4220c5e: Fix named configuration entries: replacing an entry with another type no longer fails on a field an environment variable sets for the old type, an unset `mailers.default` is no longer reported as a secret, and mailer validation names the field at fault, such as `mailers.system.host`. On System settings › Application configuration, changing an entry's type clears the previous check's errors, a state filter combined with a search still finds an entry by its type's title, a field that refers to an empty group says to add an entry there first, and the entry cards' Add button no longer competes with the restart banner. Custom variant forms also receive `keepsSecret`, `shadowed` and `sealed`, and a field registration's `undefined` property no longer erases a lower-priority title or description.
- a2cc867: Plugins can register application configuration forms with `defineConfigFormsProvider` or `registerConfigForms` from `@nocobase/app-client/config`. Agents, Knowledge, File, Mail and Notification now remove their forms when the client shuts down.
- 2f0b273: Organize System settings › Application configuration by top-level configuration section, with a section list, cross-section search and one card per named entry group whose entries can be added, edited, replaced and removed online after a dry run, or viewed when read-only. Plugins and applications extend the page through `configFormRegistryToken` from the new `@nocobase/app-client/config` entry.
- 957e1b5: Give the Interface and appearance, Mailboxes, File storage and Notification channels sections of System settings › Application configuration panels of their own: a live preview of the application shell above grouped branding, color, layout and footer controls; the OAuth redirect URL to copy above the mail Providers; setting a default disk and testing a running disk from its row; and the built-in notification channels apart from the others. Mail, file storage and notification settings pages link to their section for people who may open it, and the AI agents and knowledge base sections get translated titles. Named entry cards accept extra row actions through `renderActions`, and a variant registration can give its rows an `icon`.
- 0d02342: Realtime refreshes no longer read again whenever a tab becomes visible: a visible page reads only the changes that arrived while it was hidden, and coming back online still reads once. `watchReadiness` reports the HTTP fallback through `onFallback`. The in-app inbox no longer refreshes on window focus, its realtime events carry the recipient's unread count so the badge updates without a request, and while the realtime connection is unavailable a page becoming visible reads stale inbox queries again. `subscribeToInboxInvalidations` ignores its focus target.
- 5e0c017: Rebuild the role editor around page access and action access. A role now has a Permissions draft and a Members section that applies at once, New role opens that draft instead of creating an empty role, and the system administrator shows every permission on, read-only, extension tabs included; its permissions are split into Page access, Business operations and System settings, followed by extension tabs, each showing its icon and title with an unsaved marker, and offering filters, search and an optional view of permission IDs. Business operations and System settings are listed from what the server registers instead of an application selection: View is turned on with a page and turned off with what needs it, both with Undo; settings actions warn when their page is closed unless they work without it; capabilities without a settings page are listed last; data rules in effect are shown under each table; and grants that name removed actions can be cleaned up. Role administration becomes the `authorization.roles` resource opened by `pageAccess('settings.roles')`, is for people only and refuses API keys, keeps write-only grants such as assigning members working, and existing role grants are migrated, including roles only named like system keys. Extension tabs can declare an icon and owned surfaces, which decide the unified resources they read and save, receive lapsed grants and whether the role is unrestricted, report their high-risk actions for the review before saving, and reuse the editor's table. System settings lists one row per settings page, so Data rules no longer asks to open Roles, and opening a page turns on what its resources declare for it. Members are listed without loading every role, removals are confirmed, role operations confirm themselves, the role list keeps its search, loading, retry and empty states on phones, and the role dialog marks required fields and shows a taken key beside it. The application selection, `navigation.relatedSettings` and the template's leftover role editor copy are deprecated or removed.
- 90fffb1: The system settings menu, the personal settings menu and the personal settings dialog now share one menu, styled by the new `client.layout.settingsMenuStyle`: `collapsible` (the default; category headings fold their entries, with the arrow at the heading's end and no entry count), `grouped` (static headings, always open) or `submenu` (each category an entry with its icon over an indented list, opening in a popover when the sidebar shows icons only). Category headings are no longer dimmed, the menus keep the sidebar's standard row height, and in the icon-only sidebar a line separates the categories' entries. The settings search box and the way back stay in view above the scrolling menu, and the personal settings identity is a standard sidebar row set off by a separator, also in the dialog, where it shows the person's email.

  The new `client.layout.sidebarVariant` chooses the sidebar's container: `sidebar` (the default), `floating` or `inset`, where the header and the page become a rounded card beside the sidebar. Phones keep the navigation drawer.

  `@nocobase/app-client` gives every built-in settings category an icon, and a category a plugin adds without one a generic icon. It now declares `lucide-react` as a peer dependency.

- Updated dependencies [ff23220]
- Updated dependencies [9fcbd08]
- Updated dependencies [b8f2103]
  - @nocobase/authorization@1.0.0-beta.20

## 4.0.0-beta.19

### Patch Changes

- Updated dependencies [f54df1b]
  - @nocobase/service-provider@0.1.0-beta.3

## 4.0.0-beta.18

### Minor Changes

- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

## 4.0.0-beta.17

### Minor Changes

- 35b5b3d: Keep every page in the application layout, plugin pages and covering child pages included, within a theme-configurable maximum content width (`--app-content-max-width`, 1440px by default) centered beside the sidebar. A signed-in route or system settings page that needs the whole content column, such as a board or a diagram, declares `layout: 'fullWidth'`; a covering child page in a page without the application layout keeps that page's width.
- dbf19f9: Compile front-end code a plugin holds as data, such as approval node pages, on the server against the running application's build. The application build now writes `runtime-modules/` with shims of the shared modules (React, `cn`, `#components/ui/*` and what plugins contribute), the theme and type declarations; `@nocobase/app-server/runtime-modules` compiles code against them with esbuild and Tailwind, caches each version, and refuses imports the application does not provide with their file and line; `@nocobase/app-client/runtime-modules` loads the compiled modules and their styles. Both templates register the compiler.

### Patch Changes

- @nocobase/i18n@2.0.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 4.0.0-beta.16

### Patch Changes

- 18fc7f3: Update i18next and unstorage with security fixes. Keep empty translations and use compatible React bindings. Update the runner and new applications to pnpm 11.28.5 for lockfile validation. Build template workspace dependencies from the workspace root so staged reference applications can be packaged with pnpm 11.28.5.
- Updated dependencies [18fc7f3]
  - @nocobase/i18n@2.0.0-beta.3

## 4.0.0-beta.15

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 4.0.0-beta.14

### Minor Changes

- c12d990: Allow signed-in App Routes to render without the application header and sidebar while keeping sign-in and page permissions.

### Patch Changes

- 1b92cdb: Group Notifications and Mailbox connections under Communications in system settings and list Authentication before API keys.
- 1b92cdb: Use ampersands in English settings navigation labels, including “Roles & permissions” and “Workflows & automation”.
  Use “角色与权限” for the Simplified Chinese roles and permissions label.
- 1b92cdb: Move the System settings shortcut from the sidebar footer to the header beside the account menu. Header actions can target a host application page with `app:<routeName>` and use `beforeAccount` placement to remain visible on mobile, and disabling system settings routes also removes the shortcut.
- Updated dependencies [dd0f4bd]
  - @nocobase/api-client@1.0.0-beta.7

## 4.0.0-beta.13

### Minor Changes

- 300f760: Allow applications to exclude contributed routes by ID and hide toolbar shortcuts linked to excluded or inaccessible pages.
- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.

## 4.0.0-beta.12

### Minor Changes

- a6b9b74: The Agents plugin now brings its own UI: registering `agents()` adds the ✦ button in the header (header action `agent`, its badge the conversations waiting for the viewer), the Agent panel beside the content (loaded the first time it opens; full screen on phones), the conversation page `/chat/:conversationId` (route `agentChat`), System settings › AI (Agent, Model services, Runtimes, Skills, Usage) and Personal settings › Preferences › Agent. The UI Library's `agent-chat` block moved into the plugin and is generated from it. Customize with options (`agents({ headerAction, panel: { width, defaultOpen }, chatPath })`), extension points (`useAgentContext`, `AskAgentButton`, `agents.toolRenderers.add`, `agents.slots.composerActions|messageActions|emptyState.add`, `agents.preferenceSections.add`), `agents.components.replace(name, Component)`, `routeComponentOverrides` and `headerActionOverrides`; the `settingsRoutes` option is gone because the settings pages are always registered.

  The settings pages and their API check settings items instead of page grants: Agent `agents.agents`, Model services `agents.services`, Runtimes `agents.runners`, the new Skills `agents.skills` and Usage `agents.prices`. The usage report is open to anyone signed in (every run for a reader of usage, otherwise their own runs); the Usage page shows the prices in a Prices tab (`?tab=prices`). Migration `202611210001_ag_settings_grants` gives existing roles the matching Skills and Usage grants, so they keep what they could do; rolling it back removes only the grants it added. Each agent can limit who may chat with it to roles (`chatRoles`, migration `202611210002_ag_agent_chat_roles`; existing agents stay open to everyone): others, managers of agents included, do not see it in the panel and the chat API answers 403 to creating, sending, queueing and switching; only root chats with every agent, and the team default Agent must stay open to everyone. The Agent page opens an agent's details with its settings, business actions, default skills and runs, read-only for who does not manage agents. A person sets their own reasoning effort in Personal settings › Preferences › Agent (`ChatPreferences.effort`, migration `202611210003_ag_chat_preference_effort`), which new conversations take where the agent offers it. Other plugins register model service providers with `agents.models.providers.register`, listed by `GET /api/agents/modelProviders`.

  `@nocobase/app-client` adds layout extensions: a plugin's `layoutExtensions` contribute a provider around the signed-in layout and an aside the layout renders beside its content (`AppLayoutProviders`, `AppAsideOutlet`). Both templates render them and register the Agents plugin only, with no Agent page code; Examples drops its copied `nocobase-agent-chat` block, its Agent pages under business navigation and the hard-coded header chat button. Applications that copied the block before should delete it (and the code mounting it), or keep it with `agents({ headerAction: false, panel: false })`.

- a6b9b74: The API keys plugin now ships its own pages: Personal settings › API keys lists a person's keys with what each can do, its expiry and last use, and rotates or revokes them; New key picks a key's permissions from the role editor's table limited to what the person holds (actions only a person may take greyed out with the reason, record scopes no wider than theirs, high-risk actions only after a warning), with templates and the Everything I can do, Read only and Clear quick settings, and shows the secret once with a copy button and a `curl` example; a key's read-only detail strikes through the permissions its owner has lost. An application replaces a page with `routeComponentOverrides` (`API_KEY_ROUTES`) or leaves them out with `apiKeys({ routes: false })`.

  Administrators can grant `settings:personalApiKeys/create` to an existing role to allow its members to create personal API keys, unless the application sets its own policy. The system settings page uses `settings:apiKeys` `read` and `manage`. A key that acts as its owner in full ("Same as me") is now refused with `SAME_AS_ME_DISABLED` unless the application sets `apiKeys.allowSameAsMe: true`; existing keys keep working. `GET /api/apiKeys/:keyId` answers a key with the permissions it lost (`lapsed`), `GET /api/apiKeys/objects/:business` the records a key may be limited to, and `GET /api/apiKeys` says in `meta` whether the caller may create keys. The authorization plugin adds `GET /api/authorization/permissionSets/grantableOptions`, the permission catalogue limited to what the caller holds, and `KeyPermissionEditor` (`loadKeyPermissionEditor` from `client/settings`), and its permission editor takes `builtInTabs`, human-only and lapsed actions, object footnotes and disabled scope options.

  Managing accounts is now a person's only: every action of the `user` resource is declared `humanOnly`, so no API key may be given one or take one. A new key's composite actions are pinned to the record scopes its maker holds when it is made (`GrantableAction.policy`, and filled in for a scope the request leaves out), so a key does not widen when its maker's roles do later. `GET /api/authorization/permissionSets/grantableOptions` lists only what the caller holds; a key's detail reads its catalogue, with the actions it lost, from `GET /api/apiKeys/:keyId/catalog`.

- a6b9b74: Add the platform pieces for message features. Personal settings gain a built-in `messages` category (Messages), after Preferences and before Other, shown only when a page joins it. A route's `navigation` may declare a `badge` hook returning `{ count, tone? }`, and the menu shows the count beside the entry at any depth, nothing at zero; a layout's `badges` still replace it. Plugins and applications register buttons in the header's right-hand area with `headerActions` (`{ name, order, component, auth?, badge? }`), rendered by order with their badges and the account menu last, collapsing the buttons that render something into a More popover on phones; `useHeaderActions({ signedIn })` gives a signed-out visitor only `auth: 'optional'` actions, without badges. An application hides or replaces one by name with `headerActionOverrides`. The templates render header actions and declared badges, and Examples registers its Agent chat button as the `agent-chat` header action.
- a6b9b74: Support opening personal settings in a dialog over the current page with client.personalSettings.openMode. Personal settings pages and their plugin routes can also be opened directly under /me.
- a6b9b74: Add `defineSystemSettingsRoutes()` and `definePersonalSettingsRoutes()` so plugins and applications can declare settings pages again. System settings configure the whole application and are mounted under `/settings` (`SYSTEM_SETTINGS_ROUTE_PATH`, `surface: 'systemSettings'`, `isSystemSettingsRoute()`); a page without its own `authz` admits unrestricted administrators only. Personal settings are where each signed-in person configures their own account and are mounted under `/me` (`PERSONAL_SETTINGS_ROUTE_PATH`, `surface: 'personalSettings'`, `isPersonalSettingsRoute()`); a page without its own `authz` admits every signed-in person. Both take the same definitions as `defineAppRoutes()` and join the one shared route tree with its authorization, breadcrumbs and lazy component loading. Settings categories are built in: System settings have Accounts and permissions, Workflows and automation, Messages, AI, Data and files, System and Other (`SYSTEM_SETTINGS_CATEGORIES`), and personal settings have Account, Preferences and Other (`PERSONAL_SETTINGS_CATEGORIES`), titled in English and Chinese by app-client's own namespace (`APP_CLIENT_NAMESPACE`, with `appClientLocales`), which every application registers. A page joins one with a bare `parent` such as `parent: SYSTEM_SETTINGS_CATEGORIES.system`; a plugin or application adds a category of its own with a root group declaring `category: true`, and every other top-level group declares `kind: 'module'`. The application renames, reorders or hides a category with `defineSettingsCategories()`. A page naming an unknown or hidden category is shown under Other with a development warning; a category is named `<surface>.<id>` so one package may declare the same id in both surfaces, and declares no path or breadcrumb, so a page's URL never depends on its category; a duplicate category in one surface, a category with a path, an undeclared top-level group, and nesting a route under a group of another surface fail registration with a message that names the fix. Registered settings routes report `kind` and `category`.

### Patch Changes

- a6b9b74: Group personal settings into Account and Integrations, with a Preferences entry and palette icon under Account and personal API keys under Integrations.
- @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 4.0.0-beta.11

### Patch Changes

- 761fb01: Collect bounded, sanitized runner diagnostics through heartbeat requests, retain UTC-dated runner journals with configurable cleanup, merge downloaded archives into local timelines, and propagate request IDs to application error toasts.

  Apply one credential-key rule in structured and text logs, hiding numeric credentials while preserving token-count field names.

  Stream runner diagnostics one temporary file at a time with abort cleanup, per-runner export queues, progress and file-consumption callbacks. Intersect up to 500 selected runs with the requested dates, remove selected-run priority and file-count preferences, and provide `logs export` plus local `logs timeline` commands.

## 4.0.0-beta.10

### Minor Changes

- 57912f1: Export `NavigationGuardContext`, so a component can tell whether it renders inside the application's navigation boundary before registering a guard with `useNavigationGuard`.
- 57912f1: Make phone layouts part of every application page from the first delivery: the application development Skill adds a phone experience guide (first screen, list cards, compact filters, one-row tabs, forms, overlays, touch and phone verification), replaces the old "the toolbar wraps and the table scrolls" acceptance rule, and updates its workflow, templates, examples and screenshot tool to match. The templates' `DataTable` gains `renderCard` to show rows as cards below 768px and a `DataTableSortMenu` for sorting without column headers; on phones it keeps the selection column's "Select all on this page" above the cards. `PageHeader` keeps a single action on the title's row and wraps several actions onto one row under a title that keeps at least 12rem, and `PageContainer` uses tighter spacing on phones, and `DataTableSortMenu` gains a `compact` icon form, so a list's search, filter and sort share one row above the first card. The Examples list examples and their published Skill copies now show phone cards, and the customer list demonstrates a phone filter sheet with the applied count. Overlay forms guard unsaved changes with a navigation guard, so Cancel, the close button, Escape and browser back all ask before discarding, and the list example shows how to render one set of filters inline and in the phone sheet without duplicate IDs. A confirmation, dialog or sheet opened inside another overlay now renders its own backdrop, so taps no longer reach the form below it. A record page's parent arrow now returns to the same list view, search, sort and page after its detail or edit URL is reloaded: the templates add `useAncestorSearch`, which takes only the list's declared keys (such as `TABLE_URL_KEYS`) from the current URL when no list visit is recorded, and `useListTabs().source` falls back the same way. `DataTableSortMenu` now requires `getColumnLabel`, so the phone sort menu never shows raw column ids, and `DataTable` accepts `sortableColumns` (passed on by spreading `useTableUrlState`), so headers and the sort menu offer only the sorts the URL accepts. `DataTable` and `ListFeedbackActions` accept `filtered`, so "Clear filters" stays beside a list's controls while filtered results show, not only when nothing matched, and the phone "Select all on this page" checkbox is named once instead of twice. `DataTable` now lays out a list's controls itself: pass the search box as `search`, each filter as a `DataTableFilter` in `filters` with `filterCount`, and `getColumnLabel`, and they share one row, with the filters inline from 768px up and, on phones, behind an icon "Filters" button that shows the applied count and opens a bottom sheet, next to an icon "Sort" menu. Phone cards show the row's actions column, through `renderCard`'s new `card.actions` or in the card's corner when a card does not place it, so a card always offers the row's menu (`actionsColumnId={null}` opts out). `RouteDialog` and `RouteDrawer` accept `dirty`: while a form is dirty, or once the user has typed in the overlay's form, closing, Cancel, Escape, browser back and links ask "Discard changes?" first (a saved draft does not switch the question off) and a reload gets the browser's warning, while the save's own navigation leaves without asking. On desktop each `DataTableFilter` sits in a compact slot of its own, so filters share the search row instead of taking a full row each; the new `DataTableSearch` is a search box with the magnifier inside that applies as typing pauses and on Enter, without a separate search button. `PageHeader` accepts an `eyebrow` shown from 640px up and clamps its description to two lines on phones, and `DataTable` accepts a `summary`, such as a result count, that ends the toolbar row on desktop and sits above the pagination on phones. `RouteDialog` and `RouteDrawer` now ask before discarding typed input on their own: once the user has typed in a `FeedbackForm` inside one, every way out asks first, whether or not the page passes `dirty` and whether or not it keeps a draft; `dirty` only adds changes no typing reports, an untouched form or a read-only drawer closes at once, and the save leaves without asking. `FeedbackForm` accepts `values` and `savedValues` (React Hook Form's `getValues` and the stored record), so an enclosing route overlay asks before discarding whenever they differ, including a restored draft and a Select, date, relation or upload field that fires no input event, and not once the values are changed back. The overlays also protect a plain `<form>` inside them, comparing its fields and Select-like widgets with how they were before the user first touched them, and the application development Skill's component checker now rejects a plain create or edit form, a `FeedbackForm` without `values` and `savedValues`, and a `dirty` derived from a draft or storage, with no exception marker allowed. A navigation guard now receives how the navigation started (`push`, `replace`, or `pop` for browser back and forward), so a route overlay lets only a plain form's own save through and keeps asking on browser back and before a reload after a save that failed or was rejected. `RouteChildPage` now asks the same question as the route overlays before its back button, breadcrumbs, links and browser back while a form inside has unsaved input, and warns before a reload; the shared logic lives in the new `discard-guard` component. The component checker now also rejects a `FeedbackForm` without `values` and `savedValues` in a route overlay or `RouteChildPage` whose state is kept in `useState`, and an `OwnDiscardQuestion` in a file whose own navigation guard does not read an unsaved state, such as one that only blocks while a save runs, since a kept draft never replaces the discard question; the Examples batch-change dialog now compares its new value with the blank one. The checker credits a form only with the discard question of its own component, a component rendering it or a hook it calls, and judges a guard by its code, never by its comments or strings, reading a guard passed as `controller.guard` through the object its own component holds. After a save fails with a server error or a lost response, the Examples forms no longer lock the person in while the outcome is unknown: Cancel stays enabled, every way out asks before discarding the input, and discarding leaves, while the operation key stays for the same retry; the Skill states that only a save in flight blocks leaving.

## 4.0.0-beta.9

### Patch Changes

- 7c25f88: Let child page, dialog and drawer routes declare their presentation so the application opens that container before the page module, its authorization check and its data arrive, keeps waits, denials and a module-only retry inside it, and leaves undeclared routes and route component overrides on their own containers.
- 7c25f88: Share the route container contexts through `@nocobase/app-client/route-containers` so plugin dialogs, drawers and child pages open in the container the application shows while they load, keep a hosted child page's layout classes, and declare presentations for the remaining Examples and plugin overlays.
- 7c25f88: Add shared delayed loading feedback and stable pending buttons, preserve submission protection in user forms, and document source migration for applications and Registry consumers.
- 215795d: Keep active preview connections alive, suspend hidden tabs after ten minutes, limit shared applications by heap budget without reclaiming applications used in the last minute, and rotate busy hosts within a bounded wait.
- Updated dependencies [215795d]
  - @nocobase/realtime@1.0.0-beta.1

## 4.0.0-beta.8

### Minor Changes

- 9998ac4: Organize application administration as one System settings sidebar entry that opens a home page of cards grouped by category, with URL-backed tabs inside a module. Route navigation accepts an optional `description` that the settings home shows on each card, and App Foundation declares one. Existing settings URLs, route ids and authorization stay unchanged; updating dependencies alone keeps an existing application's navigation, so reconcile the application-owned navigation transform, routing, settings pages and locales with the `nocobase-app-upgrade` Skill's System settings navigation guide.

### Patch Changes

- 6507d01: Persist signed-in users' explicit language choices across browsers and devices, isolate language changes across identities, and expose validated recipient language resolution for background jobs. Accounts without a saved language use the application default; unowned legacy browser choices are not imported. Preference caches are now scoped to the application mount path and authentication session.

## 4.0.0-beta.7

### Minor Changes

- 6cc8acf: Show the last two non-whitespace characters of CJK names in default text avatars, with a shared avatar initials utility that preserves existing Latin and email fallback rules.

## 4.0.0-beta.6

### Patch Changes

- 88d35b8: Provide an acknowledgement gate for initial snapshots with HTTP fallback and reconnect recovery.
- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [cf23bfe]
  - @nocobase/realtime@1.0.0-beta.0

## 4.0.0-beta.5

### Patch Changes

- d3f0c92: Present concise, theme-aware list feedback for loading, empty data, unmatched filters, denied access and request failures, preserve prior results after failed refreshes, and include target-guidance discovery, source reconciliation and verified completion in the existing version-selected template upgrade workflow.

## 4.0.0-beta.4

### Minor Changes

- 451bf75: Locate editable validation errors in form layout order, preserve input on failed submissions, and provide accessible field feedback with a source reconciliation guide for existing applications.

  Show validation reasons beside their fields or groups without a top summary, preserve automatic error focus, and retain safe form messages for unmapped failures or unavailable focus targets.

- e3d9a52: Prevent overlapping form submissions with a shared submission controller and preserve operation identifiers across uncertain retries. Standard Repository writes can commit operation receipts atomically with business data and replay successful results for 24 hours after checking current access.

  New application templates require operation identifiers and install receipt storage and bounded cleanup. Existing applications must reconcile the provider, migration and copied form sources, migrate their callers, and then enable strict mode; updating dependencies alone does not activate protection. Custom actions must explicitly join the receipt transaction and provide current authorization and result visibility checks. Cross-connection and unadapted external side effects are outside this guarantee.

### Patch Changes

- Updated dependencies [e3d9a52]
  - @nocobase/api-client@1.0.0-beta.6

## 4.0.0-beta.3

### Minor Changes

- 58531da: Support plain HTTP origins when creating session and upload identifiers or copying text. Provide shared browser UUID and clipboard helpers so draft, submission and invitation actions work without secure-context APIs.

  Document capability checks and user-facing explanations for secure-context browser features, require HTTP-compatible UUID and copy actions, and return an explicit copy result for localized recovery UI.

### Patch Changes

- @nocobase/i18n@2.0.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.2

## 4.0.0-beta.2

### Patch Changes

- 0c5c4ff: Store language choices separately for each application's full mount path so applications on the same origin retain their own defaults and preferences. The previous shared choice is left untouched and no longer read; after upgrading, each application starts in its default language until the visitor chooses again. Update the screenshot tool to preset the application-specific language choice.

## 4.0.0-beta.1

### Minor Changes

- 62da032: Add App Foundation for administrators with unrestricted access: a dynamic capability overview, live statistics, business-module associations, qualitative value explanations, and resolved provider package versions. Collect evidence read-only inside the plugin, include recognized installed capabilities and registered extensions, and distinguish installation, registration, configuration and use. Support all ten Client locales and responsive layouts.

  Derive module associations from registered navigation, authentication and authorization declarations, bounded value-reachable source references, and explicitly matched API handlers. Ignore unused imports, type-only references and unrelated handlers. Keep unsupported or unreadable evidence undetermined rather than guessing usage; report incomplete counts and refresh failures. Cache successful overviews for 30 seconds with a manual refresh action.

  Expose optional immutable Client and Server registration snapshots so the plugin can discover provider-only and locales-only registrations without reloading contributions. Keep collection, classification, authorization and presentation in the Foundation plugin.

  Show deduplicated related package names and versions once within capability details, keeping technical discovery counts and diagnostic evidence internal. Export a permission-preserving helper for placing the Foundation link last in an existing settings navigation group.

## 4.0.0-beta.0

### Major Changes

- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

### Minor Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Make mail synchronization and office workflow views refresh from committed state notifications, including empty sync results, failures, cancellation and lifecycle transitions. Add optional periodic reconciliation to the shared refresh scheduler, pause hidden views, and retain one-minute reconciliation for transient announcements and out-of-band changes. Reduce existing task, run, session and chat fallback reads to one minute while retaining time-based computer status checks, external indexing status reads, deployment health probes and bounded initialization waits.

  Announce knowledge rechunking start and completion even when no chunks change, and support optional committed status notifications from external indexers. Continue tracking pending index work when some sections have already failed.

  Preserve application providers when `renderWithApp` rerenders its page. Exercise mail refresh through real application services and fix the mail account navigation translation key exposed by those checks.

- 1952789: Add `refreshRealtimeQueries` to refresh active TanStack Query snapshots after pre-event requests settle, including initial loads, prefixes and predicates. Keep inactive snapshots invalid, expose refresh failures, and stop queued follow-ups when their owner is disposed. The application client now declares its TanStack Query peer contract.

  Use the shared catch-up behavior in Projects, Knowledge, Agents, Agent Sessions and the inbox. Refresh additional inbox topics after subscription readiness and preserve refresh promises so concurrent events coalesce correctly. Update application guidance to avoid reusing stale in-flight responses.

- 1952789: Retry transient subscription failures independently with bounded exponential backoff and jitter. Preserve permanent authorization refusals and correlation checks, cancel retries on disposal, and probe healthy foreground connections instead of rebuilding them.

  Retain stale snapshot state after failed reads and retry transient refresh failures without another realtime event. Expose refresh status, last successful synchronization, manual retry and separate subscription error callbacks. Clear previously authorized query data after an HTTP 401 or 403. Reuse the scheduler for Agent Sessions and subject run discovery while preserving slow reads and stream coalescing.

### Patch Changes

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/realtime@0.1.0-beta.3
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/service-provider@0.0.2-beta.2

## 4.0.0-beta

## 3.0.0-beta.2

### Patch Changes

- 1cdbaf4: Wait for asynchronous navigation confirmations and ask before leaving unsaved role edits in Studio. Keep cancelled and failed-save edits, and clear the saved baseline immediately after a successful save.
- Updated dependencies [c0b7537]
  - @nocobase/realtime@0.1.0-beta.2
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/api-client@1.0.0-beta.4
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/realtime@0.0.2-beta.1
  - @nocobase/service-provider@0.0.2-beta.2

## 3.0.0-beta.0

### Major Changes

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

- fb7b576: Keep workflow editing actions visible while scrolling and preserve unsaved editors through host-managed navigation guards. Restore declined navigation safely across native hash history index resets and history predating the mounted guard. Subscribe to page unload only while edits or requests are pending, and document the shared navigation boundary.
- Updated dependencies [98e79a5]
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/service-provider@0.0.2-beta.1

## 3.0.0-beta

## 2.0.0-beta.2

### Minor Changes

- bb8484b: Support CDN_BASE_URL for frontend asset URLs in application and Docker source builds. Add resolveAssetUrl for shipped static files, migrate template logos, and document its distinction from runtime application URLs.

### Patch Changes

- @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.1

### Minor Changes

- 37c8d20: Add `usePageBreadcrumb(levels)`, with `PageBreadcrumbProvider` and `usePageBreadcrumbLevels`, so a page can declare the trail the shell header shows, record names included, in place of the one its routes give. Without a provider the hook does nothing.

### Patch Changes

- 37c8d20: Add the "Discard unsaved changes?" state to `@nocobase/app-client` (`useUnsavedChangesGuard`, `useUnsavedChanges`, `useGuardedClose`, `UnsavedChangesContext`), so plugins that do not depend on each other ask the same question before a dialog with unsubmitted input closes; each plugin renders the question with its own UI.
- @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.0

### Major Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.

## 2.0.0-beta

Moves the package to the 2.0.0 prerelease line, so that the breaking changes released as 1.0.0-beta.25 show in the major version. This version is never published; the first release on the line is 2.0.0-beta.0.

## 1.0.0-beta.25

### Major Changes

- 3f01f61: Every failed `/api` response now has one body, `{ error: { code, status, reason, domain, message, localizedMessage?, fieldViolations?, metadata?, requestId } }`, following Google's AIP-193: `code` is the HTTP status, `status` one of a fixed set such as `NOT_FOUND`, and `reason` the stable, machine-readable cause clients branch on.

  - `@nocobase/app-server/router` exports `ApiError`, which a route throws to answer in that body, and `parseApiInput()`, which validates input against a zod schema inside Hono's `validator()` and answers `400 INVALID_ARGUMENT` naming every invalid field. The application renders anything a route does not: an unexpected error is an opaque `500 INTERNAL`, Hono's `HTTPException` and any error carrying a 4xx `status` keep it, and an unknown `/api` path is a JSON `404 ROUTE_NOT_FOUND` instead of the SPA page. Every `/api` response carries the request's id in `x-request-id`, reusing a safe id the caller sent, and the request log uses the same id. Repository routes report their errors in the new body, with the Repository error code as `reason` and `domain` `app`; a write refused by Policy carries its `path` and `details` in `metadata`.
  - `ApiClientError` (from `@nocobase/api-client`, re-exported by `@nocobase/app-client`) replaces `code` with `reason` and `domain`, read from the new body; `requestId` falls back to the body when the header is absent. Replace `error.code === 'X'` with `error.reason === 'X'`.
  - `AuthorizationDeniedError` carries `reason` `AUTHORIZATION_DENIED` and `domain` `authorization`, and its `getResponse()` answers the new body.
  - `auth.required()` answers an anonymous request with `401 UNAUTHENTICATED`, reason `AUTHENTICATION_REQUIRED`, and a credential Better Auth refuses with its status and Better Auth's code as `reason`, instead of `{ code: 'UNAUTHORIZED' }` and Better Auth's own body. Better Auth's own routes under `/api/auth/` are unchanged.
  - The authorization routes answer a denial with `403 PERMISSION_DENIED` and invalid settings input with `400 INVALID_ARGUMENT`, reason `INVALID_AUTHORIZATION_INPUT`, instead of `{ code: 'FORBIDDEN' }` and `{ code: 'INVALID_AUTHORIZATION_INPUT' }`.

### Minor Changes

- 299b35a: `ClientApplication` takes an optional `fetch`, which the API client under `apiClientToken` sends its requests through instead of the global one, so a test can point an application at a server it runs in process. `AppClientProviders` is what `AppClientRoot` mounts inside its `BrowserRouter` — the application context, the React providers and Refine — around its children, so a test can render a page in a started application under a router of its own. `AppClientRoot` renders the same tree as before. `resolveAppRuntime()` takes an optional `i18n` runtime in place of the one it builds from the application's and the plugins' locales, so a test runs the application on strict translations without loading every locale twice.

### Patch Changes

- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
  - @nocobase/api-client@1.0.0-beta.3
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.24

### Minor Changes

- 9291dbb: Pass `locales` the same way on the client and the server

  `defineClientPlugin`, `defineServerPlugin` and both sides' `defineAppRuntime` now accept the `locales/index.ts` module itself or a function importing it, typed as the new `LocalesContribution` from `@nocobase/i18n`, which also exports `resolveLocalesContribution` to turn either into the module. Previously the client took only the module and the server only a function, so a plugin wired the same file two different ways. The module is the recommended form on both sides: each language in it is already a separate dynamic import, so importing the map statically loads no translations early. Existing `locales: () => import('./locales/index.js')` declarations keep working unchanged. `@nocobase/app-server` exports `AppServerPluginLocales` for the widened type and keeps `AppServerPluginLocalesLoader` as a deprecated alias. The bundled plugins, the application templates' `server/runtime.ts` and plugins generated by `create-plugin` now import their server locales statically.

### Patch Changes

- Updated dependencies [9291dbb]
- Updated dependencies [9291dbb]
- Updated dependencies [ec4b764]
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.23

### Minor Changes

- db16945: Toasts go through a toaster that `@nocobase/app-client` defines and the application implements, so code that reports a result no longer depends on how toasts are rendered.

  - **App client.** `useToaster()` returns the application's `Toaster`. Its `show({ type, title, description, action, duration, id, onClose })` returns an id that `close(id)` takes, and `resolveToaster(app.services)` returns the same toaster outside React. The application registers the implementation under `toasterToken`; `@nocobase/app-client` registers none. Without one, nothing throws: each toast is logged to the console instead, an error toast as an error, and the first says how to register a toaster. Clicking a toast's action runs its `onClick` and leaves the toast open.
  - **Templates.** `client/lib/toaster.ts` forwards toasts to the Base UI `toast` manager that the mounted `Toaster` renders, and decides their presentation for the whole application: an error written as plain text is announced at once, while one with an action, or with an element for its title or description, keeps the default priority. `client/service-provider.ts` registers it in `register()`. The account menu, the language switcher and the Examples route overlay demo show their toasts through `useToaster()`.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `useToaster()` instead of `Toast.useToastManager()` from `@base-ui/react/toast`, and no longer choose a toast's priority. They need the `@nocobase/app-client` that exports it, and the application has to register a toaster: without one nothing throws, but their toasts only reach the console, and a Hub page whose only content is an error shows nothing. They no longer require a Base UI `Toast.Provider`.
  - **Skills.** The frontend references and each affected plugin's Skill describe `useToaster()`, and the `nocobase-app-upgrade` edge case "Notifications and the application toaster" replaces "Notifications and the Base UI toast".

  Upgrade an existing application with the `nocobase-app-upgrade` Skill, which brings `client/lib/toaster.ts` and its registration together with the new `@nocobase/app-client` and plugin ranges; follow the same steps when upgrading by hand. `pnpm nocobase plugin update` is not enough on its own: the plugins stay inside the application's `^1.0.0-beta` ranges, so it installs them, but it leaves `@nocobase/app-client` where it is, and their pages then fail to load for want of `useToaster`.

## 1.0.0-beta.22

### Major Changes

- 46ce11f: The client reads its runtime values only from the configuration the server renders into `index.html`. The router basename and `resolveAppUrl` take `app.basePath` from that block and throw when the page carries none, `defineAppRuntime` no longer accepts `basename`, and the block is read once per page. The server no longer writes `window` globals: `SpaConfig.runtime` and its `storagePrefix`, `storageType` and `shareToken` settings are removed. The public configuration gains `app.displayName` and `app.version` from the application's `package.json`, which the templates' sidebar footer now shows in place of the `__PORTAL_TEMPLATE_*` constants Vite used to define.

  The templates drop `@nocobase/app-portal-sdk`, `assetUrl`, every Vite `define` and `envPrefix`, and register a test setup that renders the configuration block. The `nocobase-app-upgrade` Skill's edge cases list the steps for an existing application.

### Patch Changes

- @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.21

### Patch Changes

- dbf5631: Replace the last references to command names the application command line no longer has. The Bubble reference page in each template now shows `pnpm nocobase db apply` instead of `pnpm migrate`, and comments in `@nocobase/create-app` and `@nocobase/app-client` no longer name the removed `client:inspect`.
- 757eedf: A page without `authz` no longer stops the application

  Since route `authz` became mandatory, one page that omitted it made route registration throw and the whole application failed to start. A missing `authz` is now resolved instead of rejected. A nested page inherits the effective `authz` of its nearest ancestor page, through groups and any number of levels, whether that is a resource check, `'skip'` or `'unrestricted'`; a child that declares its own value overrides it for its subtree. The first page on a path that omits it gets a default by surface: a protected App page (`auth: 'required'`) or a settings page becomes `'unrestricted'`, so it registers but only identities with unrestricted access, such as root, may open it or see it in a menu, while a `guest` or `optional` App page or a dev page becomes `'skip'`. Development builds log one warning per defaulted page naming its id, path and default; production logs nothing.

  `AppClientRouteAuthz` gains the `'unrestricted'` value, which a page may also declare explicitly for a root-only page. It is never offered as a page grant. Malformed `authz` values, the removed `access` field and `authz` on a group are still rejected.

- @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.20

### Minor Changes

- f6c3cd8: Let a configuration section declare validation and the fields the browser may read, and use it to hide sign-up when the server has disabled it.

  `defineAppConfig` in `@nocobase/app-server/config` now also takes an object, `{ defaults, validate, public }`, where `defaults` is an object or a function of the runtime; the function form keeps working unchanged. `validate` may be async and reports with `ctx.error(path, message, { fix })` and `ctx.warning(path, message)`. It runs when the application starts, where an error stops the start with every problem listed, on `AppConfig.reload()`, which refuses a configuration that breaks a rule and keeps the running one, and in `pnpm config:check`, which reports each problem with code `invalid`. `defineAppDatabaseConfig` now checks that `database.default` names a configured connection and that every connection sets a dialect. `checkConnections` moved from `@nocobase/app-cli` into `@nocobase/app-server/database`.

  `public` lists leaf fields, relative to the section, that are sent to the browser in a separate `public` block of the page's runtime configuration. The browser reads them with `config.public.get('<section>.<field>')` at the same path as on the server; `config.get` never returns them and, in development, throws when asked for one, and `config.public.get` warns with the published paths when asked for one that is not. Anything not listed is never sent, and an object, function or instance cannot be listed. `i18n.defaultLocale` is now always published this way; the client still falls back to `client.i18n.defaultLocale`. `pnpm config:check` lists the published values, and its `--json` result carries them under `public`.

  `@nocobase/app-plugin-authentication` adds `defineAuthConfig` for the `auth` section, which validates the `emailAndPassword` switches and publishes `emailAndPassword.enabled` and `emailAndPassword.disableSignUp`, and `useSignUpAvailable()` on the client. The templates declare `auth` with it, their `PasswordLoginForm` hides the sign-up link and `/register` redirects to `/login` while the server refuses sign-up. An existing application keeps working but must switch `server/config/auth.ts` to `defineAuthConfig({ defaults: { ... } })` for this to take effect; until then the plugin logs a warning at startup. Copy the updated `password-login-form.tsx` and `pages/auth/register.tsx` from the new template version to get the same behavior.

- c8ddd7d: Consolidate the authorization API. Resource types are either catalog types (`settings`, `composite`, `database.collection`), whose items and actions must be registered, or record types (`page`, `user`, `notification`, `hub.app`, `hub.host`), which declare type-level actions and judge each record; there are no `*` items. Business resources become composite resources, a built-in core mechanism: every Authorization has `authz.compositeResources` (which replaces `authz.business`) and reserves the `composite` resource type, so `businessPlugin()` is gone with no replacement and `resourceTypes.add({ type: 'composite' })` throws; `defineBusinessResource` is `defineCompositeResource`, every `Business*` type is `CompositeResource*` (`CompositeResource`, `CompositeResourceBuilder`, `CompositeResourceActionBuilder`, `CompositeResourceReference`, `CompositeResourceConditions`, `CompositeResourceApi`, `BindableCompositeResourcePermission` and so on) and the grant policy is `{ type: 'composite', scopes }`. Resource types carry no `title`: they are never displayed, and the library holds no translation keys. A composite composes exactly the grants its definition lists, on any type except another composite. A data scope no longer names a `collection`: it targets the one resource its grant actions address (`dataScopeTarget(action, key)`), whose type must declare `recordAccess: true` on `resourceTypes.add`, as `database.collection` does; `define` checks this when the type is registered, and `authz.compositeResources.validate()` and first use check types registered later. The library holds no display concepts. `@nocobase/app-plugin-authorization` provides `authz.ui`, also exposed to plugin setup contexts: `ui.sections.add` for the top-level sections `pages`, `business` and `administration` and one level of subsections (with `extend: true` for a subsection another plugin owns, as workflow owns `automation` and scheduler extends it), `ui.groups.add` for right-side groups, `ui.place(ref, { section, group? })`, and `ui.defaultSection(type, section)`. `pagesPlugin` registers the `pages.page` subsection, the only one the client fills, from its route tree. The client no longer remaps the `@nocobase/authorization` namespace. `authz.settings.add` no longer takes `section`; settings items and composites are placed with `authz.ui.place`, and unplaced ones land in their type's default section "Other". Startup validation runs after every provider has booted and reports unknown subsections and groups, placements of unregistered resources and unfit data scopes, throwing in development and logging a warning in production. A resource holds at most one default-access rule: the table is unique on `(resourceType, resourceId)` as well as `key`, and a second rule raises `DefaultAccessConflictError`, answered with 409. `authorizationToken` is the only service token: `permissionSetsToken` is gone, `authz.db` is now `authz.database`, settings items are registered with `authz.settings.add` and checked with semantic actions, and rule plugins build on `@nocobase/app-plugin-authorization/server/extension`. The client exposes `AuthorizationClient.snapshot/revision/invalidate/onInvalidated` and renamed management components. Every client page route must now declare `authz` (a check or `'skip'`); nothing is inferred from the route name. The authorization migrations and seeds were edited in place, including the new `key` column on default-access rules, so existing databases must be reset and reinstalled. A stored composite grant that no longer expands — an unknown action or data scope, an invalid scope value or policy — is skipped for that grant alone instead of failing every check of the identity: it permits nothing, a direct check of its action denies with `INVALID_GRANT`, and `createAuthorization({ onInvalidGrant })` is told once, which the application plugin logs; `authz.compositeResources.validateGrant` explains a stored grant, and the plugin's startup validation scans every stored Permission Set, throwing in development and warning in production. `authz.database.collections.add` treats a re-registration with the same actions as a no-op even when its title or description differ, keeping the first and reporting a startup warning through `collections.warnings()`; only different actions throw. `authz.resourceTypes.get(type).items.add(item)` remains the generic low-level item registration that `settings.add`, `database.collections.add` and `compositeResources.define` build on.
- 0231d46: Type-check the paths read through `config.public`. `config.public.get` and `has` now accept only paths declared in the new `PublicAppConfig` interface, and `get` returns that field's type, so a mistyped path or a wrong value type fails `typecheck` instead of reading `undefined` at runtime. A section's owner declares its public fields by augmenting the interface from `@nocobase/app-client`; `i18n.defaultLocale` is declared by the client itself, and `@nocobase/app-plugin-authentication` declares `auth.emailAndPassword.enabled` and `auth.emailAndPassword.disableSignUp`. `PublicConfigPath` and `PublicConfigValue` are exported for code that forwards such a path.

## 1.0.0-beta.19

### Minor Changes

- 64b3fdb: Send the application's language on every API request.

  The language an application is showing lives in the browser: `useLocale` changes it on the client i18n runtime and stores it under `nocobase.locale`. Nothing told the server, which resolves a request's locale from the session and then from `Accept-Language` — the language the browser was configured with, not the one the user picked. Server-side translation therefore answered in the wrong language, and kept answering in it after a reload: `@nocobase/app-plugin-workflow` and both notification plugins already translate their messages per request and were all affected.

  The core API client now resolves `Accept-Language` from the i18n runtime on each request. Resolving it per request rather than capturing it once means a language switch needs nothing invalidated; the next request already carries the new locale.

- 64b3fdb: Separate authorization services from application integration: the library provides decisions, permission-set and access-rule services, store contracts and handlers; the application plugin owns database adapters, migrations, identities and management UI.

  Add configurable root and default permission sets, protected-set metadata, transaction-bound service APIs, and integration with user management and Hub roles. Add database authorization for explicitly registered collections through Repository policies, plus a runnable example plugin.

  Provide a permission-set workspace with routed editing and user assignments, nested resource groups, field and record-scope controls, and a permission inspector. Localize management UI and request-specific resource labels. Application routes may declare signed-in access without a page grant.

  Migration ownership changes inline the existing table definitions in the application plugin. This changes the checksums of previously executed migrations; upgrade compatibility must be resolved before deploying to an existing database.

- 64b3fdb: Support settings navigation order across plugin contributions. Place the authorization inspector after rule management and align authorization page headings with other settings pages.

  Each rule plugin owns its shadcn primitives instead of importing them from the authorization management API.

- 64b3fdb: Support entry-level parent references for settings routes contributed by different plugins. Preserve route ownership and localization while resolving nested groups independently of plugin order.

  Split default access, sharing rules and restriction rules into application plugins that own management endpoints, stores, migrations and UI. Keep pure authorization rules and Store contracts in the authorization library and move permission-set management HTTP handlers to the application plugin. Update all application templates to explicitly compose the new plugins. The migration ownership change assumes a fresh installation.

- 64b3fdb: Remove Refine from client authorization checks. Use `AuthorizationClient.can({ resource, action })` instead of the removed two-argument signature, and import `useCan` from `@nocobase/app-plugin-authorization/client`. Migrate page guards, navigation, and notification visibility while preserving session isolation and realtime permission invalidation.

  Remove the Refine access-control configuration and legacy global authorization client accessors. Resolve the application-owned client through `useAuthorizationClient()` or `authorizationClientToken`. Settings actions now revoke stale access immediately; route checks no longer bypass the authorization page or translate Refine CRUD action names.

  Unify route authorization under `authz: 'skip' | { resource: { type, id }, action }`. Normalize default rules during registration and share them across page guards, navigation, permission discovery, and inspection. Remove the legacy `access` field and string resource adapter.

  Limit settings action checks to the actions each page uses, keep the permission-set action helper internal, and avoid rebuilding navigation twice when selecting a route.

### Patch Changes

- 64b3fdb: Return translation descriptors for authorization options and translate them on the client. Language changes update resource, action, group, scope and subject labels without reloading permission data or discarding edits. Rule plugins expose their resource titles in client locales.
- 64b3fdb: Integrate source-qualified database authorization and native relation policies with AI data services. Preserve explicit route group extensions, translated resource search, Hub ownership checks, API key cleanup, and protected permission-set assignments across user deletion. Update shared application guidance for the split authorization plugins.
- 64b3fdb: Support parent group contributions and sibling navigation ordering on App and Dev routes as well as Settings. Simplify route assembly with explicit node ownership and shared resolution context.
- @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.18

### Minor Changes

- d4ca00e: Expose useApiClient as a no-argument Hook for resolving the current application's API client and document it as the convenient React entry point. Existing useService(apiClientToken) calls remain supported.
- 26ac480: Add code-defined Cron scheduling with timezone support, transactional synchronization, and stable schedule identities. Applications and plugins register schedules with `SchedulerService.defineSchedule(definition)` and execution targets with `registerTarget()` during provider registration or boot.

  Route scheduled jobs and workers through the application's configured logical queue, with an adapter-neutral schedule store. Keep the upstream queue dependency unmodified and store queue and scheduler timestamps compatibly with their adapters while preserving absolute instants.

  Move queue storage migrations from Scheduler into the queue library, which resolves configured database connections and physical tables. Assemble these sources centrally in app-server for startup and CLI commands, rejecting overlapping active queue tables before execution. Support immutable target parameters, shared migration history and locks, upstream-compatible physical schemas, and read-only execution conditions that leave skipped migrations unapplied.

  Track idempotent occurrences through the target's final outcome, including asynchronous Workflow completion and recovery with stable run references. Target registration returns a completion-reporting handle scoped to that target; long-running executions can report completion without a fixed scheduler observation timeout.

  Provide an authorized, read-only schedule management page and API with paginated schedules, trigger counts, execution history, and separate schedule and execution statuses. Register `pnpm nocobase schedule sync` as a global CLI command and integrate it into all application templates.

  Include application examples for custom task targets and scheduled Workflows, and agent guidance for schedule definition, target selection, asynchronous execution, diagnostics, and recovery.

  Keep the database manifest CLI entry available before compilation so fresh workspace installs link the command required by package builds.

  Declare the OpenTelemetry dependencies referenced by the upstream queue declarations so consumers can typecheck published Server APIs without enabling tracing or skipping library checks.

### Patch Changes

- @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.17

### Patch Changes

- 028dd7c: Use host-provided peers for shared database types, authorization errors, service tokens, cache registries, and repository filter metadata. Declare their production providers in all application templates so deployments with automatic peer installation disabled retain the required runtime packages. Document the provider contract for generated plugins.

  Existing applications upgrading these packages must add compatible versions of their required shared peers to production dependencies: @nocobase/db, @nocobase/service-provider, @nocobase/repository-input, @nocobase/authorization, @nocobase/caching, @nocobase/i18n, and @nocobase/queue for the standard server stack, plus @nocobase/ai-employee when using its plugin. Update the lockfile and verify the production install; peer declarations do not remove incompatible historical versions automatically.

- Updated dependencies [028dd7c]
  - @nocobase/api-client@0.1.0-beta.2

## 1.0.0-beta.16

### Minor Changes

- 1a85a86: Add route breadcrumbs, nested child pages, and reusable page headers to the client and application templates.

### Patch Changes

- @nocobase/i18n@1.0.0-beta.4

## 1.0.0-beta.15

### Patch Changes

- c01baf6: Resolve application namespace aliases in React translations, synchronize the document language at startup and on changes, and inject the configured default language into served HTML. Allow client-only language selections with an English server fallback and an informational toast, and standardize documented locale checks on `pnpm nocobase app i18n:check`.
- Updated dependencies [c01baf6]
  - @nocobase/i18n@1.0.0-beta.4

## 1.0.0-beta.14

### Minor Changes

- f17f3a6: Support TypeScript authentication options in application templates and use the native authentication client. Keep authentication plugins and callbacks in editable server and client configuration, with YAML as the default format for deployment settings.

  Runtime assembly now prepares complete configuration before application creation. Module configuration factories use defineAppConfig and defaultAppConfigs, receive the runtime once, and retain their defaults when environment configuration reloads.

### Patch Changes

- f17f3a6: Provide editable TypeScript defaults for application modules, assembled by the runtime before services start. Module factories receive the runtime with application paths and plugin metadata; deployment files and environment variables override defaults, and configuration reload preserves code defaults.

  Keep deployment settings in YAML examples and reserve explicit environment overrides for secrets and startup integration. Simplify application configuration loading, merging and reload subscriptions.

  Align client configuration assembly with the server: runtime merges application TypeScript defaults beneath public configuration before services start. Client inspection reports the application configuration entry.

- Updated dependencies [c960d07]
  - @nocobase/api-client@0.1.0-beta.1

## 1.0.0-beta.13

### Minor Changes

- a009e2d: Derive the languages an application offers from its own locale files, and configure the default language in one place.

  `i18n.defaultLocale` in `config.yml` now names the language the application starts in, for the browser and the server alike. The `i18n.locales` setting and its `APP_LOCALES` environment variable are removed, along with `client.app.defaultLocale`: an application offers whichever languages its own `client/locales/index.ts` and `server/locales/index.ts` declare loaders for, so adding a language means adding its file rather than editing a second list. A plugin's locale file supplies translations for those languages and no longer adds one, which keeps an installed plugin from putting an unexpected language in the picker.

  The browser resolves its startup language as the visitor's stored choice, then `i18n.defaultLocale`, then `en-US`. `navigator.language` is no longer consulted. Switching language in the interface remains a user-level choice and does not change the configured default.

  An untranslated key now falls back through `i18n.defaultLocale` and then `en-US`, rather than through the default alone. An application that defaults to Chinese and adds Spanish leaves its plugins translated in neither, and English is the language they are most likely to ship; the fallback languages are loaded alongside the one in use so the fallback has resources to read. `pnpm nocobase app i18n:check` reports a language declared in `client/locales/` but not `server/locales/`, or the reverse — the case where the interface offers a language the server then rejects.

  `LocaleResource` and `PartialLocaleResource` now accept an `overrides` block at the top level. The shape is derived from the source locale, which never declares that key, so annotating a locale file with it and adding the block documented for rewording a plugin's copy was a compile error — the documented example did not compile.

  To migrate, replace `i18n.locales` and `client.app.defaultLocale` with `i18n.defaultLocale`, and make sure every language the application offers has a file in its own `client/locales/` and `server/locales/`.

### Patch Changes

- Updated dependencies [a009e2d]
  - @nocobase/i18n@1.0.0-beta.3

## 1.0.0-beta.12

### Minor Changes

- c3e02bf: Support client.app.defaultLocale, defaultColorScheme, and defaultTheme configuration while preserving saved user preferences and ignoring unsupported defaults.
- 1d042c0: Support recursive page routes and navigation groups across App, Settings, and Dev. Render application menus from route navigation instead of Refine resources, preserve parent access checks, and migrate template and example navigation. Refine resources remain available for CRUD integration.

## 1.0.0-beta.11

### Patch Changes

- 9536bf5: Reach the API client through `@nocobase/app-client` instead of importing `@nocobase/api-client` directly from the example plugin's client code. The plugin value-imported `ApiClientError` and `buildFindManyOptions` from a package it declares only as a `devDependency`, which resolved solely because pnpm happened to hoist that package for another consumer. `ApiClientError` is also compared with `instanceof`, so a second copy would make the check silently return false and leave `error.code` undefined under code that looks correct. Re-export `buildFindManyOptions` alongside the existing `ApiClientError` so the plugin resolves both through the single copy the application already provides.

## 1.0.0-beta.10

### Major Changes

- 90a4903: Extract the shared realtime wire protocol and browser WebSocket client into `@nocobase/realtime`. Replace the session-specific client reconnect method with a transport-level `reconnect()` operation, and make the application client and server consume the shared package.
- 90a4903: Replace the composite application transport with application-owned `ApiClient` and `RealtimeClient` services. Client plugins, examples, and application templates now use object-style HTTP request options through the shared API client, while realtime subscriptions resolve their dedicated WebSocket client.

### Patch Changes

- 90a4903: Preserve configured API and realtime endpoints after splitting the client services. Integrate file inventory and the plugin-owned inbox with the shared API and realtime clients, including reconnection refresh and isolated event listeners.

  Allow the Oracle driver install script in both templates’ standalone deployment workspace settings.

  Resolve SQLite auto-incrementing bigint metadata correctly, narrow Oracle LOB values before reading their type, preserve legacy file timestamps, and rebuild the AI registry against the current API client.

- 90a4903: Support asynchronous iteration of remote Repository `findMany` queries over framed NDJSON while preserving array consumption through `await`.
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
  - @nocobase/realtime@0.0.2-beta.0
  - @nocobase/api-client@0.1.0-beta.0

## 1.0.0-beta.9

### Minor Changes

- cee3251: Add authenticated realtime subscriptions, refresh their identity after authentication changes, and invalidate in-app notification state through user-scoped events.

### Patch Changes

- 43d5bf0: Publish the application-owned AI Employee frontend Registry with its chat components. Plugin-owned development showcases now live under `client/dev`, outside the materialized Registry item, and are excluded from production application builds. The Registry uses the application-scoped `@nocobase/app-client` transport for JSON, upload, and streaming requests instead of the deprecated Portal SDK client. The Default and Hub templates scan plugin Registry source for Tailwind utilities, so materialized components retain their intended responsive layout and sizing.
- 813da59: Declare browser-only packages as devDependencies rather than dependencies, and make `react-i18next` an optional peer of `@nocobase/i18n` provided by `@nocobase/app-client`. Client code is bundled by the consuming application, so these entries did nothing for the bundle while `dist/package.json` pulled every one of them into the server deployment to be installed and never required.
- Updated dependencies [813da59]
  - @nocobase/i18n@1.0.0-beta.2

## 1.0.0-beta.8

### Major Changes

- 66dba5d: Pass the complete client plugin composition to `defineAppRuntime()`.

  The runtime now resolves plugin route component overrides from the same `AppClientPlugins` object as every other plugin contribution, while application route overrides remain a separate declaration.

  The Client Application now validates the auth provider and guest login route required by authenticated routes internally, keeping those details out of application composition roots.

## 1.0.0-beta.7

### Patch Changes

- 68a4e26: Support FormData requests in the v3 App client without overriding the browser's multipart boundary, and preserve actionable messages from plain-text and nested error responses.

  Remove the File plugin's Portal SDK dependency and v2 authentication behavior. `createFilesClient()` now requires the owning application's v3 `AppClient`, accepts endpoints relative to the application `/api` root, and relies exclusively on Cookie authentication.

## 1.0.0-beta.6

### Major Changes

- 174eab5: Consolidate the browser packages into `@nocobase/app-client`.

  `@nocobase/app-sdk` is gone; its API client now lives in `@nocobase/app-client` and is imported from there. `@nocobase/app-portal-sdk` is deprecated and keeps only what still has consumers: `NocoBaseClient` and the runtime configuration it reads, which exist to reach a v2 NocoBase server, and the route surface containers under `/routing`. Its ACL, auth, data, extension, i18n, and system-settings modules are removed, as is the route tree that `/routing` used to export alongside the surfaces.

  `@nocobase/app-client` gains `resolveAppBase()`, which reports the path the application is mounted at.

  Four plugins built their API client at import time instead of resolving it from the application's service container, so they could not see `api.baseURL` from the application configuration. They now resolve it, which means an application that configures a base URL gets one client rather than two that disagree.

  The injected browser global `NOCOBASE_PORTAL_BASE` is renamed to `APP_BASE_PATH`. Its value has always been the `APP_BASE_PATH` environment variable, and the old name grouped it with the settings that address a v2 NocoBase server. Those keep their names. A client and the server that serves it must be upgraded together.

  `@nocobase/app-plugin-data-provider` is removed. It forwarded the Portal data provider, and applications built on the current client runtime do not use it.

  The Hub template is rebuilt from the default template and now runs the same client and server stack as every other v3 application. Its `/api/apps` endpoint and its v2 API proxy are gone, so a hub's `.env` no longer configures them.

  The Portal SDK's template compatibility check is removed with the rest: it had been disabled behind a constant, and its install script cost every generated project a `pnpm-workspace.yaml` `allowBuilds` entry it did not need. `createPortalViteConfig` no longer takes the plugin that injected it.

### Minor Changes

- ab7b341: Add `defineDevRoutes()`, for pages that exist only while developing an application.

  It takes the same shape as `defineSettingsRoutes()` — pages, one level of groups, `navigation` and `access` — and mounts under `/dev` instead of `/settings`. The two are separate path spaces, so the same relative path may appear in both and resolve to `/settings/orders` and `/dev/orders`.

  What makes it different is that nothing it declares reaches a production bundle. The guard lives inside `defineDevRoutes()` rather than at each call site, so a plugin author calls it unconditionally the way they call `defineSettingsRoutes()` and cannot forget it. A production build replaces `import.meta.env.PROD` with `true`, which makes the argument unreachable and lets the bundler drop the page components behind it, along with any module only those pages import. The templates guard their `/dev` route and the dev entry in the header the same way, so a production build carries no dev route, no dev layout chunk, and no dev entry point.

  This draws its boundary at the build output, not at runtime permissions. A page that has to exist in production but be restricted by role is still a Settings Route with `access`, enforced by the server.

  Both templates' headers offer a dev entry beside the settings gear, visible only during development. A surface withdraws its own entry: the settings centre shows the dev entry but not the gear, the dev tools show the gear but not the dev entry, and the application shell shows both.

  Both templates gain a `client/layouts/` directory. The settings centre's chrome — the navigation rail, group disclosures, the mobile page select, and the per-page access filtering — is now one `SurfaceLayout` that the settings centre and the dev tools each render with their own copy, rather than a second copy of the same layout. The Hub template's settings navigation picks up the translation the default template already had.

  `client:inspect` reports the resolved dev routes and accepts `--type dev-routes`.

### Patch Changes

- Updated dependencies [174eab5]
  - @nocobase/i18n@1.0.0-beta.1

## 1.0.0-beta.5

### Minor Changes

- fb1a752: Introduce the stateful ClientApplication with application-scoped services, ServiceProvider lifecycle management, static Client contributions, read-only runtime configuration, React Providers, and application-owned startup and shutdown boundaries. Keep the React DOM root in the Browser host, which renders `AppClientRoot` after application startup.

  Remove the Client bootstrap and lazy contribution-loader contracts. Rename the React tree contribution to `reactProviders` and add the cross-runtime `serviceProviders` contribution.

### Patch Changes

- fb1a752: Transport public Client configuration through a versioned, safely escaped JSON data block in SPA HTML and read it automatically during Client runtime resolution.

  Apply the same HTML transformation to production static responses and development Vite proxy responses, and document the public `config.yml` Client section in the default template.

- Updated dependencies [fb1a752]
  - @nocobase/service-provider@0.0.2-beta.1
  - @nocobase/app-sdk@0.0.1-beta.0
  - @nocobase/app-i18n@0.0.2-beta.0

## 1.0.0-beta.4

### Minor Changes

- Add the shared Client Runtime definition and resolution API for composing application and plugin contributions before rendering.

- 7cdffbd: Replace separate API and root route arrays with one ordered `routes` contribution array. Route factories now receive the Application, create and return their own Hono router, and are mounted automatically at `/api` or the application root according to their definition.

  Standardize plugin server modules around `providers/index.ts` and `routes/index.ts` collection entries, `services/` domain implementations, and a stable `tokens.ts` public contract.

  Generated plugins now declare conventional database and queue contribution directories by default. Missing optional directories are ignored until executable migrations, seeds, or jobs are added.

  Generated plugins now include an App-facing starter Agent Skill under the package's `skills/` directory. Plugin registration and skill synchronization copy these package-owned Skills into registered applications' `.agents/skills/` directories.

  Unify Client page contributions behind one `routes` loader. Plugins now use `defineAppRoutes()` and `defineSettingsRoutes()` to add child Routes to the application's two built-in Client Routes, mirroring how Server plugins use `defineRootRoutes()` and `defineApiRoutes()` with the built-in Hono routers.

### Patch Changes

- b049266: Add language switching on top of `@nocobase/app-i18n`. Applications and plugins declare their locales the same way on both sides, the browser loads only the language it is showing, and the chosen one is kept in storage and mirrored to the server session.
- Updated dependencies [b049266]
- Updated dependencies [b049266]
  - @nocobase/app-i18n@0.0.2-beta.0
  - @nocobase/app-sdk@0.0.1-beta.0

## 1.0.0-beta.3

### Patch Changes

- Allow `AppClientPluginFactory` to omit its generic argument when a plugin
  does not accept Client options, matching the existing
  `defineClientPlugin<TOptions = void>` default.

### Minor Changes

- 062f5b1: Add `settings` to `defineClientPlugin`, a fourth contribution type alongside `bootstrap`, `routes`, and `providers`. A plugin points it at a module that default-exports an array of setting definitions, or a function of the plugin options returning one, and each entry becomes a page in the application's settings centre.

  An entry is either a page — `id`, `title`, an optional `icon` and `access` rule, and a `pageLoader` — or a group that carries an icon and title once for a set of pages. Ids are single URL segments and nesting comes from the tree, so a page under a group is served at `/settings/<group>/<page>`, and a plugin contributing one page declares it without a group and gets `/settings/<id>`. Groups nest one level. Settings and routes share one path space, so a route and a page that would mount at the same address fail resolution with both identities named.

  The default template renders the settings centre, reusing the application shell's chrome — brand, sidebar collapse, theme, and user menu — with `Back to app` where the workspace label sits and no gear pointing at itself. The left rail collapses by group the way the product sidebar does. A page whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either, and a group whose pages are all denied disappears with them. A setting whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either. Authorization's four administration pages now arrive this way, at the URLs they already had, and no longer appear in the product sidebar.

  `client:inspect` gains `--type settings`, and `pnpm plugin:create` scaffolds a `client/settings.ts` entry.

- c8f38c8: Register client plugins explicitly in the application's `client/plugins.ts` instead of discovering them from `nocobase.plugins` through a Vite virtual module.

  Each plugin now ships a `client/plugin.ts` descriptor, exported as `./client/plugin`, that declares its bootstrap, routes, providers, and route component overrides. An application composes them with `defineClientPlugins([...])`, where array order is bootstrap order and a plugin is enabled by being present. The entry is real, type-checked application source: it can be read, diffed, and edited, and Vite reloads it like any other module.

  Plugins can also accept options. `defineClientPlugin` takes an options type that reaches the bootstrap context, the routes and providers factories, and the route component overrides, so an application can pass a custom login page or a notification label at registration.

  `@nocobase/app-plugin-registry-example` only drops its now-unread `nocobase.plugin.client` manifest field; it contributes no client extensions.

## 1.0.0-beta.2

### Patch Changes

- 0465323: Introduce the plugin-based authorization core and permission management UI. Replace the previous authorization API with composable core, database, permission-set, default-access, sharing-rule, restriction-rule, and page plugins; add route access metadata to the application client; publish and enable the authorization app plugin in the default template; and correct the Hub documentation to use the v3 Portal SDK package name.

## 1.0.0-beta.1

### Major Changes

- 509d812: Localize the shadcn UI components used by applications, plugins, and registries so they can customize their presentation independently. Remove the `@nocobase/app-client/ui` entry point and migrate its consumers to package-local components.

## 0.0.1-beta.0

### Patch Changes

- da1b1b0: 首次发布。
- Updated dependencies [da1b1b0]
  - @nocobase/app-sdk@0.0.1-beta.0
