# @nocobase/app-plugin-config

## 3.0.0-beta.6

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- bb5954b: Changing a password or display name and inviting users now ask before Cancel, the close button, Escape or a click outside drops what was typed. While a password or display name is being saved, its dialog stays open and the browser's Back button does not leave the page.

  A failed save now shows above the first field of the change password, display name, invite users, new role and model service dialogs and of the Appearance page, and what was typed stays. A wrong current password, a new password of the wrong length, two new passwords that differ and an Appearance value the server refuses are told under their own fields.

  The model service dialog marks its required fields, and deleting a role asks in an alert dialog that a click outside no longer closes.

- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [6ee5d95]
- Updated dependencies [e1c7a62]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/config@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.5

### Minor Changes

- ac0b4d7: Allow migrations to seed secret configuration values with the application keys in the migration transaction.

### Patch Changes

- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.4

### Patch Changes

- 41becc5: Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [5c95324]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [4238cb0]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

## 3.0.0-beta.3

### Patch Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

- 7eeadff: Show the theme's own primary color in the watermark picture, the live preview and the color scheme pictures of Appearance, each in the scheme it shows.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 16ec355: Polish several system settings pages. Authentication renames its sign-in preview to "Sign-in page contents", since it lists both shown and hidden entries. The system key search and the MCP module search show a magnifier and a button that clears the search in one click; clearing the MCP search keeps which modules are open. "Reset to default" on Appearance and the other configuration settings is a small button with a restore icon that reads as clickable without hovering. The page size menu on Departments & members and Job titles is the same menu as the Users list, still offering 10, 20 and 50.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [eac8722]
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [eac8722]
- Updated dependencies [fc6a48b]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Minor Changes

- 98d78bc: API key rules now live in the application configuration as `apiKeys.allowSameAsMe`, `apiKeys.personalMaxDays`, `apiKeys.personalDefaultDays` and `apiKeys.idleDisableDays`. System settings › API keys › Key rules saves them to the configuration store over `config.yml`, shows where each rule comes from, restores a `config.yml` value, refuses a stale save and becomes read-only without a store; `API_KEYS_*` environment variables and `config.locked` fix them for a deployment, and `pnpm nocobase config` manages them. In the configuration `0` means no limit or off. `PATCH /api/apiKeys/rules` replaces `PUT` and takes the configuration revision and only the rules that change. Rules saved in `apiKeyRules` move into the store on upgrade, and `apiKeys.maxScopedKeyDays` is read as the former name of `personalMaxDays`. `@nocobase/app-plugin-config` adds `seedConfigStoreEntries` for migrations that move a plugin's settings into the store, and a `@nocobase/app-plugin-config/server/migration` entry that loads its migration helpers without the rest of the plugin, and the Default template registers the `apiKeys` section.

### Patch Changes

- 33b859f: Clarify the Chinese copy of the invitation dialog, Account and security, Notifications and My mailboxes, and show a pointer cursor on the "Go to Preferences" and "Show runs" links.
- 5a91d3f: Shorten the Appearance settings page name from Interface and appearance to Appearance across English and remaining locales in the menu, breadcrumb, page title and permission lists.
- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 3.0.0-beta.1

### Minor Changes

- 91c033b: Redesign System settings › Interface and appearance: upload logos and the browser tab icon instead of typing addresses, see each image on a light or dark ground with a clear message when it cannot be shown, preview the page in light or dark and with the sidebar expanded or collapsed, and reset a setting from its label row. Uploaded images are stored on the default disk and served from `/api/config/appearance/assets/<name>` to everyone, including the sign-in page, and below the application's mount path images now load correctly in the settings preview.
- 66f2678: Make the brand watermark an image setting on System settings › Interface and appearance, laid out with the logos and the browser tab icon: it shows the built-in NocoBase watermark by default, takes an uploaded image, a path or a link of your own, and shows no watermark when left empty, in the application and in the live preview alike. `client.app.watermark` now accepts an image address or `''`; `true` and `false` from earlier versions keep showing or hiding the NocoBase watermark, and a custom logo no longer turns the watermark off by itself.

  A configuration field can now declare every scalar type it accepts with `types`, so a runtime write may replace a value of another type, such as a `config.yml` switch, while every other field still keeps its type. On Interface and appearance, Reset to default on the brand watermark always brings back the NocoBase watermark, even over a value set in `config.yml`.

### Patch Changes

- 91c033b: Shorten the Chinese name of the Interface and appearance settings page to 外观 (外觀 in Traditional Chinese) in the menu, breadcrumb, page title and permission lists.
- 4141cf3: Center the text vertically in the segmented choices of Interface and appearance (System settings entry and Personal settings open mode), which sat too high in their pills.
- 353e07f: Draw the default color scheme and theme in System settings › Interface and appearance with the same picture cards as Personal settings › Preferences, give Preferences the same section cards and plain language select as System settings, and report a save with a toast that reloads the page when the change takes effect at once. The sidebar footer's own title, subtitle and link are now a Professional and Enterprise feature: Community applications keep the NocoBase footer and no longer offer those settings; footer text a Community application stored or set in `config.yml` is ignored.
- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- eb81b81: Shorten and clarify the descriptions, hints and labels across System settings and Personal settings. Interface and appearance and Preferences now say what they set under their titles; the appearance defaults link to Preferences, the hidden System settings entry shows the application's own settings address, the key rules link to Roles and permissions only for people who may open it, and the Schedules note on Running links to the Runs tab.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [870b3c5]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [6afc09a]
- Updated dependencies [7ba8ff4]
- Updated dependencies [5846d2e]
- Updated dependencies [ebf826a]
- Updated dependencies [a1191ca]
- Updated dependencies [eb81b81]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
- Updated dependencies [3cb65d3]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-authorization@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/config@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.6

### Minor Changes

- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- 7a3c815: Replace the fixed category-grouped settings sidebar and three-way `settingsMenuStyle` switcher with composable `item`, `submenu`, `group`, and `divider` primitives in `client/config/settings-menu.ts` (deprecating `defineSettingsCategories()`). By default, single-page settings entries flatten directly to top-level items while multi-page suites such as AI render as default-collapsed submenus that expand automatically when active or matched by search; legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently accepted without error.

### Patch Changes

- e4b260b: Keep the save bar on the Interface and appearance settings page within the form column, so on wide screens it lines up with the form cards instead of stretching under the live preview.
- 56e12f7: Check secrets against the proposed provider type in `config set` so the CLI warns about shell history and catches environment variable names before saving. Document how to replace an entire entry when switching types in settings routes.
- eb4004e: Allow server plugins to declare configuration variants with isolated validation, redaction and storage policies. Add named entry helpers for settings routes and expose variant fields and write targets in configuration manifest and explain output.
- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 0.1.0-beta.5

### Minor Changes

- 6dfdd78: System settings start with a new Application & appearance category. Its page, Interface and appearance, lets administrators change the application's name, logos, color scheme, theme, layout and default language through `/api/config/appearance`, with a permission a role can be granted (`config.appearance`).

  The default language applies without a restart in applications that declare `apply: 'live'` for `i18n`, as the Default template now does. People who chose a language themselves keep it. `I18nRuntime` gains `setDefaultLocale()`, and `SYSTEM_SETTINGS_CATEGORIES` gains `application`, ordered before `account`.

- f41dd78: The Application configuration page at `/settings/config` no longer has a permission of its own, so roles and API keys no longer list Application configuration among the permissions to grant. Every signed-in person who knows the address can open the page and read `GET /api/config` and `GET /api/config/status`, with secrets redacted.

  BREAKING: the `config.application` permission and the `settings.config` page permission are removed, and a migration removes both from stored roles. Scoped API keys and service-account keys can no longer read the two routes. `readonlyReason` in their answers is never `noPermission` any more.

### Patch Changes

- Updated dependencies [6dfdd78]
- Updated dependencies [d9fd004]
- Updated dependencies [9190175]
- Updated dependencies [1f2e5ee]
- Updated dependencies [dd7aa0a]
  - @nocobase/app-client@4.0.0-beta.22
  - @nocobase/app-server@5.0.0-beta.21
  - @nocobase/i18n@2.0.0-beta.4
  - @nocobase/app-plugin-authentication@2.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.21

## 0.1.0-beta.4

### Minor Changes

- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

### Patch Changes

- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [85624f7]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.48

## 0.1.0-beta.3

### Minor Changes

- 39a7f6e: Rebuild System settings › Application configuration around a collapsible section sidebar that folds to icons, keep the search, state filter and open section in the address, list unsaved changes for review before saving, ask before leaving with unsaved changes, and use shadcn components throughout.

## 0.1.0-beta.2

### Minor Changes

- 120b31c: Remove the built-in `file` configuration store (`config.store.type: file`, `config.store.path`, `config.store.shared`, `appFileConfigStore`, `CONFIG_STORE_FILE_UNDER_HOST`, and the `@nocobase/config/file-store` subpath export) and introduce `configStoreRegistryToken` with `ConfigStoreProvider` in `@nocobase/app-server` so plugins can register runtime configuration store backends selected by `config.store.type`, mirroring `configNotifierRegistryToken`.

  `ConfigStore` in `@nocobase/config` now supports optional `supportsSecrets?: boolean` (replacing hardcoded `store.name === 'file'` secret checks) and optional `shutdown?(): Promise<void>`, which `ConfigStoreProvider` invokes when the application shuts down. Store registrations in `configStoreRegistryToken` accept `{ requiresDatabase?, createNodeStatusReader? }`, binding `configNodeStatusReaderToken` only for the active store so multiple store plugins can coexist without colliding. Selecting an unregistered non-`none` `config.store.type` explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores.

  `@nocobase/app-plugin-config` now registers the `database` store through `configStoreRegistryToken`, and its HTTP routes (`GET /api/config/status`, `POST /api/config/restart`, conflict handling) and `@nocobase/app-cli` (`config check`, `config status`, `config set|unset --target store`) resolve any registered store and optional node-status reader from the registry instead of hardcoding package names or store names. Updated the Default template's `config.example.yml` and the plugin development skill's configuration reference accordingly.

  Deployments that previously configured `config.store.type: file` (or `APP_CONFIG_STORE=file`) now fall back to disabled runtime writes (`none`) with a `CONFIG_STORE_DISABLED` warning, and values stored in the standalone YAML store file are no longer loaded; move those values into `config.yml`, environment variables, or a registered configuration store such as `config.store.type: database`.

### Patch Changes

- eae4198: Add System settings › Application configuration (`/settings/config`), registered in the Default template. It lists every runtime setting with where its value comes from, in groups with search and state filters; settings loaded at startup are folded away. People with «Application configuration · Change» edit the settings the server marks as changeable, review each change with a dry run that says when it takes effect, save them together, and reset stored values to their defaults. Secrets are entered blank and never shown. A setting waiting for a restart shows its running value beside the one after the restart, and the page asks the deployment to restart instances, explaining how to restart by hand when it cannot. A save based on an outdated revision says so and keeps the unsaved changes. The Instance sync tab shows each instance's store revision, pending restarts and load errors, and warns when instances are not notified of changes or run with different deployment settings. Without a configuration store, or for people who may only view it, the page is read-only.
- 1931318: Allow live runtime editing of client layout, logo variant and sidebar footer settings (including custom footer fields out of the box), expose declared field enum choices on configuration items, add localized catalog labels for client settings, and offer dropdown choices with an empty placeholder for unset enum settings.
- eecdac1: Show configuration write targets and revisions in one CLI lookup, discover settings by section, and report validation details and store-specific repair guidance.

  Configuration discovery keeps `editable` consistent across the CLI and API and exposes `storeWritable` in the CLI. The Default template uses `APP_LOG_LEVEL` for the log level override.

- 4220c5e: Fix named configuration entries: replacing an entry with another type no longer fails on a field an environment variable sets for the old type, an unset `mailers.default` is no longer reported as a secret, and mailer validation names the field at fault, such as `mailers.system.host`. On System settings › Application configuration, changing an entry's type clears the previous check's errors, a state filter combined with a search still finds an entry by its type's title, a field that refers to an empty group says to add an entry there first, and the entry cards' Add button no longer competes with the restart banner. Custom variant forms also receive `keepsSecret`, `shadowed` and `sealed`, and a field registration's `undefined` property no longer erases a lower-priority title or description.
- e3c0f34: Discover named configuration groups, their available variants and whether credentials can be sealed through the configuration API, even when a group is empty.
- 2f0b273: Organize System settings › Application configuration by top-level configuration section, with a section list, cross-section search and one card per named entry group whose entries can be added, edited, replaced and removed online after a dry run, or viewed when read-only. Plugins and applications extend the page through `configFormRegistryToken` from the new `@nocobase/app-client/config` entry.
- 957e1b5: Give the Interface and appearance, Mailboxes, File storage and Notification channels sections of System settings › Application configuration panels of their own: a live preview of the application shell above grouped branding, color, layout and footer controls; the OAuth redirect URL to copy above the mail Providers; setting a default disk and testing a running disk from its row; and the built-in notification channels apart from the others. Mail, file storage and notification settings pages link to their section for people who may open it, and the AI agents and knowledge base sections get translated titles. Named entry cards accept extra row actions through `renderActions`, and a variant registration can give its rows an `icon`.
- a4a79f6: Document the database configuration store, management API and writable field migrations, and clarify field metadata, server updates and CLI write targets in the application Skills.
- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- Updated dependencies [b8bc80f]
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
- Updated dependencies [9fcbd08]
- Updated dependencies [8bc0034]
- Updated dependencies [1931318]
- Updated dependencies [eecdac1]
- Updated dependencies [4220c5e]
- Updated dependencies [e3c0f34]
- Updated dependencies [a2cc867]
- Updated dependencies [2f0b273]
- Updated dependencies [957e1b5]
- Updated dependencies [585f28e]
- Updated dependencies [120b31c]
- Updated dependencies [723f1ba]
- Updated dependencies [9432400]
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [87aa522]
- Updated dependencies [78ef556]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [c86221c]
- Updated dependencies [5e0c017]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [90fffb1]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9fcbd08]
- Updated dependencies [b8f2103]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/config@0.1.0-beta.6
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 0.1.0-beta.1

### Minor Changes

- a74b558: The runtime configuration store stays off by default (`config.store.type: none`); set `config.store.type: database` or `APP_CONFIG_STORE=database` to turn it on.

  The configuration plugin serves `GET` and `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`, guarded by the new «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`) and closed to the built-in Agent. Each item reports the redacted value the running instance uses (with the value after a restart as `pendingValue`), source, default without the store (`baseValue`, `baseSource`), a stored value a higher layer hides, a `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, `readonly`) and the store operations the caller may perform. Writes return `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`) with a `hint`; `changed` says whether the store changed and `changedPaths` lists the paths; a value an environment variable shadows is saved and reported with the variable instead of being refused, writing the current value changes nothing, and writing the default keeps the entry with a `CONFIG_STORE_EQUALS_BASE` warning. Audit records of `config.update` and `config.restart` carry paths, operations, revisions and the restart scope, never values.

  Instances share changes through a configuration notifier (`configNotifierRegistryToken`, `configNotifierToken`; the built-in `inProcess` adapter reaches one process, and a plugin registers one that reaches every instance) and poll the store revision every `config.sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30 seconds by default). Each instance records its revision, pending restarts and errors in the `configNodes` table under `config.node.id` (`APP_CONFIG_NODE_ID`). `restartOrchestratorToken` lets a Host or cluster plugin restart instances. `app.config.items()` and `app.config.revisions()` describe the configuration for these entry points.

  The CLI writes the store without a running server with `config set|unset --target store`, reads node status from the database with `config status`, explains a value layer by layer with `config get --explain`, lists values by state with `config list --status`, and moves stored values between environments with `config store export|import|clear`, keeping sensitive values, connection-string credentials, copies of secrets and keys below a sensitive name sealed. The plugin's permission labels are translated into every supported language. `config get --json` reports sources as the API does: a deployment source is `deployment` with its `sourceName` instead of `file`, and each item lists its store `actions`. Every committed `app.config.update()` call, not only the API, announces the change to other instances and records the node's status.

- 4462812: A sealed configuration store value that the configured secrets keys cannot open, or plain text stored at a secret path, no longer stops the application: the path falls back to the value below the store, startup logs `CONFIG_STORE_UNSEALABLE` with only the path and reason, `config check` lists the path with a fix, and setting or unsetting the path replaces the entry without opening it. `@nocobase/app-plugin-config/server` exports `renameConfigStoreEntry()` and `removeConfigStoreEntry()` for plugin migrations that rename or remove a writable field, migrations can resolve the secrets service, and the plugin development Skill requires such a migration in the same change.
- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.

### Patch Changes

- ab409f6: Harden runtime configuration writes: keys below a secret-looking mapping are named by their public parent in diffs, status, update results, audit records, provenance and validation issues, whose messages also mask such keys; a connection string with a credential is sealed in the database store, refused by the YAML store and redacted in every output, including libpq key-value strings with quotes or semicolons in values, semicolon strings with unparsable tokens and JDBC URLs. Node status no longer comes back after an instance stops, uses time-zone-aware timestamps and never counts a node that refused the latest revision as applied. The configuration routes answer for the YAML store, no store and no database with a clear error or the right revision, and a restart is audited with its outcome. On the command line, `config store clear` also removes entries the store cannot open and entries the configuration ignores and checks `--if-revision` and `--path` when nothing matches; store commands and `config status` work while the configuration is invalid so it can be repaired; `config get` and `config list` conceal copies of secrets an environment variable overrides and show published leaves below secret-looking names; `config list` reports warnings and the values an instance starting now runs with; `config unset` reports a stored value that still decides the path; and `config store export` reports entries it could not open and replaces an existing file atomically with owner-only permissions.
- f5a9a0d: Wire `AppScope.restartOrchestrator` into `restartOrchestratorToken` during runtime application creation so single-host in-process applications can handle `POST /api/config/restart`, refresh `configNodes` after external `app.config.reload()` calls (such as Host configuration publishes), and redact secret-looking mapping keys in `AppConfig.preview()` shadowed paths.
- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [0caea49]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/audit@0.1.0-beta.2
  - @nocobase/config@0.1.0-beta.5
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-plugin-authorization@1.0.0-beta.46

## 0.1.0-beta.0

### Minor Changes

- Persist application configuration overrides in the default database with revision checks and sealed sensitive values.
