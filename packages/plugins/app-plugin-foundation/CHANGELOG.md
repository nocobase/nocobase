# @nocobase/app-plugin-foundation

## 3.0.0-beta.6

### Patch Changes

- 0760761: Reorganize long functions and duplicated or unused code without changing behavior.
- 15e0891: Add System settings › Edition and support to `@nocobase/app-plugin-foundation` for Community applications (`ce`): the edition in use, what Professional and Enterprise add, and links to upgrade in Customer Portal, compare prices, contact NocoBase or ask in the forum. `@nocobase/app-server` now publishes `edition` and `templateVersion` in `public.app` from the application's `package.json` so existing Community applications get the page automatically when upgrading while commercial editions never register it. A partner who provides the application sets `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`) to their referral code, and the Customer Portal link carries it without a change to the template or the image.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-authorization@3.0.0-beta.6

## 3.0.0-beta.5

### Minor Changes

- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- fc4c63a: Show the API key, AI usage, plugin and approval management lists on the page background instead of a white panel, as the other lists already are, and give the plugin list's header the same grey background as theirs.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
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
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.4

### Patch Changes

- 89b4fcd: Show the column headings of the sign-in methods, notification channels, notification templates, delivery log, plugins and database fields lists in the same size, weight, height, padding and color as the other settings lists. Notification templates marks a channel type without a configured channel with a warning icon and tooltip instead of a second heading line, and shows its categories as lighter, shorter rows. The plugins list no longer repeats the enabled and not-enabled counts as bars inside the table.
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

## 3.0.0-beta.3

### Patch Changes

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

## 3.0.0-beta.2

### Minor Changes

- 23d57bf: Tell a project's own plugins from official and third-party ones: the plugins page marks and filters them, `GET /api/foundation/plugins` and `plugin inspect` return `source`, and `pnpm build` records it for deployments.

### Patch Changes

- e15894b: Let a plugin list exported entries it has deprecated in `nocobase.deprecatedEntries`. The plugins page and `plugin inspect` no longer report such an entry as missing, `plugin register` no longer writes it, and applications that still register it keep working. The Scheduled jobs plugin declares its `./cli` entry deprecated, so new applications no longer see it reported as only partly enabled.
- 5f049cc: Show the homepage cards of plugins that are installed but not enabled, such as Knowledge base, Mailboxes and Approvals, in their place among the built-in capabilities, marked Not enabled, to people who may see System settings › Plugins; such a card opens the command that enables the plugin, with the redeploy step in a deployment. The cards follow the order and the titles of the System settings menu, with the Knowledge base, which has no System settings page, last; the AI and Appearance cards now lead administrators to System settings. `@nocobase/app-plugin-foundation/client/page-kit` exports `usePluginRows` so another page can open the plugins page's enable dialog.
- eac8722: Return complete list metadata and structured size errors, honor all granted fields and collection keys, protect rule submissions, and resume incomplete knowledge indexing.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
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
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.1

### Patch Changes

- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- eb81b81: Shorten and clarify the descriptions, hints and labels across System settings and Personal settings. Interface and appearance and Preferences now say what they set under their titles; the appearance defaults link to Preferences, the hidden System settings entry shows the application's own settings address, the key rules link to Roles and permissions only for people who may open it, and the Schedules note on Running links to the Runs tab.
- 343dc6b: Make the filter bars of the settings lists alike: Review member keys, the Schedules and Runs tabs of Schedules and the Plugins list put the search first, then their filters as gray segments (Schedules and Plugins keep their counts), side by side from the left and wrapping on a narrow screen, and show a Reset button while any filter or search differs from its default. The Runs tab chooses its schedule in a searchable field and its time range in a standard select instead of the browser's native lists. The Mail accounts tab hides its status row while there is no status to choose.
- 91b804a: Show Refresh on the Mailboxes, Plugins, Database and File storage settings pages and in My mailboxes as one outline icon button with a "Refresh" tooltip that ends its group of actions, spins while it refreshes and ignores repeated presses until the refresh finishes.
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
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.27

### Patch Changes

- 4af2f32: The Plugins settings page no longer copies several commands at once: repairing, updating and, set apart, disabling an enabled plugin each have their own command block and copy button, so pasting an update or repair command can never disable the plugin. A copy that finishes after its dialog closed is no longer reported as copied in the next one, and the result is announced to screen readers. The disable command is withheld, with the reason, while enabled plugins still require the plugin (all of them, through other plugins too, in the order to disable them), while the application's own code imports it, or while its `package.json` declaration is missing; the enable command leaves optional plugins out and lists them apart. Commands start with the application's package manager.

  A plugin's requirements now include the plugins it lists in `dependencies`, not only its non-optional peers, and an optional peer is never reported as a missing requirement. `classifyPluginRegistration` treats a plugin registered in some of its client, server and CLI composition roots but not all as `PARTIALLY_REGISTERED`, including a missing CLI registration, and returns the entries left out in `unregisteredEntries`; the page and `plugin inspect` say which part is missing.

  `GET /api/foundation/plugins` answers with `Cache-Control: private, no-store`, rejects an empty or overlong `client` name, returns each plugin's `edition`, `pluginPolicy`, `unregisteredEntries` and `referencedBy` and the application's `packageManager`, and passes on documentation links only with `http:` or `https:` addresses. A failed manifest read is reported to that request and no longer cached as a missing plugin, a source checkout is read again on every request so a plugin registered under `pnpm dev` shows after a refresh, installed plugins are looked up no further than the application's workspace root, and the application's `package.json` beside the server directory is preferred over one at the archive root. `PluginSchema` and `PluginsMetaSchema` are exported as `ZodObject`s so an ejected route can extend them.

  The page uses the standard page header with a Refresh button, keeps the loaded list with a notice when a refresh fails, tells an expired session and a missing permission apart from a failure, keeps the Needs attention filter selectable after nothing needs attention, offers Clear filters on an empty result, keeps the filter and search in the address, and follows the current list and language in an open dialog. It shows the edition a commercial plugin needs and marks a deprecated one, tells a preinstalled development dependency apart from a plugin that is only declared, stacks plugins below 1024px instead of squeezing their titles, uses theme status colors, translates the dialog's close button, and is available in Korean and Russian, for 12 languages.

  `plugin register` refuses to enable a plugin while a non-optional plugin peer is neither registered nor named in the same command (`PLUGIN_REQUIREMENT_MISSING`). `plugin remove` refuses, like `plugin unregister`, while a registered plugin requires the plugin or the application's own code imports it. `plugin update` accepts a plugin the application only declares, such as a Skills-only plugin. `pnpm build` records each development plugin's `edition`, `pluginPolicy` and plugin dependencies for the deployed Plugins page.

  `@nocobase/app-server/plugins/source-entries` now holds the composition-root editor `plugin register` and `plugin unregister` use (`listPluginSourceEntries`, `addPluginSourceEntry` and `removePluginSourceEntry`), and `findPluginSourceReferences` from `@nocobase/app-server/plugins` removes a plugin's registrations in memory with that same edit and counts every runtime import left in the application's code, including a default import the registration array does not use, so in a source checkout the page withholds the disable command exactly when `plugin unregister` and `plugin remove` refuse; parse results are cached per file while its text is unchanged. A deployed Plugins page offers the disable command directly: it is run in the source project, where the command line checks it. `plugin register` also requires the plugins a plugin lists in `dependencies`, and counts a declared Skills-only plugin as enabled. A deployment's record of a development plugin no longer counts an entry its `exports` exclude with `null`. A partly registered plugin names each part left out — its pages, its data and API, or its commands — and a failed workspace lookup is retried on the next request.

- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- Updated dependencies [b8bc80f]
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
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 0.1.0-beta.26

### Patch Changes

- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [f05b7c4]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [14b10c0]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.46

## 0.1.0-beta.25

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [0709d4e]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.1.0-beta.24

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.42

## 0.1.0-beta.23

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- 1b92cdb: Show preinstalled plugins as “Not enabled” in the plugin list without a development dependency suffix.
- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [52d0b0d]
- Updated dependencies [c12d990]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [78bdca8]
- Updated dependencies [87e3dac]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.41
  - @nocobase/app-client@4.0.0-beta.14

## 0.1.0-beta.22

### Patch Changes

- 89c4785: List development dependency plugins under Not enabled in deployed applications without installing them as production dependencies.

## 0.1.0-beta.21

### Minor Changes

- a6b9b74: Replace the App Foundation overview with a Plugins page under System settings › System (`/settings/plugins`): the plugins an application uses, their versions and states, grouped as enabled and not enabled, with the plugins needing attention first and the commands that enable, update or disable each one. It reads `GET /api/foundation/plugins`, and both the page and the API require the new «Plugins · View» settings item (`foundation.plugins` / `read`) instead of unrestricted access. A plugin that ships only a CLI entry counts as enabled when the application's `cli/plugins.ts` registers it, and the disable command lists separately the enabled plugins that need it and those that only use it optionally. The earlier `/settings/foundation` and `/settings/capabilities` addresses open the new page.

  Removed: the capability overview, the Features and extensions guide and all of its detail pages, the source, API and database scans with their evidence, module matrix and record counts, the saved snapshots and background scan, the `foundation modules build` command and its `afterServerBuild` hook, the `foundation` configuration section with `FOUNDATION_SCAN_ON_START`, the `page:capability-guide` grant, and the `./capability-guide`, `./cli`, `./config` and `./client/pages` exports together with `CAPABILITY_GUIDE_ACCESS`, `groupFoundationNavigation` and the client factory's options. A new migration drops the `foundationSnapshots` table. Both templates register `foundation()` without options, no longer register the plugin's CLI or its configuration section, and the default template's home page no longer shows the built-in capability cards.

### Patch Changes

- a6b9b74: Register the Foundation overview and capability guide as system settings pages. The overview moves to `/settings/foundation` with a redirect from its previous address, and capability guide links keep their existing URLs. Without `settingsGroup` the pages join the built-in System category.
- a6b9b74: Add the Schedules System settings page at `/settings/automation/schedules`, registered by the Scheduler client plugin, with three tabs: Tasks (state, rule, next and last run, totals, pause and resume, each Schedule's detail and runs), Runs (the history of every Schedule, filtered by Schedule, result and time range) and Configuration (the jobs configuration Schedules run on, read-only, and the Schedules still active in the database that the running code no longer defines). Replace the page with `routeComponentOverrides` under `@nocobase/app-plugin-scheduler:schedules`.

  Fix the Scheduler permissions: the API now checks the `scheduler.schedules` settings item the role editor offers instead of a page grant that did not exist, so a role granted Schedules · Read can use it. Its reading routes check `read`, and enabling and disabling check the new `manage` action (403 `SCHEDULE_MANAGE_REQUIRED` without it).

  List items gain `sourceType`, `from`, `to`, `limit` and `lastRun` (the latest run's status, reason and finish time); the list's `meta.jobs` describes the jobs configuration and where each value comes from, without passwords, and lists `removedFromCode`; the detail gains `upcomingRuns`; and `GET /api/scheduler/occurrences` returns the history of every Schedule, filtered by `scheduleId`, `status`, `from` and `to`, cursor-paged by each run's planned time. A migration fills in the planned time of runs recorded before it was kept and adds two indexes to the occurrence table.

  `AppConfigAccessor` gains the optional `layers()`, `environmentVariableMappings()` and `loadedEnvironmentVariables()` methods, so a plugin can tell whether a value comes from `config.yml`, the application's own environment variables or a default. The capability guide's scheduler steps name the new page and permissions.

- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
- Updated dependencies [1048669]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.20

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
- Updated dependencies [a6b6b7c]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38
  - @nocobase/app-cli@1.0.0-beta.34

## 0.1.0-beta.19

### Minor Changes

- 3e87619: App Foundation's `foundation.scanOnStart` setting (`FOUNDATION_SCAN_ON_START`, factory `defineFoundationConfig()` from `@nocobase/app-plugin-foundation/config`) turns off the background scan an application submits at start; it defaults to `true`. With it off, opening the page, Refresh and Count records still start a scan. `createTestAppConfig()` in `@nocobase/app-testing` sets `foundation: { scanOnStart: false }` for every test application, so tests no longer spend seconds of CPU on the scan or wait for it when the application closes; pass `config: { foundation: { scanOnStart: true } }` to keep it. Both templates register the `foundation` section.

### Patch Changes

- 8be5180: Move Features and extensions to `/settings/capabilities`. Require a grantable page permission for Features and extensions, protect direct detail links, and expose its access control under system configuration permissions.
- 8be5180: Let Features and extensions fill the available page width while retaining responsive outer spacing consistent with other settings pages.
- @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.37

## 0.1.0-beta.18

### Patch Changes

- 368299b: Open the first matching feature detail by default in the desktop Features and extensions catalog.

## 0.1.0-beta.17

### Patch Changes

- c522d01: Present Features and extensions in System settings with consistent capability details showing their purpose, current configuration and management entries, and expandable Agent requests for adding or improving features. Combine language capabilities into one entry and distinguish personal and application API key management interfaces.
- c522d01: Add a capability guide at `/capabilities` listing the application's core modules and dependent plugins, including examples. Browse a numbered catalog with type and keyword filters, then open consistent details explaining each capability's purpose, current configuration, and how to add or improve it with an Agent. The home page links to the same catalog, while the protected runtime foundation page retains its URL and access.
- c522d01: Add a concurrency configuration overview with explicit unavailable runtime values and focused Agent guidance for shared coordination, independent services and default service selection. Clarify that concurrency control does not replace idempotency.
- c522d01: Clarify the Database Explorer interface and its application-wide access permission. Provide focused Agent guidance for adding the read-only browser and configuring access without implying per-connection or field-level restrictions.
- c522d01: Show complete package names in the core and plugin catalog, allow long identifiers to wrap on narrow screens, simplify Chinese module names, and describe Foundation as a catalog of capabilities and usage guidance.
- c522d01: Present concurrency as one plugin capability, include its core module in developer references, and support searching by covered core package names.
- c522d01: Give expandable configuration actions a stable accessible name matching their visible title.
- c522d01: Organize remaining feature and example details around application configuration, interface availability, and specific Agent actions, keeping unavailable configuration evidence explicit.
- c522d01: Provide the feature configuration detail pages directly from the Foundation plugin so applications can reuse them without template-owned pages or locale resources. Discover application routes and permissions through public runtime APIs and remove duplicate template implementations.
- c522d01: Present the capability catalog as Features and extensions in System settings, replacing the App usage entry while preserving the protected runtime page. Use the header breadcrumb to return from an entry without losing catalog filters.
- c522d01: Resolve internal component aliases from source in workspace consumers so application typechecks do not require a prior plugin build; keep published aliases targeting compiled output.
- Updated dependencies [7508a76]
- Updated dependencies [fb4659d]
- Updated dependencies [6fbf389]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/app-plugin-authorization@1.0.0-beta.37
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/jobs@1.0.0-beta.6
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 0.1.0-beta.16

### Patch Changes

- 1d28bde: Lay out the App foundation page for scanning: capabilities wrap in a responsive grid (a single list on phones) with a status badge on every tile, selection shown by its own border and marker, readable extension names with the full package identifier kept, and key numbers grouped by capability.
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/app-client@4.0.0-beta.9
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-authentication@2.0.0-beta.19

## 0.1.0-beta.15

### Patch Changes

- 03d8ce5: Show App foundation statistics as a plain name followed by its value, without Chinese measure words, and use sentence-case metric labels in the other languages.

## 0.1.0-beta.14

### Patch Changes

- 9998ac4: Organize application administration as one System settings sidebar entry that opens a home page of cards grouped by category, with URL-backed tabs inside a module. Route navigation accepts an optional `description` that the settings home shows on each card, and App Foundation declares one. Existing settings URLs, route ids and authorization stay unchanged; updating dependencies alone keeps an existing application's navigation, so reconcile the application-owned navigation transform, routing, settings pages and locales with the `nocobase-app-upgrade` Skill's System settings navigation guide.
- Updated dependencies [78bdca8]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.36
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.32

## 0.1.0-beta.13

### Minor Changes

- 99de914: Persist App Foundation snapshots and refresh them through background Jobs on first use, manual refresh or a changed running kernel version. Retain historical results and independent record-count timestamps across restarts, and show compact statistics with explicit pending and partial states. Replace GET refresh/count flags with protected POST actions and active-scan status polling.

### Patch Changes

- be17408: Preserve database model associations through proven local callbacks and query accessors, and reject malformed request header names.
- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [9933a9a]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.18
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-authorization@1.0.0-beta.35

## 0.1.0-beta.12

### Patch Changes

- 27e5adc: Restore evidence-backed data model associations through guarded service factories while retaining unknown, mutation, escape, and termination barriers.

## 0.1.0-beta.11

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
- Updated dependencies [b29a336]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.34
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.31

## 0.1.0-beta.10

### Patch Changes

- 54a4215: The App Foundation page combines duplicate static navigation groups and reports physical foreign keys separately from logical relationship fields.

  应用底座页面会合并重复的静态导航分组，并将物理外键与逻辑关联字段分别统计。

- Updated dependencies [b6934ad]
- Updated dependencies [d3f0c92]
- Updated dependencies [a0b4568]
- Updated dependencies [12b1f64]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [b6934ad]
- Updated dependencies [171f7fb]
  - @nocobase/app-plugin-authentication@2.0.0-beta.16
  - @nocobase/app-client@4.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24
  - @nocobase/app-cli@1.0.0-beta.30

## 0.1.0-beta.9

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- Updated dependencies [7770b46]
- Updated dependencies [7770b46]
  - @nocobase/app-cli@1.0.0-beta.28

## 0.1.0-beta.8

### Patch Changes

- d61fff2: Recognize proven official authorization identity continuation and pure local documentation factories when collecting API dependencies. Keep unknown extensions, authority escapes and terminating paths conservative. Add the identity-resolution success condition to version-1 manifests; builders and readers must be upgraded and rolled back together because earlier readers reject this condition.

## 0.1.0-beta.7

### Patch Changes

- 9de4995: Keep observed statistics visible when registered extensions await recognition. Show identified tables and counted results without asserting business ownership or exhaustive coverage, omit metrics without a reliable value, and preserve real zero, dated history and genuine read failures.

## 0.1.0-beta.6

### Patch Changes

- b51bc80: Reuse validated compiled page associations within each application instance while refreshing dynamic evidence normally. Show a lightweight initial collecting placeholder, retain known counts during refresh, and group the Examples Foundation menu with system management.
- b51bc80: Preserve proven normal-success API dependencies with explicit database and framework middleware conditions in Foundation details and source-free builds. Retain unknown and terminating path barriers, and cover the Examples Articles build and request rejection behavior.
- b51bc80: Verify resolved import provenance before applying framework success-path contracts, keeping local overrides and unresolved local aliases from creating false capability associations.
- b51bc80: Keep reliable Foundation observations with their original dates when reads fail, show pending information instead of unsupported negative conclusions, and distinguish partial file statistics from complete totals. Use the top Refresh button for capability updates and retain page retry when the initial overview request fails.

## 0.1.0-beta.5

### Patch Changes

- 7085345: Recognize explicitly declared package-local TypeScript path aliases and finite local route constructors when collecting page capability associations. Keep unresolved aliases and unsupported route computation incomplete, preserve package boundaries and source limits, and retain the existing build artifact format.
- Updated dependencies [756f3df]
  - @nocobase/app-plugin-authentication@2.0.0-beta.14

## 0.1.0-beta.4

### Patch Changes

- c69d6e5: Follow proven Hono handler order when associating API dependencies with business modules. Preserve middleware and explicit continuation, omit unreachable or uncertain downstream contributions, and retain other confirmed evidence when analysis is incomplete. Respect registration exits and class initialization boundaries, and avoid certain matches for unsupported wildcard suffixes. Rebuild and deploy consuming applications to regenerate their module association artifacts.
- 5edb056: Read the application's package inventory and built page associations from its server package when an embedded host points the application root at the archive extraction directory.
- Updated dependencies [58531da]
  - @nocobase/app-client@4.0.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.27
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/db@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-plugin-authorization@1.0.0-beta.31

## 0.1.0-beta.3

### Patch Changes

- 040b540: Recognize backend routes and service providers in published plugin layouts. Preserve confirmed data-model catalog totals and partial schema statistics when Collection definitions are missing or unreadable, without exposing driver errors.

## 0.1.0-beta.2

### Patch Changes

- 4d61361: Recognize data-model dependencies in existing applications that resolve the API client through useService, return memoized request helpers, generate routes from literal tuples, or register backend routes through local helpers. Keep request paths paired with their own HTTP methods and preserve the associations in source-free deployment manifests without executing application code.

## 0.1.0-beta.1

### Patch Changes

- 4c23514: Bound Foundation database reads and Collection previews, make exact business record counts explicit with retained timestamps, add protected searchable Collection pages, recognize composed APIs and explicit service dependencies in the module matrix, and label matrix icons with accessible tooltips.

  Keep Collection evidence compact with bounded name tags and move the searchable catalog into a height-limited dialog with automatic, composition-aware search and fixed pagination controls.

  Recognize enabled model services as AI capability use for native OnlineAgent and model gateway applications without requiring stored Agent records, preserve independent Runner evidence, and leave unreadable configuration unconfirmed.

- Updated dependencies [f8f64ad]
  - @nocobase/app-server@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.12

## 0.1.0-beta.0

### Minor Changes

- 62da032: Add App Foundation for administrators with unrestricted access: a dynamic capability overview, live statistics, business-module associations, qualitative value explanations, and resolved provider package versions. Collect evidence read-only inside the plugin, include recognized installed capabilities and registered extensions, and distinguish installation, registration, configuration and use. Support all ten Client locales and responsive layouts.

  Derive module associations from registered navigation, authentication and authorization declarations, bounded value-reachable source references, and explicitly matched API handlers. Ignore unused imports, type-only references and unrelated handlers. Keep unsupported or unreadable evidence undetermined rather than guessing usage; report incomplete counts and refresh failures. Cache successful overviews for 30 seconds with a manual refresh action.

  Expose optional immutable Client and Server registration snapshots so the plugin can discover provider-only and locales-only registrations without reloading contributions. Keep collection, classification, authorization and presentation in the Foundation plugin.

  Show deduplicated related package names and versions once within capability details, keeping technical discovery counts and diagnostic evidence internal. Export a permission-preserving helper for placing the Foundation link last in an existing settings navigation group.

### Patch Changes

- 62da032: Install and register App Foundation in the default template so unrestricted administrators can inspect an empty application immediately. Provide a localized settings group that merges into application-owned settings as business administration is added, while retaining the protected /foundation route and server authorization.
- 62da032: Preserve application module capability associations in a validated deployment artifact generated by the Foundation CLI build hook, without shipping business source code. Register the hook in the default template. Read all permission configuration pages before reporting totals, and synchronize the generated UI Registry catalog.
- Updated dependencies [62da032]
- Updated dependencies [8b30952]
- Updated dependencies [4f0d96e]
  - @nocobase/app-client@4.0.0-beta.1
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.26
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30

## 0.0.1

### Patch Changes

- Add the initial plugin scaffold.
