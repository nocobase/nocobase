# @nocobase/app-skills

## 3.0.0-beta.9

### Patch Changes

- 0e2d7ef: The Default template preinstalls the passkey plugin without registering it: System settings › Authentication offers Passkey with the command that registers the plugin. A button of the sign-in page can bring its own text in place of "Continue with …". The upgrade guide says what an existing application changes, and what replaces the former guide pages.
- 42e0f18: Mirror the application shell in right-to-left languages such as Persian and Arabic. The sidebar, its collapse button and the phone's navigation drawer sit on the right, the Agent panel docks or floats on the left, and borders, arrows, swipes and the panel's resize handle follow. Left-to-right languages look and behave as before.

## 3.0.0-beta.8

### Patch Changes

- 6829b25: Support quality and performance fixtures on isolated PostgreSQL databases and populate performance page parameters.

## 3.0.0-beta.7

### Patch Changes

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

- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
- 0b6afc3: The Default template lists two-factor authentication, turned off, among its authenticators, and its sign-in page shows the second step. The upgrade guide says what an existing application changes.
- 95224fb: The upgrade guide for authenticators says to eject the Authentication settings page again and how a sign-in page of your own hides its password form while password sign-in is off.

## 3.0.0-beta.6

### Patch Changes

- ae210cd: Size dialog footer actions the same when they are grouped in a layout element

  The shared footer rule matched only direct children, so buttons grouped in a `div` beside a hint kept the ordinary button height. Actions of the default and large sizes inside such a group now get the footer height too, while small and icon buttons keep theirs, and a long hint wraps before the action labels do. The model price dialog and the steps for adding a runner now use the standard footer. An existing application owns its copy of `client/styles.css` and receives the rule when it upgrades its template.

- 4030cd7: Refine the sidebar back header spacing and font size so titles such as Personal settings fit without truncation, and track an area-level return stack across alternate sidebars while preserving the return target across page reloads. The application development Skill describes the new Back behavior.

## 3.0.0-beta.5

### Patch Changes

- 2632174: Add runtime external CLI access configuration under **System settings › AI › CLI** (`/settings/cli`), allowing administrators to enable or disable external CLI access (off by default), enforce read-only mode, customize the active CLI command name and display name without rebuilding the tarball, and control open modules while keeping hosted runtimes, online agents, and MCP unaffected. Running `<command> update` follows a renamed command even at the same version and keeps people signed in.
- ac0b4d7: Allow migrations to seed secret configuration values with the application keys in the migration transaction.
- b2b91d4: Give the right-side drawers of system settings one width and title size, lay out a member's departments in two lines each, and align a scheduled run's timeline with the drawer's content.

## 3.0.0-beta.4

### Patch Changes

- f04a12b: Add, edit, test, enable and delete authenticators through `/api/authentication/settings/authenticators`, and turn username sign-in, command line sign-in and API keys on or off, change or restore them from their rows on the Authentication settings page. The page shows which configuration turns each sign-in method on, and tells a method that is off or could not be used from one that is not configured. A change that could cut people off from their accounts asks first, and an authenticator something else uses is not deleted. The sign-in page shows enabled authenticators without code changes through `useAuthenticatorSignInButtons()` and `useAuthenticatorSignInMethods()`, and authenticator types can add panels to the account security page. An authenticator can also manage which accounts it links to people. To adopt the hooks in an existing application, follow the authenticators section of the `nocobase-app-upgrade` Skill.
- 6133368: Give the header more room on a phone. In the application template, the inbox and More buttons lose their border and ground until opened, their count sits on the icon, the account avatar is smaller and the page path keeps a gap to the buttons. The Demo Mode button shows a short text, such as “Demo”, below 640px and keeps its full accessible name. Wider screens are unchanged.
- 41becc5: Scaffold Client and Server locale resources for Korean and Russian as well, so that a new plugin starts with all twelve supported languages, and describe the twelve languages in the plugin development guidance.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 237a2e0: Offer Japanese in the default application template: the shell, System settings, personal settings, the sign-in and device pages, the homepage and the Database page are translated, and the language picker lists it. An application upgrading the template adds the `ja-JP.ts` files and their two loader entries; its own copy needs no Japanese and falls back to the default language. The upgrade Skill describes the merge.
- 41becc5: Translate the Roles & permissions, API keys and Notifications pages in full into all twelve languages, including the inbox, browser push and channel setup, and revise the Japanese, Korean and Russian wording. The dialog for rotating a personal key now says that its lifetime starts over and may be shorter, and the hint of the bulk permission buttons says that sensitive and app-managed operations are left as they are. Delivery errors and the reasons in Permission check are shown in the reader's language. The reason a stored grant no longer applies is translated too: the core adds `explainGrant` and a `problem` with a code and the names involved, next to the unchanged English text. So is the reason a stored write grant no longer applies, such as a field that cannot be written: `writePolicyProblems` in `@nocobase/db` returns the same kind of `problem` beside each `message`. The role editor's hint now says that permission changes take effect after saving, and the browser push summary no longer counts a paused device as one that is on. Reminders about idle and expiring API keys now arrive in the recipient's own language. The breadcrumbs of the data rule pages now match the names of their tabs. The plugin development Skill gains a translation guide with a glossary and tone rules for each language.

  Approvals and its task center are translated in full into all twelve languages too, now including Korean and Russian: every page, dialog, error and validation message, the default notification templates, and the sample shown in their preview. A shortened list of people now counts only those it leaves out: "A, B and 2 more" for four people, not "and 4 more". The summary fields of an approval flow name their type exactly as Form fields does, the preview of a notification template shows its sample words in the template's language, and filters and summary cards no longer cut off longer wording.

- 41becc5: Translate Agents, runtimes, model services, skills, usage, MCP access and the chat in full into all twelve languages, and rewrite the Japanese, Korean and Russian wording, which was partly literal or wrong. Known refusals, such as an agent that already exists or a model that is no longer available, are explained in the interface language instead of the server's English. The translation guide adds the terms for a coding tool, reasoning effort and quota. Filters, search hints and the usage selectors are as wide as their text needs, and the hint in Add agent says that the model service will be saved, not that it already was. When a model service cannot be reached or a model does not answer, the reason, such as a refused key, a timeout or a reply that could not be read, is given in the interface language too, and a refusal that has no translation yet shows a general message instead of English. Importing a skill tells an archive that unpacks to more than the size limit, or is itself over the upload limit, from one that cannot be read, and a damaged archive is refused instead of answering an internal error. The switch of a model service says enabled and disabled as the rest of the page does, and a column of per-tool limits has room for “no limit” in every language. The French hint of an empty required field in user and role forms now reads like the other hints.
- 41becc5: Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
- d554b12: Move Back into the sidebar's top header with the workspace or settings title and a compact home brand mark on expanded desktop, giving primary action buttons and the borderless subtle-fill settings search full width below the header, with a bottom border that appears only while the sidebar menu scrolls. On phones, the `/settings` and `/me` directory pages likewise place the Back arrow to the left of the page title, giving the settings search full width without an extra divider and removing the separate Back row on Personal settings. Personal settings now displays the user's email beneath their name instead of repeating the area title.

## 3.0.0-beta.3

### Patch Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

- c02c9e3: Departments now uses the standard line tabs of the other System settings pages, keeps keyboard focus on the selected tab after switching with the keyboard, and keeps standard control heights and text size on phones, in both the default and the compact theme, instead of enlarged buttons, inputs, filters, pagers and tree rows; the department tree's expand buttons and the remove buttons on chosen departments and people are now at least 24 px in every theme. The frontend rules now say that narrow screens change the layout, not control sizes, and that module tabs use the standard line tabs.
- e15894b: Let a plugin list exported entries it has deprecated in `nocobase.deprecatedEntries`. The plugins page and `plugin inspect` no longer report such an entry as missing, `plugin register` no longer writes it, and applications that still register it keep working. The Scheduled jobs plugin declares its `./cli` entry deprecated, so new applications no longer see it reported as only partly enabled.
- 3323f60: Enable server plugins to inspect and render DOCX templates with built-in and custom formatters and use the service for example invoices.
- 9a19ca2: Add opt-in quality and performance data with local isolation checks and machine-readable manifests to the Default template.
- 56ae1fd: Preinstall Mail without enabling it by default in new applications: `@nocobase/app-plugin-mail` now declares the `preinstall-only` policy and carries its configuration field metadata directly in `mailConfig`, while `@nocobase/app-template-default` moves it to `devDependencies` and leaves it unregistered until enabled on demand with `pnpm nocobase plugin register mail`. Shared outbound mailers (`mailers`) for password reset, user invitations and email notification channels remain unaffected.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- 3892ceb: A route group without a path of its own no longer matches its parent's address on its own, so a heading group in a page's sidebar no longer leaves the page blank. Routes can declare `defaultChild` to open one of their pages in place of their own address, replacing it so Back skips it; start-up rejects a target that is not a descendant page with a static path. Opening the approval center at `/approvals` now shows Waiting for me at `/approvals/pending` instead of an empty page.
- ff6111f: Show Back and the primary action of a route's own sidebar on one row, and let that primary action run something in place, such as opening a composer, with `sidebar.primaryAction.useAction`. An application that edited its sidebar controls takes the template's `client/layouts/components/route-sidebar-controls.tsx` and `client/layouts/app-layout.tsx` to show such actions.
- 42ef7bf: The System settings sidebar, its phone drawer and the phone's System settings home now show Back, as an arrow button with a tooltip, and the settings search on one row, leaving the menu more room. Personal settings and modules with a sidebar of their own keep Back on its own row.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- ae95a11: Document `auth.authenticators` in the development Skills and add an upgrade guide for `config/auth.ts` to the upgrade Skill.
- c3c9b2a: Fix Oracle comparisons, SQL Server foreign keys, PostgreSQL backup errors, installer checks, shared package scaffolding and authorization plugin peer dependencies.
- 9015f4c: Import the isolated test data (`APP_TEST_DATA`) into an application with plugins that write their own records while they start, such as the ones that install agent Skills. The check for other records now covers the accounts, their permission sets and the tables the dataset fills. The application's own tests pass with Knowledge base, Mailboxes or Approvals enabled.
- 94f1c88: Move `@nocobase/app-plugin-department` onto the NocoBase 3 version line, from `0.1.0-beta.0` to `3.0.0-beta.1`, like every other package. New plugins created with `@nocobase/create-plugin` start at `3.0.0-beta.0` instead of `0.0.1`.

## 3.0.0-beta.2

### Patch Changes

- 98d78bc: API key rules now live in the application configuration as `apiKeys.allowSameAsMe`, `apiKeys.personalMaxDays`, `apiKeys.personalDefaultDays` and `apiKeys.idleDisableDays`. System settings › API keys › Key rules saves them to the configuration store over `config.yml`, shows where each rule comes from, restores a `config.yml` value, refuses a stale save and becomes read-only without a store; `API_KEYS_*` environment variables and `config.locked` fix them for a deployment, and `pnpm nocobase config` manages them. In the configuration `0` means no limit or off. `PATCH /api/apiKeys/rules` replaces `PUT` and takes the configuration revision and only the rules that change. Rules saved in `apiKeyRules` move into the store on upgrade, and `apiKeys.maxScopedKeyDays` is read as the former name of `personalMaxDays`. `@nocobase/app-plugin-config` adds `seedConfigStoreEntries` for migrations that move a plugin's settings into the store, and a `@nocobase/app-plugin-config/server/migration` entry that loads its migration helpers without the rest of the plugin, and the Default template registers the `apiKeys` section.
- 035e411: Clarify when to obtain Approvals Pro, how to handle unavailable approval plugins and how to preserve approval registrations across edition changes.
- 5964de1: Set a global audit retention period through configuration, the environment or the runtime store. File destinations inherit it at startup unless they specify their own period.
- 2ffe2ab: List System settings permissions in one flat table that follows the settings menu's order, showing the submenu or module above a page as a short path such as `AI › Providers`, searchable by it, and following an application's `systemSettingsMenu` through the new `settingsMenu` field of the page catalog. A submenu a plugin declares at the root with `kind: 'submenu'` is listed with its pages, and an agent's custom actions list System settings in the same order and under the same paths, placed by the new `useSettingsMenuSlots` hook from the settings menu and each action's new `pages` field in `GET /api/agents/actions`, so a member who may not grant a settings page still sees its actions under that page. Operations in every permission editor now wrap by their own width instead of a fixed four-column grid, risk and status tags no longer break inside, the Enter page column keeps its title on one line, and the role list gives the role name its own line.
- 9f3a395: Create versioned approval forms, route requests to reviewers in sequence or in parallel, and track progress in the approval center. Reviewers receive notifications when a request needs their attention.
- 5178479: Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
- 482bff9: Compose the header's right-hand buttons and the account menu from plain JSON configuration. `@nocobase/app-client` adds `visibility: 'default' | 'optional'` to header actions and user menu items, `routeId` to user menu items (validated at runtime setup, dropped when the page is excluded), the `headerAction`, `userMenuItem`, `userMenuGroup` and `hideItems` primitives, and the `resolveHeaderActionsMenu` and `resolveUserMenu` resolvers (also exported at `@nocobase/app-client/menu`). The Default template adds `client/config/header-menu.ts` (`headerActionsMenu`, `userMenu`, both `undefined` by default so nothing changes) and `client/user-menu.ts` for application-owned account menu entries, names its built-in entries (`systemSettings`; `personalSettings`, `language`, `theme`, `signOut`), draws header dividers only between shown buttons and never inside the phone's More popover, hides account menu groups and dividers left empty by entries that render nothing, and mounts an entry's overlay only while the composed menu holds it.
- 29f5d2e: Enable the Community department directory by default in new applications, with department and member management, job titles, and a concise Edit action in the department tree.
- dacd417: Mark `@nocobase/app-plugin-organization` as `deprecated` (`nocobase.pluginPolicy: "deprecated"`) in its package manifest, README, and Agent Skill, update application development and upgrade Skills to recommend `@nocobase/app-plugin-department` for new applications, and add a Department replacement hint when `nocobase plugin register` rejects first-time registration of `@nocobase/app-plugin-organization` or `@nocobase/app-plugin-organization-pro`.
- 1a35167: Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
- ccb5801: Turn Mail into a workspace with its own sidebar. Inside `/mail` the application's sidebar now draws the Mail navigation (Back, Compose, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, each account's own folders and the labels, kept as icons with tooltips when the sidebar is collapsed and closing the phone drawer after a pick), with unread inbox mail counted in red and Team mailboxes, Mail settings and Mail administration in its footer for the people allowed to open them; the workspace shows only the message list and the conversation. Under All accounts, Archive, Spam and Trash now list those folders of every account. My mailboxes moves out of personal settings to Mail settings at `/mail/accounts`, which carries a red count while an account must be reconnected and offers Use now on each template to write a message from it; `/me/mail` redirects there keeping its query and hash, also reporting an older link's `status=success&accountId=…`, and `mail.oauthReturnUrl` now defaults to `/mail/accounts`. A person who may only read Team mailboxes opens Mail on Team mailboxes. The Mail navigation, its counts and the composer are shared across the Mail pages by a React provider that loads once a Mail page opens, keeps the composer open when the phone drawer closes or the person moves between Mail pages, follows changes made in other windows, and sends no request outside them; the Mail page's `templateVariables` reach that composer. A new header button opens Mail with the unread count; `mail({ headerAction: false })` leaves it out, and `workspaceRoutes: false` leaves out the workspace, the redirect and the button while Mail administration stays. `MailWorkspaceView` and the exported pages keep their own navigation when embedded elsewhere, and the `reload` a workspace action receives now reloads the accounts too. `MailComposerRequest` gains an optional `template`, and `MailTemplateManager` an optional `onUse`. Navigation and header badges accept a new `danger` tone, drawn in red, for something that stops working until the viewer acts. The Default template's configuration example and the Mail example's README describe the new places.
- 3dac135: Require --allow-deprecated to register a deprecated plugin for the first time and suggest a supported replacement.
- 59fc924: Let a route sidebar draw its own content from data with `sidebar.contentLoader`. `@nocobase/app-client` adds the optional `contentLoader` to `route.sidebar`, a lazy loader shaped like `componentLoader` and validated at runtime setup, with the `AppClientRouteSidebarContentProps` and `AppClientRouteSidebarContentLoader` types. The Default template renders the loaded component in place of the menu of the route's children, only once the viewer enters the route and without remounting it across its pages, passing whether the desktop sidebar is collapsed and a callback that closes the phone drawer, showing a Retry when it fails to load, while Back, the primary action, the footer shortcuts and the sidebar footer stay; the footer shortcuts now also follow the entry a page selects with `useNavigationSelection`. The Routes example adds a document library whose sidebar shows a folder tree and labels from its data.
- e95ecfd: Give a business module its own left sidebar by declaring `sidebar` on its root route in `defineAppRoutes()`. `@nocobase/app-client` adds the `sidebar` route property (`true` or `{ primaryAction, footerItems, backLabel }`, with `routeId` qualified like header actions and validated at runtime setup; rejected on settings routes and inside another sidebar), the `SidebarMenusConfig` type, `useNavigationSelection` for a detail page to name the menu entry to highlight, and `useRouteSidebarActive` for a page to know whether the shell shows its module's sidebar. Inside such a route the Default template swaps the main menu for the route's permission-filtered subtree with Back, the primary action and the footer shortcuts, keeps the route as a single entry in the main menu, remembers the page Back returns to across route sidebars and settings, and adds `sidebarMenus` to `client/config/app-menu.ts` to arrange a route sidebar with the `appMenu` primitives or turn it off. The Routes example adds a request desk that shows the route sidebar in use.
- 5a91d3f: Shorten the Appearance settings page name from Interface and appearance to Appearance across English and remaining locales in the menu, breadcrumb, page title and permission lists.

## 3.0.0-beta.1

### Patch Changes

- 66f2678: Make the brand watermark an image setting on System settings › Interface and appearance, laid out with the logos and the browser tab icon: it shows the built-in NocoBase watermark by default, takes an uploaded image, a path or a link of your own, and shows no watermark when left empty, in the application and in the live preview alike. `client.app.watermark` now accepts an image address or `''`; `true` and `false` from earlier versions keep showing or hiding the NocoBase watermark, and a custom logo no longer turns the watermark off by itself.

  A configuration field can now declare every scalar type it accepts with `types`, so a runtime write may replace a value of another type, such as a `config.yml` switch, while every other field still keeps its type. On Interface and appearance, Reset to default on the brand watermark always brings back the NocoBase watermark, even over a value set in `config.yml`.

- 353e07f: Draw the default color scheme and theme in System settings › Interface and appearance with the same picture cards as Personal settings › Preferences, give Preferences the same section cards and plain language select as System settings, and report a save with a toast that reloads the page when the change takes effect at once. The sidebar footer's own title, subtitle and link are now a Professional and Enterprise feature: Community applications keep the NocoBase footer and no longer offer those settings; footer text a Community application stored or set in `config.yml` is ignored.
- 91c033b: When `app.publicOrigin` is set, the configured browser tab icon is written into the page as a full URL on it, like the shared-link image, so a proxy that rewrites the page's root-relative URLs cannot point the icon at another file.
- ebf826a: Explain how to preserve mobile Back handling and swipeable drawers during application development and template upgrades.
- dda452b: Document that a production installation needs its own initial administrator password: the authentication plugin's seed refuses to run without `users.initialAdmin` or with the example's `admin123` when `NODE_ENV=production`, so pass one with `--set-from-env users.initialAdmin.password=<VARIABLE>`.
- ec289b2: Support layered right-swipe and Back navigation on the mobile Agent conversation panel: render the panel in a full-screen right-side `Drawer`, nest historical conversations opened from the list in a second right-side `Drawer` with a Back button on single-column history headers, replace the overlay entry on mobile full-screen handoff, and collapse orphaned overlay entries on backward history traversal in `NavigationGuardProvider`.
- d6bb34f: Keep the header and page title bars on screen when a phone's software keyboard opens: the shell follows the dynamic viewport on Android and fits the visible area on iOS Safari, and the Agent panel no longer loses its top to the browser's scroll offset or keeps an empty strip above the keyboard.
- fbd0875: `nocobase openapi check` reports a route whose derived CLI command would form a group of its own beside the groups the other routes of its tag name with `cliRoute({ command })`, as `users get` did beside `user list`, and says which `cliRoute({ command })` to add. The app and plugin development Skills describe the rule. The Knowledge index settings commands move from the separate `knowledge` group into `kb`: `kb indexing settings get|set`, `kb indexing status`, `kb indexing rebuild`, `kb indexing retry`, `kb indexing instance list` and `kb embedding-model list`.
- 5c960f8: Make phone lists keep the `DataTable` table by default in the application development Skill: the UI reference list and queue pages and the plugin development reading-list example no longer pass `renderCard`, so on a phone the table scrolls sideways inside its own frame with search and filters on one row, header sort and row actions by tap. The UI baseline, rules, table and UI Library references and the component checker no longer present phone cards as the default; `renderCard` and the phone Sort menu stay documented as an optional capability for lists that explicitly need cards.
- fb4f4e2: On a phone, System settings now opens on a searchable list of the pages the viewer may open instead of the first page, so the header's back arrow on any settings page returns to that list; the System settings and Personal settings lists both start with Back to the page the viewer left.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- 0609c74: Shorten the CJK name of the Users settings page to match the other System settings items: 用户 (zh-CN), 使用者 (zh-TW), ユーザー (ja-JP), and 사용자 (ko-KR).
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.

## 3.0.0-beta.0

## 0.1.0-beta.90

### Patch Changes

- e71f3ca: Document that the plugin development testing example is validated in an isolated temporary directory rather than as a workspace member, preventing `node_modules` symlinks from being created under `.agents/skills/`.
- ed9e0cb: Back up and restore only the configured KingbaseES schema, defaulting to public. Install matching sys_dump, sys_restore and ksql clients on the runtime node. The backup capabilities JSON now includes result.kingbase. Rebuild older applications with the updated CLI, server and backup library before deploying, backing up or restoring them on a new Host.
- e7c9462: Stop preinstalling and enabling Organization in new Default applications: `@nocobase/app-plugin-organization` now declares the `do-not-preinstall` policy and is removed from `@nocobase/app-template-default`'s dependencies and plugin registrations. Applications that need departments, members or department-based access control install and register it on demand with `pnpm nocobase plugin register @nocobase/app-plugin-organization`, and existing applications that already use it keep the dependency and registrations in their own source.
- 3965d60: CLI plugins can add commands to another plugin's topic with `extendsTopic`. The CLI reports mismatched manifest and entry declarations and skips extensions with a warning when their target plugin is missing, keeping help and other commands available. Client plugins can use `parent` to add children to layout routes that declare both `componentLoader` and `children`.

## 0.1.0-beta.89

### Minor Changes

- 7a3c815: Replace the fixed category-grouped settings sidebar and three-way `settingsMenuStyle` switcher with composable `item`, `submenu`, `group`, and `divider` primitives in `client/config/settings-menu.ts` (deprecating `defineSettingsCategories()`). By default, single-page settings entries flatten directly to top-level items while multi-page suites such as AI render as default-collapsed submenus that expand automatically when active or matched by search; legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently accepted without error.

### Patch Changes

- 88259c1: Support `requiresAll` on CLI routes so the manifest and the default agent policy check every required action alongside the primary action and any alternatives.
- 998cdd5: Mark `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` as deprecated in the application development Skill (existing applications can continue using them, while new applications are no longer guided to probe or install them). Emit deprecation warnings from `nocobase plugin register` and `nocobase plugin inspect` when a plugin declares `nocobase.pluginPolicy: "deprecated"`, and include optional `plugin.pluginPolicy` in `plugin inspect --json` output.
- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- e7729f6: Pass the request language to account removal hooks, export `idsScope` for record scopes that match a set of IDs, and document using the Organization plugin instead of a separate department table.
- e7729f6: Let applications open the Organization Departments and Members pages from their business menu under a path prefix such as `/hr`, keep or remove the System settings entries, and mount only some pages. Both entries share the same page permissions, links between the pages follow the entry the viewer is in, and `defineOrganizationPageRoutes()` and `useOrganizationPageLink()` let extensions mount their own organization pages the same way, including pages without a menu entry and links that fill path parameters. The Departments page now links to the selected department's members.
- eb4004e: Allow server plugins to declare configuration variants with isolated validation, redaction and storage policies. Add named entry helpers for settings routes and expose variant fields and write targets in configuration manifest and explain output.

## 0.1.0-beta.88

### Patch Changes

- 2a91b6b: Check the installed backup library with `backup capabilities --json` before activating, backing up or restoring PostgreSQL applications. Rebuild older releases with the updated CLI, server and backup library. Reject mismatched tenant schemas before checking keys or changing data.

  Keep the previous configuration when a dormant application fails the check. Docker reports image preparation errors separately and leaves active backups running during the check.

## 0.1.0-beta.87

### Patch Changes

- 6dfdd78: System settings start with a new Application & appearance category. Its page, Interface and appearance, lets administrators change the application's name, logos, color scheme, theme, layout and default language through `/api/config/appearance`, with a permission a role can be granted (`config.appearance`).

  The default language applies without a restart in applications that declare `apply: 'live'` for `i18n`, as the Default template now does. People who chose a language themselves keep it. `I18nRuntime` gains `setDefaultLocale()`, and `SYSTEM_SETTINGS_CATEGORIES` gains `application`, ordered before `account`.

- f41dd78: The Application configuration page at `/settings/config` no longer has a permission of its own, so roles and API keys no longer list Application configuration among the permissions to grant. Every signed-in person who knows the address can open the page and read `GET /api/config` and `GET /api/config/status`, with secrets redacted.

  BREAKING: the `config.application` permission and the `settings.config` page permission are removed, and a migration removes both from stored roles. Scoped API keys and service-account keys can no longer read the two routes. `readonlyReason` in their answers is never `noPermission` any more.

- bd4ee01: Keep the sidebar footer consistent between application and settings pages with a compact two-line layout showing the NocoBase product edition badge (`CE` / `Pro` / `EE`) and template version, and align the pinned System settings entry with the business menu rows.
- dd7aa0a: Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.

## 0.1.0-beta.86

### Patch Changes

- 5339f7b: Signed-in users enter the application without waiting for the WebSocket connection. Sign-in, sign-out and account switches still reconnect it as the current identity in the background, first permission and page reads go over HTTP at once instead of waiting up to ten seconds for a slow or blocked connection, and a later acknowledgement still revalidates permissions and refreshes data. The Default template replaces the full-screen "Unable to connect" page with a non-blocking warning notice below the header for offline devices and connections that cannot open, with a Retry now action, and hides it when the network recovers. On a phone the notice keeps to one line and unfolds to show its full message.
- e63ec2e: Check alternative business actions when listing CLI commands and handling direct agent requests and show invalid fields in terminal errors and in the optional JSON error.details.fieldViolations array.
- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

- 55ceadd: Limit hosted tenant PostgreSQL backups and restores to the tenant's configured schema and reject restores to a different schema.

## 0.1.0-beta.85

### Patch Changes

- 8f206ff: Stop the development server on initial backend startup failure or a port conflict, prevent requests from reaching another application, and keep watching for fixes after a failed reload.

## 0.1.0-beta.84

### Patch Changes

- 218da73: Tell agents building a sign-in page to name each sign-in method and provider button it adds in `authentication({ signInMethods, signInButtons })`, so the Authentication settings page reports the page as it is.
- 9fcbd08: Update the application, upgrade and plugin Skills to explain separate page and action grants, scoped repository access and verification of migrated permissions.
- 6a82c68: Check local plugin and portal pages during application and plugin lint, and flag hand-written record lists, status badges and forms with links to the matching examples.
- 8bc0034: Enforce the configured agent actions on direct requests to CLI routes and document how the Default template derives mail and user scope commands from the authorization catalog.
- eecdac1: Show configuration write targets and revisions in one CLI lookup, discover settings by section, and report validation details and store-specific repair guidance.

  Configuration discovery keeps `editable` consistent across the CLI and API and exposes `storeWritable` in the CLI. The Default template uses `APP_LOG_LEVEL` for the log level override.

- 4220c5e: Fix named configuration entries: replacing an entry with another type no longer fails on a field an environment variable sets for the old type, an unset `mailers.default` is no longer reported as a secret, and mailer validation names the field at fault, such as `mailers.system.host`. On System settings › Application configuration, changing an entry's type clears the previous check's errors, a state filter combined with a search still finds an entry by its type's title, a field that refers to an empty group says to add an entry there first, and the entry cards' Add button no longer competes with the restart banner. Custom variant forms also receive `keepsSecret`, `shadowed` and `sealed`, and a field registration's `undefined` property no longer erases a lower-priority title or description.
- a2cc867: Plugins can register application configuration forms with `defineConfigFormsProvider` or `registerConfigForms` from `@nocobase/app-client/config`. Agents, Knowledge, File, Mail and Notification now remove their forms when the client shuts down.
- 2f0b273: Organize System settings › Application configuration by top-level configuration section, with a section list, cross-section search and one card per named entry group whose entries can be added, edited, replaced and removed online after a dry run, or viewed when read-only. Plugins and applications extend the page through `configFormRegistryToken` from the new `@nocobase/app-client/config` entry.
- 957e1b5: Give the Interface and appearance, Mailboxes, File storage and Notification channels sections of System settings › Application configuration panels of their own: a live preview of the application shell above grouped branding, color, layout and footer controls; the OAuth redirect URL to copy above the mail Providers; setting a default disk and testing a running disk from its row; and the built-in notification channels apart from the others. Mail, file storage and notification settings pages link to their section for people who may open it, and the AI agents and knowledge base sections get translated titles. Named entry cards accept extra row actions through `renderActions`, and a variant registration can give its rows an `icon`.
- 120b31c: Remove the built-in `file` configuration store (`config.store.type: file`, `config.store.path`, `config.store.shared`, `appFileConfigStore`, `CONFIG_STORE_FILE_UNDER_HOST`, and the `@nocobase/config/file-store` subpath export) and introduce `configStoreRegistryToken` with `ConfigStoreProvider` in `@nocobase/app-server` so plugins can register runtime configuration store backends selected by `config.store.type`, mirroring `configNotifierRegistryToken`.

  `ConfigStore` in `@nocobase/config` now supports optional `supportsSecrets?: boolean` (replacing hardcoded `store.name === 'file'` secret checks) and optional `shutdown?(): Promise<void>`, which `ConfigStoreProvider` invokes when the application shuts down. Store registrations in `configStoreRegistryToken` accept `{ requiresDatabase?, createNodeStatusReader? }`, binding `configNodeStatusReaderToken` only for the active store so multiple store plugins can coexist without colliding. Selecting an unregistered non-`none` `config.store.type` explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores.

  `@nocobase/app-plugin-config` now registers the `database` store through `configStoreRegistryToken`, and its HTTP routes (`GET /api/config/status`, `POST /api/config/restart`, conflict handling) and `@nocobase/app-cli` (`config check`, `config status`, `config set|unset --target store`) resolve any registered store and optional node-status reader from the registry instead of hardcoding package names or store names. Updated the Default template's `config.example.yml` and the plugin development skill's configuration reference accordingly.

  Deployments that previously configured `config.store.type: file` (or `APP_CONFIG_STORE=file`) now fall back to disabled runtime writes (`none`) with a `CONFIG_STORE_DISABLED` warning, and values stored in the standalone YAML store file are no longer loaded; move those values into `config.yml`, environment variables, or a registered configuration store such as `config.store.type: database`.

- a4a79f6: Document the database configuration store, management API and writable field migrations, and clarify field metadata, server updates and CLI write targets in the application Skills.
- 723f1ba: Configure the application shell from `config.yml`: `client.systemSettings.entry` places the System settings entry at the bottom of the sidebar, in the header or nowhere, and `client.systemSettings.enabled: false` removes the settings pages; `client.app.logo`, `favicon` and `watermark` brand the sidebar, the sign-in pages, the browser tab and links shared elsewhere, which the server now writes into the page's head; `client.layout.sidebarFooter` shows the full, one-line, custom or no footer. The System settings menu gains a search box and folding categories with their entry counts, and full-height pages such as Knowledge fill the content area under any banner instead of subtracting the header from the viewport.
- 3c7d737: Remove the empty Workflow management placeholder pages from the Default application's System settings; an application adds Workflow management from the preinstalled block with its first business process. Settings module pages now show their module's description under the title, and a list's custom empty state no longer opens an extra gap inside spaced containers.
- bae93cd: The inbox page is now a two-column workspace across the whole content area, under an Inbox breadcrumb: Pending, Unread and All are tabs above the list, and one type filter also lists the notification categories. `InboxLayout` no longer renders the `rail` it is given and `InboxRail` is deprecated. The header popover offers a retry when messages cannot load instead of saying there are none, and reports a failed "Mark all as read". The UI Library catalog in the app development Skill describes the new inbox block.
- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- 684ba17: Let overlays push history entries at the current URL that browser Back closes, without the page's unsaved-changes prompt.
- 87ac490: Rebuild the Preferences page in personal settings around a searchable language picker, color mode cards and theme preset previews, and save the color mode and theme preset to the signed-in account so they follow people across browsers and tabs. A language change now switches the interface only after it is saved, so a failure leaves everything in the previous language; switching shows a loading indicator instead of a blank screen. The personal settings dialog keeps its menu expanded when the sidebar is collapsed and scrolls as one column on phones, and the way back on a phone lists the personal settings pages.
- 4af2f32: The Plugins settings page no longer copies several commands at once: repairing, updating and, set apart, disabling an enabled plugin each have their own command block and copy button, so pasting an update or repair command can never disable the plugin. A copy that finishes after its dialog closed is no longer reported as copied in the next one, and the result is announced to screen readers. The disable command is withheld, with the reason, while enabled plugins still require the plugin (all of them, through other plugins too, in the order to disable them), while the application's own code imports it, or while its `package.json` declaration is missing; the enable command leaves optional plugins out and lists them apart. Commands start with the application's package manager.

  A plugin's requirements now include the plugins it lists in `dependencies`, not only its non-optional peers, and an optional peer is never reported as a missing requirement. `classifyPluginRegistration` treats a plugin registered in some of its client, server and CLI composition roots but not all as `PARTIALLY_REGISTERED`, including a missing CLI registration, and returns the entries left out in `unregisteredEntries`; the page and `plugin inspect` say which part is missing.

  `GET /api/foundation/plugins` answers with `Cache-Control: private, no-store`, rejects an empty or overlong `client` name, returns each plugin's `edition`, `pluginPolicy`, `unregisteredEntries` and `referencedBy` and the application's `packageManager`, and passes on documentation links only with `http:` or `https:` addresses. A failed manifest read is reported to that request and no longer cached as a missing plugin, a source checkout is read again on every request so a plugin registered under `pnpm dev` shows after a refresh, installed plugins are looked up no further than the application's workspace root, and the application's `package.json` beside the server directory is preferred over one at the archive root. `PluginSchema` and `PluginsMetaSchema` are exported as `ZodObject`s so an ejected route can extend them.

  The page uses the standard page header with a Refresh button, keeps the loaded list with a notice when a refresh fails, tells an expired session and a missing permission apart from a failure, keeps the Needs attention filter selectable after nothing needs attention, offers Clear filters on an empty result, keeps the filter and search in the address, and follows the current list and language in an open dialog. It shows the edition a commercial plugin needs and marks a deprecated one, tells a preinstalled development dependency apart from a plugin that is only declared, stacks plugins below 1024px instead of squeezing their titles, uses theme status colors, translates the dialog's close button, and is available in Korean and Russian, for 12 languages.

  `plugin register` refuses to enable a plugin while a non-optional plugin peer is neither registered nor named in the same command (`PLUGIN_REQUIREMENT_MISSING`). `plugin remove` refuses, like `plugin unregister`, while a registered plugin requires the plugin or the application's own code imports it. `plugin update` accepts a plugin the application only declares, such as a Skills-only plugin. `pnpm build` records each development plugin's `edition`, `pluginPolicy` and plugin dependencies for the deployed Plugins page.

  `@nocobase/app-server/plugins/source-entries` now holds the composition-root editor `plugin register` and `plugin unregister` use (`listPluginSourceEntries`, `addPluginSourceEntry` and `removePluginSourceEntry`), and `findPluginSourceReferences` from `@nocobase/app-server/plugins` removes a plugin's registrations in memory with that same edit and counts every runtime import left in the application's code, including a default import the registration array does not use, so in a source checkout the page withholds the disable command exactly when `plugin unregister` and `plugin remove` refuse; parse results are cached per file while its text is unchanged. A deployed Plugins page offers the disable command directly: it is run in the source project, where the command line checks it. `plugin register` also requires the plugins a plugin lists in `dependencies`, and counts a declared Skills-only plugin as enabled. A deployment's record of a development plugin no longer counts an entry its `exports` exclude with `null`. A partly registered plugin names each part left out — its pages, its data and API, or its commands — and a failed workspace lookup is retried on the next request.

- bfc4951: Route configuration edits automatically, report shadowed writes, and support validated JSON batches. Scripts that relied on the implicit file target for writable settings should pass `--target file`.
- 5e0c017: Rebuild the role editor around page access and action access. A role now has a Permissions draft and a Members section that applies at once, New role opens that draft instead of creating an empty role, and the system administrator shows every permission on, read-only, extension tabs included; its permissions are split into Page access, Business operations and System settings, followed by extension tabs, each showing its icon and title with an unsaved marker, and offering filters, search and an optional view of permission IDs. Business operations and System settings are listed from what the server registers instead of an application selection: View is turned on with a page and turned off with what needs it, both with Undo; settings actions warn when their page is closed unless they work without it; capabilities without a settings page are listed last; data rules in effect are shown under each table; and grants that name removed actions can be cleaned up. Role administration becomes the `authorization.roles` resource opened by `pageAccess('settings.roles')`, is for people only and refuses API keys, keeps write-only grants such as assigning members working, and existing role grants are migrated, including roles only named like system keys. Extension tabs can declare an icon and owned surfaces, which decide the unified resources they read and save, receive lapsed grants and whether the role is unrestricted, report their high-risk actions for the review before saving, and reuse the editor's table. System settings lists one row per settings page, so Data rules no longer asks to open Roles, and opening a page turns on what its resources declare for it. Members are listed without loading every role, removals are confirmed, role operations confirm themselves, the role list keeps its search, loading, retry and empty states on phones, and the role dialog marks required fields and shows a taken key beside it. The application selection, `navigation.relatedSettings` and the template's leftover role editor copy are deprecated or removed.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- 90fffb1: The system settings menu, the personal settings menu and the personal settings dialog now share one menu, styled by the new `client.layout.settingsMenuStyle`: `collapsible` (the default; category headings fold their entries, with the arrow at the heading's end and no entry count), `grouped` (static headings, always open) or `submenu` (each category an entry with its icon over an indented list, opening in a popover when the sidebar shows icons only). Category headings are no longer dimmed, the menus keep the sidebar's standard row height, and in the icon-only sidebar a line separates the categories' entries. The settings search box and the way back stay in view above the scrolling menu, and the personal settings identity is a standard sidebar row set off by a separator, also in the dialog, where it shows the person's email.

  The new `client.layout.sidebarVariant` chooses the sidebar's container: `sidebar` (the default), `floating` or `inset`, where the header and the page become a rounded card beside the sidebar. Phones keep the navigation drawer.

  `@nocobase/app-client` gives every built-in settings category an icon, and a category a plugin adds without one a generic icon. It now declares `lucide-react` as a peer dependency.

- ff23220: Allow routes to accept alternative permissions, reserve page access for people, and share page and action checks between client and server. Apply an API key's selected record IDs only to their own collection. Keep database server sources out of browser type checks that use the shared authorization helpers.
- b8f2103: Add user record scopes for self, department and non-protected accounts. Offer directory-dependent scopes only when relevant account attributes are populated. Document the page and action permissions of each rule plugin. Require a signed-in person for rule management, including previously ejected API routes. Support unified resource references in data rules and migrate rule administration permissions and user record scopes with rollback support.

  If you ejected any of the five Data rules pages from `@nocobase/app-plugin-authorization`, migrate the overrides in `client/overrides/` to the corresponding rule plugin (`@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules` or `@nocobase/app-plugin-authz-restriction-rules`).

- cfb7f36: Stop preinstalling Verification in new applications: the Default template no longer lists `@nocobase/app-plugin-verification`, and the plugin now declares the `do-not-preinstall` policy. Applications that need one-time codes, verified phones or step-up confirmation install it on demand and synchronize Skills to read its guide; the application development Skill says so where it points to the Verification Skill.
- 9dc1490: Show automatic sign-in and model token limits with their actual values, editor types and pending restart paths. Allow administrators to read explicitly declared non-secret scalars without publishing them to anonymous users.
- be9c9f0: Browser push is now installed and enabled in the default template, with its `push` configuration, a `webPush` channel, an install manifest at `<publicBasePath>/manifest.webmanifest`, the in-app unread count on the installed app's icon and the browser's push device removed before sign-out. Without `WEB_PUSH_PRIVATE_KEY` the application starts normally and the devices section says push is not configured.

  Notifications sent with `notify()` now open their route under a non-root base path such as `/main` instead of failing, and a long title or body is shortened to fit the push payload without splitting emoji. Pushes reuse kept-alive connections and proxy pools, and a push that never reached the push service is reported as retryable rather than unconfirmed, so it is sent again when `notification.retry.maxAttempts` allows. System settings › Notifications summarizes the push setup (VAPID key, subscription encryption, masked contact, proxy host), explains a missing VAPID key or an unready secrets store, each turning the channel test off, and warns about a contact that still names `example.com`. Configuration rejects malformed VAPID private keys and empty `mailto:`/`https://` contacts, and startup warns while the contact still names `example.com`. Each person may subscribe up to 20 browsers (`push.maxDevices`), checked under a per-person lock; another one is refused with `409 PUSH_DEVICE_LIMIT_REACHED`. A save may name `replaces` to move one of the caller's devices to a new endpoint, keeping its ID, name and paused state. A push service's late 404/410 for an old endpoint no longer removes a device renewed meanwhile. Two saves of the same browser at once no longer fail, devices list oldest first, and every `/api/webPush` response carries `Cache-Control: no-store`. Device tests use the configured `web-push` channel, share their cooldown through the application cache and no longer spend it when they fail.

  In the browser, a subscription made for an earlier VAPID key is replaced, a browser whose subscription belongs to the previous account subscribes afresh, removing a device always cleans up the browser even when the server no longer has it, and a browser already on is renewed in place when the server key changed. That renewal never adds a device, only turning push on does, and it stops when the device is gone or belongs to another account; a renewal whose save failed, such as offline, is sent again the next time the settings open. Signing out waits at most 5 seconds for the server and runs each cleanup step on its own, the worker moves a subscription the browser renewed on its own to the same device and stops when that device is gone or belongs to another account, clears the icon badge at sign-out and opens the application home for a malformed click URL. `notificationInApp({ appBadge })` receives the unread count for the app icon.

## 0.1.0-beta.83

### Patch Changes

- c212b93: Frontend work in the app development Skill now starts from a short UI baseline: the components every page must use, seven rules to check and the commands to run before delivering, with the Skill's frontend section, its reference table and the development skills section of a new application's `AGENTS.md` pointing to it first. A new UI reference example shows every standard page pattern on one project model, one page each: a list, a detail page, a detail drawer, a create and edit dialog, a settings page, a standalone page, a multi-step wizard with a draft, a master–detail page with line totals, a relation picker, a batch edit of selected rows, a queue beside its detail, an overview with metrics and charts, and a record with a status flow (its actions, confirmation, history and lifecycle diagram). It also shows relation pickers for one or several records, setup hints for a missing role or setting, and file uploads with previews, and its README lists where every template component appears. It brings its own date picker, and its sample data follows the application's default language. Its index maps each template component to when to use it and where it appears, and the baseline points to that index. Every row action in the example sits in the row's menu. The status badge examples in the frontend references use `StatusBadge` with a tone instead of a solid `Badge`. The template's Manage members link in required-role hints no longer logs a Base UI warning in the browser console.

  The UI baseline now names, for lists, create and edit forms and detail pages, the UI reference file to open and each part to copy from it. In the Default template, a route dialog or drawer stays open on Esc, the backdrop, its close button and browser back while its form is saving, so a failed save keeps the input without a `beforeClose` of the page's own, and a field's native constraint is reported in the interface language instead of the browser's. The separate date picker example is removed; the UI reference carries the same date picker and tests. The older list edit, customer contacts and business (procurement, onboarding) examples are removed as well, so the UI reference is the only frontend example. The overview's bar charts cap their bars at 48 px with `maxBarSize`, so a few categories in a wide card no longer draw very wide bars, and the index asks for it on every bar chart.

  The frontend rules now live in one file, `references/frontend/ui-rules.md`: 25 Must rules and the Should rules, each with how it is checked, with the user's explicit request taking precedence. The former guideline, phone and acceptance documents, the worked example and the old example guides are removed; the remaining frontend references keep only how-to content, merged into fewer files, and the frontend workflow is five steps: read the baseline, copy the example, run the checks, look at the pages, review against the rules. The UI component check also reports hard-coded colors, arbitrary font size, spacing, radius and shadow values, icon libraries other than lucide-react, the Badge primitive used for a status on a page, and native browser validation on inputs; the Default template's `pnpm lint` runs it on the application's own pages.

  The remaining frontend references were checked against the rules file and the UI reference: conflicting or outdated passages now agree with them, repeated rules link to the rules file, the vendored shadcn skill keeps its upstream text with a note pointing to a new NocoBase overrides section in `references/shadcn.md`, and the UI reference no longer passes a size to its status badges, since every badge has one size.

  In the UI reference, a list row's Edit now opens the edit dialog on the list's own `edit/:id` route, so closing it returns to the list with its query unchanged, and the detail page keeps its own `:id/edit`. The UI baseline, the Default template's `AGENTS.md` and the frontend handbook now ask for one whole `pnpm lint` before delivering a frontend page and give `pnpm exec oxlint <files>` for scoped checks; the frontend references no longer tell an application to add primitives the template already ships.

  Each frontend topic is now explained in one reference and linked from the others: adding shadcn primitives in `shadcn.md`, overlay routes and saving behaviour in `overlay.md`, form usage in `form.md`, toasts in `styling.md`, breadcrumbs in `page.md`, list states in `table.md` and scoped checks in `frontend-dev.md`. How the UI component check decides now sits beside the script in `scripts/check-ui-components.md`, and the design-source records leave the published Skill.

  In the Default template's two presets, the chart series follow the brand: `--chart-1` is the primary blue, and `--chart-2` to `--chart-5` are a teal, a violet, an amber and a rose that sit with it, each at least 3:1 against the card in light and dark.

  The UI baseline now opens with the order for building a page: copy the UI reference page of the same type, take components from the template and the UI Library (`pnpm exec shadcn search @nocobase`), compose shadcn primitives only when neither has one, and never hand-write a native control or bring in another UI library. The frontend workflow, the Skill's frontend section and the Default template's `AGENTS.md` say the same, and N1 notes that a component the UI Library has is installed, not rewritten.

  The table of page types, the file to copy and its route now opens the UI baseline instead of the UI reference index, and the index's component table names each component's source: the template, a UI Library item or shadcn primitives, with UI Library components the example does not use, such as the kanban board, listed after it.

  The UI reference's project and task list and detail reads accept the built-in Agent's run token and are offered as `ui-reference projects list`, `projects get`, `tasks list` and `tasks get` to callers holding the `uiReference/read` action, which its README maps to the page grant; its other GET routes keep a signed-in person's credential and give their reason in `x-agent-read-opt-out`.

- f919569: Give application developers a checked pattern for read-only agent access to business data, and explain when a route refuses the built-in agent's credential.
- 6ae54eb: Declare which configuration paths are writable, how changes apply, which paths are secret, and which fields each driver accepts. Export those declarations and path types in a value-free build manifest, and report fields that do not belong to the selected variant.
- a74b558: The runtime configuration store stays off by default (`config.store.type: none`); set `config.store.type: database` or `APP_CONFIG_STORE=database` to turn it on.

  The configuration plugin serves `GET` and `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`, guarded by the new «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`) and closed to the built-in Agent. Each item reports the redacted value the running instance uses (with the value after a restart as `pendingValue`), source, default without the store (`baseValue`, `baseSource`), a stored value a higher layer hides, a `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, `readonly`) and the store operations the caller may perform. Writes return `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`) with a `hint`; `changed` says whether the store changed and `changedPaths` lists the paths; a value an environment variable shadows is saved and reported with the variable instead of being refused, writing the current value changes nothing, and writing the default keeps the entry with a `CONFIG_STORE_EQUALS_BASE` warning. Audit records of `config.update` and `config.restart` carry paths, operations, revisions and the restart scope, never values.

  Instances share changes through a configuration notifier (`configNotifierRegistryToken`, `configNotifierToken`; the built-in `inProcess` adapter reaches one process, and a plugin registers one that reaches every instance) and poll the store revision every `config.sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30 seconds by default). Each instance records its revision, pending restarts and errors in the `configNodes` table under `config.node.id` (`APP_CONFIG_NODE_ID`). `restartOrchestratorToken` lets a Host or cluster plugin restart instances. `app.config.items()` and `app.config.revisions()` describe the configuration for these entry points.

  The CLI writes the store without a running server with `config set|unset --target store`, reads node status from the database with `config status`, explains a value layer by layer with `config get --explain`, lists values by state with `config list --status`, and moves stored values between environments with `config store export|import|clear`, keeping sensitive values, connection-string credentials, copies of secrets and keys below a sensitive name sealed. The plugin's permission labels are translated into every supported language. `config get --json` reports sources as the API does: a deployment source is `deployment` with its `sourceName` instead of `file`, and each item lists its store `actions`. Every committed `app.config.update()` call, not only the API, announces the change to other instances and records the node's status.

- ab409f6: Harden runtime configuration writes: keys below a secret-looking mapping are named by their public parent in diffs, status, update results, audit records, provenance and validation issues, whose messages also mask such keys; a connection string with a credential is sealed in the database store, refused by the YAML store and redacted in every output, including libpq key-value strings with quotes or semicolons in values, semicolon strings with unparsable tokens and JDBC URLs. Node status no longer comes back after an instance stops, uses time-zone-aware timestamps and never counts a node that refused the latest revision as applied. The configuration routes answer for the YAML store, no store and no database with a clear error or the right revision, and a restart is audited with its outcome. On the command line, `config store clear` also removes entries the store cannot open and entries the configuration ignores and checks `--if-revision` and `--path` when nothing matches; store commands and `config status` work while the configuration is invalid so it can be repaired; `config get` and `config list` conceal copies of secrets an environment variable overrides and show published leaves below secret-looking names; `config list` reports warnings and the values an instance starting now runs with; `config unset` reports a stored value that still decides the path; and `config store export` reports entries it could not open and replaces an existing file atomically with owner-only permissions.
- 4462812: A sealed configuration store value that the configured secrets keys cannot open, or plain text stored at a secret path, no longer stops the application: the path falls back to the value below the store, startup logs `CONFIG_STORE_UNSEALABLE` with only the path and reason, `config check` lists the path with a fix, and setting or unsetting the path replaces the entry without opening it. `@nocobase/app-plugin-config/server` exports `renameConfigStoreEntry()` and `removeConfigStoreEntry()` for plugin migrations that rename or remove a writable field, migrations can resolve the secrets service, and the plugin development Skill requires such a migration in the same change.
- ed69d8e: Let ejectable plugin pages that only compose components or redirect skip `useTranslation`; pages that render text of their own still name the plugin's namespace.
- 83ea715: Allow App Hosts to reject new starts when capacity is full while keeping idle applications running.

  Managed Host status also reports whether one additional cold start fits and how much memory headroom remains.

- 975ab9d: Publish a running App's configuration safely: `publishAppConfig(appId, content, { revision, mode })` has the App check the configuration first and refuses invalid content, older revisions or, in `live-only` mode, changes that need a restart, all without changing the file or the App. It then replaces the file in place with the last three versions kept as backups, puts the previous file back when the reload fails or the publish cannot be recorded, and answers a result with the applied, pending and overridden paths instead of the reload result (which stays as `changedNamespaces`). Issues and status errors carry paths with a fixed message, never the App's own text, which may quote values; an App whose preview does not classify changes is refused in `live-only` mode, and one that cannot preview at all is refused before anything is written. A publish without a revision keeps the App's revision. A deployment of the same revision, such as after a Host restart, keeps the published configuration, also when the App then fails to start, and a backup runs with a copy of the configuration and records its revision as `configRevision`; a restore with a deployment carrying other configuration, inline or in a named file, is refused with `BACKUP_CONFIG_MISMATCH` before the App stops, and the restore command, the App deployed after it and a retry from the restored checkpoint run with the configuration that was checked, read once and kept as a copy for the retry, rather than one published since or a named file changed meanwhile; a retry whose copy is missing or changed, or whose earlier checkpoint recorded no configuration for a deployment that names a file, does not start the App (`RESTORE_CONFIG_MISSING`, `BACKUP_CONFIG_MISMATCH`). `getAppConfigStatus(appId)` reports where an App's configuration stands without values, `restartApp(appId, { reason })` logs why, and an in-process App can ask its Host to restart it through `scope.restartOrchestrator`. `describeHost()` reports the `configPublish: 2`, `configStatus` and `appRestart` capabilities, and each backend reports `liveConfigReload` (Docker: false). The App configuration's `preview()` now also answers which paths would apply at once, wait for a restart or are overridden.
- f05b7c4: Keep APP_CONFIG_NODE_ID optional in built variables manifests so managed child applications deploy without an explicit configuration node ID. The configuration plugin continues to generate an instance ID when the variable is unset. Rebuild existing deployment archives to include the corrected manifest.
- 0caea49: Mask sensitive URL query parameters and key-value connection string properties in `config get`, and redact exact copies of known secret values. Allow `config set` to create children beneath null YAML values while preserving comments.

  `config get --json` now returns `status: "success"` where it previously returned `"success-noop"`. For configuration commands, dry runs and writes that leave the file unchanged still return `"success-noop"`.

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.
- 6ce66a2: Give OpenAPI checks actionable business permission guidance, quiet temporary application logs unless requested, and explain how to match the exported session cookie name to a running application.
- 14b10c0: Check and export an application's OpenAPI document from the CLI using temporary SQLite databases and local queue, job and realtime backends. The Default template's check now validates application routes with the same rules used in the source repository.

  When updating an existing Default application, syncing `nocobase openapi check` into `pnpm check` can surface issues in existing routes. If `tags` is missing, add the plugin name in PascalCase to the `tags` array in `describeRoute()`. Add a short `summary` and a stable `operationId` in `describeRoute()` where either is missing. Give each operation its own ID if two routes reuse one. For a business GET available to Agents, declare `runToken` in the route's security, accept scoped credentials, and map the CLI action to the route's permission. For a GET that stays closed to Agents, add a reason in `x-agent-read-opt-out` on that endpoint. Rerun `pnpm check` after the fixes.

## 0.1.0-beta.82

### Minor Changes

- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

### Patch Changes

- 5b76191: Make the UI component check pass on the Default template: the checker accepts a concealed file input opened by a Button, a native element in either branch of a primitive's conditional `render`, a click handler that only stops propagation, pointer dragging on a separator and a key-delegating canvas; the template's and the agents panel's attachment file name, filter condition remove button and flow diagram note rows use `Button`, and its thumbnail, long text and home capability cards carry reviewed exceptions.
- c6726f3: Draw every badge at one compact size close to shadcn's (22px high, 6px side padding, extra-small text), and draw status badges as a light ground with coloured text, without an outline. `size='sm'` is still accepted and draws the same badge.
- ba83269: Add a comment-preserving YAML editor at `@nocobase/config/yaml-editor` and expose `ConfigChange` from `@nocobase/config`.

  Add `config get` to inspect effective values with redacted secrets and `config unset` to remove YAML keys. Both write commands now support `--dry-run` and `--if-revision`. Under `--json`, the shared envelope is unchanged and configuration commands report their structured fields under `result.data`. For compatibility, `config set` also retains `result.configFile` and `result.changed`. Its data adds `revision`, `created`, `unchanged`, `unknownToDefaults`, `shadowed` and `unconfirmed`. The new unset data carries `configFile`, `revision`, `removed`, `missing`, `fallback`, `shadowed` and `unconfirmed`. Both writes add `planned` on a dry run. Get returns `revision`, `items` and `missing`. A dry run or a command that changes no file reports `success-noop`.

  `config get` redacts URLs with passwords, including those inside lists. A write blocked by an existing lock reports `CONFIG_FILE_LOCKED` with `error.details.lockPath`.

  Document configuration inspection, previews, revision checks and fallbacks in the application development and deployment Skills.

- 9ef3abd: Make the invitation page (`invite`) ejectable: its state and form are exported from `@nocobase/app-plugin-users/client` as `useInvitationPage`, `InvitationAcceptForm`, `InvitationLanguageSelect`, `InvitationLoginLink` and `InvitationProblem`. The plugin development Skill now says how a route that is public on purpose fits the ejectable route rules.
- 79dccfb: Add `createWorker` to the jobs service to run CPU-heavy jobs in Node.js worker threads. Declare an ordinary job as a `WorkerJob` subclass or a schedule job as a `WorkerScheduleJob` object from `@nocobase/jobs/worker`; `await jobs.createWorker<typeof Declaration>(moduleUrl, { rpc })` returns a job class or schedule job for the existing executors, and each execution runs in a new worker thread that can call main-thread methods supplied with `createWorkerRpc`. `mode: 'native'` adapts any `new Worker` entry built with `defineWorker` from `@nocobase/worker-thread`.

## 0.1.0-beta.81

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.

## 0.1.0-beta.80

### Patch Changes

- 1928595: Add three optional extension points to the preinstalled `DataTable`. `searchBox` renders the table's own search box from its props; `conditions` adds a Filter button with one removable tag per temporary filter condition the page keeps; `views` lets a table-settings extension decide the columns' order, visibility, display names and widths, freeze leading columns, set the row density, resize columns from their headers, place its controls on the toolbar and show phone cards with the visible columns. A table that passes none of them renders and behaves exactly as before. An existing application needs the new `conditions.tsx`, the updated `data-table.tsx` and the new `dataTable` translation keys only when one of its tables turns on table settings; the `nocobase-app-upgrade` Skill describes merging them then. The UI Library catalog in the `nocobase-app-development` Skill describes the new props.
- 1928595: Preinstall `@nocobase/app-plugin-table-views` (personal table settings) in the Default and Examples templates without registering it, so new and upgraded applications look and behave exactly as before: no `tableViews` table, no route, no permission and no request until `pnpm nocobase plugin register table-views`. The plugin's Skill arrives with it and says which lists to offer table settings for and how to turn them on. In Examples, the procurement list shows personal table settings, export and the Business › Table settings permissions once the plugin is registered, and its plain list until then. The `nocobase-app-development` Skill points list pages to the plugin, and the `nocobase-app-upgrade` Skill keeps the plugin unregistered during an upgrade and merges the `DataTable` extension props only when a table turns the settings on. The Default and Examples DataTable tests now compare the table without the extension props with its markup from before them.

## 0.1.0-beta.79

### Patch Changes

- 35b5b3d: Keep every page in the application layout, plugin pages and covering child pages included, within a theme-configurable maximum content width (`--app-content-max-width`, 1440px by default) centered beside the sidebar. A signed-in route or system settings page that needs the whole content column, such as a board or a diagram, declares `layout: 'fullWidth'`; a covering child page in a page without the application layout keeps that page's width.
- 45bda42: Give Runner processes distinct titles and guide agents to stop only development servers owned by their task.
- e29cabb: Remove Studio-specific project and issue items from the Core UI Library and update the application Skills for the capabilities available in Core.

## 0.1.0-beta.78

### Patch Changes

- f2abfd0: Use a patched Vite version and bind development servers to loopback by default. Set `APP_VITE_DEV_HOST=0.0.0.0` and `APP_SERVER_HOST=0.0.0.0` to share a full-stack development app on your local network.

## 0.1.0-beta.77

### Patch Changes

- ee148ef: Add shared Oxlint presets with type-aware TypeScript rules and switch the Default and Examples application templates to them. The ESLint preset remains available to existing projects.
- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 404c4c1: Build and typecheck new applications and plugins with native TypeScript 7. The App CLI continues to support applications using TypeScript 6 and the optional compatibility compiler.
- 16eddb5: Capture application pages from an isolated development instance with `nocobase screenshot`. Use a temporary SQLite database and Vite cache, capture multiple viewports and locales, and reuse a warm instance when iterating on the interface. Chromium is checked before starting the app, and captures synchronize the account theme before opening the page. Reused instances get their original account preferences back after capture.
- de299d9: Restore the System settings shortcut to the bottom of the application sidebar on desktop and in the mobile navigation drawer.

## 0.1.0-beta.76

### Patch Changes

- 37ad166: Allow message broker adapters to set a subscription's default attempt limit. Explicit limits take precedence, and adapters without a default still use three attempts. Keep interrupted deliveries eligible for retry during shutdown, including at the attempt limit. Document how adapters handle final failures when a dead-letter destination is optional. Handler warnings include message context without exposing raw error details.

## 0.1.0-beta.75

### Patch Changes

- 888bca5: Configure audit body capture and additional redaction in application YAML. Body capture defaults to off, and target resolution can use any available context without reading disabled bodies. Application and route redaction use `{ fields, paths }`.
- 334439b: Document product plugin policies, required manifest translations, and the repository check for Default template registration.
- c1f20c6: Rotate audit JSON Lines files by UTC date and configurable size with `rotating-file-stream`, and retain archives for at least the configured duration after the last write. Existing file paths become prefixes for dated, numbered segments. The previous unsegmented files stay in place.

## 0.1.0-beta.74

### Patch Changes

- e2354cf: Guide existing Community applications through an authorized upgrade to Professional or Enterprise while retaining business source and data. Include Cluster readiness and optional capability tooling in Enterprise upgrades.

  Guide applications created from retired Main, Sub-app and Multi-portal templates through an Enterprise migration using the exact original release.

  Identify the original Main release only from an independent creation or deployment record or a verified original archive, and stop when only the application manifest is available; migrate portals generated by the retired Multi-portal template while keeping their installation, grants and executed seeds.

- bff31e6: The HTTP API specification in the app development Skill now has a dispatch namespace rule: a plugin that hosts other packages' routes through a dispatcher may own one extra namespace, such as multi-portal's `/api/portals/{portalKey}/...`, with how their `operationId`, error `domain` and `addApiRouter` registration work.
- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- 4561d5f: Add a message broker for publishing and consuming messages within and across applications: business events, asynchronous commands and integration with external systems. Plugins publish and consume through logical names that the `messageBroker` configuration maps to the middleware's resources, so switching middleware changes configuration only. Backends declare their capabilities, and the service refuses at startup or at the call a subscription or call that needs one the backend lacks; startup fails naming any middleware resource that does not exist. Messages published inside a database transaction are stored in an outbox and sent after the commit, never after a rollback, and survive a crash; subscriptions can use an inbox that records each message in the same transaction as the handler's database writes, so a repeated message does not repeat them. Backend packages run the shared backend contract tests from `@nocobase/message-broker/contract`. The default and examples templates register the in-memory backend and the outbox plugin, the examples template adds a runnable example plugin with business tables, and the application development Skill gains a guide to choosing between jobs, queues and the message broker and to using it.
- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

- c12d990: Allow signed-in App Routes to render without the application header and sidebar while keeping sign-in and page permissions.
- 1b92cdb: Move the System settings shortcut from the sidebar footer to the header beside the account menu. Header actions can target a host application page with `app:<routeName>` and use `beforeAccount` placement to remain visible on mobile, and disabling system settings routes also removes the shortcut.
- 91a8ff2: Route SMS, SMS provider setup, verification codes, verified phone binding, step-up confirmation and their browser hooks to the right Skills from the application development Skill, and cross-link the notification, notification providers and verification Skills with the rule that one-time credentials never go through ordinary notification sends.
- 001afbf: Clarify how to identify the NocoBase 3 product generation and report individual template and plugin package versions.
- 9acf418: Reuse committed Collection definitions in PostgreSQL and SQLite transactions and invalidate them across replicas when the schema changes.

## 0.1.0-beta.73

### Minor Changes

- 6cb232f: Change `LifecycleDiagram` to default to compact `process` presentation (previously `classic`) with inline pill actions, and add explicit `exitStates` support for multi-stage early-termination outcomes.

  Behavior change for newly created applications and code regenerated from the updated Skill (existing applications retain their copied component source): callers that omit `presentation` now render in `process` mode, where backward and self-transitions move from canvas edges into node hover/focus notes, `revealEdges` and `auxiliaryEdges` props are ignored in favor of process routes, and `initialMinZoom` defaults to `0.1` instead of `0.7`. Pass `presentation="classic"` to keep the previous full-edge card layout. Folded `exitStates` appear in each source stage's hover/focus notes and mark execution termination directly on the stopping stage.

## 0.1.0-beta.72

### Patch Changes

- 300f760: Allow applications to exclude contributed routes by ID and hide toolbar shortcuts linked to excluded or inaccessible pages.
- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.

## 0.1.0-beta.71

### Minor Changes

- a6b9b74: Add the platform pieces for message features. Personal settings gain a built-in `messages` category (Messages), after Preferences and before Other, shown only when a page joins it. A route's `navigation` may declare a `badge` hook returning `{ count, tone? }`, and the menu shows the count beside the entry at any depth, nothing at zero; a layout's `badges` still replace it. Plugins and applications register buttons in the header's right-hand area with `headerActions` (`{ name, order, component, auth?, badge? }`), rendered by order with their badges and the account menu last, collapsing the buttons that render something into a More popover on phones; `useHeaderActions({ signedIn })` gives a signed-out visitor only `auth: 'optional'` actions, without badges. An application hides or replaces one by name with `headerActionOverrides`. The templates render header actions and declared badges, and Examples registers its Agent chat button as the `agent-chat` header action.
- a6b9b74: Notify people instead of channels. Notification templates become notification kinds that declare a policy per channel type (`required`, `on` or `off`), and the notification service gains `notify(kind, { to: userIds, data, target, source, idempotencyKey })`, which applies each person's choices, reaches them through every channel type that can (in-app by user, email by account address, web-push by enabled device) and makes one ordinary `send()`; `send()` and `sendTransient()` are unchanged. Each person chooses channels per kind in the new `notificationPreferences` table through `GET`/`PUT /api/notifications/preferences`; required channels cannot be turned off. In-app items record their kind, category and source, and the inbox list filters by `category`. The plugins now own every notification page: the in-app client plugin registers the `/inbox` page and the header's inbox button with a pending-or-unread badge and exports inbox entry renderers and pending sources as extension points, replacing `NotificationInAppInbox` and `NotificationInAppProvider`; the notification client plugin registers System settings › Messages › Notifications (channels with a test send to yourself, kinds, and a filterable delivery log with retry) and Personal settings › Messages › Notifications, with channel type displays and personal sections as extension points, and web-push adds its devices section. The settings pages and their API check the new `notification` settings item (`read`, `manage`) instead of `page:notification.templates` and `page:notification.logs`, and `/api/notifications/templates` is replaced by `/api/notifications/kinds`. Projects and the notification example send with `notify()`; Projects drops its `inboxChannel` option. Both templates drop their copied inbox and notification template pages and only register the plugins, and Examples registers web-push with a sample channel.
- a6b9b74: Document system settings pages declared with `defineSystemSettingsRoutes()` and personal settings pages declared with `definePersonalSettingsRoutes()`: application and plugin settings pages mounted under `/settings` or `/me` in a built-in or plugin-declared category, renaming, reordering or hiding categories with `defineSettingsCategories()`, the settings menus with Back that replace the business menu on settings pages, the account menu entry for personal settings, and the upgrade steps from the `defineAppRoutes()` settings shell, including redirects for settings URLs that move under `/settings`. The Skills now describe Users and Roles and permissions as registered in a new Default application, and the upgrade from template-declared categories to the built-in ones. `/settings` now opens the first page the viewer may open instead of a page of cards, and the Skills show how to mount the agent management pages in the AI category.

### Patch Changes

- a6b9b74: List the authorization plugin among the dependencies of the installable Agent chat panel.
- a6b9b74: The Agents plugin now brings its own UI: registering `agents()` adds the ✦ button in the header (header action `agent`, its badge the conversations waiting for the viewer), the Agent panel beside the content (loaded the first time it opens; full screen on phones), the conversation page `/chat/:conversationId` (route `agentChat`), System settings › AI (Agent, Model services, Runtimes, Skills, Usage) and Personal settings › Preferences › Agent. The UI Library's `agent-chat` block moved into the plugin and is generated from it. Customize with options (`agents({ headerAction, panel: { width, defaultOpen }, chatPath })`), extension points (`useAgentContext`, `AskAgentButton`, `agents.toolRenderers.add`, `agents.slots.composerActions|messageActions|emptyState.add`, `agents.preferenceSections.add`), `agents.components.replace(name, Component)`, `routeComponentOverrides` and `headerActionOverrides`; the `settingsRoutes` option is gone because the settings pages are always registered.

  The settings pages and their API check settings items instead of page grants: Agent `agents.agents`, Model services `agents.services`, Runtimes `agents.runners`, the new Skills `agents.skills` and Usage `agents.prices`. The usage report is open to anyone signed in (every run for a reader of usage, otherwise their own runs); the Usage page shows the prices in a Prices tab (`?tab=prices`). Migration `202611210001_ag_settings_grants` gives existing roles the matching Skills and Usage grants, so they keep what they could do; rolling it back removes only the grants it added. Each agent can limit who may chat with it to roles (`chatRoles`, migration `202611210002_ag_agent_chat_roles`; existing agents stay open to everyone): others, managers of agents included, do not see it in the panel and the chat API answers 403 to creating, sending, queueing and switching; only root chats with every agent, and the team default Agent must stay open to everyone. The Agent page opens an agent's details with its settings, business actions, default skills and runs, read-only for who does not manage agents. A person sets their own reasoning effort in Personal settings › Preferences › Agent (`ChatPreferences.effort`, migration `202611210003_ag_chat_preference_effort`), which new conversations take where the agent offers it. Other plugins register model service providers with `agents.models.providers.register`, listed by `GET /api/agents/modelProviders`.

  `@nocobase/app-client` adds layout extensions: a plugin's `layoutExtensions` contribute a provider around the signed-in layout and an aside the layout renders beside its content (`AppLayoutProviders`, `AppAsideOutlet`). Both templates render them and register the Agents plugin only, with no Agent page code; Examples drops its copied `nocobase-agent-chat` block, its Agent pages under business navigation and the hard-coded header chat button. Applications that copied the block before should delete it (and the code mounting it), or keep it with `agents({ headerAction: false, panel: false })`.

- a6b9b74: System keys act as no person: a record access can be declared `personal` (the built-in "records I own" and "records I created" are), and a key scope marked `personless` gets no records from default access or sharing rules that select by one, while restriction rules still apply; sharing rules refuse subjects a subject type keeps from being shared with (`filterShareable`), which the users plugin uses to refuse service accounts. Permission Sets can be protected by key prefix, so every process protects a system key's hidden set, including one another process created later.

  A system key's data scope may be limited to chosen records the person giving it can see (`GET /api/apiKeys/scopeRecords`, the permission table's "Selected records"), checked again on the server; every record or records of another person are refused. Permission changes are serialized per key and written with their activity in one transaction. Owners must be active members, and owners are told a week before a system key expires. Idle disabling follows the rule each key took when it was created or rotated, and rotating clears the last reminder. Managed keys are only viewed, disabled or deleted by administrators; notices to their manager are stored and delivered again until taken. `adopt` takes the key to adopt, keeps its own scope and runs in one transaction. The system key and members' key lists filter and page in the database. Permission check shows a key's state, what it covers and the records it keeps, refuses everything for a disabled or expired key, and opens from a personal key's detail too.

- a6b9b74: Move the Roles and permissions pages out of the application templates into `@nocobase/app-plugin-authorization`. Its client plugin now registers them in the System settings' Accounts and permissions category, with the Roles and Data rules tabs, the role editor and Default access; an application passes its page catalog, business objects and page titles through the plugin's `pageCatalog`, `workspace` and `pageTitles` options, or leaves the pages out with `routes: false`. Other packages extend the page through `authorizationSettingsToken` from the new `@nocobase/app-plugin-authorization/client/settings` entry point: `pageTabs` adds a top tab, `ruleTabs` a kind of data rule and `roleTabs` a tab of a role's detail. Default access now registers its tab under Data rules this way. The tab bar shows only the tabs the viewer may open. Route names, paths and settings ids are unchanged, so links and existing grants keep working. The templates drop their copies of these pages, components and tests, and the upgrade guide describes the move.
- 1048669: Document table-keyed authorization policies, role assignments, sample data, and workflow management. Support action-specific scope captions by slot key, and keep template route tests compatible with application settings registration.
- 9e5690b: Include Workflow management in the Default application's System settings from the start, with Definitions and Executions tabs for administrators.
- a6b9b74: Replace the App Foundation overview with a Plugins page under System settings › System (`/settings/plugins`): the plugins an application uses, their versions and states, grouped as enabled and not enabled, with the plugins needing attention first and the commands that enable, update or disable each one. It reads `GET /api/foundation/plugins`, and both the page and the API require the new «Plugins · View» settings item (`foundation.plugins` / `read`) instead of unrestricted access. A plugin that ships only a CLI entry counts as enabled when the application's `cli/plugins.ts` registers it, and the disable command lists separately the enabled plugins that need it and those that only use it optionally. The earlier `/settings/foundation` and `/settings/capabilities` addresses open the new page.

  Removed: the capability overview, the Features and extensions guide and all of its detail pages, the source, API and database scans with their evidence, module matrix and record counts, the saved snapshots and background scan, the `foundation modules build` command and its `afterServerBuild` hook, the `foundation` configuration section with `FOUNDATION_SCAN_ON_START`, the `page:capability-guide` grant, and the `./capability-guide`, `./cli`, `./config` and `./client/pages` exports together with `CAPABILITY_GUIDE_ACCESS`, `groupFoundationNavigation` and the client factory's options. A new migration drops the `foundationSnapshots` table. Both templates register `foundation()` without options, no longer register the plugin's CLI or its configuration section, and the default template's home page no longer shows the built-in capability cards.

- a6b9b74: Register the Foundation overview and capability guide as system settings pages. The overview moves to `/settings/foundation` with a redirect from its previous address, and capability guide links keep their existing URLs. Without `settingsGroup` the pages join the built-in System category.
- 0894734: Guide application development agents through adding lifecycle instance controls, record-scoped authorization, and auditable recovery actions.
- ccf46fd: The permission editor lets a scope slot that reads another business object follow that object's View, so each object's data scope is set in one place, and greys out the checkboxes of public menus.
- ccf46fd: The UI Library catalog describes `permission-editor` with two tabs: Menus, which only decides what the role sees in the sidebar and flags checked pages whose objects it cannot view, and Business objects, where each object's actions and view scope are set once and apply in every menu that uses it.
- 1048669: The system settings guidance describes the role editor's three tabs (menus, business objects and system settings pages) and says to give every governed collection a title, which labels its data scopes in the role editor.
- 1048669: The system settings and authorization guidance describe the role editor's Menus and Business objects tabs and how a page declares the objects it uses without granting them.
- ccf46fd: The UI Library catalog describes the `permission-editor` with up to three tabs: Menus, which only decide which business menus a role sees in the sidebar; Business objects, where each object's actions and View scope are set once and other actions follow or narrow it; and System settings, where each settings page's actions are set without data scopes. It also installs `permission-editor-model.ts`.
- 1048669: The application templates' first-read instructions now state the permission rules generated applications broke: business-object IDs differ from table names, operations use short titles such as View and Create, a Create hides only its own scope slot and keeps its related-record scopes, and a duplicate business key answers 409 through a unique constraint.
- a6b9b74: Support opening personal settings in a dialog over the current page with client.personalSettings.openMode. Personal settings pages and their plugin routes can also be opened directly under /me.
- a6b9b74: Group personal settings into Account and Integrations, with a Preferences entry and palette icon under Account and personal API keys under Integrations.
- 1048669: Saving a role keeps every scope it has on other objects' records while that object's View is off, so opening a seeded role and saving it, or only renaming it, no longer clears them; the editor shows the stored value read-only with "Needs X view" until an administrator turns that View on. The authorization guides explain how preset roles grant the View of the objects their operations read.
- 1048669: Match a page to its primary business object by ID unless the app explicitly maps the page. Document how to configure the three role editor tabs, translate action descriptions and scope titles, and verify scoped access.
- 1048669: Keep template navigation tests compatible with application menu and account routes. Document how to assign existing users through User management, provision demo accounts, and configure lifecycle storage and test composition.
- 1048669: Document how to create demo accounts with roles through the Users service in sample data, that `db reset` needs `db sample` afterwards to build service-registered sample data, and the primary key types of the lifecycle log tables.
- a6b9b74: Ship the User management pages with `@nocobase/app-plugin-users`: registering `users()` now adds the user list at `/settings/users`, the New user dialog and the Edit user drawer to the Accounts and permissions category of System settings, with the same paths, route names, page access and behavior the templates had. The client entry exports `USERS_ROUTE_ID`, `USER_CREATE_ROUTE_ID` and `USER_EDIT_ROUTE_ID`, so an application can replace any one of these pages through `routeComponentOverrides` while the others stay the plugin's, and exports `UserForm` and `RoleSelection` for replacement pages. The templates no longer contain their own copy of these pages. An application created from an earlier template removes its `settingsUsers` route entry, or turns its customized copy into a route override, before updating; otherwise `/settings/users` is registered twice.

## 0.1.0-beta.70

### Patch Changes

- 2c66475: Describe the agent-picker's inline model settings and the agent-chat block's thinking level menu in the UI Library catalog.

## 0.1.0-beta.69

### Patch Changes

- b83a645: Update migration guidance for the default missing-source warning policy, strict validation, downgrade protection, and target-batch rollback preflight with recovery instructions.
- a727ebe: Preinstall plugins with their Skills, unregister them while retaining the development dependency, and use plugin remove for a complete uninstall. Create apps from Professional and Enterprise template packages by alias. Default preinstalls Web Push and its Skill for opt-in registration. Default preinstalls SQLite, PostgreSQL, MySQL, SQL Server and Oracle as development dependencies. Source configuration promotes the selected driver. Configuration checks, migrations and builds report missing production driver declarations and how to fix them. The application upgrade Skill covers Community to Professional or Enterprise and Professional to Enterprise while preserving existing plugin registrations and database choices.
- a1cfe45: Retire operation plans, intake uploads and text extraction, and their commands. Issue and sub-issue creation use their manual forms. Issue history still identifies changes made through a retired plan, and old run inputs remain readable.
- e90a91e: Render knowledge documents with the shared UI Library `markdown-view`: citation anchors, highlights, the hidden leading title and Mermaid diagrams are kept, `#anchor` links stay on the page and every other link opens in a new tab. The UI Library catalog describes the new `components` and `remarkPlugins` extension points of `markdown-view`.

## 0.1.0-beta.68

### Patch Changes

- c919343: Have the upgrade Skill target the `latest` dist-tag when the user only asks to upgrade and it holds a newer version, so applications created from a beta keep upgrading after the first stable release.
- d3f0c92: Add the reusable workflow version selector and match its definition-header appearance to the category tag.

## 0.1.0-beta.67

### Patch Changes

- a2474ed: Refer to the NocoBase 3 source branch as `v3`, its new name, in Skills references, the Agents documentation and the Distributed Skill.

## 0.1.0-beta.66

### Patch Changes

- 2bef6a7: Freeze complete, version-specific lifecycle parameters atomically with record creation, including business drafts. Keep instance parameters unchanged during edits, submissions, retries, continuations and worker restarts, and calculate state deadlines from state entry using the creation snapshot.

  Remove the deferred snapshot boundary and independent startup-proof mechanism while retaining creation request idempotency. Reject missing or invalid instance snapshots without reading current configuration. Preflight complete historical payloads before configuration or schema writes, prefer reliable creation evidence, and supplement formerly live historical parameters once from their bound version's upgrade-time configuration. Preserve submitted thresholds and actual historical times; reject lost fixed snapshots or malformed evidence.

  Update examples, parameter history, protected version editors and upgrade guidance. Custom LifecycleStore adapters must implement findRecords for bounded primary-key batch reads.

  Recognize released per-source parameter revisions when recovering verified creation usage, preserve original group revisions and remove obsolete read modes from the recovered payload. Complete released partial submission snapshots only with their missing live fields, marking only upgrade-time additions as upgrade origin.

  Expose default, configuration and upgrade parameter origins in schemas and instance details. Keep old definitions available and explicitly route new records to new behavior versions; old records can continue without waiting for completion.

  Preserve the released default-based behavior of early expenses when supplementing missing parameters, keeping their approval limits and waiting duration independent of administrator configuration.

- 2bef6a7: Lifecycle definitions can now have several versions. A definition declares `key` (the process it is a version of), `version` (a positive integer, unique within the key) and `definitionField` (the record field naming the definition that created the record). A definition without `key` or `version` is registered as its name and 1 with a warning; the next minor release requires them. Registration refuses a version already taken, a key that is another definition's name, versions of one key that differ in collection or record fields, two versions without a `definitionField`.

  `runtime.create()` writes the definition field in the same statement as the record, and no `set`, `accept` or creation value may write it. Every record operation, effect and continuation refuses a record bound to another definition, or to none, with the new `DEFINITION_MISMATCH` code (`FAILED_PRECONDITION`, with `metadata.bound`). Trigger sweeps only take their own definition's records through the new `IdleRecordQuery.match`. `boundLifecycle()` and `recordLifecycle()` find a record's definition from the process key or any version name, and `groups()`, `group()` and `groupStates()` list the versions and the union of their states. `RecordView` gains `lifecycle` and `definitionVersion`, descriptions gain `key`, `version` and `definitionField`, and `ParameterReadContext` gains `key`, while each concrete definition version owns its parameter contract and stored configuration. `LifecycleTestKit.create()` binds the record it inserts.

  The lifecycle and office flow examples and the procurement and onboarding examples declare `key`, `version` and `definitionField: 'lifecycleDefinition'` on every definition, and their record routes and services act through the definition the record is bound to. The lifecycle example's description route takes an optional `definition` to describe one version. Office flow extractions and dispatch tasks also use runtime creation so their binding, applicable snapshot and creation history share the business transaction. This adds the migrations `202611130002_lifecycle_example_definition_binding`, `202611130003_office_flows_definition_binding`, `202611130004_procurement_definition_binding` and `202611130005_onboarding_definition_binding`, which add a nullable `lifecycleDefinition` column to each lifecycle table and bind existing records to the only definition that table has had. The Skill's procurement and onboarding business examples carry the same changes.

- 2bef6a7: The workflow definition header in the Examples template names the selected version only in its version switch; the execution link beside the category shows the selected version's count without repeating the version. The lifecycle UI guidance in the application development Skill says the same.
- 2bef6a7: Clarify lifecycle behavior changes against the target main branch, allow definition removal after explicit user confirmation of retirement across deployment environments, and reserve merged definition identities after deletion when assigning new names and version numbers.
- 2bef6a7: `useLifecycle()` and the hooks `createLifecycleHook()` returns draw a record with the definition it is bound to rather than the latest version: with a record id they read the record first and describe `view.lifecycle`. `LifecycleClient.describe()` takes an optional definition name, sent as the `definition` query parameter.

  The lifecycle example adds a second expense version, `expenses-v2`, on the same table: reports above a new audit limit wait for an audit step. It reuses the first version's parameter groups and keeps its new `auditLimit` in a new `expenseAudit` group, so first-version reports resolve the same values as before. New reports start the second version; the sample data keeps reports of both. The expense list filters by the union of both versions' states (`GET /expenses?status=`), its metadata lists those states, and each report's page draws the version it runs.

  Workflow management in the Examples template lists each process once, by key, described by its latest version, with execution counts over every version. `GET /workflows/definitions/{workflowId}` takes `version`, and an id naming a version by its own definition name, as older links do, describes that version. `GET /workflows/executions` takes `version` with `workflowId`, and every execution carries its `definition` and `version`; records of several versions on one table are counted and paged by their binding. An execution detail describes the record's own version. The pages add a version switch kept in the URL, a version column and filter for executions, and a link from an execution to its version. A key registered by two workflow sources is refused at startup.

  The application development Skill explains when a change becomes a new version, how to copy a definition, the frozen parameter groups versions share, which entry points move and what to list at delivery, and how management pages show versions. The upgrade Skill adds the checklist for giving existing definitions a key, a version and a backfilled binding field, with a conflict list for records whose definition cannot be determined.

## 0.1.0-beta.65

### Minor Changes

- a4191df: Put every table row's actions in one "⋮" menu. Both templates ship `RowActions` (`#components/row-actions`), which draws the same icon-only trigger on every row and page, keeps destructive actions last after a separator, renders nothing when the viewer has no action, and keeps menu clicks from reaching the row. The prepared Users and default access lists, the list and edit example and the customer contacts example use it; account actions such as Disable and Revoke sessions are no longer buttons on the row, and actions columns show no header text. The development Skill makes the menu the default for a single action, for every record state and for administration lists, shows an action outside it only when the user or a confirmed design asks for it, keeps the actions column unpinned, and the component checker reports actions columns that render buttons or links, show header text or pin the column. Existing applications receive `RowActions` and the updated pages through a template upgrade; synchronizing the Skill does not change pages that are already built.

### Patch Changes

- 9f74da7: Clarify that the commercial multi-app template creates Main only and children are added on demand. Keep the template alias while removing multi-application scaffolding and appDirectories processing. Main consumes child deployment archives rather than source directories.

  Move multi-app scenario Skills out of the shared application guidance package; they are distributed by the commercial multi-app plugin.

- 44bf26a: Allow plugins to contribute an application-local synchronous ID implementation with asynchronous initialization while retaining the host ID provider and public service token. Select and cache the implementation on first generation, preserving early-resolved references without per-ID container lookups. Document initialization ordering and plugin-owned cleanup.
- cf13b3f: Support the commercial Main-only multi-app template alias with standard single-application creation and Skills synchronization. Keep commercial templates and plugins as licensed registry dependencies, scope private registry selection to NocoBase packages, and report recoverable installation failures without exposing credential settings.

## 0.1.0-beta.64

### Minor Changes

- 57912f1: Make phone layouts part of every application page from the first delivery: the application development Skill adds a phone experience guide (first screen, list cards, compact filters, one-row tabs, forms, overlays, touch and phone verification), replaces the old "the toolbar wraps and the table scrolls" acceptance rule, and updates its workflow, templates, examples and screenshot tool to match. The templates' `DataTable` gains `renderCard` to show rows as cards below 768px and a `DataTableSortMenu` for sorting without column headers; on phones it keeps the selection column's "Select all on this page" above the cards. `PageHeader` keeps a single action on the title's row and wraps several actions onto one row under a title that keeps at least 12rem, and `PageContainer` uses tighter spacing on phones, and `DataTableSortMenu` gains a `compact` icon form, so a list's search, filter and sort share one row above the first card. The Examples list examples and their published Skill copies now show phone cards, and the customer list demonstrates a phone filter sheet with the applied count. Overlay forms guard unsaved changes with a navigation guard, so Cancel, the close button, Escape and browser back all ask before discarding, and the list example shows how to render one set of filters inline and in the phone sheet without duplicate IDs. A confirmation, dialog or sheet opened inside another overlay now renders its own backdrop, so taps no longer reach the form below it. A record page's parent arrow now returns to the same list view, search, sort and page after its detail or edit URL is reloaded: the templates add `useAncestorSearch`, which takes only the list's declared keys (such as `TABLE_URL_KEYS`) from the current URL when no list visit is recorded, and `useListTabs().source` falls back the same way. `DataTableSortMenu` now requires `getColumnLabel`, so the phone sort menu never shows raw column ids, and `DataTable` accepts `sortableColumns` (passed on by spreading `useTableUrlState`), so headers and the sort menu offer only the sorts the URL accepts. `DataTable` and `ListFeedbackActions` accept `filtered`, so "Clear filters" stays beside a list's controls while filtered results show, not only when nothing matched, and the phone "Select all on this page" checkbox is named once instead of twice. `DataTable` now lays out a list's controls itself: pass the search box as `search`, each filter as a `DataTableFilter` in `filters` with `filterCount`, and `getColumnLabel`, and they share one row, with the filters inline from 768px up and, on phones, behind an icon "Filters" button that shows the applied count and opens a bottom sheet, next to an icon "Sort" menu. Phone cards show the row's actions column, through `renderCard`'s new `card.actions` or in the card's corner when a card does not place it, so a card always offers the row's menu (`actionsColumnId={null}` opts out). `RouteDialog` and `RouteDrawer` accept `dirty`: while a form is dirty, or once the user has typed in the overlay's form, closing, Cancel, Escape, browser back and links ask "Discard changes?" first (a saved draft does not switch the question off) and a reload gets the browser's warning, while the save's own navigation leaves without asking. On desktop each `DataTableFilter` sits in a compact slot of its own, so filters share the search row instead of taking a full row each; the new `DataTableSearch` is a search box with the magnifier inside that applies as typing pauses and on Enter, without a separate search button. `PageHeader` accepts an `eyebrow` shown from 640px up and clamps its description to two lines on phones, and `DataTable` accepts a `summary`, such as a result count, that ends the toolbar row on desktop and sits above the pagination on phones. `RouteDialog` and `RouteDrawer` now ask before discarding typed input on their own: once the user has typed in a `FeedbackForm` inside one, every way out asks first, whether or not the page passes `dirty` and whether or not it keeps a draft; `dirty` only adds changes no typing reports, an untouched form or a read-only drawer closes at once, and the save leaves without asking. `FeedbackForm` accepts `values` and `savedValues` (React Hook Form's `getValues` and the stored record), so an enclosing route overlay asks before discarding whenever they differ, including a restored draft and a Select, date, relation or upload field that fires no input event, and not once the values are changed back. The overlays also protect a plain `<form>` inside them, comparing its fields and Select-like widgets with how they were before the user first touched them, and the application development Skill's component checker now rejects a plain create or edit form, a `FeedbackForm` without `values` and `savedValues`, and a `dirty` derived from a draft or storage, with no exception marker allowed. A navigation guard now receives how the navigation started (`push`, `replace`, or `pop` for browser back and forward), so a route overlay lets only a plain form's own save through and keeps asking on browser back and before a reload after a save that failed or was rejected. `RouteChildPage` now asks the same question as the route overlays before its back button, breadcrumbs, links and browser back while a form inside has unsaved input, and warns before a reload; the shared logic lives in the new `discard-guard` component. The component checker now also rejects a `FeedbackForm` without `values` and `savedValues` in a route overlay or `RouteChildPage` whose state is kept in `useState`, and an `OwnDiscardQuestion` in a file whose own navigation guard does not read an unsaved state, such as one that only blocks while a save runs, since a kept draft never replaces the discard question; the Examples batch-change dialog now compares its new value with the blank one. The checker credits a form only with the discard question of its own component, a component rendering it or a hook it calls, and judges a guard by its code, never by its comments or strings, reading a guard passed as `controller.guard` through the object its own component holds. After a save fails with a server error or a lost response, the Examples forms no longer lock the person in while the outcome is unknown: Cancel stays enabled, every way out asks before discarding the input, and discarding leaves, while the operation key stays for the same retry; the Skill states that only a save in flight blocks leaving.

### Patch Changes

- d88875e: Configure per-disk upload limits through Drive, validate issue, comment and conversation attachments with shared File helpers, and use the same limits for issue, comment and conversation upload checks and messages.

  Conversation attachment size errors now use `FILE_TOO_LARGE` in the `file` domain instead of `UPLOAD_TOO_LARGE` in `agents`. Online Agent attachment reading follows the stored disk limit.

  Upload limits are embedded in the page’s public configuration, so client startup requires no separate upload-policy request.

- d6c02a8: Describe the updated issue-table UI Library item, with status shapes, extra columns, group rows and a compact phone layout, in the generated application guide.
- 57912f1: Correct the route overlay registry dependencies in the generated application guide.
- 57912f1: Explain in the database and application development Skills that `upsertOne` needs a non-empty `update`, and that a seed creating a record only when it is missing checks `exists` before `createOne`, so generated sample seeds no longer stop the first start with `update: {}`.

## 0.1.0-beta.63

### Minor Changes

- 79b40cd: Add `announceDataChange` and `scopes` for `useListData` so a confirmed create, edit or delete updates every list, detail, card and count that reads the same data the next time it is visible. The Examples Projects page adds search, name sorting, a total card and detail deletion as the runnable reference, and the development and upgrade Skills document the contract.

### Patch Changes

- 55071f3: The application and plugin development Skills tell an agent to find a menu, popover, select or dialog trigger by its ready state, such as `findByRole('button', { name, expanded: false })`, before clicking it in a jsdom test, so a test does not click a trigger that is still mounting and fail only under CI load.
- 77ed1dd: Document rendering the notification logs block without its own heading (`showHeading={false}`) when it is a tab of the notification settings module, and refresh the UI Library catalog entry for the block.
- 03fac04: Make the notification template page readable for administrators. Template details open in a drawer with an address of their own (`/settings/notifications/templates/:templateId`; older `?template=` links redirect), the filters form a compact toolbar showing display names, cards are grouped by category and open on click, and the copy avoids technical wording. Template registrations accept translation keys (`{ ns, key, defaultValue }`) for every administrator-facing field, translatable channel, channel type and source names, and a `localeMode` field; `combined` marks a message that carries every language, so the preview offers no language choice. Otherwise the preview starts in the interface language and lists language names. `NotificationTemplateView` text fields are now `string | { ns, key, defaultValue }`. The Users invitation and the notification example registrations are translated and the invitation declares `localeMode: 'combined'`.

## 0.1.0-beta.62

### Patch Changes

- 8be5180: Describe the Database Explorer card that a new Default application's System settings now shows beside App Foundation.

## 0.1.0-beta.61

### Patch Changes

- f24a673: The UI component checker now reports native and shadcn `Input` date and date-time inputs with date picker advice, and the application development Skill documents how to compose and reuse an application-owned `DatePicker`. The Examples work calendar picks holiday dates from that `DatePicker` instead of the browser's native calendar, and both templates ship its Clear label.
- f2512ff: Remove the development annotation toolbar from Examples applications and clean up its development configuration and screenshot defaults.
- 7d970d6: Group application realtime broker selection and implementation options under realtime.broker, preserving the local default and service-level settings. Reject legacy adapter/redis paths with migration guidance, and validate explicitly configured brokers without filling missing adapters from template defaults. Redis deployments must upgrade the host and matching commercial plugin together and migrate code defaults, YAML, environment mappings and configuration scripts; rollback must restore matching configuration.
- bb1dff2: **Breaking configuration migration:** Concurrency, Jobs and Queue now declare named configurations under `backends`, with `default` selecting a name in that map. Move all direct entries into `backends` in both YAML and application-owned configuration factories. Legacy, unknown and mixed top-level fields are rejected even when unused; Queue no longer ignores `connections`, `worker`, `jobs` or invalid defaults with a Memory fallback. Preserve existing adapter names, connections, namespaces, persistence paths and business resource names; no Redis data migration is required.

## 0.1.0-beta.60

### Patch Changes

- ca21461: Provide authorized parent navigation on desktop and mobile, and standardize detail and edit page generation with source-list state and safe direct-entry fallbacks.
- 7c25f88: Clarify how application code connects real loading state to the standard feedback components and distinguish template, generated-app, and published-install validation.
- 7c25f88: Bind plugin peers to the shared client runtime version at release time and keep generated application session and draft-protection tests aligned with permission rechecks.
- 7c25f88: Preinstall task progress in both application templates with its translations, show an unknown amount of progress as a faint full-width bar instead of a segment that reads as a fraction done, synchronize the published customer contacts Skill example with its source, and document the standard recipe for a new business list page.
- 7c25f88: Show long operations honestly: uploads show a delayed indeterminate wait with a long-wait note, real cancel and retry, and abort when the page closes; background jobs and exports show real progress or an indeterminate bar instead of an invented 0%, keep failures recoverable, say they continue after leaving the page and show where the result is.
- 7c25f88: Keep issue, sub-issue and project dialog actions translated when the application hosts their route containers.
- 7c25f88: Preserve unsaved forms during permission rechecks by blocking departures and invalidating pending closes until authorization settles. Conceal disconnected confirmation portals and keep Projects rich-text editor effects safe when hidden content reconnects.
- 3d28bff: Remove default page Refresh actions from shared application guidance and examples while preserving write updates, contextual read retries, and live progress updates.
- 7c25f88: Keep inactive background lists silent on direct child-route visits and start loading feedback only when their query resumes.
- 4d30aa6: Reduce template test setup and teardown by reusing application fixtures while keeping client identities and business test data isolated.

  Synchronize the runnable procurement and onboarding Skill examples with the optimized template test fixtures.

- 7c25f88: Let child page, dialog and drawer routes declare their presentation so the application opens that container before the page module, its authorization check and its data arrive, keeps waits, denials and a module-only retry inside it, and leaves undeclared routes and route component overrides on their own containers.
- 4676817: Align dialog footer link and native button actions consistently, allow long labels to wrap, and document source reconciliation for existing applications.
- 7c25f88: Share the route container contexts through `@nocobase/app-client/route-containers` so plugin dialogs, drawers and child pages open in the container the application shows while they load, keep a hosted child page's layout classes, and declare presentations for the remaining Examples and plugin overlays.
- 7c25f88: Announce each list wait once and per query: a retry after a refresh failure on the Roles page is no longer announced twice, a search or page that replaces a pending one restarts its own loading delay instead of inheriting an earlier long-wait note, first-load and next-page statuses sit outside their busy regions, and the Repository example CRM list uses the shared loading, refresh and retry feedback.
- 7c25f88: Give tables, lists, summary cards and pickers the shared pending timing: list loading and retry appear only after the display delay, same-query refreshes keep rows with one delayed refresh indicator, a new query keeps the table's geometry without showing previous rows or totals, a picker no longer shows a previous search's options as matches, and the long-wait hint on pending buttons no longer blocks the controls it covers.
- 7c25f88: Add shared delayed loading feedback and stable pending buttons, preserve submission protection in user forms, and document source migration for applications and Registry consumers.

## 0.1.0-beta.59

### Minor Changes

- 9998ac4: Organize application administration as one System settings sidebar entry that opens a home page of cards grouped by category, with URL-backed tabs inside a module. Route navigation accepts an optional `description` that the settings home shows on each card, and App Foundation declares one. Existing settings URLs, route ids and authorization stay unchanged; updating dependencies alone keeps an existing application's navigation, so reconcile the application-owned navigation transform, routing, settings pages and locales with the `nocobase-app-upgrade` Skill's System settings navigation guide.

### Patch Changes

- 3681eb0: Provide a permission-protected, read-only notification template directory with synthetic previews that reuse business send renderers, plus application integration and source upgrade guidance.
- 9998ac4: Preserve unsaved page state during permission rechecks, keep leave protection active and conceal page overlays while access is pending, and keep settings navigation tests working after an application is renamed.

## 0.1.0-beta.58

### Patch Changes

- de91b90: Include the agent chat with details recipe (`agent-chat-details`) in the UI Library catalog, including its shared installation directory and integration slots.
- c26c3c8: Describe the agent chat workspace (`agent-chat-details`): one component for a full page and the side panel, laid out by its own width, with narrow application slots.
- c36beac: Move theme settings into the account menu in both application templates, preserving color modes, theme presets, and saved preferences.

## 0.1.0-beta.57

### Patch Changes

- 726ecfc: Document bounded realtime reads, demand-driven API work, request-log measurement and deterministic browser testing practices.

## 0.1.0-beta.56

### Minor Changes

- 237a192: Add a four-step employee onboarding example with private recoverable drafts, complete server validation, atomic employee creation and reusable Skill resources.

### Patch Changes

- e9256f4: Automatically check required commercial plugin and database driver access through the pkg-v3 registry and install compatible authorized packages without prompting. Route knowledge base requirements to the existing knowledge plugin and its installed documentation. Report unavailable access in the conversation while continuing independent work.
- 5e32117: Provide business concurrency interfaces with shared errors and application-owned native Mutex instances. Support unbounded ordinary acquisition, native single and bounded attempts, acquisition-only cancellation, optional renewable lease durations accepted and ignored by local Mutex, no-argument Executors, strict named configuration and public managed-instance extension tools. Keep business results independent of automatic cleanup failures and actively release confirmed occupancy during application-owned shutdown.

  Expose managed-instance contracts and tools through the single Server entry, with the built-in Mutex implementation organized under its own internal directory.

  Keep local Lock and Executor ownership until explicit release, actual runner settlement or instance shutdown. Managed lease tools do not own TTL timers or renewal; preserve public duration validation and native bounded acquisition. Separate confirmed Lease registration from per-request acquisition observation, track in-flight completions in the owning instance, and keep Mutex adaptation private without changing business APIs.

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.

## 0.1.0-beta.55

### Minor Changes

- f5703e1: Add a runnable customers and contacts example with scoped relation selection, transactional batch assignments, native authorization tests and synchronized adaptation references.
- a9872cc: Add a runnable procurement request example with scoped references, exact amounts, atomic parent and line saves, editable applicant quote snapshots with current catalog comparisons, designated reviewer transitions and synchronized adaptation guidance.

### Patch Changes

- a56182e: Clarify paused and active list loading states, correct the delayed refresh indicator example, and add overlay transition acceptance checks.
- d3f0c92: Present concise, theme-aware list feedback for loading, empty data, unmatched filters, denied access and request failures, preserve prior results after failed refreshes, and include target-guidance discovery, source reconciliation and verified completion in the existing version-selected template upgrade workflow.
- d3f0c92: Show each built-in list state with a matching icon and one concise line, keep recovery actions in existing controls, retain prior data after refresh failures, and show loading instead of previous-query results while a new query is pending.
- 4a2c960: Plan pages, data, endpoints and permissions together before implementing a complete application or feature. Let routine CRUD pages use the lightweight workflow while retaining internal reviews for complex interactions, and verify complete user operations instead of treating backend tests or design documents as delivery.
- 3402d7e: Add a runnable project list and edit example with persisted data, native authorization, submission recovery across reloads and deleted records, and synchronized Skills source checked for drift.
- e4ff32a: Rename the unpublished Mutex adapter to @nocobase/app-plugin-concurrency and add its application-owned service token, Provider, strict named configuration and pure configuration factory. Default and Examples explicitly register the plugin and its in-process Mutex configuration. Install the compatible concurrency core and host peers; the default remains process-local and does not coordinate multiple instances. Server APIs, including deliberate low-level Mutex construction, are exported from /server; configuration uses /config. No library-style package-root export, private implementation subpath, app-server concurrency subpath or old-package alias is provided.
- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

- d3f0c92: Clarify that the permission-gated list create action stays in the page header when a list is empty.
- 5ce4a7c: Move the Redis/BullMQ Queue backend to the Server-only commercial `@nocobase/app-plugin-queue-redis` plugin. Applications using Redis Queue must install and explicitly register that plugin and retain the same Redis target, namespace and logical queue names. Memory remains built in and both templates now declare only Memory. Common configuration is always validated; an unselected Redis declaration no longer requires its implementation, but selecting Redis without it fails explicitly without falling back to Memory. Backend implementations register through the new public runtime contract before host setup. Remove `QueueService.registerBackend()` and OSS Redis identity exports; migrate factories and identity imports to the commercial plugin. Jobs and recurring schedules are unchanged. Coordinate release order: publish the additive OSS API, then the compatible commercial plugin, before shipping this removal. Rollback requires a compatible OSS/plugin/application composition set, not uninstalling the plugin alone.
- d3f0c92: Remove the generic Page access description from both templates while keeping role permissions unchanged.
- b6934ad: Expose notification email configuration helpers from `@nocobase/app-plugin-notification-providers/config` and mailer contracts and validation from `@nocobase/mailer/config`, without loading sending runtimes. Preserve notification validation, optional private environment mappings and application overrides. Migrate application templates and configuration examples to the new import. Freeze and deprecate the published `@nocobase/app-server/mailer` API while retaining existing behavior for applications that still depend on it.
- e6af70d: Remove unused route-override and source-extension entry files from application templates. Document explicit opt-in route overrides and preserve existing application customizations during template upgrades.
- a56182e: Share reference-aware UI design and acceptance rules between application and plugin development. Preserve application-owned design decisions and authorized page exceptions across tasks, compare original references during review, and clarify installed dialog footer ownership and scrolling verification. Require component selection and source review, and ship a targeted JSX checker for duplicate native interactions with narrowly documented exceptions. Bind exceptions to adjacent elements without interpreting rendered JSX text as comments.
- a9872cc: Keep procurement actions disabled until saved versions finish refreshing, and preserve conflict feedback across refreshed editors.
- a56182e: Correct the submission example to record failed form submissions and revalidate corrected fields while retaining the submission lock before asynchronous validation.
- d3f0c92: Keep table headers and existing controls visible while list feedback appears in the table body, and retain same-query rows alongside refresh-failure messages.
- 38ad946: Clarify asynchronous UI continuity and transition verification, and document file upload components, unsaved form protection, and content URL handling in the application development skill.

  Continue frontend implementation after presenting the reviewed design without requiring routine user confirmation.

## 0.1.0-beta.54

### Patch Changes

- 07b14c0: `pnpm build --tar` also packs the application's `Dockerfile` and `Dockerfile.dockerignore` when it has them, so a server builds the image from the release archive alone with `docker build --build-arg DIST=prebuilt .` in the extracted directory, without the sources or a registry.
- 451bf75: Locate editable validation errors in form layout order, preserve input on failed submissions, and provide accessible field feedback with a source reconciliation guide for existing applications.

  Show validation reasons beside their fields or groups without a top summary, preserve automatic error focus, and retain safe form messages for unmapped failures or unavailable focus targets.

- 809ec42: Use standard top tabs, compact checkbox groups, menu routes and global grant-status filtering in the role permission editor while preserving independent scope drafts and save behavior.
- 4beef1b: Allow App-local plugins for code reuse and modular organization without requiring publication, and fix the plugin Skill's CLI testing example when using published npm dependencies.
- 2b26601: Recover invalid list pages after deletions while preserving filters and ordering, isolate stale reads, and document source upgrades for customized applications.
- abeba35: Keep list sorting, page size and source tabs consistent when returning from details, reset invalid browsing state safely, and document source reconciliation for customized applications.
- e3d9a52: Prevent overlapping form submissions with a shared submission controller and preserve operation identifiers across uncertain retries. Standard Repository writes can commit operation receipts atomically with business data and replay successful results for 24 hours after checking current access.

  New application templates require operation identifiers and install receipt storage and bounded cleanup. Existing applications must reconcile the provider, migration and copied form sources, migrate their callers, and then enable strict mode; updating dependencies alone does not activate protection. Custom actions must explicitly join the receipt transaction and provide current authorization and result visibility checks. Cross-connection and unadapted external side effects are outside this guarantee.

- 94b6e75: Keep workflow node configuration controls icon-only with accessible labels and hover hints, preserving space for node titles and clarifying workflow UI guidance.

## 0.1.0-beta.53

### Patch Changes

- 82aa791: Create plugins directly in an existing application's `packages/` workspace without a NocoBase source checkout. Resolve generated dependencies against the application's installed versions, preserve workspace settings, connect the local dependency, and report application edits and resolved dependencies in the JSON generation plan. Keep runtime registration explicit and preserve source-repository generation.

  Support custom scoped `app-plugin-*` names in generation and plugin management. Keep package-manager progress on stderr so `create-plugin --json` always prints one result document. App-local generated plugins are private by default.

  Preserve application configuration during failed plugin generation with staged atomic replacements and rollback backups. Reject plugin names already declared as optional dependencies and resolve runtime-provided dependencies through pnpm symlinks.

  Keep generated plugins and committed application configuration when temporary-file cleanup fails, report remaining directories on stderr, and preserve the original error if generation already failed.

- df09e63: Ship plugin development guidance with the App's installed Skills, reserve its existing name for @nocobase/app-skills, and guide upgrades through verifying the project replacement before retiring old global installations. Update application and plugin entry points to use the version-matched project Skill.

  Synchronize project Skills as real copies, exclude dependencies installed inside executable examples, and preserve the targets of older project links during migration.

## 0.1.0-beta.52

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- 7770b46: Support internal workspace packages while keeping the application at the project root. Generate workspace package patterns, build dependencies before client compilation, watch reachable internal sources, and document independent package checks and deployment exports.
- 7770b46: Provide a runnable internal workspace package example with declaration watching, clarify the single-application layout, and fail package checks when an internal package lacks its check script. Keep the public development listener available during server restarts so shared-source HMR requests can wait for the replacement backend.
- 54af55a: Preserve visited parent list searches and pagination when returning through breadcrumbs or the default back link, resolve role editor return links against their parent route, and document source upgrades for existing applications.

## 0.1.0-beta.51

### Patch Changes

- 25e7bd3: Make Member a visible, editable creation default and honor explicitly empty role lists. Initialize new person accounts transactionally across existing creation paths. Preserve existing Member grants and users through a new transactional seed before removing the global assignment, without restoring later role removals. Keep protected administrators and authenticated account basics unchanged.

  Stop old account writers and upgrade Authentication, Authorization, and Users together before applying database tasks and reopening traffic. Existing applications must also merge the updated template user pages and translations; plugin upgrades do not replace application-owned source. Restore a database backup with matching old packages if rollback is required.

## 0.1.0-beta.50

### Patch Changes

- 0c34e7e: Organize application tests by client, server, database, CLI and project source domains, with separate jsdom and Node Vitest projects. Keep browser tests in Playwright, run Node suites sequentially, use real application fixtures in home, inbox, sidebar permission and layout tests, and update the bundled testing guidance and commands.

  Replace mocked authentication, permission hooks and article/numeric API clients in existing template tests with real application, cookie and database fixtures. Verify actual session revocation, persisted permission changes, successful retries and saved article contents. Keep deliberate network failures and delayed responses at the transport boundary.

## 0.1.0-beta.49

### Patch Changes

- 2e5823a: Register Knowledge indexing configuration and both vector database types in the application templates, document their deployment settings, and guide application development through the supported configuration contract.

## 0.1.0-beta.48

### Patch Changes

- 58531da: Support plain HTTP origins when creating session and upload identifiers or copying text. Provide shared browser UUID and clipboard helpers so draft, submission and invitation actions work without secure-context APIs.

  Document capability checks and user-facing explanations for secure-context browser features, require HTTP-compatible UUID and copy actions, and return an explicit copy result for localized recovery UI.

## 0.1.0-beta.47

### Patch Changes

- 39fa974: The chat's headless entry tells a panel which kind of agent it shows: `resolveChatAgentMode`, `configuredChatModes`, `agentsOfMode` and `chatAgentMode` split the catalog into the online agent and runner agents, and `useChatPanel()` carries `agentMode` with `setAgentMode` for a panel that switches between them. `GET /api/agents/conversations` takes `mode=online|runner` to list one kind's conversations. `ChatProvider` takes `memoryScope` (the signed-in person's id) and remembers the agent a new conversation last went to in `localStorage` (`lastAgentId`, `rememberAgent`, `readLastAgent`, `rememberLastAgent`); `newConversationAgent` takes it as a third argument, ahead of the person's and the team's defaults. Every addition is optional, and a panel that passes none of it behaves as before.

  The UI Library catalog in `nocobase-app-development` describes the updated `agent-chat` and `agent-composer` items: the panel's mode switch and the agent last used, and context chips that open a preview of what they carry.

- 9c20e2d: Add Demo Mode for isolated demonstration deployments, enabled by the boolean `NOCOBASE_DEMO_MODE` environment variable or `demoMode.enabled` configuration and disabled by default, with application-owned repeatable datasets, full business cleanup, reusable visitor accounts, application-scoped quick sign-in redirects, progress reporting and daily scheduled resets. Track applied credentials across restarts so reset preserves unchanged sessions and applies password changes.

  Provide request-scoped write protection with logical-collection exceptions while preserving business authorization. Expose permission-gated data management, revision-safe policy APIs, CLI commands and composable settings components.

  Support optional official Agents integration with a persistent simulated model, application-owned Agent simulations and explicitly authorized online conversation policies. Preserve existing global defaults and disable the owned model when Demo Mode is disabled. Document raw OpenAI JSON and streaming response contracts. Non-AI applications can use demo data without installing Agents. Publish structural service contracts and browser-safe shared types.

  Publish a task-focused integration Skill with capability prerequisites, an executable non-AI example, settings-based management authorization and application-owned datasets and cleanup. Distinguish ordinary sample data from dedicated demo deployments, use automatic daily reset defaults and keep customization and simulation guidance conditional on the requested demo.

## 0.1.0-beta.46

### Patch Changes

- 0c5c4ff: Isolate language sessions and all default authentication cookies by the complete public application mount path, including root and nested applications. Preserve port isolation and explicit cookie configuration. Fix template root-path configuration and share a cookie-name-safe path encoder.

  Visitors using default authentication cookie names must sign in again after upgrading. Old cookies and server records are neither migrated nor deleted; records expire normally, and rolling back can recognize old logins again. Explicit names and prefixes remain unchanged and must be unique across applications with overlapping paths.

  Existing applications must merge the updated `server/config/session.ts` and root-path handling in `server/config/app.ts` into their own source as well as upgrade dependencies; dependency updates alone do not replace copied template configuration. See the application cookie isolation guide in the upgrade Skill for the exact edits and verification steps.

- 6e3d66e: Clarify how application-owned permission workspaces map independently assignable business operations to actual UI controls, server enforcement and data scopes, including compatibility requirements when splitting existing actions. Align the settings guidance with checkbox-based draft editing.

  Allow applications to hide created-record range selectors while retaining registered policies, name related-record ranges per action, and localize filter field captions by collection in both templates.

- 6e3d66e: Present role permissions as compact ordered action tiles with checkboxes, descriptions and named data ranges while retaining the original category navigation. Keep the visible catalog in application-owned composition, require explicit settings opt-in plus a real configuration page and registered server action, omit the default System and tools category, preserve undisplayed grants, and update the permission Registry integration and agent guidance.

  Render page access using the application's actual menu hierarchy, with independent page checkboxes, disclosure-only structural groups, ancestor-aware filtering and preserved non-menu page grants.

  Use checkboxes consistently for page, business and settings permission drafts and the enabled-only filter, retaining separate scope selectors and explicit host Save.

  Refine menu permission trees with compact aligned rows, subtle hover and focus feedback, restrained group headings and fewer nested borders.

  Keep page-access trees limited to business pages. Group actual system-settings pages and operations under Configuration permissions, explain the boundary, and preserve existing grant identifiers and values.

  Remove the global default-data-scope shortcut from role editors; retain its dedicated Permission management tab.

  Keep multi-scope action tiles at stable widths, show default-rule explanations visibly, and let applications classify individual composite configuration actions by their actual pages while retaining native filter editing.

  Group default data scope controls under one heading per operation and reuse application-owned business captions across role and default-scope forms without rewriting stored rules.

- 0c5c4ff: Store language choices separately for each application's full mount path so applications on the same origin retain their own defaults and preferences. The previous shared choice is left untouched and no longer read; after upgrading, each application starts in its default language until the visitor chooses again. Update the screenshot tool to preset the application-specific language choice.
- 6e3d66e: Require a reviewable operation-to-permission map and independent UI/API authorization checks when building new applications.

## 0.1.0-beta.45

### Patch Changes

- e913522: Add notification upgrade planning and acceptance guidance for TestAdapter removal, class-based channel extensions and deprecated configuration compatibility. Cover application-owned forms, log pages, permissions and E2E fixtures while preserving send contracts, delivery identities and historical records.
- 99b5ad2: List the new `task-center-ui` block in the UI Library catalog: presentational components for a personal task center layered as source, subject, status and task cards, with per-type summaries, one-type batch selection and a detail drawer whose form the task's business supplies.

## 0.1.0-beta.44

### Patch Changes

- d3d4c5d: Preserve standard settings list position across details and edits, display localized role names, and support scoped member configuration with a safe return destination. Keep unsupported workflow ordering static and document the shared navigation contract without changing stored permissions or business configuration.

  Provide contextual setup readiness components and a live required-role membership adapter in both templates, with typed unavailable states and safe configuration links. Guide builders to connect feature-specific initialization checks to authorized business services without startup scans, automatic grants or fabricated relationship defaults.

  Explain empty user and role lists when creation is unavailable, report the specific completed account action, and distinguish invalid requests and generic data conflicts from retryable failures without changing permissions or discarding input.

  Simplify user management to one edit drawer for basic information and roles, with underlined names as the edit entry and inline account controls, a searchable role picker, one atomic Save and shared leave guards. Preserve legacy URLs and resolve return paths from the actual route mount so remapped settings pages retain their list context.

  Allow user profile fields and submitted role scopes to be updated in one transaction, requiring each affected action independently and preserving omitted scopes and legacy profile-only callers.

  Keep localized pagination summaries on one line with content-sized widths and wrap complete control groups at narrow widths, preventing Chinese labels from splitting under desktop table layouts.

  Use quiet, consistent outlined account-action buttons and semantic green enabled/gray disabled status badges in user management, keeping existing action confirmations and authorization.

  Standardize clickable record fields through RecordLink: foreground text at rest, an underline on hover, and visible keyboard focus. Reuse it for user, role, data-scope and example workflow record links while preserving native navigation and list query context.

- f152ed4: Document shared compact workflow diagram presentation, auxiliary route discovery, and execution history semantics.
- f8f64ad: Use the notification channel `type` discriminator in application configuration examples and explain its compatibility with `provider` in application development guidance.

## 0.1.0-beta.43

### Patch Changes

- 8b30952: Isolate application command test storage in the test configuration directory. Respect the application mount path in test router links and navigation, and clean up runtime configuration immediately when initialization or rendering fails. Preserve the original failure when cleanup also fails, without reporting handled cleanup failures again at test completion. Document the test helpers' storage, routing and cleanup contracts.
- 62da032: Preserve application module capability associations in a validated deployment artifact generated by the Foundation CLI build hook, without shipping business source code. Register the hook in the default template. Read all permission configuration pages before reporting totals, and synchronize the generated UI Registry catalog.
- 62da032: Guide application builders to assign business roles to explicit users and keep assignments visible and editable in administration. Require an explicit request and management controls before introducing a global default role. Ship an isolated application initialization test that rejects unexpected wildcard role assignments and hidden business grants in the inherited member role.

## 0.1.0-beta.42

### Patch Changes

- 06e53be: Present roles as compact content rows with consistent body-sized names, aligned identifiers and small state labels. Preinstall the shared RoleList Registry source in both templates and document source reconciliation for existing applications.

  Tighten the permission workspace with regular-weight action labels, narrower category navigation and aligned compact action rows. Avoid repeating the selected category heading in normal browsing while retaining category headings for filtered results and accessible section names. Keep multiple data ranges independently configurable in an expandable area without rewriting existing grants. Synchronize the Registry and both templates, including localized labels and source-upgrade guidance.

  Use neutral foreground text and consistent hover underlines for user and role names, retain the shared keyboard focus treatment, and document the record-link convention.

- 06e53be: Add a protected default data scope administration entry, rule list and controlled editor to the system settings contribution. Synchronize the Registry and both templates, preserve existing selections and filter parameters, and keep unknown catalog configuration read-only without reseeding or changing role grants.
- cec87fc: Guide lifecycle authoring toward precise business transitions and readable diagrams, explaining Cartesian edge expansion and presentation filtering that preserves business paths, configuration access, and execution history.

  Route approval requirements to the commercial approval plugin, explain licensing and installation prerequisites, and distinguish full approval processes from simple lifecycle confirmations.

- 06e53be: Clarify role permission categories, group account actions for individual review, omit bulk-selection controls and authorization counts, expose registered action descriptions, and place Agent administration under system tools. Show labelled selections for multiple data ranges and correctly describe an empty scope as granting no additional record access while preserving default, sharing and restriction rules. Synchronize the Registry and both templates without changing permission identifiers or existing grants.
- 06e53be: Present the existing role and default-data-scope administration pages as two tabs behind one Permission management sidebar entry while preserving their routes, authorization requirements and stored configuration. Document the source upgrade without adding new rule editors.
- b7a3083: Keep installed client plugins in custom scopes on the same application contexts and service tokens as template page tests. Update both application templates' page examples to use real application hooks, permissions and notifications through `@nocobase/app-testing`.

  Align application and generated-plugin testing guidance with the shared fixtures, including Node integration tests, database dialect selection, temporary CLI storage and fixture ownership.

## 0.1.0-beta.41

### Patch Changes

- baf80fe: Declare the Examples business CLI and configure Runner chat to obtain it from the application's distribution while preserving the existing application registration identity. Document the required CLI build and distinguish it from Runner installation and development-management commands.
- 30ac4db: Document deploying applications to an existing Studio, including CLI installation and authentication, repository-backed and manual archive uploads, deployment approval, and verification across multiple destinations.

## 0.1.0-beta.40

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Ship a dedicated versioned Realtime integration Skill and references for authorization, snapshot recovery, distributed delivery, polling decisions and business verification. Include it in both application templates' direct dependencies so Skills synchronization discovers it, and document optional Redis configuration in both templates.

  Use one refresh scheduler for the Realtime business examples' initial, manual and event reads. Retry transient snapshot failures without another event, preserve trailing reads and provide low-frequency reconciliation. Forward capability-lab read failures to the shared retry policy.

- 1952789: Add `refreshRealtimeQueries` to refresh active TanStack Query snapshots after pre-event requests settle, including initial loads, prefixes and predicates. Keep inactive snapshots invalid, expose refresh failures, and stop queued follow-ups when their owner is disposed. The application client now declares its TanStack Query peer contract.

  Use the shared catch-up behavior in Projects, Knowledge, Agents, Agent Sessions and the inbox. Refresh additional inbox topics after subscription readiness and preserve refresh promises so concurrent events coalesce correctly. Update application guidance to avoid reusing stale in-flight responses.

- 1952789: Guide application upgrades across Realtime contract changes with version-specific applicability, custom consumer discovery, declared-topic authorization, asynchronous publication, snapshot recovery and runtime acceptance checks.
- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

## 0.1.0-beta.39

### Patch Changes

- 22717d7: Support synchronous custom driver factories alongside existing configuration objects in `drive.disks`. Create drivers lazily through the shared application Drive provider, preserve Flydrive caching and fakes, and reject factory references where release artifacts require serializable Host configuration. Ship the `nocobase-drive` Skill with filesystem, S3, native Aliyun OSS, and custom driver guides, and direct application guidance to that shared documentation. Consumers reading disk configuration fields must narrow out factory functions first.

## 0.1.0-beta.38

### Patch Changes

- 1b537d6: Expand the application testing skill references with complete database, server, client, and CLI examples, explicit Vitest configurations, fixture ownership and cleanup guidance, and focused run commands. Cover repository constraints and rollback, authentication and permissions, translated client interactions, exact request history, pending state and retry, command output and file effects, and commands on isolated databases. Align frontend test guidance with the real application harness and include the Playwright session-reuse example.
- 44bc7a7: Require localized page-permission labels, including routes without navigation or breadcrumbs. Preserve authorization identities and grants, provide a localized fallback for missing titles, and add template checks and application-development guidance to prevent technical route IDs from appearing as permission names.
- 44bc7a7: Preinstall the standard React Flow process components and management layouts without enabling unused settings. Improve themed node hierarchy and configuration controls, and keep the default lifecycle view readable at a minimum initial zoom of 70%. Add authorized configuration entries for native state and outgoing-transition parameter bindings, using a chooser for multiple targets. Clarify UI Registry discovery, upgrade reconciliation and process acceptance requirements. Preserve workflow table links and keyboard focus across refreshes and sorting changes, and document node entries to authoritative organization and role settings.
- 9adf684: Reuse the UI Library workflow-management block in the example application's definition and execution pages, preserving the single sidebar entry, page tabs, list filters, category controls, parameter editing, historical inspection and read/update authorization boundaries. Keep data fetching, routing and persistence in application adapters.

  Guide application development to install and connect the workflow-management block by default for process administration, with translated display data, controlled list state and application-owned parameter forms and permissions.

  Keep the definition search and refresh controls aligned, stack categories above the list on narrow screens, and demonstrate category filtering, creation, renaming, color selection and deletion without removing workflows, with concise Edit and Delete menu actions.

  Demonstrate changing or clearing a workflow definition's category from the colored tag beside its detail title, keeping category assignments consistent with list filtering and showing a read-only tag when updates are denied.

- 9adf684: Consolidate example workflow administration under System management with explicit read and update permissions, persistent categories, server-side name search, execution activity links and paginated execution records. Give definition and execution details full child pages with filter-preserving breadcrumbs, readable diagrams, inline parameter configuration and historical execution inspection.

  Store lifecycle configuration atomically by workflow key and revision, migrate existing settings while preserving historical facts, and group fields by their bound business nodes. Apply office workflow department, calendar and dispatch overrides, share department role membership, and use searchable member selection. Remove standalone configuration pages and candidate-review demonstrations while retaining historical migrations and records.

  Make system administration a default deliverable for complete applications, including user management, roles and permissions, and authenticated administrator acceptance checks. Place workflows, background tasks and other applicable capabilities directly under System management as sibling entries, with execution status, failures and supported recovery actions inside their own pages instead of a separate monitoring group. Require workflow management pages whenever application requirements include a process, using the existing workflow example's navigation and list/detail layouts by default. Keep one Workflow management sidebar entry with URL-backed Definitions and Executions tabs inside its page; child views do not declare sidebar navigation. Align Lifecycle and parameter guidance with visible parameter forms, execution history and effect inspection, while respecting explicit UI exclusions and API-only scope. Reuse installed capabilities and existing UI Library components, and retain optional contextual editing.

## 0.1.0-beta.37

### Patch Changes

- 164abe7: Describe `--app` with a generic published application (`@acme/crm`) instead of NocoBase Studio in the installer's help, flag description, usage error and README, and in the deployment Skill. The option itself is unchanged and installs any published npm application.
- e7ba607: Add performance guidance to the application development Skill: frequently called endpoints, transactions for reads, list response size, client refresh and subscriptions, bounded concurrency, background work, timeouts and leases, and measuring on a realistic database and data volume.
- b814d71: The app-development Skill's testing reference gains "Keeping the suite fast and honest": test at the cheapest layer that proves the behavior, migrate once with template test databases, avoid real waits, keep tests independent, assert rather than collect evidence, remove tests together with what they cover instead of guarding absences, test behavior rather than implementation details, avoid duplicate checks, and match parallelism to the machine.
- 98b3862: Identify Dameng, KingbaseES and OceanBase as NocoBase Pro commercial drivers when selecting or initializing a database. Report commercial license and private registry requirements before configuration, including JSON warnings and missing-driver errors.
- cb83d7a: `RouteDialog` and `RouteDrawer` now look like the application's other dialogs: they compose the dialog primitive's `DialogHeader`, `DialogTitle`, `DialogDescription` and `DialogFooter` inside the padding, spacing and close-button position of `DialogContent`, so the header no longer has a rule under it, the footer is the dialog footer (stacking its buttons on narrow screens), and a change to the dialog primitive or its theme rules reaches route overlays too. The frontend Skill's overlay guidance describes the new look and the template dialog's current padding and default width.
- 7b1882a: Remove the deployment skill's dependency on retired documentation and use the application's own deployment guidance.
- eb4b081: Include application-owned user and role administration in the application templates, with dynamic permission categories, scope controls, independently saved role assignments and conflict-safe role updates. Add authorized latest-user reads and stable server-side name sorting. A new reversible authorization migration adds a revision token to existing permission sets; clients may supply the token to reject stale updates atomically while existing callers remain compatible.

  Deliver administration automatically whenever an application uses configurable capabilities, including process definitions, standard diagrams, supported parameters and authorized execution history. Refresh the shared process canvas and installed lifecycle examples with semantic node cards, execution status, a dotted background and accessible viewport controls. Refine the cards with type icons and separate status footers, parameter badges, outlined edge labels, motion-aware active transitions and canvas summaries; reserve space for controls when sizing the graph.

  Keep bare Default applications Home-only. Supply reusable administration routes and reconcile core user and permission management and additional settings throughout development according to the business capabilities actually used, independently of the iteration number. Examples registers the prepared settings because it already contains business features.

  Ship a standard TanStack Table v8 DataTable and companions in both application templates, including controlled server pagination and sorting. Reuse it in user administration and instruct application agents to reuse the provided implementation and repair incompatible dependencies instead of substituting custom table engines.

  Proactively declare configurable business thresholds and reviewer rules during process development without requiring an explicit user prompt. Reconcile validated, authorized parameters and diagram bindings throughout iteration, preserve snapshot and task semantics, and expose real transition-bound configuration in the shared diagram.

  Extend capability-driven administration guidance to non-workflow business parameters, dictionaries, document numbering, operation records, organization relationships, enabled authentication features, notifications, integrations, document processing, AI/knowledge and shared business defaults. Include concrete persistence, authorization, concurrency and acceptance contracts, while preserving Home-only creation and deployment-owned configuration.

  Standardize process administration as a directory-first DataTable even for a single process, with process-scoped definition, explicit node configuration and execution records. Reconcile additional registered processes into the same directory, validate process identifiers and permission scopes server-side, and preserve list navigation state.

  Compact the shared permission editor into resource rows with wrapping action checkboxes, adjacent scope selectors and optional atomic visible-group selection. Synchronize both templates and document source upgrade integration without overwriting application-specific grants or role policies.

  Improve process readability with optional node descriptions and configuration actions, an initial readable zoom bound, overview navigation and focus-driven panning. Document bounded-canvas composition and explicit full-definition access when technical paths are hidden.

  Render single-action page permissions as one title checkbox, omit redundant per-resource counters and bulk toggles, and use localized breadcrumb titles for pages without navigation entries.

  Keep record-scope controls inline with action checkboxes, remove redundant single-scope captions, and localize raw collection scope labels in the template permission models.

  Default lifecycle diagrams to a vertical, automatically sized canvas with readable narrow-screen sizing and top-positioned viewport controls, while preserving explicit compact-view overrides. Require capability-driven process directory, definition/design, node configuration and execution-history delivery in new applications without adding unused settings to bare Home-only apps.

  Bind parameterized custom record scopes to native filter conditions with a reusable draft editor, preserve object selections and independent scope policies, and reject incomplete custom filter grants at the authorization HTTP boundary. Keep no-record scopes explicit and verify saved scopes against real list/detail/write endpoints.

- eb4b081: Reconcile capability-driven process and business administration throughout application development while keeping bare applications Home-only. Standardize directory-first process management, real node configuration and scoped execution history.

  Default lifecycle diagrams to vertical automatic-height presentation with readable policy summaries, explicit configuration actions, accessible viewport controls and normal page scrolling. Preserve compact consumer overrides, actual history and existing approval configuration.

## 0.1.0-beta.36

### Patch Changes

- c048d7d: The application development Skill now says how a list, dashboard or chart endpoint stays fast: it reads with a fixed number of queries whatever the row count, aggregates in the database, keeps expensive per-item work on the detail endpoint, answers a small fact from a small endpoint, and has a test that its query count does not grow with the rows; and how the browser keeps such a page live by refreshing only the rows an event names instead of reading the whole list on every event.
- 69e212c: Move KingbaseES, Dameng and OceanBase driver ownership to NocoBase Pro while preserving optional peer dependencies, automatic loading and CLI configuration support. Install the selected driver through the Pro registry in the application's production dependencies and rebuild deployments; explicit driver registration remains optional. Test fixtures resolve external dialect provisioners from the consuming project.
- e8bc078: Guide application and deployment upgrades through independent read-only checksum checks, reviewed checksum repair, documented data prerequisites, and recovery after irreversible schema changes. Preserve pre-repair history in the backup used for recovery. Include the agents and releases MySQL index correction and distinguish installer rollback from external database restoration.

## 0.1.0-beta.35

### Patch Changes

- ca0adee: Document the quieter template interface in the application development Skill: the `--hover` token and the navigation built on it, the single border, which a preset with a darker page has to make opaque, and the compact preset's values, one shared focus ring, the two badge sizes, the pointer cursor, cards that lift on hover, and table rows on the `--hover` grey. Add the long-text rule (I14) for `LongText` and `LongTextPreview`, show a record's particulars inline, describe navigation sections and counts beside menu entries, with guideline L8 on which counts belong there, and list the UI Library's new `long-text` item and the inline variant of `property-fields`. The upgrade Skill's theme checks now say to merge a token together with every use of it, and a global attribute rule together with the components that set the attribute.
- ddfe1b1: Update the UI Library catalog reference for the agents blocks: the agent picker, chat and composer no longer offer online agents or a model choice, and the issue detail no longer has checklist or approval parts.
- 43d7d1f: Add code-declared lifecycle parameter groups with asynchronous execution resolution, immutable configuration versions, atomic CAS saves, first-submission snapshots, per-execution usage facts and flat reviewer selection rules. Demonstrate shared configuration editors, optional diagram bindings, snapshot expense thresholds, live ticket policy and finite candidate review workflows, and document application integration.
- 9555de6: Guide agents to expose node-related lifecycle parameters through editing dialogs on process diagrams, with references to the workflow example. Clarify HTTP-compatible browser request IDs and key reuse for transport retries.
- 758c372: Ask whether users want a flowchart or process interface when developing a lifecycle, respect separate interface and diagram preferences, and document UI Library diagram integration including label callback arguments.

## 0.1.0-beta.34

### Patch Changes

- e6dd56e: Add application development references for application structure, plugins, dependencies and the development server, carrying guidance that previously lived only in the application templates' `AGENTS.md`. Agents now record application-specific guidance in the committed `.agents/rules/` directory indexed from a small `AGENTS.md`, and the upgrade Skill explains how to merge `.agents/rules/` and un-ignore it in older applications.

## 0.1.0-beta.33

### Patch Changes

- 9f02fe3: Route requests to upgrade NocoBase or its core version to the application upgrade Skill, since users rarely refer to the template they generated the application from.
- 2a54505: Expose the application's resolved `NODE_ENV` to server providers without inheriting an embedded application's host process environment. Mail now warns once during production startup when its effective OAuth return URL still points to the legacy `/dev/mail/accounts` destination. The current root (`/`) default does not trigger the warning or register an account route: applications must register their own authenticated personal account page and configure `mail.oauthReturnUrl` to that page. This warning does not block startup, change configuration, or verify arbitrary client routes.

## 0.1.0-beta.32

### Patch Changes

- 42615cd: Clarify beta, latest and exact-version selection for application upgrades, resolve tags to fixed versions, and prevent implicit channel changes or downgrades.

## 0.1.0-beta.31

### Patch Changes

- 4dee742: Use the beta app-installer in the application deployment Skill so deployment does not resolve an unintended latest release.
- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.

## 0.1.0-beta.30

### Patch Changes

- a827a63: Clarify application access URLs for agents: use the Hono server entry in full-stack development, verify the actual port and base path, and use the local Vite entry only in remote-backend proxy mode.
- 8de421a: Guide agents to the theme-aware React Flow and ELK diagram components from the application and lifecycle Skills. Document execution history, inline labels and end markers, and synchronize the offline UI Library catalog.
- 87b8394: Install published applications with `--app @nocobase/studio` or the official shorthand `--app studio`, preserving package identity while building and deploying on the server. Support npm application upgrades, explicit version selection and rebuilding with the existing backup and rollback workflow. Include Studio's shared sources and CLI skills in its published package so it builds outside the repository, and document the deployment route.

## 0.1.0-beta.29

### Patch Changes

- 17a183c: Respect the configured public origin during local development instead of overriding it with a loopback address. Explain rejected sign-in origins with actionable English and Chinese messages, and document verification of the browser-facing address and authentication request.
- 13620d9: The runner and an application's CLI can now be installed and updated from npm when the application serves no tarball of them and names the exact npm version instead (`agents.dist.npm`). The install script asks with `accept=npm`; for an npm answer it checks for Node.js 24 or newer and `npm` (or `NOCOBASE_NPM`), runs `npm install --prefix <prefix>/versions/<version> --no-save --no-audit --no-fund --omit=optional <package>@<version>` and writes a launcher at `versions/<version>/bin/<command>`, so `current`, the linked command and the runner's user service work as they do for a tarball, and links `<prefix>/node` to the Node.js it checked. The runner declares the `npm` feature and installs a heartbeat's `npmUpgrade` the same way between runs; `nocobase-runner update` and `<cli> update` follow either answer, and an installation moves between tarball and npm versions in both directions (`installNpmVersion`, `npmLauncherScript` and `UpdateTarget` in `@nocobase/app-cli-client/install`). An application that answers no npm form is handled exactly as before.

  `@nocobase/agent-runner` and `@nocobase/app-cli-client` now depend on exactly the `@nocobase/agent-protocol` they were built with, and `@nocobase/studio-cli` and `@nocobase/agent-runner` on exactly their `@nocobase/app-cli-client`, so a version installed from npm behaves as it was built.

  `nocobase skills sync` no longer reads Skills from a packaged application CLI (a dependency declaring `nocobase.cli`, such as `@nocobase/studio-cli`): its `skills/` is for that command's users. NocoBase Studio declares `@nocobase/studio-cli`, so its build pins `nb-studio` to the version it was built with, and its CLI documentation and home-page agent prompt say that `nb-studio` needs Node.js 24 or newer with npm. The application development Skill documents `nocobase cli build --universal`.

## 0.1.0-beta.28

### Patch Changes

- 7cdb5ba: The default template's homepage now explains that the application is developed by describing requirements to a coding agent, with a sample request to copy, and lists the built-in capabilities (authentication, permissions, scheduled tasks, notifications, mail, files, template printing, languages and themes) as cards. Each card opens a dialog with ready-made prompts that can be edited and copied; edits are not saved once the dialog closes.

  Both templates now keep their own copy in `client/locales/system/`, which `client/locales/en-US.ts` and `zh-CN.ts` spread before the application's groups, so a template upgrade can replace the system copy without touching the application's. An application that extends a shared group such as `navigation` spreads the system group first. To upgrade an existing application, take the template's `client/locales/system/` and reduce each application locale file to the spread followed by the groups the application added; the `nocobase-app-upgrade` Skill describes the steps, and the frontend references of `nocobase-app-development` describe the new layout.

- 71d7607: Tell agents that a merged migration is never edited, not even reformatted, and that every later schema change, a fix to an earlier migration included, goes in a new migration that sorts after it. The `nocobase-app-development` Skill gains a "Migrations change incrementally" section, and the `AGENTS.md` of a generated plugin states the same rule.

## 0.1.0-beta.27

### Minor Changes

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

- 98e79a5: Add a record lifecycles reference to the `nocobase-app-development` Skill, telling an agent when to build a staged business record with `@nocobase/lifecycle` instead of a workflow, and how to write its definition, migration, provider, routes, page and tests in an application.
- 5aae93b: Add optional raw event type filtering to run event queries and the generated CLI. Apply filters before sequence pagination while preserving the default unfiltered history and existing access checks.

  Add a reversible run/type/sequence index so following a sparse event type does not repeatedly scan unrelated events in long runs. Pagination cursors retain their existing meaning.

  Document complete transcript loading, scoped filter preferences, and filter label translation in the UI Library catalog.

- eea95a7: Add theme upgrade checks for connected presentation changes, nested navigation density, business-page verification, isolated unreleased rehearsals, and preservation of custom styles with explicit visual-conflict decisions.
- c796cb9: Remove the AI employee packages from the repository

  `@nocobase/app-plugin-ai-employee`, `@nocobase/ai-employee` and `@nocobase/app-plugin-ai-employee-example` were already deprecated and no template installed them; they are now deleted and will not be released again. The Default and Examples templates drop `@nocobase/ai-employee-avatars`, which only the plugin's avatars used.

  Generated plugins' `AGENTS.md` and the copies shipped with existing plugins no longer list `@nocobase/ai-employee` among the identity-sensitive packages. The HTTP API references in the application development Skill use other plugins for their examples, and the upgrade Skill tells an application that still depends on the removed packages to review their usage before removing them, because the runtime will move past what their peer ranges accept.

  `pnpm build` no longer copies `ai/skills` into `dist/ai/skills`. The AI employee plugin was the only reader of that directory; an application that keeps Skills there for another purpose has to copy them itself, for example from a build hook.

- 98e79a5: Remove the Workflow plugin from the repository

  `@nocobase/app-plugin-workflow` was already disabled in every template; it is now deleted and will not be released again. Record lifecycles built with `@nocobase/lifecycle` take its place for business processes, and the Workflow pages of the documentation now describe them.

  Breaking for the Default and Examples templates: they no longer depend on `@nocobase/app-plugin-workflow` and drop `server/config/workflow.ts`, the `workflows` directory in `files`, and the TypeScript and ESLint settings for workflow packages. The Examples template also drops its flow examples: its `workflows` directory, the quotation review task API under `/api/quotationReviewTasks`, the waiting-task pages under `/workflow/waiting-tasks`, and the two schedules that ran the analytics report and the scheduled test flow. A new migration, `202610100001_drop_review_tasks_and_daily_reports`, drops the `quotationReviewTasks` and `exampleDailyReports` tables nothing uses any more. Workflow rows an existing database already holds stay where they are, since no remaining plugin owns them. An application that still uses the plugin keeps its dependency on the last published version, whose peer ranges will stop accepting the runtime as it moves on.

  The scheduler no longer describes a `workflow` target or ships labels for it; every schedule points at a target the application or a plugin registers with `registerTarget()`, and an unlabelled target type or reason is shown as it is. The application development, deployment and upgrade Skills no longer route approvals to the plugin, describe its wait node, its Artifacts after a production build or its pages, and their examples use other plugins. The command help of `@nocobase/app-cli`, the i18n Skill, and the plugin scaffold's guidance use other plugins as examples too.

- fb7b576: Keep workflow editing actions visible while scrolling and preserve unsaved editors through host-managed navigation guards. Restore declined navigation safely across native hash history index resets and history predating the mounted guard. Subscribe to page unload only while edits or requests are pending, and document the shared navigation boundary.

## 0.1.0-beta.26

### Patch Changes

- d86a77c: Deprecate `@nocobase/app-plugin-ai-employee` and stop installing it in the application templates

  The plugin is deprecated and no longer developed; its README says so. Default and Examples no longer depend on `@nocobase/app-plugin-ai-employee` or `@nocobase/ai-employee`, register the plugin in `client/plugins.ts`, `server/plugins.ts` and `cli/plugins.ts`, or ship `server/config/ai.ts` and the commented `ai` section of `config.example.yml`. Examples also drops its AI employee demonstration: the global AI entry around `AppLayout`, the `nocobase-ai` and `nocobase-ai-employee-example-tasks-page` extensions, the **AI employee tasks** homepage link, and `@nocobase/app-plugin-ai-employee-example`.

  The application development Skill no longer recommends the plugin or documents its `ai-employee` commands, and the upgrade Skill describes what removing it involves.

  An existing application keeps the plugin unless it removes it. An upgrade that follows the template asks first: an application that configured an LLM service or has AI employees, conversations or an `ai/` directory keeps the plugin, its registrations and its configuration, and the plugin's current release keeps working there. Removing it unregisters the plugin but leaves its tables and data in the database.

- 1408643: Disable the Workflow plugin by default while retaining its dependency, configuration, and example sources for explicit opt-in use. Remove inactive workflow example entry points and register their schedules only when the plugin is enabled.

## 0.1.0-beta.25

### Patch Changes

- 88bc9eb: List the new `approval-ui` UI Library block in the application Skill's UI Library catalog: presentational approval components for a request's progress, history, route preview, parallel branches, receipts and action bar.
- bb8484b: Support CDN_BASE_URL for frontend asset URLs in application and Docker source builds. Add resolveAssetUrl for shipped static files, migrate template logos, and document its distinction from runtime application URLs.
- 10a1759: End a bare URL in issue descriptions and comments at the first CJK character or full-width punctuation mark, so `PR：https://example.com/pull/8（分支 x）` links `https://example.com/pull/8` instead of `https://example.com/pull/8（分支`. The UI Library catalog in the application Skill lists the `remark-cjk-autolink.ts` file the `markdown-view` item now installs.
- a695d19: Use the public npm registry as the default source for NocoBase packages, templates, deployment commands, and generated application guidance.
- dc91aab: Use package-local `#` subpath imports in registry recipes, examples and application templates. Configure the same prefixes in `components.json` and `package.json#imports`, and remove build-tool aliases for these paths. Generated plugins resolve development sources locally and published imports from `dist/client`.

  Existing applications and plugins should merge the new `imports` mappings and shadcn prefixes before installing the updated registry recipes. Directory entry points need an explicit mapping to their index file. Existing customized copies remain application-owned and are not overwritten.

## 0.1.0-beta.24

### Patch Changes

- 37c8d20: Add `nocobase cli build` and `nocobase cli link` for an application's own command line. An application declares it under `nocobase.cli` in its `package.json` (`bin`, `displayName`, `stateDir`, `homeEnv`, `envPrefix`, `keychainEnv`, `keychainService`, `runCredentialsFile`, `exampleServer`, `auth`, `manifestPath`, `skills`, `version`; templates declare none) and depends on `@nocobase/app-cli-client`. `cli link` makes it a command in `node_modules/.bin` (or `--bin-dir`) that runs from the installed client. `cli build` packs it into standalone tarballs per platform (`darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`; `--targets`) that bundle Node.js (downloaded from nodejs.org and checked, or `--host-node`) and the skills `nocobase.cli.skills` names, and `cli build --runner` packs `nocobase-runner` from `@nocobase/agent-runner`; each product goes in `<out>/<channel>/<product>/` with a `manifest.json` of every file's SHA-256 and size (`--out`, `storage/runners/dist` by default), which `@nocobase/app-plugin-agents` serves. `@nocobase/app-cli-client` adds `runAppCliPackage`, `appCliConfigOf` and `readAppCliPackage`, which run a packaged CLI from the `nocobase.cli` in its own `package.json`.
- 37c8d20: The HTTP API reference describes the command-line hints a route gives with `cliRoute()` and the application's command manifest, `GET /api/cli/manifest`.
- 6e30789: The application Skills place browser tests in `tests/playwright/` instead of `e2e/`, including the Playwright setup a Hub application adds itself, and `nocobase-app-upgrade` describes moving an existing application's `e2e/` files there.
- 37c8d20: Describe `secrets.keys` in place of `auth.secret` and `session.secret`: the deployment Skill's production checklist covers the keys, their backup and rotation with `secrets rotate`, and the sign-out a change of the current key causes; the application Skill describes what `config init` and `config check` now do, and how application code seals a value it reads back with `secretsServiceToken` and registers its table for rotation. The `.gitignore` `create-app` writes when a template has none names the generated secrets key.
- 68d4feb: `nocobase-app-development` ships the NocoBase UI Library catalog, `references/frontend/references/ui-library.md`, generated from `ui-library/registry` by `scripts/gen-ui-library-catalog.mjs`: every item with its kind, install command and location, description, plugin dependencies and its `@nocobase/<item>-demo` example, including the agents items (`agent-chat`, `agent-composer`, `agent-picker`, `agent-queue`, `agent-run-history`), the projects items (`project-detail`, `issue-detail`, `issue-table`, `issue-card`, `plan-card`) and the inbox. Agents look an item up live first and read this list when the registry cannot be reached.
- 37c8d20: A route's command-line hints can default a flag from the caller's environment: `cliRoute({ flags: { repository: { env: ['GITHUB_REPOSITORY', 'CI_PROJECT_PATH'] } } })`, or a field of the JSON file a variable names, such as `{ file: 'GITHUB_EVENT_PATH', path: 'pull_request.head.sha' }`. The manifest carries it as `env` on the parameter; the CLI fills a flag the line leaves out from the first source the environment has, a flag given explicitly always wins, and its help names where the default comes from. An older CLI ignores `env` and still asks for the flag.
- 37c8d20: `cliRoute()` flags take `fromEnv: '<field>'`: the command then accepts `--from-env`, which fills that input from the caller's environment variable named by the value given for `<field>`, so a secret never sits on the command line or in shell history. A JSON input read through `--<name>-file` is now parsed as JSON rather than sent as text.
- 37c8d20: The HTTP API reference describes the `ticketUpload` and `changedFiles` command-line hints and how an application keeps whole areas off its command line with `exclude()` on `cliToken`.
- bc1e83f: Merge class names with the `cn` package, as shadcn's registry primitives now do, instead of a `clsx` and `tailwind-merge` wrapper. Every primitive, component and page imports `cn` from `'cn'`, `client/lib/utils.ts` is the one line `shadcn init` writes, `export { cn } from 'cn'`, and the templates no longer declare `clsx` or `tailwind-merge`. Adding a primitive with `shadcn add` therefore leaves one `cn` implementation in the application rather than two.

  An existing application keeps working without changes: its own `lib/utils.ts` and every `@/lib/utils` import stay valid. To follow the templates, replace `client/lib/utils.ts` with `export { cn } from 'cn';`, change `import { cn } from '@/lib/utils'` to `import { cn } from 'cn'`, and remove `clsx` and `tailwind-merge` from `devDependencies` once nothing imports them. The frontend references now tell agents to import `cn` from `'cn'`.

- bc1e83f: Describe dev pages as rendered inside the application shell at their `/dev/...` paths with no navigation or header entry, opened by URL, now that the templates no longer have a separate Dev tools layout.
- 37c8d20: Describe every environment variable an application reads, and write the description into the build. An environment mapping now carries optional metadata — `description`, `secret`, `required`, `generate` (`secret`, `secretKeys` or `password`) and `firstStartOnly` — given as the second argument of `envString`, `envInteger` and `envBoolean` (the third of `envStrings`), and the helpers record the value's `type`. `@nocobase/config` also exports `isSecretPath`, which tells a secret path by its last word. Metadata changes nothing about how a variable is read.

  `AppConfig.environmentVariableMappings()` in `@nocobase/app-server` returns each variable's full mapping with its absolute path, `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', … } }`; `sectionEnvironmentVariables()` still returns the paths alone. `@nocobase/app-server/config` adds `buildVariablesManifest`, `requiredOf`, `isExamplePlaceholder` and `KNOWN_EXAMPLE_PLACEHOLDERS`: a variable is required unless the code defaults or `config.example.yml` give its path a real value — `admin123` and `replace-with-a-unique-secret` count as none — it can be generated, or `required: false` says so. `@nocobase/app-server/database` adds `connectionEnvironment(connection, prefix = 'DB')`, which maps `<prefix>_DIALECT`, `_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD`, `_SSL` and `_FILENAME` onto a connection, and `defineAppDatabaseConfig` takes a second argument, `{ env, validate }`, to declare them. `AppIdentityConfig` gains `sampleData`. `SECRETS_KEYS`, `API_BODY_LIMIT` and `API_TIMEOUT` carry their metadata, and `AUTH_SECRET` from `@nocobase/app-plugin-authentication` is a secret a deployment may generate.

  `@nocobase/app-plugin-users` exports `defineUsersConfig` and `USERS_ENVIRONMENT` from `@nocobase/app-plugin-users/server/config`, mapping `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` onto `users.initialAdmin`, read only on the first start; `UsersConfig` declares `initialAdmin`.

  `@nocobase/app-cli` adds `pnpm nocobase config variables [--out <file>]`, which prints the manifest — every variable with its path, description, whether it is a secret, required, generated or read only on the first start — and `pnpm build` writes it to `dist/variables.json` before generating the server package; a failure fails the build. `config env` marks each variable as a secret or required, and its `--json` entries gain `secret` and `required`.

  The templates declare `DB_*` for the main connection in `server/config/database.ts`, `INITIAL_ADMIN_*` in `server/config/users.ts` (new in Default and Examples; Hub switches to `defineUsersConfig`), `APP_SAMPLE_DATA` for `app.sampleData`, and a description on every variable they map. `config.example.yml` no longer shows `${NAME}`, which was never expanded. Nothing changes for an application that sets none of the new variables: `users.initialAdmin` keeps its example values and `config init` is unchanged. To adopt this in an existing application, copy `server/config/database.ts`, `server/config/users.ts` (and its entry in `server/config/index.ts`), `app.ts` and the `env` declarations of the other section files from the new template version.

- bc1e83f: The application header shows the current page's breadcrumb after the sidebar toggle, in place of the "AI application workspace" (Hub: "Hub console") tagline, whose `shell.workspace` (Hub: `navigation.console`) locale key is removed. `Breadcrumbs` is now rendered by `AppLayout` and `SettingsLayout` rather than placed by pages: it shows the route trail — routes declaring `breadcrumb`, and menu pages by their `navigation.title` — leaves out pages the viewer may not open, or shows the whole trail a page declares with `usePageBreadcrumb` from `@nocobase/app-client`. On a phone only the last level shows, and a medium screen folds the middle levels into a menu. The templates gain the shadcn `breadcrumb` primitive. The examples' child pages no longer render their own trail. The application development Skill describes the header trail and when a page still needs `BackButton`.

  An existing application adopts this by merging the template's `client/components/breadcrumbs.tsx`, `client/components/ui/breadcrumb.tsx`, `client/layouts/app-layout.tsx` and `client/layouts/settings-layout.tsx`, and removing `<Breadcrumbs />` from its pages.

- bc1e83f: The UI guidelines give every overlay a width and structure by what it holds (I1): AlertDialog for every confirmation, a `sm:max-w-md` dialog for 1–4 fields, a `sm:max-w-2xl` route dialog for 5–8 fields or a list, a route drawer for a record's details and a `sm:max-w-4xl` dialog for large read-only content, with one height cap, `max-h-[calc(100dvh-2rem)]`, a fixed footer and a scrolling body. Menus on icon triggers size to their items with `w-auto min-w-40` (I13). The overlay reference shows the plain dialog structure.
- 37c8d20: Load sample data only when an installation asks for it. A seed declared with `defineSeed({ name, sample: true, run })` runs only when the Seeder is created with `sample: { enabled: true }`; otherwise it is recorded as skipped and never runs on its own. `Seeder` gains `runSamples()`, which runs the sample seeds recorded as skipped, and `record(entry)`, which records an entry no seed file describes. The seed history table gains a nullable `status` column (`executed` or `skipped`), added by the library the next time a run ensures the table; existing rows read as executed. `SeedHistoryRecord` carries `status` and `SeedRunResult` carries `skippedSamples`.

  `@nocobase/app-server` enables sample seeds when a run installs the connection — it held no migration or seed history before the run, or a fresh run rebuilt it — and `app.sampleData` is set (`APP_SAMPLE_DATA=true`); the seeds entry of a run reports `freshInstall` and `skippedSamples`. `@nocobase/app-server/sample-data` adds `sampleDataToken`, on which a plugin registers sample data that has to go through services: the application builds it once every provider is ready, under the same condition, and records it in the default connection's seed history as `sample-data:<name>`. The database task operation `sample` runs the skipped sample seeds.

  `@nocobase/app-cli` adds `pnpm nocobase db sample`, which runs every sample seed recorded as skipped, then starts the application without serving it and builds the registered sample data that is skipped or not recorded. A deployment refuses it.

- bc1e83f: Select popups grow with their options instead of taking the trigger's width, up to `max-w-sm` or the space beside them, and wrap a long option rather than cutting it off. The UI guidelines add this as rule I12, with the class every `SelectContent` takes.
- bc1e83f: The UI guidelines of the `nocobase-app-development` Skill put a list's primary action in exactly one place, the empty state while the list is empty and the page header once it has rows (L7), describe the empty state and the row "…" menu more precisely (S2, T1.5), rule out native date inputs in favor of a `Calendar` in a `Popover` with presets for ranges (I10), and give drawers holding a form or details medium width, noting that a plain `Sheet` is widened with the `data-[side=right]:` prefix (I11). Each template's `AGENTS.md` points to the guidelines.
- bc1e83f: The UI guidelines of the `nocobase-app-development` Skill add R4: a page whose data changes on its own (runs, deployments, runtime states, usage) and is not kept current live ends its header actions with one Refresh icon button that spins while it refetches the page.
- bc1e83f: The NocoBase UI Library no longer offers `date-picker` and `date-time-picker`. The application Skills and the templates' `AGENTS.md` stop pointing at `shadcn add @nocobase/date-picker`: a date field's `DatePicker` is the application's own component, composed from the `calendar` and `popover` primitives following shadcn's Date Picker guide. Existing applications keep their copies unchanged.
- bc1e83f: The NocoBase UI Library no longer offers `data-table`, `confirm-dialog` and `back-button`. The application Skills and the templates' `AGENTS.md` stop pointing at `shadcn add @nocobase/data-table`: a list's `DataTable` is built in the application from the `table` primitive following shadcn's Data Table guide, and `BackButton` in `client/components/back-button.tsx` is the template's own component. Existing applications keep their copies unchanged.
- bc1e83f: The `@nocobase` shadcn registry is read over HTTPS: `components.json` and the frontend references point at `https://ui.nocobase.com`. Existing applications can change the URL in their own `components.json`.
- 3898a89: Add a durable wait instruction with a run and node key resume API, persisted idempotent decisions, queue recovery, and application integration guidance.

## 0.1.0-beta.23

### Minor Changes

- 21d274c: Data endpoints from `defineRepositoryApiRoutes` separate the exposure name and the action with a slash instead of a colon: `POST /api/{name}:{action}` is now `POST /api/{name}/{action}`, such as `POST /api/salesOrders/findMany`. The colon form is no longer routed and answers `404 ROUTE_NOT_FOUND`. `api.repository(name)` in `@nocobase/api-client` sends the new path.

  An exposure name must be a camelCase path segment matching `/^[a-z][a-zA-Z0-9]*$/`, and must not be `auth`, `healthz` or `swagger`. `defineRepositoryApiRoutes` throws at declaration for any other name, so an application exposing a name such as `sales/orders` or `sales-orders` must rename it, and its clients must use the new name. A duplicate name now reports which name was declared twice.

  The HTTP API specification in `@nocobase/app-skills` now covers singular or plural plugin namespaces, plugins mounted through another plugin's dispatcher, fixed segments registered before path parameters, the not-found rule, the `413`/`415` statuses and the removal of `422` and `502`, binary and multipart input, and the routes that keep their own shape. The generated plugin `AGENTS.md` from `@nocobase/create-plugin` states the namespace and data endpoint rules accordingly.

- 3f01f61: Document the HTTP API design every `/api` route follows. The `nocobase-app-development` Skill gains `references/http-api.md`: camelCase paths under a plugin's namespace, standard and custom methods, `{ data }` and `{ data, meta }` responses with `pageSize`/`pageToken` or `page`/`pageSize` paging, `ApiError` and the standard error body, and input validated with zod through `parseApiInput()` after the permission check, with an optional `bodyLimit` on a route whose body needs one. It also fixes when a custom method answers `200`, `202` or `204`, which lists may skip paging, that a `GET` never changes state, that a plugin has one error `domain`, and that streaming routes answer errors detectable before the stream opens with the standard body. Its route, frontend API, testing, i18n and organization references, and the frontend projects example, now throw `ApiError`, branch on `error.reason`, and use `q`, `orderBy`, `page`/`pageSize` and string ids. Generated plugins and applications point to it from `AGENTS.md`.
- e44f49c: `@nocobase/hub-cli` deploys to named remotes and builds for the Hub. `hub remote add <name> <url>`, `hub remote list` and `hub remote remove` keep the Apps an application deploys to in the committed `.nocobase/hub.json`, where a remote URL is `<Hub URL>/apps/<App ID>` and the first remote is the default; every command takes `--remote <name>`. `hub auth login` saves an API key for a remote after the Hub accepts it, asking for it without echoing it or reading it from standard input with `--with-token`, in `$XDG_CONFIG_HOME/nocobase/hub-credentials.json` (`%APPDATA%\nocobase` on Windows), readable by its owner only; `hub auth logout` removes it and `hub auth status` checks every remote's key. `hub deploy` and `hub upload` now read the platform the Hub runs Apps on and run `nocobase build --target … --node-version … --tar` for it before uploading; `--no-build` uploads the existing archive and `--file` another one, each checked against the Hub's platform first (`BUILD_TARGET_MISMATCH`). `hub deploy` uploads, then deploys through the Hub's deploy endpoint, so an archive the Hub already has is deployed as its existing Release instead of failing with `NO_DEPLOYMENT`; its `--idempotency-key` is the deployment's retry identity, and the upload is keyed by the archive checksum.

  `hub remote add` warns when the App root's `.gitignore` ignores `.nocobase/`, as applications generated by an earlier `@nocobase/create-app` do; the line has to go for the remotes to reach another checkout. `hub auth status` reports a key as rejected only when the Hub rejects it (`INVALID_API_KEY`, `API_KEY_FORBIDDEN`); a Hub that cannot be reached or answers something else leaves the key unchecked. `--timeout` bounds each request to the Hub and the wait for a deployment rather than the whole run, and a request that outlasts it fails with `TIMEOUT` (exit 3) instead of `RESULT_UNKNOWN`. Under the default `--idempotency-key`, deploying a Release the App deployed before and has since moved on from, as `hub deploy --release-id` does to roll back, deploys it again instead of answering with the earlier deployment; running the same command again still repeats nothing. A 404 that does not come from the Hub, as at a mistyped remote URL, fails with `HUB_NOT_FOUND` and points to `hub remote list`, and Ctrl-C at the `hub auth login` prompt cancels with `LOGIN_CANCELLED` (exit 130).

  Breaking: `HUB_URL`, `HUB_APP_ID` and `HUB_API_KEY`, from the environment or the App root `.env`, and the `--hub`, `--app-id` and `--api-key` flags are removed. Migrate with `pnpm nocobase hub remote add origin <Hub URL>/apps/<App ID>` and `pnpm nocobase hub auth login` (`echo "$HUB_KEY" | pnpm nocobase hub auth login --with-token` in CI). Under `--json`, `hub upload` no longer reports `operationId`, `hub deploy` reports `reused` for a reused deployment, and a build adds `buildTarget`. The package root exports `publish`, `HubClient` and `parseRemoteUrl` in place of `publishToHub` and `publishRelease`.

  Breaking for `@nocobase/app-plugin-hub`: `POST /api/hub/apps/:appId/releases` only uploads. It no longer accepts the `application/vnd.nocobase.release-upload.v1` configuration-prefixed body or `X-Hub-Config-Length`, ignores `X-Hub-Deployment-Intent` and `X-Hub-Wait`, and returns 200 with the Release, `releaseId` and `reused`; deploy through `POST /api/hub/apps/:appId/deploy`. An older hub-cli uploads but no longer deploys in the same request. An upload whose `nocobase.buildTarget` names another platform, architecture, Node major or Linux C library than the Host's is rejected with `422 BUILD_TARGET_MISMATCH` before anything is stored. `GET /api/hub/apps/:appId` reports the Host's `buildTarget` and, like `GET /apps/:appId/deployments/:deploymentId/status`, accepts a publishing key holding either scope for the App. Which routes a publishing key may call is declared with each route rather than matched by a separate pattern.

  `@nocobase/app-host` reports `runtime` — the Host process's `platform`, `arch`, `libc`, `nodeAbi` and `nodeMajor` — in `HostStatus`. The `nocobase-deployment`, `nocobase-app-development` and `nocobase-app-upgrade` Skills describe the remote, `hub auth login` and the build inside `hub deploy`, and the upgrade edge cases list the migration for an existing application.

### Patch Changes

- 21d274c: An application now fails to start when two API routes answer the same method and path. Hono runs only the first matching route, so a plugin route that repeats another plugin's route, or a hand-written route that repeats a `defineRepositoryApiRoutes` data endpoint, used to be dead code that nothing reported. Parameter names do not distinguish routes (`/orders/:id` and `/orders/:orderId` are the same route), an `ALL` route collides with every method on its path, and middleware is not counted. The error names the method, the path and both owners: a plugin's routes are named by its package name, the application's own routes by the application's package name, and a contribution passed to `Application.addRoutes()` by its position unless the new optional `{ owner }` argument names it.

  The `nocobase-app-development` Skill's HTTP API reference states this rule, uses `/translation/translateText` instead of `/ai/translateText` as the example of a computation on no stored resource, and adds that a route schema never uses `z.any()` and uses `z.unknown()` only for a genuinely free-form value, with a comment saying why.

- 21d274c: An application can set global limits for every `/api` request in a new `api` section of `config.yml`. All three are off by default and nothing is installed for one that is unset, so an application that does not set them behaves as before.

  ```yaml
  api:
    bodyLimit: 10mb
    timeout: 30s
    rateLimit:
      max: 600
      window: 1m
  ```

  - `bodyLimit` refuses a larger body, whether it declares its length or streams it, with `413 INVALID_ARGUMENT`, reason `BODY_TOO_LARGE`. It is a ceiling over every route; a route that needs a smaller limit sets its own.
  - `timeout` answers `503 UNAVAILABLE`, reason `REQUEST_TIMEOUT`, when a handler has not returned its response within the deadline. It covers only the time until the response exists, so a streaming response (SSE, NDJSON) that has started is not cut off. The handler is not cancelled; what it returns or throws after the deadline is discarded.
  - `rateLimit` allows `max` requests per `window` from each client connection address and answers `429 RESOURCE_EXHAUSTED`, reason `RATE_LIMITED`, with a `Retry-After` header in seconds. `GET /api/healthz` is exempt; Better Auth's routes under `/api/auth/` are counted. Counters are fixed windows kept in process memory and bounded, so each instance of a multi-instance deployment counts on its own, and behind a reverse proxy every request shares the proxy's address. A request whose address is unknown, such as one a Hub forwards to an application it hosts in process, is not counted.

  All three answer in the standard error body with domain `app` and the request's `x-request-id`. Sizes are a number of bytes or a string such as `512kb`, `10mb` or `1gb`; durations a number of milliseconds or a string such as `500ms`, `30s`, `1m` or `1h`.

  `@nocobase/app-server/router` exports `defineApiConfig()`, which declares the section with its validation, so `pnpm nocobase config check` and every start report a malformed value, and maps `API_BODY_LIMIT` and `API_TIMEOUT`; `installApiLimits()` and the individual middlewares are exported too. The three templates declare the section in `server/config/api.ts` and document it, commented out, in `config.example.yml`. An existing application adds the same `server/config/api.ts` and registers it in `server/config/index.ts` to get validation and the environment variables; without it, the limits it sets in `config.yml` still apply, but `config check` reports `api` as an unknown section.

  The `nocobase-app-development` Skill's HTTP API reference describes the limits and their reasons, and the `nocobase-deployment` Skill lists them among the production settings to review.

- 463a7a8: The `nocobase-app-development` commands reference tests a command with `bindAppCommand()` and `runAppCommand()` from `@nocobase/app-testing/cli`, the package an application's tests take their fixtures from, instead of `@nocobase/app-cli/testing`.
- 7e5b7d4: Describe the sign-in pages as application code that wires the UI Library's presentational authentication components (`auth-forms`, `auth-methods`, `auth-split-layout`) to the headless actions, in place of the removed `auth-ui` block, in the authentication Skill, its README and the development Skill's i18n and styling references.
- 0b933b3: Applications now generate an OpenAPI 3.1 document for their `/api` routes and serve it at `GET /api/swagger`, with Swagger UI at `GET /api/swagger/docs`, which keeps what "Authorize" was given, such as an API key, across reloads. The Swagger UI files ship in `@nocobase/app-server`'s `dist`; no CDN is involved and templates declare nothing.

  `@nocobase/app-server/router` exports what a route declares itself with: `describeRoute()` re-exported from `hono-openapi`, `resolver(schema, direction?)`, `apiValidator(target, schema)` — which validates a Standard Schema such as a zod schema, answers invalid input exactly as `parseApiInput()` does (`400 INVALID_ARGUMENT`, reason `INVALID_INPUT`, domain `app`, one field violation per issue) and documents the parameters or body — and the response helpers `dataResponse()`, `listResponse()`, `emptyResponse()`, `apiErrorResponse()` and `apiErrorResponses`, which reference the shared standard error body. `apiErrorResponses` is `401`, `403` and `500`, for an authenticated route with a permission check; it does not include `400`. A route with an `apiValidator()` gets the `400` for invalid input in the document automatically, as the shared `InvalidInput` response, and a route without one gets none; a `400` the route declares itself for another reason, such as a failed precondition, is kept and documented after the invalid-input description. `parseApiInput()` keeps working and is superseded. Plugins import these from `@nocobase/app-server/router` and must not declare `hono-openapi` themselves; `pnpm peers:check` now fails one that does.

  Data endpoints from `defineRepositoryApiRoutes` are documented automatically: each action gets an operation whose record, `values` and filter schemas are read from the Collection field by field, with the filter operators each field accepts and a shared `RepositoryFilter` component describing the grammar. Fields a fixed Policy forbids are left out. An exposure entry accepts `computedFields: { name: schema }`, a Standard Schema such as a zod schema or an OpenAPI schema per field, for fields it adds to every returned record that the Collection does not have; they are documented read-only in the exposure's record schema wherever a record is returned and never in `values`, `filter` or `sort`. The declaration changes nothing at runtime, and a name the Collection also has fails when the routes are created. `GET /api/healthz` is declared too, with `security: []` because it needs no credential.

  The documentation is served only to requests an access check allows. Plugins register checks, and fragments for routes a library defines, through the new `apiDocsToken` service (`addAccess()`, `addFragment()`, `invalidate()`); a fragment may also carry `components.securitySchemes` and `security` requirements, which the document lists at its top level as alternatives, so a route that needs no credential declares `security: []`, and a document nothing contributes a scheme to has no `security` at all; until a check is registered the documentation routes answer `404 ROUTE_NOT_FOUND`, so an application without one publishes nothing. `inspectApiRoutes(app)` and `findUndeclaredApiRoutes(app)` report what each route of a started application declares, and `Application.apiRouter` exposes the assembled `/api` router. A plugin that serves routes through a runtime dispatcher, a catch-all on `/api` that hands each request to a router at request time, registers each router with `addApiRouter({ owner, prefix, scope?, router })`: its routes are documented, inspected and checked for duplicates at `prefix` followed by their own paths, exactly like routes mounted on `/api`. `scope` names the sub-path the dispatcher actually forwards to the router, such as `/sharingRules`; a route the router declares outside it is never reached, so it is left out of the document and the duplicate check and reported as undeclared. A forwarded target the framework cannot see into, such as a plain function, is registered with `addUndeclaredApiRoute({ owner, method, path, reason? })`, which `findUndeclaredApiRoutes(app)` always reports and the document never lists; `pnpm openapi:check` prints the `reason` of such a route. Both return a function that removes the registration, and `Application.forwardedApiRoutes` lists what is registered. A plugin route under `/api/swagger` now fails start as a duplicate route.

  Schemas are converted under the document's conventions rather than hono-openapi's defaults. A response object is open unless its zod schema is strict (`z.strictObject()` or `.strict()`), so adding a response field is not a breaking change; a request body validated with `z.strictObject()` stays closed. A recursive schema such as `z.json()` becomes a component named by its `ref`, or `JsonValue`, or `Recursive<hash>` for another anonymous one, instead of a converter-generated `__schema0` that collided across routes or a `$ref` into `#/$defs` that resolved nowhere. A property whose schema is a shared one keeps its own description next to the `$ref`, and the shared component keeps its own. `apiValidator('header', ...)` leaves `Accept`, `Authorization` and `Content-Type` out of the parameters, as OpenAPI ignores them there. `findApiDocumentSchemaProblems(document)` lists unresolved references and converter-generated component names, for a test to expect none.

  `@nocobase/db` exports `filterOperatorsForFieldType()`, `supportsFilterShorthand()` and `isSortableFieldType()`, the tables the Repository validates filters and sorts against, so descriptions of the filter grammar are derived from them rather than copied.

  The `nocobase-app-development` Skill's HTTP API reference describes the API documentation: how people and agents read it (`<APP_BASE_PATH>/api/swagger/docs` and `<APP_BASE_PATH>/api/swagger` with a session or an `x-api-key` header, `401` without one and `404` when no access check is registered), how to declare a route and list only the error statuses it can produce (no `400` for input validation, which `apiValidator()` adds; `apiErrorResponses` only for an authenticated route with a permission check), `security: []` for a route reached without a credential, the five kinds of route that may be hidden, response schemas typed against the service's view type, `computedFields` on a data exposure, routes registered through `authz.routes.add` with `createRouteHandler`, routers forwarded by a plugin's own runtime dispatcher (`addApiRouter()` and `addUndeclaredApiRoute()`), and the test assertions. Its entry `SKILL.md` tells an agent to learn an application's endpoints from the JSON document rather than from route sources, and its server routes, testing and organisation references show routes declared with `describeRoute()` and validated with `apiValidator()`. The `nocobase-deployment` Skill describes the API documentation in production: who may read it, that there is no switch to make it public, and that restricting it further is done at the reverse proxy.

- 7e5b7d4: Describe the shadcn sidebar composition (`app-sidebar.tsx`, `navigation-menu.tsx`), its outside-only customizations and the sidebar tests in the shell, shadcn and theme guidance.
- 463a7a8: The templates' tests take their databases from `@nocobase/app-testing`, now a development dependency of every template and of the applications they generate. The application server tests start the template on test databases written by `createTestAppConfig()` instead of SQLite files, so they run on the dialect `NOCOBASE_TEST_DB_DIALECT` selects. The examples template gains a test that signs in through the application with `@nocobase/app-plugin-authentication/testing` and checks that the sales confidentiality restriction leaves confidential quotes out of a proposal engineer's list and in an administrator's, and that they appear once the restriction is no longer assigned. The `nocobase-app-development` Skill's testing reference describes testing through the whole application, where a test's databases come from, and `describeMigration()` for migrations.

## 0.1.0-beta.22

### Patch Changes

- ec4b764: Recommend testing components against the real i18n runtime from `@nocobase/i18n/testing` instead of mocking `@nocobase/i18n/client`, and add a minimal runnable component test to the frontend testing reference.
- 7534fb6: The frontend handbook states as a rule what it only implied: a child route that is a page of its own returns `RouteChildPage`, and only tab content renders inline. A generated application declared its article editor as a child route of a dashboard and of a list, and returned a bare `PageContainer`, so the editor rendered at the parent's `Outlet` below the dashboard instead of covering it.

  - `child-routes.md` sections 1 and 3 say that a child route's component decides how it is shown and that a bare `PageContainer` renders below the parent's content; section 5 says a page shared by several parents returns `RouteChildPage` under each; the verify list checks that a covering page covers the parent whatever its scroll position.
  - `form.md` covers a form page opened from several pages, declared under each through one function that takes an owner, and `page.md` names the bare `PageContainer` as the case to avoid.
  - `frontend-dev.md` gains the matching "Common mistakes" entry, and `testing.md` a test for a covering child page: the parent's heading is inside an `inert` element, which fails for a page that renders inline.

- 7534fb6: The frontend handbook closes the gap a generated support-centre application hit when saving an edit form:

  - The unsaved-changes example in `overlay.md` section 2.5 now shows the whole flow, not only the overlay shell: the form's body reports through a stable `onDirtyChange`, and its success path clears `dirtyRef` (`onDirtyChange(false)`) before `onSaved` and `close()`, so the close after a save no longer asks to discard the changes that were just saved.
  - `frontend-dev.md` gains the matching "Common mistakes" entry, pointing back to that section.

- 7534fb6: Guideline T1.11 requires a table cell that is too narrow for its content to end in an ellipsis and show the full content on hover, and only then. `table.md` gives the patterns: text, or a link such as the name column, in a `Tooltip` that stays closed when the value fits and leaves the link a link; a `Badge` or other styled content in a `Popover` that opens on hover, since a badge is unreadable on the inverted tooltip; `truncate` on a block element rather than on a flex one such as `Badge`; and no `line-clamp` in a cell, where text cannot wrap.
- 7534fb6: The application development Skill embeds the shadcn/ui skill from shadcn 4.21.0, unchanged, under `references/frontend/shadcn/`. `references/frontend/references/shadcn.md` says which of its files to read and where an application departs from it: run `pnpm exec shadcn`, never `apply` or `--preset`, keep create, edit and detail views as child routes, and put labels above inputs. The topic references link to the skill instead of restating its rules.

  Primitives are added when a page first needs them, with `yes n | pnpm exec shadcn add <names>`: the CLI asks before overwriting an installed primitive, and an unanswered question ends a non-interactive run before the remaining files. The created files are then formatted with Prettier, and the English a few primitives carry is translated, through a prop where the primitive takes one and otherwise by replacing that literal with a key; `shadcn.md` lists each case. Each document of the worked example names the primitives its file needs on an **Add first** line.

  The frontend handbook no longer points at `client/pages/reference/`, which the templates no longer ship.

- 7534fb6: The frontend handbook says the worked example shows the rules, not the feature to build: take the rule an example illustrates, write the code from the current requirement, and decide again every value that belongs to the projects domain. `example.md` no longer tells an agent to copy each file a task depends on; only `session-expired-alert.tsx` and `use-url-search.ts`, which are shared infrastructure, are still copied unchanged. The acceptance review reports what the example left behind as a design mismatch: its projects names and copy keys, fields, columns, filters or actions the design does not declare, and example values that do not fit the feature's data.
- 7534fb6: The frontend handbook fixes what a review of a generated customer-service application found:

  - A record opens over the page the user is on (guideline I9). A dashboard or a board declares the record's drawer and its edit dialog under its own route, through a `projectDetailRoutes(owner)` function in `client/routes.ts`, instead of linking to the list's overlay URL.
  - A row menu's "Edit" opens the dialog alone, at the list's own `edit/:projectId`; the drawer's "Edit" keeps the dialog stacked on the drawer. The edit dialog reads `ProjectEditOutletContext` from either view.
  - A page below another one has `BackButton` above its title (guideline L6); breadcrumbs only when the user asks for them.
  - Date, time and number columns are sortable by default (guideline T1.8), and the server-paginated example sorts through a `sort` URL parameter.
  - A table inside a card lines up with the card's title ("Table in a card" in `styling.md`).
  - A dashboard template (guideline T5) and its worked example, `example/project-dashboard.md`: metric cards, a chart, and the recently updated projects, which open their drawer over the dashboard.

- 7534fb6: An overlay opens over the view the user is on, and on a page with tabs that view is the tab being shown (guidelines T2.1, I1, I6 and I9). A record's page declared its header's edit dialog beside the tabs and linked to it with a bare `edit`, which resolves against the route that renders the link rather than the URL on screen: the dialog replaced the tab, and closing it redirected to the default tab.

  - `child-routes.md` has a section on overlays opened from the header of a page with tabs: they are declared under every tab through a function, `customerHeaderRoutes(tab)` inside `customerDetailRoutes(owner)`, the header links to `` `${tab}/edit` `` with the tab read from the URL, and each tab passes the page's context on to its `Outlet`. The same page declared under another page uses the same function.
  - `page.md` explains what a relative link resolves against, with a table of the cases, and how such a page's routes join the route test.
  - `example/detail-page-tabs.md` is the complete customer page, its tab, the test that opens the header's "Edit" from every tab, and the route test helper; `example/copy.md` adds the `customers` group.
  - The review checklist, `overlay.md`, `testing.md`, `frontend-dev.md` and the run and design templates check an overlay opened from a view other than the first one a page shows.
  - Going back restores the page underneath exactly (guideline L6): links carry its whole query string down, a view below another one names its own parameters apart (`ordersQ`, section 5 of `table.md`), and the way back removes them with `withoutParams`, which `example/url-search.md` adds. `child-routes.md` no longer advises dropping the current page's filters when linking to another page's record, which lost them on the way back.

- 7534fb6: Design and acceptance review records carry a "Review checklist" section with one row per checklist item: pass, fail with the issue it raised, or not applicable with the reason. An item nobody checked now shows in the record, in a non-independent review too.
- 7534fb6: Forms validate on submit. Guideline T3.3 no longer validates a field as it loses focus, and the handbook and its examples leave `useForm`'s `mode` at the default `'onSubmit'` instead of `'onTouched'`: closing a dialog takes the focus off its field, so a blur-based mode flashed a field error while the dialog closed. After a failed submission a field is still revalidated as it changes, so its error clears once it is corrected.
- 3117923: Stop running the `better-sqlite3` install script in generated applications and deployment output. The driver ships prebuilt binaries for Linux (glibc and musl), macOS and Windows on x64 and arm64, so its `node-gyp rebuild` compiled nothing on those platforms, yet it failed the whole install on a machine without `make`, such as a slim Node.js container. `allowBuilds` now records it as `false`. After installing, `create-app` no longer runs `pnpm rebuild` when the driver fails to load, because that rebuild skips a package whose build is skipped; it reports the platform instead, with how to compile the driver there.
- 9291dbb: Correct the i18n documentation and extend the `nocobase-app-plugin-i18n` Skill

  The `@nocobase/i18n` README called `getFixedT` with the locale first; it takes the namespace first, `getFixedT(namespace, locale)`, and the other order silently returns an unusable translator. It also no longer describes `@nocobase/i18n` as shipping built-in common terms: `BASE_NAMESPACE` stays in the fallback chain but carries no resources. The `nocobase-app-plugin-i18n` Skill drops the `refine.addResources` `meta.i18nNs` menu labels, which nothing reads any more, in favour of `navigation.title` and `breadcrumb.title` keys on `defineAppRoutes`; fixes the language switcher path and the name of `createAppI18nRuntime`; and adds how to wire a package's locales for the first time, how to translate on the server inside and outside a request, and how to throw an `AppI18nError`. Its description now says which work belongs to `nocobase-app-development` and `nocobase-plugin-development`. The `nocobase-app-development` Skill states that its examples use `actions.create`, `actions.saving` and `actions.discard`, which the templates do not define, so they must be added before an example is copied.

- e77641b: Rebuild `@nocobase/queue` on BullMQ 6.3.6, with producers, consumers and managers per application

  **Breaking.** `@nocobase/queue` no longer wraps `@boringnode/queue`. `createQueueService(config, { appName, storagePath, logger?, onFallback? })` creates one application's `QueueService`, whose `producer(queue, configKey?)`, `consumer(queue, configKey?)` and `manager(queue, configKey?)` are bound to a named queue:

  - `producer().publish(channel, message, options?)` and `publishMany([{ channel, message }], options?)` write JSON messages with `priority`, `delay`, `attempts`, `backoff` (`fixed` or `exponential`), `removeOnComplete`, `removeOnFail` and a `jobIdProducer`. A batch is prepared entirely before anything is written.
  - `consumer().consume(handler)` registers a handler `(channel, message, signal)` and returns the function that unregisters it once its running calls settle. Every handler of a queue runs for every job; `withChannel(channels, handler)` filters channels.
  - `manager().configure()` changes concurrency, job defaults and the global rate limit at runtime; `drain()` empties waiting jobs; `cancelJob()` and `cancelAllJobs()` cancel jobs this instance runs, without a retry.
  - An `adapter: 'redis'` configuration runs on BullMQ through its public Queue and Worker APIs, each queue under the hash-tagged prefix `nbq:{<digest>}`. `adapter: 'inMemory'` runs in the process and writes unfinished jobs to `storage/queue` when it shuts down; it serves one process. Its optional `queueBackend` names a BullMQ backend factory registered with `registerBackend()`, such as a PostgreSQL one; left out, BullMQ's own Redis backend is used. Redis Cluster is not supported yet.
  - `Job`, `Locator`, `Worker`, `Schedule`, `QueueManager`, `createQueueManager`, `createSyncQueueConfig`, the `sync` and `database` drivers, job discovery, job factories and the OpenTelemetry instrumentation are removed. So is the database driver's migration.

  The `queue` configuration section now has the shape of `jobs`: `default` names a key, and every other key is one complete configuration. Without `queue.default`, queues run on the built-in memory configuration, reported once outside development. A section in the former `connections`/`worker`/`jobs` format is ignored with one warning instead of stopping the application, and its `default` is ignored unless it names a key of the new format.

  `@nocobase/app-server/queue` exports `QueueServiceProvider`, constructed with `{ nodeEnv }`, `queueServiceToken` and `AppQueueConfig`; `QueueProvider`, `queueManagerToken` and `queueJobFactoryRegistryToken` are removed. The provider sets the service up in `start()`, after every provider has booted, and shuts it down last. `planAppRuntimeDatabaseTasks` and `AppRuntimeDatabaseTaskPlanOptions` are removed: planning no longer adds a queue migration source, and `runAppDatabaseTasks` keeps its `runtimeConfig` option. The plugin field `queue: { jobs }` and `createPluginJobLocations()` are deprecated: the field is accepted and ignored, each plugin declaring it is reported once at startup, plugin inspection reports it as the `SERVER_QUEUE_JOBS_DEPRECATED` warning in place of `SERVER_JOB_LOCATION_MISSING`, and `createPluginJobLocations()` returns an empty list.

  The templates compose `QueueServiceProvider`, declare a `memory` and a `redis` key in `server/config/queue.ts`, and drop the `@/jobs` path alias. `create-plugin`'s `server.jobs` capability now generates a `@nocobase/jobs` job and the provider that owns the plugin's `JobExecutor`, instead of a Queue Job; the plugin declares `@nocobase/jobs` as a peer. The Vitest presets no longer inline `@boringnode/queue`. The application development Skill makes `@nocobase/jobs` the default for background work — `JobExecutor` for one-off tasks, `ScheduleExecutor` for recurring ones — and keeps queues for delays, priorities, deduplicating IDs, batches, rate limits and fan-out; the deployment Skill covers the `queue` backend next to the `jobs` one. The queue example plugin now publishes greetings and digest batches and consumes them with two handlers.

  The `queue_jobs` and `queue_schedules` tables of the former database driver, and their migration's history record, are left in place: the migrator only checks packages that still contribute migrations, so startup is unaffected. Drop the tables by hand when nothing reads them. `pnpm nocobase db rollback` refuses to roll back a batch that contains that history record, so it fails while the latest batch is the one that created the tables, as in an application that has applied no migration since.

  Upgrading an application:

  1. In `server/app.ts`, replace `app.addServiceProvider(QueueProvider)` with `app.addServiceProvider(QueueServiceProvider, { nodeEnv: runtime.env.NODE_ENV })`, imported from `@nocobase/app-server/queue`.
  2. Replace `server/config/queue.ts` with configuration keys, such as `memory: { adapter: 'inMemory', persistence: { path: paths.storage('queue') } }` and `redis: { adapter: 'redis', connection: { host, port, db } }`, and set `queue.default` in `config.yml` to the one to run on; an application running more than one instance needs `redis`.
  3. Move each `server/jobs` Job to `@nocobase/jobs`: a `JobExecutor` job registered and set up by the provider that owns it, submitted with `addJob(new Job(payload))`, or a `ScheduleExecutor` rule for recurring work. Use a queue handler registered with `queueServiceToken` in a provider's `boot()`, published with `producer(queue).publish(channel, message)`, only for work that needs a delay, a priority, a deduplicating job ID, a batch, a rate limit or several handlers. Remove `queue: { jobs }` from plugin declarations and `createPluginJobLocations()` from configuration. Jobs still waiting in the former queue storage are not moved.

- 9c5d0c2: `client/extensions/nocobase-auth-ui/` now holds exactly the files the UI Library's `auth-ui` installs, and `tests/scripts/template-ui-library.test.mjs` keeps it that way. Its relative imports carry the `.js` extension, it ships its `locales/`, which `client/locales/en-US.ts` and `zh-CN.ts` spread ahead of the application's own keys in `messages` instead of repeating them, and the out-of-date `README.md` the templates kept beside it is gone. No wording changes, and `PasswordLoginForm` still shows the sign-up link only while `useSignUpAvailable()` allows it. The development Skill's copy reference describes the new layout, and its steps for adding a language now translate the sign-in pages' copy too.

  An application generated earlier keeps working as it is. To follow, merge the new `client/extensions/nocobase-auth-ui/` into its own copy, `locales/` included, keeping its own changes, and in `client/locales/` replace the `auth.*` keys the block provides with a spread of its locale files, as the [block's README](https://github.com/nocobase/nocobase3/blob/develop/ui-library/registry/auth/auth-ui/README.md#translations) shows. Keep the application's own `auth.*` keys, such as `auth.welcome`, which the block does not provide. Its `client/extensions/nocobase-auth-ui/README.md` can be deleted.

- 7534fb6: The NocoBase UI Library's `DataTable` lines up with a card by itself: inside a `CardContent` it drops its own frame, reaches the card's edges and pads its first and last cells with the card's spacing, so its text lines up with the card's title. A `CardContent` still given `px-0` keeps working. The frontend handbook builds a card's short list from `DataTable` too, with plain headers and no pagination, instead of a hand-written `Table`, and guideline T1 now says it applies to list pages while a list in a card follows T5.3.
- 7534fb6: The templates no longer ship `client/components/typography.tsx`. Its `Typography*` components held the class strings from the shadcn Typography guide for hand-written long-form text, and nothing in the templates or the plugins used them. The development Skill no longer lists them.

  An application generated earlier keeps its copy. Delete it, and `tests/components/typography.test.tsx`, only when nothing else in the application imports it.

- 7534fb6: `BackButton` is published by the NocoBase UI Library as the `back-button` component, and the templates preinstall it the way they do `PageHeader` and the route overlays: `client/components/back-button.tsx` is an exact copy of the item, which `tests/scripts/template-ui-library.test.mjs` keeps in step with the library, and `AGENTS.md` lists `BackButton` among the components that come from it. The development Skill's list of composed components now says which of them come from the UI Library.

  An application generated earlier can take it with `yes n | pnpm exec shadcn add @nocobase/back-button` instead of copying the file, then add `navigation.back` (`Back`, `返回`) to its locale files and correct `package.json` as its `AGENTS.md` describes for any UI Library item.

- 7534fb6: The templates no longer ship `DataTable` or `DatePicker`. Both are NocoBase UI Library items, added when a page first needs one: `yes n | pnpm exec shadcn add @nocobase/data-table` installs `DataTable`, `DataTableColumnHeader`, `DataTablePagination` and `DataTableViewOptions` into `client/components/data-table/`, and `@nocobase/date-picker` installs `DatePicker` and `DateRangePicker` into `client/components/date-picker.tsx`. The `calendar` primitive goes with them, and so do `select` and `table` in Default and Hub; Examples keeps those two for its example pages. `@tanstack/react-table`, `date-fns` and `react-day-picker` leave `devDependencies`, except that Hub keeps `react-day-picker`, which `@nocobase/app-plugin-hub` requires as a peer. The `dataTable` and `datePicker` keys stay in the locale files, so an item added later is translated at once. The development Skill names the items on the **Add first** lines of its worked example and says which of the CLI's changes to `package.json` to correct, and the upgrade Skill covers an application that still has the old copies.

  An application generated earlier keeps its copies: they are its own code, and nothing in it has to change. Before removing any of them, search the application for imports of `@/components/data-table`, its companions, `@/components/date-picker` and the three primitives, and drop a package only when nothing imports it. An application that wants the library's `DataTable` deletes its `data-table.tsx` and the three `data-table-*.tsx` files before adding `@nocobase/data-table`, because `@/components/data-table` resolves to `data-table.tsx` while that file exists, and rewrites the companion imports to `@/components/data-table/column-header`, `@/components/data-table/pagination` and `@/components/data-table/view-options`.

## 0.1.0-beta.21

### Patch Changes

- 3d44c4c: Add one-off `JobExecutor` tasks alongside recurring `ScheduleExecutor` rules through the existing application jobs provider and service token. Jobs declare an own stable static `jobName`, accept only payload in their constructors, and reconstruct a fresh instance for every attempt from a strict JSON snapshot. Consumers register classes before setup; producer-only executors use `setup({ consume: false })`.

  Identify ordinary tasks by connection or storage path, namespace and scope, like Schedule, so renaming a configuration key or replacing the built-in default with `jobs.default: memory` keeps pending tasks; they use Redis queues and pending-only memory snapshots separate from Schedule's. Report local attempt events, including `JobProgress` for the 0–100 progress a handler reports through `reportProgress` (stored as BullMQ job progress on Redis), preserve explicitly interrupted work for recovery, and complete successful handlers even when shutdown has aborted their signal. Memory persistence remains setup-read and shutdown-write, so forced exits can lose new tasks or replay work completed since the last snapshot.

  Rename the shared configuration and service types from `Schedule*` to `Jobs*`, because they configure ordinary and recurring executors alike: `ScheduleConfig` is now `JobsConfig`, and `ScheduleAdapterConfig`, `RedisScheduleAdapterConfig`, `MemoryScheduleAdapterConfig`, `ScheduleRedisConnectionOptions`, `ScheduleRetentionPolicy`, `ScheduleLogger` and `ScheduleFallbackEvent` are now `JobsAdapterConfig`, `RedisJobsAdapterConfig`, `MemoryJobsAdapterConfig`, `JobsRedisConnectionOptions`, `JobsRetentionPolicy`, `JobsLogger` and `JobsFallbackEvent`. The old names are removed, so code importing them from `@nocobase/jobs` must switch to the new ones. Shared error messages now say "jobs" instead of "schedule". Types specific to recurring rules, such as `ScheduleExecutor` and `ScheduleJob`, keep their names.

  Document ordinary and recurring executor ownership in app-server and update application-development guidance to distinguish payload-only tasks from the unchanged queue-job and Scheduler APIs.

- dfdd449: ### Typed workflow DSL

  Author workflow definitions with a typed, immutable builder instead of hand-written variable templates.

  `workflow()`, exported from `@nocobase/app-plugin-workflow/dsl`, returns a builder that owns the definition's identity. `addNode()` returns a new builder over its own node list rather than mutating the one it was called on, so chained authoring works as before but code that called `addNode()` for its side effect has to keep the returned builder. `finalize()` rejects a node borrowed from another workflow, a node added to two workflows, and a duplicate node key. Give the `input` or `parameters` surface a TypeBox `Type.*` schema to type it; a raw JSON Schema still describes the surface and leaves it untyped. Workflow and node `options` are typed and validated, and preserved through artifacts and database materialization.

  Handlers are declared with `defineHandler<typeof handler>('./server/handler')` over a type-only import, so evaluating a definition never loads server implementations or their dependencies. A handler reads invocation input, parameters, and upstream results from one shared context rather than from per-node argument mappings, and each node's result type is inferred from its handler's return type and accumulates through the chain, nested branches included. `finalize()` checks that every handler's context requirements are satisfied by the typed surfaces and upstream results.

  The Workflow Skill now explains how to author typed DSL definitions and migrate mapped arguments and JSON Logic conditions to context handlers.

  Conditions now run a handler module that returns a boolean, and the JSON Logic engine is removed along with the `expression` config field and the `evaluateJsonLogic`, `validateJsonLogicExpression`, and `JSON_LOGIC_*` exports. An existing definition that configures `expression` must move that comparison into a handler module. A condition's branches can be declared with the chainable `yes()` and `no()` methods, which reject empty and duplicate branch declarations; generic `branch()` authoring still works.

  `parameters` accepts the same JSON Schema object shape as `inputSchema`, and `compileToFlatIr()` lowers it to the flat declaration map the parameter editor, the value resolver, and the materializer read. The lower-level `defineWorkflow()` API with `RunInstruction.create()` and friends is unchanged and still exported, together with `createReference()` and `lowerBindings()` for its `{{$input.x}}`, `{{$parameters.x}}`, and `{{$nodeResults.key.path}}` templates. A run node that carries no `args` receives the shared handler context, so both authoring styles execute on one engine.

  The examples template's workflows are migrated to the typed builder and read their shared inferred contexts without result casts.

  ### Custom Instruction nodes

  Open the typed workflow builder to application-registered Instructions.

  The builder resolved a node's expression metadata from a table holding `run`, `terminate` and `condition`, so a node of any other type failed with `Unknown workflow instruction`. It now reads the node's own type, configuration and branch structure, which is all the expression needs, and `createNode()` is exported so an extension can supply a node factory beside its Instruction class. The custom Instruction reference documents that factory alongside the existing `defineWorkflow()` form.

  ### Builder validation

  Fail finalization when a workflow builder's `addNode()` result was discarded.

  `addNode()` returns the workflow containing the node, so calling it for its side effect and finalizing the receiver compiled a definition the node was simply missing from — and with it every handler context requirement `finalize()` would otherwise have checked. Types cannot catch this, because the discarded builder is the only value that carries the node. The builder now records what it has claimed and rejects `finalize()` and `compile()` naming each node that was never compiled, including nodes nested in a branch.

  ### Workflow client forms

  Let a workflow revision render its own custom input and parameter forms.

  A workflow package may declare `input.form` and `parameters.form`, resolved inside its own `client/` directory. Those `client` declarations are persisted with the workflow revision and returned by the management API, and the form itself is published under the revision's Artifact hash, so a later build that changes a form cannot change how an already published revision renders. `@nocobase/app-plugin-workflow/vite` exposes those forms to the application build through a virtual module keyed by workflow, revision, and path. In development the module index refreshes when workflow sources change, including added and removed resources, without restarting Vite. Forms get React through bridge exports generated from the installed React modules and the matching host JSX runtimes, so they can use the full React API without bundling a second instance.

  Workflow management addresses unpublished candidates by Artifact hash, so a detail URL identifies one exact version. Hot updates refresh the workflow list and version picker; reopen a changed candidate from there, since an unpublished hash can expire. Materialized revision URLs and mutations stay bound to exact versions. Parameter settings and manual run on a version that has not been materialized yet prompt to enable it first, then navigate to the materialized id. A version that was already materialized stays usable while disabled.

  ### Custom input form schemas

  Hand a custom input form the declarations it is typed for.

  The manual run dialog passed a workflow's raw input schema properties to a custom input form through an `as never` cast, so a form received whatever the schema happened to hold rather than the `string`, `number` and `boolean` declarations `WorkflowParameterFormProps` promises. The properties are now narrowed at that boundary: a property the contract cannot describe is left out instead of being handed over under a type it does not have.

  ### Artifact materialization

  Materialize workflow revisions on demand rather than at startup.

  Startup persists immutable artifact snapshots and publishes client resources, in development as well as production, without creating database revisions. A revision is materialized when a user enables a version, configures its parameters, or runs it manually, and its forms and handlers are resolved from that version's artifact hash. Persisting artifacts, materializing, publishing client resources, and selecting the current version are separate steps: reading parameters and running manually no longer select the current revision, while the first successful parameter save still does. Browser assets are served before the development SPA fallback and restored from persistent storage on startup.

  ### Application workflow layout

  Keep application workflow definitions in a top-level `workflows/` directory and build them to `dist/workflows`.

  Development discovery, `workflow build`, `workflow check`, production artifact loading, and the application Skill all use that location.

  Application server source may now use extensionless relative imports, so a workflow package can import a handler as `./server/calculate-risk`. All three templates set `module: "ESNext"`, `moduleResolution: "Bundler"`, and `tsc-alias.resolveFullPaths: true` in `tsconfig.server.json`: development runs under `tsx`, and the build runs `tsc-alias` after `tsc` to complete the paths for native Node ESM before workflow resources are collected. Workflow source checking and evaluation resolve extensionless handler imports the same way. A workflow package's `client/` form is typechecked and linted as browser code, through the client project rather than the server build.

  `loadAppVitePlugins()` in `@nocobase/dev-config` loads the Vite contribution of every client plugin an application registers, so a template's `vite.config.ts` does not name individual plugins. An application without a `client/plugins.ts` contributes none rather than failing config resolution. A registered package that does not export its `package.json` is read from disk rather than failing config resolution.

  The Workflow Vite contribution refreshes the workflow list and materialized revision picker during development by injecting its module index into the development page. The plugin's published client code no longer imports that index, so an application installing the plugin from a registry no longer fails Vite's dependency pre-bundling with `Could not resolve "virtual:nocobase-workflow-client-entries"`, and an application whose `vite.config.ts` does not call `loadAppVitePlugins()` still builds and runs; it only loses the live candidate refresh. To get it, call `loadAppVitePlugins()` as the templates' `vite.config.ts` does.

  ### Vite source root

  Read a Vite contribution's registration options from the application that registered it.

  `AppVitePluginRegistration.config` was declared but never populated, so the Workflow Vite plugin's configurable `sourceRoot` could not be set by any application and always resolved to the default. `loadAppVitePlugins()` now parses the options literal the application passed to the plugin factory in its `client/plugins.ts`. Only statically writable values are read — an argument that is not a literal object of literal values leaves `config` undefined rather than reporting a partial one, because the declaration is parsed and never executed. `workflow({ sourceRoot })` is the supported way to point the Workflow client build at a directory other than `workflows`; keep it equal to the `sourceRoot` in the application's server workflow configuration.

## 0.1.0-beta.20

### Patch Changes

- 64cf25a: Follow `ai.llmServices` becoming a map keyed by service name, with `${NAME}` no longer expanded

  `config check` now reports a `${NAME}` under `ai.llmServices` and `ai.mcpServers` as literal text, as it already did for every other section, since the AI employee plugin no longer expands one. The application development Skill no longer names the AI sections as an exception.

  The templates default `ai.llmServices` to an empty map and declare `server/config/ai.ts` with the AI employee plugin's `defineAIConfig`, so `config check` validates the section and warns about a service with no key, and with an empty `env` for an application's own mappings. The commented AI example in `config.example.yml` shows the map form without a key, says how to set one with `pnpm nocobase config set --from-env`, and no longer claims that a change applies without a restart: a standalone server reads the file when it starts, and `pnpm dev` restarts on its own.

- 414956d: Add runtime `ai-employee models` and `ai-employee test` commands to discover built-in provider model IDs and verify model access before application startup, without connecting to the database or exposing credentials or completion content. Both commands support the standard CLI JSON envelope.

  Register the commands in the Default and Examples templates and document selecting initial enabled models before the first startup. Existing applications must register `@nocobase/app-plugin-ai-employee/cli` in `cli/plugins.ts` and provide the plugin's `@nocobase/app-cli` and `@oclif/core` peers as production dependencies. Model selection for already initialized services remains in the management UI; these commands do not modify database model lists.

- aeff80a: Compose the jobs service, and replace `@nocobase/cron` with `@nocobase/jobs`

  The templates add `JobExecutorServiceProvider` to `server/app.ts`, a `server/config/jobs.ts` offering a `memory` and a `redis` configuration, and `@nocobase/jobs` as a dependency, and remove the Scheduler's `queues.schedule` queue connection. The default and examples templates also add `server/config/scheduler.ts`, where `scheduler.jobs` or `SCHEDULER_JOBS` selects the `jobs` configuration Scheduler runs on. No configuration is the default: until `jobs.default` names one, scheduled jobs run on the built-in memory adapter — one process, its state written under `storage/jobs` when the application stops — and a warning reports it outside development. Set `jobs.default` to `redis` in `config.yml` to run several instances, each firing executed once; Redis must persist its data and use `maxmemory-policy noeviction`.

  `@nocobase/cron` is no longer part of the templates or of this repository; its published 0.1.0 stays installable. Code that scheduled work with `createCronJobManager()` moves to an executor of its own, which also stops several instances from each firing the job:

  ```ts
  import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';

  this.executor = this.app.container
    .resolve(jobExecutorServiceToken)
    .getScheduleExecutor('<your package name>');
  await this.executor.addJob({
    name: 'overdue-scan',
    options: { cron: '0 8 * * *', tz: 'Asia/Shanghai' },
    payload: {},
    execute: async () => {
      /* ... */
    },
  });
  await this.executor.setup(); // in start(); call this.executor.shutdown() in shutdown()
  ```

  The application development Skill describes this in its services and jobs reference, and the deployment Skill covers choosing the schedule backend.

## 0.1.0-beta.19

### Minor Changes

- 84cc7d2: `release upload` and `release deploy` leave `@nocobase/app-cli` for the new `@nocobase/hub-cli` package as `hub upload` and `hub deploy`, and the `nocobase.cli.publishing` flag that registered them is removed. An application gets the commands by depending on `@nocobase/hub-cli`; the Default template declares it in `devDependencies`. `hub deploy` uploads `storage/exports/dist.tar.gz` and deploys it, as `release upload --deploy` did, and with `--release-id` deploys a Release already on the Hub, as `release deploy` did. `hub upload` only uploads and takes no `--deploy`, `--wait` or `--config`. The other flags, the `HUB_*` variables and the exit codes are unchanged; under `--json`, `command` names the new commands, and an unexpected upload failure is `UPLOAD_FAILED` where it was `PUBLISH_FAILED`. The client that `@nocobase/app-cli/hub-publishing` exported is now the `@nocobase/hub-cli` package root, and the Hub's `NO_DEPLOYMENT` and configuration-conflict messages name `hub deploy --release-id`.

  A direct `@nocobase/` dependency whose `package.json` names a CLI entry in `nocobase.cli.entry` now contributes that entry's `defineCliPlugin` commands without an entry in `cli/plugins.ts`, and a package that is not an application plugin takes its topic from its name without the `-cli` suffix. The runner imports such a package only for a command under its topic, for help on the whole tree and for `commands`; a package the application requires but nobody installed is reported as `PACKAGE_NOT_INSTALLED` with `pnpm install` as the suggestion. `AppLocation` no longer has `publishing`. `@nocobase/hub-cli` ships a `nocobase-hub-cli` Skill, and the `nocobase-app-upgrade` Skill's edge cases list the steps for an existing application.

### Patch Changes

- a857a08: The application development Skill reads the procedure `pnpm create @nocobase/app --json` returns from `result.nextCommands`, where create-app now prints it.
- db16945: Toasts go through a toaster that `@nocobase/app-client` defines and the application implements, so code that reports a result no longer depends on how toasts are rendered.

  - **App client.** `useToaster()` returns the application's `Toaster`. Its `show({ type, title, description, action, duration, id, onClose })` returns an id that `close(id)` takes, and `resolveToaster(app.services)` returns the same toaster outside React. The application registers the implementation under `toasterToken`; `@nocobase/app-client` registers none. Without one, nothing throws: each toast is logged to the console instead, an error toast as an error, and the first says how to register a toaster. Clicking a toast's action runs its `onClick` and leaves the toast open.
  - **Templates.** `client/lib/toaster.ts` forwards toasts to the Base UI `toast` manager that the mounted `Toaster` renders, and decides their presentation for the whole application: an error written as plain text is announced at once, while one with an action, or with an element for its title or description, keeps the default priority. `client/service-provider.ts` registers it in `register()`. The account menu, the language switcher and the Examples route overlay demo show their toasts through `useToaster()`.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `useToaster()` instead of `Toast.useToastManager()` from `@base-ui/react/toast`, and no longer choose a toast's priority. They need the `@nocobase/app-client` that exports it, and the application has to register a toaster: without one nothing throws, but their toasts only reach the console, and a Hub page whose only content is an error shows nothing. They no longer require a Base UI `Toast.Provider`.
  - **Skills.** The frontend references and each affected plugin's Skill describe `useToaster()`, and the `nocobase-app-upgrade` edge case "Notifications and the application toaster" replaces "Notifications and the Base UI toast".

  Upgrade an existing application with the `nocobase-app-upgrade` Skill, which brings `client/lib/toaster.ts` and its registration together with the new `@nocobase/app-client` and plugin ranges; follow the same steps when upgrading by hand. `pnpm nocobase plugin update` is not enough on its own: the plugins stay inside the application's `^1.0.0-beta` ranges, so it installs them, but it leaves `@nocobase/app-client` where it is, and their pages then fail to load for want of `useToaster`.

## 0.1.0-beta.18

### Minor Changes

- 46ce11f: A build is no longer tied to a mount path. `createAppViteConfig` builds with a relative base, and the application server rewrites the relative URLs in `index.html` — the `./assets/` chunks and every `public/` file the page references — to the path it is mounted at, so one `dist/` runs at any `APP_BASE_PATH`. The development server still needs an absolute base and refuses to start without `APP_BASE_PATH`, which `pnpm dev` always passes; `DEFAULT_APP_BASE_PATH` in `@nocobase/app-server/support` is the `/main` it falls back to. In proxy mode, `createDevClientConfigPlugin` from `@nocobase/app-cli/dev/proxy` renders the remote application's client configuration into the local page, and says which status or redirect it met when the remote does not serve one.

  `pnpm build` records `nocobase.relocatable: true` in `dist/package.json` in place of `nocobase.basePath`, and no longer copies `APP_BASE_PATH` into `dist/.env`. app-installer chooses the mount path with `install --base-path` and keeps it in `app.env`, and a Hub archive keeps `/hub` unless the flag says otherwise; an archive from an earlier build runs only at the path it records, and `install`, `upgrade` and `rollback` refuse it elsewhere with `BASE_PATH_MISMATCH`. The Hub refuses such an archive unless it was built for `/<appId>`. The template Dockerfiles no longer take `APP_BASE_PATH` as a build argument: the image defaults to `/main`, `/hub` for the Hub, and `docker run -e APP_BASE_PATH` moves it.

## 0.1.0-beta.17

### Patch Changes

- 2f97f00: Add an application development reference for building an organisation dimension, such as a department tree with memberships and heads, and wiring it into authorization. `references/organization.md` is the entry page, with the scope, model decisions, steps and pitfalls; `references/organization/` holds the detail: `model-and-service.md` (model, self-contained migration, organisation service and routes), `settings-page.md` (one localized name for the menu entry, settings item and subject type, and seeded titles stored as translation descriptors), `subjects.md` (inherited subject types, attribute sync into business data scopes, session refresh, and seeds that write demonstration accounts with `hashPassword` and assign existing permission sets to departments and job roles to people), `scopes.md` (a department-head subject, the 本部门 and 本部门及下属部门 data scopes, and detecting the optional rule plugins at runtime and in seeds), `permission-design.md` (permission sets per job role with relative department scopes, department baselines versus job roles, heads, owner-based versus record-carried scopes, and sharing specific records with another department), and `testing.md`. The Skill's reference table and the authorization reference link them.
- a4ee8aa: The `nocobase-deployment` Skill now offers `@nocobase/app-installer` for a standalone deployment on a server without a Hub or containers: it installs the application's deployment archive, upgrades to a new one with a backup and an automatic rollback, and is driven by the global `nocobase-app-installer` Skill. An unmodified Hub is installed with the same package's `--template hub`. The `nocobase-app-development` Skill names `APP_STORAGE_DIR` as the standalone storage variable.

## 0.1.0-beta.16

### Minor Changes

- 02d5402: `@nocobase/app-cli` is now the whole application command line: it provides the `nocobase` bin and absorbs `@nocobase/nb3-cli` (command assembly, the plugin contract, plugin and Skill management) and `@nocobase/app-tools` (`dev`, `build`, `start`, `server-deps`). Neither of those two packages is published any more, and there is no compatibility period.

  - **Commands.** Standard commands leave the `app` topic: `nocobase db apply`, `nocobase config init`, `nocobase collections generate`. `app db doctor` is now `collections doctor`, `app i18n:check` is now `locales check`, and `app upload`/`app deploy` are `release upload`/`release deploy`, registered only when `package.json` sets `nocobase.cli.publishing: true`. New commands `dev`, `build`, `start`, `dist retarget` and `dist check` replace the application's `scripts/*.mjs`. `plugin skills sync` and `plugin cli-hooks` are removed; use `skills sync`. `app` now holds only an application's own commands.
  - **Discovery.** Commands are found by path: an application's `cli/commands/orders/sync.ts` answers to `nocobase app orders sync`, with no index to maintain. The bin finds the application from the nearest `package.json` (`nocobase.templateKind` for a source checkout, `nocobase.buildTarget` for a built `dist/`), or from `NOCOBASE_APP_ROOT`; applications no longer have a `cli/index.ts`. A built-in command runs without importing the application's plugins.
  - **Plugins.** A plugin's topic is its package name without the scope and `app-plugin-` prefix, so the scheduler's commands move from `schedule` to `scheduler` and the CLI example's from `demo` to `cli-example`. `defineCliPlugin` accepts `devCommands`, which a built `dist/` leaves out; the workflow plugin's `check` and `build` are development commands. Plugins declare `@nocobase/app-cli` as their peer instead of `@nocobase/nb3-cli`.
  - **Deployment.** `nocobase build` writes `dist/cli/index.js`, so `node dist/cli/index.js db apply` runs from any directory without pnpm; `dist/package.json` keeps only the `start` and `nocobase` scripts. The `migrate` and `seed` scripts it used to generate pointed at commands that no longer existed and are gone. Development tooling (`typescript`, `tsx`, `vite`, `prettier`, `tar`, `@nocobase/dev-config`) is an optional peer, so a deployment installs none of it.
  - **Templates.** Scripts are reduced to `postinstall`, `dev`, `build`, `start` and the quality checks; every other command is `pnpm nocobase <topic> <command>`. `scripts/`, `cli/index.ts` and `cli/commands/index.ts` are removed.

  Upgrading an existing application requires moving to the new layout in one step: see "Shared application scripts and commands" in the `nocobase-app-upgrade` Skill (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) for the full procedure. Messages that named `nocobase app db repair` and similar commands now name the new ids.

- ae43f41: Tidy the `release upload` and `release deploy` commands and make `--json` output consistent across the CLI.

  - The JSON document's `operation` is now `release:upload` or `release:deploy`, matching the command id, instead of `app.upload` or `app.deploy`. Scripts that match on the old values need updating.
  - `release upload` and `release deploy` are no longer registered in a built `dist/`. They publish the archive `nocobase build --tar` writes beside the sources, so run them in the source checkout or in CI.
  - A path given to `--file` or `--config` now resolves from the current directory rather than from the App root. Without `--file`, upload still reads `storage/exports/dist.tar.gz` in the App root.
  - An argument error names the flag that is missing, invalid or unknown, such as `Missing required flag --release-id.`, and still never repeats a value. A failure with no known cause suggests `NOCOBASE_CLI_DEBUG=1`, which prints that cause to stderr.
  - Both commands have a description and examples in `--help`, and `--hub` is described the same way on both.
  - `plugin register`, `plugin unregister`, `plugin update`, `plugin inspect`, `package remove` and `skills sync` print a `--json` failure on stdout, as a success already was and as every other command already did. A caller reads one stream and checks the exit code.
  - The Hub publishing guidance moves from the `nocobase-app-development` Skill to `nocobase-deployment`, the CLI reference describes the stdout-only `--json` contract and path resolution, and the Hub API key Skill states the new path rule.

- 05af1d4: Refresh the Collection cache when migrations change a schema

  `database/<connection>/collections/` went stale after every migration until someone ran `collections generate`. It is now refreshed where the schema changes:

  - `db apply`, `db redo`, `db rollback` and `db reset` regenerate it for each connection whose migrations they executed, rolled back or rebuilt. `--no-collections` skips it, and a built `dist/` never writes it. A failed refresh is a warning, not a failure: the migrations stay applied and the command still exits 0. With `--json`, the result gains a `collections` field listing each refresh; it is absent when nothing was refreshed.
  - `pnpm dev` does the same after the startup migrations of the application it started. `nocobase dev` names that application's root in `NOCOBASE_COLLECTIONS_REFRESH`, which `DatabaseProvider` compares against its own root, so a Hub's in-process applications and production never write the cache.
  - `refreshAppCollectionsArtifact()` in `@nocobase/app-server/database` is the shared implementation: given a database run's result, it regenerates the cache of every connection whose schema changed.

  Seeds and `db repair` or `db unlock` do not trigger a refresh. After editing an external connection's `metadata/`, or when another system changes its schema, run `collections generate` yourself.

- 4adcf24: Keep hand-written Collection metadata apart from the generated `collections/` cache

  `database/<connection>/collections/` used to hold two opposite things: a generated snapshot for a managed connection, and, for an external connection, `metadata.json` files that were the hand-written metadata source. The two now live in separate directories, so a directory is either written by people or generated, never both.

  - `DirectoryCollectionMetadataStore` reads a directory of `<name>.json` files, each holding one Collection metadata document with no wrapper. It refuses a directory in the generated `<name>/metadata.json` layout and says how to move it.
  - An external connection with no configured `metadataStore` reads `database/<connection>/metadata/<name>.json`. A `metadataStore` string names a directory in that layout, and may not point at a generated `collections/` directory. An application that still keeps metadata at `database/<connection>/collections/<name>/metadata.json` fails at startup with the steps to move it, rather than silently resolving its Collections without metadata. `resolveAppMetadataDirectory()` is exported beside `resolveAppCollectionsDirectory()`.
  - `collections generate` treats `collections/` as a cache for every connection, external ones included: it writes all three files there and never touches `metadata/`. The `orphans` result field is gone; a hand-written document whose Collection the database no longer has is reported as `unusedMetadata` and left in place. `_manifest.json` now records `generated: true`.
  - `nocobase build` copies `database/<connection>/metadata/` into `dist` instead of the `metadata.json` files under `collections/`.
  - The templates and generated applications ignore `/database/*/collections/` with one line instead of naming each managed connection. The Examples template moves its external CRM metadata to `database/externalCrm/metadata/`.

  To upgrade an application with an external connection, write each `"document"` from `database/<connection>/collections/<name>/metadata.json` to `database/<connection>/metadata/<name>.json`, point any `metadataStore` string at the new directory, delete the old `collections/` directory and regenerate it. Replace the per-connection `collections/` lines in `.gitignore` with `/database/*/collections/`. The `nocobase-app-upgrade` Skill lists the steps.

- ec92b20: Plugin commands are `AppCommand`s and print the command envelope under `--json`. `scheduler sync` creates the application through `withApp()`, so it acts on the application the runner located rather than the current directory and always destroys the runtime. `workflow build` path flags are `appPath()` flags, so their defaults resolve against the application root from any directory. The CLI example's `artifact build` is a development command, and `pnpm plugin:create --with cli` generates an `AppCommand` with a test that uses `@nocobase/app-cli/testing`.

  The application Skill gains a reference on adding an application command, and the application templates and plugin `AGENTS.md` files describe commands in those terms: a command returns its result, throws `CommandError`, and creates the application with `withApp()` when it needs it. The templates import the CLI authoring API from `@nocobase/app-cli`.

### Patch Changes

- ec92b20: `nocobase commands` lists every command registered where it runs — the built-in ones, the application's `app` commands and each registered plugin's — and `--json` returns them as data for agents and scripts: `{ commands, topics }`, each command with its `id` (`db apply`), `summary`, `description`, `source` (`builtin`, `app` or `plugin`, with the plugin's `package`), `developmentOnly`, whether it takes `--json`, `--dry-run` and `--force`, its `args`, its `flags` (`name`, `char`, `type`, `description`, `required`, `multiple`, a static `default` — with `defaultRelativeTo: "application-root"` when it is an `appPath()` default — and `options`) and its rendered `examples`. In a built `dist/` it lists no development command.

  Invalid usage answers with what was probably meant. A nonexistent flag suggests the closest flags (`Did you mean --connection?`) and the command's `--help`; an unknown command suggests the closest command ids with the command to run each, or the help of the topic a single misspelled word was meant to be, and `pnpm nocobase commands --json`. The message names the command's own flags, arguments and allowed values and never repeats a value that was typed, since a mistyped command line can leave a secret anywhere in oclif's wording; it no longer ends with oclif's "See more help with --help". A value a flag's parser rejects is reported as `INVALID_USAGE` with exit code 2 instead of `UNEXPECTED`, and every usage failure keeps exit code 2. Without `--json` the suggestions print under "Try this:". With `NOCOBASE_CLI_DEBUG` set, a failure's diagnostics print once, and oclif's own raw stack no longer replaces the message and its suggestions.

  The application Skills point agents at `pnpm nocobase commands --json` for the whole command tree.

  Piping a command's output into a reader that stops early, such as `| head`, no longer ends the run with exit code 13 and an "unsettled top-level await" warning: the runner stops waiting for stdout once the reader has closed it.

- dbf5631: The application Skills describe the current command line. An external connection's metadata store defaults to `database/<connection>/metadata/<name>.json`, with `collections/` as the generated cache; `config init --config` resolves against the application root; and the upgrade guide maps `app deploy`, `plugin skills sync`, `plugin cli-hooks`, the `demo` topic and the `migrate`/`seed` aliases to their replacements, lists `@refinedev/cli` and `tsc-alias` among the development tools an application provides, and covers deployment runbooks that called the old `dist/package.json` scripts.
- 757eedf: Describe route `authz` inheritance and defaults in the frontend references

  The page, child route, overlay, frontend development, testing and authorization references no longer say that every page must declare `authz` or that registration rejects a page without it. They describe the current rule: declare `authz` on the first page of every path; a nested page that omits it inherits its nearest ancestor page's value; a first page that omits it still registers, with a development warning, as unrestricted-only (root) on protected App and settings pages and as `'skip'` on guest, optional and dev pages. They recommend always declaring it and document `'unrestricted'` as an explicit root-only value that is never offered as a grant.

- 8c06293: The application templates no longer carry forwarding files in `cli/`: `cli/database-command.ts`, `cli/hub-publishing.ts`, `cli/commands/i18n-check.ts` and `cli/standard-commands.ts` are gone, and `cli/commands/index.ts` now calls `createAppCommands` itself. `@nocobase/app-cli` drops the `./database-command` and `./commands/i18n-check` subpaths that existed only for those files; `./hub-publishing` remains. An existing application generated from an earlier template re-exports those subpaths, so upgrading `@nocobase/app-cli` requires the same change there: delete `cli/database-command.ts` and `cli/commands/i18n-check.ts`, and move the `createAppCommands` call from `cli/standard-commands.ts` into `cli/commands/index.ts`. The helpers behind the two removed subpaths are no longer public.
- 2217eb2: Remove `@nocobase/app-plugin-notification-provider` and show every notification through the Base UI toast the templates already ship. The package is no longer published, and Sonner is no longer a dependency of anything.

  - **Templates.** `client/react-providers.ts` mounts the `Toaster` from `client/components/ui/toast.tsx` once, in the `application` layer, and the account menu and language switcher call `toast.add` from `@/components/ui/toast`. A rule at the end of `client/styles.css` lifts the toast viewport above dialogs and sheets, which share its `z-50`. The plugin and `sonner` leave `client/plugins.ts` and `package.json`, and no Refine notification provider is registered.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `Toast.useToastManager()` from `@base-ui/react/toast` instead of Sonner or Refine's `useNotification()`, so they now require the application to mount a Base UI `Toast.Provider`; without one their pages fail with `Base UI: useToastManager must be used within <Toast.Provider>`. They move to `1.0.0` for that reason, which keeps an existing application's `^0.1.0` ranges, and so `pnpm nocobase plugin update`, from installing them before the toaster is in place. Hub notifications appear where the application's toaster places them rather than top-right. `sonner` and `@refinedev/core` are no longer peers.
  - **Skills.** The frontend references describe `toast.add` from `@/components/ui/toast` in place of Sonner, and each affected plugin's Skill names the toaster requirement and the error that reveals it.

  Upgrade an existing application by moving to this template release with the `nocobase-app-upgrade` Skill, which brings the new plugin ranges together with the toaster. Its "Notifications and the Base UI toast" edge case (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) lists the steps, their order, and how to verify the pages afterwards; follow the same steps when upgrading by hand.

## 0.1.0-beta.15

### Patch Changes

- c2aceaa: Rewrite the AI Employee App Skill as a build order that matches the code

  The `nocobase-app-plugin-ai-employee` Skill synchronizes into every application that depends on the plugin, so an agent writes what it says. It is rewritten as a build order — configure a model, write the tool, register, define the employee, mount the chat, verify — with a table of what to build for what the user asked and completion checks that are observed rather than read back, and every rule in it is checked against the current code:

  - **Setup.** How to install and upgrade the `nocobase-ai` Registry item, and how to keep an LLM key out of the repository and the transcript: the user runs a hidden-input command built for their own environment and verified with fake values, with the exact rules for writing it into a shell profile, `config.yml` or `.env`, and why `.env.local` and the starting environment override `.env`.
  - **Chat.** The readiness gate, `defaultEmployee`, attachments enabled on every chat surface unless the user declines them, `enableWebSearch` on every chat surface unless the user declines web search, controlled dialog and side-panel surfaces wired to the controller that a floating trigger opens, tasks and their tool allowlist, page context and forms, and the plugin's working example pages under `/dev/ai-components`, with what not to copy from them.
  - **Server.** Employees and tools register only through `AIResourceRegistrar`, and Skills only as `SKILL.md` files; the agent contracts — state, context and declared dependencies, the `invoke()` result, interrupts, error codes; running an agent unattended, as a real service account, with the conversation's own `skillSettings`, a bounded interrupt loop and a timezone; and `createAgent()` with its Skills and checkpointer.
  - **Configuration.** LLM services and `enabledModels`, MCP servers — credentials in `headers` or `env`, what is persisted and what a rename discards — attachment storage, and web search only on a provider that searches.
  - **Runtime extensions.** A new reference covers dynamic tools, a custom LLM provider and a direct model call. It replaces the separate `nocobase-ai-employee` Skill that sat unpublished in `@nocobase/ai-employee`, which no application ever received.

  The application development Skill in `@nocobase/app-skills` names the AI Employee plugin in its table of installed plugins, so an agent building an assistant feature learns that the plugin and its Skill exist.

- f6c3cd8: Let a configuration section declare validation and the fields the browser may read, and use it to hide sign-up when the server has disabled it.

  `defineAppConfig` in `@nocobase/app-server/config` now also takes an object, `{ defaults, validate, public }`, where `defaults` is an object or a function of the runtime; the function form keeps working unchanged. `validate` may be async and reports with `ctx.error(path, message, { fix })` and `ctx.warning(path, message)`. It runs when the application starts, where an error stops the start with every problem listed, on `AppConfig.reload()`, which refuses a configuration that breaks a rule and keeps the running one, and in `pnpm config:check`, which reports each problem with code `invalid`. `defineAppDatabaseConfig` now checks that `database.default` names a configured connection and that every connection sets a dialect. `checkConnections` moved from `@nocobase/app-cli` into `@nocobase/app-server/database`.

  `public` lists leaf fields, relative to the section, that are sent to the browser in a separate `public` block of the page's runtime configuration. The browser reads them with `config.public.get('<section>.<field>')` at the same path as on the server; `config.get` never returns them and, in development, throws when asked for one, and `config.public.get` warns with the published paths when asked for one that is not. Anything not listed is never sent, and an object, function or instance cannot be listed. `i18n.defaultLocale` is now always published this way; the client still falls back to `client.i18n.defaultLocale`. `pnpm config:check` lists the published values, and its `--json` result carries them under `public`.

  `@nocobase/app-plugin-authentication` adds `defineAuthConfig` for the `auth` section, which validates the `emailAndPassword` switches and publishes `emailAndPassword.enabled` and `emailAndPassword.disableSignUp`, and `useSignUpAvailable()` on the client. The templates declare `auth` with it, their `PasswordLoginForm` hides the sign-up link and `/register` redirects to `/login` while the server refuses sign-up. An existing application keeps working but must switch `server/config/auth.ts` to `defineAuthConfig({ defaults: { ... } })` for this to take effect; until then the plugin logs a warning at startup. Copy the updated `password-login-form.tsx` and `pages/auth/register.tsx` from the new template version to get the same behavior.

- c8ddd7d: Consolidate the authorization API. Resource types are either catalog types (`settings`, `composite`, `database.collection`), whose items and actions must be registered, or record types (`page`, `user`, `notification`, `hub.app`, `hub.host`), which declare type-level actions and judge each record; there are no `*` items. Business resources become composite resources, a built-in core mechanism: every Authorization has `authz.compositeResources` (which replaces `authz.business`) and reserves the `composite` resource type, so `businessPlugin()` is gone with no replacement and `resourceTypes.add({ type: 'composite' })` throws; `defineBusinessResource` is `defineCompositeResource`, every `Business*` type is `CompositeResource*` (`CompositeResource`, `CompositeResourceBuilder`, `CompositeResourceActionBuilder`, `CompositeResourceReference`, `CompositeResourceConditions`, `CompositeResourceApi`, `BindableCompositeResourcePermission` and so on) and the grant policy is `{ type: 'composite', scopes }`. Resource types carry no `title`: they are never displayed, and the library holds no translation keys. A composite composes exactly the grants its definition lists, on any type except another composite. A data scope no longer names a `collection`: it targets the one resource its grant actions address (`dataScopeTarget(action, key)`), whose type must declare `recordAccess: true` on `resourceTypes.add`, as `database.collection` does; `define` checks this when the type is registered, and `authz.compositeResources.validate()` and first use check types registered later. The library holds no display concepts. `@nocobase/app-plugin-authorization` provides `authz.ui`, also exposed to plugin setup contexts: `ui.sections.add` for the top-level sections `pages`, `business` and `administration` and one level of subsections (with `extend: true` for a subsection another plugin owns, as workflow owns `automation` and scheduler extends it), `ui.groups.add` for right-side groups, `ui.place(ref, { section, group? })`, and `ui.defaultSection(type, section)`. `pagesPlugin` registers the `pages.page` subsection, the only one the client fills, from its route tree. The client no longer remaps the `@nocobase/authorization` namespace. `authz.settings.add` no longer takes `section`; settings items and composites are placed with `authz.ui.place`, and unplaced ones land in their type's default section "Other". Startup validation runs after every provider has booted and reports unknown subsections and groups, placements of unregistered resources and unfit data scopes, throwing in development and logging a warning in production. A resource holds at most one default-access rule: the table is unique on `(resourceType, resourceId)` as well as `key`, and a second rule raises `DefaultAccessConflictError`, answered with 409. `authorizationToken` is the only service token: `permissionSetsToken` is gone, `authz.db` is now `authz.database`, settings items are registered with `authz.settings.add` and checked with semantic actions, and rule plugins build on `@nocobase/app-plugin-authorization/server/extension`. The client exposes `AuthorizationClient.snapshot/revision/invalidate/onInvalidated` and renamed management components. Every client page route must now declare `authz` (a check or `'skip'`); nothing is inferred from the route name. The authorization migrations and seeds were edited in place, including the new `key` column on default-access rules, so existing databases must be reset and reinstalled. A stored composite grant that no longer expands — an unknown action or data scope, an invalid scope value or policy — is skipped for that grant alone instead of failing every check of the identity: it permits nothing, a direct check of its action denies with `INVALID_GRANT`, and `createAuthorization({ onInvalidGrant })` is told once, which the application plugin logs; `authz.compositeResources.validateGrant` explains a stored grant, and the plugin's startup validation scans every stored Permission Set, throwing in development and warning in production. `authz.database.collections.add` treats a re-registration with the same actions as a no-op even when its title or description differ, keeping the first and reporting a startup warning through `collections.warnings()`; only different actions throw. `authz.resourceTypes.get(type).items.add(item)` remains the generic low-level item registration that `settings.add`, `database.collections.add` and `compositeResources.define` build on.
- d18e964: Declare environment variables on the configuration section they set, list them with `pnpm config:env`, and stop shipping environment variables nothing reads.

  `defineAppConfig` takes `env`, a map from variable to a mapping relative to the section, such as `{ APP_SERVER_PORT: envInteger('port') }`. The runtime loads these above the configuration file once the sections are known, and refuses one variable declared for two different fields. `defineAuthConfig` maps `AUTH_SECRET` itself, and the templates declare the rest in `server/config/session.ts`, `server.ts`, `app.ts`, `i18n.ts`, `snowflake.ts` and `spa.ts`. `server/environment.ts` is gone and `server/config.ts` loads only the configuration file. An existing application that keeps its own `server/environment.ts` still works, since a variable mapped twice to the same field is harmless; to move over, copy the `env` of each section file from the new template version and delete the mapping file.

  `pnpm config:env`, also in a built `dist/`, lists every variable the application reads — those its sections declare, with the configuration path each sets, and those the runtime reads itself, `APP_BASE_PATH`, `APP_CONFIG_FILE` and `NOCOBASE_STRICT_STARTUP` — and whether each is set, never its value. `--json` prints the same list. `RUNTIME_ENVIRONMENT_VARIABLES` in `@nocobase/app-server/config` names the runtime-read ones.

  `APP_NAME` is gone from the Hub's `.env.example` and from the `.env` that `create-app` writes for a Hub, which used to set it to the project directory's name: nothing read it, and an application's name follows from `APP_BASE_PATH`. The commented `API_CLIENT_*` lines are gone for the same reason. The Hub template gains a test that every variable `.env.example` names is one `config:env` lists. `pnpm build` no longer copies `DB_*`, `QUEUE_*`, `REDIS_*`, `SMTP_*`, `API_CLIENT_*` and the notification provider variables into `dist/.env`; nothing reads any of them.

- 91cc403: `PageContainer`, `PageHeader`, `RouteDialog`, `RouteDrawer`, `RouteChildPage` and `useRouteOverlay` now come from the NocoBase UI Library, which publishes them as the `page-container`, `page-header`, `route-dialog`, `route-drawer` and `route-child-page` components, and plugins install those instead of copying template files. They stay in `client/components/` under the same names and import paths. The template copies now match the library: exports carry explicit types, every component merges class names with `cn` from `@/lib/utils`, and the route overlays' close button is translated under `routeOverlay.close` rather than `actions.close`. Existing applications need no change; to adopt the library versions, run `npx shadcn@latest add @nocobase/page-container @nocobase/page-header @nocobase/route-dialog @nocobase/route-drawer @nocobase/route-child-page`, let it overwrite each copy you have not customized, and add `routeOverlay.close` to `client/locales/`.
- 0231d46: Type-check the paths read through `config.public`. `config.public.get` and `has` now accept only paths declared in the new `PublicAppConfig` interface, and `get` returns that field's type, so a mistyped path or a wrong value type fails `typecheck` instead of reading `undefined` at runtime. A section's owner declares its public fields by augmenting the interface from `@nocobase/app-client`; `i18n.defaultLocale` is declared by the client itself, and `@nocobase/app-plugin-authentication` declares `auth.emailAndPassword.enabled` and `auth.emailAndPassword.disableSignUp`. `PublicConfigPath` and `PublicConfigValue` are exported for code that forwards such a path.

## 0.1.0-beta.14

### Minor Changes

- 8240685: Replace the frontend references of the application development Skill with a frontend workflow, UI guidelines and a frontend handbook under `references/frontend/`.

  `references/frontend/ui-workflow.md` is now where every change under `client/` starts: it decides between a full workflow (a design file reviewed once, then an independent acceptance review with screenshots) and a quick change (edit directly, static checks only), and says what to read at each step. `ui-guidelines.md` holds numbered Must/Should rules for page templates, overlays, states, copy and accessibility, used to design pages and to review designs and implementations. `frontend-dev.md` routes each task to a topic document in `references/frontend/references/` — pages and routes, child routes, route-first dialogs and drawers, forms, calling endpoints, tables, styling, theme tokens and presets, copy and translations, frontend tests — with complete examples. The workflow ships fill-in templates for its artifacts and a Playwright screenshot script.

  The references these documents replace are removed: `client-pages-and-routes.md`, `client-child-routes.md`, `components-and-styling.md`, `react-hook-form.md`, `header-actions.md`, `client-api.md`, `theme-tokens.md` and `themes.md`. `i18n.md` now covers server-side text, the languages the application offers, the default language and fallback, and `testing.md` points frontend testing to the new handbook. Each template's `AGENTS.md` and `CLAUDE.md` point at the new documents.

### Patch Changes

- d7543b5: Support users.initialAdmin.email for fresh installations, defaulting to admin@nocobase.com when omitted, and document every initial administrator field in the template configuration examples.
- d5a18ff: Ship a `Dockerfile` and `Dockerfile.dockerignore` with every application template. The image builds the application from its own sources with `pnpm build`, cross-targets native modules for multi-platform builds, and runs `node dist/server/standalone.js` as the `node` user without pnpm, with configuration at `/app/config.yml` and storage at `/app/storage`. Set the mount path with `--build-arg APP_BASE_PATH=...`; `.env` is not copied into the image. `--build-arg DIST=prebuilt` packages a `dist/` built beforehand with `pnpm build --target linux-<arch>` instead, after checking that it matches the image's platform, Node major and mount path, and without its `dist/.env`. Existing applications do not receive these files on upgrade: copy both from the new template version. The official Hub image is now built from the Hub template's Dockerfile, keeps its data in `/app/storage`, and no longer fails to start with `EACCES` when `HUB_STORAGE_DIR` is unset; a deployment that mounted `/app/dist/storage` should mount the same volume at `/app/storage` instead.

## 0.1.0-beta.13

### Minor Changes

- 4e58fe3: Add `nocobase app config check` and `nocobase app config set`, run in an application as `pnpm config:check` and `pnpm config:set`, so a configuration is written by `config:init`, changed by `config:set` and verified by `config:check`.

  `config:check` loads the configuration through the application itself — its files, its environment and its code defaults — without starting it. A file that fails to parse, or a database driver that is not installed, fails here for the same reason it would fail a start. It then reports what loading alone does not show: a secret missing or still the placeholder, a `session.secret` that is regenerated at every start and so ends every session with the process, a top-level section nothing reads with the name that was probably meant, and a `${NAME}` written where it is not expanded and would be used as literal text. Databases other than SQLite are connected to, one connection each taken from the pool and handed back, without running SQL or migrating anything; `--connect` includes SQLite and `--no-connect` stays offline. Each finding carries the key and, where there is one, a command that fixes it, and the command exits non-zero on any error, or on any warning with `--strict`.

  `config:set` sets `key=value` assignments in the file the application reads, keeping its comments, and writes it once. A key under a section the application does not know is refused with the nearest known one, so a typo fails instead of being written where nothing reads it. With `--from-env` each value names an environment variable to read, so a secret stays out of the command line. After writing it loads the configuration again and reports any key an environment variable overrides.

  `config:init` now returns its `nextCommands` and, for a database other than SQLite, the `requiredSettings` still at a placeholder. On a terminal it asks for them, reading the password without echo, and tries the connection before writing. Run on an application that is already configured it leaves the file alone and reports `unchanged`, failing only when `--dialect` asks for a different database than the one configured.

  A built `dist/package.json` carries `config:check` and `config:set` scripts, and its `pnpm-workspace.yaml` sets `verifyDepsBeforeRun: false`, so running one of a deployment's own scripts never makes pnpm install first. `create-app` includes `pnpm config:check` in the `nextCommands` it returns.

  `AppConfig` gains `layers()`, which returns the code defaults and the values the application's own sources supply as separate read-only copies — the distinction a check needs to tell a known section from a misspelled one.

- 4e58fe3: Add `nocobase app config init`, which writes the configuration file an application starts from, and run it in an application with `pnpm config:init`.

  It generates `config.yml` from the application's `config.example.yml` so the example's comments reach the file people edit, fills in `auth.secret` and `session.secret`, and points `database.connections.main` at the selected dialect while leaving every other connection alone. The dialect defaults to the installed driver when there is exactly one, is asked for on a terminal when there are several, and must be given with `--dialect` in a script.

  The command installs nothing. Which dialects an application can run on is decided by the driver it depends on, so a missing one is reported with the `pnpm add` that supplies it — pinned to the range the installed `@nocobase/app-server` declares for that driver, because the newest release is not necessarily one the runtime was built against — rather than installed behind the user's back — in a deployment, where adding a driver to a built `dist` would be undone by the next build, it reports that the application has to be built again instead. Everything is validated before anything is written, so a run that reports a problem leaves the directory untouched and can simply be repeated once the driver is there.

  The three application templates now declare `@nocobase/db-sqlite`, the driver their own `server/config/database.ts` defaults to, so a new application can be configured and started without installing one first.

  `@nocobase/app-server` exports `OFFICIAL_DIALECTS` and `OfficialDialect` from `@nocobase/app-server/database`, so tooling that has to name the dialects reads the same list the runtime loads drivers from.

  The application development and deployment Skills describe the new step: how an application is configured, that the driver decides which dialects it can run on, and that a deployment writes its configuration with `pnpm config:init` inside `dist/`, from the `config.example.yml` the archive carries. The database Skill shipped with `@nocobase/db` now points at `pnpm config:init` rather than at a creation flag that no longer exists.

### Patch Changes

- 571e54e: Document where a Hub publishing key comes from in the application development Skill. `HUB_API_KEY` was named as a required variable without saying that it is created on Hub's API Keys page, bound to selected applications, and scoped to `upload-release`, `deploy`, or both, so agents and users had to find the entry point and permissions elsewhere.
- 1124eeb: Revert the Settings theme page and the converted theme presets.

  Theme selection returns to the header's Appearance popover, which again offers both the color mode and the theme list, and Settings → Theme is removed. The 30 presets converted from tweakcn are removed, the Compact and Spacious presets return in place of the single `default` density, and the `appearance` locale block goes back to `title`, `mode`, `preset`, `light`, `dark` and `system`. The theme references in `@nocobase/app-skills` describe the popover again, while keeping the guidance that surface and outline tokens name a layer rather than a shade.

## 0.1.0-beta.12

### Minor Changes

- 2ae6b2b: Ship the `nocobase-deployment` Skill with `@nocobase/app-skills`, so `nocobase skills sync` delivers it to every generated application instead of leaving it in the source repository where an application's agent never sees it. The Skill now reads the application's own README rather than repository paths, says that `pnpm build` already installs production dependencies into `dist/` and that `pnpm install --prod` there is a repair rather than a deployment step, and names both ways to enable a workflow whose deployed hash changed: **Enable new version** in workflow management, or the enable route called with the new hash. Each template's `AGENTS.md` points at the Skill next to the upgrade Skill, and the README's deployment section explains the same `pnpm install --prod` relationship.

### Patch Changes

- d5bafd4: Include the shadcn/ui React Hook Form guide in the application development Skill and require consulting it when implementing frontend form validation.
- 8f1ead4: Add `nocobase app db doctor`, which compares stored Collection metadata with the schema behind it and deletes the records whose table is gone.

  The physical schema and the Collection metadata are two records of what exists, and they can disagree: a table dropped outside a migration leaves its metadata record behind, and from then on resolving that Collection fails — including inside the migration that would recreate it, which is how the state becomes self-sustaining. Until now nothing reported it and nothing fixed it, so the only way out was deleting rows from `__nocobase_collection_metadata` by hand, which the documentation forbids for good reason.

  `ConnectionCollections.diagnose()` walks every metadata record, reports the ones whose physical table is missing as `COLLECTION_TABLE_MISSING`, and for the rest reports whatever resolving them reports. Only a missing table is marked `orphaned`, because deleting the record is then a complete fix; every other issue means the table is there and something in it no longer matches, which a migration has to reconcile.

  `db doctor` prints what disagrees per connection and exits non-zero while anything remains. `--fix` deletes the orphaned records and leaves the rest alone, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. The three templates gain a `db:doctor` script.

  `runAppCollectionsDoctor` is exported for hosts that run it themselves, and the connection selection the artifact generator already had is now shared rather than duplicated.

  The migrations reference also records why `onChecksumMismatch` defaults to `warn` and when to set `error` for a connection. The default was an implicit choice in the code, leaving a reader no way to judge whether to flip it: a checksum hashes the migration's file contents, so formatting the directory changes it and `error` would then stop the application from starting; startup runs migrations, so refusing to run turns drift into an outage on an upgrade where the compiled representation hashes differently. Nothing about the behaviour changes.

- ffafc2a: Replace notification configuration with named single-Provider Channels and send complete messages through a Channel-keyed map. Validate all messages before enqueueing, deliver native recipients independently, and retain retries bound to the original Channel and Provider. Simplify the test form and remove Provider instance names from delivery records with a new migration.
- a1a8690: Expire a task lock whose holder was killed, and add `nocobase app db unlock` to inspect and release one.

  A run that is hard-killed — SIGKILL, a stopped container, a lost machine — runs no cleanup, so its lock row survived it and every later run waited out the acquire timeout and then failed, until somebody deleted the row by hand. A holder now refreshes a `heartbeat_at` column every five seconds while it works, and a lock that has not been refreshed for thirty seconds is taken over by the next run, which then continues normally. The takeover is reported through `onStaleLock` and logged by the application, because it means a previous run did not shut down cleanly. A working run is never taken over: several missed beats are tolerated, so a slow database does not hand the lock to a second run.

  The lock table gains `heartbeat_at`, added in place when the table predates it. It cannot be a migration: the lock is what every migration runs inside.

  `db unlock` reports who holds each lock — the owner, when it was taken, and its last heartbeat — and releases the ones that have stopped beating. A lock that is still beating is reported rather than released; `--force` releases it anyway, which lets a second run start beside the first. It covers the migration and the seed lock together, takes `--connection` / `--all` / `--json` like the other database commands, and needs no migration or seed directory, since startup and plugins take the same locks. The three templates gain a `db:unlock` script.

  `Migrator` and `Seeder` gain `lock()`, which reads the lock without creating its table, and `unlock(options)`. `AppDatabaseTaskOperation` gains `'unlock'`, and a task result carries `lock`, `released` and `lockReason`. The exhausted-wait message now names the last heartbeat and points at `db unlock` rather than at deleting a row by hand.

- 183751a: Synchronize application Skills after installation and consolidate client and server development guidance into each template's root AGENTS.md.

## 0.1.0-beta.11

### Minor Changes

- 5380642: Hand the database API back to the `nocobase-db` Skill and keep the application side here.

  The application development Skill carried its own account of the database API because the package published none. Now that `@nocobase/db` ships a Skill of its own, two copies would drift, and the copy here had already fallen behind: it documented QueryAdapter but not Repository, and its seed example wrote rows through `query` when a seed context now defaults to `repository`.

  So the three database references keep what the application owns — where `database/<connection>/` sits, what `pnpm db:apply`, `db:reset` and `db:repair` do, how additional connections configure their tasks, legacy directory migration, checksum drift, compiled manifests, the task `config` reader, dialect packages and their fields, driver installation and native binaries — and point to the package's Skill for the API the files are written against. `migrations.md` loses the migration and seed examples, the field builders, the alter operations and the naming rules; `database-and-data.md` keeps resolving the manager, where data access belongs in an application, and generated IDs.

### Patch Changes

- 56613b2: Point the application development Skill at `client/pages/reference/` before it designs UI of its own. Every current template ships worked screens and one page per shadcn/ui primitive there, unrouted and kept to be read, so the Skill names which page to open for a list, a record editor or a settings screen, and says to copy the structure without importing or routing the source. An application generated before that directory existed does not have it, and the guidance says so rather than sending the reader after a missing path.
- d696700: Stop the `bubblegum` theme from turning settings pages into competing hues, and fix the token misuse it exposed.

  The preset was carried over from tweakcn verbatim, and upstream spends the generic surface and outline roles on decoration: `--card` was a cream 101 degrees of hue away from the pink `--background`, `--border` was `--primary` itself at chroma 0.18 against a median of 0.02 across the other thirty presets, and `--muted` was a cyan. One demonstration card and a few dividers carry that; a settings page stacking several panels over dozens of hairlines does not, and pages showed pink, cream, cyan and teal at once. Six light values are retuned — `--card`, `--border`, `--muted`, `--input`, `--sidebar-border` and `--sidebar-primary` — keeping those roles in the background's hue family and leaving the preset's colour in `--primary`, `--secondary` and `--accent`. The dark values, the radius, and every other preset are unchanged, and `THIRD-PARTY-NOTICES.md` records the deviation.

  The same pages also used tokens for something other than their role, which no neutral preset makes visible. Authorization's two page shells and four Hub pages painted the whole page with `bg-muted/20`, which is the page surface and belongs to `bg-background`; under a preset whose `--muted` is a real colour that was a film over the entire viewport. The AI employee page's read-only fields hand-rolled `bg-muted/40` instead of using the shared `Input` and `Textarea` with `disabled`, three information callouts were fixed `bg-blue-50`, and the MCP transport labels were fixed `bg-blue-100`/`bg-green-100`/`bg-amber-100`; the transports now take their three tones from the theme's chart series, which is what a preset defines to be told apart.

  Three fixed colours on settings pages are corrected while they are in hand. The AI employee page's missing-knowledge-base warning and the schedule detail page's target-issue icon named a light-mode ink with no dark counterpart, so both were close to unreadable on a dark card; they now carry one. The routes example reported a load failure in a fixed red, which is what `--destructive` is for.

  The theme authoring reference and the token reference now state the rule, so a preset converted tomorrow is checked against it.

- fa01814: Report migration and seed checksum drift as a warning instead of failing, and add `nocobase app db repair` to realign the recorded history.

  An executed migration or seed whose source has since changed no longer stops the run. `latest()`, `rollback()` and `run()` return the drift in a new `warnings` field, the CLI prints it, `--json` carries it, and startup logs it through the application logger. Set `onChecksumMismatch: 'error'` on a connection's `migrations` or `seeds` configuration, or at the top level, to keep refusing to run. A history record whose migration is missing from the sources entirely still fails regardless of the policy.

  `pnpm db:repair` rewrites recorded checksums to match the current sources, covering both migrations and seeds in one command. It previews before writing, prompts for confirmation unless `--force` is passed, supports `--dry-run` for inspection in CI, and conditions every write on the checksum it read, so a history changed in between fails rather than being overwritten. It never deletes a history record, so a repair cannot make an executed task run again.

- fa01814: Add `db apply` and `db reset`, and retire `migrate --fresh`.

  `nocobase app db apply` (`pnpm db:apply`) runs migrations and seeds as one plan, in the order startup runs them: each connection is migrated, then seeded. Only pending tasks run, so repeating it is safe. `nocobase app db reset` (`pnpm db:reset`) drops every managed schema object first and reruns both from empty; it asks for confirmation and requires `--force` in CI or a non-interactive terminal.

  `migrate --fresh` is removed and now exits with a pointer to `db reset`. It rebuilt the schema without reseeding, so it left the seed history cleared and no seed executed — the default connection recovered on the next startup, and a connection with `autoRun: false` did not.

  The `migrate` and `seed` commands are removed along with their template scripts; `db apply` replaces both. Running one half on its own is not a separate command, because both halves apply only what is pending: on an already-migrated database `db apply` applies seeds alone, and the one case it does not cover — migrating ahead of a deployment without seeding — can be served by a flag later without breaking anything.

  `runAppDatabaseTasks` accepts several task kinds in one plan through its `kind` option, which is what makes a reset correct across both kinds: one plan means a connection's schema is rebuilt by its migrations task before its seeds run.

- 7bde7bd: Add `nocobase app db rollback` and `nocobase app db redo`, so a migration corrected before its branch is merged can be re-run without resetting the database.

  Editing an executed migration changes nothing on its own: it is recorded as executed, so `db apply` skips it and the database keeps the schema the old source produced. Until now the only way forward was `db reset`, which drops every managed table and every row with it, or editing the history table by hand — which the documentation forbids, and which splits the two records of what exists: dropping a table without its metadata record leaves the Collection unresolvable.

  `db rollback` runs `down()` for the latest migration batch, newest first, and deletes its history records. The batch is the unit the history records, so a batch that mixed application and plugin migrations rolls back as one, and the confirmation lists every migration with the package it belongs to before anything runs. It fails having run nothing when a migration in the batch is irreversible or has no `down()`. `db redo` is that followed by `db apply`. Both are destructive in the same way and confirm the same way: CI and non-interactive terminals require `--force`, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. Seeds are not re-run, so rows a seed inserted into a table the batch recreates are not restored.

  `Migrator.rollback()` accepts `{ dryRun: true }`, which is what the confirmation is built from: it takes the lock, resolves the batch, rejects an irreversible one, and reports what a run would undo without running any `down`. `MigrationRollbackResult` gains `records` — the batch's history records in rollback order, carrying each migration's package — and `dryRun`. `AppDatabaseTaskOperation` gains `'rollback'`, which applies to migrations alone: a plan including seeds is refused, because seeds have no inverse.

  The three templates gain `db:rollback` and `db:redo` scripts. The migrations reference now documents re-running a corrected migration, states what `db:repair` is and is not for — it records that the schema already matches, so using it on a change the database never received leaves the schema wrong and nothing recording that — and lists each internal table with the command that maintains it.

- 56613b2: Index `client/pages/reference/` so an agent can find the right page instead of listing the directory. A new `README.md` there maps the screen being built to the example page and the blocks inside it, and the interaction needed to the component page that demonstrates the primitive, with the Base UI API detail each one is easy to get wrong; every example page now opens with a module comment naming the patterns it holds, the component or block holding each one, and the parts that are demonstration filler.

  The application development Skill points at that README and turns "read a worked page" into ordered steps: pick the page from the table, read its header, open only the blocks the task needs, check the primitives exist, copy the skeleton without the mock data or frame, and move the strings into the application locales. Its components reference gains a section on Base UI composition — `render` in place of `asChild`, `data-icon` on icons beside text, grouped menu items, nullable `onValueChange` values — and a table of the compositions the template ships in `client/components/`, including that `toast.add` needs a `Toaster` the shell does not mount.

- d4783c2: Guide agents to preserve extension components and page source during customization, disable frontend feature availability reversibly, and enforce disabled operations on the server.
- d4783c2: Guide application agents to scope formatting, lint, type checking, tests, builds, and runtime verification to affected files, projects, or packages, expanding checks only when the impact requires it.
- d696700: Give every settings surface the token that matches what it is, so panels stop disagreeing with one another.

  The permission set editor is where this shows: its two tabs sit in one panel, and the permission configuration tab painted itself `bg-background` while the assignment tab inherited the panel's `bg-card`, so switching tabs changed the page colour under the same heading. The same mistake is spread across the settings pages, and none of it is visible under a preset whose page and card are near-identical.

  Each token names a layer rather than a shade, and every site now uses the one that describes it. A panel resting on the page is `bg-card`, which is what the AI tools and skills pages already used while the LLM service, MCP service, conversation, API key, user and notification log panels named the page surface instead — two lists in one plugin, one framed and one flat. A dialog or drawer is `bg-popover`, which is what the shared `Sheet`, `Dialog` and `Popover` primitives use and what six hand-rolled drawers and dialogs did not. An opaque sticky header, footer or table head names the surface it scrolls within rather than the page behind it. A form control names no surface at all and inherits the one it sits on, the way the shared `Input` and `Textarea` do with `bg-transparent`; twenty hand-rolled inputs, selects and text areas were pinned to the page colour and showed through as a differently coloured box inside every card.

  The styling reference now states which token describes which layer, and why picking one because it happens to look right is what puts a page-coloured block inside a panel.

- d696700: Make the compact density the only density and call it Default.

  Settings → Theme no longer offers Compact and Spacious as two cards with one palette. The former Compact preset is now `default`, the fallback every fresh browser starts on, and the former Spacious preset is gone. Every other preset takes the same `--spacing` of `0.2rem` and the same tighter line heights from `sm` to `4xl`, so switching palettes never changes the density; each keeps its own corner radius. A browser that saved `compact` falls back to `default` and sees the same theme; one that saved `default` now sees it at the compact density.

  The `appearance.themes.compact` label is removed and `appearance.themes.default` reads "Default" / "默认". The theme references record `default` as the fallback and the new typography values.

- d696700: Ship 30 more theme presets, converted from the tweakcn collection.

  An application now starts with 32 presets to choose from in Settings → Theme: the two it had, and 30 palettes covering minimal, warm, pastel, brutalist, terminal and night looks. A converted file states the same tokens as the shipped presets — the fonts, text sizes, spacing and shadows Default defines — and takes only the colours and corner radius from upstream, so each one reads as Default with a different palette and none needs a font resource. The upstream opacity, shadow, letter-spacing and spacing values stay out, which is what keeps CJK rendering and density consistent across the grid.

  The palettes are the upstream ones and have not been re-audited for contrast against this application's components. The theme reference now records the conversion rules, and `client/theme/themes/THIRD-PARTY-NOTICES.md` in each template names the source revision, the Apache-2.0 licence and the values the conversion drops.

- d696700: Move theme selection out of the header popover and onto a Settings page.

  The header entry is now a single button that switches between light and dark and says what it does through its tooltip and accessible label, instead of a popover offering both the color mode and the theme list. Choosing a theme is a longer-lived decision and gets a page of its own: Settings → Theme renders every registered preset as a preview card in an auto-filling grid with the selection marked, and filters the grid through a search field, so an application with dozens of themes stays workable. Selection still lives in the browser, under the same storage keys and `config.yml` defaults.

  The page declares `authz` on its route, so it is visible to administrators by default and grantable to another role through the permissions interface like any other page. `system` stays a valid configured default: the header button moves to the opposite explicit mode on its first click.

  The `appearance` locale block now carries `toggle` and `theme.{title,description,search,empty}` in place of `title`, `mode`, `preset`, `light`, `dark` and `system`; the theme labels under `appearance.themes` are unchanged. The themes and header-action references describe the new page and the in-place toggle.

## 0.0.2-beta.10

### Patch Changes

- 43592e9: Support users.initialAdmin credentials for fresh installations, preserving legacy defaults when omitted and assigning root permission to the configured administrator without resetting existing accounts.
- 43592e9: Expose a read-only config.get() reader and service container to migration and seed callbacks. Inject application configuration snapshots for startup and CLI database tasks and document configuration and rollback semantics.

  Restrict application database task service access to the ID generator and reuse the templates’ application factory for CLI migrations and seeds. CLI tasks share the application database manager and dispose application and scope resources without booting providers or triggering autoRun.

  Simplify createAppCommands to one options object with lazy rootDir-based runtime and application discovery and optional factory overrides.

## 0.0.2-beta.9

### Patch Changes

- 5e3c802: Extract shared application development and build tooling into app-tools and runtime CLI commands into app-cli. Keep template entry points and application composition local, preserve supported commands and development restart behavior, and document customization and upgrade boundaries.

  Remove the application client and server inspection commands, their development-only CLI registration, and related guidance.

- 9f52fc6: Correct route authorization guidance to use the existing authz field instead of the removed access field.
- 5e3c802: Isolate client inspection and file-watching test caches from running Vite development servers to prevent missing lazy dependency chunks. Document cache ownership for auxiliary Vite instances.
- 8124b03: Mirror every synchronized skill into `.claude/skills/` as a relative symbolic link, so Claude Code discovers the skills an application's NocoBase packages ship. Claude Code reads only `~/.claude/skills/` and `<project>/.claude/skills/`, so a synchronized `.agents/skills/` was invisible to it while globally installed NocoBase 2 skills stayed available. Removing a package or a skill drops its link, application-owned entries are left alone, and a real directory occupying a `nocobase-` name is reported rather than overwritten. Ignore the generated mirror in the template and generated `.gitignore` files alongside `.agents/`.
- 5e3c802: Restart development processes when .env or .env.local changes, reloading client and server environment configuration while preserving shell overrides and strict startup behavior.
- 5e3c802: Replace template development forwarding files with a single dev entry and a direct proxy helper import. Expose the dev lifecycle through the tools launcher and keep development implementation modules and tests inside app-tools.

  Consolidate standalone server dependency operations into one template entry and keep build utility implementations and exports private to app-tools.

  Organize template scripts by purpose and remove redundant test:all, refine, template pack:check, and plugin:skills:sync shortcuts. Keep the application CLI entry and legacy CLI compatibility command unchanged.

## 0.0.2-beta.8

### Patch Changes

- e819ad3: Make the application tests shipped with templates runnable after scaffolding with a custom project name and installed npm packages, and document how to keep these tests portable.
- 24f142b: Remove centered width constraints from PageContainer examples and related application development guidance.

## 0.0.2-beta.7

### Patch Changes

- 71d159c: Preinstall editable File Registry components and their OOXML client dependency in the Default template so applications can reuse authenticated DOCX, XLSX and PPTX previews. Clarify component reuse, dependency ownership and separate Skill/UI upgrade steps in the file and application development guidance.

  Keep the shared file preview dialog wide on desktop and within the viewport on small screens, and normalize Date metadata in its refresh key for strict application linting.

- 836014a: Synchronize the shared layout containers and AppLayout organization with Examples while preserving template branding and Hub navigation ordering. Update application guidance for the shared layout components and layout-owned permission checks.

## 0.0.2-beta.6

### Patch Changes

- f93f147: Remove the default SQLite driver dependency from application templates. Application creation supplies the database driver selected by --dialect, defaulting to SQLite.

## 0.0.2-beta.5

### Patch Changes

- 64b3fdb: Integrate source-qualified database authorization and native relation policies with AI data services. Preserve explicit route group extensions, translated resource search, Hub ownership checks, API key cleanup, and protected permission-set assignments across user deletion. Update shared application guidance for the split authorization plugins.
- 64b3fdb: Document business authorization development, scope-rule configuration, inherited subjects and server enforcement in the published Skills, with application-level guidance to select the authorization workflow. Make installed Skills self-contained with client integration, code-versus-seed decisions, complete API contracts and the current sales collaboration and delivery examples.
- 64b3fdb: Focus authorization Skills on designing and implementing application business permissions. Consolidate repeated API guidance, add a policy-bound transactional workflow example, require model development and accompanying business permission configuration according to each requested change, and correct seed imports and optional-rule examples.
- 64b3fdb: Add business-action authorization middleware for existing Repository route definitions. Intersect request constraints with endpoint policies, reject incomplete multi-scope shortcuts, and demonstrate project queries and editing in the authorization example. The example's project edit now uses `salesProjects:updateOne` with Repository input/output and 404 for out-of-scope targets.

  Document when to use generated CRUD versus custom business handlers in the authorization development Skill. Remove the separate authorization example Skill and its package publication entry.

  Remove the collection-aggregated `authz.db.repositories` adapter and its public types. Use `authz.db.authorizeRepository` with explicit business-action mappings for generated Repository routes.

- fe564d9: Support database selection with --dialect and non-interactive structured output with --json. Generate local database connection settings, install compatible drivers, and guide agents through configuration before startup.
- fe564d9: Default generated applications to verifyDepsBeforeRun: false so running development, build, or startup scripts does not implicitly install dependencies. Document explicit installation after dependency changes and preserve template-provided settings.
- 64b3fdb: Remove Refine from client authorization checks. Use `AuthorizationClient.can({ resource, action })` instead of the removed two-argument signature, and import `useCan` from `@nocobase/app-plugin-authorization/client`. Migrate page guards, navigation, and notification visibility while preserving session isolation and realtime permission invalidation.

  Remove the Refine access-control configuration and legacy global authorization client accessors. Resolve the application-owned client through `useAuthorizationClient()` or `authorizationClientToken`. Settings actions now revoke stale access immediately; route checks no longer bypass the authorization page or translate Refine CRUD action names.

  Unify route authorization under `authz: 'skip' | { resource: { type, id }, action }`. Normalize default rules during registration and share them across page guards, navigation, permission discovery, and inspection. Remove the legacy `access` field and string resource adapter.

  Limit settings action checks to the actions each page uses, keep the permission-set action helper internal, and avoid rebuilding navigation twice when selecting a route.

- fe564d9: Add opt-in strict startup verification that propagates job import failures and exits development and production processes on startup failure.
- fe564d9: Transform the queue loader in both Vitest presets so dynamically discovered TypeScript jobs load through the test runtime instead of Node's strip-only loader. Document the shared preset requirement for application job-discovery tests.

## 0.0.2-beta.4

### Patch Changes

- e9da3c2: Resolve installed official database drivers asynchronously from application configuration before provider registration or standalone database tasks. Configure only the needed dialects and install their optional peer packages in application dependencies. Preserve explicit driver registrations and synchronous core manager APIs; direct core consumers continue to register drivers explicitly. Standard development and test loaders require no synchronous ESM compatibility configuration.

## 0.0.2-beta.3

### Patch Changes

- a255f91: Use the Compact theme by default across application templates while preserving configured defaults and saved browser preferences. Label the other theme Spacious instead of Default to avoid confusing its name with the default selection. Update theme development guidance.
- e55b17d: Document top-right header interactions: localized tooltips for navigation entries and built-in hover menus or configuration panels with default dismissal behavior.
- e13ed84: Organize Hub storage by ownership, add explicit managed revision and log directories, retain legacy layouts, and provide an offline migration preview and copy workflow. Keep standalone Hub data outside build output and place template build archives under storage/exports with matching publishing defaults.
- e13ed84: Make development logs concise and application-scoped while retaining structured file diagnostics. Route configuration and authentication diagnostics through application logging, reduce routine startup and request noise, distinguish optional AI Skill directories from missing configured paths, and align development console settings across templates. Document that deployed applications need rebuilding to adopt the current logging protocol.
- 64733b6: Clarify that useRouteOverlay must run in a descendant of the intended overlay, with complete usage examples and guidance on avoiding the parent context in nested overlays.
- e13ed84: Persist per-deployment phase and failure logs and expose application runtime logs in Hub with scoped access, incremental reading, retention, and independent file and console outputs.

  Unify runtime logging configuration and source routing, merge default outputs into app files, connect workflow diagnostics with execution identities, and preserve legacy configuration and historical log readability.

  Enforce hosted capture policy, declare the Host server runtime peer, merge paged source logs chronologically with bounded opaque cursors, and preserve correlation and error details when truncating oversized records. Handle expired scans explicitly in the Hub viewer and downloads.

  Route HTTP request logs to separate request files by default in all application templates.

- e13ed84: Unify application directory fields and path helpers in AppPaths, shared by configuration factories, runtime and Application. Replace ConfigPaths and runtime.configPaths with AppPaths and runtime.paths, and construct applications through createAppFromRuntime so Host logging policy and the runtime application reference are wired consistently.

  Standalone applications declare their deployment root separately from their code root. Configuration and default persistent storage use that deployment root in both source and compiled execution. Explicit storage paths take precedence over HUB_STORAGE_DIR, and embedded applications retain Host-provided volumes.

  Standardize Hub storage and expanded releases on the hub, host and apps layout, remove legacy layout detection and offline storage migration commands, and replace appDeploymentsDir with appRevisionsDir. Expanded releases use appRevisionsDir/<appId>/<sha256>; standalone discovery records the selected revision. Consumers must update removed path and storage APIs and configure existing data locations explicitly before adopting this release. Rebuild application artifacts with the updated runtime and templates.

## 0.0.2-beta.2

### Patch Changes

- d4ca00e: Expose useApiClient as a no-argument Hook for resolving the current application's API client and document it as the convenient React entry point. Existing useService(apiClientToken) calls remain supported.
- d4ca00e: Clarify React API client access through useApiClient and retain explicit client resolution for non-React code in application and inbox Skills.
- f13bd0c: Clarify page authoring references, child routes for page Tabs and overlays, and page container ownership in the application development Skill.
- 365a9fe: Document semantic translation key naming, grouping, interpolation, and rename guidance with examples for application and plugin development.
- 60fa139: Preserve Hub publishing guidance in the shared application skill and scope it to Default applications that provide upload and deploy commands.
- d4ca00e: Document frontend API client usage, request and Repository response contracts, uploads, cancellation and error handling in a dedicated application Skill reference.
- d4ca00e: Use useApiClient() for React API client access across application pages, plugins and shared examples, preserving application-scoped client resolution.
- 60fa139: Wait for the final deployment result by default in app deploy and app upload --deploy. Support --no-wait for asynchronous acceptance, preserve explicit --wait compatibility, and keep upload-only commands independent of deployment polling.

## 0.0.2-beta.1

### Patch Changes

- 6e15911: Register all application plugins as production dependencies so they reach deployments, migrate legacy development declarations, and preserve declared version ranges when registering existing plugins.

  Document plugin dependency placement and migration in the shared application development Skill.

## 0.0.2-beta.0

### Patch Changes

- d86f6aa: Synchronize agent skills from direct NocoBase package dependencies with the new skills:sync command while preserving plugin:skills:sync compatibility, and share application development and upgrade skills through @nocobase/app-skills across all application templates.

  Add package:remove to uninstall a NocoBase dependency and clean up its synchronized skills and ownership records, reusing plugin unregistration for plugin packages. Document the removal workflow in application templates and the shared development and upgrade skills.

## 0.0.1

### Patch Changes

- Add the initial NocoBase application development and upgrade Skills.
