# @nocobase/app-template-default

## 3.0.0-beta.18

### Patch Changes

- 4f2f7ed: Simplify the home page purchase order example prompt to focus on suppliers, purchase orders, line items, and summary cards without approval or notification workflows.
- 0e2d7ef: The Default template preinstalls the passkey plugin without registering it: System settings › Authentication offers Passkey with the command that registers the plugin. A button of the sign-in page can bring its own text in place of "Continue with …". The upgrade guide says what an existing application changes, and what replaces the former guide pages.
- 42e0f18: Mirror the application shell in right-to-left languages such as Persian and Arabic. The sidebar, its collapse button and the phone's navigation drawer sit on the right, the Agent panel docks or floats on the left, and borders, arrows, swipes and the panel's resize handle follow. Left-to-right languages look and behave as before.
- Updated dependencies [454b686]
- Updated dependencies [019d249]
- Updated dependencies [253b6c6]
- Updated dependencies [da7db27]
- Updated dependencies [9b8f3a4]
- Updated dependencies [0e2d7ef]
- Updated dependencies [0e2d7ef]
- Updated dependencies [42e0f18]
- Updated dependencies [acb9823]
  - @nocobase/app-plugin-authorization@3.0.0-beta.7
  - @nocobase/app-plugin-users@3.0.0-beta.7
  - @nocobase/app-plugin-department@3.0.0-beta.6
  - @nocobase/app-plugin-api-keys@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.8
  - @nocobase/app-plugin-agents@3.0.0-beta.9
  - @nocobase/app-plugin-config@3.0.0-beta.6
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.4
  - @nocobase/app-plugin-scheduler@3.0.0-beta.7

## 3.0.0-beta.17

### Patch Changes

- 6829b25: Support quality and performance fixtures on isolated PostgreSQL databases and populate performance page parameters.
- 4b3b8b2: Load people on demand in the agent usage filter and search the active directory in pages.
- 832550a: Every settings list shows the same table heading as Users. The personal, system and member API key lists use the standard data table, become cards on phones, and mark expiring, expired and disabled keys with the standard status badges.
- 0760761: Reorganize long functions and duplicated or unused code without changing behavior.
- 15e0891: Add System settings › Edition and support to `@nocobase/app-plugin-foundation` for Community applications (`ce`): the edition in use, what Professional and Enterprise add, and links to upgrade in Customer Portal, compare prices, contact NocoBase or ask in the forum. `@nocobase/app-server` now publishes `edition` and `templateVersion` in `public.app` from the application's `package.json` so existing Community applications get the page automatically when upgrading while commercial editions never register it. A partner who provides the application sets `NOCOBASE_PARTNER_CODE` (`foundation.partner.code`) to their referral code, and the Customer Portal link carries it without a change to the template or the image.
- Updated dependencies [8622a56]
- Updated dependencies [0760761]
- Updated dependencies [26a0ccc]
- Updated dependencies [bf36d6f]
- Updated dependencies [4b3b8b2]
- Updated dependencies [4b3b8b2]
- Updated dependencies [cc64f90]
- Updated dependencies [4b3b8b2]
- Updated dependencies [832550a]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-plugin-agents@3.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-department@3.0.0-beta.5
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.7
  - @nocobase/app-plugin-notification@3.0.0-beta.7
  - @nocobase/app-plugin-api-keys@3.0.0-beta.6
  - @nocobase/app-plugin-scheduler@3.0.0-beta.7
  - @nocobase/config@3.0.0-beta.3
  - @nocobase/app-plugin-foundation@3.0.0-beta.6
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/app-plugin-template-print@3.0.0-beta.3
  - @nocobase/app-plugin-config@3.0.0-beta.6
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-authz-default-access@3.0.0-beta.4
  - @nocobase/app-plugin-authz-restriction-rules@3.0.0-beta.4
  - @nocobase/app-plugin-authz-sharing-rules@3.0.0-beta.4
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3
  - @nocobase/app-plugin-database-explorer@3.0.0-beta.3
  - @nocobase/app-plugin-i18n@3.0.0-beta.3
  - @nocobase/app-plugin-message-broker@3.0.0-beta.3
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.4
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.4

## 3.0.0-beta.16

### Minor Changes

- e1c7a62: Show a list with no records, no matching records or a failed first load as one centered message on the page instead of an empty table with a zero count. Clear filters and Retry sit under the message, and a failed load no longer offers actions that need the list. System settings › Users and › Runtimes use it.

  `@nocobase/app-client` exports `ListEmpty`, `ListNoResults` and `ListError`, with `page` and `inline` densities and default text in every built-in language. `DataTable` and `ListFeedback` render them and take `placeholder` for a page's own icon, title, description and density.

  An application generated from the template now scans the installed `@nocobase/app-client` for Tailwind classes, which it silently skipped before. An existing application merges the new `tailwind.config.mjs` to get these messages styled; see the upgrade Skill's list feedback checklist.

- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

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
- 6ee5d95: Show the error of a required input inside an input group, such as the password on the sign-in page, below the input instead of inside it.
- 95224fb: The sign-in page leaves out the password form, and the links that belong to it, while password sign-in is turned off.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- 5b6ea2a: Bring the inbox and More icons closer together in the phone header. The bare icon buttons stand side by side and are slightly narrower, and an unread count stays fully visible and clear of the next icon, also while More is open. Wider screens are unchanged.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- caff70c: New applications use Node.js 24.24.0 for Docker builds and the runtime image. To update an existing application, set `NODE_VERSION` to `24.24.0` in its Dockerfile and rebuild the image.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- 22af7af: Line up the settings search with the sidebar menu, the back arrow and title of the settings list on a phone with its entries, and the Mail folders with the shortcuts at the bottom of the Mail sidebar. Searchable Mail lists show a hand until they open and a text cursor while they are searched.
- 0ede83a: Correct the `sidebarMenus` example: a sidebar that draws its own content, such as the approval center's, can be turned off there but not rearranged.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
- 0b6afc3: The Default template lists two-factor authentication, turned off, among its authenticators, and its sign-in page shows the second step. The upgrade guide says what an existing application changes.
- Updated dependencies [e9fb740]
- Updated dependencies [53ea727]
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [3aa7d9f]
- Updated dependencies [8c686de]
- Updated dependencies [e9fb740]
- Updated dependencies [96fcf5b]
- Updated dependencies [8c686de]
- Updated dependencies [8c686de]
- Updated dependencies [8c686de]
- Updated dependencies [8c686de]
- Updated dependencies [8c686de]
- Updated dependencies [e9fb740]
- Updated dependencies [d373ccf]
- Updated dependencies [1d01ef7]
- Updated dependencies [e9fb740]
- Updated dependencies [6ee5d95]
- Updated dependencies [8c686de]
- Updated dependencies [e1c7a62]
- Updated dependencies [958bd4c]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [fc4c63a]
- Updated dependencies [e22982f]
- Updated dependencies [e9fb740]
- Updated dependencies [bb5954b]
- Updated dependencies [9932395]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-agents@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/config@3.0.0-beta.2
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/jobs@3.0.0-beta.5
  - @nocobase/app-plugin-department@3.0.0-beta.4
  - @nocobase/app-plugin-notification@3.0.0-beta.6
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.4
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.4
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.6
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-plugin-api-keys@3.0.0-beta.5
  - @nocobase/app-plugin-authz-default-access@3.0.0-beta.4
  - @nocobase/app-plugin-authz-restriction-rules@3.0.0-beta.4
  - @nocobase/app-plugin-authz-sharing-rules@3.0.0-beta.4
  - @nocobase/app-plugin-config@3.0.0-beta.6
  - @nocobase/app-plugin-database-explorer@3.0.0-beta.3
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/app-plugin-foundation@3.0.0-beta.5
  - @nocobase/app-plugin-i18n@3.0.0-beta.3
  - @nocobase/app-plugin-scheduler@3.0.0-beta.6
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-template-print@3.0.0-beta.3
  - @nocobase/lifecycle@3.0.0-beta.3

## 3.0.0-beta.15

### Patch Changes

- ae210cd: Size dialog footer actions the same when they are grouped in a layout element

  The shared footer rule matched only direct children, so buttons grouped in a `div` beside a hint kept the ordinary button height. Actions of the default and large sizes inside such a group now get the footer height too, while small and icon buttons keep theirs, and a long hint wraps before the action labels do. The model price dialog and the steps for adding a runner now use the standard footer. An existing application owns its copy of `client/styles.css` and receives the rule when it upgrades its template.

- 4030cd7: Refine the sidebar back header spacing and font size so titles such as Personal settings fit without truncation, and track an area-level return stack across alternate sidebars while preserving the return target across page reloads. The application development Skill describes the new Back behavior.
- Updated dependencies [ae210cd]
  - @nocobase/app-plugin-agents@3.0.0-beta.6
  - @nocobase/app-plugin-users@3.0.0-beta.5
  - @nocobase/app-plugin-department@3.0.0-beta.3

## 3.0.0-beta.14

### Patch Changes

- b2b91d4: Give the right-side drawers of system settings one width and title size, lay out a member's departments in two lines each, and align a scheduled run's timeline with the drawer's content.
- 89b4fcd: Show the column headings of the sign-in methods, notification channels, notification templates, delivery log, plugins and database fields lists in the same size, weight, height, padding and color as the other settings lists. Notification templates marks a channel type without a configured channel with a warning icon and tooltip instead of a second heading line, and shows its categories as lighter, shorter rows. The plugins list no longer repeats the enabled and not-enabled counts as bars inside the table.
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [331eecc]
- Updated dependencies [ac0b4d7]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [059d42e]
- Updated dependencies [7560ea9]
- Updated dependencies [ad12f2d]
- Updated dependencies [4e47726]
- Updated dependencies [d57dab2]
- Updated dependencies [71dbb67]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [4e47726]
- Updated dependencies [ac0b4d7]
- Updated dependencies [b2b91d4]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [ea6cc25]
- Updated dependencies [5c53559]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-agents@3.0.0-beta.5
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-plugin-users@3.0.0-beta.5
  - @nocobase/app-plugin-notification@3.0.0-beta.5
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-file@3.0.0-beta.4
  - @nocobase/lifecycle@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-department@3.0.0-beta.3
  - @nocobase/app-plugin-scheduler@3.0.0-beta.5
  - @nocobase/app-plugin-config@3.0.0-beta.5
  - @nocobase/app-plugin-foundation@3.0.0-beta.4
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.5
  - @nocobase/app-plugin-template-print@3.0.0-beta.3
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.3
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.3

## 3.0.0-beta.13

### Minor Changes

- f04a12b: Add, edit, test, enable and delete authenticators through `/api/authentication/settings/authenticators`, and turn username sign-in, command line sign-in and API keys on or off, change or restore them from their rows on the Authentication settings page. The page shows which configuration turns each sign-in method on, and tells a method that is off or could not be used from one that is not configured. A change that could cut people off from their accounts asks first, and an authenticator something else uses is not deleted. The sign-in page shows enabled authenticators without code changes through `useAuthenticatorSignInButtons()` and `useAuthenticatorSignInMethods()`, and authenticator types can add panels to the account security page. An authenticator can also manage which accounts it links to people. To adopt the hooks in an existing application, follow the authenticators section of the `nocobase-app-upgrade` Skill.
- 237a2e0: Offer Japanese in the default application template: the shell, System settings, personal settings, the sign-in and device pages, the homepage and the Database page are translated, and the language picker lists it. An application upgrading the template adds the `ja-JP.ts` files and their two loader entries; its own copy needs no Japanese and falls back to the default language. The upgrade Skill describes the merge.

### Patch Changes

- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- 6133368: Give the header more room on a phone. In the application template, the inbox and More buttons lose their border and ground until opened, their count sits on the icon, the account avatar is smaller and the page path keeps a gap to the buttons. The Demo Mode button shows a short text, such as “Demo”, below 640px and keeps its full accessible name. Wider screens are unchanged.
- d554b12: Move Back into the sidebar's top header with the workspace or settings title and a compact home brand mark on expanded desktop, giving primary action buttons and the borderless subtle-fill settings search full width below the header, with a bottom border that appears only while the sidebar menu scrolls. On phones, the `/settings` and `/me` directory pages likewise place the Back arrow to the left of the page title, giving the settings search full width without an extra divider and removing the separate Back row on Personal settings. Personal settings now displays the user's email beneath their name instead of repeating the area title.
- Updated dependencies [0059b6b]
- Updated dependencies [021b633]
- Updated dependencies [f8fb399]
- Updated dependencies [0550990]
- Updated dependencies [5c95324]
- Updated dependencies [e075c27]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [e1b1e1c]
- Updated dependencies [f04a12b]
- Updated dependencies [f04a12b]
- Updated dependencies [f5a6c74]
- Updated dependencies [4238cb0]
- Updated dependencies [41becc5]
- Updated dependencies [f04a12b]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-plugin-agents@3.0.0-beta.4
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.4
  - @nocobase/app-plugin-users@3.0.0-beta.4
  - @nocobase/app-plugin-department@3.0.0-beta.2
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/app-plugin-api-keys@3.0.0-beta.4
  - @nocobase/app-plugin-notification@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-plugin-i18n@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.4
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.3
  - @nocobase/jobs@3.0.0-beta.4
  - @nocobase/app-plugin-scheduler@3.0.0-beta.4
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/app-plugin-authz-default-access@3.0.0-beta.3
  - @nocobase/app-plugin-authz-restriction-rules@3.0.0-beta.3
  - @nocobase/app-plugin-authz-sharing-rules@3.0.0-beta.3
  - @nocobase/app-plugin-config@3.0.0-beta.4
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3
  - @nocobase/app-plugin-database-explorer@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.3
  - @nocobase/app-plugin-foundation@3.0.0-beta.3
  - @nocobase/app-plugin-message-broker@3.0.0-beta.3
  - @nocobase/app-plugin-template-print@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4
  - @nocobase/lifecycle@3.0.0-beta.2

## 3.0.0-beta.12

### Minor Changes

- ae95a11: List the ways to sign in as `authenticators` in `server/config/auth.ts`, and leave `client/config/auth.ts` empty, because the registered plugins add their own client plugins. The API key rules now also apply to Better Auth's own key creation endpoint.

### Patch Changes

- 3323f60: Enable server plugins to inspect and render DOCX templates with built-in and custom formatters and use the service for example invoices.
- eac8722: Use the selected language for form errors, stop resizing on unmount, and standardize demo and mail errors and notification logs.
- 5f049cc: Show the homepage cards of plugins that are installed but not enabled, such as Knowledge base, Mailboxes and Approvals, in their place among the built-in capabilities, marked Not enabled, to people who may see System settings › Plugins; such a card opens the command that enables the plugin, with the redeploy step in a deployment. The cards follow the order and the titles of the System settings menu, with the Knowledge base, which has no System settings page, last; the AI and Appearance cards now lead administrators to System settings. `@nocobase/app-plugin-foundation/client/page-kit` exports `usePluginRows` so another page can open the plugins page's enable dialog.
- 9a19ca2: Add opt-in quality and performance data with local isolation checks and machine-readable manifests to the Default template.
- e13107a: Move the Mail workspace's pages to `/mailboxes`, `/mailboxes/team` and `/mailboxes/accounts`, matching the Mailboxes title. The former `/mail`, `/mail/team` and `/mail/accounts` stay as hidden routes (`legacyMail`, `legacyMailTeam`, `legacyMailAccounts`) that replace themselves with the new page, keeping the query and hash, so bookmarks and OAuth return addresses configured as `/mail/accounts` keep working, and `/me/mail` now goes straight to `/mailboxes/accounts`. `mail.oauthReturnUrl` defaults to `/mailboxes/accounts`, and `@nocobase/app-plugin-mail/client` exports `MAIL_PAGE_PATH`, `MAIL_TEAM_PAGE_PATH` and `MAIL_ACCOUNTS_PAGE_PATH`. Route names, the `/api/mail` and `/api/me/mail` APIs, the OAuth callback `/mail/oauth/callback`, Provider webhooks under `/mail/webhooks` and `/settings/mail` are unchanged; with `workspaceRoutes: false` the former addresses are left out along with the workspace, so an application can still claim them.
- 56ae1fd: Preinstall Mail without enabling it by default in new applications: `@nocobase/app-plugin-mail` now declares the `preinstall-only` policy and carries its configuration field metadata directly in `mailConfig`, while `@nocobase/app-template-default` moves it to `devDependencies` and leaves it unregistered until enabled on demand with `pnpm nocobase plugin register mail`. Shared outbound mailers (`mailers`) for password reset, user invitations and email notification channels remain unaffected.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- 3892ceb: A route group without a path of its own no longer matches its parent's address on its own, so a heading group in a page's sidebar no longer leaves the page blank. Routes can declare `defaultChild` to open one of their pages in place of their own address, replacing it so Back skips it; start-up rejects a target that is not a descendant page with a static path. Opening the approval center at `/approvals` now shows Waiting for me at `/approvals/pending` instead of an empty page.
- ff6111f: Show Back and the primary action of a route's own sidebar on one row, and let that primary action run something in place, such as opening a composer, with `sidebar.primaryAction.useAction`. An application that edited its sidebar controls takes the template's `client/layouts/components/route-sidebar-controls.tsx` and `client/layouts/app-layout.tsx` to show such actions.
- 42ef7bf: The System settings sidebar, its phone drawer and the phone's System settings home now show Back, as an arrow button with a tooltip, and the settings search on one row, leaving the menu more room. Personal settings and modules with a sidebar of their own keep Back on its own row.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 4470af9: Indent sidebar submenus on the left only, so the rows, counts and expand arrows of every menu level line up with the top-level ones and third-level names keep room beside their count. The same applies to the phone's navigation, the settings menus and the popover a collapsed sidebar opens; names of nested submenus are no longer centered, and the count and arrow of a page with a submenu are vertically centered in their row. An application that overrides the submenu's right margin or padding in its own `client/styles.css` can remove those rules.
- dd35de5: Align the brand wording with the NocoBase standard messaging in both languages. The homepage eyebrow and the sidebar footer's collapsed tooltip and accessible label read “Build with AI. Build on NocoBase.” (“用 AI 开发业务系统，从 NocoBase 开始。”), while the expanded footer keeps “AI + NocoBase”. The sign-in brand panel shows the two-line slogan with the product definition, three cards for ready out of the box, agent-friendly, and extensible, and the reason to start on NocoBase. The homepage AI Agent card now describes the built-in business agent, and the unused `navigation.brandApps` text is removed.
- 9015f4c: Import the isolated test data (`APP_TEST_DATA`) into an application with plugins that write their own records while they start, such as the ones that install agent Skills. The check for other records now covers the accounts, their permission sets and the tables the dataset fills. The application's own tests pass with Knowledge base, Mailboxes or Approvals enabled.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- 94f1c88: Move `@nocobase/app-plugin-department` onto the NocoBase 3 version line, from `0.1.0-beta.0` to `3.0.0-beta.1`, like every other package. New plugins created with `@nocobase/create-plugin` start at `3.0.0-beta.0` instead of `0.0.1`.
- Updated dependencies [33db4e3]
- Updated dependencies [98e3163]
- Updated dependencies [200551b]
- Updated dependencies [018a494]
- Updated dependencies [9e91683]
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [35873b0]
- Updated dependencies [7eeadff]
- Updated dependencies [ae95a11]
- Updated dependencies [72bb190]
- Updated dependencies [17fd11e]
- Updated dependencies [c165c0f]
- Updated dependencies [c02c9e3]
- Updated dependencies [e15894b]
- Updated dependencies [3323f60]
- Updated dependencies [eac8722]
- Updated dependencies [5f049cc]
- Updated dependencies [1f46d25]
- Updated dependencies [eac8722]
- Updated dependencies [05377a1]
- Updated dependencies [41548f3]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [cd4302f]
- Updated dependencies [eac8722]
- Updated dependencies [e3fd0f2]
- Updated dependencies [fc6a48b]
- Updated dependencies [45c135f]
- Updated dependencies [89c33e2]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [92deffd]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [89c33e2]
- Updated dependencies [c3c9b2a]
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
- Updated dependencies [3872359]
- Updated dependencies [d37eb89]
- Updated dependencies [98e3163]
- Updated dependencies [94f1c88]
  - @nocobase/app-plugin-agents@3.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-api-keys@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/app-plugin-authz-default-access@3.0.0-beta.2
  - @nocobase/app-plugin-authz-restriction-rules@3.0.0-beta.2
  - @nocobase/app-plugin-authz-sharing-rules@3.0.0-beta.2
  - @nocobase/app-plugin-users@3.0.0-beta.3
  - @nocobase/app-plugin-config@3.0.0-beta.3
  - @nocobase/app-plugin-department@3.0.0-beta.1
  - @nocobase/jobs@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/lifecycle@3.0.0-beta.2
  - @nocobase/message-broker@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.3
  - @nocobase/app-plugin-foundation@3.0.0-beta.2
  - @nocobase/app-plugin-scheduler@3.0.0-beta.3
  - @nocobase/app-plugin-template-print@3.0.0-beta.2
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.2
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.2
  - @nocobase/app-plugin-concurrency@3.0.0-beta.2
  - @nocobase/app-plugin-message-broker@3.0.0-beta.2
  - @nocobase/caching@3.0.0-beta.1
  - @nocobase/concurrency@3.0.0-beta.1
  - @nocobase/config@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1
  - @nocobase/queue@3.0.0-beta.1
  - @nocobase/realtime@3.0.0-beta.1
  - @nocobase/repository-input@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1
  - @nocobase/snowflake@3.0.0-beta.1
  - @nocobase/app-plugin-database-explorer@3.0.0-beta.1
  - @nocobase/app-plugin-i18n@3.0.0-beta.1

## 3.0.0-beta.11

### Minor Changes

- 98d78bc: API key rules now live in the application configuration as `apiKeys.allowSameAsMe`, `apiKeys.personalMaxDays`, `apiKeys.personalDefaultDays` and `apiKeys.idleDisableDays`. System settings › API keys › Key rules saves them to the configuration store over `config.yml`, shows where each rule comes from, restores a `config.yml` value, refuses a stale save and becomes read-only without a store; `API_KEYS_*` environment variables and `config.locked` fix them for a deployment, and `pnpm nocobase config` manages them. In the configuration `0` means no limit or off. `PATCH /api/apiKeys/rules` replaces `PUT` and takes the configuration revision and only the rules that change. Rules saved in `apiKeyRules` move into the store on upgrade, and `apiKeys.maxScopedKeyDays` is read as the former name of `personalMaxDays`. `@nocobase/app-plugin-config` adds `seedConfigStoreEntries` for migrations that move a plugin's settings into the store, and a `@nocobase/app-plugin-config/server/migration` entry that loads its migration helpers without the rest of the plugin, and the Default template registers the `apiKeys` section.
- 5178479: Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
- 482bff9: Compose the header's right-hand buttons and the account menu from plain JSON configuration. `@nocobase/app-client` adds `visibility: 'default' | 'optional'` to header actions and user menu items, `routeId` to user menu items (validated at runtime setup, dropped when the page is excluded), the `headerAction`, `userMenuItem`, `userMenuGroup` and `hideItems` primitives, and the `resolveHeaderActionsMenu` and `resolveUserMenu` resolvers (also exported at `@nocobase/app-client/menu`). The Default template adds `client/config/header-menu.ts` (`headerActionsMenu`, `userMenu`, both `undefined` by default so nothing changes) and `client/user-menu.ts` for application-owned account menu entries, names its built-in entries (`systemSettings`; `personalSettings`, `language`, `theme`, `signOut`), draws header dividers only between shown buttons and never inside the phone's More popover, hides account menu groups and dividers left empty by entries that render nothing, and mounts an entry's overlay only while the composed menu holds it.
- 59fc924: Let a route sidebar draw its own content from data with `sidebar.contentLoader`. `@nocobase/app-client` adds the optional `contentLoader` to `route.sidebar`, a lazy loader shaped like `componentLoader` and validated at runtime setup, with the `AppClientRouteSidebarContentProps` and `AppClientRouteSidebarContentLoader` types. The Default template renders the loaded component in place of the menu of the route's children, only once the viewer enters the route and without remounting it across its pages, passing whether the desktop sidebar is collapsed and a callback that closes the phone drawer, showing a Retry when it fails to load, while Back, the primary action, the footer shortcuts and the sidebar footer stay; the footer shortcuts now also follow the entry a page selects with `useNavigationSelection`. The Routes example adds a document library whose sidebar shows a folder tree and labels from its data.
- e95ecfd: Give a business module its own left sidebar by declaring `sidebar` on its root route in `defineAppRoutes()`. `@nocobase/app-client` adds the `sidebar` route property (`true` or `{ primaryAction, footerItems, backLabel }`, with `routeId` qualified like header actions and validated at runtime setup; rejected on settings routes and inside another sidebar), the `SidebarMenusConfig` type, `useNavigationSelection` for a detail page to name the menu entry to highlight, and `useRouteSidebarActive` for a page to know whether the shell shows its module's sidebar. Inside such a route the Default template swaps the main menu for the route's permission-filtered subtree with Back, the primary action and the footer shortcuts, keeps the route as a single entry in the main menu, remembers the page Back returns to across route sidebars and settings, and adds `sidebarMenus` to `client/config/app-menu.ts` to arrange a route sidebar with the `appMenu` primitives or turn it off. The Routes example adds a request desk that shows the route sidebar in use.

### Patch Changes

- 5964de1: Set a global audit retention period through configuration, the environment or the runtime store. File destinations inherit it at startup unless they specify their own period.
- 2ffe2ab: List System settings permissions in one flat table that follows the settings menu's order, showing the submenu or module above a page as a short path such as `AI › Providers`, searchable by it, and following an application's `systemSettingsMenu` through the new `settingsMenu` field of the page catalog. A submenu a plugin declares at the root with `kind: 'submenu'` is listed with its pages, and an agent's custom actions list System settings in the same order and under the same paths, placed by the new `useSettingsMenuSlots` hook from the settings menu and each action's new `pages` field in `GET /api/agents/actions`, so a member who may not grant a settings page still sees its actions under that page. Operations in every permission editor now wrap by their own width instead of a fixed four-column grid, risk and status tags no longer break inside, the Enter page column keeps its title on one line, and the role list gives the role name its own line.
- 9f3a395: Create versioned approval forms, route requests to reviewers in sequence or in parallel, and track progress in the approval center. Reviewers receive notifications when a request needs their attention.
- 29f5d2e: Enable the Community department directory by default in new applications, with department and member management, job titles, and a concise Edit action in the department tree.
- 1a35167: Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
- ccb5801: Turn Mail into a workspace with its own sidebar. Inside `/mail` the application's sidebar now draws the Mail navigation (Back, Compose, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, each account's own folders and the labels, kept as icons with tooltips when the sidebar is collapsed and closing the phone drawer after a pick), with unread inbox mail counted in red and Team mailboxes, Mail settings and Mail administration in its footer for the people allowed to open them; the workspace shows only the message list and the conversation. Under All accounts, Archive, Spam and Trash now list those folders of every account. My mailboxes moves out of personal settings to Mail settings at `/mail/accounts`, which carries a red count while an account must be reconnected and offers Use now on each template to write a message from it; `/me/mail` redirects there keeping its query and hash, also reporting an older link's `status=success&accountId=…`, and `mail.oauthReturnUrl` now defaults to `/mail/accounts`. A person who may only read Team mailboxes opens Mail on Team mailboxes. The Mail navigation, its counts and the composer are shared across the Mail pages by a React provider that loads once a Mail page opens, keeps the composer open when the phone drawer closes or the person moves between Mail pages, follows changes made in other windows, and sends no request outside them; the Mail page's `templateVariables` reach that composer. A new header button opens Mail with the unread count; `mail({ headerAction: false })` leaves it out, and `workspaceRoutes: false` leaves out the workspace, the redirect and the button while Mail administration stays. `MailWorkspaceView` and the exported pages keep their own navigation when embedded elsewhere, and the `reload` a workspace action receives now reloads the accounts too. `MailComposerRequest` gains an optional `template`, and `MailTemplateManager` an optional `onUse`. Navigation and header badges accept a new `danger` tone, drawn in red, for something that stops working until the viewer acts. The Default template's configuration example and the Mail example's README describe the new places.
- bae9564: Show built-in maintenance schedules as read-only tasks, keep API key maintenance running without the Scheduler plugin, and enable run history settings in the default template.
- 5a91d3f: Shorten the Appearance settings page name from Interface and appearance to Appearance across English and remaining locales in the menu, breadcrumb, page title and permission lists.
- Updated dependencies [4e41770]
- Updated dependencies [98d78bc]
- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [9f3a395]
- Updated dependencies [5178479]
- Updated dependencies [98d78bc]
- Updated dependencies [29f5d2e]
- Updated dependencies [662ed82]
- Updated dependencies [dacd417]
- Updated dependencies [1a35167]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [1ae63e1]
- Updated dependencies [bae9564]
- Updated dependencies [3dac135]
- Updated dependencies [f45dcee]
- Updated dependencies [7ef9a0a]
- Updated dependencies [33b859f]
- Updated dependencies [5a91d3f]
- Updated dependencies [a51c513]
  - @nocobase/app-plugin-api-keys@3.0.0-beta.2
  - @nocobase/app-plugin-config@3.0.0-beta.2
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-plugin-agents@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.2
  - @nocobase/app-plugin-mail@3.0.0-beta.2
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.2
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-department@0.1.0-beta.0
  - @nocobase/jobs@3.0.0-beta.2
  - @nocobase/app-plugin-scheduler@3.0.0-beta.2
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.1
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.1
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.1
  - @nocobase/lifecycle@3.0.0-beta.1

## 3.0.0-beta.10

### Minor Changes

- 66f2678: Make the brand watermark an image setting on System settings › Interface and appearance, laid out with the logos and the browser tab icon: it shows the built-in NocoBase watermark by default, takes an uploaded image, a path or a link of your own, and shows no watermark when left empty, in the application and in the live preview alike. `client.app.watermark` now accepts an image address or `''`; `true` and `false` from earlier versions keep showing or hiding the NocoBase watermark, and a custom logo no longer turns the watermark off by itself.

  A configuration field can now declare every scalar type it accepts with `types`, so a runtime write may replace a value of another type, such as a `config.yml` switch, while every other field still keeps its type. On Interface and appearance, Reset to default on the brand watermark always brings back the NocoBase watermark, even over a value set in `config.yml`.

### Patch Changes

- 353e07f: Draw the default color scheme and theme in System settings › Interface and appearance with the same picture cards as Personal settings › Preferences, give Preferences the same section cards and plain language select as System settings, and report a save with a toast that reloads the page when the change takes effect at once. The sidebar footer's own title, subtitle and link are now a Professional and Enterprise feature: Community applications keep the NocoBase footer and no longer offer those settings; footer text a Community application stored or set in `config.yml` is ignored.
- 91c033b: A logo uploaded on Interface and appearance now loads from the application in the sidebar and on the sign-in page when the client build's static files are published on a CDN; logos shipped under `public/` keep loading from the build's asset base.
- 050d71a: Ignore the `type="hidden"` attribute on Base UI's hidden native select input in the `DataTable` baseline test so generated applications pass with both `@base-ui/react` 1.9 and 1.10+.
- ebf826a: Dismiss mobile dialogs with Back and drag navigation and filter drawers closed.
- d6bb34f: Keep the header and page title bars on screen when a phone's software keyboard opens: the shell follows the dynamic viewport on Android and fits the visible area on iOS Safari, and the Agent panel no longer loses its top to the browser's scroll offset or keeps an empty strip above the keyboard.
- 5c960f8: Make phone lists keep the `DataTable` table by default in the application development Skill: the UI reference list and queue pages and the plugin development reading-list example no longer pass `renderCard`, so on a phone the table scrolls sideways inside its own frame with search and filters on one row, header sort and row actions by tap. The UI baseline, rules, table and UI Library references and the component checker no longer present phone cards as the default; `renderCard` and the phone Sort menu stay documented as an optional capability for lists that explicitly need cards.
- fb4f4e2: On a phone, System settings now opens on a searchable list of the pages the viewer may open instead of the first page, so the header's back arrow on any settings page returns to that list; the System settings and Personal settings lists both start with Back to the page the viewer left.
- eb81b81: Shorten and clarify the descriptions, hints and labels across System settings and Personal settings. Interface and appearance and Preferences now say what they set under their titles; the appearance defaults link to Preferences, the hidden System settings entry shows the application's own settings address, the key rules link to Roles and permissions only for people who may open it, and the Schedules note on Running links to the Runs tab.
- 6e4de38: Let the System settings menu tests pass in applications composed from the Default template with more plugins, such as the commercial editions: they check the order of the Default pages there, and keep checking the exact menu in the template itself.
- e0d06ef: Check the default System settings menu against the plugins the template itself registers, so the test keeps passing in an application that registers more plugins, such as a commercial edition.
- 91b804a: Show Refresh on the Mailboxes, Plugins, Database and File storage settings pages and in My mailboxes as one outline icon button with a "Refresh" tooltip that ends its group of actions, spins while it refreshes and ignores repeated presses until the refresh finishes.
- af5da5b: Signing out now leaves the signed-in pages as soon as the server confirms it, even when the next session read fails, and a password change that signs out other devices keeps this device marked current until its new session can be read. `useAuthentication()` adds `signedOut()`, `adoptSession(token)` and `pendingSessionToken`.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- 4e58728: Give the template's live configuration test an `app.publicOrigin`, so its stored Mail push webhook address passes the same-origin rule, and check that an address on another origin is refused.
- 0609c74: Shorten the CJK name of the Users settings page to match the other System settings items: 用户 (zh-CN), 使用者 (zh-TW), ユーザー (ja-JP), and 사용자 (ko-KR).
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [c95f9f0]
- Updated dependencies [e5e13c9]
- Updated dependencies [dda452b]
- Updated dependencies [91c033b]
- Updated dependencies [66f2678]
- Updated dependencies [91c033b]
- Updated dependencies [4141cf3]
- Updated dependencies [353e07f]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [870b3c5]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [5879c10]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [02ed71b]
- Updated dependencies [a2675d6]
- Updated dependencies [c861b2a]
- Updated dependencies [4e58728]
- Updated dependencies [887a818]
- Updated dependencies [9c18e9b]
- Updated dependencies [ec289b2]
- Updated dependencies [d6bb34f]
- Updated dependencies [5879c10]
- Updated dependencies [02ed71b]
- Updated dependencies [94a6905]
- Updated dependencies [42944f8]
- Updated dependencies [0530f63]
- Updated dependencies [fbd0875]
- Updated dependencies [6afc09a]
- Updated dependencies [7ba8ff4]
- Updated dependencies [5846d2e]
- Updated dependencies [ebf826a]
- Updated dependencies [4efe5cb]
- Updated dependencies [a9d710d]
- Updated dependencies [a1191ca]
- Updated dependencies [eb81b81]
- Updated dependencies [343dc6b]
- Updated dependencies [91b804a]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [48d3a89]
- Updated dependencies [0609c74]
- Updated dependencies [d1ce77c]
- Updated dependencies [faca341]
- Updated dependencies [e7d8e31]
- Updated dependencies [cf23bfe]
- Updated dependencies [3cb65d3]
  - @nocobase/app-plugin-agents@3.0.0-beta.1
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-api-keys@3.0.0-beta.1
  - @nocobase/app-plugin-config@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-authorization@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-plugin-users@3.0.0-beta.1
  - @nocobase/app-plugin-mail@3.0.0-beta.1
  - @nocobase/app-plugin-notification@3.0.0-beta.1
  - @nocobase/app-plugin-notification-providers@3.0.0-beta.1
  - @nocobase/app-plugin-notification-web-push@3.0.0-beta.1
  - @nocobase/app-plugin-foundation@3.0.0-beta.1
  - @nocobase/app-plugin-scheduler@3.0.0-beta.1
  - @nocobase/app-plugin-file@3.0.0-beta.1
  - @nocobase/app-cli@3.0.0-beta.1
  - @nocobase/app-plugin-authz-default-access@3.0.0-beta.1
  - @nocobase/app-plugin-authz-restriction-rules@3.0.0-beta.1
  - @nocobase/app-plugin-authz-sharing-rules@3.0.0-beta.1
  - @nocobase/app-plugin-concurrency@3.0.0-beta.1
  - @nocobase/app-plugin-database-explorer@3.0.0-beta.1
  - @nocobase/app-plugin-i18n@3.0.0-beta.1
  - @nocobase/app-plugin-message-broker@3.0.0-beta.1
  - @nocobase/app-plugin-notification-in-app@3.0.0-beta.1
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/caching@3.0.0-beta.1
  - @nocobase/concurrency@3.0.0-beta.1
  - @nocobase/config@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/jobs@3.0.0-beta.1
  - @nocobase/lifecycle@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1
  - @nocobase/message-broker@3.0.0-beta.1
  - @nocobase/queue@3.0.0-beta.1
  - @nocobase/realtime@3.0.0-beta.1
  - @nocobase/repository-input@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1
  - @nocobase/snowflake@3.0.0-beta.1

## 3.0.0-beta.9

### Patch Changes

- 10b3e72: Speed up release packaging and installation with native tar and optional pigz, check archive entries before extraction, and include pigz in the default runtime image.
- e7c9462: Stop preinstalling and enabling Organization in new Default applications: `@nocobase/app-plugin-organization` now declares the `do-not-preinstall` policy and is removed from `@nocobase/app-template-default`'s dependencies and plugin registrations. Applications that need departments, members or department-based access control install and register it on demand with `pnpm nocobase plugin register @nocobase/app-plugin-organization`, and existing applications that already use it keep the dependency and registrations in their own source.
- Updated dependencies [9e111d3]
- Updated dependencies [ed9e0cb]
- Updated dependencies [10b3e72]
- Updated dependencies [3965d60]
- Updated dependencies [897f436]
  - @nocobase/app-plugin-agents@2.0.0-beta.35
  - @nocobase/app-server@5.0.0-beta.23
  - @nocobase/app-cli@1.0.0-beta.55
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/app-plugin-file@1.0.0-beta.42
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.27
  - @nocobase/app-plugin-config@0.1.0-beta.6

## 3.0.0-beta.8

### Minor Changes

- e7729f6: Add the Organization plugin for departments, members, department heads, department role assignments and the My departments record scopes, and enable it in the Default template. Deleting an account now also ends its department memberships and clears it as a department head.
- 7a3c815: Replace the fixed category-grouped settings sidebar and three-way `settingsMenuStyle` switcher with composable `item`, `submenu`, `group`, and `divider` primitives in `client/config/settings-menu.ts` (deprecating `defineSettingsCategories()`). By default, single-page settings entries flatten directly to top-level items while multi-page suites such as AI render as default-collapsed submenus that expand automatically when active or matched by search; legacy `client.layout.settingsMenuStyle` values in existing `config.yml` files are silently accepted without error.

### Patch Changes

- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- Updated dependencies [0934a71]
- Updated dependencies [e4b260b]
- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [4c6ce56]
- Updated dependencies [56e12f7]
- Updated dependencies [998cdd5]
- Updated dependencies [a98ba37]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [05117b1]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [7da3c4e]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/app-plugin-agents@2.0.0-beta.34
  - @nocobase/app-plugin-config@0.1.0-beta.6
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-cli@1.0.0-beta.54
  - @nocobase/app-plugin-mail@1.0.0-beta.39
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.27
  - @nocobase/app-plugin-file@1.0.0-beta.42
  - @nocobase/app-plugin-notification@2.0.0-beta.22
  - @nocobase/app-plugin-users@2.0.0-beta.32
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-organization@0.1.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/repository-input@0.1.0-beta.5
  - @nocobase/db@1.0.0-beta.35
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/app-plugin-notification-web-push@0.1.0-beta.18

## 3.0.0-beta.7

### Patch Changes

- 4b8b17c: Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size, log retention, push and the page shown after connecting there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters. Each has a name that can be changed at any time, while accounts keep referring to a generated id. Changes to one written in `config.yml` are saved over it without editing the file, and clearing a field returns to the file's value. What `config.locked` or an environment variable covers stays locked.

  These changes need the new `mail.settings/manage` permission, which the root role holds; grant it to any other role that should configure Mailboxes. `mail.admin/manage` still only retries and cancels members' jobs. `GET /api/mail/settings/overview` no longer accepts an Agent's run token, because it describes the deployment. An application that ejected the `mailGetSettingsOverview` route ejects it again: `buildMailSettingsOverview()` takes the configuration's `items` instead of `env` and `layers`, and `configLayers()` is gone.

  The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes and configuration paths are unchanged.

  `mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize`, `mail.logRetentionDays`, `mail.oauthReturnUrl`, `mail.pushWebhookUrl` and `mail.pushWebhookSecret` now apply live. The new `mail.pushEnabled` (`MAIL_PUSH_ENABLED`, default `true`) turns push off while its address and secret stay configured, and the webhook refuses notifications whenever push is off or has no address. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.

- bb9c12a: Remove duplicate vertical padding inside the sidebar footer so it keeps compact vertical spacing while preserving horizontal icon alignment with menu items and centered icon-mode layout.
- 77a6d37: Use the NocoBase website's favicon. `favicon.ico`, which stretched the mark vertically, now keeps its proportions, and `favicon.svg` is the website's own file: black in light mode and white in dark mode.
- Updated dependencies [584aa2c]
- Updated dependencies [597094f]
- Updated dependencies [4b8b17c]
- Updated dependencies [a8b2720]
- Updated dependencies [2a91b6b]
  - @nocobase/app-plugin-authorization@1.0.0-beta.50
  - @nocobase/app-plugin-mail@1.0.0-beta.38
  - @nocobase/app-plugin-notification@2.0.0-beta.21
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.26
  - @nocobase/app-cli@1.0.0-beta.53
  - @nocobase/app-plugin-config@0.1.0-beta.5
  - @nocobase/app-plugin-notification-web-push@0.1.0-beta.18
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/app-plugin-users@2.0.0-beta.31

## 3.0.0-beta.6

### Patch Changes

- Updated dependencies [e55d1ca]
  - @nocobase/app-plugin-agents@2.0.0-beta.33
  - @nocobase/app-plugin-authorization@1.0.0-beta.49
  - @nocobase/app-plugin-config@0.1.0-beta.5
  - @nocobase/app-plugin-notification-web-push@0.1.0-beta.18
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33

## 3.0.0-beta.5

### Minor Changes

- 6dfdd78: System settings start with a new Application & appearance category. Its page, Interface and appearance, lets administrators change the application's name, logos, color scheme, theme, layout and default language through `/api/config/appearance`, with a permission a role can be granted (`config.appearance`).

  The default language applies without a restart in applications that declare `apply: 'live'` for `i18n`, as the Default template now does. People who chose a language themselves keep it. `I18nRuntime` gains `setDefaultLocale()`, and `SYSTEM_SETTINGS_CATEGORIES` gains `application`, ordered before `account`.

- bd4ee01: Keep the sidebar footer consistent between application and settings pages with a compact two-line layout showing the NocoBase product edition badge (`CE` / `Pro` / `EE`) and template version, and align the pinned System settings entry with the business menu rows.
- dd7aa0a: Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.

### Patch Changes

- Updated dependencies [6290703]
- Updated dependencies [6dfdd78]
- Updated dependencies [d9fd004]
- Updated dependencies [63d47f3]
- Updated dependencies [f41dd78]
- Updated dependencies [9190175]
- Updated dependencies [e9d3901]
- Updated dependencies [1f2e5ee]
- Updated dependencies [dd7aa0a]
  - @nocobase/app-plugin-agents@2.0.0-beta.32
  - @nocobase/app-plugin-config@0.1.0-beta.5
  - @nocobase/app-server@5.0.0-beta.21
  - @nocobase/i18n@2.0.0-beta.4
  - @nocobase/app-plugin-authentication@2.0.0-beta.34
  - @nocobase/app-cli@1.0.0-beta.52
  - @nocobase/authorization@1.0.0-beta.21
  - @nocobase/app-plugin-file@1.0.0-beta.41
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.25

## 3.0.0-beta.4

### Minor Changes

- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

### Patch Changes

- 5339f7b: Signed-in users enter the application without waiting for the WebSocket connection. Sign-in, sign-out and account switches still reconnect it as the current identity in the background, first permission and page reads go over HTTP at once instead of waiting up to ten seconds for a slow or blocked connection, and a later acknowledgement still revalidates permissions and refreshes data. The Default template replaces the full-screen "Unable to connect" page with a non-blocking warning notice below the header for offline devices and connections that cannot open, with a Retry now action, and hides it when the network recovers. On a phone the notice keeps to one line and unfolds to show its full message.
- Updated dependencies [8250d00]
- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [85624f7]
- Updated dependencies [a76c53f]
- Updated dependencies [f42755f]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-plugin-agents@2.0.0-beta.31
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/app-plugin-config@0.1.0-beta.4
  - @nocobase/app-cli@1.0.0-beta.51
  - @nocobase/app-plugin-file@1.0.0-beta.41
  - @nocobase/app-plugin-mail@1.0.0-beta.37
  - @nocobase/app-plugin-notification@2.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.48
  - @nocobase/app-plugin-users@2.0.0-beta.31
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.25
  - @nocobase/app-plugin-notification-web-push@0.1.0-beta.18

## 3.0.0-beta.3

### Patch Changes

- Updated dependencies [39a7f6e]
- Updated dependencies [8f206ff]
- Updated dependencies [36ce613]
  - @nocobase/app-plugin-config@0.1.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.50
  - @nocobase/app-plugin-notification@2.0.0-beta.19
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.25

## 3.0.0-beta.2

### Minor Changes

- 723f1ba: Configure the application shell from `config.yml`: `client.systemSettings.entry` places the System settings entry at the bottom of the sidebar, in the header or nowhere, and `client.systemSettings.enabled: false` removes the settings pages; `client.app.logo`, `favicon` and `watermark` brand the sidebar, the sign-in pages, the browser tab and links shared elsewhere, which the server now writes into the page's head; `client.layout.sidebarFooter` shows the full, one-line, custom or no footer. The System settings menu gains a search box and folding categories with their entry counts, and full-height pages such as Knowledge fill the content area under any banner instead of subtracting the header from the viewport.
- 90fffb1: The system settings menu, the personal settings menu and the personal settings dialog now share one menu, styled by the new `client.layout.settingsMenuStyle`: `collapsible` (the default; category headings fold their entries, with the arrow at the heading's end and no entry count), `grouped` (static headings, always open) or `submenu` (each category an entry with its icon over an indented list, opening in a popover when the sidebar shows icons only). Category headings are no longer dimmed, the menus keep the sidebar's standard row height, and in the icon-only sidebar a line separates the categories' entries. The settings search box and the way back stay in view above the scrolling menu, and the personal settings identity is a standard sidebar row set off by a separator, also in the dialog, where it shows the person's email.

  The new `client.layout.sidebarVariant` chooses the sidebar's container: `sidebar` (the default), `floating` or `inset`, where the header and the page become a rounded card beside the sidebar. Phones keep the navigation drawer.

  `@nocobase/app-client` gives every built-in settings category an icon, and a category a plugin adds without one a generic icon. It now declares `lucide-react` as a peer dependency.

- be9c9f0: Browser push is now installed and enabled in the default template, with its `push` configuration, a `webPush` channel, an install manifest at `<publicBasePath>/manifest.webmanifest`, the in-app unread count on the installed app's icon and the browser's push device removed before sign-out. Without `WEB_PUSH_PRIVATE_KEY` the application starts normally and the devices section says push is not configured.

  Notifications sent with `notify()` now open their route under a non-root base path such as `/main` instead of failing, and a long title or body is shortened to fit the push payload without splitting emoji. Pushes reuse kept-alive connections and proxy pools, and a push that never reached the push service is reported as retryable rather than unconfirmed, so it is sent again when `notification.retry.maxAttempts` allows. System settings › Notifications summarizes the push setup (VAPID key, subscription encryption, masked contact, proxy host), explains a missing VAPID key or an unready secrets store, each turning the channel test off, and warns about a contact that still names `example.com`. Configuration rejects malformed VAPID private keys and empty `mailto:`/`https://` contacts, and startup warns while the contact still names `example.com`. Each person may subscribe up to 20 browsers (`push.maxDevices`), checked under a per-person lock; another one is refused with `409 PUSH_DEVICE_LIMIT_REACHED`. A save may name `replaces` to move one of the caller's devices to a new endpoint, keeping its ID, name and paused state. A push service's late 404/410 for an old endpoint no longer removes a device renewed meanwhile. Two saves of the same browser at once no longer fail, devices list oldest first, and every `/api/webPush` response carries `Cache-Control: no-store`. Device tests use the configured `web-push` channel, share their cooldown through the application cache and no longer spend it when they fail.

  In the browser, a subscription made for an earlier VAPID key is replaced, a browser whose subscription belongs to the previous account subscribes afresh, removing a device always cleans up the browser even when the server no longer has it, and a browser already on is renewed in place when the server key changed. That renewal never adds a device, only turning push on does, and it stops when the device is gone or belongs to another account; a renewal whose save failed, such as offline, is sent again the next time the settings open. Signing out waits at most 5 seconds for the server and runs each cleanup step on its own, the worker moves a subscription the browser renewed on its own to the same device and stops when that device is gone or belongs to another account, clears the icon badge at sign-out and opens the application home for a malformed click URL. `notificationInApp({ appBadge })` receives the unread count for the app icon.

### Patch Changes

- 8bc0034: Separate chat, personal and administrative Agent access and configure each agent's business, portal and system actions. Enforce key scopes and sign-in requirements for Agent writes with custom API key headers. Preserve authorization checks for previously ejected variable, skill, usage and runner routes. Stop application replicas before migrating existing grants and review custom API clients and ejected routes for the new paths.
- eae4198: Add System settings › Application configuration (`/settings/config`), registered in the Default template. It lists every runtime setting with where its value comes from, in groups with search and state filters; settings loaded at startup are folded away. People with «Application configuration · Change» edit the settings the server marks as changeable, review each change with a dry run that says when it takes effect, save them together, and reset stored values to their defaults. Secrets are entered blank and never shown. A setting waiting for a restart shows its running value beside the one after the restart, and the page asks the deployment to restart instances, explaining how to restart by hand when it cannot. A save based on an outdated revision says so and keeps the unsaved changes. The Instance sync tab shows each instance's store revision, pending restarts and load errors, and warns when instances are not notified of changes or run with different deployment settings. Without a configuration store, or for people who may only view it, the page is read-only.
- 218da73: Declare in `client/plugins.ts` which sign-in methods and provider buttons the sign-in page renders, so that System settings › Authentication marks a method such as LDAP as not shown until the sign-in page offers it.
- ead00ec: Harden request and configuration auditing. Configuration updates and restarts are now recorded through the same redaction rules as requests, with an `operationNameI18n` under `audit.operations.config`, and only while audit has an active destination; with audit disabled or without destinations they keep their default application log entry. Routes served through a forwarded router, such as a portal's, record the roles their own context authorized instead of an empty list, and with `autoDetect` a route hidden from the API document by a function is audited when that function returns `false`.

  Redaction no longer hides business fields such as `statusCode`, `countryCode`, `orderCode`, `postalCode`, `statement` or a business `state`, and now hides `privateKey`, `passphrase`, `pin`, `cvv`, `cvc`, `ssn` and `jwt`; the request log keeps hiding an OAuth callback's `code` and `state` query parameters. Custom `redact.fields` and `redact.paths` ignore case. String values are masked in fixed formats only: a value containing `Bearer` or `Basic` followed by any non-space text, or a JSON Web Token, is replaced whole, and each URL loses its user information, query, fragment and webhook token. An oversized snapshot is now marked `{ "$auditTruncated": true }`, with `size` when known, instead of `{ "truncated": true }`.

  Several `describeAudit()` declarations on one route combine, with settings a later one provides winning, settings it leaves out kept and `redact` rules adding up, and a dynamic declaration that throws is reported without turning auditing off. With body capture on, a failed response keeps only the `code`, `status`, `reason` and `domain` of a valid standard error body, still subject to the redaction rules and size limit, and a request rejected before its body was read no longer waits a second for it. Failed writes and dropped events are reported per destination at most once a minute with their count, the remainder at the end of the minute or at shutdown, and only a machine-shaped error code (otherwise `UNKNOWN`), and the file driver's streams belong to one application, so another application in the same process no longer shares their size limit or retention.

  The default template's `config.example.yml` now states that only one application instance may write to an audit file path.

- 6a82c68: Check local plugin and portal pages during application and plugin lint, and flag hand-written record lists, status badges and forms with links to the matching examples.
- 1931318: Allow live runtime editing of client layout, logo variant and sidebar footer settings (including custom footer fields out of the box), expose declared field enum choices on configuration items, add localized catalog labels for client settings, and offer dropdown choices with an empty placeholder for unset enum settings.
- eecdac1: Show configuration write targets and revisions in one CLI lookup, discover settings by section, and report validation details and store-specific repair guidance.

  Configuration discovery keeps `editable` consistent across the CLI and API and exposes `storeWritable` in the CLI. The Default template uses `APP_LOG_LEVEL` for the log level override.

- e3c0f34: Discover named configuration groups, their available variants and whether credentials can be sealed through the configuration API, even when a group is empty.
- 120b31c: Remove the built-in `file` configuration store (`config.store.type: file`, `config.store.path`, `config.store.shared`, `appFileConfigStore`, `CONFIG_STORE_FILE_UNDER_HOST`, and the `@nocobase/config/file-store` subpath export) and introduce `configStoreRegistryToken` with `ConfigStoreProvider` in `@nocobase/app-server` so plugins can register runtime configuration store backends selected by `config.store.type`, mirroring `configNotifierRegistryToken`.

  `ConfigStore` in `@nocobase/config` now supports optional `supportsSecrets?: boolean` (replacing hardcoded `store.name === 'file'` secret checks) and optional `shutdown?(): Promise<void>`, which `ConfigStoreProvider` invokes when the application shuts down. Store registrations in `configStoreRegistryToken` accept `{ requiresDatabase?, createNodeStatusReader? }`, binding `configNodeStatusReaderToken` only for the active store so multiple store plugins can coexist without colliding. Selecting an unregistered non-`none` `config.store.type` explicitly falls back to disabled writes with a `CONFIG_STORE_DISABLED` warning listing registered stores.

  `@nocobase/app-plugin-config` now registers the `database` store through `configStoreRegistryToken`, and its HTTP routes (`GET /api/config/status`, `POST /api/config/restart`, conflict handling) and `@nocobase/app-cli` (`config check`, `config status`, `config set|unset --target store`) resolve any registered store and optional node-status reader from the registry instead of hardcoding package names or store names. Updated the Default template's `config.example.yml` and the plugin development skill's configuration reference accordingly.

  Deployments that previously configured `config.store.type: file` (or `APP_CONFIG_STORE=file`) now fall back to disabled runtime writes (`none`) with a `CONFIG_STORE_DISABLED` warning, and values stored in the standalone YAML store file are no longer loaded; move those values into `config.yml`, environment variables, or a registered configuration store such as `config.store.type: database`.

- 91bd7fa: Database Explorer reads more of a database's structure and fails more precisely. The settings page shows a table's comment, each field's description, default value and attributes, its indexes, constraints and a view's SQL, and an on-demand physical structure view with columns, foreign keys and indexes; a Refresh button rereads the list and the open table without a restart. Its field table switches to a compact list by the width the panel actually has, so headings no longer collide when the sidebar or assistant panel is open, and permanent errors such as a denied schema read no longer offer a pointless retry.

  On the server, connection summaries report `database` and `schema` for any dialect, including commercial ones such as KingbaseES, Dameng and OceanBase, without revealing hosts or credentials. A Collection that does not resolve answers `400 COLLECTION_UNRESOLVABLE` instead of a misleading `503 CONNECTION_UNREACHABLE`, a blank Collection name is refused as invalid input, a connection that does not answer within 30 seconds gets `504 INSPECTION_TIMEOUT`, `refresh=true` drops cached definitions before reading, every response is `Cache-Control: private, no-store`, and a listing page may hold up to 500 Collections. The response schemas are exported as object schemas so ejected routes can extend them.

- 3c7d737: Remove the empty Workflow management placeholder pages from the Default application's System settings; an application adds Workflow management from the preinstalled block with its first business process. Settings module pages now show their module's description under the title, and a list's custom empty state no longer opens an extra gap inside spaced containers.
- 18a8c01: Harden file storage and make it start cleanly.

  `@nocobase/app-plugin-file`: the content route under `accessPath` now serves a record only when its `disk` is the exposure's disk and its `key` is exactly `<storagePrefix>/<uuid>.<ext>` (`<uuid>.<ext>` at the root), so a record written through a broad create or update Policy can no longer read other files on the disk, such as `config-store.yml` under the storage directory. Content URLs of objects stored under an earlier `storagePrefix` answer 404 until the objects are moved and their records updated. Every upload stores `Content-Disposition: attachment` with the object, and redirect mode now redirects only to a signed S3 or OSS URL, for public objects too, that makes the storage answer as an attachment; on a local disk or a custom driver it streams the file with the same headers as stream mode, so an uploaded HTML file can no longer run on a storage origin. Redirect mode checks that the object exists before redirecting, so a missing object answers 404 there too, and stream mode opens an S3 or OSS object once instead of checking it first. `getStorageUrl()` signs a bare `{ disk, key }` as an attachment named after the key. Stored filenames also drop C1 controls and bidirectional formatting characters and are capped at 255 characters. `uploadOne` and `uploadMany` now hold every file to the exposure's `maxSize`, which is now a per-file limit in bytes rather than a cap on the whole body, or without one to the exposure disk's `drive.disks.<disk>.maxFileSizeMb` (413 `FILE_TOO_LARGE`); `uploadMany` accepts at most `maxFiles` files per request, default 20 (400 `TOO_MANY_FILES`); and the body may carry `maxFiles` such files plus their multipart envelope (413 `BODY_TOO_LARGE`). The body's size, the file parts in every field and each file's size are checked on the request stream as it arrives, with or without a `Content-Length` and for chunked requests, so a batch over a limit is refused as a whole and reading stops at once, and a file sent outside the `file` field is refused instead of dropped. The file storage routes answer `Cache-Control: private, no-store`; a disk check times each step out after 15 seconds, deletes its temporary file again once a write that outlived its timeout lands, keeps the disk busy until then, joins a check already running for the same disk, is recorded in the audit log and logs through the application's logger. `GET /api/file/storage` reads each setting's source from the configuration's provenance, so values from the configuration store, a deployment file or the environment show as `config`, adds `sources.urls`, shows an OSS custom domain's host and counts it in the location's source, no longer flags a directory named `..files` as outside the application, and counts each feature's files per disk (`stats.disks`). A rolled back upload now tries to remove every object even when one removal fails.

  `@nocobase/drive`: an S3 disk may omit `credentials` to use the AWS SDK's default chain, such as an IAM role; a disk with an unknown `driver` fails when used instead of silently becoming an S3 disk; `parseDriveDiskConfig()` accepts `oss` disks with the rules the OSS driver applies; OSS errors keep the upstream error `code` (such as `AccessDenied`) without the SDK message; and the local filesystem driver refuses to read the backup bookkeeping under `.nocobase-backup`.

  `@nocobase/app-server`: serving the page no longer creates Drive while the routes are built, so an application whose default disk is an `s3` disk without a bucket starts and an administrator can open the file storage settings to see why; an `s3` placeholder whose bucket holds only spaces is dropped like an empty one.

  `@nocobase/app-plugin-agents` and `@nocobase/app-plugin-mail` no longer create Drive while booting for the same reason: Agents falls back to the default upload limit until Drive can be created, and Mail creates Drive when an attachment is first stored.

  `@nocobase/app-template-default`: new applications no longer declare an empty `s3` disk, which the file storage page reported as incomplete; `config.example.yml` carries a commented S3 disk example instead.

- e9d2a8d: Turn the homepage's built-in capability cards into links that open each capability's own page, such as its system settings for administrators or the matching personal settings for everyone else, instead of opening a prompt to copy. A card appears only when its plugin is registered and the viewer may open its page, and a commercial template can add cards for its own plugins with their edition badge. The introduction keeps its example request and now reads "Build reliable business systems with AI + NocoBase".
- 39769f2: Allow signed-in users to manage their own mailbox connections under /api/me/mail independently of page access. Separate sending, team processing and administration permissions and migrate existing grants.
- 87ac490: Rebuild the Preferences page in personal settings around a searchable language picker, color mode cards and theme preset previews, and save the color mode and theme preset to the signed-in account so they follow people across browsers and tabs. A language change now switches the interface only after it is saved, so a failure leaves everything in the previous language; switching shows a loading indicator instead of a blank screen. The personal settings dialog keeps its menu expanded when the sidebar is collapsed and scrolls as one column on phones, and the way back on a phone lists the personal settings pages.
- bfc4951: Route configuration edits automatically, report shadowed writes, and support validated JSON batches. Scripts that relied on the implicit file target for writable settings should pass `--target file`.
- 5e0c017: Rebuild the role editor around page access and action access. A role now has a Permissions draft and a Members section that applies at once, New role opens that draft instead of creating an empty role, and the system administrator shows every permission on, read-only, extension tabs included; its permissions are split into Page access, Business operations and System settings, followed by extension tabs, each showing its icon and title with an unsaved marker, and offering filters, search and an optional view of permission IDs. Business operations and System settings are listed from what the server registers instead of an application selection: View is turned on with a page and turned off with what needs it, both with Undo; settings actions warn when their page is closed unless they work without it; capabilities without a settings page are listed last; data rules in effect are shown under each table; and grants that name removed actions can be cleaned up. Role administration becomes the `authorization.roles` resource opened by `pageAccess('settings.roles')`, is for people only and refuses API keys, keeps write-only grants such as assigning members working, and existing role grants are migrated, including roles only named like system keys. Extension tabs can declare an icon and owned surfaces, which decide the unified resources they read and save, receive lapsed grants and whether the role is unrestricted, report their high-risk actions for the review before saving, and reuse the editor's table. System settings lists one row per settings page, so Data rules no longer asks to open Roles, and opening a page turns on what its resources declare for it. Members are listed without loading every role, removals are confirmed, role operations confirm themselves, the role list keeps its search, loading, retry and empty states on phones, and the role dialog marks required fields and shows a taken key beside it. The application selection, `navigation.relatedSettings` and the template's leftover role editor copy are deprecated or removed.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- 26282db: Every category of the System settings menu starts open, and the categories a viewer folded or opened stay that way while they move between settings pages; opening a page from a folded category opens it, and clearing a search brings back what the viewer had folded.
- 281704f: In the `submenu` settings menu style, a category name too long for the sidebar now stays on one line and ends in an ellipsis before its fold arrow, instead of wrapping into the next entry; hovering it shows the full name.
- ff23220: Allow routes to accept alternative permissions, reserve page access for people, and share page and action checks between client and server. Apply an API key's selected record IDs only to their own collection. Keep database server sources out of browser type checks that use the shared authorization helpers.
- e3c0f34: Manage filesystem, S3 and Alibaba Cloud OSS disks and select a default through runtime configuration. Stored filesystem locations stay under the application's uploads directory.
- 9fcbd08: Use separate browser page grants and server action policies in plugin examples and scaffolding. Mark legacy permission registration APIs as deprecated.
- b0bb42e: Separate the Users page from account actions, enforce record scopes on directory queries and account changes (including previously ejected write routes), and require a sign-in session for personal preferences.
- cfb7f36: Stop preinstalling Verification in new applications: the Default template no longer lists `@nocobase/app-plugin-verification`, and the plugin now declares the `do-not-preinstall` policy. Applications that need one-time codes, verified phones or step-up confirmation install it on demand and synchronize Skills to read its guide; the application development Skill says so where it points to the Verification Skill.
- Updated dependencies [8bc0034]
- Updated dependencies [1a619b3]
- Updated dependencies [c259b27]
- Updated dependencies [635e4c7]
- Updated dependencies [d493a9d]
- Updated dependencies [b8bc80f]
- Updated dependencies [eae4198]
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
- Updated dependencies [9fcbd08]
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
- Updated dependencies [a4a79f6]
- Updated dependencies [723f1ba]
- Updated dependencies [91bd7fa]
- Updated dependencies [9432400]
- Updated dependencies [5e0140d]
- Updated dependencies [18a8c01]
- Updated dependencies [bd5ddee]
- Updated dependencies [bae93cd]
- Updated dependencies [0d02342]
- Updated dependencies [39769f2]
- Updated dependencies [d14ece8]
- Updated dependencies [b0e639d]
- Updated dependencies [d14ece8]
- Updated dependencies [7eae7fe]
- Updated dependencies [2f054b9]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [aa32ebb]
- Updated dependencies [31f20e4]
- Updated dependencies [e613ce1]
- Updated dependencies [585f28e]
- Updated dependencies [87aa522]
- Updated dependencies [78ef556]
- Updated dependencies [8325ee5]
- Updated dependencies [87ac490]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [e2c9409]
- Updated dependencies [c86221c]
- Updated dependencies [5e0c017]
- Updated dependencies [c86221c]
- Updated dependencies [585f28e]
- Updated dependencies [d39a6af]
- Updated dependencies [ff23220]
- Updated dependencies [088dac0]
- Updated dependencies [e3c0f34]
- Updated dependencies [9fcbd08]
- Updated dependencies [b8f2103]
- Updated dependencies [b0bb42e]
- Updated dependencies [de55a43]
- Updated dependencies [9dc1490]
- Updated dependencies [be9c9f0]
- Updated dependencies [5e0140d]
  - @nocobase/app-plugin-agents@2.0.0-beta.30
  - @nocobase/app-plugin-api-keys@1.0.0-beta.36
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/app-plugin-config@0.1.0-beta.2
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-cli@1.0.0-beta.49
  - @nocobase/app-plugin-mail@1.0.0-beta.36
  - @nocobase/app-plugin-users@2.0.0-beta.30
  - @nocobase/app-plugin-file@1.0.0-beta.40
  - @nocobase/app-plugin-notification@2.0.0-beta.18
  - @nocobase/app-plugin-scheduler@1.0.0-beta.33
  - @nocobase/config@0.1.0-beta.6
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.24
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.15
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.25
  - @nocobase/app-plugin-notification-web-push@0.1.0-beta.18
  - @nocobase/app-plugin-i18n@1.0.0-beta.28
  - @nocobase/app-plugin-foundation@0.1.0-beta.27
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20
  - @nocobase/repository-input@0.1.0-beta.4
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.28
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.27
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.26

## 3.0.0-beta.1

### Minor Changes

- a74b558: The runtime configuration store stays off by default (`config.store.type: none`); set `config.store.type: database` or `APP_CONFIG_STORE=database` to turn it on.

  The configuration plugin serves `GET` and `PATCH /api/config`, `GET /api/config/status` and `POST /api/config/restart`, guarded by the new «Application configuration · View / Change» permission (`settings:config.application`, `read` / `update`) and closed to the built-in Agent. Each item reports the redacted value the running instance uses (with the value after a restart as `pendingValue`), source, default without the store (`baseValue`, `baseSource`), a stored value a higher layer hides, a `status` (`default`, `customized`, `pendingRestart`, `lockedByEnv`, `readonly`) and the store operations the caller may perform. Writes return `takesEffect` (`now`, `restart`, `restartAll`, `shadowed`) with a `hint`; `changed` says whether the store changed and `changedPaths` lists the paths; a value an environment variable shadows is saved and reported with the variable instead of being refused, writing the current value changes nothing, and writing the default keeps the entry with a `CONFIG_STORE_EQUALS_BASE` warning. Audit records of `config.update` and `config.restart` carry paths, operations, revisions and the restart scope, never values.

  Instances share changes through a configuration notifier (`configNotifierRegistryToken`, `configNotifierToken`; the built-in `inProcess` adapter reaches one process, and a plugin registers one that reaches every instance) and poll the store revision every `config.sync.pollIntervalMs` (`APP_CONFIG_SYNC_POLL_MS`, 30 seconds by default). Each instance records its revision, pending restarts and errors in the `configNodes` table under `config.node.id` (`APP_CONFIG_NODE_ID`). `restartOrchestratorToken` lets a Host or cluster plugin restart instances. `app.config.items()` and `app.config.revisions()` describe the configuration for these entry points.

  The CLI writes the store without a running server with `config set|unset --target store`, reads node status from the database with `config status`, explains a value layer by layer with `config get --explain`, lists values by state with `config list --status`, and moves stored values between environments with `config store export|import|clear`, keeping sensitive values, connection-string credentials, copies of secrets and keys below a sensitive name sealed. The plugin's permission labels are translated into every supported language. `config get --json` reports sources as the API does: a deployment source is `deployment` with its `sourceName` instead of `file`, and each item lists its store `actions`. Every committed `app.config.update()` call, not only the API, announces the change to other instances and records the node's status.

- f54df1b: Write declared configuration values at runtime with revision checks and a database or YAML store. The runtime configuration store is off by default (`config.store.type: none`); set `config.store.type` or `APP_CONFIG_STORE` to `database` or `file` to turn it on. The Default template registers the store plugin and creates its tables either way. Configuration layers now include the deployment source list, file, store and environment in addition to defaults and legacy overrides. Reload reports only namespaces with live changes. Restart settings remain at their running values until startup loads the desired configuration. Switch the default concurrency backend for new lookups and change the application log level live. Existing acquired locks retain their backend, and a Host log level policy takes precedence. Values replaced for one process through `AppConfig.overrideRuntimeValues()` before startup stay above every layer, including the store, report `runtime` as their source and mark store writes they cover as shadowed. Startup checks only bootstrap settings before the store is read and everything else after it, configuration subscribers cannot reload or update from their callback, validation messages never include sensitive values, including numbers, and the YAML store reports a lock left by an exited process. Configuration snapshots show only published settings below a secret-looking name, such as `auth.emailAndPassword.enabled`, and mask such a group whole when it publishes nothing, so keys that are themselves credentials never appear, and a refused reload no longer becomes the base for later default merges.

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
- 6434e6c: Start the NocoBase 3 default application template on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2.
- 14b10c0: Check and export an application's OpenAPI document from the CLI using temporary SQLite databases and local queue, job and realtime backends. The Default template's check now validates application routes with the same rules used in the source repository.

  When updating an existing Default application, syncing `nocobase openapi check` into `pnpm check` can surface issues in existing routes. If `tags` is missing, add the plugin name in PascalCase to the `tags` array in `describeRoute()`. Add a short `summary` and a stable `operationId` in `describeRoute()` where either is missing. Give each operation its own ID if two routes reuse one. For a business GET available to Agents, declare `runToken` in the route's security, accept scoped credentials, and map the CLI action to the route's permission. For a GET that stays closed to Agents, add a reason in `x-agent-read-opt-out` on that endpoint. Rerun `pnpm check` after the fixes.

- Updated dependencies [c0f142a]
- Updated dependencies [f919569]
- Updated dependencies [6ae54eb]
- Updated dependencies [a74b558]
- Updated dependencies [ab409f6]
- Updated dependencies [f5a9a0d]
- Updated dependencies [4462812]
- Updated dependencies [975ab9d]
- Updated dependencies [855c007]
- Updated dependencies [f05b7c4]
- Updated dependencies [477e321]
- Updated dependencies [0caea49]
- Updated dependencies [f54df1b]
- Updated dependencies [6ce66a2]
- Updated dependencies [e4898fb]
- Updated dependencies [9a9f07d]
- Updated dependencies [14b10c0]
- Updated dependencies [0cbafeb]
  - @nocobase/app-plugin-agents@2.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/app-cli@1.0.0-beta.48
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/app-plugin-users@2.0.0-beta.29
  - @nocobase/app-plugin-config@0.1.0-beta.1
  - @nocobase/audit@0.1.0-beta.2
  - @nocobase/config@0.1.0-beta.5
  - @nocobase/app-plugin-concurrency@0.1.0-beta.6
  - @nocobase/caching@1.0.0-beta.6
  - @nocobase/logging@0.1.0-beta.9
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-plugin-file@1.0.0-beta.39
  - @nocobase/app-plugin-scheduler@1.0.0-beta.32
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.24
  - @nocobase/app-plugin-mail@1.0.0-beta.35
  - @nocobase/app-plugin-api-keys@1.0.0-beta.35
  - @nocobase/app-plugin-authorization@1.0.0-beta.46
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.27
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.25
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.26
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.23
  - @nocobase/app-plugin-foundation@0.1.0-beta.26
  - @nocobase/app-plugin-i18n@1.0.0-beta.27
  - @nocobase/app-plugin-message-broker@0.1.0-beta.2
  - @nocobase/app-plugin-notification@2.0.0-beta.17
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.14

## 3.0.0-beta.0

## 2.0.0-beta.13

### Minor Changes

- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

### Patch Changes

- 5b76191: Make the UI component check pass on the Default template: the checker accepts a concealed file input opened by a Button, a native element in either branch of a primitive's conditional `render`, a click handler that only stops propagation, pointer dragging on a separator and a key-delegating canvas; the template's and the agents panel's attachment file name, filter condition remove button and flow diagram note rows use `Button`, and its thumbnail, long text and home capability cards carry reviewed exceptions.
- c6726f3: Draw every badge at one compact size close to shadcn's (22px high, 6px side padding, extra-small text), and draw status badges as a light ground with coloured text, without an outline. `size='sm'` is still accepted and draws the same badge.
- Updated dependencies [7dcca87]
- Updated dependencies [22ca428]
- Updated dependencies [5b76191]
- Updated dependencies [c6726f3]
- Updated dependencies [ba83269]
- Updated dependencies [0709d4e]
- Updated dependencies [f4e2488]
- Updated dependencies [9ef3abd]
- Updated dependencies [79dccfb]
- Updated dependencies [c48fc3c]
- Updated dependencies [853f73f]
- Updated dependencies [a783550]
  - @nocobase/app-plugin-agents@2.0.0-beta.28
  - @nocobase/app-plugin-users@2.0.0-beta.28
  - @nocobase/config@0.1.0-beta.4
  - @nocobase/app-cli@1.0.0-beta.47
  - @nocobase/app-plugin-api-keys@1.0.0-beta.34
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.26
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.24
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.25
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.38
  - @nocobase/app-plugin-foundation@0.1.0-beta.25
  - @nocobase/app-plugin-i18n@1.0.0-beta.27
  - @nocobase/app-plugin-notification@2.0.0-beta.16
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.13
  - @nocobase/app-plugin-scheduler@1.0.0-beta.31
  - @nocobase/jobs@1.0.0-beta.9
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/queue@1.0.0-beta.14
  - @nocobase/app-plugin-mail@1.0.0-beta.34
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1

## 2.0.0-beta.12

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- Updated dependencies [e90ca5b]
- Updated dependencies [e73ef29]
- Updated dependencies [ac7d875]
- Updated dependencies [30e7d75]
- Updated dependencies [25c06fc]
- Updated dependencies [e90ca5b]
- Updated dependencies [e90ca5b]
- Updated dependencies [eabb5d1]
- Updated dependencies [e90ca5b]
- Updated dependencies [e90ca5b]
- Updated dependencies [049ce37]
- Updated dependencies [a5b0f1d]
- Updated dependencies [e90ca5b]
- Updated dependencies [dd350ad]
- Updated dependencies [f9cda9a]
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
- Updated dependencies [413c22b]
  - @nocobase/app-plugin-agents@2.0.0-beta.27
  - @nocobase/app-cli@1.0.0-beta.46
  - @nocobase/app-plugin-notification@2.0.0-beta.15
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.12
  - @nocobase/app-server@5.0.0-beta.16
  - @nocobase/realtime@1.0.0-beta.3
  - @nocobase/app-plugin-api-keys@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.29
  - @nocobase/app-plugin-users@2.0.0-beta.27
  - @nocobase/app-plugin-file@1.0.0-beta.37
  - @nocobase/app-plugin-scheduler@1.0.0-beta.30

## 2.0.0-beta.11

### Minor Changes

- 1928595: Add three optional extension points to the preinstalled `DataTable`. `searchBox` renders the table's own search box from its props; `conditions` adds a Filter button with one removable tag per temporary filter condition the page keeps; `views` lets a table-settings extension decide the columns' order, visibility, display names and widths, freeze leading columns, set the row density, resize columns from their headers, place its controls on the toolbar and show phone cards with the visible columns. A table that passes none of them renders and behaves exactly as before. An existing application needs the new `conditions.tsx`, the updated `data-table.tsx` and the new `dataTable` translation keys only when one of its tables turns on table settings; the `nocobase-app-upgrade` Skill describes merging them then. The UI Library catalog in the `nocobase-app-development` Skill describes the new props.
- 1928595: Preinstall `@nocobase/app-plugin-table-views` (personal table settings) in the Default and Examples templates without registering it, so new and upgraded applications look and behave exactly as before: no `tableViews` table, no route, no permission and no request until `pnpm nocobase plugin register table-views`. The plugin's Skill arrives with it and says which lists to offer table settings for and how to turn them on. In Examples, the procurement list shows personal table settings, export and the Business › Table settings permissions once the plugin is registered, and its plain list until then. The `nocobase-app-development` Skill points list pages to the plugin, and the `nocobase-app-upgrade` Skill keeps the plugin unregistered during an upgrade and merges the `DataTable` extension props only when a table turns the settings on. The Default and Examples DataTable tests now compare the table without the extension props with its markup from before them.

### Patch Changes

- Updated dependencies [0aa9a2d]
  - @nocobase/app-plugin-agents@2.0.0-beta.26
  - @nocobase/app-cli@1.0.0-beta.45
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/message-broker@0.1.0-beta.1
  - @nocobase/queue@1.0.0-beta.13
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4
  - @nocobase/app-plugin-api-keys@1.0.0-beta.32
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.44
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.25
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.23
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.24
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.22
  - @nocobase/app-plugin-file@1.0.0-beta.37
  - @nocobase/app-plugin-foundation@0.1.0-beta.24
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/app-plugin-mail@1.0.0-beta.33
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1
  - @nocobase/app-plugin-notification@2.0.0-beta.14
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.11
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23
  - @nocobase/app-plugin-scheduler@1.0.0-beta.30
  - @nocobase/app-plugin-users@2.0.0-beta.26

## 2.0.0-beta.10

### Minor Changes

- 35b5b3d: Keep every page in the application layout, plugin pages and covering child pages included, within a theme-configurable maximum content width (`--app-content-max-width`, 1440px by default) centered beside the sidebar. A signed-in route or system settings page that needs the whole content column, such as a board or a diagram, declares `layout: 'fullWidth'`; a covering child page in a page without the application layout keeps that page's width.
- dbf19f9: Compile front-end code a plugin holds as data, such as approval node pages, on the server against the running application's build. The application build now writes `runtime-modules/` with shims of the shared modules (React, `cn`, `#components/ui/*` and what plugins contribute), the theme and type declarations; `@nocobase/app-server/runtime-modules` compiles code against them with esbuild and Tailwind, caches each version, and refuses imports the application does not provide with their file and line; `@nocobase/app-client/runtime-modules` loads the compiled modules and their styles. Both templates register the compiler.

### Patch Changes

- bd2e80a: Offer command-line commands that name the `user/read` business action, such as the Users plugin's `user scope` commands, to people who may view users: the application now tells the agents plugin which business actions a signed-in caller or API key holds, from their own permissions.
- Updated dependencies [047b455]
- Updated dependencies [12a2031]
- Updated dependencies [dbf19f9]
- Updated dependencies [bba3c5b]
- Updated dependencies [446e66c]
- Updated dependencies [754ead8]
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
- Updated dependencies [e29cabb]
- Updated dependencies [bd93080]
- Updated dependencies [bd2e80a]
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.44
  - @nocobase/app-plugin-agents@2.0.0-beta.25
  - @nocobase/app-plugin-file@1.0.0-beta.37
  - @nocobase/app-cli@1.0.0-beta.45
  - @nocobase/app-plugin-api-keys@1.0.0-beta.32
  - @nocobase/app-plugin-users@2.0.0-beta.26
  - @nocobase/app-plugin-notification@2.0.0-beta.14
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/app-plugin-scheduler@1.0.0-beta.30
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/message-broker@0.1.0-beta.1
  - @nocobase/queue@1.0.0-beta.13
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.25
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.23
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.24
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.22
  - @nocobase/app-plugin-foundation@0.1.0-beta.24
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/app-plugin-mail@1.0.0-beta.33
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.11
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23

## 2.0.0-beta.9

### Patch Changes

- 93313a4: Raise the supported dependency floors for Cross Spawn, MySQL, SQL Server, and the Web Push HTTP client to include upstream security fixes.
- 18fc7f3: Update i18next and unstorage with security fixes. Keep empty translations and use compatible React bindings. Update the runner and new applications to pnpm 11.28.5 for lockfile validation. Build template workspace dependencies from the workspace root so staged reference applications can be packaged with pnpm 11.28.5.
- Updated dependencies [919e61b]
- Updated dependencies [93313a4]
- Updated dependencies [18fc7f3]
  - @nocobase/app-plugin-mail@1.0.0-beta.33
  - @nocobase/app-cli@1.0.0-beta.44
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/app-plugin-scheduler@1.0.0-beta.30
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.36
  - @nocobase/app-plugin-agents@2.0.0-beta.24

## 2.0.0-beta.8

### Patch Changes

- f2abfd0: Use a patched Vite version and bind development servers to loopback by default. Set `APP_VITE_DEV_HOST=0.0.0.0` and `APP_SERVER_HOST=0.0.0.0` to share a full-stack development app on your local network.
- Updated dependencies [99a369c]
- Updated dependencies [f2abfd0]
- Updated dependencies [10906e8]
- Updated dependencies [b2f673a]
- Updated dependencies [3969b7e]
- Updated dependencies [a54f2e0]
- Updated dependencies [deb6faa]
- Updated dependencies [d25946f]
- Updated dependencies [14ea7dd]
  - @nocobase/app-plugin-agents@2.0.0-beta.24
  - @nocobase/app-plugin-scheduler@1.0.0-beta.30
  - @nocobase/app-cli@1.0.0-beta.43
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/message-broker@0.1.0-beta.1
  - @nocobase/queue@1.0.0-beta.13
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4
  - @nocobase/app-plugin-api-keys@1.0.0-beta.31
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.25
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.23
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.24
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.22
  - @nocobase/app-plugin-file@1.0.0-beta.36
  - @nocobase/app-plugin-foundation@0.1.0-beta.24
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/app-plugin-mail@1.0.0-beta.32
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1
  - @nocobase/app-plugin-notification@2.0.0-beta.13
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.11
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23
  - @nocobase/app-plugin-users@2.0.0-beta.25

## 2.0.0-beta.7

### Patch Changes

- ee148ef: Add shared Oxlint presets with type-aware TypeScript rules and switch the Default and Examples application templates to them. The ESLint preset remains available to existing projects.
- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 404c4c1: Build and typecheck new applications and plugins with native TypeScript 7. The App CLI continues to support applications using TypeScript 6 and the optional compatibility compiler.
- 16eddb5: Capture application pages from an isolated development instance with `nocobase screenshot`. Use a temporary SQLite database and Vite cache, capture multiple viewports and locales, and reuse a warm instance when iterating on the interface. Chromium is checked before starting the app, and captures synchronize the account theme before opening the page. Reused instances get their original account preferences back after capture.
- de299d9: Restore the System settings shortcut to the bottom of the application sidebar on desktop and in the mobile navigation drawer.
- Updated dependencies [f4903ea]
- Updated dependencies [6c48b5d]
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [404c4c1]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-agents@2.0.0-beta.23
  - @nocobase/app-cli@1.0.0-beta.42
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.36
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-plugin-mail@1.0.0-beta.32
  - @nocobase/app-plugin-notification@2.0.0-beta.13
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.11
  - @nocobase/app-plugin-scheduler@1.0.0-beta.29
  - @nocobase/app-plugin-users@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/app-plugin-api-keys@1.0.0-beta.31
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.25
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.23
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.24
  - @nocobase/app-plugin-i18n@1.0.0-beta.26
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/message-broker@0.1.0-beta.1
  - @nocobase/queue@1.0.0-beta.13
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.22
  - @nocobase/app-plugin-foundation@0.1.0-beta.24
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23

## 2.0.0-beta.6

### Patch Changes

- Updated dependencies [37ad166]
  - @nocobase/message-broker@0.1.0-beta.1

## 2.0.0-beta.5

### Patch Changes

- 334439b: Preinstall the Knowledge and Verification plugins for optional registration in Default applications.
- c1f20c6: Rotate audit JSON Lines files by UTC date and configurable size with `rotating-file-stream`, and retain archives for at least the configured duration after the last write. Existing file paths become prefixes for dated, numbered segments. The previous unsegmented files stay in place.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [c1f20c6]
- Updated dependencies [24d0cad]
- Updated dependencies [cf23bfe]
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-users@2.0.0-beta.24
  - @nocobase/app-plugin-agents@2.0.0-beta.22
  - @nocobase/app-plugin-api-keys@1.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.42
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.24
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.22
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.23
  - @nocobase/app-plugin-concurrency@0.1.0-beta.5
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.22
  - @nocobase/app-plugin-file@1.0.0-beta.35
  - @nocobase/app-plugin-foundation@0.1.0-beta.24
  - @nocobase/app-plugin-i18n@1.0.0-beta.25
  - @nocobase/app-plugin-mail@1.0.0-beta.31
  - @nocobase/app-plugin-message-broker@0.1.0-beta.1
  - @nocobase/app-plugin-notification@2.0.0-beta.12
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.10
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.23
  - @nocobase/app-plugin-scheduler@1.0.0-beta.28
  - @nocobase/app-cli@1.0.0-beta.41

## 2.0.0-beta.4

### Minor Changes

- c12d990: Allow signed-in App Routes to render without the application header and sidebar while keeping sign-in and page permissions.

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- 4561d5f: Add a message broker for publishing and consuming messages within and across applications: business events, asynchronous commands and integration with external systems. Plugins publish and consume through logical names that the `messageBroker` configuration maps to the middleware's resources, so switching middleware changes configuration only. Backends declare their capabilities, and the service refuses at startup or at the call a subscription or call that needs one the backend lacks; startup fails naming any middleware resource that does not exist. Messages published inside a database transaction are stored in an outbox and sent after the commit, never after a rollback, and survive a crash; subscriptions can use an inbox that records each message in the same transaction as the handler's database writes, so a repeated message does not repeat them. Backend packages run the shared backend contract tests from `@nocobase/message-broker/contract`. The default and examples templates register the in-memory backend and the outbox plugin, the examples template adds a runnable example plugin with business tables, and the application development Skill gains a guide to choosing between jobs, queues and the message broker and to using it.
- 87e3dac: Add an `sms` notification channel type with built-in Alibaba Cloud and Tencent Cloud services, private credential mappings, readable SMS error codes, test send and notification-rule support, and list the new channel type in the notification settings.
- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

- 1b92cdb: Use ampersands in English settings navigation labels, including “Roles & permissions” and “Workflows & automation”.
  Use “角色与权限” for the Simplified Chinese roles and permissions label.
- 1b92cdb: Move the System settings shortcut from the sidebar footer to the header beside the account menu. Header actions can target a host application page with `app:<routeName>` and use `beforeAccount` placement to remain visible on mobile, and disabling system settings routes also removes the shortcut.
- 78bdca8: Use “Authentication” in English and “身份认证” in Simplified Chinese in navigation, page headings and permission settings.
- Updated dependencies [55277b8]
- Updated dependencies [5e73680]
- Updated dependencies [11f5151]
- Updated dependencies [2b77e0d]
- Updated dependencies [2b77e0d]
- Updated dependencies [5e73680]
- Updated dependencies [173ab75]
- Updated dependencies [1b92cdb]
- Updated dependencies [cc0bf33]
- Updated dependencies [169b1fb]
- Updated dependencies [4561d5f]
- Updated dependencies [87e3dac]
- Updated dependencies [1b92cdb]
- Updated dependencies [52d0b0d]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [26ba243]
- Updated dependencies [78bdca8]
- Updated dependencies [91a8ff2]
- Updated dependencies [87e3dac]
- Updated dependencies [9acf418]
  - @nocobase/app-plugin-agents@2.0.0-beta.21
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.23
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.9
  - @nocobase/app-cli@1.0.0-beta.41
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/app-plugin-foundation@0.1.0-beta.23
  - @nocobase/app-plugin-message-broker@0.1.0-beta.0
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-mail@1.0.0-beta.30
  - @nocobase/message-broker@0.1.0-beta.0
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.22
  - @nocobase/app-plugin-notification@2.0.0-beta.11
  - @nocobase/audit@0.1.0-beta.0
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-plugin-api-keys@1.0.0-beta.29
  - @nocobase/app-plugin-authorization@1.0.0-beta.41
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.21
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.22
  - @nocobase/app-plugin-users@2.0.0-beta.23
  - @nocobase/app-plugin-knowledge@0.1.0-beta.25
  - @nocobase/app-plugin-file@1.0.0-beta.34
  - @nocobase/app-plugin-scheduler@1.0.0-beta.27

## 2.0.0-beta.3

### Minor Changes

- 6cb232f: Change `LifecycleDiagram` to default to compact `process` presentation (previously `classic`) with inline pill actions, and add explicit `exitStates` support for multi-stage early-termination outcomes.

  Behavior change for newly created applications and code regenerated from the updated Skill (existing applications retain their copied component source): callers that omit `presentation` now render in `process` mode, where backward and self-transitions move from canvas edges into node hover/focus notes, `revealEdges` and `auxiliaryEdges` props are ignored in favor of process routes, and `initialMinZoom` defaults to `0.1` instead of `0.7`. Pass `presentation="classic"` to keep the previous full-edge card layout. Folded `exitStates` appear in each source stage's hover/focus notes and mark execution termination directly on the stopping stage.

### Patch Changes

- f5b066d: Show the source template name and version together in the application sidebar.
- Updated dependencies [89c4785]
  - @nocobase/app-cli@1.0.0-beta.40
  - @nocobase/app-plugin-foundation@0.1.0-beta.22

## 2.0.0-beta.2

### Patch Changes

- 63100e7: Include the PostgreSQL 17, MySQL 8.4 and MariaDB client tools in the production image, on amd64 and arm64, so that application backups can dump and restore those databases, and create `/app/backups` for a deployment host's backup volume.
- Updated dependencies [019d5ec]
- Updated dependencies [fcc0c18]
- Updated dependencies [3635b25]
- Updated dependencies [e444ed6]
  - @nocobase/app-plugin-authorization@1.0.0-beta.40
  - @nocobase/app-server@5.0.0-beta.11
  - @nocobase/app-plugin-mail@1.0.0-beta.29
  - @nocobase/app-plugin-api-keys@1.0.0-beta.28
  - @nocobase/app-plugin-scheduler@1.0.0-beta.27
  - @nocobase/app-plugin-authentication@2.0.0-beta.25
  - @nocobase/app-plugin-file@1.0.0-beta.34
  - @nocobase/app-plugin-agents@2.0.0-beta.20

## 2.0.0-beta.1

### Patch Changes

- 300f760: Allow applications to exclude contributed routes by ID and hide toolbar shortcuts linked to excluded or inaccessible pages.
- 28a7606: Add built-in backup commands, disk-specific path exclusions, and application compatibility checks for restore.
- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.
- 6a3bb3e: Remove the distributed readiness plugin from the open-source templates. Existing applications can remove it with the plugin CLI or migrate to the Pro cluster readiness plugin.
- Updated dependencies [300f760]
- Updated dependencies [29c62bd]
- Updated dependencies [28a7606]
- Updated dependencies [8e7f898]
- Updated dependencies [f3ae984]
- Updated dependencies [8ff2df3]
- Updated dependencies [5fcb0c8]
- Updated dependencies [e848c53]
- Updated dependencies [28a7606]
- Updated dependencies [6a3bb3e]
  - @nocobase/app-plugin-agents@2.0.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/app-cli@1.0.0-beta.39
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.8
  - @nocobase/app-plugin-mail@1.0.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.34
  - @nocobase/app-plugin-api-keys@1.0.0-beta.27
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/queue@1.0.0-beta.13
  - @nocobase/app-plugin-scheduler@1.0.0-beta.27
  - @nocobase/app-plugin-knowledge@0.1.0-beta.24
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.22
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.20
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.21
  - @nocobase/app-plugin-concurrency@0.1.0-beta.4
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.21
  - @nocobase/app-plugin-foundation@0.1.0-beta.21
  - @nocobase/app-plugin-notification@2.0.0-beta.10
  - @nocobase/app-plugin-users@2.0.0-beta.22
  - @nocobase/lifecycle@0.1.0-beta.7

## 2.0.0-beta.0

### Major Changes

- a6b9b74: Move user and role management from template-owned pages into plugins. When upgrading a customized application, migrate imports of the removed template files and register role editor extensions through the authorization plugin.

### Minor Changes

- a6b9b74: The Agents plugin now brings its own UI: registering `agents()` adds the ✦ button in the header (header action `agent`, its badge the conversations waiting for the viewer), the Agent panel beside the content (loaded the first time it opens; full screen on phones), the conversation page `/chat/:conversationId` (route `agentChat`), System settings › AI (Agent, Model services, Runtimes, Skills, Usage) and Personal settings › Preferences › Agent. The UI Library's `agent-chat` block moved into the plugin and is generated from it. Customize with options (`agents({ headerAction, panel: { width, defaultOpen }, chatPath })`), extension points (`useAgentContext`, `AskAgentButton`, `agents.toolRenderers.add`, `agents.slots.composerActions|messageActions|emptyState.add`, `agents.preferenceSections.add`), `agents.components.replace(name, Component)`, `routeComponentOverrides` and `headerActionOverrides`; the `settingsRoutes` option is gone because the settings pages are always registered.

  The settings pages and their API check settings items instead of page grants: Agent `agents.agents`, Model services `agents.services`, Runtimes `agents.runners`, the new Skills `agents.skills` and Usage `agents.prices`. The usage report is open to anyone signed in (every run for a reader of usage, otherwise their own runs); the Usage page shows the prices in a Prices tab (`?tab=prices`). Migration `202611210001_ag_settings_grants` gives existing roles the matching Skills and Usage grants, so they keep what they could do; rolling it back removes only the grants it added. Each agent can limit who may chat with it to roles (`chatRoles`, migration `202611210002_ag_agent_chat_roles`; existing agents stay open to everyone): others, managers of agents included, do not see it in the panel and the chat API answers 403 to creating, sending, queueing and switching; only root chats with every agent, and the team default Agent must stay open to everyone. The Agent page opens an agent's details with its settings, business actions, default skills and runs, read-only for who does not manage agents. A person sets their own reasoning effort in Personal settings › Preferences › Agent (`ChatPreferences.effort`, migration `202611210003_ag_chat_preference_effort`), which new conversations take where the agent offers it. Other plugins register model service providers with `agents.models.providers.register`, listed by `GET /api/agents/modelProviders`.

  `@nocobase/app-client` adds layout extensions: a plugin's `layoutExtensions` contribute a provider around the signed-in layout and an aside the layout renders beside its content (`AppLayoutProviders`, `AppAsideOutlet`). Both templates render them and register the Agents plugin only, with no Agent page code; Examples drops its copied `nocobase-agent-chat` block, its Agent pages under business navigation and the hard-coded header chat button. Applications that copied the block before should delete it (and the code mounting it), or keep it with `agents({ headerAction: false, panel: false })`.

- a6b9b74: Move the Roles and permissions pages out of the application templates into `@nocobase/app-plugin-authorization`. Its client plugin now registers them in the System settings' Accounts and permissions category, with the Roles and Data rules tabs, the role editor and Default access; an application passes its page catalog, business objects and page titles through the plugin's `pageCatalog`, `workspace` and `pageTitles` options, or leaves the pages out with `routes: false`. Other packages extend the page through `authorizationSettingsToken` from the new `@nocobase/app-plugin-authorization/client/settings` entry point: `pageTabs` adds a top tab, `ruleTabs` a kind of data rule and `roleTabs` a tab of a role's detail. Default access now registers its tab under Data rules this way. The tab bar shows only the tabs the viewer may open. Route names, paths and settings ids are unchanged, so links and existing grants keep working. The templates drop their copies of these pages, components and tests, and the upgrade guide describes the move.
- a6b9b74: Add the read-only Cluster and distributed settings page and `GET /api/distributed/status`, which show the backend each shared service selected on the answering instance, whether it is shared between instances, and what must change before running several instances, with server and client extension points. Caching, concurrency, Jobs, Queue and Realtime gain a read-only `describe()` and let an adapter declare `sharing: 'local' | 'shared'` when it registers. The file plugin reports the file collections stored on a local disk. Both application templates register the plugin.
- a6b9b74: Replace the App Foundation overview with a Plugins page under System settings › System (`/settings/plugins`): the plugins an application uses, their versions and states, grouped as enabled and not enabled, with the plugins needing attention first and the commands that enable, update or disable each one. It reads `GET /api/foundation/plugins`, and both the page and the API require the new «Plugins · View» settings item (`foundation.plugins` / `read`) instead of unrestricted access. A plugin that ships only a CLI entry counts as enabled when the application's `cli/plugins.ts` registers it, and the disable command lists separately the enabled plugins that need it and those that only use it optionally. The earlier `/settings/foundation` and `/settings/capabilities` addresses open the new page.

  Removed: the capability overview, the Features and extensions guide and all of its detail pages, the source, API and database scans with their evidence, module matrix and record counts, the saved snapshots and background scan, the `foundation modules build` command and its `afterServerBuild` hook, the `foundation` configuration section with `FOUNDATION_SCAN_ON_START`, the `page:capability-guide` grant, and the `./capability-guide`, `./cli`, `./config` and `./client/pages` exports together with `CAPABILITY_GUIDE_ACCESS`, `groupFoundationNavigation` and the client factory's options. A new migration drops the `foundationSnapshots` table. Both templates register `foundation()` without options, no longer register the plugin's CLI or its configuration section, and the default template's home page no longer shows the built-in capability cards.

- a6b9b74: Add the platform pieces for message features. Personal settings gain a built-in `messages` category (Messages), after Preferences and before Other, shown only when a page joins it. A route's `navigation` may declare a `badge` hook returning `{ count, tone? }`, and the menu shows the count beside the entry at any depth, nothing at zero; a layout's `badges` still replace it. Plugins and applications register buttons in the header's right-hand area with `headerActions` (`{ name, order, component, auth?, badge? }`), rendered by order with their badges and the account menu last, collapsing the buttons that render something into a More popover on phones; `useHeaderActions({ signedIn })` gives a signed-out visitor only `auth: 'optional'` actions, without badges. An application hides or replaces one by name with `headerActionOverrides`. The templates render header actions and declared badges, and Examples registers its Agent chat button as the `agent-chat` header action.
- a6b9b74: Notify people instead of channels. Notification templates become notification kinds that declare a policy per channel type (`required`, `on` or `off`), and the notification service gains `notify(kind, { to: userIds, data, target, source, idempotencyKey })`, which applies each person's choices, reaches them through every channel type that can (in-app by user, email by account address, web-push by enabled device) and makes one ordinary `send()`; `send()` and `sendTransient()` are unchanged. Each person chooses channels per kind in the new `notificationPreferences` table through `GET`/`PUT /api/notifications/preferences`; required channels cannot be turned off. In-app items record their kind, category and source, and the inbox list filters by `category`. The plugins now own every notification page: the in-app client plugin registers the `/inbox` page and the header's inbox button with a pending-or-unread badge and exports inbox entry renderers and pending sources as extension points, replacing `NotificationInAppInbox` and `NotificationInAppProvider`; the notification client plugin registers System settings › Messages › Notifications (channels with a test send to yourself, kinds, and a filterable delivery log with retry) and Personal settings › Messages › Notifications, with channel type displays and personal sections as extension points, and web-push adds its devices section. The settings pages and their API check the new `notification` settings item (`read`, `manage`) instead of `page:notification.templates` and `page:notification.logs`, and `/api/notifications/templates` is replaced by `/api/notifications/kinds`. Projects and the notification example send with `notify()`; Projects drops its `inboxChannel` option. Both templates drop their copied inbox and notification template pages and only register the plugins, and Examples registers web-push with a sample channel.
- 1048669: Role permissions are set in two tabs. Menus only decides which menus a role sees in the sidebar, stored as page access apart from every action, and warns when a checked menu's page would open empty because the role cannot view its object. Business objects sets each object's actions and data scope once for every menu that uses it, so an object used by several pages has one setting, and an action that also reads another object’s records, such as creating a contact for a customer, follows that object’s View scope and can only be narrower. Pages declare the objects they use in `permissionWorkspaceSelection.pages`, for reference only, and the Permission check lists the menus a user sees and their actions per object.
- 1048669: Roles and permissions set a role in three tabs. Menus choose which business menus the role sees in the sidebar and are stored as page access on their own; Business objects set each object's actions and data scope once for every menu that uses it, with other actions following or narrowing View and scopes titled by their registered collections; System settings set each settings page's actions without data scopes, and a settings page shows in the sidebar once the action that opens it is on. Actions that can grant permissions carry a warning, the system administrator is shown as unrestricted, a role can be duplicated, and switching roles asks before discarding unsaved changes.
- a6b9b74: Declare the templates' System settings with `defineSystemSettingsRoutes()` and switch the sidebar to a settings menu on `/settings` pages. The System settings entry now stands apart at the bottom of the business menu and opens the first settings page the viewer may open; on any settings page the sidebar shows Back, returning to the page the viewer left, followed by each category over the modules the viewer may open, in the mobile drawer as well. The settings home, Users, Roles and permissions (formerly Permission management), Database (Database Explorer) and Notifications are settings routes placed in the built-in categories — Accounts and permissions, Data and files, and Messages — with App Foundation in System, and settings pages contributed by plugins join the same menu. Add personal settings under `/me`, opened from the first item of the account menu: the built-in Account, Preferences and Other categories with a Language and appearance page, Back that keeps the page left while moving between system and personal settings, and the person's identity above the menu; every personal settings page, a plugin's included, is at most 860px wide, and the Personal settings breadcrumb leads back to `/me`. A settings page that declares its own breadcrumb, such as a skill page, still starts with System settings or Personal settings. Back from a settings page the tab opened on directly leads to the home page, and it returns only to paths inside the application. The built-in category titles now come from `@nocobase/app-client`, so the templates no longer translate them. Examples moves its settings pages under `/settings` (`/settings/users`, `/settings/roles`, `/settings/default-access`, `/settings/workflows`, `/settings/knowledge/indexing`) and redirects the former URLs, keeping the path, query and hash. Closing a default data scope form now returns to the list wherever it is mounted. The default template now registers Users and Permission management from the start, in the Accounts and permissions category; each module shows only to those its page grant admits. Examples declares its own CRM settings category ahead of the built-in ones, shown once it holds a page.

### Patch Changes

- a6b9b74: Add two settings pages to the authentication plugin. System settings › Accounts › Sign-in and authentication (`/settings/authentication`) shows the effective sign-in methods, registration, password, password recovery and session settings, where each value comes from (environment variable, `config.yml`, code or default), the problems to fix such as password recovery being off or `app.publicOrigin` missing, a "How to change" snippet per section, and a "How to enable" guide for single sign-on, social sign-in, two-factor authentication and passkeys that builds the callback URL where one is needed and an editable prompt for a development agent to turn the method on in the application's repository; it is read-only and saves nothing. Personal settings › Account › Account and security (`/me/security`) lets every signed-in person change their password, sign out of other devices, see and sign out command-line and browser sessions, and link or unlink single sign-on and social accounts through Better Auth's own endpoints. Applications replace either page with `authentication({ settingsComponentLoader, accountSecurityComponentLoader })` or `routeComponentOverrides`, and name the providers their sign-in page shows a button for with `authentication({ signInButtons })`.

  The authentication plugin adds `GET /api/authentication/settings`, which needs the new `authentication.settings` settings item's `read` action and never returns a secret, signing key, client secret or mail credential, and `GET /api/authentication/providers`, the providers a signed-in person can link. Other plugins add rows to the page's sign-in methods with `signInMethodsToken`; the API keys plugin adds its API keys row. The authorization plugin declares the `authentication.settings` item and binds `authenticationSettingsAccessToken`. The templates' `config.example.yml` points to the new page.

- 1048669: Document table-keyed authorization policies, role assignments, sample data, and workflow management. Support action-specific scope captions by slot key, and keep template route tests compatible with application settings registration.
- a6b9b74: Restore the ten built-in capability cards and their editable prompt dialogs on the default homepage.
- 9e5690b: Include Workflow management in the Default application's System settings from the start, with Definitions and Executions tabs for administrators.
- a6b9b74: Register the Foundation overview and capability guide as system settings pages. The overview moves to `/settings/foundation` with a redirect from its previous address, and capability guide links keep their existing URLs. Without `settingsGroup` the pages join the built-in System category.
- a6b9b74: Mail registers its own pages: **Mail** (`/mail`, with the unread count in the navigation), **Team mail** (`/mail/team`), **Personal settings › Messages › Mail accounts** (`/me/mail`) and **System settings › Messages › Mail** (`/settings/mail`), each replaceable by route name with `routeComponentOverrides`; `mail({ routes })` moves or hides the two navigation entries. `mail.oauthReturnUrl` now defaults to `/me/mail`. Team mail and Mail settings permissions are registered with the authorization plugin and can be granted on the role permission page, and every `/api/mail` route checks the same requirement its page declares. Applications extend the pages through `mailExtensionsToken`: `providerTypes`, `slots.messageAside`, `slots.composeToolbar`, `slots.workspaceActions`, `templateVariables` and `composer.onComplete`; the existing page props keep working. New `GET /api/mail/settings/overview`, member, account, result and time filters on `/settings/syncRuns` and `/settings/submissions`, which now page by `pageToken` instead of `page` so rows added or cleaned up between two pages neither repeat nor go missing, and retry and cancel of other members' runs and sends under `/settings`, offered only to a caller holding `manage`. Each `/api/mail` route declares the permission it checks as its `x-cli.action`, so the command line offers it only to callers holding that permission. `GET /api/mail/submissions?groupByBatch=true` now lists single and scheduled sends beside whole bulk sends, counting each as one entry. Finished sync runs and sends are deleted after `mail.logRetentionDays` (`MAIL_LOG_RETENTION_DAYS`, default 90, `0` keeps them), and a migration indexes both log tables by creation time. `/settings/submissions` no longer returns subjects, bodies or addresses, and failures on the settings logs no longer name the recipients of a partial delivery. Mail Example drops its five pages and extends Mail's pages instead, with a **Set up demo mailboxes** workspace action.

  **Permission upgrade, without a compatibility layer:** `page:mail.workspace/access` is unchanged. `page:mail.management/access` is replaced by `mail:mail.management/view` (read-only Team mail), plus `mail:mail.management/process` for marking read, starring and archiving in bulk. `page:mail.admin/access` is replaced by `settings:mail.admin/read` (read-only Mail settings), plus `settings:mail.admin/manage` for retrying and cancelling other members' syncs and sends. Former grants are not converted and no longer open any route: check the application's role seeds and any code that writes these grants directly, and grant the replacements.

- 1048669: The application templates' first-read instructions now state the permission rules generated applications broke: business-object IDs differ from table names, operations use short titles such as View and Create, a Create hides only its own scope slot and keeps its related-record scopes, and a duplicate business key answers 409 through a unique constraint.
- a6b9b74: Support opening personal settings in a dialog over the current page with client.personalSettings.openMode. Personal settings pages and their plugin routes can also be opened directly under /me.
- a6b9b74: Group personal settings into Account and Integrations, with a Preferences entry and palette icon under Account and personal API keys under Integrations.
- a6b9b74: Refresh plugin styles when registering a client plugin during development, keep parent links available on untitled detail pages, and preserve navigation state across settings redirects.
- 1048669: Saving a role keeps every scope it has on other objects' records while that object's View is off, so opening a seeded role and saving it, or only renaming it, no longer clears them; the editor shows the stored value read-only with "Needs X view" until an administrator turns that View on. The authorization guides explain how preset roles grant the View of the objects their operations read.
- 1048669: Match a page to its primary business object by ID unless the app explicitly maps the page. Document how to configure the three role editor tabs, translate action descriptions and scope titles, and verify scoped access.
- 1048669: Role permissions: applying new custom filter conditions to View sends actions with their own scope back to following View and says so, and a filter stored on an action that follows View is shown read-only.
- 1048669: Applying a View's stored custom filter again no longer resets other actions' own filters, and locked filters show their stored conditions and scope name.
- 1048669: The role editor shows each scope of an action with several data scopes on its own line and in full, wrapping long names instead of cutting them off. The business object list hides its group title when every object is in the same group, and public menus such as Home no longer show a "Visible to everyone" caption.
- 1048669: Saving a role without touching a menu keeps each of its pages' access as stored, so a menu where only some pages open no longer opens the rest; checking or unchecking the menu still opens or closes all of them. Hidden data scopes of an action the role already has are kept exactly, missing or empty values included, and only an action turned on now gets their initial value. The role editor shows a stored data scope wider than View, or one View does not list, as it is until an administrator changes View, and its three tabs wrap their names and counts on phones.
- 1048669: Keep template navigation tests compatible with application menu and account routes. Document how to assign existing users through User management, provision demo accounts, and configure lifecycle storage and test composition.
- a6b9b74: Use the available width on settings pages, manage role names, copies, and deletion from the role list while configuring permissions in the adjacent panel, hide empty permission tabs, align user totals with pagination, and list Database under System.
- a6b9b74: Ship the User management pages with `@nocobase/app-plugin-users`: registering `users()` now adds the user list at `/settings/users`, the New user dialog and the Edit user drawer to the Accounts and permissions category of System settings, with the same paths, route names, page access and behavior the templates had. The client entry exports `USERS_ROUTE_ID`, `USER_CREATE_ROUTE_ID` and `USER_EDIT_ROUTE_ID`, so an application can replace any one of these pages through `routeComponentOverrides` while the others stay the plugin's, and exports `UserForm` and `RoleSelection` for replacement pages. The templates no longer contain their own copy of these pages. An application created from an earlier template removes its `settingsUsers` route entry, or turns its customized copy into a route override, before updating; otherwise `/settings/users` is registered twice.
- e6f2e33: Use the standard list empty state for workflow definitions and executions, and explain how to manage workflows with an Agent in the project repository.
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [44395d2]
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
- Updated dependencies [acc1f0d]
- Updated dependencies [a6b9b74]
- Updated dependencies [0a61940]
- Updated dependencies [b430b2d]
- Updated dependencies [00f16da]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [aa05454]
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
- Updated dependencies [a9b9146]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
  - @nocobase/app-plugin-agents@2.0.0-beta.19
  - @nocobase/authorization@1.0.0-beta.17
  - @nocobase/app-plugin-api-keys@1.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-users@2.0.0-beta.22
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.21
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.22
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.20
  - @nocobase/app-plugin-distributed@0.1.0-beta.2
  - @nocobase/caching@1.0.0-beta.5
  - @nocobase/jobs@1.0.0-beta.7
  - @nocobase/queue@1.0.0-beta.12
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-concurrency@0.1.0-beta.4
  - @nocobase/app-plugin-file@1.0.0-beta.33
  - @nocobase/app-plugin-knowledge@0.1.0-beta.24
  - @nocobase/app-plugin-foundation@0.1.0-beta.21
  - @nocobase/app-plugin-notification@2.0.0-beta.10
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.7
  - @nocobase/lifecycle@0.1.0-beta.7
  - @nocobase/app-plugin-mail@1.0.0-beta.27
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.21
  - @nocobase/app-cli@1.0.0-beta.38
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.21
  - @nocobase/app-plugin-i18n@1.0.0-beta.24
  - @nocobase/app-plugin-scheduler@1.0.0-beta.26
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4

## 2.0.0-beta

## 1.0.0-beta.99

### Patch Changes

- Updated dependencies [51453de]
- Updated dependencies [2c66475]
- Updated dependencies [39f8245]
- Updated dependencies [188e419]
  - @nocobase/lifecycle@0.1.0-beta.6
  - @nocobase/app-plugin-agents@2.0.0-beta.18

## 1.0.0-beta.98

### Patch Changes

- 2f1338b: Pin direct NocoBase dependencies to the versions shipped with the application template. Existing applications can adopt these declarations during their normal template upgrade.
- a727ebe: Preinstall plugins with their Skills, unregister them while retaining the development dependency, and use plugin remove for a complete uninstall. Create apps from Professional and Enterprise template packages by alias. Default preinstalls Web Push and its Skill for opt-in registration. Default preinstalls SQLite, PostgreSQL, MySQL, SQL Server and Oracle as development dependencies. Source configuration promotes the selected driver. Configuration checks, migrations and builds report missing production driver declarations and how to fix them. The application upgrade Skill covers Community to Professional or Enterprise and Professional to Enterprise while preserving existing plugin registrations and database choices.
- Updated dependencies [848e4db]
- Updated dependencies [e830c36]
- Updated dependencies [a0e0c5b]
- Updated dependencies [b737800]
- Updated dependencies [858fcc4]
- Updated dependencies [a727ebe]
- Updated dependencies [18636df]
- Updated dependencies [a1cfe45]
- Updated dependencies [e90a91e]
- Updated dependencies [b83a645]
  - @nocobase/app-plugin-agents@2.0.0-beta.17
  - @nocobase/app-server@5.0.0-beta.8
  - @nocobase/app-plugin-knowledge@0.1.0-beta.23
  - @nocobase/db@1.0.0-beta.29
  - @nocobase/app-cli@1.0.0-beta.37
  - @nocobase/app-plugin-authentication@2.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.32
  - @nocobase/app-plugin-scheduler@1.0.0-beta.25

## 1.0.0-beta.97

### Patch Changes

- d3f0c92: Add the reusable workflow version selector and match its definition-header appearance to the category tag.
- Updated dependencies [761fb01]
- Updated dependencies [4967900]
- Updated dependencies [761fb01]
  - @nocobase/app-plugin-users@2.0.0-beta.21
  - @nocobase/app-plugin-agents@2.0.0-beta.16
  - @nocobase/app-plugin-knowledge@0.1.0-beta.22

## 1.0.0-beta.96

### Patch Changes

- b33e134: Upgrade Better Auth and its API key integration to 1.7.21 with aligned runtime dependencies. Keep password reset eligibility checks inside the active authentication transaction.
- 5fb0869: Run the generated application's test files in parallel, which makes `pnpm test` several times faster. Stop a form from announcing the end of its save after it has been removed from the page.
- dd0a34f: Use pnpm 11.11.0 for source and generated application builds. Its remote tarball integrity handling allows production installations of the official patched SheetJS distribution; applications using that distribution should update their packageManager pin before building with pnpm 11.
- Updated dependencies [b33e134]
- Updated dependencies [8db22e3]
- Updated dependencies [fb306c9]
- Updated dependencies [a1af7f0]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [44cb25f]
- Updated dependencies [e103671]
  - @nocobase/app-plugin-authentication@2.0.0-beta.22
  - @nocobase/app-plugin-api-keys@1.0.0-beta.23
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.6
  - @nocobase/app-plugin-agents@2.0.0-beta.13
  - @nocobase/app-plugin-mail@1.0.0-beta.25
  - @nocobase/app-cli@1.0.0-beta.35
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.20

## 1.0.0-beta.95

### Minor Changes

- a4191df: Put every table row's actions in one "⋮" menu. Both templates ship `RowActions` (`#components/row-actions`), which draws the same icon-only trigger on every row and page, keeps destructive actions last after a separator, renders nothing when the viewer has no action, and keeps menu clicks from reaching the row. The prepared Users and default access lists, the list and edit example and the customer contacts example use it; account actions such as Disable and Revoke sessions are no longer buttons on the row, and actions columns show no header text. The development Skill makes the menu the default for a single action, for every record state and for administration lists, shows an action outside it only when the user or a confirmed design asks for it, keeps the actions column unpinned, and the component checker reports actions columns that render buttons or links, show header text or pin the column. Existing applications receive `RowActions` and the updated pages through a template upgrade; synchronizing the Skill does not change pages that are already built.

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [788df3e]
- Updated dependencies [44bf26a]
- Updated dependencies [c74760f]
- Updated dependencies [74f1bf8]
- Updated dependencies [1952789]
- Updated dependencies [1724828]
- Updated dependencies [7884308]
- Updated dependencies [a6b6b7c]
- Updated dependencies [fcd59ee]
  - @nocobase/app-plugin-knowledge@0.1.0-beta.20
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-users@2.0.0-beta.20
  - @nocobase/app-plugin-agents@2.0.0-beta.12
  - @nocobase/app-plugin-api-keys@1.0.0-beta.22
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.21
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.19
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.20
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.20
  - @nocobase/app-plugin-foundation@0.1.0-beta.20
  - @nocobase/app-plugin-i18n@1.0.0-beta.23
  - @nocobase/app-plugin-mail@1.0.0-beta.24
  - @nocobase/app-plugin-notification@2.0.0-beta.9
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.5
  - @nocobase/app-plugin-scheduler@1.0.0-beta.25
  - @nocobase/app-cli@1.0.0-beta.34

## 1.0.0-beta.94

### Minor Changes

- 57912f1: Make phone layouts part of every application page from the first delivery: the application development Skill adds a phone experience guide (first screen, list cards, compact filters, one-row tabs, forms, overlays, touch and phone verification), replaces the old "the toolbar wraps and the table scrolls" acceptance rule, and updates its workflow, templates, examples and screenshot tool to match. The templates' `DataTable` gains `renderCard` to show rows as cards below 768px and a `DataTableSortMenu` for sorting without column headers; on phones it keeps the selection column's "Select all on this page" above the cards. `PageHeader` keeps a single action on the title's row and wraps several actions onto one row under a title that keeps at least 12rem, and `PageContainer` uses tighter spacing on phones, and `DataTableSortMenu` gains a `compact` icon form, so a list's search, filter and sort share one row above the first card. The Examples list examples and their published Skill copies now show phone cards, and the customer list demonstrates a phone filter sheet with the applied count. Overlay forms guard unsaved changes with a navigation guard, so Cancel, the close button, Escape and browser back all ask before discarding, and the list example shows how to render one set of filters inline and in the phone sheet without duplicate IDs. A confirmation, dialog or sheet opened inside another overlay now renders its own backdrop, so taps no longer reach the form below it. A record page's parent arrow now returns to the same list view, search, sort and page after its detail or edit URL is reloaded: the templates add `useAncestorSearch`, which takes only the list's declared keys (such as `TABLE_URL_KEYS`) from the current URL when no list visit is recorded, and `useListTabs().source` falls back the same way. `DataTableSortMenu` now requires `getColumnLabel`, so the phone sort menu never shows raw column ids, and `DataTable` accepts `sortableColumns` (passed on by spreading `useTableUrlState`), so headers and the sort menu offer only the sorts the URL accepts. `DataTable` and `ListFeedbackActions` accept `filtered`, so "Clear filters" stays beside a list's controls while filtered results show, not only when nothing matched, and the phone "Select all on this page" checkbox is named once instead of twice. `DataTable` now lays out a list's controls itself: pass the search box as `search`, each filter as a `DataTableFilter` in `filters` with `filterCount`, and `getColumnLabel`, and they share one row, with the filters inline from 768px up and, on phones, behind an icon "Filters" button that shows the applied count and opens a bottom sheet, next to an icon "Sort" menu. Phone cards show the row's actions column, through `renderCard`'s new `card.actions` or in the card's corner when a card does not place it, so a card always offers the row's menu (`actionsColumnId={null}` opts out). `RouteDialog` and `RouteDrawer` accept `dirty`: while a form is dirty, or once the user has typed in the overlay's form, closing, Cancel, Escape, browser back and links ask "Discard changes?" first (a saved draft does not switch the question off) and a reload gets the browser's warning, while the save's own navigation leaves without asking. On desktop each `DataTableFilter` sits in a compact slot of its own, so filters share the search row instead of taking a full row each; the new `DataTableSearch` is a search box with the magnifier inside that applies as typing pauses and on Enter, without a separate search button. `PageHeader` accepts an `eyebrow` shown from 640px up and clamps its description to two lines on phones, and `DataTable` accepts a `summary`, such as a result count, that ends the toolbar row on desktop and sits above the pagination on phones. `RouteDialog` and `RouteDrawer` now ask before discarding typed input on their own: once the user has typed in a `FeedbackForm` inside one, every way out asks first, whether or not the page passes `dirty` and whether or not it keeps a draft; `dirty` only adds changes no typing reports, an untouched form or a read-only drawer closes at once, and the save leaves without asking. `FeedbackForm` accepts `values` and `savedValues` (React Hook Form's `getValues` and the stored record), so an enclosing route overlay asks before discarding whenever they differ, including a restored draft and a Select, date, relation or upload field that fires no input event, and not once the values are changed back. The overlays also protect a plain `<form>` inside them, comparing its fields and Select-like widgets with how they were before the user first touched them, and the application development Skill's component checker now rejects a plain create or edit form, a `FeedbackForm` without `values` and `savedValues`, and a `dirty` derived from a draft or storage, with no exception marker allowed. A navigation guard now receives how the navigation started (`push`, `replace`, or `pop` for browser back and forward), so a route overlay lets only a plain form's own save through and keeps asking on browser back and before a reload after a save that failed or was rejected. `RouteChildPage` now asks the same question as the route overlays before its back button, breadcrumbs, links and browser back while a form inside has unsaved input, and warns before a reload; the shared logic lives in the new `discard-guard` component. The component checker now also rejects a `FeedbackForm` without `values` and `savedValues` in a route overlay or `RouteChildPage` whose state is kept in `useState`, and an `OwnDiscardQuestion` in a file whose own navigation guard does not read an unsaved state, such as one that only blocks while a save runs, since a kept draft never replaces the discard question; the Examples batch-change dialog now compares its new value with the blank one. The checker credits a form only with the discard question of its own component, a component rendering it or a hook it calls, and judges a guard by its code, never by its comments or strings, reading a guard passed as `controller.guard` through the object its own component holds. After a save fails with a server error or a lost response, the Examples forms no longer lock the person in while the outcome is unknown: Cancel stays enabled, every way out asks before discarding the input, and discarding leaves, while the operation key stays for the same retry; the Skill states that only a save in flight blocks leaving.

### Patch Changes

- Updated dependencies [ff549a1]
- Updated dependencies [ff549a1]
- Updated dependencies [7d9c0a4]
- Updated dependencies [d88875e]
- Updated dependencies [efa464a]
- Updated dependencies [ad2e33e]
- Updated dependencies [7e97024]
- Updated dependencies [57912f1]
- Updated dependencies [e1f584e]
  - @nocobase/app-plugin-agents@2.0.0-beta.11
  - @nocobase/app-server@5.0.0-beta.4
  - @nocobase/app-plugin-file@1.0.0-beta.31
  - @nocobase/app-plugin-users@2.0.0-beta.19
  - @nocobase/app-plugin-knowledge@0.1.0-beta.19
  - @nocobase/db@1.0.0-beta.28
  - @nocobase/app-plugin-notification@2.0.0-beta.8
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.4

## 1.0.0-beta.93

### Minor Changes

- 79b40cd: Add `announceDataChange` and `scopes` for `useListData` so a confirmed create, edit or delete updates every list, detail, card and count that reads the same data the next time it is visible. The Examples Projects page adds search, name sorting, a total card and detail deletion as the runnable reference, and the development and upgrade Skills document the contract.
- 03fac04: Make the notification template page readable for administrators. Template details open in a drawer with an address of their own (`/settings/notifications/templates/:templateId`; older `?template=` links redirect), the filters form a compact toolbar showing display names, cards are grouped by category and open on click, and the copy avoids technical wording. Template registrations accept translation keys (`{ ns, key, defaultValue }`) for every administrator-facing field, translatable channel, channel type and source names, and a `localeMode` field; `combined` marks a message that carries every language, so the preview offers no language choice. Otherwise the preview starts in the interface language and lists language names. `NotificationTemplateView` text fields are now `string | { ns, key, defaultValue }`. The Users invitation and the notification example registrations are translated and the invitation declares `localeMode: 'combined'`.

### Patch Changes

- dd90924: Add an SVG favicon that turns white when the browser or system uses a dark theme, so the tab icon stays visible on dark tab bars. Browsers without SVG favicon support keep using `favicon.ico`.
- Updated dependencies [a2dc459]
- Updated dependencies [2d18eb2]
- Updated dependencies [03fac04]
- Updated dependencies [6a51d28]
- Updated dependencies [ac6c1eb]
- Updated dependencies [3642d82]
- Updated dependencies [d4d7b07]
  - @nocobase/app-plugin-agents@2.0.0-beta.9
  - @nocobase/db@1.0.0-beta.27
  - @nocobase/app-server@5.0.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.33
  - @nocobase/app-plugin-notification@2.0.0-beta.7
  - @nocobase/app-plugin-users@2.0.0-beta.18

## 1.0.0-beta.92

### Patch Changes

- 8be5180: Move Features and extensions to `/settings/capabilities`. Require a grantable page permission for Features and extensions, protect direct detail links, and expose its access control under system configuration permissions.
- 8be5180: Use compact default-connection badges and vertically aligned labels in the database explorer connection selector.
- 8be5180: Show the Database Explorer in System settings again, and make browsing it easier: the table list and fields scroll on their own with the table name and column headings kept in view, the table list is a single Tab stop navigated with the arrow keys, narrow screens show compact fields with a pinned way back to the tables, switching tables keeps a placeholder instead of an empty panel, relation fields no longer show an unknown nullability, unrelated inspection notes are hidden, and long names wrap at word boundaries.
- f5b066d: Use sentence case for the Database explorer page title and navigation labels.
- 3e87619: App Foundation's `foundation.scanOnStart` setting (`FOUNDATION_SCAN_ON_START`, factory `defineFoundationConfig()` from `@nocobase/app-plugin-foundation/config`) turns off the background scan an application submits at start; it defaults to `true`. With it off, opening the page, Refresh and Count records still start a scan. `createTestAppConfig()` in `@nocobase/app-testing` sets `foundation: { scanOnStart: false }` for every test application, so tests no longer spend seconds of CPU on the scan or wait for it when the application closes; pass `config: { foundation: { scanOnStart: true } }` to keep it. Both templates register the `foundation` section.
- 8be5180: Keep homepage capability descriptions visible while hiding catalog links from users without access to Features and extensions.
- 8be5180: Reduce mobile page padding consistently across application templates and plugin pages while preserving tablet and desktop spacing.
- 8be5180: Separate System settings from business navigation with consistent sidebar group spacing on desktop and mobile.
- Updated dependencies [8be5180]
- Updated dependencies [8be5180]
- Updated dependencies [3e87619]
- Updated dependencies [8be5180]
  - @nocobase/app-plugin-foundation@0.1.0-beta.19
  - @nocobase/app-plugin-agents@2.0.0-beta.8
  - @nocobase/app-plugin-mail@1.0.0-beta.23

## 1.0.0-beta.91

### Patch Changes

- ae35635: Allow generated application catalog checks to pass with additional plugins that use generic introductions.
- Updated dependencies [368299b]
  - @nocobase/app-plugin-foundation@0.1.0-beta.18

## 1.0.0-beta.90

### Patch Changes

- c522d01: Describe authentication through separate password sign-in, registration, recovery and device approval entries, using application configuration and recovery availability instead of treating a login page as proof of every capability. Provide focused Agent guidance for each authentication setup task.
- c522d01: Clarify authorization management interface availability separately from assigned permissions and existing rules. Provide dedicated Agent guidance for business permission support, role configuration, user assignments, default access, sharing and restriction rules.
- 5cf3515: Show only the brand loading mark before the client starts, so a non-English application no longer flashes "Loading application…" in English. Screen readers perceive it as a progress bar named after the brand, announced in their own language, until the localized loading appears. Existing applications can apply the same change to their own `index.html`.
- c522d01: Present Features and extensions in System settings with consistent capability details showing their purpose, current configuration and management entries, and expandable Agent requests for adding or improving features. Combine language capabilities into one entry and distinguish personal and application API key management interfaces.
- c522d01: Add a capability guide at `/capabilities` listing the application's core modules and dependent plugins, including examples. Browse a numbered catalog with type and keyword filters, then open consistent details explaining each capability's purpose, current configuration, and how to add or improve it with an Agent. The home page links to the same catalog, while the protected runtime foundation page retains its URL and access.
- c522d01: Add a concurrency configuration overview with explicit unavailable runtime values and focused Agent guidance for shared coordination, independent services and default service selection. Clarify that concurrency control does not replace idempotency.
- c522d01: Restore database connection summaries and expandable effective configuration in Features and extensions, with a structured Agent request form and separate guidance for adding connections and adjusting their default, schema management, connection settings and naming rules.
- c522d01: Clarify the Database Explorer interface and its application-wide access permission. Provide focused Agent guidance for adding the read-only browser and configuring access without implying per-connection or field-level restrictions.
- f24a673: The UI component checker now reports native and shadcn `Input` date and date-time inputs with date picker advice, and the application development Skill documents how to compose and reuse an application-owned `DatePicker`. The Examples work calendar picks holiday dates from that `DatePicker` instead of the browser's native calendar, and both templates ship its Clear label.
- 7508a76: Move the password-reset mailer reference from auth.email.mailer to auth.passwordReset.mailer. Update existing references directly; the old field is no longer accepted. Keep private inline SMTP/Resend settings, existing environment mappings, callbacks and default sender selection.
- c522d01: Introduce a file configuration guide separating Drive storage from file collections, with explicit unavailable inventory values and Agent guidance for configuring disks and File Repository collections.
- c522d01: Provide the feature configuration detail pages directly from the Foundation plugin so applications can reuse them without template-owned pages or locale resources. Discover application routes and permissions through public runtime APIs and remove duplicate template implementations.
- c522d01: Present the capability catalog as Features and extensions in System settings, replacing the App usage entry while preserving the protected runtime page. Use the header breadcrumb to return from an entry without losing catalog filters.
- 7d970d6: Group application realtime broker selection and implementation options under realtime.broker, preserving the local default and service-level settings. Reject legacy adapter/redis paths with migration guidance, and validate explicitly configured brokers without filling missing adapters from template defaults. Redis deployments must upgrade the host and matching commercial plugin together and migrate code defaults, YAML, environment mappings and configuration scripts; rollback must restore matching configuration.
- efdc78b: Remove the Database Explorer card from System settings while preserving its protected route and feature-detail links.
- bb1dff2: **Breaking configuration migration:** Concurrency, Jobs and Queue now declare named configurations under `backends`, with `default` selecting a name in that map. Move all direct entries into `backends` in both YAML and application-owned configuration factories. Legacy, unknown and mixed top-level fields are rejected even when unused; Queue no longer ignores `connections`, `worker`, `jobs` or invalid defaults with a Memory fallback. Preserve existing adapter names, connections, namespaces, persistence paths and business resource names; no Redis data migration is required.
- c522d01: Add a permission-aware Database Explorer to System settings for browsing database connections, tables, and fields.
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [f37a169]
- Updated dependencies [bf9857b]
- Updated dependencies [8c9cdae]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [7508a76]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [c522d01]
- Updated dependencies [fb4659d]
- Updated dependencies [c635b6c]
- Updated dependencies [6fbf389]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [f37a169]
- Updated dependencies [3eff32d]
- Updated dependencies [764fc1b]
- Updated dependencies [10aabd6]
- Updated dependencies [faa534f]
- Updated dependencies [4649c90]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-foundation@0.1.0-beta.17
  - @nocobase/app-plugin-agents@2.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/app-plugin-authorization@1.0.0-beta.37
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/realtime@1.0.0-beta.2
  - @nocobase/jobs@1.0.0-beta.6
  - @nocobase/queue@1.0.0-beta.11
  - @nocobase/app-plugin-concurrency@0.1.0-beta.3
  - @nocobase/app-plugin-knowledge@0.1.0-beta.18
  - @nocobase/app-plugin-mail@1.0.0-beta.22
  - @nocobase/app-plugin-notification@2.0.0-beta.6
  - @nocobase/app-plugin-scheduler@1.0.0-beta.24
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.20
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.18
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.19
  - @nocobase/app-plugin-file@1.0.0-beta.30
  - @nocobase/app-plugin-i18n@1.0.0-beta.22
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.3
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.19
  - @nocobase/app-plugin-users@2.0.0-beta.17
  - @nocobase/i18n@2.0.0-beta.2

## 1.0.0-beta.89

### Patch Changes

- ca21461: Provide authorized parent navigation on desktop and mobile, and standardize detail and edit page generation with source-list state and safe direct-entry fallbacks.
- 7c25f88: Bind plugin peers to the shared client runtime version at release time and keep generated application session and draft-protection tests aligned with permission rechecks.
- 7c25f88: Preinstall task progress in both application templates with its translations, show an unknown amount of progress as a faint full-width bar instead of a segment that reads as a fraction done, synchronize the published customer contacts Skill example with its source, and document the standard recipe for a new business list page.
- 7c25f88: Show long operations honestly: uploads show a delayed indeterminate wait with a long-wait note, real cancel and retry, and abort when the page closes; background jobs and exports show real progress or an indeterminate bar instead of an invented 0%, keep failures recoverable, say they continue after leaving the page and show where the result is.
- 7c25f88: Keep upload and task waits accessible: the File example upload button keeps an accessible name while uploading, loading statuses in the Jobs and Realtime examples are announced from outside their busy regions with a long-wait note, and each uploading file in the file upload field uses one display timer pair with its summary announced outside the busy drop zone.
- 7c25f88: Preserve unsaved forms during permission rechecks by blocking departures and invalidating pending closes until authorization settles. Conceal disconnected confirmation portals and keep Projects rich-text editor effects safe when hidden content reconnects.
- 3d28bff: Remove default page Refresh actions from shared application guidance and examples while preserving write updates, contextual read retries, and live progress updates.
- 7c25f88: Keep inactive background lists silent on direct child-route visits and start loading feedback only when their query resumes.
- 4d30aa6: Reduce template test setup and teardown by reusing application fixtures while keeping client identities and business test data isolated.

  Synchronize the runnable procurement and onboarding Skill examples with the optimized template test fixtures.

- 7c25f88: Let child page, dialog and drawer routes declare their presentation so the application opens that container before the page module, its authorization check and its data arrive, keeps waits, denials and a module-only retry inside it, and leaves undeclared routes and route component overrides on their own containers.
- 4676817: Align dialog footer link and native button actions consistently, allow long labels to wrap, and document source reconciliation for existing applications.
- 7c25f88: Share the route container contexts through `@nocobase/app-client/route-containers` so plugin dialogs, drawers and child pages open in the container the application shows while they load, keep a hosted child page's layout classes, and declare presentations for the remaining Examples and plugin overlays.
- 7c25f88: Announce each list wait once and per query: a retry after a refresh failure on the Roles page is no longer announced twice, a search or page that replaces a pending one restarts its own loading delay instead of inheriting an earlier long-wait note, first-load and next-page statuses sit outside their busy regions, and the Repository example CRM list uses the shared loading, refresh and retry feedback.
- 7c25f88: Keep loaded route component identities stable across permission rechecks so hosted plugin forms retain their drafts, while loader replacements and explicit retries still take effect.
- 7c25f88: Give tables, lists, summary cards and pickers the shared pending timing: list loading and retry appear only after the display delay, same-query refreshes keep rows with one delayed refresh indicator, a new query keeps the table's geometry without showing previous rows or totals, a picker no longer shows a previous search's options as matches, and the long-wait hint on pending buttons no longer blocks the controls it covers.
- 7c25f88: Add shared delayed loading feedback and stable pending buttons, preserve submission protection in user forms, and document source migration for applications and Registry consumers.
- Updated dependencies [215795d]
- Updated dependencies [7c25f88]
- Updated dependencies [1d28bde]
- Updated dependencies [d43fc18]
- Updated dependencies [7c25f88]
- Updated dependencies [9601146]
- Updated dependencies [1f98579]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/app-plugin-users@2.0.0-beta.16
  - @nocobase/app-plugin-agents@2.0.0-beta.6
  - @nocobase/app-plugin-foundation@0.1.0-beta.16
  - @nocobase/realtime@1.0.0-beta.1

## 1.0.0-beta.88

### Minor Changes

- 9998ac4: Organize application administration as one System settings sidebar entry that opens a home page of cards grouped by category, with URL-backed tabs inside a module. Route navigation accepts an optional `description` that the settings home shows on each card, and App Foundation declares one. Existing settings URLs, route ids and authorization stay unchanged; updating dependencies alone keeps an existing application's navigation, so reconcile the application-owned navigation transform, routing, settings pages and locales with the `nocobase-app-upgrade` Skill's System settings navigation guide.

### Patch Changes

- 550dd55: Update the brand slogan to “AI + NocoBase” and “Build reliable business systems” in both languages, on the sidebar footer (including collapsed tooltips and accessible labels) and the sign-in brand panel.

  Remove the template name from the Default sidebar footer, including its collapsed tooltip and accessible label, while retaining the version.

- 78bdca8: Sign in new accounts by default in application templates, warn about ambiguous registration configurations, and expose request acceptance for neutral unsigned-in feedback.
- 3681eb0: Provide a permission-protected, read-only notification template directory with synthetic previews that reuse business send renderers, plus application integration and source upgrade guidance.
- 9998ac4: Preserve unsaved page state during permission rechecks, keep leave protection active and conceal page overlays while access is pending, and keep settings navigation tests working after an application is renamed.
- Updated dependencies [bfddb40]
- Updated dependencies [c627337]
- Updated dependencies [49daa11]
- Updated dependencies [78bdca8]
- Updated dependencies [3681eb0]
- Updated dependencies [7fe7292]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-plugin-agents@2.0.0-beta.4
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.36
  - @nocobase/app-plugin-notification@2.0.0-beta.5
  - @nocobase/app-plugin-users@2.0.0-beta.15
  - @nocobase/app-plugin-foundation@0.1.0-beta.14
  - @nocobase/app-server@5.0.0-beta.1
  - @nocobase/app-plugin-i18n@1.0.0-beta.21

## 1.0.0-beta.87

### Patch Changes

- 6cc8acf: Show the last two non-whitespace characters of CJK names in default text avatars, with a shared avatar initials utility that preserves existing Latin and email fallback rules.
- 242a683: Center images in the default template's file preview.
- c36beac: Move theme settings into the account menu in both application templates, preserving color modes, theme presets, and saved preferences.
- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- 4411984: Configure named application mailers once for password reset, user invitations and email notifications. App-server validates `mailers`, adds explicit environment mappings and a private startup snapshot, and registers a `MailSenderFactory` from which Authentication, Users and each email notification channel create their own exclusive sender and close it after stopping their own work, so closing one never affects another. Legacy inline senders, channel selection and standalone Auth, Provider factories and hand-composed hosts keep working without new arguments. New applications can send reset and invitation emails without installing Notification. Restart after changing email configuration; configuration reload does not hot-switch active senders.
- Updated dependencies [6cc8acf]
- Updated dependencies [1f0b3ba]
- Updated dependencies [5934070]
- Updated dependencies [4411984]
- Updated dependencies [9933a9a]
- Updated dependencies [be17408]
- Updated dependencies [1e018f1]
- Updated dependencies [99de914]
- Updated dependencies [cf23bfe]
- Updated dependencies [139e754]
- Updated dependencies [4411984]
  - @nocobase/app-plugin-mail@1.0.0-beta.21
  - @nocobase/app-plugin-agents@2.0.0-beta.3
  - @nocobase/caching@1.0.0-beta.4
  - @nocobase/app-plugin-users@2.0.0-beta.14
  - @nocobase/app-plugin-authentication@2.0.0-beta.18
  - @nocobase/app-plugin-knowledge@0.1.0-beta.17
  - @nocobase/app-plugin-foundation@0.1.0-beta.13
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-api-keys@1.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.35
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.19
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.17
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.18
  - @nocobase/app-plugin-concurrency@0.1.0-beta.2
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.19
  - @nocobase/app-plugin-file@1.0.0-beta.29
  - @nocobase/app-plugin-i18n@1.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.4
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.2
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.18
  - @nocobase/app-plugin-scheduler@1.0.0-beta.23

## 1.0.0-beta.86

### Patch Changes

- 5e32117: Provide business concurrency interfaces with shared errors and application-owned native Mutex instances. Support unbounded ordinary acquisition, native single and bounded attempts, acquisition-only cancellation, optional renewable lease durations accepted and ignored by local Mutex, no-argument Executors, strict named configuration and public managed-instance extension tools. Keep business results independent of automatic cleanup failures and actively release confirmed occupancy during application-owned shutdown.

  Expose managed-instance contracts and tools through the single Server entry, with the built-in Mutex implementation organized under its own internal directory.

  Keep local Lock and Executor ownership until explicit release, actual runner settlement or instance shutdown. Managed lease tools do not own TTL timers or renewal; preserve public duration validation and native bounded acquisition. Separate confirmed Lease registration from per-request acquisition observation, track in-flight completions in the owning instance, and keep Mutex adaptation private without changing business APIs.

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [83f28b1]
- Updated dependencies [88d35b8]
- Updated dependencies [5e32117]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [d04061e]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [36f61d0]
- Updated dependencies [cf23bfe]
- Updated dependencies [88d35b8]
- Updated dependencies [b29a336]
  - @nocobase/authorization@1.0.0-beta.16
  - @nocobase/app-plugin-authorization@1.0.0-beta.34
  - @nocobase/app-plugin-agents@2.0.0-beta.1
  - @nocobase/concurrency@0.1.0-beta.1
  - @nocobase/app-plugin-concurrency@0.1.0-beta.1
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.31
  - @nocobase/app-plugin-api-keys@1.0.0-beta.20
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.18
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.16
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.17
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.18
  - @nocobase/app-plugin-file@1.0.0-beta.28
  - @nocobase/app-plugin-foundation@0.1.0-beta.11
  - @nocobase/app-plugin-i18n@1.0.0-beta.19
  - @nocobase/app-plugin-knowledge@0.1.0-beta.16
  - @nocobase/app-plugin-mail@1.0.0-beta.19
  - @nocobase/app-plugin-notification@2.0.0-beta.3
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.17
  - @nocobase/app-plugin-scheduler@1.0.0-beta.22
  - @nocobase/app-plugin-users@2.0.0-beta.12
  - @nocobase/realtime@1.0.0-beta.0

## 1.0.0-beta.85

### Patch Changes

- a833c27: Align permission data ranges across actions and groups, with consistent label widths, condition controls below selectors, and a single-column layout on narrow screens.
- d3f0c92: Present concise, theme-aware list feedback for loading, empty data, unmatched filters, denied access and request failures, preserve prior results after failed refreshes, and include target-guidance discovery, source reconciliation and verified completion in the existing version-selected template upgrade workflow.
- d3f0c92: Show each built-in list state with a matching icon and one concise line, keep recovery actions in existing controls, retain prior data after refresh failures, and show loading instead of previous-query results while a new query is pending.
- d3f0c92: Keep the create action in the page header when a list is empty instead of duplicating it in the empty state.
- e4ff32a: Rename the unpublished Mutex adapter to @nocobase/app-plugin-concurrency and add its application-owned service token, Provider, strict named configuration and pure configuration factory. Default and Examples explicitly register the plugin and its in-process Mutex configuration. Install the compatible concurrency core and host peers; the default remains process-local and does not coordinate multiple instances. Server APIs, including deliberate low-level Mutex construction, are exported from /server; configuration uses /config. No library-style package-root export, private implementation subpath, app-server concurrency subpath or old-package alias is provided.
- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

- b6934ad: Add an independent SMTP or Resend sender for password recovery with private environment configuration, bounded execution and legacy channel compatibility.
- 5ce4a7c: Move the Redis/BullMQ Queue backend to the Server-only commercial `@nocobase/app-plugin-queue-redis` plugin. Applications using Redis Queue must install and explicitly register that plugin and retain the same Redis target, namespace and logical queue names. Memory remains built in and both templates now declare only Memory. Common configuration is always validated; an unselected Redis declaration no longer requires its implementation, but selecting Redis without it fails explicitly without falling back to Memory. Backend implementations register through the new public runtime contract before host setup. Remove `QueueService.registerBackend()` and OSS Redis identity exports; migrate factories and identity imports to the commercial plugin. Jobs and recurring schedules are unchanged. Coordinate release order: publish the additive OSS API, then the compatible commercial plugin, before shipping this removal. Rollback requires a compatible OSS/plugin/application composition set, not uninstalling the plugin alone.
- d3f0c92: Remove the generic Page access description from both templates while keeping role permissions unchanged.
- b6934ad: Expose notification email configuration helpers from `@nocobase/app-plugin-notification-providers/config` and mailer contracts and validation from `@nocobase/mailer/config`, without loading sending runtimes. Preserve notification validation, optional private environment mappings and application overrides. Migrate application templates and configuration examples to the new import. Freeze and deprecate the published `@nocobase/app-server/mailer` API while retaining existing behavior for applications that still depend on it.
- f7c8fc9: Prevent user list loading indicators from appearing behind edit drawers or flashing during fast refreshes after closing them.
- e6af70d: Remove unused route-override and source-extension entry files from application templates. Document explicit opt-in route overrides and preserve existing application customizations during template upgrades.
- 82f9c1d: BREAKING: Agents 2 removes legacy vector collections, their SQLite/pgvector stores, workers and public types. Migrate consumers before upgrading; active `agents.vectors` settings now fail startup, while `{ store: false }` remains an inert compatibility setting for the 2.x line. Model services, Embedding, usage recording and Knowledge's independent indexing remain available. Historical migrations and existing data are retained. See `@nocobase/app-plugin-agents/docs/vectors-migration.md` for API/configuration migration, backups and rollback. Republish direct consumers against the new Agents major version.
- d3f0c92: Keep table headers and existing controls visible while list feedback appears in the table body, and retain same-query rows alongside refresh-failure messages.
- Updated dependencies [b6934ad]
- Updated dependencies [c571810]
- Updated dependencies [b2c0dfd]
- Updated dependencies [311f6e1]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [7ab80a0]
- Updated dependencies [57ecc34]
- Updated dependencies [4c89e3c]
- Updated dependencies [e4ff32a]
- Updated dependencies [a0b4568]
- Updated dependencies [483ac67]
- Updated dependencies [12b1f64]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [182d2d2]
- Updated dependencies [b6934ad]
- Updated dependencies [b2eed36]
- Updated dependencies [82f9c1d]
- Updated dependencies [8f3e54d]
- Updated dependencies [171f7fb]
- Updated dependencies [54a4215]
- Updated dependencies [91b7602]
- Updated dependencies [eff2cb2]
  - @nocobase/app-plugin-authentication@2.0.0-beta.16
  - @nocobase/app-plugin-agents@2.0.0-beta.0
  - @nocobase/concurrency@0.0.2-beta.0
  - @nocobase/app-plugin-concurrency@0.1.0-beta.0
  - @nocobase/jobs@1.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/lifecycle@0.1.0-beta.4
  - @nocobase/app-plugin-scheduler@1.0.0-beta.21
  - @nocobase/app-plugin-knowledge@0.1.0-beta.15
  - @nocobase/app-plugin-mail@1.0.0-beta.18
  - @nocobase/app-plugin-notification@2.0.0-beta.2
  - @nocobase/db@1.0.0-beta.24
  - @nocobase/queue@1.0.0-beta.10
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.16
  - @nocobase/app-plugin-foundation@0.1.0-beta.10

## 1.0.0-beta.84

### Minor Changes

- e3d9a52: Prevent overlapping form submissions with a shared submission controller and preserve operation identifiers across uncertain retries. Standard Repository writes can commit operation receipts atomically with business data and replay successful results for 24 hours after checking current access.

  New application templates require operation identifiers and install receipt storage and bounded cleanup. Existing applications must reconcile the provider, migration and copied form sources, migrate their callers, and then enable strict mode; updating dependencies alone does not activate protection. Custom actions must explicitly join the receipt transaction and provide current authorization and result visibility checks. Cross-connection and unadapted external side effects are outside this guarantee.

### Patch Changes

- 07b14c0: `pnpm build --tar` also packs the application's `Dockerfile` and `Dockerfile.dockerignore` when it has them, so a server builds the image from the release archive alone with `docker build --build-arg DIST=prebuilt .` in the extracted directory, without the sources or a registry.
- 451bf75: Locate editable validation errors in form layout order, preserve input on failed submissions, and provide accessible field feedback with a source reconciliation guide for existing applications.

  Show validation reasons beside their fields or groups without a top summary, preserve automatic error focus, and retain safe form messages for unmapped failures or unavailable focus targets.

- 809ec42: Use standard top tabs, compact checkbox groups, menu routes and global grant-status filtering in the role permission editor while preserving independent scope drafts and save behavior.
- d90afc4: Place the file preview download button beside the filename instead of at the right edge of the dialog.
- 4beef1b: Allow App-local plugins for code reuse and modular organization without requiring publication, and fix the plugin Skill's CLI testing example when using published npm dependencies.
- 2b26601: Recover invalid list pages after deletions while preserving filters and ordering, isolate stale reads, and document source upgrades for customized applications.
- abeba35: Keep list sorting, page size and source tabs consistent when returning from details, reset invalid browsing state safely, and document source reconciliation for customized applications.
- 94b6e75: Keep workflow node configuration controls icon-only with accessible labels and hover hints, preserving space for node titles and clarifying workflow UI guidance.
- Updated dependencies [07b14c0]
- Updated dependencies [22748f7]
- Updated dependencies [5782713]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [cc0b521]
  - @nocobase/app-cli@1.0.0-beta.30
  - @nocobase/app-plugin-agents@1.0.0-beta.28
  - @nocobase/app-plugin-knowledge@0.1.0-beta.14
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/app-plugin-users@2.0.0-beta.11
  - @nocobase/app-plugin-authorization@1.0.0-beta.33
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.17
  - @nocobase/db@1.0.0-beta.23

## 1.0.0-beta.83

### Patch Changes

- df09e63: Ship plugin development guidance with the App's installed Skills, reserve its existing name for @nocobase/app-skills, and guide upgrades through verifying the project replacement before retiring old global installations. Update application and plugin entry points to use the version-matched project Skill.

  Synchronize project Skills as real copies, exclude dependencies installed inside executable examples, and preserve the targets of older project links during migration.

- Updated dependencies [82aa791]
- Updated dependencies [df09e63]
  - @nocobase/app-cli@1.0.0-beta.29

## 1.0.0-beta.82

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- 7770b46: Support internal workspace packages while keeping the application at the project root. Generate workspace package patterns, build dependencies before client compilation, watch reachable internal sources, and document independent package checks and deployment exports.
- 7770b46: Provide a runnable internal workspace package example with declaration watching, clarify the single-application layout, and fail package checks when an internal package lacks its check script. Keep the public development listener available during server restarts so shared-source HMR requests can wait for the replacement backend.
- 54af55a: Preserve visited parent list searches and pagination when returning through breadcrumbs or the default back link, resolve role editor return links against their parent route, and document source upgrades for existing applications.
- Updated dependencies [05f800a]
- Updated dependencies [7770b46]
- Updated dependencies [7770b46]
  - @nocobase/app-plugin-agents@1.0.0-beta.27
  - @nocobase/app-plugin-api-keys@1.0.0-beta.19
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.16
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.15
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.16
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.17
  - @nocobase/app-plugin-file@1.0.0-beta.27
  - @nocobase/app-plugin-foundation@0.1.0-beta.9
  - @nocobase/app-plugin-knowledge@0.1.0-beta.13
  - @nocobase/app-plugin-notification@2.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.28

## 1.0.0-beta.81

### Patch Changes

- 25e7bd3: Make Member a visible, editable creation default and honor explicitly empty role lists. Initialize new person accounts transactionally across existing creation paths. Preserve existing Member grants and users through a new transactional seed before removing the global assignment, without restoring later role removals. Keep protected administrators and authenticated account basics unchanged.

  Stop old account writers and upgrade Authentication, Authorization, and Users together before applying database tasks and reopening traffic. Existing applications must also merge the updated template user pages and translations; plugin upgrades do not replace application-owned source. Restore a database backup with matching old packages if rollback is required.

- Updated dependencies [25e7bd3]
  - @nocobase/app-plugin-authentication@2.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.32
  - @nocobase/app-plugin-users@2.0.0-beta.10

## 1.0.0-beta.80

### Patch Changes

- 0c34e7e: Organize application tests by client, server, database, CLI and project source domains, with separate jsdom and Node Vitest projects. Keep browser tests in Playwright, run Node suites sequentially, use real application fixtures in home, inbox, sidebar permission and layout tests, and update the bundled testing guidance and commands.

  Replace mocked authentication, permission hooks and article/numeric API clients in existing template tests with real application, cookie and database fixtures. Verify actual session revocation, persisted permission changes, successful retries and saved article contents. Keep deliberate network failures and delayed responses at the transport boundary.

- Updated dependencies [9de4995]
  - @nocobase/app-plugin-foundation@0.1.0-beta.7

## 1.0.0-beta.79

### Patch Changes

- 2e5823a: Add shared dialog and standalone Knowledge indexing settings with type-owned forms, on-demand Embedding catalogs, per-instance drafts and zero-configuration guidance. Move the pgvector generation table prefix into deployment configuration and prevent browser options from overriding it. Add a permission-protected Examples settings page and synchronize deployment examples in both templates. Separate index enablement into a dedicated switch, retain rendered forms and drafts across toggles, show document progress with hover-only failure counts, and place rebuild controls in the footer. Display the selected instance type beside its selector. Keep settings fields, progress and footer vertically stacked in both standalone and dialog layouts. Remove duplicate standalone back navigation and scope labels. Make indexing entry placement application-owned: add a generic title-action slot and remove built-in page/back navigation from the reusable settings components. Add an Examples Knowledge indexing menu immediately below Knowledge.

  Explain the sqlite-vec and pgvector vector database options in two setup cards, followed by concrete configuration-file, restart and enablement steps. Provide a separate localized Agent prompt that checks available types, waits for the user’s choice and confirms configuration changes and paid operations.

- 2e5823a: Register Knowledge indexing configuration and both vector database types in the application templates, document their deployment settings, and guide application development through the supported configuration contract.
- Updated dependencies [2e5823a]
- Updated dependencies [b51bc80]
- Updated dependencies [b51bc80]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [b51bc80]
- Updated dependencies [b51bc80]
- Updated dependencies [354db9b]
- Updated dependencies [3eb340c]
- Updated dependencies [671e1b3]
- Updated dependencies [e5d61bd]
- Updated dependencies [7fbcda4]
- Updated dependencies [7fbcda4]
  - @nocobase/app-plugin-agents@1.0.0-beta.25
  - @nocobase/app-plugin-knowledge@0.1.0-beta.12
  - @nocobase/app-plugin-foundation@0.1.0-beta.6

## 1.0.0-beta.78

### Patch Changes

- 58531da: Require HTTP-compatible UUID and clipboard helpers in browser source while preserving Node APIs. Use the shared helpers for mail composition, demo links, example records, template copy actions and workflow request identifiers.
- Updated dependencies [c69d6e5]
- Updated dependencies [5edb056]
- Updated dependencies [58531da]
- Updated dependencies [58531da]
- Updated dependencies [7f36872]
  - @nocobase/app-plugin-foundation@0.1.0-beta.4
  - @nocobase/app-plugin-mail@1.0.0-beta.17
  - @nocobase/app-plugin-agents@1.0.0-beta.23
  - @nocobase/app-plugin-scheduler@1.0.0-beta.20
  - @nocobase/jobs@0.1.0-beta.4

## 1.0.0-beta.77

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

- Updated dependencies [c94a01c]
- Updated dependencies [0c5c4ff]
- Updated dependencies [5b72947]
- Updated dependencies [6e3d66e]
- Updated dependencies [6e3d66e]
- Updated dependencies [ffe5494]
- Updated dependencies [5875cb9]
  - @nocobase/app-plugin-agents@1.0.0-beta.19
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-cli@1.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.31

## 1.0.0-beta.76

### Patch Changes

- d3d4c5d: Preserve standard settings list position across details and edits, display localized role names, and support scoped member configuration with a safe return destination. Keep unsupported workflow ordering static and document the shared navigation contract without changing stored permissions or business configuration.

  Provide contextual setup readiness components and a live required-role membership adapter in both templates, with typed unavailable states and safe configuration links. Guide builders to connect feature-specific initialization checks to authorized business services without startup scans, automatic grants or fabricated relationship defaults.

  Explain empty user and role lists when creation is unavailable, report the specific completed account action, and distinguish invalid requests and generic data conflicts from retryable failures without changing permissions or discarding input.

  Simplify user management to one edit drawer for basic information and roles, with underlined names as the edit entry and inline account controls, a searchable role picker, one atomic Save and shared leave guards. Preserve legacy URLs and resolve return paths from the actual route mount so remapped settings pages retain their list context.

  Allow user profile fields and submitted role scopes to be updated in one transaction, requiring each affected action independently and preserving omitted scopes and legacy profile-only callers.

  Keep localized pagination summaries on one line with content-sized widths and wrap complete control groups at narrow widths, preventing Chinese labels from splitting under desktop table layouts.

  Use quiet, consistent outlined account-action buttons and semantic green enabled/gray disabled status badges in user management, keeping existing action confirmations and authorization.

  Standardize clickable record fields through RecordLink: foreground text at rest, an underline on hover, and visible keyboard focus. Reuse it for user, role, data-scope and example workflow record links while preserving native navigation and list query context.

- f8f64ad: Use the notification channel `type` discriminator in application configuration examples and explain its compatibility with `provider` in application development guidance.
- f8f64ad: Remove the Notification TestAdapter protocol, built-in form descriptors, generic test-send routes and permission, and test client methods. Channel classes now implement only their delivery lifecycle. Existing send/sendTransient contracts, retries, logs, and inbox records remain unchanged.

  Applications should remove test buttons and test API clients, then verify delivery through their business flows or a server-side send() call. Log pages must read provider identities from recorded deliveries rather than test target metadata. Update the notification Skill and example guidance to match, and republish consumers against the new notification package line.

  Explicitly include Node.js types in both application templates' client typechecks, whose shared contracts reference server package sources in the workspace, so compilation no longer depends on the removed notification test imports to load those types.

- f152ed4: Give workflow definition diagrams two thirds of the desktop layout and parameter forms one third while retaining stacked cards on smaller screens.
- f152ed4: Use compact process cards, filled type-colored icons for ordinary steps, outcome pills and auxiliary transition capsules in workflow examples, preserve history replay and complete graph fitting, and synchronize the optional process presentation into both application templates.
- Updated dependencies [5d49614]
- Updated dependencies [d3d4c5d]
- Updated dependencies [4c23514]
- Updated dependencies [f2712b9]
- Updated dependencies [fb3b3c5]
- Updated dependencies [f8f64ad]
- Updated dependencies [f8f64ad]
- Updated dependencies [f8f64ad]
  - @nocobase/app-plugin-agents@1.0.0-beta.18
  - @nocobase/app-plugin-users@2.0.0-beta.9
  - @nocobase/app-plugin-foundation@0.1.0-beta.1
  - @nocobase/app-plugin-notification-providers@1.0.0-beta.15
  - @nocobase/app-plugin-notification-in-app@2.0.0-beta.0
  - @nocobase/app-plugin-notification@2.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.2

## 1.0.0-beta.75

### Patch Changes

- 62da032: Install and register App Foundation in the default template so unrestricted administrators can inspect an empty application immediately. Provide a localized settings group that merges into application-owned settings as business administration is added, while retaining the protected /foundation route and server authorization.
- 62da032: Preserve application module capability associations in a validated deployment artifact generated by the Foundation CLI build hook, without shipping business source code. Register the hook in the default template. Read all permission configuration pages before reporting totals, and synchronize the generated UI Registry catalog.
- 62da032: Keep role list titles free of hover underlines, matching the shared Registry component while preserving navigation and keyboard focus.
- 62da032: Update the generated role page tests to verify the standard table while retaining role ordering, search filtering, and edit-link query checks.
- 62da032: Use the shared DataTable for role administration, matching User management with localized column headers, sortable names and identifiers, standard pagination and keyboard-accessible edit links without hover underlines. Keep the installed template components aligned with the UI Registry source.
- a420dde: Include the Knowledge base plugin as an application template dependency without enabling it by default.
- 62da032: Guide application builders to assign business roles to explicit users and keep assignments visible and editable in administration. Require an explicit request and management controls before introducing a global default role. Ship an isolated application initialization test that rejects unexpected wildcard role assignments and hidden business grants in the inherited member role.
- Updated dependencies [62da032]
- Updated dependencies [b805e54]
- Updated dependencies [b805e54]
- Updated dependencies [62da032]
- Updated dependencies [8b30952]
- Updated dependencies [301d309]
- Updated dependencies [62da032]
- Updated dependencies [1fcc7a8]
- Updated dependencies [4f0d96e]
- Updated dependencies [4f0d96e]
- Updated dependencies [4f0d96e]
- Updated dependencies [4f0d96e]
- Updated dependencies [b805e54]
- Updated dependencies [0b5a9c1]
- Updated dependencies [799c227]
  - @nocobase/app-plugin-foundation@0.1.0-beta.0
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/app-plugin-agents@1.0.0-beta.17
  - @nocobase/app-cli@1.0.0-beta.26
  - @nocobase/app-plugin-users@2.0.0-beta.8

## 1.0.0-beta.74

### Patch Changes

- 06e53be: Clarify that default data scopes combine with role-granted scopes for users who already hold the operation permission, while restriction rules still constrain final access. Preserve all existing authorization configuration.
- 06e53be: Present roles as compact content rows with consistent body-sized names, aligned identifiers and small state labels. Preinstall the shared RoleList Registry source in both templates and document source reconciliation for existing applications.

  Tighten the permission workspace with regular-weight action labels, narrower category navigation and aligned compact action rows. Avoid repeating the selected category heading in normal browsing while retaining category headings for filtered results and accessible section names. Keep multiple data ranges independently configurable in an expandable area without rewriting existing grants. Synchronize the Registry and both templates, including localized labels and source-upgrade guidance.

  Use neutral foreground text and consistent hover underlines for user and role names, retain the shared keyboard focus treatment, and document the record-link convention.

- 06e53be: Add a protected default data scope administration entry, rule list and controlled editor to the system settings contribution. Synchronize the Registry and both templates, preserve existing selections and filter parameters, and keep unknown catalog configuration read-only without reseeding or changing role grants.
- 06e53be: Resolve default data scope filter field labels through explicit translation keys so generated applications pass locale coverage checks without changing existing rule configuration.
- 06e53be: Clarify role permission categories, group account actions for individual review, omit bulk-selection controls and authorization counts, expose registered action descriptions, and place Agent administration under system tools. Show labelled selections for multiple data ranges and correctly describe an empty scope as granting no additional record access while preserving default, sharing and restriction rules. Synchronize the Registry and both templates without changing permission identifiers or existing grants.
- 06e53be: Present the existing role and default-data-scope administration pages as two tabs behind one Permission management sidebar entry while preserving their routes, authorization requirements and stored configuration. Document the source upgrade without adding new rule editors.
- 06e53be: Remove repeated decorative icons from role list rows and align names with identifiers on narrow screens, preserving status labels and keyboard navigation.

  Use neutral name links and the same muted row-hover background as the user list. Underline the role name whenever its row is hovered, while keeping only the name as the edit link.

  Keep hover underlines visible for truncated role names, including Chinese labels.

- b7a3083: Keep installed client plugins in custom scopes on the same application contexts and service tokens as template page tests. Update both application templates' page examples to use real application hooks, permissions and notifications through `@nocobase/app-testing`.

  Align application and generated-plugin testing guidance with the shared fixtures, including Node integration tests, database dialect selection, temporary CLI storage and fixture ownership.

- Updated dependencies [1952789]
- Updated dependencies [06e53be]
- Updated dependencies [a0ec885]
  - @nocobase/app-plugin-agents@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.15
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.14
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.15
  - @nocobase/app-plugin-file@1.0.0-beta.26
  - @nocobase/app-plugin-i18n@1.0.0-beta.18
  - @nocobase/app-plugin-mail@1.0.0-beta.16
  - @nocobase/app-plugin-notification@1.0.0-beta.29
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.27
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.14
  - @nocobase/app-plugin-scheduler@1.0.0-beta.19
  - @nocobase/app-plugin-users@2.0.0-beta.7
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.15

## 1.0.0-beta.73

### Patch Changes

- baf80fe: Transform all published plugin client entry points with AppClient in generated-application tests, preserving shared service tokens during real application startup as well as Router and application contexts in component tests. Keep server modules outside this transformation boundary.
- 0f5d73f: Include the Agents plugin as a runtime dependency in the default application template.
- baf80fe: Export validated SDK UI message contracts for OnlineAgent integration and align application SDK dependencies with the matching React client.
- baf80fe: Keep committed chat messages, execution occupancy, paginated history and command results consistent across views. Confirm uncertain submissions into canonical history without resending or reconnecting, and guard delayed actions and Undo callbacks for the authenticated provider lifetime.

  Keep published client test fixtures, navigation guards and language providers in the same Router and application contexts as application pages, and exercise translation model selection through its keyboard interaction.

- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [c1ab9d4]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
- Updated dependencies [baf80fe]
  - @nocobase/app-plugin-agents@1.0.0-beta.15
  - @nocobase/lifecycle@0.1.0-beta.3

## 1.0.0-beta.72

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Ship a dedicated versioned Realtime integration Skill and references for authorization, snapshot recovery, distributed delivery, polling decisions and business verification. Include it in both application templates' direct dependencies so Skills synchronization discovers it, and document optional Redis configuration in both templates.

  Use one refresh scheduler for the Realtime business examples' initial, manual and event reads. Retry transient snapshot failures without another event, preserve trailing reads and provide low-frequency reconciliation. Forward capability-lab read failures to the shared retry policy.

- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-cli@1.0.0-beta.25
  - @nocobase/app-plugin-api-keys@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.11
  - @nocobase/app-plugin-authorization@1.0.0-beta.29
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.14
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.13
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.14
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.16
  - @nocobase/app-plugin-file@1.0.0-beta.25
  - @nocobase/app-plugin-i18n@1.0.0-beta.17
  - @nocobase/app-plugin-mail@1.0.0-beta.15
  - @nocobase/app-plugin-notification@1.0.0-beta.28
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.26
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.13
  - @nocobase/app-plugin-scheduler@1.0.0-beta.18
  - @nocobase/app-plugin-users@2.0.0-beta.6
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/realtime@0.1.0-beta.3
  - @nocobase/i18n@2.0.0-beta.0

## 1.0.0-beta.71

### Patch Changes

- 6fffa85: Improve permission workspace alignment and responsive density, clarify Chinese data scope labels, and preserve existing policies and unrecognized scope configurations during editing. Deduplicate inherited page permissions by resource identity so one grant is displayed and counted once.
- Updated dependencies [22717d7]
  - @nocobase/app-server@2.0.0-beta.9

## 1.0.0-beta.70

### Patch Changes

- 44bc7a7: Require localized page-permission labels, including routes without navigation or breadcrumbs. Preserve authorization identities and grants, provide a localized fallback for missing titles, and add template checks and application-development guidance to prevent technical route IDs from appearing as permission names.
- 44bc7a7: Preinstall the standard React Flow process components and management layouts without enabling unused settings. Improve themed node hierarchy and configuration controls, and keep the default lifecycle view readable at a minimum initial zoom of 70%. Add authorized configuration entries for native state and outgoing-transition parameter bindings, using a chooser for multiple targets. Clarify UI Registry discovery, upgrade reconciliation and process acceptance requirements. Preserve workflow table links and keyboard focus across refreshes and sorting changes, and document node entries to authoritative organization and role settings.
- Updated dependencies [00b85da]
  - @nocobase/app-cli@1.0.0-beta.24

## 1.0.0-beta.69

### Patch Changes

- eb4b081: Refine the shared permission editor with a single category count, consistent headings across all categories, explicit mixed-state bulk selection and semantic action alignment on wide layouts. Preserve every permission and action-local scope, including special actions and filtered or protected grants, and keep narrow or unclassified catalogs wrapping naturally. Carry the same interaction through the UI registry and both application templates.
- 571347f: Use theme-aware medium control heights and tighter heading and field spacing on the login page so the form stays comfortable while respecting compact theme density.
- eb4b081: Expose invitation, deletion and password reset permissions in the templates' user permission category. Save and revoke these native user actions independently while preserving existing grants, with English and Chinese labels.
- 525ace4: Declare the workspace packages the tests read as devDependencies instead of reaching into their directories, and add a test to each application template that checks `config.example.yml` still has what `nocobase config init` relies on.
- 695bb8f: Remove Agent Annotations from the default application's development setup, including its Vite integration, theme extension, and dedicated dependency.
- cb83d7a: `RouteDialog` and `RouteDrawer` now look like the application's other dialogs: they compose the dialog primitive's `DialogHeader`, `DialogTitle`, `DialogDescription` and `DialogFooter` inside the padding, spacing and close-button position of `DialogContent`, so the header no longer has a rule under it, the footer is the dialog footer (stacking its buttons on narrow screens), and a change to the dialog primitive or its theme rules reaches route overlays too. The frontend Skill's overlay guidance describes the new look and the template dialog's current padding and default width.
- 284ba32: Isolate desktop sidebar preferences by application while preserving layout and cross-tab synchronization. New scoped preferences default to expanded, and the unused shared sidebar cookie is no longer written. Existing generated applications must regenerate or manually synchronize their template changes to receive this fix.
- c0b7537: Prepare the signed-in realtime identity before mounting template pages to avoid repeated loading after login. Expose session preparation and retry state, and show a retryable connection error with sign-out when initialization times out. Keep runtime permission invalidation and session isolation.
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

- Updated dependencies [98b3862]
- Updated dependencies [525ace4]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [00c5970]
- Updated dependencies [0037dd2]
- Updated dependencies [c0b7537]
- Updated dependencies [eb4b081]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/app-cli@1.0.0-beta.23
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/db-sqlite@0.1.0-beta.6
  - @nocobase/app-plugin-file@1.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.10
  - @nocobase/app-plugin-users@2.0.0-beta.5
  - @nocobase/app-plugin-authorization@1.0.0-beta.28
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/app-plugin-api-keys@1.0.0-beta.17
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.25

## 1.0.0-beta.68

### Patch Changes

- 43d7d1f: Add unified workflow management to the Examples application, including all lifecycle and office workflow definitions, paginated execution records, node parameter editing, and diagram history replay with current and visited paths highlighted. Consolidate lifecycle and office navigation under one Workflow entry with flat Business workflows and Workflow management sections. Expose the existing example services and reusable lifecycle diagram components for application composition.
- 9e99702: Add a lightweight SMTP/Resend mailer and host email service using the existing notification channel configuration. Built-in notification email Providers delegate to the shared transport implementation while retaining their registration and submission-result contracts. Email diagnostics now use fixed messages that cannot expose provider bodies or credentials.

  Add explicitly enabled automatic password recovery through the host mailer, with bounded background submission, account-independent rate limiting, account-state checks. Existing custom senders remain available when no password reset switch is declared; explicit disablement or disabling password sign-in closes all reset endpoints. Only automatic recovery defaults to revoking existing sessions, and explicit session configuration wins.

  Register the host mailer in both templates and Studio, add bilingual reset success and retry feedback, and show opt-in recovery in Studio's example configuration. Operators must explicitly enable recovery and configure an enabled SMTP/Resend channel in their deployment; existing deployments are not modified.

  Automatic credential links require an explicitly configured public origin (`app.publicOrigin` / `APP_PUBLIC_ORIGIN`), or a direct Better Auth consumer's restricted host configuration, so a client-controlled Host cannot choose the reset-link destination. Custom sender configuration remains compatible.

  Reject malformed SMTP authentication settings when validating email channel availability.

  Keep default SMTP password and Resend API key environment mappings optional and secret in deployment manifests. Applications may explicitly require selected credentials, while enabled email channels still validate their configuration.

  Space recovery links on reset error pages in both templates and Studio, allowing them to wrap on narrow screens.

  Request-logging middleware remains unchanged. Default email links first reach a token-bearing API path, which request path/message logs may record. Default output sanitizes token query values in Referer strings, while raw/custom outputs may still retain them; deployment and request-log protection need separate follow-up before exposing this flow.

- ecaf517: Refine authentication pages with a cohesive dark palette, quieter form controls, and a simplified brand panel while preserving the application-wide theme.
- ca0adee: Quieten the default interface: every border takes one faint line, the sidebar's own rules and the Appearance options included, and a new `--hover` grey marks hovered rows, buttons and cards, table headers, and the navigation's hovered entries; the current entry keeps its faint primary tint, with its words and icon in the primary color. Inputs, buttons, links, tabs, checkboxes, switches and radios share one light focus ring. Cards and overlays are framed by the general border, and overlays sit on a faint, blurred backdrop. The compact preset uses `--spacing` 0.225rem and `--radius` 0.5rem. Page titles are `text-2xl`. A badge has a small size, `data-size='sm'` (`size='sm'` on `StatusBadge`), for one beside a title or on a dense card. Line tabs run full width from the left over a 2px underline. Table rows take the `--hover` grey and keep the primitive's padding. Scrollbars are thin and appear only while a region scrolls or the pointer nears its edge. Whatever can be clicked shows the pointer cursor.

  The navigation renders a top-level group with no page of its own as a labelled section with its entries always visible (`sections` on `NavigationMenu`), and its rows are a little roomier than the sidebar primitive's in a sidebar 64 spacing units wide. An entry can show a count, such as unread items, passed by the App layout in `NavigationMenu`'s `badges` keyed by route name: a number on a round ground, or work under way in the primary color behind a pulsing dot, hidden at zero, "99+" above 99, in the entry's accessible name and tooltip, and a dot on the icon when the sidebar is collapsed. Home cards lift on hover, and the inbox list and its tabs are restyled. The Appearance popover's color modes and presets are centered again: their hidden radios no longer take a place in the row. The sidebar footer's tagline and the descriptions under the sign-in, registration and password pages' titles and the sign-in page's brand panel drop their full stops in Chinese.

  Examples now carries everything Default has in its shell: the brand loading mark, dialog, confirmation, alert, toast, badge and table styles, `AlertDialog`, `StatusBadge` and the branded startup screen. Its example pages put the small badge on cards and beside words, keep the default one in table columns and page headers, and no longer size badges with their own utilities.

- Updated dependencies [9e99702]
- Updated dependencies [43d7d1f]
  - @nocobase/app-server@2.0.0-beta.6
  - @nocobase/app-plugin-authentication@2.0.0-beta.8
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.12
  - @nocobase/lifecycle@0.1.0-beta.2

## 1.0.0-beta.67

### Patch Changes

- e6dd56e: Slim `AGENTS.md` to an index of always-on rules, at most 32 KB, and move template-specific guidance into a committed `.agents/rules/` directory that ships with the template and is linked from that index. Framework-wide guidance is linked from the synchronized `nocobase-app-development` Skill instead of being copied. `CLAUDE.md` now only imports `AGENTS.md`. `.gitignore`, `.npmignore` and `.prettierignore` ignore `.agents/*` except `.agents/rules/`, and `tests/logic/agents-md.test.ts` enforces the size limit and the links. Existing applications that upgrade should change a `/.agents/` line in their `.gitignore` to `/.agents/*` followed by `!/.agents/rules/`.
- Updated dependencies [e6dd56e]
- Updated dependencies [f675e8d]
  - @nocobase/app-cli@1.0.0-beta.21
  - @nocobase/app-plugin-mail@1.0.0-beta.13

## 1.0.0-beta.66

### Patch Changes

- 9f02fe3: Route requests to upgrade NocoBase or its core version to the application upgrade Skill, since users rarely refer to the template they generated the application from.
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
- Updated dependencies [2a54505]
  - @nocobase/app-plugin-mail@1.0.0-beta.12
  - @nocobase/app-server@2.0.0-beta.5

## 1.0.0-beta.65

### Patch Changes

- 9e84d15: Exclude `database/*/migrations/` and `database/*/seeds/` from Prettier in generated applications, so formatting never changes the checksum an installation recorded for an applied migration or seed.

## 1.0.0-beta.64

### Patch Changes

- d54dd59: Show actionable origin errors with the browser address and the app.publicOrigin setting in config.yml. Use localized authentication errors for sign-out in both templates while preserving the session on failure.
- Updated dependencies [d54dd59]
- Updated dependencies [d54dd59]
- Updated dependencies [693e43d]
  - @nocobase/app-plugin-authentication@2.0.0-beta.7
  - @nocobase/app-cli@1.0.0-beta.20
  - @nocobase/app-plugin-api-keys@1.0.0-beta.16
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.13
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.12
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.13
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.14
  - @nocobase/app-plugin-i18n@1.0.0-beta.16

## 1.0.0-beta.63

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-cli@1.0.0-beta.19
  - @nocobase/app-plugin-api-keys@1.0.0-beta.15
  - @nocobase/app-plugin-authentication@2.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.27
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.12
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.11
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.12
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.13
  - @nocobase/app-plugin-file@1.0.0-beta.23
  - @nocobase/app-plugin-i18n@1.0.0-beta.15
  - @nocobase/app-plugin-mail@1.0.0-beta.11
  - @nocobase/app-plugin-notification@1.0.0-beta.27
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.24
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.11
  - @nocobase/app-plugin-scheduler@1.0.0-beta.17
  - @nocobase/app-plugin-users@2.0.0-beta.4
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.13
  - @nocobase/caching@0.1.0-beta.3
  - @nocobase/config@0.1.0-beta.3
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/db-sqlite@0.1.0-beta.5
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/jobs@0.1.0-beta.3
  - @nocobase/lifecycle@0.1.0-beta.1
  - @nocobase/queue@0.1.0-beta.9
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/snowflake@1.0.0-beta.4

## 1.0.0-beta.62

### Patch Changes

- 251d19e: Report password reset availability from the authentication server, hide unavailable self-service recovery, and let authorized Studio members reset another member's password.
- a827a63: Clarify application access URLs for agents: use the Hono server entry in full-stack development, verify the actual port and base path, and use the local Vite entry only in remote-backend proxy mode.
- 6515f8d: Align the homepage's built-in capability cards with the documentation's Capabilities chapter: add Data sources and Workflows, order the cards like the documentation's sidebar, keep at most three prompts per card, remove the Template printing card, and update the Mail prompts to reuse the built-in Mail plugin and configure a mail provider.
- Updated dependencies [251d19e]
- Updated dependencies [ca0bfe2]
  - @nocobase/app-plugin-authentication@2.0.0-beta.5
  - @nocobase/app-plugin-users@2.0.0-beta.3
  - @nocobase/app-plugin-notification@1.0.0-beta.26

## 1.0.0-beta.61

### Patch Changes

- e99e1a6: New applications depend on `@nocobase/lifecycle` by default, so plugins that declare it as a peer dependency resolve in production deployments.
- 42c5cbc: Include the Mail plugin in the default application template with client and server registration and an empty mailbox provider configuration.
- d515c68: Let nested navigation icons inherit the menu item's text color so idle, hovered and selected icons follow the same state as their labels instead of always using the brand accent.
- Updated dependencies [17a183c]
- Updated dependencies [13620d9]
- Updated dependencies [459c33f]
  - @nocobase/app-cli@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.4

## 1.0.0-beta.60

### Minor Changes

- 7cdb5ba: The default template's homepage now explains that the application is developed by describing requirements to a coding agent, with a sample request to copy, and lists the built-in capabilities (authentication, permissions, scheduled tasks, notifications, mail, files, template printing, languages and themes) as cards. Each card opens a dialog with ready-made prompts that can be edited and copied; edits are not saved once the dialog closes.

  Both templates now keep their own copy in `client/locales/system/`, which `client/locales/en-US.ts` and `zh-CN.ts` spread before the application's groups, so a template upgrade can replace the system copy without touching the application's. An application that extends a shared group such as `navigation` spreads the system group first. To upgrade an existing application, take the template's `client/locales/system/` and reduce each application locale file to the spread followed by the groups the application added; the `nocobase-app-upgrade` Skill describes the steps, and the frontend references of `nocobase-app-development` describe the new layout.

## 1.0.0-beta.59

### Minor Changes

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

- 98e79a5: Remove the Workflow plugin from the repository

  `@nocobase/app-plugin-workflow` was already disabled in every template; it is now deleted and will not be released again. Record lifecycles built with `@nocobase/lifecycle` take its place for business processes, and the Workflow pages of the documentation now describe them.

  Breaking for the Default and Examples templates: they no longer depend on `@nocobase/app-plugin-workflow` and drop `server/config/workflow.ts`, the `workflows` directory in `files`, and the TypeScript and ESLint settings for workflow packages. The Examples template also drops its flow examples: its `workflows` directory, the quotation review task API under `/api/quotationReviewTasks`, the waiting-task pages under `/workflow/waiting-tasks`, and the two schedules that ran the analytics report and the scheduled test flow. A new migration, `202610100001_drop_review_tasks_and_daily_reports`, drops the `quotationReviewTasks` and `exampleDailyReports` tables nothing uses any more. Workflow rows an existing database already holds stay where they are, since no remaining plugin owns them. An application that still uses the plugin keeps its dependency on the last published version, whose peer ranges will stop accepting the runtime as it moves on.

  The scheduler no longer describes a `workflow` target or ships labels for it; every schedule points at a target the application or a plugin registers with `registerTarget()`, and an unlabelled target type or reason is shown as it is. The application development, deployment and upgrade Skills no longer route approvals to the plugin, describe its wait node, its Artifacts after a production build or its pages, and their examples use other plugins. The command help of `@nocobase/app-cli`, the i18n Skill, and the plugin scaffold's guidance use other plugins as examples too.

### Patch Changes

- eea95a7: Establish NocoBase blue as the default theme in both density presets, with coordinated dark-mode colors, semantic status badges, comfortable navigation, and consistent interactive states.

  Unify startup, page and inline loading around an accessible NocoBase mark and orbit animation with reduced-motion support.

  Polish authentication, dialogs, route overlays, alerts and toasts; use shadcn controls for appearance, mobile settings navigation and inbox actions. Add a localized default homepage introducing application capabilities and getting started.

- eea95a7: Use the official NocoBase logomark geometry for branded loading and decorative watermarks.
- eea95a7: Keep branded dialog dimensions and spacing as overridable component defaults instead of global CSS rules, preserving application-owned dialog and confirmation layouts during upgrades.
- c796cb9: Remove the AI employee packages from the repository

  `@nocobase/app-plugin-ai-employee`, `@nocobase/ai-employee` and `@nocobase/app-plugin-ai-employee-example` were already deprecated and no template installed them; they are now deleted and will not be released again. The Default and Examples templates drop `@nocobase/ai-employee-avatars`, which only the plugin's avatars used.

  Generated plugins' `AGENTS.md` and the copies shipped with existing plugins no longer list `@nocobase/ai-employee` among the identity-sensitive packages. The HTTP API references in the application development Skill use other plugins for their examples, and the upgrade Skill tells an application that still depends on the removed packages to review their usage before removing them, because the runtime will move past what their peer ranges accept.

  `pnpm build` no longer copies `ai/skills` into `dist/ai/skills`. The AI employee plugin was the only reader of that directory; an application that keeps Skills there for another purpose has to copy them itself, for example from a build hook.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [eea95a7]
  - @nocobase/app-cli@1.0.0-beta.17
  - @nocobase/app-plugin-api-keys@1.0.0-beta.14
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.11
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.10
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.11
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.12
  - @nocobase/app-plugin-users@2.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.3
  - @nocobase/app-plugin-authorization@1.0.0-beta.26
  - @nocobase/app-plugin-notification@1.0.0-beta.25
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.23
  - @nocobase/app-plugin-scheduler@1.0.0-beta.16
  - @nocobase/app-plugin-file@1.0.0-beta.22
  - @nocobase/app-plugin-i18n@1.0.0-beta.14
  - @nocobase/i18n@1.0.0-beta.6

## 1.0.0-beta.58

### Minor Changes

- d86a77c: Deprecate `@nocobase/app-plugin-ai-employee` and stop installing it in the application templates

  The plugin is deprecated and no longer developed; its README says so. Default and Examples no longer depend on `@nocobase/app-plugin-ai-employee` or `@nocobase/ai-employee`, register the plugin in `client/plugins.ts`, `server/plugins.ts` and `cli/plugins.ts`, or ship `server/config/ai.ts` and the commented `ai` section of `config.example.yml`. Examples also drops its AI employee demonstration: the global AI entry around `AppLayout`, the `nocobase-ai` and `nocobase-ai-employee-example-tasks-page` extensions, the **AI employee tasks** homepage link, and `@nocobase/app-plugin-ai-employee-example`.

  The application development Skill no longer recommends the plugin or documents its `ai-employee` commands, and the upgrade Skill describes what removing it involves.

  An existing application keeps the plugin unless it removes it. An upgrade that follows the template asks first: an application that configured an LLM service or has AI employees, conversations or an `ai/` directory keeps the plugin, its registrations and its configuration, and the plugin's current release keeps working there. Removing it unregisters the plugin but leaves its tables and data in the database.

### Patch Changes

- 1408643: Disable the Workflow plugin by default while retaining its dependency, configuration, and example sources for explicit opt-in use. Remove inactive workflow example entry points and register their schedules only when the plugin is enabled.
- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.
- 1408643: Keep the shared Vitest configuration aligned across application templates while temporarily excluding Workflow-specific tests. Preserve the test sources for re-enabling them later.
- Updated dependencies [487921c]
- Updated dependencies [1408643]
- Updated dependencies [a6758ec]
  - @nocobase/app-server@2.0.0-beta.2
  - @nocobase/app-plugin-scheduler@1.0.0-beta.15
  - @nocobase/app-cli@1.0.0-beta.15
  - @nocobase/app-plugin-file@1.0.0-beta.21

## 1.0.0-beta.57

### Patch Changes

- bb8484b: Support CDN_BASE_URL for frontend asset URLs in application and Docker source builds. Add resolveAssetUrl for shipped static files, migrate template logos, and document its distinction from runtime application URLs.
- dc91aab: Use package-local `#` subpath imports in registry recipes, examples and application templates. Configure the same prefixes in `components.json` and `package.json#imports`, and remove build-tool aliases for these paths. Generated plugins resolve development sources locally and published imports from `dist/client`.

  Existing applications and plugins should merge the new `imports` mappings and shadcn prefixes before installing the updated registry recipes. Directory entry points need an explicit mapping to their index file. Existing customized copies remain application-owned and are not overwritten.

- Updated dependencies [bb8484b]
- Updated dependencies [dc91aab]
  - @nocobase/app-plugin-authentication@2.0.0-beta.2
  - @nocobase/app-plugin-file@1.0.0-beta.20
  - @nocobase/app-plugin-notification@1.0.0-beta.24
  - @nocobase/app-plugin-ai-employee@3.0.0-beta.1

## 1.0.0-beta.56

### Minor Changes

- bc1e83f: Command-line sign-in through the browser with Better Auth's official device authorization (RFC 8628). The templates enable `deviceAuthorization()` and `bearer()` in `server/config/auth.ts`, accepting the client id `nocobase-cli`, register `deviceAuthorizationClient()` in `client/config/auth.ts`, create the `deviceCode` table in a new migration (`202610060001_create_device_code`), and add a signed-in `/device` page built from the new `device-approval` UI Library block, preinstalled in `client/extensions/nocobase-device-approval/`. An existing application adopts it by copying those pieces and running `pnpm nocobase db apply`.

  The authentication plugin places an app-local `verificationUri` such as `/device` below the application's public base path, documents a `bearerAuth` security scheme beside `cookieAuth` when `bearer()` is enabled, and documents `/api/auth/device/code` and `/api/auth/device/token` as callable without a credential. A guest page now sends a signed-in visitor to its `redirect` search parameter when it names a path in the application, and to `/` otherwise. The Skill gains a reference on enabling any official Better Auth plugin, including the migration its tables need.

  The API keys plugin refuses an API key on the device approval endpoints (`/api/auth/device`, `/device/approve`, `/device/deny`) with `API_KEY_SESSION_FORBIDDEN`: approving issues a session, which takes a sign-in.

- 37c8d20: Describe every environment variable an application reads, and write the description into the build. An environment mapping now carries optional metadata — `description`, `secret`, `required`, `generate` (`secret`, `secretKeys` or `password`) and `firstStartOnly` — given as the second argument of `envString`, `envInteger` and `envBoolean` (the third of `envStrings`), and the helpers record the value's `type`. `@nocobase/config` also exports `isSecretPath`, which tells a secret path by its last word. Metadata changes nothing about how a variable is read.

  `AppConfig.environmentVariableMappings()` in `@nocobase/app-server` returns each variable's full mapping with its absolute path, `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', … } }`; `sectionEnvironmentVariables()` still returns the paths alone. `@nocobase/app-server/config` adds `buildVariablesManifest`, `requiredOf`, `isExamplePlaceholder` and `KNOWN_EXAMPLE_PLACEHOLDERS`: a variable is required unless the code defaults or `config.example.yml` give its path a real value — `admin123` and `replace-with-a-unique-secret` count as none — it can be generated, or `required: false` says so. `@nocobase/app-server/database` adds `connectionEnvironment(connection, prefix = 'DB')`, which maps `<prefix>_DIALECT`, `_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD`, `_SSL` and `_FILENAME` onto a connection, and `defineAppDatabaseConfig` takes a second argument, `{ env, validate }`, to declare them. `AppIdentityConfig` gains `sampleData`. `SECRETS_KEYS`, `API_BODY_LIMIT` and `API_TIMEOUT` carry their metadata, and `AUTH_SECRET` from `@nocobase/app-plugin-authentication` is a secret a deployment may generate.

  `@nocobase/app-plugin-users` exports `defineUsersConfig` and `USERS_ENVIRONMENT` from `@nocobase/app-plugin-users/server/config`, mapping `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` onto `users.initialAdmin`, read only on the first start; `UsersConfig` declares `initialAdmin`.

  `@nocobase/app-cli` adds `pnpm nocobase config variables [--out <file>]`, which prints the manifest — every variable with its path, description, whether it is a secret, required, generated or read only on the first start — and `pnpm build` writes it to `dist/variables.json` before generating the server package; a failure fails the build. `config env` marks each variable as a secret or required, and its `--json` entries gain `secret` and `required`.

  The templates declare `DB_*` for the main connection in `server/config/database.ts`, `INITIAL_ADMIN_*` in `server/config/users.ts` (new in Default and Examples; Hub switches to `defineUsersConfig`), `APP_SAMPLE_DATA` for `app.sampleData`, and a description on every variable they map. `config.example.yml` no longer shows `${NAME}`, which was never expanded. Nothing changes for an application that sets none of the new variables: `users.initialAdmin` keeps its example values and `config init` is unchanged. To adopt this in an existing application, copy `server/config/database.ts`, `server/config/users.ts` (and its entry in `server/config/index.ts`), `app.ts` and the `env` declarations of the other section files from the new template version.

- bc1e83f: The application header shows the current page's breadcrumb after the sidebar toggle, in place of the "AI application workspace" (Hub: "Hub console") tagline, whose `shell.workspace` (Hub: `navigation.console`) locale key is removed. `Breadcrumbs` is now rendered by `AppLayout` and `SettingsLayout` rather than placed by pages: it shows the route trail — routes declaring `breadcrumb`, and menu pages by their `navigation.title` — leaves out pages the viewer may not open, or shows the whole trail a page declares with `usePageBreadcrumb` from `@nocobase/app-client`. On a phone only the last level shows, and a medium screen folds the middle levels into a menu. The templates gain the shadcn `breadcrumb` primitive. The examples' child pages no longer render their own trail. The application development Skill describes the header trail and when a page still needs `BackButton`.

  An existing application adopts this by merging the template's `client/components/breadcrumbs.tsx`, `client/components/ui/breadcrumb.tsx`, `client/layouts/app-layout.tsx` and `client/layouts/settings-layout.tsx`, and removing `<Breadcrumbs />` from its pages.

- bc1e83f: Remove the Dev tools surface: the header's "Component examples" link, `DevLayout` and its export from `client/layouts`, and the `dev.*` and `status.loadingDev` locale keys. Pages plugins declare with `defineDevRoutes()` now render inside `AppLayout` at their `/dev/...` paths, without a navigation or header entry, so they are opened by URL; production builds still contain none of them. `AppLayout` takes an optional `devRoutes` prop for them. An application that kept the template's shell can take these changes as they are; one that customised `header-actions.tsx` drops its `showDev` prop.
- bc1e83f: Register the secrets service and declare the `secrets` section. `server/config/secrets.ts` declares `secrets.keys` with `defineSecretsConfig`, read from `config.yml` or `SECRETS_KEYS`, and `server/app.ts` adds `SecretsProvider`. `config.example.yml` carries a `secrets` block in place of `auth.secret` and `session.secret`: the sign-in and session keys are now derived from `secrets.keys`, which also encrypts what plugins store as a secret.

  To upgrade an existing application, add `server/config/secrets.ts` and its entry in `server/config/index.ts`, add `SecretsProvider` to `server/app.ts` after `IdGeneratorProvider`, and add a key to `config.yml`:

  ```yaml
  secrets:
    keys:
      - version: 1
        key: <openssl rand -hex 32>
  ```

  Keep `auth.secret` beside it so that data Better Auth encrypted before, such as OAuth tokens, still decrypts; `session.secret` may be removed. Switching to derived keys signs every user out once, as does every later change of the current key. Rotate with `pnpm nocobase secrets rotate` after putting a new key first.

### Patch Changes

- d631536: Grant the AI employee settings in Permission Sets under System management → AI, one settings item per settings page, instead of through the single `{ type: 'page', id: 'ai.settings' }` page grant, and remove the management routes no settings page called.

  The items are `ai.employees`, `ai.llmServices` and `ai.mcpServers` with `read` and `manage`, and `ai.skills`, `ai.tools`, `ai.usage` and `ai.conversations` with `read`. `read` opens a page and reads what it shows; `manage` saves an employee, enables an LLM service or MCP server, chooses an LLM service's models (reading its provider's catalog included) and sets an MCP tool's permission. `manage` does not include `read`, and without `manage` a page shows its settings read-only. Every management route now names the permissions it accepts in its API document description and answers 403 `AI_SETTINGS_ACCESS_REQUIRED` without any of them. The employee list also accepts `read` on `ai.conversations`, for the conversation center's employee filter, and the skill and tool lists accept `read` on `ai.employees`, for the employee editor. Previewing another user's AI file now requires `read` on `ai.conversations`.

  **Breaking.** A grant of every page (`{ type: 'page', id: '*' }`) no longer opens the AI settings, and code that grants `{ type: 'page', id: 'ai.settings' }` grants nothing any more; grant the items through `authz.settings.grant()` or a Permission Set instead. The migration `202610070001_ai_employee_settings_permissions` gives every item and action to each stored Permission Set that held the `ai.settings` page grant, so whoever managed AI before keeps exactly that; a Permission Set that granted only every page has to be given the items it should hold.

  **Breaking.** These routes are removed, because no settings page called them: `GET /api/aiEmployees/templates`, `POST /api/aiEmployees`, `DELETE /api/aiEmployees/{username}`, `POST`, `PATCH` and `DELETE` on `/api/aiEmployee/skills` and `/api/aiEmployee/tools`, `GET /api/aiEmployee/llmServices/{name}`, `GET /api/aiEmployee/mcpServers/{name}`, `POST /api/aiEmployee/mcpServers/testConnection` and `POST /api/aiEmployee/mcpServers/{name}/testConnection`. Employees, skills and tools are registered in code, and the lists carry what the single-record reads returned. `testConnection` is no longer a reserved MCP server name, and `templates` no longer a reserved employee username.

  The application templates' page-permission tests no longer expect the AI employee plugin to offer a page grant, and check that each of its settings pages requires `read` on an AI settings item.

- bc1e83f: Encrypt third-party OAuth tokens at rest by setting Better Auth's `account.encryptOAuthTokens: true` in `server/config/auth.ts`. The `accessToken`, `refreshToken` and `idToken` of an `account` row are encrypted with XChaCha20-Poly1305 under a key derived from `auth.secret`, so changing `auth.secret` makes stored tokens unreadable and the user has to link the provider again. Rows written before the option was on keep working: Better Auth returns a value unchanged when it does not look encrypted (no `$ba$` prefix and not an even-length hex string) and encrypts it on the next write, such as a sign-in or token refresh. An existing application adopts this by adding `account: { encryptOAuthTokens: true }` to the `defaults` of its own `server/config/auth.ts`.
- bc1e83f: Move the login form's "Forgot password?" link under the password input, so pressing Tab in the username field moves to the password instead of the link.
- bc1e83f: Merge class names with the `cn` package, as shadcn's registry primitives now do, instead of a `clsx` and `tailwind-merge` wrapper. Every primitive, component and page imports `cn` from `'cn'`, `client/lib/utils.ts` is the one line `shadcn init` writes, `export { cn } from 'cn'`, and the templates no longer declare `clsx` or `tailwind-merge`. Adding a primitive with `shadcn add` therefore leaves one `cn` implementation in the application rather than two.

  An existing application keeps working without changes: its own `lib/utils.ts` and every `@/lib/utils` import stay valid. To follow the templates, replace `client/lib/utils.ts` with `export { cn } from 'cn';`, change `import { cn } from '@/lib/utils'` to `import { cn } from 'cn'`, and remove `clsx` and `tailwind-merge` from `devDependencies` once nothing imports them. The frontend references now tell agents to import `cn` from `'cn'`.

- f037763: Guide agents to check saved Agent Annotations before asking users to clarify marked UI elements.
- 8885ce4: Explain a broken image in the file preview instead of showing a broken icon

  The Registry preview rendered images as a bare `<img>`, so a corrupt or mislabelled image, such as a `.png` whose bytes are not a PNG, left a broken-image icon with no explanation, while PDF and Office previews already fell back to a message and a download button. The image branch now listens for the image's `error` event and switches to the same download fallback with the localizable `files.imageFailed` message. The fallback shows the file-type icon rather than loading the failed image again, through the new `iconOnly` prop of `FileThumbnail`, and `FileThumbnail` also drops to its file-type icon when its image fails to load, so file lists no longer show a broken icon either. An application that copied the Registry source only to add this fallback can take the updated component instead. The Default template ships the refreshed copy, so applications created from it get the fallback without updating the Registry component.

- 0151805: The PDF preview, in the Registry components and the file example, now embeds the fetched file as `application/pdf` and refuses an HTML, SVG or XML response. A blob URL takes the App's origin, so this keeps markup from an external content URL from running there. A PDF served as `application/octet-stream` now previews instead of downloading. The file Skill's preview checklist now covers PDF.
- be4a800: Wait for the application shell to render the collapsed and expanded navigation in the shell test, instead of asserting right after the click. The toggle writes the shared sidebar preference, and the shell only re-renders from it once its subscription effect has run, which can still be pending after a lazily loaded mount on a loaded machine.
- bc1e83f: The header's inbox button takes the size of a shadcn icon button (`size-9`, `rounded-lg`) so it lines up with the header's other icon buttons, its badge is anchored to the button's top-right corner, and "99+" uses smaller type. The unread badge keeps `bg-primary`, the theme's brand color.
- e538d12: Fix the Office Open XML (`.docx`, `.xlsx`, `.pptx`) file preview staying on "Loading preview..." indefinitely when the file request or the renderer never settles. The preview now gives up after 3 minutes, aborts the request, destroys the Viewer, and shows a timeout message with the download fallback. Applications that materialized the `component-ui` Registry item can pick up the fix by materializing it again.
- bc1e83f: Cap route dialogs and drawers at the dynamic viewport height, size the inbox item menu to its items, and keep the footer of the example articles editor in view while its body scrolls.
- f5b066d: A route child page stacks above the list it covers, so marks the list raises over its rows no longer paint through the page.
- 37c8d20: Load sample data only when an installation asks for it. A seed declared with `defineSeed({ name, sample: true, run })` runs only when the Seeder is created with `sample: { enabled: true }`; otherwise it is recorded as skipped and never runs on its own. `Seeder` gains `runSamples()`, which runs the sample seeds recorded as skipped, and `record(entry)`, which records an entry no seed file describes. The seed history table gains a nullable `status` column (`executed` or `skipped`), added by the library the next time a run ensures the table; existing rows read as executed. `SeedHistoryRecord` carries `status` and `SeedRunResult` carries `skippedSamples`.

  `@nocobase/app-server` enables sample seeds when a run installs the connection — it held no migration or seed history before the run, or a fresh run rebuilt it — and `app.sampleData` is set (`APP_SAMPLE_DATA=true`); the seeds entry of a run reports `freshInstall` and `skippedSamples`. `@nocobase/app-server/sample-data` adds `sampleDataToken`, on which a plugin registers sample data that has to go through services: the application builds it once every provider is ready, under the same condition, and records it in the default connection's seed history as `sample-data:<name>`. The database task operation `sample` runs the skipped sample seeds.

  `@nocobase/app-cli` adds `pnpm nocobase db sample`, which runs every sample seed recorded as skipped, then starts the application without serving it and builds the registered sample data that is skipped or not recorded. A deployment refuses it.

- bc1e83f: Scope the `nocobase_session` cookie to the application's public base path by default, so applications sharing an origin under different paths no longer overwrite one another's session cookie.
- bc1e83f: The default and examples templates preinstall the UI Library `inbox` block in `client/extensions/nocobase-inbox/` and the `inbox-button` component in `client/components/`: `/inbox` lists the in-app notification plugin's messages, and the header's inbox button links to it with the unread count. The examples template replaces its own `notification-button.tsx` and `/notifications` page with them; an existing examples application that kept those files keeps working, and may move to the block by copying it from the template and pointing the header and the route at it.
- bc1e83f: Inline the authentication, API keys and users plugin clients in each template's Vitest configuration. The authentication guards now read the router location, and loaded by Node they reached a different copy of `react-router` than the test's router, so a generated application's shell and settings tests failed with `useLocation() may be used only in the context of a <Router> component`. The API keys and users clients are inlined with it so they resolve the same authentication tokens and provider.
- 6e30789: Playwright tests live in `tests/playwright/` instead of `e2e/`, so every test sits under `tests/` and ships with the template. `playwright.config.ts` points `testDir` there, `vitest.config.ts` excludes the directory so Vitest does not pick up Playwright's `*.test.ts` files, and `tsconfig.node.json` typechecks it. The Hub template has no Playwright, but its `vitest.config.ts` excludes `tests/playwright/` too, so the three templates keep one Vitest configuration. The optional local AI server test (`AI_LOCAL_E2E=1`) is removed; `pnpm test:e2e` still passes with no tests. An application created from an earlier template moves its own `e2e/` files as the `nocobase-app-upgrade` Skill describes.
- bc1e83f: Generated applications configure the shadcn MCP server for Claude Code (`.mcp.json`), Cursor (`.cursor/mcp.json`) and VS Code (`.vscode/mcp.json`), each running the application's own CLI with `pnpm exec shadcn mcp`, so an agent can search the `@shadcn` and `@nocobase` registries and read an item's example without leaving the editor. Each editor asks for approval the first time. An existing application gets the files through `nocobase-app-upgrade`, which merges them with any server it already configures.
- bc1e83f: The preinstalled UI Library copies match the library again: the inbox block carries its shared detail header, and `route-child-page` names the header's breadcrumb as a way back.
- bc1e83f: The UI guidelines of the `nocobase-app-development` Skill put a list's primary action in exactly one place, the empty state while the list is empty and the page header once it has rows (L7), describe the empty state and the row "…" menu more precisely (S2, T1.5), rule out native date inputs in favor of a `Calendar` in a `Popover` with presets for ranges (I10), and give drawers holding a form or details medium width, noting that a plain `Sheet` is widened with the `data-[side=right]:` prefix (I11). Each template's `AGENTS.md` points to the guidelines.
- bc1e83f: The NocoBase UI Library no longer offers `date-picker` and `date-time-picker`. The application Skills and the templates' `AGENTS.md` stop pointing at `shadcn add @nocobase/date-picker`: a date field's `DatePicker` is the application's own component, composed from the `calendar` and `popover` primitives following shadcn's Date Picker guide. Existing applications keep their copies unchanged.
- bc1e83f: The NocoBase UI Library no longer offers `data-table`, `confirm-dialog` and `back-button`. The application Skills and the templates' `AGENTS.md` stop pointing at `shadcn add @nocobase/data-table`: a list's `DataTable` is built in the application from the `table` primitive following shadcn's Data Table guide, and `BackButton` in `client/components/back-button.tsx` is the template's own component. Existing applications keep their copies unchanged.
- bc1e83f: The `@nocobase` shadcn registry is read over HTTPS: `components.json` and the frontend references point at `https://ui.nocobase.com`. Existing applications can change the URL in their own `components.json`.
- 9e48147: The React test preset waits up to 5 seconds for `findBy*` and `waitFor`, instead of Testing Library's 1-second default, so component tests stop failing at random on a busy CI machine. The templates' theme tests wait for the appearance popover's options instead of looking them up the moment it is clicked.
- Updated dependencies [1197085]
- Updated dependencies [a5e19f7]
- Updated dependencies [1071f7d]
- Updated dependencies [1071f7d]
- Updated dependencies [d631536]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [be0fbbd]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [3883eec]
- Updated dependencies [6993158]
- Updated dependencies [a6796d9]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [3f1b78f]
- Updated dependencies [8885ce4]
- Updated dependencies [0151805]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [e538d12]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [3898a89]
- Updated dependencies [6162033]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [3898a89]
- Updated dependencies [3898a89]
- Updated dependencies [37c8d20]
  - @nocobase/app-plugin-ai-employee@3.0.0-beta.0
  - @nocobase/app-plugin-api-keys@1.0.0-beta.13
  - @nocobase/app-cli@1.0.0-beta.14
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.25
  - @nocobase/app-plugin-users@2.0.0-beta.1
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.22
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.10
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.9
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.10
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.11
  - @nocobase/app-plugin-notification@1.0.0-beta.23
  - @nocobase/app-plugin-scheduler@1.0.0-beta.14
  - @nocobase/app-plugin-workflow@2.0.0-beta.1
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/config@0.1.0-beta.2
  - @nocobase/app-plugin-file@1.0.0-beta.19

## 1.0.0-beta.55

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-plugin-ai-employee@2.0.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.0
  - @nocobase/app-plugin-users@2.0.0-beta.0
  - @nocobase/app-plugin-workflow@2.0.0-beta.0
  - @nocobase/app-server@2.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.13
  - @nocobase/app-plugin-api-keys@1.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.24
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.9
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.8
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.9
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.10
  - @nocobase/app-plugin-file@1.0.0-beta.18
  - @nocobase/app-plugin-i18n@1.0.0-beta.13
  - @nocobase/app-plugin-notification@1.0.0-beta.22
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.21
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.10
  - @nocobase/app-plugin-scheduler@1.0.0-beta.13

## 1.0.0-beta.54

### Patch Changes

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

- 21d274c: Move the example plugins' routes onto the HTTP API specification. Every example route now lives under a camelCase namespace, answers `{ data }` (lists `{ data, meta }`), validates its input with `zod` (an invalid request is `400 INVALID_INPUT` with `fieldViolations`, and an unknown body field is rejected), and reports failures in the standard error body with the example's namespace as `domain`. Clients branch on `error.reason`.

  - `@nocobase/app-plugin-repository-example`: authentication now guards the data endpoints at their new `POST /api/{name}/{action}` paths. Since data endpoints moved from `{name}:{action}` to `{name}/{action}`, the middleware registered on the colon paths matched nothing and the endpoints answered anonymous requests.
  - `@nocobase/app-plugin-authorization-example`: `/api/authorization-example/...` becomes `/api/authorizationExample/...`. The `salesProjects` data endpoints are `POST /api/authorizationExample/salesProjects/{findMany,findOne,count,updateOne}`, and the `updateOne` input check runs again on that path. `POST /sales/quotes/:id` becomes `PATCH /sales/quotes/:quoteId` and `POST /sales/orders/:id/relations` becomes `PATCH /sales/orders/:orderId/relations`; both, and `submit` and `deliver`, answer `{ data }` with the record instead of `{ data: { saved: true } }`. `FORBIDDEN` is `403 PERMISSION_DENIED`, `STATE_CONFLICT` is `400 FAILED_PRECONDITION` instead of `409`, and `DELIVERY_REFERENCE_REQUIRED` and `INVALID_INPUT` are `400 INVALID_ARGUMENT`. A record outside the caller's scope is still answered `403`, never `404`. Every business route now decides the caller's composite action in middleware before it validates the request or looks up the record, so a caller without the action is answered `403` even for malformed input. `GET /sales/projects`, `/sales/quotes` and `/sales/orders` answer `{ data: [...], meta: { page, pageSize, total, navigation } }` instead of `{ data: { items, navigation } }` and take `page` and `pageSize` (default 20, at most 100). A relations update accepts only `carrier`, `checks` and `collaborators` (at least one), so any other key, a foreign key such as `carrierId` included, is `400 INVALID_INPUT` instead of `403`. Submitting a quote whose stored amount is not positive is `400 FAILED_PRECONDITION` with reason `QUOTE_AMOUNT_REQUIRED` and no field violation, instead of `400 INVALID_INPUT` naming `amount`; a reset before the example accounts are seeded is `400 FAILED_PRECONDITION` with reason `EXAMPLE_ACCOUNTS_MISSING` instead of `500`.
  - `@nocobase/app-plugin-departments-example`: `/api/departments-example/...` becomes `/api/departmentsExample/...`. `PUT /departments/:id/active` becomes `POST /departments/:departmentId/activate` and `/deactivate`; `PUT /departments/:id/members/:userId/primary` becomes `POST /departments/:departmentId/members/:userId/makePrimary`; both answer `{ data }` with the record. `DELETE /departments/:departmentId/members/:userId` answers `204`. `GET /users?search` becomes `GET /memberCandidates?q&page&pageSize` (default 20, at most 100) answering `{ data, meta: { page, pageSize, total } }`. A missing department or member is `404`, `DEPARTMENT_EXISTS` is `409 ALREADY_EXISTS`, and an unknown parent, manager or user named in the body is `400 INVALID_ARGUMENT` with a field violation. The settings check now runs before the path, query and body are validated, so a caller without the Departments settings item is answered `403` whatever it sent.
  - `@nocobase/app-plugin-jobs-example`: `GET /api/jobs-example/schedule` becomes `GET /api/jobsExample/rules` answering `{ data: rules, meta: { total } }`; `POST /api/jobs-example/schedule/:name/start|stop` becomes `POST /api/jobsExample/rules/:ruleName/start|stop`, whose body stays optional; `GET` and `POST /api/jobs-example/job` become `GET` and `POST /api/jobsExample/tasks`, answering `{ data: tasks, meta: { total } }` and `202 { data: task }`. `UNKNOWN_RULE` is `404`, `BUILT_IN_RULE` is `400 FAILED_PRECONDITION`, and `INVALID_INTERVAL` is `400 INVALID_ARGUMENT`. Starting or stopping a rule changes it for the whole application, so it now requires the `update` action of the new settings item `jobsExample.schedules`, checked before the request is validated; a caller without it is answered `403 AUTHORIZATION_DENIED`. The example therefore requires `@nocobase/app-plugin-authorization`.
  - `@nocobase/app-plugin-queue-example`: `GET /api/queue-example?delay=` published a job from a `GET`; it becomes `POST /api/queueExample/greet` with an optional `{ "delay": <ms> }` body. `POST /api/queue-example/digests` becomes `POST /api/queueExample/digests` answering `202 { data: receipts }`, and `GET /api/queue-example/deliveries` becomes `GET /api/queueExample/status` answering `{ data: { queue, configKey, deliveries } }`.
  - `@nocobase/app-plugin-notification-example`: `/api/notification-example/...` becomes `/api/notificationExample/...`, and `GET /users` becomes `GET /assignees`, answering `{ data, meta: { total } }`. A task's `createdAt` and `updatedAt` are answered as RFC 3339 UTC timestamps with the trailing `Z`. `GET /tasks` takes `page` and `pageSize` (default 20, at most 100) and answers `{ data, meta: { page, pageSize, total } }` instead of `{ data, total, page, pageSize }`. A caller who does not take part in a task is answered `403 TASK_ACCESS_DENIED`, whether or not the task exists, instead of `404 TASK_NOT_FOUND`.
  - `@nocobase/app-plugin-template-print-example`: `/api/template-print-example/...` becomes `/api/templatePrintExample/...`. `GET /invoices` is paged with `{ data, meta: { page, pageSize, total } }`, and `GET /invoices/:invoiceId/print?format=docx|pdf` still answers the file. A missing invoice is `404 INVOICE_NOT_FOUND` instead of `NOT_FOUND`, data over the example's output limits is `400 FAILED_PRECONDITION` with reason `OUTPUT_LIMIT_EXCEEDED` instead of `413`, access to Sales Quotes is decided before the path and query are validated, and an unavailable PDF converter stays `503 PDF_CONVERTER_UNAVAILABLE`.
  - `@nocobase/app-plugin-file-example`: every exposure action, `uploadOne` and `uploadMany` included, now requires a signed-in user and answers an anonymous request `401 AUTHENTICATION_REQUIRED` before the body is read; they were open to anonymous requests. The example therefore requires `@nocobase/app-plugin-authentication`. The content routes under each `accessPath` stay public.
  - `@nocobase/app-plugin-routes-example`: `GET /api/routes-example` becomes `GET /api/routesExample` answering `{ data }`. The root route `/routes-example/root` is unchanged.
  - `@nocobase/app-plugin-service-provider-example`: `GET /api/service-provider-example/status` becomes `GET /api/serviceProviderExample/status` answering `{ data }`.
  - `@nocobase/app-plugin-skills-example`: `GET /api/skills-example/notice` becomes `GET /api/skillsExample/notice` answering `{ data }`, and its Skill says so.
  - `@nocobase/app-template-examples`: the application's own routes follow the specification too. `GET /api/example` answers `{ data }`. `GET /api/articles` takes `q` instead of `search`, `page` and `pageSize` (default 20, at most 100) and answers `{ data, meta: { page, pageSize, total } }`; `POST /api/articles` answers `201 { data }` with the article; `PUT /api/articles/:id` becomes `PATCH /api/articles/:articleId` answering `{ data }`; article ids are strings; a missing article is `404 ARTICLE_NOT_FOUND`. `GET /api/numeric-examples` becomes `GET /api/numericExamples`, and its `sortField` and `sortDirection` parameters become one AIP-132 `orderBy`, a comma-separated list of field names each optionally followed by ` desc`, such as `orderBy=decimalValue desc,id`. The application's own routes report errors in the domain `examples` instead of `articles` and `numericExamples`, while the analytics and external CRM data endpoints answer `DATABASE_UNAVAILABLE` in the framework's domain `app` instead of `analytics` and `externalCrm`. The analytics and external CRM data endpoints are `POST /api/{name}/{action}`, and authentication guards them at those paths again: the middleware registered on the colon paths matched nothing, so they answered anonymous requests. Without a database, every database-backed route answers `503 UNAVAILABLE` with reason `DATABASE_UNAVAILABLE`.
  - `@nocobase/app-template-default`: its tests check for the renamed Routes example URL.

- 3f01f61: Document the HTTP API design every `/api` route follows. The `nocobase-app-development` Skill gains `references/http-api.md`: camelCase paths under a plugin's namespace, standard and custom methods, `{ data }` and `{ data, meta }` responses with `pageSize`/`pageToken` or `page`/`pageSize` paging, `ApiError` and the standard error body, and input validated with zod through `parseApiInput()` after the permission check, with an optional `bodyLimit` on a route whose body needs one. It also fixes when a custom method answers `200`, `202` or `204`, which lists may skip paging, that a `GET` never changes state, that a plugin has one error `domain`, and that streaming routes answer errors detectable before the stream opens with the standard body. Its route, frontend API, testing, i18n and organization references, and the frontend projects example, now throw `ApiError`, branch on `error.reason`, and use `q`, `orderBy`, `page`/`pageSize` and string ids. Generated plugins and applications point to it from `AGENTS.md`.
- 21d274c: Workflow, scheduler, i18n and notification routes follow the HTTP API specification: every success is `{ data }` (lists `{ data, meta }`), every failure is the standard error body, and every input is validated, with unknown JSON body fields rejected as 400 `INVALID_INPUT`.

  **Workflow** (domain `workflows`). Runs move under the workflow namespace: `/api/workflow-runs` -> `/api/workflows/runs`, `/api/workflow-runs/{id}` -> `/api/workflows/runs/{runId}`, `/api/workflow-runs/{id}/node-runs[/{nodeRunId}/payload]` -> `/api/workflows/runs/{runId}/nodeRuns[/{nodeRunId}/payload]`. Source previews move from `/api/workflows/by-key/{key}/source[/revisions]` to `/api/workflows/sources/{key}[/revisions]`. `PATCH /api/workflows/{id}/status` is removed (use `POST .../enable` and `.../disable`), and `GET /api/workflows/{id}/runs` is removed (use `GET /api/workflows/runs?workflowId=`). Revision and node-run lists answer `{ data, meta: { page, pageSize, total } }`. `POST /api/workflows/{id}/run` requires `{ input }` and validates the `Event-Key` header; `PUT /api/workflows/{id}/parameters` requires `{ parameterValues }`. A workflow, source, run or node run named by the path that does not exist is 404 (was 400); permission denial is 403 `WORKFLOW_MANAGEMENT_REQUIRED`; an unconfigured service is 503 `WORKFLOW_SERVICE_NOT_CONFIGURED`. Invocation codes are kept as reasons: `WORKFLOW_NOT_FOUND` is 404, `WORKFLOW_DISABLED`, `PARENT_RUN_NOT_FOUND` and `STACK_LIMIT_EXCEEDED` are `FAILED_PRECONDITION`, `INVALID_INPUT` is `INVALID_ARGUMENT` with field violations, and `INPUT_TOO_LARGE` answers 413. Translated text is in `localizedMessage`.

  **Scheduler** (domain `scheduler`). `/api/schedules` -> `/api/scheduler/schedules`, paged by `page` and `pageSize` with `meta: { page, pageSize, total }`. New `GET /api/scheduler/schedules/{scheduleId}`. `GET /api/scheduler/schedules/{scheduleId}/occurrences` is cursor-paged by `pageSize` and `pageToken` with `meta: { nextPageToken }`, replacing the fixed latest-100 list. `POST .../enable` and `.../disable` keep their shape under the new prefix. A caller without access gets 403 `SCHEDULE_ACCESS_REQUIRED` (was `{ error: 'Schedule access is required.' }`), and an unknown schedule id gets 404 `SCHEDULE_NOT_FOUND` (was 500, or an empty occurrence list).

  **i18n** (domain `i18n`). `GET /api/i18n/locales` answers `{ data: { defaultLocale, locales } }`. `POST /api/i18n/locale` -> `PUT /api/i18n/locale`, answering `{ data: { locale, requestedLocale, fallback } }`; an unsupported language still falls back to English successfully. A missing or invalid `locale` is 400 `INVALID_INPUT` with a field violation (was `{ error: 'A locale is required.' }`), in the standard error body even when the router is mounted on its own.

  **Notification** (domain `notifications`). `GET /api/notifications/logs` is cursor-paged (`pageSize`, `pageToken`) and answers `{ data, meta: { nextPageToken } }`; `/api/notifications/logs/:id` is `/api/notifications/logs/{logId}`. `GET /api/notifications/test/targets` -> `GET /api/notifications/testTargets`, `POST /api/notifications/test/send` -> `POST /api/notifications/testSends` (strict `{ channel, values }`, 202), `GET /api/notifications/test/{id}/status` -> `GET /api/notifications/testSends/{testSendId}`. The `{ error: { code, message, ns, key, params } }` body is gone: `reason` carries the former code, `localizedMessage` the translated text and `metadata` its parameters; invalid test fields report `fieldViolations`, and `NOTIFICATION_TEST_FAILED` is 503 `UNAVAILABLE` only when the Channel's transport cannot be reached (the new exported `NotificationTransportUnavailableError`); any other failure of a test send is no longer reported as `NOTIFICATION_TEST_FAILED`. `GET /api/notifications/testTargets` answers `{ data, meta: { total } }`. `NotificationTestApiError` exposes `reason` instead of `code`, `ns`, `key` and `params`, and `NotificationStore.listLogs()` accepts an optional cursor.

  **In-app notification** (domain `notificationInApp`). The inbox moves from `/api/notifications/in-app` to `/api/notificationInApp`: `GET /messages` (`pageSize`, `pageToken`, `unreadOnly` -> `{ data, meta: { nextPageToken } }`, replacing `limit`, `cursor` and `nextCursor`), `GET /messages/unreadCount` -> `{ data: { count } }`, `POST /messages/markAllRead` (was `/read-all`), `POST /messages/{messageId}/markRead` and `/markUnread` and `DELETE /messages/{messageId}` (204), replacing `POST /:id { action }`. Every inbox route runs behind the authentication plugin's `auth.required()` and reads the user only from the Better Auth session: it no longer falls back to, or writes, a `userId` in the NocoBase session, so an inbox request after sign-out or without a session is 401 `UNAUTHENTICATED` with reason `AUTHENTICATION_REQUIRED` in the `authentication` domain. `createInAppRouter(store, options)` requires `options.authenticate`, a middleware that sets `auth`, and `resolveUserId` and `InAppUserIdResolver` are removed. An anonymous request reaching `createInAppRouter` without `auth` is 401 `UNAUTHENTICATED` with reason `IN_APP_NOTIFICATION_AUTHENTICATION_REQUIRED`, `IN_APP_NOTIFICATION_INVALID_CURSOR` is now `IN_APP_NOTIFICATION_INVALID_PAGE_TOKEN`, and the limit, body and action errors are gone. The client helpers take `pageSize` and `pageToken`, return `nextPageToken`, and `mutateInboxItem` deletes with `DELETE`.

  The application templates' tests follow the new locale and inbox response shapes.

- 0b933b3: Document the application's OpenAPI document for the agents and people who work on generated plugins and applications. A generated plugin's `AGENTS.md` now says that every `/api` route declares itself with `describeRoute()` and validates its input with `apiValidator()`, lists only the error statuses it can produce — no `400` for input validation, which `apiValidator()` adds, and `...apiErrorResponses` (`401`, `403`, `500`) only for an authenticated route with a permission check — declares `security: []` when it needs no credential and is hidden only for the listed reasons, that a plugin with its own runtime dispatcher registers its routers with `addApiRouter({ owner, prefix, scope?, router })` and any other target with `addUndeclaredApiRoute()`, and that its tests expect `findUndeclaredApiRoutes()` and `findApiDocumentSchemaProblems()` to be empty; it also says how to read an application's document at `<APP_BASE_PATH>/api/swagger` with an API key. The comment in a generated plugin's `server/routes/index.ts` names `apiValidator()` and `describeRoute()` instead of `parseApiInput()`. The default and Hub templates' `AGENTS.md` and `README.MD`, like the examples template's, explain where the Swagger UI and the JSON document are served, that reading them needs a signed-in session or an API key, the `curl -H "x-api-key: <key>"` form, and that an agent learns the endpoints from the document; their server route example uses `describeRoute()` and `apiValidator()` and states the same rule for error statuses.
- 463a7a8: The templates' tests take their databases from `@nocobase/app-testing`, now a development dependency of every template and of the applications they generate. The application server tests start the template on test databases written by `createTestAppConfig()` instead of SQLite files, so they run on the dialect `NOCOBASE_TEST_DB_DIALECT` selects. The examples template gains a test that signs in through the application with `@nocobase/app-plugin-authentication/testing` and checks that the sales confidentiality restriction leaves confidential quotes out of a proposal engineer's list and in an administrator's, and that they appear once the restriction is no longer assigned. The `nocobase-app-development` Skill's testing reference describes testing through the whole application, where a test's databases come from, and `describeMigration()` for migrations.
- 7e5b7d4: Build the sign-in, sign-up and password pages from the UI Library's new presentational `auth-forms`, `auth-methods` and `auth-split-layout` blocks, installed in `client/extensions/nocobase-<item>/`, which replace the `auth-ui` block in `client/extensions/nocobase-auth-ui/`. The forms are made of shadcn `Field`, `InputGroup`, `Alert` and `Button`, method switching uses shadcn `Tabs`, and none of them imports a plugin: `client/pages/auth/` wires each form to `@nocobase/app-plugin-authentication/client/actions`, passes translated labels from `client/locales/` (the `auth.*` keys now live there directly), and keeps the NocoBase brand panel as the layout's aside. Routes, redirects, the sign-up switch and error messages behave as before. The templates gain the shadcn `alert`, `field`, `input-group`, `tabs` and `textarea` primitives.

  An application generated earlier keeps working with its own `client/extensions/nocobase-auth-ui/`. To follow, install `@nocobase/auth-forms`, `@nocobase/auth-methods` and `@nocobase/auth-split-layout`, rewrite `client/pages/auth/` after the template's pages, move the `auth.*` keys from the block's `locales/` into `client/locales/`, and delete the old directory.

- 7e5b7d4: Build the App, Settings and Dev sidebars from shadcn's Sidebar primitives, keeping the collapsed-menu tooltips and popovers, permission filtering, shared collapse preference and phone navigation. The shadcn `sidebar.tsx` stays as the CLI writes it: widths follow the spacing scale, the phone sheet has a translated title, and Ctrl/Cmd+B no longer toggles the sidebar. The Sheet close button is translated. The edge rail toggles the icon mode with a translated label, and the footer spaces its slogan, name and version like the menu above it, leaving only the shield with a tooltip in icon mode.
- Updated dependencies [be0fbbd]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [463a7a8]
- Updated dependencies [463a7a8]
- Updated dependencies [7e5b7d4]
- Updated dependencies [463a7a8]
- Updated dependencies [21d274c]
- Updated dependencies [be0fbbd]
- Updated dependencies [e44f49c]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [27f09bd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [21d274c]
- Updated dependencies [3f01f61]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [be0fbbd]
- Updated dependencies [be0fbbd]
- Updated dependencies [21d274c]
- Updated dependencies [be0fbbd]
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.30
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/app-cli@1.0.0-beta.12
  - @nocobase/app-plugin-authentication@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.17
  - @nocobase/app-plugin-authorization@1.0.0-beta.23
  - @nocobase/app-plugin-workflow@1.0.0-beta.32
  - @nocobase/db-sqlite@0.1.0-beta.4
  - @nocobase/repository-input@0.1.0-beta.2
  - @nocobase/app-plugin-users@1.0.0-beta.14
  - @nocobase/authorization@1.0.0-beta.11
  - @nocobase/app-plugin-file@1.0.0-beta.17
  - @nocobase/app-plugin-database-explorer@1.0.0-beta.9
  - @nocobase/app-plugin-api-keys@1.0.0-beta.11
  - @nocobase/app-plugin-authz-default-access@1.0.0-beta.8
  - @nocobase/app-plugin-authz-sharing-rules@1.0.0-beta.8
  - @nocobase/app-plugin-authz-restriction-rules@1.0.0-beta.7
  - @nocobase/app-plugin-scheduler@1.0.0-beta.12
  - @nocobase/app-plugin-i18n@1.0.0-beta.12
  - @nocobase/app-plugin-notification@1.0.0-beta.21
  - @nocobase/app-plugin-notification-in-app@1.0.0-beta.20
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.9

## 1.0.0-beta.53

### Minor Changes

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

### Patch Changes

- 9291dbb: Pass `locales` the same way on the client and the server

  `defineClientPlugin`, `defineServerPlugin` and both sides' `defineAppRuntime` now accept the `locales/index.ts` module itself or a function importing it, typed as the new `LocalesContribution` from `@nocobase/i18n`, which also exports `resolveLocalesContribution` to turn either into the module. Previously the client took only the module and the server only a function, so a plugin wired the same file two different ways. The module is the recommended form on both sides: each language in it is already a separate dynamic import, so importing the map statically loads no translations early. Existing `locales: () => import('./locales/index.js')` declarations keep working unchanged. `@nocobase/app-server` exports `AppServerPluginLocales` for the widened type and keeps `AppServerPluginLocalesLoader` as a deprecated alias. The bundled plugins, the application templates' `server/runtime.ts` and plugins generated by `create-plugin` now import their server locales statically.

- 9c5d0c2: `client/extensions/nocobase-auth-ui/` now holds exactly the files the UI Library's `auth-ui` installs, and `tests/scripts/template-ui-library.test.mjs` keeps it that way. Its relative imports carry the `.js` extension, it ships its `locales/`, which `client/locales/en-US.ts` and `zh-CN.ts` spread ahead of the application's own keys in `messages` instead of repeating them, and the out-of-date `README.md` the templates kept beside it is gone. No wording changes, and `PasswordLoginForm` still shows the sign-up link only while `useSignUpAvailable()` allows it. The development Skill's copy reference describes the new layout, and its steps for adding a language now translate the sign-in pages' copy too.

  An application generated earlier keeps working as it is. To follow, merge the new `client/extensions/nocobase-auth-ui/` into its own copy, `locales/` included, keeping its own changes, and in `client/locales/` replace the `auth.*` keys the block provides with a spread of its locale files, as the [block's README](https://github.com/nocobase/nocobase3/blob/develop/ui-library/registry/auth/auth-ui/README.md#translations) shows. Keep the application's own `auth.*` keys, such as `auth.welcome`, which the block does not provide. Its `client/extensions/nocobase-auth-ui/README.md` can be deleted.

- 7534fb6: Add `BackButton` (`client/components/back-button.tsx`), the way back from a page below another one. It stands on its own above the page's heading, where breadcrumbs would sit, and needs no `PageHeader`: a muted text link with an arrow, labelled through `navigation.back`, that leads to the parent route with the current query string and replaces the history entry, as closing a route overlay does. `to` sends it elsewhere and `children` replaces the label. `Breadcrumbs` stays for applications whose users ask for a trail.

  The `DataTablePagination` that the NocoBase UI Library's `data-table` item installs gives the page count a minimum width instead of a fixed one, so "第 1 页，共 13 页" no longer wraps. `AGENTS.md` states that a page below another one leaves by `BackButton`, and that a record opens over the page the user is on.

  An application generated earlier adds `navigation.back` to its locale files when it copies `back-button.tsx`, and can change `w-[100px]` to `min-w-[100px] whitespace-nowrap` in its own `data-table-pagination.tsx`.

- 7534fb6: The Compact preset left two controls out of proportion because their geometry is fixed in pixels while the box around it follows `--spacing`: a Switch thumb smaller than its track, and a donut chart whose ring grew visibly thinner. `compact.css` now derives the Switch track from the spacing token and renders a pie chart's subtree at the spacious density, so both look right in the preset that applications default to, without touching the shadcn primitives an application adds.
- 7534fb6: `AGENTS.md` states that a child page of its own, such as a record's page or a form too long for a dialog, returns `RouteChildPage` around its `PageContainer`. Only tab content renders inline: a child route that returns a bare `PageContainer` renders at the parent's `Outlet`, below the parent's content, instead of covering it.
- 7534fb6: Ship only the shadcn/ui primitives the template's own code uses, and remove `client/pages/reference/`. Default and Hub keep `button`, `dialog`, `dropdown-menu`, `input`, `label`, `popover`, `spinner`, `toast` and `tooltip`; Examples also keeps `badge`, `card`, `field`, `select`, `separator`, `skeleton`, `table`, `textarea`, `toggle` and `toggle-group` for its example pages. Everything else is added with the shadcn CLI when a page needs it, as the development Skill describes. `use-mobile.ts` goes with the sidebar primitive, and the devDependencies only the removed primitives used (`recharts`, `cmdk`, `embla-carousel-react`, `input-otp`, `react-resizable-panels`, `@shadcn/react`) are dropped; `cn`, which registry primitives now import, is added.

  `toast.tsx` names its close button through `actions.close`, as `dialog.tsx` and `spinner.tsx` already translate their labels, and `tests/components/primitive-labels.test.tsx` fails when an update brings the registry's English back. New tests cover a page test harness and application locale coverage.

  An application generated earlier keeps its reference pages and primitives until it removes them: search the application for imports of a primitive or of `client/pages/reference/` first, then delete what nothing imports along with the reference tests, and drop a dependency only when no remaining file imports it.

- 7534fb6: The templates no longer ship `client/components/typography.tsx`. Its `Typography*` components held the class strings from the shadcn Typography guide for hand-written long-form text, and nothing in the templates or the plugins used them. The development Skill no longer lists them.

  An application generated earlier keeps its copy. Delete it, and `tests/components/typography.test.tsx`, only when nothing else in the application imports it.

- 7534fb6: `RouteChildPage` covers the page it is rendered in even when it is rendered inside another child page, as a covering page under a tab of a record's page is. It was one element that both positioned and scrolled, so a layer inside it scrolled out of sight once that page had been scrolled. It is now two elements, the way the layout's content area is: the outer one positions and never scrolls, the inner one scrolls and stops scrolling at the layer instead of carrying on into the page beneath. Inside another child page it also switches off everything of that page around it — its header and tab bar — not only its own siblings.

  `AGENTS.md` states that on a page with tabs an overlay the page's header opens is declared under every tab and linked through the current tab. An application generated earlier can copy `client/components/route-child-page.tsx` from the template; its API is unchanged, and the layer now carries `data-slot='route-child-page'`.

- 7534fb6: `BackButton` is published by the NocoBase UI Library as the `back-button` component, and the templates preinstall it the way they do `PageHeader` and the route overlays: `client/components/back-button.tsx` is an exact copy of the item, which `tests/scripts/template-ui-library.test.mjs` keeps in step with the library, and `AGENTS.md` lists `BackButton` among the components that come from it. The development Skill's list of composed components now says which of them come from the UI Library.

  An application generated earlier can take it with `yes n | pnpm exec shadcn add @nocobase/back-button` instead of copying the file, then add `navigation.back` (`Back`, `返回`) to its locale files and correct `package.json` as its `AGENTS.md` describes for any UI Library item.

- 7534fb6: The templates no longer ship `DataTable` or `DatePicker`. Both are NocoBase UI Library items, added when a page first needs one: `yes n | pnpm exec shadcn add @nocobase/data-table` installs `DataTable`, `DataTableColumnHeader`, `DataTablePagination` and `DataTableViewOptions` into `client/components/data-table/`, and `@nocobase/date-picker` installs `DatePicker` and `DateRangePicker` into `client/components/date-picker.tsx`. The `calendar` primitive goes with them, and so do `select` and `table` in Default and Hub; Examples keeps those two for its example pages. `@tanstack/react-table`, `date-fns` and `react-day-picker` leave `devDependencies`, except that Hub keeps `react-day-picker`, which `@nocobase/app-plugin-hub` requires as a peer. The `dataTable` and `datePicker` keys stay in the locale files, so an item added later is translated at once. The development Skill names the items on the **Add first** lines of its worked example and says which of the CLI's changes to `package.json` to correct, and the upgrade Skill covers an application that still has the old copies.

  An application generated earlier keeps its copies: they are its own code, and nothing in it has to change. Before removing any of them, search the application for imports of `@/components/data-table`, its companions, `@/components/date-picker` and the three primitives, and drop a package only when nothing imports it. An application that wants the library's `DataTable` deletes its `data-table.tsx` and the three `data-table-*.tsx` files before adding `@nocobase/data-table`, because `@/components/data-table` resolves to `data-table.tsx` while that file exists, and rewrites the companion imports to `@/components/data-table/column-header`, `@/components/data-table/pagination` and `@/components/data-table/view-options`.

- Updated dependencies [7cf0c0f]
- Updated dependencies [7cf0c0f]
- Updated dependencies [6d371ad]
- Updated dependencies [85a2f3c]
- Updated dependencies [98d0050]
- Updated dependencies [ec4b764]
- Updated dependencies [3117923]
- Updated dependencies [9291dbb]
- Updated dependencies [9291dbb]
- Updated dependencies [ec4b764]
- Updated dependencies [a859ba1]
- Updated dependencies [e77641b]
- Updated dependencies [e77641b]
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.29
  - @nocobase/app-plugin-i18n@0.1.0-beta.11
  - @nocobase/app-cli@1.0.0-beta.11
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/app-server@1.0.0-beta.32
  - @nocobase/app-plugin-authorization@0.2.0-beta.22
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.7
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.6
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.7
  - @nocobase/app-plugin-notification@0.1.0-beta.20
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.19
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.8
  - @nocobase/app-plugin-scheduler@0.1.0-beta.11
  - @nocobase/app-plugin-users@1.0.0-beta.13
  - @nocobase/app-plugin-workflow@1.0.0-beta.31
  - @nocobase/jobs@0.1.0-beta.2
  - @nocobase/app-plugin-api-keys@0.1.0-beta.10
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.8
  - @nocobase/queue@0.1.0-beta.8

## 1.0.0-beta.52

### Patch Changes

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

- Updated dependencies [52f9811]
- Updated dependencies [3d44c4c]
- Updated dependencies [0459df1]
- Updated dependencies [52f9811]
- Updated dependencies [dfdd449]
  - @nocobase/app-plugin-notification@0.1.0-beta.19
  - @nocobase/jobs@0.1.0-beta.1
  - @nocobase/app-server@1.0.0-beta.31
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.28
  - @nocobase/app-plugin-workflow@1.0.0-beta.30

## 1.0.0-beta.51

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

- Updated dependencies [64cf25a]
- Updated dependencies [64cf25a]
- Updated dependencies [414956d]
- Updated dependencies [64cf25a]
- Updated dependencies [64cf25a]
- Updated dependencies [64cf25a]
- Updated dependencies [aeff80a]
- Updated dependencies [aeff80a]
- Updated dependencies [aeff80a]
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.27
  - @nocobase/app-cli@1.0.0-beta.10
  - @nocobase/jobs@0.1.0-beta.0
  - @nocobase/app-server@1.0.0-beta.30
  - @nocobase/app-plugin-scheduler@0.1.0-beta.10

## 1.0.0-beta.50

### Major Changes

- 84cc7d2: `release upload` and `release deploy` leave `@nocobase/app-cli` for the new `@nocobase/hub-cli` package as `hub upload` and `hub deploy`, and the `nocobase.cli.publishing` flag that registered them is removed. An application gets the commands by depending on `@nocobase/hub-cli`; the Default template declares it in `devDependencies`. `hub deploy` uploads `storage/exports/dist.tar.gz` and deploys it, as `release upload --deploy` did, and with `--release-id` deploys a Release already on the Hub, as `release deploy` did. `hub upload` only uploads and takes no `--deploy`, `--wait` or `--config`. The other flags, the `HUB_*` variables and the exit codes are unchanged; under `--json`, `command` names the new commands, and an unexpected upload failure is `UPLOAD_FAILED` where it was `PUBLISH_FAILED`. The client that `@nocobase/app-cli/hub-publishing` exported is now the `@nocobase/hub-cli` package root, and the Hub's `NO_DEPLOYMENT` and configuration-conflict messages name `hub deploy --release-id`.

  A direct `@nocobase/` dependency whose `package.json` names a CLI entry in `nocobase.cli.entry` now contributes that entry's `defineCliPlugin` commands without an entry in `cli/plugins.ts`, and a package that is not an application plugin takes its topic from its name without the `-cli` suffix. The runner imports such a package only for a command under its topic, for help on the whole tree and for `commands`; a package the application requires but nobody installed is reported as `PACKAGE_NOT_INSTALLED` with `pnpm install` as the suggestion. `AppLocation` no longer has `publishing`. `@nocobase/hub-cli` ships a `nocobase-hub-cli` Skill, and the `nocobase-app-upgrade` Skill's edge cases list the steps for an existing application.

### Minor Changes

- db16945: Toasts go through a toaster that `@nocobase/app-client` defines and the application implements, so code that reports a result no longer depends on how toasts are rendered.

  - **App client.** `useToaster()` returns the application's `Toaster`. Its `show({ type, title, description, action, duration, id, onClose })` returns an id that `close(id)` takes, and `resolveToaster(app.services)` returns the same toaster outside React. The application registers the implementation under `toasterToken`; `@nocobase/app-client` registers none. Without one, nothing throws: each toast is logged to the console instead, an error toast as an error, and the first says how to register a toaster. Clicking a toast's action runs its `onClick` and leaves the toast open.
  - **Templates.** `client/lib/toaster.ts` forwards toasts to the Base UI `toast` manager that the mounted `Toaster` renders, and decides their presentation for the whole application: an error written as plain text is announced at once, while one with an action, or with an element for its title or description, keeps the default priority. `client/service-provider.ts` registers it in `register()`. The account menu, the language switcher and the Examples route overlay demo show their toasts through `useToaster()`.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `useToaster()` instead of `Toast.useToastManager()` from `@base-ui/react/toast`, and no longer choose a toast's priority. They need the `@nocobase/app-client` that exports it, and the application has to register a toaster: without one nothing throws, but their toasts only reach the console, and a Hub page whose only content is an error shows nothing. They no longer require a Base UI `Toast.Provider`.
  - **Skills.** The frontend references and each affected plugin's Skill describe `useToaster()`, and the `nocobase-app-upgrade` edge case "Notifications and the application toaster" replaces "Notifications and the Base UI toast".

  Upgrade an existing application with the `nocobase-app-upgrade` Skill, which brings `client/lib/toaster.ts` and its registration together with the new `@nocobase/app-client` and plugin ranges; follow the same steps when upgrading by hand. `pnpm nocobase plugin update` is not enough on its own: the plugins stay inside the application's `^1.0.0-beta` ranges, so it installs them, but it leaves `@nocobase/app-client` where it is, and their pages then fail to load for want of `useToaster`.

### Patch Changes

- Updated dependencies [9f75a27]
- Updated dependencies [62e2724]
- Updated dependencies [84cc7d2]
- Updated dependencies [41f478f]
- Updated dependencies [db16945]
  - @nocobase/app-cli@1.0.0-beta.9
  - @nocobase/app-plugin-notification@0.1.0-beta.18
  - @nocobase/app-plugin-api-keys@0.1.0-beta.9
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.6
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.5
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.6
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.7
  - @nocobase/app-plugin-users@1.0.0-beta.12
  - @nocobase/app-plugin-workflow@1.0.0-beta.29
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.26

## 1.0.0-beta.49

### Major Changes

- 46ce11f: The client reads its runtime values only from the configuration the server renders into `index.html`. The router basename and `resolveAppUrl` take `app.basePath` from that block and throw when the page carries none, `defineAppRuntime` no longer accepts `basename`, and the block is read once per page. The server no longer writes `window` globals: `SpaConfig.runtime` and its `storagePrefix`, `storageType` and `shareToken` settings are removed. The public configuration gains `app.displayName` and `app.version` from the application's `package.json`, which the templates' sidebar footer now shows in place of the `__PORTAL_TEMPLATE_*` constants Vite used to define.

  The templates drop `@nocobase/app-portal-sdk`, `assetUrl`, every Vite `define` and `envPrefix`, and register a test setup that renders the configuration block. The `nocobase-app-upgrade` Skill's edge cases list the steps for an existing application.

- 46ce11f: A build is no longer tied to a mount path. `createAppViteConfig` builds with a relative base, and the application server rewrites the relative URLs in `index.html` — the `./assets/` chunks and every `public/` file the page references — to the path it is mounted at, so one `dist/` runs at any `APP_BASE_PATH`. The development server still needs an absolute base and refuses to start without `APP_BASE_PATH`, which `pnpm dev` always passes; `DEFAULT_APP_BASE_PATH` in `@nocobase/app-server/support` is the `/main` it falls back to. In proxy mode, `createDevClientConfigPlugin` from `@nocobase/app-cli/dev/proxy` renders the remote application's client configuration into the local page, and says which status or redirect it met when the remote does not serve one.

  `pnpm build` records `nocobase.relocatable: true` in `dist/package.json` in place of `nocobase.basePath`, and no longer copies `APP_BASE_PATH` into `dist/.env`. app-installer chooses the mount path with `install --base-path` and keeps it in `app.env`, and a Hub archive keeps `/hub` unless the flag says otherwise; an archive from an earlier build runs only at the path it records, and `install`, `upgrade` and `rollback` refuse it elsewhere with `BASE_PATH_MISMATCH`. The Hub refuses such an archive unless it was built for `/<appId>`. The template Dockerfiles no longer take `APP_BASE_PATH` as a build argument: the image defaults to `/main`, `/hub` for the Hub, and `docker run -e APP_BASE_PATH` moves it.

### Patch Changes

- Updated dependencies [46ce11f]
- Updated dependencies [46ce11f]
- Updated dependencies [46ce11f]
- Updated dependencies [46ce11f]
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.25
  - @nocobase/app-server@1.0.0-beta.29
  - @nocobase/app-cli@1.0.0-beta.8
  - @nocobase/app-plugin-i18n@0.1.0-beta.10
  - @nocobase/app-plugin-file@0.1.0-beta.16

## 1.0.0-beta.48

### Minor Changes

- a4ee8aa: A standalone application keeps its data under `APP_STORAGE_DIR` when it is set, absolute or relative to the deployment root, instead of `storage/` in the deployment root. Set it when the deployment root is replaced on every release, as an installer that keeps one directory per release does. Explicit storage paths still take precedence, and embedded applications keep the volume their host provides. The Hub template's own `HUB_STORAGE_DIR` is gone in favour of it: a Hub deployment that sets only `HUB_STORAGE_DIR` must rename it to `APP_STORAGE_DIR` before upgrading, or the Hub starts on an empty storage directory.

### Patch Changes

- f5b066d: Include the template-print implementation Skill in every official application template.
- a4ee8aa: `ecosystem.config.js` no longer names every application after its template. The pm2 process name is `nocobase-` followed by the application's package name without its scope, read from `package.json` or, beside an unpacked deployment archive, from `dist/package.json`, and `APP_PM2_NAME` overrides it. Two applications created from the same template can now run under pm2 on one machine; before, the second `pm2 start` restarted the first.
- 601883e: `ecosystem.config.js` now starts the application under pm2. It used to point `script` at `./dist/server/standalone.js`, which pm2's fork mode loads through its own wrapper: `import.meta.main` is then false, `standalone.js` never calls `startServer()`, and pm2 keeps reporting the process as online while nothing listens (the Hub template even exits and restarts in a loop with empty logs). The file now has pm2 run `node ./dist/server/standalone.js` directly with `interpreter: 'none'`, which keeps `standalone.js` the main module.

  Existing applications that deploy with pm2 should make the same change to their own `ecosystem.config.js`: replace `script: './dist/server/standalone.js'` and `interpreter: 'node'` with `script: 'node'`, `args: './dist/server/standalone.js'`, `cwd: import.meta.dirname` and `interpreter: 'none'`. `cwd` resolves the relative `args` against the file's own directory, so `pm2 start /path/to/ecosystem.config.js` works from any directory.

- Updated dependencies [a4ee8aa]
- Updated dependencies [2f97f00]
- Updated dependencies [2f97f00]
- Updated dependencies [2f97f00]
- Updated dependencies [a4ee8aa]
  - @nocobase/app-server@1.0.0-beta.28
  - @nocobase/authorization@0.1.0-beta.10
  - @nocobase/app-plugin-authorization@0.2.0-beta.21
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.5
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.5
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.4
  - @nocobase/app-cli@1.0.0-beta.7

## 1.0.0-beta.47

### Minor Changes

- 02d5402: `@nocobase/app-cli` is now the whole application command line: it provides the `nocobase` bin and absorbs `@nocobase/nb3-cli` (command assembly, the plugin contract, plugin and Skill management) and `@nocobase/app-tools` (`dev`, `build`, `start`, `server-deps`). Neither of those two packages is published any more, and there is no compatibility period.

  - **Commands.** Standard commands leave the `app` topic: `nocobase db apply`, `nocobase config init`, `nocobase collections generate`. `app db doctor` is now `collections doctor`, `app i18n:check` is now `locales check`, and `app upload`/`app deploy` are `release upload`/`release deploy`, registered only when `package.json` sets `nocobase.cli.publishing: true`. New commands `dev`, `build`, `start`, `dist retarget` and `dist check` replace the application's `scripts/*.mjs`. `plugin skills sync` and `plugin cli-hooks` are removed; use `skills sync`. `app` now holds only an application's own commands.
  - **Discovery.** Commands are found by path: an application's `cli/commands/orders/sync.ts` answers to `nocobase app orders sync`, with no index to maintain. The bin finds the application from the nearest `package.json` (`nocobase.templateKind` for a source checkout, `nocobase.buildTarget` for a built `dist/`), or from `NOCOBASE_APP_ROOT`; applications no longer have a `cli/index.ts`. A built-in command runs without importing the application's plugins.
  - **Plugins.** A plugin's topic is its package name without the scope and `app-plugin-` prefix, so the scheduler's commands move from `schedule` to `scheduler` and the CLI example's from `demo` to `cli-example`. `defineCliPlugin` accepts `devCommands`, which a built `dist/` leaves out; the workflow plugin's `check` and `build` are development commands. Plugins declare `@nocobase/app-cli` as their peer instead of `@nocobase/nb3-cli`.
  - **Deployment.** `nocobase build` writes `dist/cli/index.js`, so `node dist/cli/index.js db apply` runs from any directory without pnpm; `dist/package.json` keeps only the `start` and `nocobase` scripts. The `migrate` and `seed` scripts it used to generate pointed at commands that no longer existed and are gone. Development tooling (`typescript`, `tsx`, `vite`, `prettier`, `tar`, `@nocobase/dev-config`) is an optional peer, so a deployment installs none of it.
  - **Templates.** Scripts are reduced to `postinstall`, `dev`, `build`, `start` and the quality checks; every other command is `pnpm nocobase <topic> <command>`. `scripts/`, `cli/index.ts` and `cli/commands/index.ts` are removed.

  Upgrading an existing application requires moving to the new layout in one step: see "Shared application scripts and commands" in the `nocobase-app-upgrade` Skill (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) for the full procedure. Messages that named `nocobase app db repair` and similar commands now name the new ids.

- 2217eb2: Remove `@nocobase/app-plugin-notification-provider` and show every notification through the Base UI toast the templates already ship. The package is no longer published, and Sonner is no longer a dependency of anything.

  - **Templates.** `client/react-providers.ts` mounts the `Toaster` from `client/components/ui/toast.tsx` once, in the `application` layer, and the account menu and language switcher call `toast.add` from `@/components/ui/toast`. A rule at the end of `client/styles.css` lifts the toast viewport above dialogs and sheets, which share its `z-50`. The plugin and `sonner` leave `client/plugins.ts` and `package.json`, and no Refine notification provider is registered.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `Toast.useToastManager()` from `@base-ui/react/toast` instead of Sonner or Refine's `useNotification()`, so they now require the application to mount a Base UI `Toast.Provider`; without one their pages fail with `Base UI: useToastManager must be used within <Toast.Provider>`. They move to `1.0.0` for that reason, which keeps an existing application's `^0.1.0` ranges, and so `pnpm nocobase plugin update`, from installing them before the toaster is in place. Hub notifications appear where the application's toaster places them rather than top-right. `sonner` and `@refinedev/core` are no longer peers.
  - **Skills.** The frontend references describe `toast.add` from `@/components/ui/toast` in place of Sonner, and each affected plugin's Skill names the toaster requirement and the error that reveals it.

  Upgrade an existing application by moving to this template release with the `nocobase-app-upgrade` Skill, which brings the new plugin ranges together with the toaster. Its "Notifications and the Base UI toast" edge case (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) lists the steps, their order, and how to verify the pages afterwards; follow the same steps when upgrading by hand.

### Patch Changes

- dbf5631: Replace the last references to command names the application command line no longer has. The Bubble reference page in each template now shows `pnpm nocobase db apply` instead of `pnpm migrate`, and comments in `@nocobase/create-app` and `@nocobase/app-client` no longer name the removed `client:inspect`.
- 8c06293: The application templates no longer carry forwarding files in `cli/`: `cli/database-command.ts`, `cli/hub-publishing.ts`, `cli/commands/i18n-check.ts` and `cli/standard-commands.ts` are gone, and `cli/commands/index.ts` now calls `createAppCommands` itself. `@nocobase/app-cli` drops the `./database-command` and `./commands/i18n-check` subpaths that existed only for those files; `./hub-publishing` remains. An existing application generated from an earlier template re-exports those subpaths, so upgrading `@nocobase/app-cli` requires the same change there: delete `cli/database-command.ts` and `cli/commands/i18n-check.ts`, and move the `createAppCommands` call from `cli/standard-commands.ts` into `cli/commands/index.ts`. The helpers behind the two removed subpaths are no longer public.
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

- dbf5631: The Default template registers the scheduler's command-line entry in `cli/plugins.ts`, so `pnpm nocobase scheduler sync` exists in a Default application as the scheduler documentation describes. The Examples and Hub templates ignore `/.env` like the Default template does, all three Docker build contexts exclude build output where builds write it — each workspace package's `dist`, not every directory named `dist` — so `@nocobase/app-cli`'s `dist` command sources reach an in-image build without an exception for them, and the agent guidance and READMEs describe the current layout: `package.json` scripts that call `nocobase`, `cli/plugins.ts`, the two scripts a built `dist/` carries, and hand-written external metadata under `database/<connection>/metadata/`.
- 757eedf: Guard unrestricted-only pages in the route guard and menus

  A page whose resolved `authz` is `'unrestricted'` — declared explicitly, or the default for a protected App or settings page that omits `authz` — is now checked through the authorization client's unrestricted requirement. Only identities with unrestricted access, such as root, can open it; for everyone else it is hidden from the App, settings and dev menus, and opening its URL shows "Access denied" without loading the page component. `AGENTS.md` describes the new rule: declare `authz` on the first page of every path, nested pages inherit it, and an omitted value no longer stops the application but defaults to unrestricted-only for protected App and settings pages and to `'skip'` for guest, optional and dev pages.

- Updated dependencies [ec92b20]
- Updated dependencies [dbf5631]
- Updated dependencies [ec92b20]
- Updated dependencies [757eedf]
- Updated dependencies [1b139b6]
- Updated dependencies [02d5402]
- Updated dependencies [ae43f41]
- Updated dependencies [8c06293]
- Updated dependencies [05af1d4]
- Updated dependencies [4adcf24]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [dbf5631]
- Updated dependencies [2217eb2]
  - @nocobase/app-cli@1.0.0-beta.6
  - @nocobase/app-plugin-authorization@0.2.0-beta.20
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.4
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.4
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.3
  - @nocobase/app-plugin-workflow@1.0.0-beta.28
  - @nocobase/app-plugin-scheduler@0.1.0-beta.9
  - @nocobase/app-server@1.0.0-beta.27
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@1.0.0-beta.24
  - @nocobase/app-plugin-i18n@0.1.0-beta.9
  - @nocobase/app-plugin-api-keys@0.1.0-beta.8
  - @nocobase/db-sqlite@0.1.0-beta.3
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.6
  - @nocobase/app-plugin-users@1.0.0-beta.11
  - @nocobase/app-plugin-ai-employee@1.0.0-beta.23

## 1.0.0-beta.46

### Minor Changes

- d18e964: Declare environment variables on the configuration section they set, list them with `pnpm config:env`, and stop shipping environment variables nothing reads.

  `defineAppConfig` takes `env`, a map from variable to a mapping relative to the section, such as `{ APP_SERVER_PORT: envInteger('port') }`. The runtime loads these above the configuration file once the sections are known, and refuses one variable declared for two different fields. `defineAuthConfig` maps `AUTH_SECRET` itself, and the templates declare the rest in `server/config/session.ts`, `server.ts`, `app.ts`, `i18n.ts`, `snowflake.ts` and `spa.ts`. `server/environment.ts` is gone and `server/config.ts` loads only the configuration file. An existing application that keeps its own `server/environment.ts` still works, since a variable mapped twice to the same field is harmless; to move over, copy the `env` of each section file from the new template version and delete the mapping file.

  `pnpm config:env`, also in a built `dist/`, lists every variable the application reads — those its sections declare, with the configuration path each sets, and those the runtime reads itself, `APP_BASE_PATH`, `APP_CONFIG_FILE` and `NOCOBASE_STRICT_STARTUP` — and whether each is set, never its value. `--json` prints the same list. `RUNTIME_ENVIRONMENT_VARIABLES` in `@nocobase/app-server/config` names the runtime-read ones.

  `APP_NAME` is gone from the Hub's `.env.example` and from the `.env` that `create-app` writes for a Hub, which used to set it to the project directory's name: nothing read it, and an application's name follows from `APP_BASE_PATH`. The commented `API_CLIENT_*` lines are gone for the same reason. The Hub template gains a test that every variable `.env.example` names is one `config:env` lists. `pnpm build` no longer copies `DB_*`, `QUEUE_*`, `REDIS_*`, `SMTP_*`, `API_CLIENT_*` and the notification provider variables into `dist/.env`; nothing reads any of them.

### Patch Changes

- f6c3cd8: Let a configuration section declare validation and the fields the browser may read, and use it to hide sign-up when the server has disabled it.

  `defineAppConfig` in `@nocobase/app-server/config` now also takes an object, `{ defaults, validate, public }`, where `defaults` is an object or a function of the runtime; the function form keeps working unchanged. `validate` may be async and reports with `ctx.error(path, message, { fix })` and `ctx.warning(path, message)`. It runs when the application starts, where an error stops the start with every problem listed, on `AppConfig.reload()`, which refuses a configuration that breaks a rule and keeps the running one, and in `pnpm config:check`, which reports each problem with code `invalid`. `defineAppDatabaseConfig` now checks that `database.default` names a configured connection and that every connection sets a dialect. `checkConnections` moved from `@nocobase/app-cli` into `@nocobase/app-server/database`.

  `public` lists leaf fields, relative to the section, that are sent to the browser in a separate `public` block of the page's runtime configuration. The browser reads them with `config.public.get('<section>.<field>')` at the same path as on the server; `config.get` never returns them and, in development, throws when asked for one, and `config.public.get` warns with the published paths when asked for one that is not. Anything not listed is never sent, and an object, function or instance cannot be listed. `i18n.defaultLocale` is now always published this way; the client still falls back to `client.i18n.defaultLocale`. `pnpm config:check` lists the published values, and its `--json` result carries them under `public`.

  `@nocobase/app-plugin-authentication` adds `defineAuthConfig` for the `auth` section, which validates the `emailAndPassword` switches and publishes `emailAndPassword.enabled` and `emailAndPassword.disableSignUp`, and `useSignUpAvailable()` on the client. The templates declare `auth` with it, their `PasswordLoginForm` hides the sign-up link and `/register` redirects to `/login` while the server refuses sign-up. An existing application keeps working but must switch `server/config/auth.ts` to `defineAuthConfig({ defaults: { ... } })` for this to take effect; until then the plugin logs a warning at startup. Copy the updated `password-login-form.tsx` and `pages/auth/register.tsx` from the new template version to get the same behavior.

- c8ddd7d: Consolidate the authorization API. Resource types are either catalog types (`settings`, `composite`, `database.collection`), whose items and actions must be registered, or record types (`page`, `user`, `notification`, `hub.app`, `hub.host`), which declare type-level actions and judge each record; there are no `*` items. Business resources become composite resources, a built-in core mechanism: every Authorization has `authz.compositeResources` (which replaces `authz.business`) and reserves the `composite` resource type, so `businessPlugin()` is gone with no replacement and `resourceTypes.add({ type: 'composite' })` throws; `defineBusinessResource` is `defineCompositeResource`, every `Business*` type is `CompositeResource*` (`CompositeResource`, `CompositeResourceBuilder`, `CompositeResourceActionBuilder`, `CompositeResourceReference`, `CompositeResourceConditions`, `CompositeResourceApi`, `BindableCompositeResourcePermission` and so on) and the grant policy is `{ type: 'composite', scopes }`. Resource types carry no `title`: they are never displayed, and the library holds no translation keys. A composite composes exactly the grants its definition lists, on any type except another composite. A data scope no longer names a `collection`: it targets the one resource its grant actions address (`dataScopeTarget(action, key)`), whose type must declare `recordAccess: true` on `resourceTypes.add`, as `database.collection` does; `define` checks this when the type is registered, and `authz.compositeResources.validate()` and first use check types registered later. The library holds no display concepts. `@nocobase/app-plugin-authorization` provides `authz.ui`, also exposed to plugin setup contexts: `ui.sections.add` for the top-level sections `pages`, `business` and `administration` and one level of subsections (with `extend: true` for a subsection another plugin owns, as workflow owns `automation` and scheduler extends it), `ui.groups.add` for right-side groups, `ui.place(ref, { section, group? })`, and `ui.defaultSection(type, section)`. `pagesPlugin` registers the `pages.page` subsection, the only one the client fills, from its route tree. The client no longer remaps the `@nocobase/authorization` namespace. `authz.settings.add` no longer takes `section`; settings items and composites are placed with `authz.ui.place`, and unplaced ones land in their type's default section "Other". Startup validation runs after every provider has booted and reports unknown subsections and groups, placements of unregistered resources and unfit data scopes, throwing in development and logging a warning in production. A resource holds at most one default-access rule: the table is unique on `(resourceType, resourceId)` as well as `key`, and a second rule raises `DefaultAccessConflictError`, answered with 409. `authorizationToken` is the only service token: `permissionSetsToken` is gone, `authz.db` is now `authz.database`, settings items are registered with `authz.settings.add` and checked with semantic actions, and rule plugins build on `@nocobase/app-plugin-authorization/server/extension`. The client exposes `AuthorizationClient.snapshot/revision/invalidate/onInvalidated` and renamed management components. Every client page route must now declare `authz` (a check or `'skip'`); nothing is inferred from the route name. The authorization migrations and seeds were edited in place, including the new `key` column on default-access rules, so existing databases must be reset and reinstalled. A stored composite grant that no longer expands — an unknown action or data scope, an invalid scope value or policy — is skipped for that grant alone instead of failing every check of the identity: it permits nothing, a direct check of its action denies with `INVALID_GRANT`, and `createAuthorization({ onInvalidGrant })` is told once, which the application plugin logs; `authz.compositeResources.validateGrant` explains a stored grant, and the plugin's startup validation scans every stored Permission Set, throwing in development and warning in production. `authz.database.collections.add` treats a re-registration with the same actions as a no-op even when its title or description differ, keeping the first and reporting a startup warning through `collections.warnings()`; only different actions throw. `authz.resourceTypes.get(type).items.add(item)` remains the generic low-level item registration that `settings.add`, `database.collections.add` and `compositeResources.define` build on.
- 91cc403: `PageContainer`, `PageHeader`, `RouteDialog`, `RouteDrawer`, `RouteChildPage` and `useRouteOverlay` now come from the NocoBase UI Library, which publishes them as the `page-container`, `page-header`, `route-dialog`, `route-drawer` and `route-child-page` components, and plugins install those instead of copying template files. They stay in `client/components/` under the same names and import paths. The template copies now match the library: exports carry explicit types, every component merges class names with `cn` from `@/lib/utils`, and the route overlays' close button is translated under `routeOverlay.close` rather than `actions.close`. Existing applications need no change; to adopt the library versions, run `npx shadcn@latest add @nocobase/page-container @nocobase/page-header @nocobase/route-dialog @nocobase/route-drawer @nocobase/route-child-page`, let it overwrite each copy you have not customized, and add `routeOverlay.close` to `client/locales/`.
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [c2aceaa]
- Updated dependencies [5537a22]
- Updated dependencies [c2aceaa]
- Updated dependencies [f6c3cd8]
- Updated dependencies [c8ddd7d]
- Updated dependencies [f3917b6]
- Updated dependencies [0b37436]
- Updated dependencies [d18e964]
- Updated dependencies [0231d46]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.22
  - @nocobase/ai-employee@0.2.0-beta.8
  - @nocobase/app-server@1.0.0-beta.26
  - @nocobase/app-cli@0.1.0-beta.5
  - @nocobase/app-plugin-authentication@1.0.0-beta.23
  - @nocobase/authorization@0.1.0-beta.9
  - @nocobase/app-plugin-authorization@0.2.0-beta.19
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.3
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.3
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.2
  - @nocobase/app-plugin-workflow@0.1.0-beta.27
  - @nocobase/app-plugin-scheduler@0.1.0-beta.8
  - @nocobase/app-plugin-users@0.1.0-beta.10
  - @nocobase/app-plugin-notification@0.1.0-beta.17
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.18
  - @nocobase/app-plugin-api-keys@0.1.0-beta.7

## 1.0.0-beta.45

### Patch Changes

- 8240685: Replace the frontend references of the application development Skill with a frontend workflow, UI guidelines and a frontend handbook under `references/frontend/`.

  `references/frontend/ui-workflow.md` is now where every change under `client/` starts: it decides between a full workflow (a design file reviewed once, then an independent acceptance review with screenshots) and a quick change (edit directly, static checks only), and says what to read at each step. `ui-guidelines.md` holds numbered Must/Should rules for page templates, overlays, states, copy and accessibility, used to design pages and to review designs and implementations. `frontend-dev.md` routes each task to a topic document in `references/frontend/references/` — pages and routes, child routes, route-first dialogs and drawers, forms, calling endpoints, tables, styling, theme tokens and presets, copy and translations, frontend tests — with complete examples. The workflow ships fill-in templates for its artifacts and a Playwright screenshot script.

  The references these documents replace are removed: `client-pages-and-routes.md`, `client-child-routes.md`, `components-and-styling.md`, `react-hook-form.md`, `header-actions.md`, `client-api.md`, `theme-tokens.md` and `themes.md`. `i18n.md` now covers server-side text, the languages the application offers, the default language and fallback, and `testing.md` points frontend testing to the new handbook. Each template's `AGENTS.md` and `CLAUDE.md` point at the new documents.

- d7543b5: Support users.initialAdmin.email for fresh installations, defaulting to admin@nocobase.com when omitted, and document every initial administrator field in the template configuration examples.
- d5a18ff: Ship a `Dockerfile` and `Dockerfile.dockerignore` with every application template. The image builds the application from its own sources with `pnpm build`, cross-targets native modules for multi-platform builds, and runs `node dist/server/standalone.js` as the `node` user without pnpm, with configuration at `/app/config.yml` and storage at `/app/storage`. Set the mount path with `--build-arg APP_BASE_PATH=...`; `.env` is not copied into the image. `--build-arg DIST=prebuilt` packages a `dist/` built beforehand with `pnpm build --target linux-<arch>` instead, after checking that it matches the image's platform, Node major and mount path, and without its `dist/.env`. Existing applications do not receive these files on upgrade: copy both from the new template version. The official Hub image is now built from the Hub template's Dockerfile, keeps its data in `/app/storage`, and no longer fails to start with `EACCES` when `HUB_STORAGE_DIR` is unset; a deployment that mounted `/app/dist/storage` should mount the same volume at `/app/storage` instead.
- Updated dependencies [d7543b5]
- Updated dependencies [441a3ef]
  - @nocobase/app-plugin-authentication@1.0.0-beta.22
  - @nocobase/app-plugin-users@0.1.0-beta.9

## 1.0.0-beta.44

### Major Changes

- 4e58fe3: Remove `@nocobase/app-plugin-install` and the install mode it existed for. Configuration is written by `nocobase app config init` before an application is started.

  The plugin redirected an application to `/install` whenever the authentication secret was the temporary one the runtime invented for an application with no configuration file. That page could never be reached from an application made by `create-app`, which always wrote a `config.yml` and so never entered install mode; it was undocumented, and a Hub-hosted application receives its configuration from the Hub instead. With the templates no longer shipping a configuration file at all, an unconfigured application has no database driver decision made either, and nothing left to serve the page with.

  `resolveAuthSecret` no longer takes the application root and no longer invents a secret. A secret generated at boot is different on every restart, which silently invalidates every session; a missing one is now an error that names the command which writes it. Applications upgrading from an earlier version remove `@nocobase/app-plugin-install` from `package.json` and drop its entries from `client/plugins.ts` and `server/plugins.ts`; applications that had come to rely on the installation page configure themselves with `pnpm config:init` instead.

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

- 1124eeb: Revert the Settings theme page and the converted theme presets.

  Theme selection returns to the header's Appearance popover, which again offers both the color mode and the theme list, and Settings → Theme is removed. The 30 presets converted from tweakcn are removed, the Compact and Spacious presets return in place of the single `default` density, and the `appearance` locale block goes back to `title`, `mode`, `preset`, `light`, `dark` and `system`. The theme references in `@nocobase/app-skills` describe the popover again, while keeping the guidance that surface and outline tokens name a layer rather than a shade.

- Updated dependencies [cda1175]
- Updated dependencies [e286e0d]
- Updated dependencies [808bf34]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [aec05e1]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [80ef702]
  - @nocobase/app-plugin-authentication@1.0.0-beta.21
  - @nocobase/app-plugin-authorization@0.2.0-beta.18
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.2
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.2
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.1
  - @nocobase/app-cli@0.1.0-beta.4
  - @nocobase/app-server@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.15
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.17
  - @nocobase/app-plugin-users@0.1.0-beta.8
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.21
  - @nocobase/app-plugin-api-keys@0.1.0-beta.6
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.5
  - @nocobase/app-plugin-notification@0.1.0-beta.16
  - @nocobase/app-plugin-scheduler@0.1.0-beta.7
  - @nocobase/app-plugin-workflow@0.1.0-beta.26

## 1.0.0-beta.43

### Patch Changes

- b00290d: Declare `tsx` and `typescript` as peer dependencies of `@nocobase/app-tools`, and stop loading the TypeScript compiler on every `pnpm dev`.

  `dev` spawns three executables it never imports — `vite`, `tsx`, and `nocobase` — and only two of them were declared. `tsx` sat in `devDependencies`, which are not installed for a consumer, so an application that installed `@nocobase/app-tools` from a registry carried no statement that it needed one. Nothing caught it: every template declares `tsx` for its own use, so the binary resolves in this repository and in any application generated from a template, and is absent only in an application that never installed it. Neither `pnpm deps:check` nor `pnpm peers:check` could have caught it either, because both read import specifiers and a spawned binary has none. Both checks now cover `packages/tools`, the package README carries a table of the executables these scripts spawn, and AGENTS.md records that a spawned tool is a dependency too.

  `typescript` moves from `dependencies` to `peerDependencies` for a different reason. It is imported directly, to parse `server/plugins.ts` without running it, while the build compiles through the application's own `pnpm exec tsc`. That is two copies, and a version split between them fails silently: the application compiles syntax the older parser then cannot read, `resolvePluginWatchIncludes` returns nothing, and editing a workspace plugin quietly stops restarting the server. **An application that does not already declare `typescript` must add it** — every template does, so an application generated from one needs no change.

  That parse is now gated as well. It can only ever name a workspace neighbour, so a `server/plugins.ts` naming none of them is answered without importing the compiler at all. Every `pnpm dev` in a generated application was loading 24 MB of TypeScript to be told there was nothing to watch. `resolvePluginWatchIncludes` is asynchronous as a result.

  `cross-spawn` and `tar` move to the workspace catalog, which also settles `tar` on a single range: `@nocobase/app-host` and `@nocobase/app-plugin-hub` were one minor version behind the four other declarations. The three templates drop their own `cross-spawn` and `tar` entries, which nothing in them has imported since these scripts moved into `@nocobase/app-tools`.

- 8f1ead4: Add `nocobase app db doctor`, which compares stored Collection metadata with the schema behind it and deletes the records whose table is gone.

  The physical schema and the Collection metadata are two records of what exists, and they can disagree: a table dropped outside a migration leaves its metadata record behind, and from then on resolving that Collection fails — including inside the migration that would recreate it, which is how the state becomes self-sustaining. Until now nothing reported it and nothing fixed it, so the only way out was deleting rows from `__nocobase_collection_metadata` by hand, which the documentation forbids for good reason.

  `ConnectionCollections.diagnose()` walks every metadata record, reports the ones whose physical table is missing as `COLLECTION_TABLE_MISSING`, and for the rest reports whatever resolving them reports. Only a missing table is marked `orphaned`, because deleting the record is then a complete fix; every other issue means the table is there and something in it no longer matches, which a migration has to reconcile.

  `db doctor` prints what disagrees per connection and exits non-zero while anything remains. `--fix` deletes the orphaned records and leaves the rest alone, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. The three templates gain a `db:doctor` script.

  `runAppCollectionsDoctor` is exported for hosts that run it themselves, and the connection selection the artifact generator already had is now shared rather than duplicated.

  The migrations reference also records why `onChecksumMismatch` defaults to `warn` and when to set `error` for a connection. The default was an implicit choice in the code, leaving a reader no way to judge whether to flip it: a checksum hashes the migration's file contents, so formatting the directory changes it and `error` would then stop the application from starting; startup runs migrations, so refusing to run turns drift into an outage on an upgrade where the compiled representation hashes differently. Nothing about the behaviour changes.

- 2ae6b2b: Ship the `nocobase-deployment` Skill with `@nocobase/app-skills`, so `nocobase skills sync` delivers it to every generated application instead of leaving it in the source repository where an application's agent never sees it. The Skill now reads the application's own README rather than repository paths, says that `pnpm build` already installs production dependencies into `dist/` and that `pnpm install --prod` there is a repair rather than a deployment step, and names both ways to enable a workflow whose deployed hash changed: **Enable new version** in workflow management, or the enable route called with the new hash. Each template's `AGENTS.md` points at the Skill next to the upgrade Skill, and the README's deployment section explains the same `pnpm install --prod` relationship.
- 77d34b6: Stop a dependency install from restarting the development server mid-way, refuse a second development server for one application root, and shorten the development shutdown budget so a restart is not force-killed.

  `package.json` was handed to the file watcher as an `--include`, so an install restarted the server on its first write and again on the later ones. The server came back against a half-installed `node_modules`, and a write arriving while it was still shutting down is where the watcher escalates SIGTERM to SIGKILL — which skips releasing the migration lock. The manifest, the lockfile and the package manager's install state are now watched here instead, and the restart waits for all of them to stay quiet, so one install produces one restart.

  A second `pnpm dev` for the same application root is refused, naming the first one's process id. Nothing else caught it: the port check advances to the next free port, and the duplicate then failed on the migration lock the first server holds, before it bound anything — an error that names neither cause nor remedy. `NOCOBASE_DEV_ALLOW_MULTIPLE=true` starts one anyway, a run that only proxies a remote backend does not take the lock, and a lock left by a killed run is taken over rather than reported.

  `APP_SHUTDOWN_TIMEOUT_MS` sets the total shutdown budget: the force exit lands on it and the HTTP drain a second earlier. `pnpm dev` supplies four seconds, inside the five the watcher waits before force-killing, so a development restart shuts down on its own and releases its locks. A deployment keeps the 30 second drain and 35 second force exit, which suit a load balancer. `resolveNodeShutdownTimeouts` is exported and `StandaloneServer` carries the resolved `shutdownOptions`.

  Checksum drift now names both ways out instead of one. `db repair` was the only suggestion, and it is the wrong one whenever the edit changed what the migration does: repair records that the source and the schema agree, so using it there makes an un-applied change look applied. The CLI and the startup log now point at `db repair` for an edit that left the schema identical and at `db redo` for one that did not.

- e612b11: Answer to `db rollback`, `db redo`, `db unlock` and `db doctor`, and stop making every shared command re-export itself from its own file.

  The four commands were added to the map `@nocobase/app-cli` hands an application, but `cli/commands/index.ts` is what the CLI actually loads, and it listed each shared command separately. A command present in the first and missing from the second answers to nothing: `pnpm db:doctor` reported `Command app:db:doctor not found`, and so did the other three. The test that was supposed to cover this asserted the wrong map — it checked what the CLI package exports rather than what this application loads, so it passed the whole way.

  `cli/commands/index.ts` now spreads the shared map instead of naming its entries, which removes the place to forget: a shared command added later is reachable without touching the template. The per-command files that only re-exported one key each are gone, and the test compares both maps rather than listing names, so a future application that hand-picks commands and misses one fails instead of shipping a command nobody can run. `cli/commands/i18n-check.ts` stays, because it also re-exports `checkAppLocales`.

  An application generated from an earlier template keeps working as it is. To reach the four commands it needs the same change: pass the shared map through in `cli/commands/index.ts`, or list the new entries alongside the existing ones.

- ffafc2a: Use unique Channel map keys for sending, test sending, runtime isolation and retries. Preserve message types separately in delivery records and reject retries after the original Channel or Provider becomes unavailable. Migrate existing Channel identities and update application configuration and integration guidance.
- ffafc2a: Replace notification configuration with named single-Provider Channels and send complete messages through a Channel-keyed map. Validate all messages before enqueueing, deliver native recipients independently, and retain retries bound to the original Channel and Provider. Simplify the test form and remove Provider instance names from delivery records with a new migration.
- a1a8690: Expire a task lock whose holder was killed, and add `nocobase app db unlock` to inspect and release one.

  A run that is hard-killed — SIGKILL, a stopped container, a lost machine — runs no cleanup, so its lock row survived it and every later run waited out the acquire timeout and then failed, until somebody deleted the row by hand. A holder now refreshes a `heartbeat_at` column every five seconds while it works, and a lock that has not been refreshed for thirty seconds is taken over by the next run, which then continues normally. The takeover is reported through `onStaleLock` and logged by the application, because it means a previous run did not shut down cleanly. A working run is never taken over: several missed beats are tolerated, so a slow database does not hand the lock to a second run.

  The lock table gains `heartbeat_at`, added in place when the table predates it. It cannot be a migration: the lock is what every migration runs inside.

  `db unlock` reports who holds each lock — the owner, when it was taken, and its last heartbeat — and releases the ones that have stopped beating. A lock that is still beating is reported rather than released; `--force` releases it anyway, which lets a second run start beside the first. It covers the migration and the seed lock together, takes `--connection` / `--all` / `--json` like the other database commands, and needs no migration or seed directory, since startup and plugins take the same locks. The three templates gain a `db:unlock` script.

  `Migrator` and `Seeder` gain `lock()`, which reads the lock without creating its table, and `unlock(options)`. `AppDatabaseTaskOperation` gains `'unlock'`, and a task result carries `lock`, `released` and `lockReason`. The exhausted-wait message now names the last heartbeat and points at `db unlock` rather than at deleting a row by hand.

- 183751a: Synchronize application Skills after installation and consolidate client and server development guidance into each template's root AGENTS.md.
- f5b066d: Point the shadcn registry at the hosted NocoBase UI Library.
- Updated dependencies [8f1ead4]
- Updated dependencies [77d34b6]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [ffafc2a]
- Updated dependencies [a1a8690]
- Updated dependencies [2ae6b2b]
  - @nocobase/db@1.0.0-beta.14
  - @nocobase/app-server@1.0.0-beta.24
  - @nocobase/app-cli@0.1.0-beta.3
  - @nocobase/app-plugin-notification@0.1.0-beta.15
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.16
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.7
  - @nocobase/app-plugin-workflow@0.1.0-beta.25

## 1.0.0-beta.42

### Minor Changes

- fa01814: Add `db apply` and `db reset`, and retire `migrate --fresh`.

  `nocobase app db apply` (`pnpm db:apply`) runs migrations and seeds as one plan, in the order startup runs them: each connection is migrated, then seeded. Only pending tasks run, so repeating it is safe. `nocobase app db reset` (`pnpm db:reset`) drops every managed schema object first and reruns both from empty; it asks for confirmation and requires `--force` in CI or a non-interactive terminal.

  `migrate --fresh` is removed and now exits with a pointer to `db reset`. It rebuilt the schema without reseeding, so it left the seed history cleared and no seed executed — the default connection recovered on the next startup, and a connection with `autoRun: false` did not.

  The `migrate` and `seed` commands are removed along with their template scripts; `db apply` replaces both. Running one half on its own is not a separate command, because both halves apply only what is pending: on an already-migrated database `db apply` applies seeds alone, and the one case it does not cover — migrating ahead of a deployment without seeding — can be served by a flag later without breaking anything.

  `runAppDatabaseTasks` accepts several task kinds in one plan through its `kind` option, which is what makes a reset correct across both kinds: one plan means a connection's schema is rebuilt by its migrations task before its seeds run.

### Patch Changes

- 709f9ed: Update Better Auth and API keys to 1.7.5 and align fresh authentication databases with provider-based account identity. Existing authentication databases must be recreated; the original account migration has changed and no compatibility migration is provided.
- d696700: Stop the `bubblegum` theme from turning settings pages into competing hues, and fix the token misuse it exposed.

  The preset was carried over from tweakcn verbatim, and upstream spends the generic surface and outline roles on decoration: `--card` was a cream 101 degrees of hue away from the pink `--background`, `--border` was `--primary` itself at chroma 0.18 against a median of 0.02 across the other thirty presets, and `--muted` was a cyan. One demonstration card and a few dividers carry that; a settings page stacking several panels over dozens of hairlines does not, and pages showed pink, cream, cyan and teal at once. Six light values are retuned — `--card`, `--border`, `--muted`, `--input`, `--sidebar-border` and `--sidebar-primary` — keeping those roles in the background's hue family and leaving the preset's colour in `--primary`, `--secondary` and `--accent`. The dark values, the radius, and every other preset are unchanged, and `THIRD-PARTY-NOTICES.md` records the deviation.

  The same pages also used tokens for something other than their role, which no neutral preset makes visible. Authorization's two page shells and four Hub pages painted the whole page with `bg-muted/20`, which is the page surface and belongs to `bg-background`; under a preset whose `--muted` is a real colour that was a film over the entire viewport. The AI employee page's read-only fields hand-rolled `bg-muted/40` instead of using the shared `Input` and `Textarea` with `disabled`, three information callouts were fixed `bg-blue-50`, and the MCP transport labels were fixed `bg-blue-100`/`bg-green-100`/`bg-amber-100`; the transports now take their three tones from the theme's chart series, which is what a preset defines to be told apart.

  Three fixed colours on settings pages are corrected while they are in hand. The AI employee page's missing-knowledge-base warning and the schedule detail page's target-issue icon named a light-mode ink with no dark counterpart, so both were close to unreadable on a dark card; they now carry one. The routes example reported a load failure in a fixed red, which is what `--destructive` is for.

  The theme authoring reference and the token reference now state the rule, so a preset converted tomorrow is checked against it.

- fa01814: Report migration and seed checksum drift as a warning instead of failing, and add `nocobase app db repair` to realign the recorded history.

  An executed migration or seed whose source has since changed no longer stops the run. `latest()`, `rollback()` and `run()` return the drift in a new `warnings` field, the CLI prints it, `--json` carries it, and startup logs it through the application logger. Set `onChecksumMismatch: 'error'` on a connection's `migrations` or `seeds` configuration, or at the top level, to keep refusing to run. A history record whose migration is missing from the sources entirely still fails regardless of the policy.

  `pnpm db:repair` rewrites recorded checksums to match the current sources, covering both migrations and seeds in one command. It previews before writing, prompts for confirmation unless `--force` is passed, supports `--dry-run` for inspection in CI, and conditions every write on the checksum it read, so a history changed in between fails rather than being overwritten. It never deletes a history record, so a repair cannot make an executed task run again.

- 7bde7bd: Add `nocobase app db rollback` and `nocobase app db redo`, so a migration corrected before its branch is merged can be re-run without resetting the database.

  Editing an executed migration changes nothing on its own: it is recorded as executed, so `db apply` skips it and the database keeps the schema the old source produced. Until now the only way forward was `db reset`, which drops every managed table and every row with it, or editing the history table by hand — which the documentation forbids, and which splits the two records of what exists: dropping a table without its metadata record leaves the Collection unresolvable.

  `db rollback` runs `down()` for the latest migration batch, newest first, and deletes its history records. The batch is the unit the history records, so a batch that mixed application and plugin migrations rolls back as one, and the confirmation lists every migration with the package it belongs to before anything runs. It fails having run nothing when a migration in the batch is irreversible or has no `down()`. `db redo` is that followed by `db apply`. Both are destructive in the same way and confirm the same way: CI and non-interactive terminals require `--force`, `--connection` and `--all` select connections as they do elsewhere, and `--json` carries the result. Seeds are not re-run, so rows a seed inserted into a table the batch recreates are not restored.

  `Migrator.rollback()` accepts `{ dryRun: true }`, which is what the confirmation is built from: it takes the lock, resolves the batch, rejects an irreversible one, and reports what a run would undo without running any `down`. `MigrationRollbackResult` gains `records` — the batch's history records in rollback order, carrying each migration's package — and `dryRun`. `AppDatabaseTaskOperation` gains `'rollback'`, which applies to migrations alone: a plan including seeds is refused, because seeds have no inverse.

  The three templates gain `db:rollback` and `db:redo` scripts. The migrations reference now documents re-running a corrected migration, states what `db:repair` is and is not for — it records that the schema already matches, so using it on a change the database never received leaves the schema wrong and nothing recording that — and lists each internal table with the command that maintains it.

- 56613b2: Ship the full shadcn/ui primitive set in `client/components/ui/`, adding 52 components from the registry alongside the existing nine, plus the `use-mobile` hook the sidebar depends on. Export `buttonVariants` from `button.tsx` for the primitives that compose it; the ESLint exceptions the registry output needs come from `createPortalConfig`, so `eslint.config.js` stays thin.

  Add the compositions shadcn documents without publishing to `client/components/`: `DataTable` with `DataTableColumnHeader`, `DataTablePagination` and `DataTableViewOptions` on TanStack Table, `DatePicker` and `DateRangePicker` on `Popover` and `Calendar`, and the `Typography*` prose primitives, with their strings in the application locales.

  Add `client/pages/reference/`, worked source for building application UI: an `examples/` group of eight complete business screens on mock data — a dashboard, orders, customers, a product form, an inbox, a survey, team settings and a schedule — and a `components/` group with one page per shadcn/ui primitive, both sharing the frame in `shared.tsx`. An example owns a folder holding its page beside the mock data that page reads, as `examples/orders/orders.tsx` beside `orders.data.ts`, so the screen and its records move together.

  Nothing routes these pages. They exist to be read and copied, so a production build never reaches them and no user sees one; `tests/logic/client-routes.test.ts` fails if a reference page reaches the router. Their wording sits beside them in `client/pages/reference/locales/` rather than in `client/locales/`, which keeps 115 KB of strings nothing renders out of every build. `tests/logic/locale-coverage.test.ts` fails on a key only one language has, and `tests/components/reference-pages.test.tsx` renders all of them against the English wording so a page that throws or leaves a placeholder unsubstituted fails the suite.

- dd0e02c: Use Execa to manage development process trees, preserve cleanup on repeated termination signals and launcher exit, and report startup progress. Remove automatic native watcher probes; polling is now explicitly configured.

  Exclude installed dependencies from server file watching, including pnpm dependencies outside the application's directory.

- ea91af0: Load the application's TypeScript compiler through a file URL so full Skills synchronization works on Windows, and preserve compiler loading errors instead of reporting them as a missing installation.

  Use directory junctions and normalize glob paths in the application template tests so they run on Windows without elevated symbolic-link privileges.

- ca3188e: Stop formatting the generated Collection artifacts under `database/<connection>/collections/`.

  Each template's `.prettierignore` now names that path. The artifacts are written by `pnpm collections:generate` through a stable serializer so that `pnpm collections:generate --check` can regenerate them and compare byte for byte; Prettier collapses their short arrays and objects onto single lines, which made that check report them as out of date when nothing about the schema had changed.

- 56613b2: Index `client/pages/reference/` so an agent can find the right page instead of listing the directory. A new `README.md` there maps the screen being built to the example page and the blocks inside it, and the interaction needed to the component page that demonstrates the primitive, with the Base UI API detail each one is easy to get wrong; every example page now opens with a module comment naming the patterns it holds, the component or block holding each one, and the parts that are demonstration filler.

  The application development Skill points at that README and turns "read a worked page" into ordered steps: pick the page from the table, read its header, open only the blocks the task needs, check the primitives exist, copy the skeleton without the mock data or frame, and move the strings into the application locales. Its components reference gains a section on Base UI composition — `render` in place of `asChild`, `data-icon` on icons beside text, grouped menu items, nullable `onValueChange` values — and a table of the compositions the template ships in `client/components/`, including that `toast.add` needs a `Toaster` the shell does not mount.

- d4783c2: Guide application agents to scope formatting, lint, type checking, tests, builds, and runtime verification to affected files, projects, or packages, expanding checks only when the impact requires it.
- fc34a66: Exclude `.agents/skills/` and `.claude/skills/` from ESLint and Prettier. Skills are prose written for agents to read rather than source to reflow, an application's copies are replaced wholesale by `skills:sync`, and `.claude/skills/` holds symbolic links into `.agents/skills/` — so formatting through one checked the same file twice and wrote the result back into the directory it points at.
- ca3188e: Run the CLI-backed package scripts through `tsx ./cli/index.ts` directly instead of through `pnpm nocobase`.

  `db:apply`, `db:reset`, `db:repair`, `collections:generate`, and Default's `upload` and `deploy` were each defined as `pnpm nocobase app <command>`, so running one started a second `pnpm run` inside the first. Both layers report a failure, which turned the single intended non-zero exit of `collections:generate --check` into two `ELIFECYCLE` lines and made it read as two failures. Each script now names the entry point it runs, and `pnpm nocobase <topic>` remains the way to reach a command that has no script of its own.

- f5b066d: Move zod to runtime dependencies so application deployments include it.
- ca3188e: Publish the `database/` directory by part rather than whole, so generated Collection artifacts stay out of the tarball.

  `files` listed `database`, and npm applies that whitelist ahead of every ignore file, so whatever `pnpm collections:generate` had written under `database/<connection>/collections/` was published with the template. Those files are a snapshot of one machine's database, down to the dialect's physical types and Oracle's generated sequence names, so what a template shipped depended on whether someone had run the generator locally and against what. Neither `.gitignore` nor `.npmignore` could take them back out. `@nocobase/app-template-examples` was carrying 214 such files, 1.1 MB, from an Oracle database, in a template whose `config.example.yml` offers SQLite.

  `files` now names `database/tsconfig.json`, `database/*/migrations/**` and `database/*/seeds/**`, plus Examples' `database/externalCrm/collections/**`, which is the metadata source for an external connection rather than generated output. Each template also ignores its managed connections' collections directories, and `create-app` writes the same entry into a generated application.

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

- Updated dependencies [709f9ed]
- Updated dependencies [d696700]
- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [38e5253]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [ea91af0]
- Updated dependencies [3187ace]
- Updated dependencies [d4783c2]
- Updated dependencies [095319c]
- Updated dependencies [d696700]
- Updated dependencies [5380642]
- Updated dependencies [c5f4438]
- Updated dependencies [3187ace]
- Updated dependencies [38e5253]
- Updated dependencies [38e5253]
  - @nocobase/app-plugin-authentication@0.1.0-beta.20
  - @nocobase/app-plugin-api-keys@0.1.0-beta.5
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.20
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.15
  - @nocobase/app-plugin-authorization@0.2.0-beta.17
  - @nocobase/app-plugin-scheduler@0.1.0-beta.6
  - @nocobase/db@1.0.0-beta.13
  - @nocobase/app-server@1.0.0-beta.23
  - @nocobase/app-cli@0.1.0-beta.2
  - @nocobase/nb3-cli@1.0.0-beta.11
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.1
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.1
  - @nocobase/app-plugin-notification@0.1.0-beta.14
  - @nocobase/app-plugin-users@0.1.0-beta.7

## 1.0.0-beta.41

### Patch Changes

- 43592e9: Support users.initialAdmin credentials for fresh installations, preserving legacy defaults when omitted and assigning root permission to the configured administrator without resetting existing accounts.
- 43592e9: Expose a read-only config.get() reader and service container to migration and seed callbacks. Inject application configuration snapshots for startup and CLI database tasks and document configuration and rollback semantics.

  Restrict application database task service access to the ID generator and reuse the templates’ application factory for CLI migrations and seeds. CLI tasks share the application database manager and dispose application and scope resources without booting providers or triggering autoRun.

  Simplify createAppCommands to one options object with lazy rootDir-based runtime and application discovery and optional factory overrides.

- Updated dependencies [4ffcbc2]
- Updated dependencies [43592e9]
- Updated dependencies [43592e9]
- Updated dependencies [c3fb653]
  - @nocobase/app-plugin-workflow@0.1.0-beta.24
  - @nocobase/app-plugin-scheduler@0.1.0-beta.5
  - @nocobase/app-plugin-authentication@0.1.0-beta.19
  - @nocobase/app-plugin-authorization@0.2.0-beta.16
  - @nocobase/db@1.0.0-beta.12
  - @nocobase/app-server@1.0.0-beta.22
  - @nocobase/app-cli@0.1.0-beta.1

## 1.0.0-beta.40

### Patch Changes

- 5e3c802: Extract shared application development and build tooling into app-tools and runtime CLI commands into app-cli. Keep template entry points and application composition local, preserve supported commands and development restart behavior, and document customization and upgrade boundaries.

  Remove the application client and server inspection commands, their development-only CLI registration, and related guidance.

- 9f52fc6: Correct route authorization guidance to use the existing authz field instead of the removed access field.
- 5e3c802: Isolate client inspection and file-watching test caches from running Vite development servers to prevent missing lazy dependency chunks. Document cache ownership for auxiliary Vite instances.
- 8124b03: Mirror every synchronized skill into `.claude/skills/` as a relative symbolic link, so Claude Code discovers the skills an application's NocoBase packages ship. Claude Code reads only `~/.claude/skills/` and `<project>/.claude/skills/`, so a synchronized `.agents/skills/` was invisible to it while globally installed NocoBase 2 skills stayed available. Removing a package or a skill drops its link, application-owned entries are left alone, and a real directory occupying a `nocobase-` name is reported rather than overwritten. Ignore the generated mirror in the template and generated `.gitignore` files alongside `.agents/`.
- 5e3c802: Clear stale route loading errors when a subsequent component load succeeds so mounted routes recover after loader updates.
- 5e3c802: Restart development processes when .env or .env.local changes, reloading client and server environment configuration while preserving shell overrides and strict startup behavior.
- 5e3c802: Replace template development forwarding files with a single dev entry and a direct proxy helper import. Expose the dev lifecycle through the tools launcher and keep development implementation modules and tests inside app-tools.

  Consolidate standalone server dependency operations into one template entry and keep build utility implementations and exports private to app-tools.

  Organize template scripts by purpose and remove redundant test:all, refine, template pack:check, and plugin:skills:sync shortcuts. Keep the application CLI entry and legacy CLI compatibility command unchanged.

- Updated dependencies [5e3c802]
- Updated dependencies [8124b03]
  - @nocobase/app-cli@0.0.2-beta.0
  - @nocobase/nb3-cli@1.0.0-beta.10

## 1.0.0-beta.39

### Patch Changes

- b2a37a7: Show menu labels and interactive group navigation immediately on hover in collapsed desktop sidebars, with no group popover closing delay.
- b2a37a7: Persist desktop sidebar collapse state under one origin-wide LocalStorage key shared by application, settings and developer layouts.
- e819ad3: Make the application tests shipped with templates runnable after scaffolding with a custom project name and installed npm packages, and document how to keep these tests portable.

## 1.0.0-beta.38

### Patch Changes

- 71d159c: Preinstall editable File Registry components and their OOXML client dependency in the Default template so applications can reuse authenticated DOCX, XLSX and PPTX previews. Clarify component reuse, dependency ownership and separate Skill/UI upgrade steps in the file and application development guidance.

  Keep the shared file preview dialog wide on desktop and within the viewport on small screens, and normalize Date metadata in its refresh key for strict application linting.

- 836014a: Synchronize the shared layout containers and AppLayout organization with Examples while preserving template branding and Hub navigation ordering. Update application guidance for the shared layout components and layout-owned permission checks.
- Updated dependencies [71d159c]
- Updated dependencies [4b3bcfe]
- Updated dependencies [4694f66]
- Updated dependencies [4b3bcfe]
  - @nocobase/app-plugin-file@0.1.0-beta.15
  - @nocobase/app-plugin-scheduler@0.1.0-beta.4
  - @nocobase/app-plugin-workflow@0.1.0-beta.23

## 1.0.0-beta.37

### Patch Changes

- 0cd728d: Declare Hono as a runtime dependency so generated application server routes can resolve it after deployment.
- f93f147: Remove the default SQLite driver dependency from application templates. Application creation supplies the database driver selected by --dialect, defaulting to SQLite.
- Updated dependencies [c175bef]
- Updated dependencies [8f5eacf]
- Updated dependencies [8f5eacf]
- Updated dependencies [8f5eacf]
- Updated dependencies [8f5eacf]
- Updated dependencies [8f5eacf]
  - @nocobase/app-plugin-workflow@0.1.0-beta.22
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.18

## 1.0.0-beta.36

### Patch Changes

- 64b3fdb: Separate authorization services from application integration: the library provides decisions, permission-set and access-rule services, store contracts and handlers; the application plugin owns database adapters, migrations, identities and management UI.

  Add configurable root and default permission sets, protected-set metadata, transaction-bound service APIs, and integration with user management and Hub roles. Add database authorization for explicitly registered collections through Repository policies, plus a runnable example plugin.

  Provide a permission-set workspace with routed editing and user assignments, nested resource groups, field and record-scope controls, and a permission inspector. Localize management UI and request-specific resource labels. Application routes may declare signed-in access without a page grant.

  Migration ownership changes inline the existing table definitions in the application plugin. This changes the checksums of previously executed migrations; upgrade compatibility must be resolved before deploying to an existing database.

- 64b3fdb: Support entry-level parent references for settings routes contributed by different plugins. Preserve route ownership and localization while resolving nested groups independently of plugin order.

  Split default access, sharing rules and restriction rules into application plugins that own management endpoints, stores, migrations and UI. Keep pure authorization rules and Store contracts in the authorization library and move permission-set management HTTP handlers to the application plugin. Update all application templates to explicitly compose the new plugins. The migration ownership change assumes a fresh installation.

- 64b3fdb: Install page authorization automatically alongside permission sets and database authorization in createAppAuthorization. Remove explicit pages() installation from application configuration; the Default, Examples and Hub templates now configure only optional access-rule plugins. Page grants and route access behavior remain unchanged.
- 64b3fdb: Allow development sign-in through localhost and 127.0.0.1 on the allocated backend port. Preserve existing Better Auth trusted origins and application configuration; only augment the local development backend environment.
- 64b3fdb: Remove Refine from client authorization checks. Use `AuthorizationClient.can({ resource, action })` instead of the removed two-argument signature, and import `useCan` from `@nocobase/app-plugin-authorization/client`. Migrate page guards, navigation, and notification visibility while preserving session isolation and realtime permission invalidation.

  Remove the Refine access-control configuration and legacy global authorization client accessors. Resolve the application-owned client through `useAuthorizationClient()` or `authorizationClientToken`. Settings actions now revoke stale access immediately; route checks no longer bypass the authorization page or translate Refine CRUD action names.

  Unify route authorization under `authz: 'skip' | { resource: { type, id }, action }`. Normalize default rules during registration and share them across page guards, navigation, permission discovery, and inspection. Remove the legacy `access` field and string resource adapter.

  Limit settings action checks to the actions each page uses, keep the permission-set action helper internal, and avoid rebuilding navigation twice when selecting a route.

- 64b3fdb: Move default user permission-set integration into the Users plugin and remove duplicated template providers. Add application-owned preset title metadata for client-side localization without overwriting custom names. Preserve Hub's custom role scope and share searchable assignment selection between user creation and editing.
- fe564d9: Add opt-in strict startup verification that propagates job import failures and exits development and production processes on startup failure.
- 64b3fdb: Unify grantable resource registration through getResource(type).items and separate recursive display groups. Move authorization settings to module-qualified items under the built-in settings resource, replace the database collections registration entry point, and preserve page navigation groups in the resource picker. Existing authorization settings grant records are not migrated.

  Replace the permission-set list and separate detail view with a collapsible, searchable sidebar and routed permission configuration and user-assignment tabs. Keep edits in the workspace with save/discard controls and protected-set restrictions. Present registered resources in an expandable tree with searchable field configuration in a local floating panel, and toggle simple permissions directly between full access and no grant.

- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [fe564d9]
- Updated dependencies [fe564d9]
- Updated dependencies [64b3fdb]
- Updated dependencies [0f17c1b]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/app-plugin-authorization@0.2.0-beta.15
  - @nocobase/app-plugin-users@0.1.0-beta.6
  - @nocobase/app-plugin-notification@0.1.0-beta.13
  - @nocobase/app-server@1.0.0-beta.21
  - @nocobase/app-plugin-authz-default-access@0.1.0-beta.0
  - @nocobase/app-plugin-authz-sharing-rules@0.1.0-beta.0
  - @nocobase/app-plugin-authz-restriction-rules@0.1.0-beta.0
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.17
  - @nocobase/app-plugin-api-keys@0.1.0-beta.4
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.4
  - @nocobase/app-plugin-scheduler@0.1.0-beta.3
  - @nocobase/app-plugin-workflow@0.1.0-beta.21
  - @nocobase/queue@0.1.0-beta.7

## 1.0.0-beta.35

### Patch Changes

- e9da3c2: Resolve installed official database drivers asynchronously from application configuration before provider registration or standalone database tasks. Configure only the needed dialects and install their optional peer packages in application dependencies. Preserve explicit driver registrations and synchronous core manager APIs; direct core consumers continue to register drivers explicitly. Standard development and test loaders require no synchronous ESM compatibility configuration.
- Updated dependencies [c84bfe8]
- Updated dependencies [e9da3c2]
- Updated dependencies [9628cdd]
- Updated dependencies [7542686]
  - @nocobase/db@1.0.0-beta.11
  - @nocobase/app-server@1.0.0-beta.20
  - @nocobase/app-plugin-workflow@0.1.0-beta.20
  - @nocobase/app-plugin-scheduler@0.1.0-beta.2
  - @nocobase/app-plugin-authorization@0.2.0-beta.14

## 1.0.0-beta.34

### Minor Changes

- e13ed84: Unify application directory fields and path helpers in AppPaths, shared by configuration factories, runtime and Application. Replace ConfigPaths and runtime.configPaths with AppPaths and runtime.paths, and construct applications through createAppFromRuntime so Host logging policy and the runtime application reference are wired consistently.

  Standalone applications declare their deployment root separately from their code root. Configuration and default persistent storage use that deployment root in both source and compiled execution. Explicit storage paths take precedence over HUB_STORAGE_DIR, and embedded applications retain Host-provided volumes.

  Standardize Hub storage and expanded releases on the hub, host and apps layout, remove legacy layout detection and offline storage migration commands, and replace appDeploymentsDir with appRevisionsDir. Expanded releases use appRevisionsDir/<appId>/<sha256>; standalone discovery records the selected revision. Consumers must update removed path and storage APIs and configure existing data locations explicitly before adopting this release. Rebuild application artifacts with the updated runtime and templates.

### Patch Changes

- a255f91: Use the Compact theme by default across application templates while preserving configured defaults and saved browser preferences. Label the other theme Spacious instead of Default to avoid confusing its name with the default selection. Update theme development guidance.
- e55b17d: Add localized header tooltips for component examples and settings, plus the Examples notification entry, and open appearance and account panels immediately on hover using the built-in shadcn behavior. Preserve click, touch, keyboard, and default dismissal behavior; close the account menu when selecting a language.
- 00362cf: Report a reused Hub deployment honestly. A repeated `app deploy` for the same Release and configuration is answered from the earlier idempotent request, so the Hub now returns `reused` and the deployment's `createdAt` with the accepted operation, and the CLI reports that field and warns that nothing was deployed now instead of printing the same success line as a new deployment. Existing retries keep their exit code; only the output changes.
- e13ed84: Organize Hub storage by ownership, add explicit managed revision and log directories, retain legacy layouts, and provide an offline migration preview and copy workflow. Keep standalone Hub data outside build output and place template build archives under storage/exports with matching publishing defaults.
- e13ed84: Wait for artifact upload streams to close before publishing returns, preventing unhandled file errors when a Hub response or network failure arrives before the upload body is consumed.
- 8607909: Update agent-annotations to 0.1.9 so the development annotation toolbar remembers its collapsed or expanded state across page reloads.
- e13ed84: Make development logs concise and application-scoped while retaining structured file diagnostics. Route configuration and authentication diagnostics through application logging, reduce routine startup and request noise, distinguish optional AI Skill directories from missing configured paths, and align development console settings across templates. Document that deployed applications need rebuilding to adopt the current logging protocol.
- 64733b6: Clarify that useRouteOverlay must run in a descendant of the intended overlay, with complete usage examples and guidance on avoiding the parent context in nested overlays.
- e13ed84: Persist per-deployment phase and failure logs and expose application runtime logs in Hub with scoped access, incremental reading, retention, and independent file and console outputs.

  Unify runtime logging configuration and source routing, merge default outputs into app files, connect workflow diagnostics with execution identities, and preserve legacy configuration and historical log readability.

  Enforce hosted capture policy, declare the Host server runtime peer, merge paged source logs chronologically with bounded opaque cursors, and preserve correlation and error details when truncating oversized records. Handle expired scans explicitly in the Hub viewer and downloads.

  Route HTTP request logs to separate request files by default in all application templates.

- Updated dependencies [e0c4b3d]
- Updated dependencies [e13ed84]
- Updated dependencies [78e3c42]
- Updated dependencies [5f92529]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [00362cf]
- Updated dependencies [9e3bbee]
- Updated dependencies [e13ed84]
- Updated dependencies [e13ed84]
- Updated dependencies [25cf9f6]
- Updated dependencies [49a7890]
  - @nocobase/app-plugin-scheduler@0.1.0-beta.1
  - @nocobase/queue@0.1.0-beta.6
  - @nocobase/db@1.0.0-beta.10
  - @nocobase/app-server@1.0.0-beta.19
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.14
  - @nocobase/app-plugin-file@0.1.0-beta.14
  - @nocobase/app-plugin-workflow@0.1.0-beta.19
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.16
  - @nocobase/app-plugin-authentication@0.1.0-beta.18
  - @nocobase/app-plugin-notification@0.1.0-beta.12
  - @nocobase/app-plugin-install@0.1.0-beta.9

## 1.0.0-beta.33

### Minor Changes

- 60fa139: Add streamed, checksum-verified Hub release uploads, persistent upload and deployment retry identities, explicit upload-and-deploy requests, and App CLI upload/deploy commands. Reuse existing upload-release and deploy authorization actions and expose minimal deployment status for CI. Preserve historical releases during canonical checksum migration. Normalize permissions returned by the generic API key service.

  Support optional runtime configuration files for deploy and upload-with-deploy, with bounded streaming transport, existing configuration reuse, and configuration-aware retry checks.

  Reject upload-and-deploy requests that cannot return a publishing deployment, including CLI calls without waiting. Correct the unmerged publishing migration rollback.

### Patch Changes

- 60fa139: Check the status of reused upload-and-deploy operations even without waiting. Report failed or cancelled deployments as failures and unconfirmed results as unknown, while preserving asynchronous acceptance for pending operations.
- 365a9fe: Complete English and Chinese translations for authentication, route feedback, authorization, shared controls, File and Notification Registry components, and development examples. Use concise semantic keys consistently for the new translations. Resolve AI Registry copy from the active language and localize development navigation and section headings. Translate MCP configuration guidance, tool drawer labels, and transport descriptions.
- 60fa139: Include upload and deploy package scripts that forward arguments to the existing Hub publishing CLI, and document their usage from the application root.
- 365a9fe: Translate application shell copy, settings and development empty states, return links, and header action labels using the application locale and its configured fallback chain.
- 60fa139: Validate Hub publishing response envelopes, release and deployment IDs, and deployment statuses. Report malformed success responses and unknown statuses as unconfirmed outcomes with exit code 3, including when waiting is disabled.
- 60fa139: Read Hub publishing defaults from the App root .env for upload and deploy commands, with command flags and process environment taking precedence. Ignore local credentials in version control.
- f5b066d: Include the tests directory in the published application templates.
- 60fa139: Reject configured upload retries that omit the original deployment configuration and report known failed or cancelled deployment retries as CLI failures even without --wait.
- 60fa139: Remove the ambiguous app publish alias. Use app upload to upload releases and app deploy to deploy existing releases; update CLI guidance accordingly.
- 26ac480: Add code-defined Cron scheduling with timezone support, transactional synchronization, and stable schedule identities. Applications and plugins register schedules with `SchedulerService.defineSchedule(definition)` and execution targets with `registerTarget()` during provider registration or boot.

  Route scheduled jobs and workers through the application's configured logical queue, with an adapter-neutral schedule store. Keep the upstream queue dependency unmodified and store queue and scheduler timestamps compatibly with their adapters while preserving absolute instants.

  Move queue storage migrations from Scheduler into the queue library, which resolves configured database connections and physical tables. Assemble these sources centrally in app-server for startup and CLI commands, rejecting overlapping active queue tables before execution. Support immutable target parameters, shared migration history and locks, upstream-compatible physical schemas, and read-only execution conditions that leave skipped migrations unapplied.

  Track idempotent occurrences through the target's final outcome, including asynchronous Workflow completion and recovery with stable run references. Target registration returns a completion-reporting handle scoped to that target; long-running executions can report completion without a fixed scheduler observation timeout.

  Provide an authorized, read-only schedule management page and API with paginated schedules, trigger counts, execution history, and separate schedule and execution statuses. Register `pnpm nocobase schedule sync` as a global CLI command and integrate it into all application templates.

  Include application examples for custom task targets and scheduled Workflows, and agent guidance for schedule definition, target selection, asynchronous execution, diagnostics, and recovery.

  Keep the database manifest CLI entry available before compilation so fresh workspace installs link the command required by package builds.

  Declare the OpenTelemetry dependencies referenced by the upstream queue declarations so consumers can typecheck published Server APIs without enabling tracing or skipping library checks.

- 60fa139: Wait for the final deployment result by default in app deploy and app upload --deploy. Support --no-wait for asynchronous acceptance, preserve explicit --wait compatibility, and keep upload-only commands independent of deployment polling.
- Updated dependencies [d4ca00e]
- Updated dependencies [365a9fe]
- Updated dependencies [365a9fe]
- Updated dependencies [ec93611]
- Updated dependencies [60fa139]
- Updated dependencies [21d3ed4]
- Updated dependencies [24e771f]
- Updated dependencies [60fa139]
- Updated dependencies [26ac480]
- Updated dependencies [365a9fe]
- Updated dependencies [d4ca00e]
- Updated dependencies [60fa139]
- Updated dependencies [60fa139]
- Updated dependencies [d4ca00e]
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.13
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.15
  - @nocobase/app-plugin-api-keys@0.1.0-beta.3
  - @nocobase/app-plugin-authorization@0.2.0-beta.13
  - @nocobase/app-plugin-file@0.1.0-beta.13
  - @nocobase/app-plugin-notification@0.1.0-beta.11
  - @nocobase/app-plugin-users@0.0.2-beta.5
  - @nocobase/app-plugin-authentication@0.1.0-beta.17
  - @nocobase/app-plugin-i18n@0.1.0-beta.8
  - @nocobase/db@1.0.0-beta.9
  - @nocobase/app-plugin-scheduler@0.1.0-beta.0
  - @nocobase/queue@0.1.0-beta.5
  - @nocobase/app-server@1.0.0-beta.18
  - @nocobase/app-plugin-workflow@0.1.0-beta.18
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.3

## 1.0.0-beta.32

### Patch Changes

- 4349a40: Preserve navigation group expansion when switching pages in the application, Settings, and Dev tools.
- d86f6aa: Synchronize agent skills from direct NocoBase package dependencies with the new skills:sync command while preserving plugin:skills:sync compatibility, and share application development and upgrade skills through @nocobase/app-skills across all application templates.

  Add package:remove to uninstall a NocoBase dependency and clean up its synchronized skills and ownership records, reusing plugin unregistration for plugin packages. Document the removal workflow in application templates and the shared development and upgrade skills.

- 028dd7c: Use host-provided peers for shared database types, authorization errors, service tokens, cache registries, and repository filter metadata. Declare their production providers in all application templates so deployments with automatic peer installation disabled retain the required runtime packages. Document the provider contract for generated plugins.

  Existing applications upgrading these packages must add compatible versions of their required shared peers to production dependencies: @nocobase/db, @nocobase/service-provider, @nocobase/repository-input, @nocobase/authorization, @nocobase/caching, @nocobase/i18n, and @nocobase/queue for the standard server stack, plus @nocobase/ai-employee when using its plugin. Update the lockfile and verify the production install; peer declarations do not remove incompatible historical versions automatically.

- Updated dependencies [d86f6aa]
- Updated dependencies [028dd7c]
  - @nocobase/nb3-cli@1.0.0-beta.8
  - @nocobase/ai-employee@0.2.0-beta.6
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.14
  - @nocobase/app-plugin-authentication@0.1.0-beta.16
  - @nocobase/app-plugin-authorization@0.2.0-beta.12
  - @nocobase/app-plugin-users@0.0.2-beta.4
  - @nocobase/app-server@1.0.0-beta.17
  - @nocobase/authorization@0.1.0-beta.7
  - @nocobase/db@1.0.0-beta.8
  - @nocobase/queue@0.1.0-beta.4

## 1.0.0-beta.31

### Patch Changes

- 1fea79a: Refresh permission snapshots, navigation, and route guards when sessions or permissions change, and discard obsolete permission responses without requiring a browser reload. Support explicit type:id domain resources in client access checks without rewriting their actions.
- 1fea79a: Show localized sign-out errors instead of silently refreshing an active session after an API or network failure.
- Updated dependencies [415d763]
- Updated dependencies [1fea79a]
  - @nocobase/app-server@1.0.0-beta.16
  - @nocobase/app-plugin-authorization@0.2.0-beta.11

## 1.0.0-beta.30

### Patch Changes

- 489d08a: Read settings navigation from the existing application runtime and remove the redundant settings route context from template headers.
- 9b6c645: Add the PageContainer component from the Examples template to the Default and Hub templates.

  Require PageContainer when writing page components in all three application development Skills, and align page and child-route examples with the shared container.

- Updated dependencies [9131230]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.13
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.12

## 1.0.0-beta.29

### Patch Changes

- d927494: Align shared application tooling and dependency declarations with Default while preserving Examples demonstrations and Hub management features. Remove duplicate and unused dependencies, correct repository metadata, and remove obsolete global OpenSSL options from Examples.

  Add Default's Users role scope, permission seed, and complete API Keys authentication integration to Examples. Remove unused workflow, notification, and heartbeat configuration and demonstration routes from Hub. Provide an explicit Playwright entry for the optional AI server test in Default and Examples, using the current API and a real test user's API key.

  Restore the shared Settings surface in Hub so its registered API Keys page is reachable for authorized users. Show the Settings entry only when an accessible navigation page exists across all three templates, correct stale template development and upgrade guidance, and resolve test dependencies through public package exports instead of monorepo-only source paths.

- f5b066d: Increase the compact theme's base corner radius from 0.25rem to 0.375rem for softer corners on controls and containers.
- 89955c5: Upgrade better-sqlite3 to ^13.0.3 and keep its dependency declaration in @nocobase/db-sqlite only. Remove redundant test dependencies from consumers so they use the same SQLite driver as applications.

  Preserve the bundled musl binary when building applications for Alpine Linux.

- 92c355f: Add build command help that exits before loading build dependencies or changing deployment artifacts. Record deployment target metadata even when no native modules are present, detect musl for current-machine Linux builds, and document the platform and Node fields available for deployment checks.
- Updated dependencies [6acf3bc]
- Updated dependencies [d927494]
- Updated dependencies [6acf3bc]
- Updated dependencies [89955c5]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.12
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.2
  - @nocobase/app-plugin-users@0.0.2-beta.3
  - @nocobase/app-plugin-api-keys@0.1.0-beta.2
  - @nocobase/app-plugin-workflow@0.1.0-beta.17
  - @nocobase/app-plugin-notification@0.1.0-beta.10
  - @nocobase/db-sqlite@0.1.0-beta.2
  - @nocobase/app-plugin-authentication@0.1.0-beta.15
  - @nocobase/app-plugin-file@0.1.0-beta.12

## 1.0.0-beta.28

### Patch Changes

- d3429aa: Deduplicate dependencies during template upgrades and resolve stale dependency type conflicts. Replace outdated migration documents with upgrade Skill guidance based on template differences and application state, preserving migration history and user-authored operational notes. Check application code and configuration before proposing plugin removal, and obtain user confirmation before removing unused dependencies and registrations.
- Updated dependencies [11c276a]
- Updated dependencies [7c0ec03]
- Updated dependencies [7c0ec03]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.11
  - @nocobase/app-plugin-workflow@0.1.0-beta.16

## 1.0.0-beta.27

### Minor Changes

- 1a85a86: Add route breadcrumbs, nested child pages, and reusable page headers to the client and application templates.

### Patch Changes

- 63db898: Reorganize application database guidance around complete configuration factory examples. Clarify YAML overrides and SQLite paths, managed and external connections, default database selection, and verification that distinguishes reads from migrations. Keep driver installation and type inference details in troubleshooting guidance.
- 63db898: Exclude the application's complete build output from Vite file watching to prevent EMFILE errors after a build, while preserving hot updates for linked workspace dependencies.

  Check native file watching before development startup, fall back to polling with agent annotations disabled when native watchers are unavailable, and poll application configuration files so watcher resource errors no longer crash the development process.

- 63db898: Add `defineAppDatabaseConfig` to infer connection types from the drivers returned by a runtime configuration callback. Application templates now directly export this helper without explicit factory annotations, driver type maps, or `satisfies` clauses. Keep declaration emission but use full TypeScript inference for application server builds; library packages retain isolated declaration checking.
- a60decd: Require an explicit absolute baseDir for Server plugins and resolve migrations, seeds, jobs, and package metadata from the loaded plugin copy. Generate and validate database task manifests during builds so TypeScript and JavaScript share source checksums, with verified legacy JavaScript history conversion and synchronized plugin scaffolding and application templates.
- 63db898: Add a `database connections` reference to the application development Skill, covering how to switch the database and add a connection.

  Nothing documented this. `database-and-data.md` states in its first line that it is about reading and writing rows at runtime, and `migrations.md` covers per-connection migrations without saying how a connection comes to exist — so of the eight dialects the runtime supports, only SQLite was reachable from the documentation.

  The new page covers why a dialect is registered in `server/config/database.ts` rather than configured in `config.yml`, the four steps to switch the default connection, a table of every dialect with its package, native driver, default port and connection fields, which drivers install a native binary and which do not, and the fact that switching does not carry data across. It is routed from `SKILL.md` and `AGENTS.md` in each template.

  It also shows how to configure `kingbase`, `oceanbase` and `dameng`, whose connection shapes `@nocobase/db` does not declare, by naming them on `AppDatabaseConfig`.

- e067113: Depend on one zod major, so a deployment can resolve better-auth

  An application that installed both the AI employee plugin and the API keys plugin failed to start with `z.ipv4 is not a function`, thrown while loading `@better-auth/core`. Nothing in better-auth was wrong: the AI employee packages asked for `zod: ^3` while better-auth asks for `^4`, and a deployment installs `dist/` with `nodeLinker: hoisted`, where one version of a package takes the root slot and the rest are nested underneath whoever depends on them. zod 3 won the root, which forced better-auth's whole subtree to be nested, and a `@better-auth/core` that ended up next to the root zod bound to the wrong major.

  The same collision has a second failure mode that is harder to read. `@better-auth/api-key` declares `@better-auth/core`, `better-call`, `jose`, `kysely` and `nanostores` as peer dependencies, and a deployment sets `autoInstallPeers: false` so it installs none of them. It works anyway when better-auth's dependencies hoist to the root, because the peers are then sitting where the resolver looks; it stops working the moment the zod conflict pushes them down into `node_modules/better-auth/node_modules`, and the application fails with `Cannot find package '@better-auth/core'`.

  So the fix is not to declare better-auth's internals somewhere. `@nocobase/ai-employee` never imported zod at all and no longer declares it, `@nocobase/app-plugin-ai-employee` moves to zod 4, and all three templates and the plugin now take it from the `zod` catalog entry, so one version is what an application gets. Its schemas use `z.object`, `z.string`, `z.number`, `z.array`, `z.record`, `z.coerce`, `z.any` and `z.unknown`, all of which carry over unchanged; `buildStandardAgentMiddleware` gained an explicit `AgentMiddleware[]` return type, which the new resolution made necessary.

  A deployment tree now holds a single `zod` and a single `@better-auth/core`, hoisted to the root where `@better-auth/api-key` resolves them.

- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1a85a86]
- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
- Updated dependencies [e067113]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.10
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7
  - @nocobase/db-sqlite@0.1.0-beta.1
  - @nocobase/app-plugin-notification@0.1.0-beta.9
  - @nocobase/app-plugin-workflow@0.1.0-beta.15
  - @nocobase/app-plugin-api-keys@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@0.1.0-beta.14
  - @nocobase/app-plugin-authorization@0.2.0-beta.10
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.1
  - @nocobase/app-plugin-file@0.1.0-beta.11
  - @nocobase/app-plugin-i18n@0.1.0-beta.7
  - @nocobase/app-plugin-install@0.1.0-beta.8
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.11
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.6
  - @nocobase/app-plugin-users@0.0.2-beta.2

## 1.0.0-beta.26

### Patch Changes

- c258b92: Declare `auth.secret` and `session.secret` as live keys in `config.example.yml` rather than commented-out placeholders, and describe how a generated application's `config.yml` and database now come about.

  `@nocobase/create-app` generates `config.yml` from this file and fills the two secrets in. Leaving them commented meant the generator had to uncomment them, which made the exact comment syntax of this file part of its contract; a live key with a placeholder value is a target it can simply replace.

  The other way this file is used — copying it to `config.yml` by hand — is covered separately: the placeholder is a non-empty string that would otherwise pass for a configured secret, so the runtime now refuses it by name and says how to generate a replacement.

  The generator no longer asks which database to use, so "Review your configuration" in each README no longer says `config.yml` carries the database you chose. An application starts on SQLite, and another database means registering its dialect in `server/config/database.ts` and adding the matching `@nocobase/db-*` package — drivers are code rather than settings, and a dialect the application does not register cannot be introduced from `config.yml`.

  The Hub's upgrade skill no longer describes `app-dist/`, which the generator stopped creating and nothing reads.

- Updated dependencies [c258b92]
  - @nocobase/app-server@1.0.0-beta.14
  - @nocobase/app-plugin-authentication@0.1.0-beta.13

## 1.0.0-beta.25

### Minor Changes

- 154e09e: Register `@nocobase/app-plugin-api-keys` so an application generated from either template can issue API keys out of the box.

  Both halves are wired: the server plugin for the `apikey` table and the Settings page in the client plugin list, plus `apiKey()` in `server/config/auth.ts` and `apiKeyClient()` in `client/config/auth.ts`. Registering only one half is the failure worth knowing about — the plugin list alone creates the table and mounts no endpoints, and the auth config alone mounts endpoints against a table that does not exist.

  The page declares `page:api-keys/access`. Keys are self-service and every endpoint acts only on the caller's own, so an application normally grants it to all authenticated users.

### Patch Changes

- c01baf6: Resolve application namespace aliases in React translations, synchronize the document language at startup and on changes, and inject the configured default language into served HTML. Allow client-only language selections with an English server fallback and an informational toast, and standardize documented locale checks on `pnpm nocobase app i18n:check`.
- Updated dependencies [154e09e]
- Updated dependencies [154e09e]
- Updated dependencies [154e09e]
- Updated dependencies [154e09e]
- Updated dependencies [154e09e]
- Updated dependencies [c01baf6]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.9
  - @nocobase/app-plugin-api-keys@0.1.0-beta.0
  - @nocobase/app-plugin-authentication@0.1.0-beta.12
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.10
  - @nocobase/app-server@1.0.0-beta.13
  - @nocobase/app-plugin-i18n@0.1.0-beta.6

## 1.0.0-beta.24

### Minor Changes

- 1d5ee9a: Add `pnpm collections:generate` for writing and checking Collection artifacts

  `pnpm nocobase app collections generate` reads every Collection of a managed connection and writes `collection.json`, `metadata.json` and `schema.json` under `database/<connection>/collections/<name>/`, plus a `_manifest.json` per connection recording the dialect, whether the schema is managed or external, and the last applied migration. `--connection` targets one connection, `--all` every configured one including external connections, and `--check` compares the result with the files on disk and exits non-zero on any difference without writing, which is what a CI step runs.

  The command is a thin entry over `generateAppCollectionsArtifact()` from `@nocobase/app-server`; the files are derived output for developers, documentation and AI tooling, and nothing reads them back at runtime. `AGENTS.md` and the README describe the directory.

### Patch Changes

- a153ad8: Add a read-only Database Explorer plugin and enable it in the Default and Examples templates.

  The Settings page browses the application's database connections, the collections on each one, and their fields and physical columns. The two detail panes are child routes and the selection rides in the query string, so any view can be linked to and is restored by browser Back.

  Read-only means the plugin creates, alters or drops no collection and changes no row. One qualifier: reading a collection initializes the collection registry, whose metadata store creates `__nocobase_collection_metadata` on a managed connection when it is missing, so that one bookkeeping table is the only object a read can bring into existence — and only when the first NocoBase activity against a database is an Explorer read. External connections cannot reach that path. A test states this boundary against a real database rather than assuming it.

  Listing connections reads configuration and opens no database, so one unreachable external connection cannot take down the page. A connection reports its dialect, schema management, logical database, schemas, naming options, and internal tables, and never its credentials, host, port, socket path, or SQLite file — enforced as an allow-list, so a field a new dialect introduces stays inside by default. Driver errors are withheld from responses and recorded in logs by classification only, never by message or cause.

  The collections list follows the server's cursor to the end so its client-side search sees every collection, and says so when a connection exceeds the bound.

  Every endpoint requires `page:database-explorer/access`, the grant the page and both of its panes declare, which the seeded System Administrator permission set covers.

- 22d0d2a: Resolve client chunk URLs at run time so a built application works wherever it is mounted.

  Vite bakes `base` into the bundle at build time, while an App Host mounts a deployed application under its own App ID. A build made for `/main` and deployed as `/crm` therefore asked for `/main/assets/<chunk>.js` and got a 404 for every chunk the browser had to fetch at run time, which is every lazily imported route: the application loaded, its shell rendered, and each lazy page failed with "Route … could not be loaded". Pages whose chunks `index.html` preloads kept working, so the failure looked like it belonged to a particular plugin rather than to the deployment.

  Only the URLs emitted into JavaScript become runtime-relative, resolved against `import.meta.url`; every chunk sits beside the entry chunk, so this is correct at any mount path. The URLs in `index.html` stay absolute: the document is served at arbitrary SPA route depths where a relative URL would resolve against the current route, and the Host rewrites those root-relative attributes to the mount path, which it can only do while they start with `/`.

  Applications generated from these templates need to rebuild to pick this up. No configuration changes, and a build deployed at the path it was built for behaves as before.

- 73f7538: Resolve a Portal build's asset URLs from the runtime base path so a build keeps working when a host mounts it under a different prefix. Vite inlined the build-time `base` into its `__vitePreload` helper, and that helper awaits every stylesheet link it inserts, so a lazy chunk carrying its own CSS rejected its dynamic import and rendered the route's error state once the application was served from somewhere other than the prefix it was built for.

  The templates each carried their own copy of this fix, added before it existed in the shared configuration. They now inherit it from `createPortalViteConfig` instead. A consumer that configures `experimental.renderBuiltUrl` itself still overrides the shared one, so nothing that needs its own strategy loses it — the templates simply no longer need one.

- Updated dependencies [be92e2b]
- Updated dependencies [6d43421]
- Updated dependencies [1d5ee9a]
- Updated dependencies [1d5ee9a]
- Updated dependencies [a153ad8]
- Updated dependencies [1d5ee9a]
- Updated dependencies [211538b]
- Updated dependencies [1d5ee9a]
- Updated dependencies [1d5ee9a]
- Updated dependencies [6d43421]
- Updated dependencies [6d43421]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.7
  - @nocobase/app-server@1.0.0-beta.12
  - @nocobase/app-plugin-database-explorer@0.1.0-beta.0
  - @nocobase/db@1.0.0-beta.6

## 1.0.0-beta.23

### Minor Changes

- 0f80d52: Support PROXY_TARGET_URL during development to run the local Vite client against another application's API and WebSocket service, including browser origin handling for authentication, without starting a local backend.
- 3bb34a3: Add RouteDialog and RouteDrawer with guarded closing and a shared useRouteOverlay hook. The wrappers insert no child outlet: the page that owns a child route places one itself, so an overlay can render its next child wherever the page needs it. Include route overlay examples and application development guidance.

### Patch Changes

- ceb356b: Declare database dialect drivers on the application's own database config.

  An application lists the dialect packages it installs under `database.drivers`,
  next to the connections that use them, and the runtime, the CLI commands and the
  tests all resolve a dialect from that one place. The app-server runtime stays
  independent of every concrete database driver.

  This replaces the process-wide `registerAppDatabaseDrivers` registry and the
  `databaseDrivers` option on `Application`, both of which are removed. An
  application that used either one moves its drivers into `database.drivers` and
  drops the module it imported only for the registration side effect.

- f17f3a6: Provide editable TypeScript defaults for application modules, assembled by the runtime before services start. Module factories receive the runtime with application paths and plugin metadata; deployment files and environment variables override defaults, and configuration reload preserves code defaults.

  Keep deployment settings in YAML examples and reserve explicit environment overrides for secrets and startup integration. Simplify application configuration loading, merging and reload subscriptions.

  Align client configuration assembly with the server: runtime merges application TypeScript defaults beneath public configuration before services start. Client inspection reports the application configuration entry.

- f17f3a6: Move the password authentication pages to the application. The authentication plugin keeps only the protocol, session state, guards and headless actions: it no longer declares `/login`, `/register`, `/forgot-password` or `/reset-password`, drops the `client/routes` and `client/route-contracts` entries, and removes the `loginPage`/`registerPage` route override options.

  Each application template now declares those four guest routes in `client/routes.ts` and loads the application-owned pages from `client/pages/auth/`, which compose the preinstalled UI from `client/extensions/nocobase-auth-ui/`. The pages use ordinary relative links; URL handling remains with the application router and basename.

- f17f3a6: Support TypeScript authentication options in application templates and use the native authentication client. Keep authentication plugins and callbacks in editable server and client configuration, with YAML as the default format for deployment settings.

  Runtime assembly now prepares complete configuration before application creation. Module configuration factories use defineAppConfig and defaultAppConfigs, receive the runtime once, and retain their defaults when environment configuration reloads.

- ceb356b: Supply plugin migration and seed sources to database planning directly instead
  of through the database configuration.

  `AppDatabaseConfig.taskSources` is removed. It held the application's package
  name and the migration and seed directories contributed by registered server
  plugins — values the runtime derives from resolved plugins rather than values
  anyone configures. Carrying them in the `database` namespace put them where a
  `config.yml` deep-merges: `database.taskSources.migrations: []` silently
  dropped every plugin's migrations, and the application still started.

  They now travel as an `AppDatabaseTaskContributions` value alongside the
  configuration. `planAppDatabaseTasks`, `runAppDatabaseTasks`, `runAppMigrations`
  and `runAppSeeds` take an options object carrying it, with `paths`, `drivers`
  and the task selection, in place of their positional parameters.
  `createAppPluginDatabaseConfig` and `resolveAppPluginDatabaseConfig` are
  replaced by `createAppDatabaseTaskContributions`, which maps resolved plugins to
  that value. `contributions` is required, so a call site that has not been
  updated fails to compile rather than quietly planning without its plugins.

  An application's `server/config/database.ts` keeps only what it configures —
  drivers and connections — and no longer calls into the plugin resolver. Its
  `cli/database-command.ts` builds the contributions from the runtime it already
  resolves; `cli/commands/migrate.ts` and `cli/commands/seed.ts` are unchanged.

- d566dde: Fix the AI employee custom Skill menu and include App-root custom Skills for verification.
- e11b855: Locate a built application's `config.yml` next to `dist/` when none exists inside it, build the client against the same `.env` files the server loads, and prefer the compiled dependency tree when resolving plugins from a production build.
- ceb356b: Add the destructive `pnpm migrate --fresh --force` workflow for managed
  connections. It clears dialect-owned schema objects, reruns visible migrations,
  requires confirmation in interactive terminals, and rejects external
  connections.
- bf0f05b: Replace the `plugin update --plugin` flag with an optional plugin name argument, supporting full package names and short names while preserving updates of all registered plugins when no name is supplied.

  Document the positional plugin update command, version-range behavior, and Skills synchronization in all three application templates' README, agent guidelines, and development Skill.

- f718a90: Honor APP_SERVER_PORT as the local Vite port during remote-backend development while retaining local backend port configuration in normal development.
- f5b066d: Keep header navigation entries visible on their destination pages while retaining the development-only Dev tools entry.
- e11b855: Use consistent medium-weight typography for sidebar navigation items, so an item's weight no longer changes as the selection moves.
- Updated dependencies [d566dde]
- Updated dependencies [c8f8a93]
- Updated dependencies [d566dde]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [f17f3a6]
- Updated dependencies [f17f3a6]
- Updated dependencies [f17f3a6]
- Updated dependencies [43d25b4]
- Updated dependencies [027d13d]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [027d13d]
- Updated dependencies [027d13d]
- Updated dependencies [40e2d49]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [590861e]
- Updated dependencies [e11b855]
- Updated dependencies [72ed008]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [22b9672]
- Updated dependencies [5e17578]
- Updated dependencies [28132fd]
- Updated dependencies [d566dde]
- Updated dependencies [28132fd]
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [e11b855]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [40e2d49]
- Updated dependencies [e11b855]
- Updated dependencies [c8f8a93]
- Updated dependencies [590861e]
- Updated dependencies [35f9722]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [bf0f05b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [027d13d]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [c960d07]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [c8f8a93]
- Updated dependencies [ceb356b]
- Updated dependencies [027d13d]
- Updated dependencies [0867612]
- Updated dependencies [027d13d]
- Updated dependencies [72ed008]
- Updated dependencies [027d13d]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.6
  - @nocobase/db-sqlite@0.1.0-beta.0
  - @nocobase/app-server@1.0.0-beta.11
  - @nocobase/app-plugin-notification@0.1.0-beta.8
  - @nocobase/app-plugin-workflow@0.1.0-beta.14
  - @nocobase/app-plugin-authentication@0.1.0-beta.11
  - @nocobase/config@0.1.0-beta.1
  - @nocobase/app-plugin-install@0.1.0-beta.7
  - @nocobase/db@1.0.0-beta.5
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.9
  - @nocobase/app-plugin-file@0.1.0-beta.10
  - @nocobase/nb3-cli@1.0.0-beta.7
  - @nocobase/app-plugin-users@0.0.2-beta.1

## 1.0.0-beta.22

### Minor Changes

- a009e2d: Derive the languages an application offers from its own locale files, and configure the default language in one place.

  `i18n.defaultLocale` in `config.yml` now names the language the application starts in, for the browser and the server alike. The `i18n.locales` setting and its `APP_LOCALES` environment variable are removed, along with `client.app.defaultLocale`: an application offers whichever languages its own `client/locales/index.ts` and `server/locales/index.ts` declare loaders for, so adding a language means adding its file rather than editing a second list. A plugin's locale file supplies translations for those languages and no longer adds one, which keeps an installed plugin from putting an unexpected language in the picker.

  The browser resolves its startup language as the visitor's stored choice, then `i18n.defaultLocale`, then `en-US`. `navigator.language` is no longer consulted. Switching language in the interface remains a user-level choice and does not change the configured default.

  An untranslated key now falls back through `i18n.defaultLocale` and then `en-US`, rather than through the default alone. An application that defaults to Chinese and adds Spanish leaves its plugins translated in neither, and English is the language they are most likely to ship; the fallback languages are loaded alongside the one in use so the fallback has resources to read. `pnpm nocobase app i18n:check` reports a language declared in `client/locales/` but not `server/locales/`, or the reverse — the case where the interface offers a language the server then rejects.

  `LocaleResource` and `PartialLocaleResource` now accept an `overrides` block at the top level. The shape is derived from the source locale, which never declares that key, so annotating a locale file with it and adding the block documented for rewording a plugin's copy was a compile error — the documented example did not compile.

  To migrate, replace `i18n.locales` and `client.app.defaultLocale` with `i18n.defaultLocale`, and make sure every language the application offers has a file in its own `client/locales/` and `server/locales/`.

- e9f796d: Run plugin-registered commands during `pnpm build` and `pnpm dev`

  Both scripts now ask the application's CLI which commands its plugins have registered, and run them at the matching stage. The workflow Artifact build was written directly into these scripts and moves to the workflow plugin, which is what installs it; an application without that plugin no longer carries the step, and a plugin that needs one no longer requires an edit here.

  Failing to read the list fails the run: a build that silently skipped a hook would look successful while missing whatever the hook produces. Declaring no hooks is not that case and changes nothing.

### Patch Changes

- b90a65f: Keep the sidebar at viewport height

  On a tall page the desktop sidebar used to stretch along with the document, because it was a stretched flex item of a `min-h-svh` shell. Its navigation therefore never scrolled: the whole page moved instead, and the sidebar's header and footer drifted out of view. The sidebar now sticks to the viewport at a fixed height, and the menu scrolls inside it once its entries overflow. The same fix applies to the settings and dev-tools surface, which shares the layout.

- 426bd48: Remove logical IM `target` recipients and make `send().to` optional so Webhook Providers can be selected directly by Provider name or fan-out strategy.
- 1d59a9c: Add a template upgrade Skill and record the source template in the generated manifest.

  `skills/nocobase-app-upgrade/` describes how to merge a newer template release into an application generated from a template. It compares the two template releases to learn what changed, then decides file by file how each change lands in the application, so a customization is never reverted and a removal that breaks user code outside the changed files is caught before the upgrade is called done.

  `pnpm create @nocobase/app` now writes `nocobase.templatePackage` into the generated manifest, naming the template package the application came from. An upgrade needs it to know which template to diff: `name` becomes the application's own at generation, and `templateKind` does not distinguish the app templates from each other.

- Updated dependencies [adedf9c]
- Updated dependencies [a009e2d]
- Updated dependencies [e9f796d]
- Updated dependencies [426bd48]
- Updated dependencies [e9f796d]
- Updated dependencies [aa7420a]
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.8
  - @nocobase/app-plugin-i18n@0.1.0-beta.5
  - @nocobase/app-server@1.0.0-beta.10
  - @nocobase/app-plugin-workflow@0.1.0-beta.13
  - @nocobase/app-plugin-notification@0.1.0-beta.7
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.5
  - @nocobase/nb3-cli@1.0.0-beta.6

## 1.0.0-beta.21

### Patch Changes

- f5b066d: Declare `@nocobase/db` and `@nocobase/service-provider` in `dependencies`, so a generated application can build its server

## 1.0.0-beta.20

### Minor Changes

- e3fa827: Add reusable user administration and Hub-scoped role-based authorization. Authentication now supports disabled accounts, transaction-aware administration, stable duplicate-identity conflicts, Session revocation, and immediate Realtime disconnects. Authorization supports protected Permission Sets, atomic scoped assignment replacement, and Client permission invalidation. The Users page supports protected role options, readable multi-role editing, explicit unassigned states, and a distinction between direct roles and authenticated-user defaults; password reset and database Session revocation share one transaction. The default App exposes its direct Authorization Permission Sets as application roles while keeping System administrator changes in Authorization. The Hub defines Administrator, Operator, and Viewer roles, batch-loads their user assignments, enforces every Hub and user-management action on the server, protects the final enabled Administrator, and hides unauthorized Client controls. Both templates register the reusable Users plugin; Hub exposes Applications, User management, and a read-only role matrix directly in its control-plane navigation, while the default App keeps Users in Settings. Only the Hub template receives Hub roles, disables public sign-up, and omits ordinary App Settings, workflows, notifications, and example plugins.
- c3e02bf: Support client.app.defaultLocale, defaultColorScheme, and defaultTheme configuration while preserving saved user preferences and ignoring unsupported defaults.
- 1d042c0: Support recursive page routes and navigation groups across App, Settings, and Dev. Render application menus from route navigation instead of Refine resources, preserve parent access checks, and migrate template and example navigation. Refine resources remain available for CRUD integration.

### Patch Changes

- f79ab75: Remove type declarations, third-party source maps, and third-party documentation from the deployment build, cutting the archive an application deploys from by roughly 30%
- f5b066d: Add `pnpm build --tar`, which packs the deployment build and `config.example.yml` into `storage/dist.tar.gz`
- 1d042c0: Only display navigation icons when explicitly configured.
- 741d0eb: Remove the commercial AI Knowledge Base plugin dependency and default runtime composition from the open-source application templates.
- 1d042c0: Reset page loading and error state when navigating to another route.
- 0a3fa83: Always show the notification test action, use user-facing delivery method labels, and enforce its permission only when a test message is submitted.
- f5b066d: Document `pnpm build --tar` in the template README
- 5a891d7: Replace the File plugin's legacy backend and client protocol with File Repository services, multipart uploads, and configurable content routes. Preserve its editable Registry components and adapt them to ClientFileRepository and contentUrl. Remove the separate File Repository package, rename its example to app-plugin-file-example, and update application registration and Agent integration guidance.

  This is a breaking replacement of the old File API: access-token routes, inventory settings, FilesClient, and runtime component exports are removed. Applications own file collections and route security; metadata deletion retains storage objects. The example migration remains unchanged.

  Keep the File core in Default and the core plus app-plugin-file-example in Examples. Preserve Hub without a default File registration.

  Require the unified API version for Registry components, preserve PDF previews across cross-origin storage redirects, and normalize database file sizes to safe numeric values without treating custom record or records fields as response envelopes.

- Updated dependencies [e3fa827]
- Updated dependencies [0a3fa83]
- Updated dependencies [0a3fa83]
- Updated dependencies [0a3fa83]
- Updated dependencies [eb3bc38]
- Updated dependencies [5a891d7]
  - @nocobase/app-server@1.0.0-beta.9
  - @nocobase/app-plugin-authentication@0.1.0-beta.10
  - @nocobase/app-plugin-authorization@0.2.0-beta.9
  - @nocobase/app-plugin-users@0.0.2-beta.0
  - @nocobase/app-plugin-notification@0.1.0-beta.6
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.7
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.4
  - @nocobase/app-plugin-workflow@0.1.0-beta.12
  - @nocobase/app-plugin-file@0.1.0-beta.9

## 1.0.0-beta.19

### Minor Changes

- 52d1107: Keep client packages out of the server deployment, and make every native binary match the platform being deployed to.

  A plugin's `client/` is compiled by the consuming application's Vite build, so the packages it imports have to be published in the plugin's manifest — but a server has no client build and never requires them. Plugins now declare those as peer dependencies, and the generated `dist/pnpm-workspace.yaml` sets `autoInstallPeers: false`, so an application installs one shared copy while a deployment installs none. What reaches a server is decided by declarations rather than by analysis.

  Native binaries are compiled for one platform, architecture, C library, and Node ABI at once, so a build made on a Mac installs binaries a Linux server cannot load. `pnpm build` targets the machine it runs on, keeping `pnpm build && pnpm start` working; `--target linux-x64` (or `linux-arm64`, `linux-x64-musl`, `darwin-arm64`, `win32-x64`) and `--node-version` select another. Each build states the platform it produced and records it in `dist/package.json` under `nocobase.buildTarget`.

  The build then verifies its own result: it fails when a package the application's own server, database, or CLI code imports would not reach a deployment. It reads literal specifiers, so an import whose name is assembled at run time is invisible to it and has to be declared deliberately.

  Add `pnpm server:deps:retarget` and `pnpm server:deps:verify`, which run the two steps on their own.

### Patch Changes

- 52d1107: Declare the packages an application's server, database, and CLI code imports in `dependencies` rather than `devDependencies`, and generate `dist/package.json` from that declaration instead of by scanning the built output.

  The scan existed because the declaration did not: with every package in `devDependencies`, nothing could tell which of them a deployment needed, so the build walked `dist/server` for bare imports and expanded each transitive dependency by hand. With the declaration correct, `pnpm install` applies the same rules — a plugin's `dependencies` come along, its `peerDependencies` are skipped by `autoInstallPeers: false`, and `devDependencies` were never published — and a scan that resolves specifiers is a scan that can miss one.

- 52d1107: Resolve the shared UI packages through the workspace catalog: `@base-ui/react`, `class-variance-authority`, `clsx`, `lucide-react`, `shadcn`, `tailwind-merge`, and `tw-animate-css`.

  Every package already agreed on one version for each of these — the catalog is what keeps them agreeing. A range edited in one manifest and not the others would otherwise put two copies of a UI primitive into an application's bundle, which is the kind of drift nothing reports until a component behaves differently depending on which plugin rendered it.

  Peer dependencies use `catalog:` too. `pnpm pack` resolves it before publishing, so a consumer still reads an ordinary range.

- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
  - @nocobase/app-plugin-ai-employee@0.1.0-beta.5
  - @nocobase/app-plugin-ai-knowledge-base@0.1.0-beta.5
  - @nocobase/app-plugin-authentication@0.1.0-beta.9
  - @nocobase/app-plugin-authorization@0.2.0-beta.8
  - @nocobase/app-plugin-i18n@0.1.0-beta.4
  - @nocobase/app-plugin-install@0.1.0-beta.6
  - @nocobase/app-plugin-notification@0.1.0-beta.5
  - @nocobase/app-plugin-notification-in-app@0.2.0-beta.6
  - @nocobase/app-plugin-workflow@0.1.0-beta.11
  - @nocobase/app-plugin-file-repository@0.0.2-beta.1
  - @nocobase/app-plugin-notification-providers@0.2.0-beta.3

## 1.0.0-beta.18

### Minor Changes

- d29d1fe: Run application migrations and seeds on explicitly selected database connections, with per-connection configuration, startup policies, isolated results and fail-fast execution. Keep plugin tasks on the default system connection and reject task execution against externally managed databases. Preserve legacy configuration and directory support while adopting database/<connectionName> source directories in both application templates; add --connection and --all CLI options and document upgrade rules.
- d29d1fe: Make Default a clean application starting point: remove all nine example plugins, article/demo pages, sample services and APIs, article migrations and seeds, unused article UI primitives, and obsolete starter dependencies. Keep product capabilities and a localized homepage, with empty application database task directories. Document preserving existing application-owned history during source upgrades. Runnable demonstrations remain in Examples.

  Add a notification provider `demo` option so Default can omit the notification demonstration page while retaining notification services and the global host. Existing registrations keep their current behavior.

- ec576ba: Let plugins contribute commands to an application's CLI, and rename the bin to `nocobase`.

  An application now has a `cli/` composition root beside `client/` and `server/`. Its `cli/index.ts` calls `runAppCli()` from `@nocobase/nb3-cli/runtime`, which assembles one command tree from three sources: the built-in plugin management commands under `plugin`, the application's own commands under `app`, and each registered plugin's commands under the topic that plugin declares. `pnpm nocobase` runs it.

  A plugin contributes commands by exporting a `./cli` entry that calls `defineCliPlugin()` with a topic and a map of oclif `Command` subclasses. `@nocobase/app-plugin-cli-example` is the reference implementation. `@oclif/core` is a peer dependency of such a plugin so that the plugin and the application share one copy, which is what keeps help rendering and flag parsing consistent.

  `plugin register`, `plugin unregister`, and `plugin inspect` maintain `cli/plugins.ts` the same way they already maintain `client/plugins.ts` and `server/plugins.ts`, keyed on whether the plugin exports `./cli`. An application without TypeScript degrades to printed instructions for that file exactly as it does for the other two.

  `cli/` is compiled into `dist`, so a deployed application runs the same commands with `node ./cli/index.js`. The application's own `migrate` and `seed` are now commands rather than separate scripts, and `pnpm migrate` / `pnpm seed` dispatch through the CLI — the script names are unchanged. A command that cannot work in a deployment goes in `cli/dev-commands/`, which the build excludes; client inspection lives there because it needs Vite and the browser client. `server:config` was removed outright.

  Two breaking changes come with this. The bin is `nocobase` rather than `nb3`, and the five plugin commands moved from `app plugin *` to the top-level `plugin *`, which frees the `app` topic for the commands an application writes itself. The `pnpm plugin:*` script names are unchanged, so anything invoking those scripts is unaffected.

- d29d1fe: Remove the system information plugin package from the workspace and all application templates. Remove its client page, server API, plugin registrations, dependencies, synchronized Skills and integration test references. Document the source upgrade and use a new plugin name in the scaffolding tutorial.
- d29d1fe: Remove `@nocobase/app-plugin-file` from all application templates, including client/server registration, direct dependencies, test fixtures and installed-plugin guidance. The plugin's file inventory settings page and API are no longer included by default. Preserve stored files and independently registered file Repository capabilities.

### Patch Changes

- dc517b1: Refactored the AI knowledge-base server around property-cached repository, manager, and service factories; added complete AI feature provider registries, authenticated `/api` and `/v2/api` routes, lifecycle-managed vectorization and PGVector resources, and a standardized Server registration entry.
- d29d1fe: Resolve the development entry point's application root two levels above scripts/dev. Start workflow builds, plugin watchers, Vite and the application server from the application directory so pnpm dev no longer tries to read scripts/package.json or writes workflow artifacts under scripts/dist.
- d29d1fe: Add a database-local TypeScript project in both templates so ESLint and editor tooling recognize per-connection migrations and seeds.
- 5281fd1: Add File Repository Client and Server services, multipart uploads and configurable stream/redirect route helpers. Keep the attachments migration, concrete API configuration and development page in a separate example plugin, and register both plugins in the default application.
- a73d1e3: Tell agents to ignore globally installed NocoBase 2 Skills in generated applications, matching the Hub template.
- 93f6cc1: Fix `pnpm dev`, which stopped starting after the development scripts were reorganized.

  `scripts/dev.mjs` became `scripts/dev/index.mjs`, but it finds the application root by walking up from its own location and still walked up only one level. It therefore resolved `scripts/` as the root, looked for a tsconfig that is not there, and reported `Cannot resolve tsconfig at path: .../scripts/tsconfig.server.json`. The same miscalculation sent the workflow build into `scripts/dist/server/workflows`.

  A test now checks the invariant directly: any file resolving the application root from `import.meta.dirname` — or from `path.dirname(fileURLToPath(import.meta.url))` — must walk up exactly as many levels as it sits deep. Moving such a file has broken this several times, always silently, because the wrong path still resolves and only fails somewhere else.

- f5b066d: Fix development startup by building workflows through the application CLI instead of the removed standalone workflow command.
- 008969c: Contribute Workflow check and build commands through the application's unified `nocobase workflow` CLI topic, including structured JSON output, and register the commands in both application templates.
- 67907ec: Remove the duplicate application plugin registry from package.json. Discover registered plugins from explicit Client, Server, and CLI composition roots for CLI updates, Skills synchronization, and development watches, and package server dependencies from compiled imports. Preserve legacy metadata cleanup during unregistration.
- 5281fd1: Allow drive configurations to omit storage links so application startup succeeds when no symbolic links are configured.

  Display an empty links map in application configuration summaries when drive links are omitted.

## 1.0.0-beta.17

### Minor Changes

- 0e9505a: Add App-scoped appearance preferences, theme presets and saved preference restoration. Support semantic colors, sidebar and chart palettes, fonts, type scales, spacing, radius and runtime shadows, with shared AI guidance for theme authors and component authors.

  Provide Default and Compact presets. Compact keeps Default's colors, fonts and shadows while using tighter dimensions.

### Patch Changes

- 9536bf5: Restore the client dependencies an installed application needs to bundle the workflow canvas and the Sonner-backed notification provider. A plugin's `client/` is compiled by the consuming application's Vite build and its `dist/client` keeps bare imports intact, so a package declared only as a `devDependency` is absent once the plugin is installed from the registry rather than linked from this workspace: `pnpm dev` failed with `Could not resolve "@xyflow/react"` and `Could not resolve "sonner"`. Move `@xyflow/react` back into the workflow plugin's `dependencies`, and declare `sonner` in both application templates.
- Updated dependencies [9536bf5]
  - @nocobase/app-plugin-repository-example@0.1.0-beta.1

## 1.0.0-beta.16

### Minor Changes

- 90a4903: Add Microsoft SQL Server support through Knex and the `tedious` driver, including connection configuration, Collection Builder and Query behavior, Schema Inspector introspection, real Docker integration tests, generated-application driver installation, and template runtime packaging.
- 90a4903: Add Oracle Database support through the `oracledb` Thin driver, including connection configuration, Collection Builder and Query behavior, Schema Inspector introspection, real Docker integration tests, generated-application driver installation, and template runtime packaging.

### Patch Changes

- 90a4903: Add a Repository API example plugin with relational CRM and order tables, transactional sample data seeds, authenticated CRUD endpoints, and localized management pages with grouped navigation, detail child routes and create/edit drawers, product-aware order details and nested order-item creation. Include an atomic numeric update playground with seeded counters, guarded deductions and concurrent increments. Add aggregate statistics, status filters, product grouping with HAVING, and customer relation counts over the seeded orders. Enable the example in the Default Template.
- cd59102: Use `client.app.title` from application configuration for the Refine application title and the browser document title.
- a864497: Add standalone and Hub-managed host modes, startup-only YAML or JSON host configuration, FS and S3 release deployment through NocoBase Drive, strict desired deployment reconciliation, file configuration path selection, host-owned structured logging, shared ws-backed App WebSocket handling, private authenticated child-process management over Node IPC, and bounded managed-host crash recovery. Managed deployments use checksum-addressed immutable revision directories, stop-first Runtime replacement with bounded graceful request draining, and a three-revision local cache for fast rollback. Rename the Host's in-process runtime implementation to `InProcessAppHandle`.
- a864497: Register the Application Hub in the Hub template and provide an application control plane. Release artifacts supply their version and an optional `config.example.yml` or `config.example.yaml` template, while applications choose Config file or External configuration and reserve Hub-managed configuration for a future database-backed implementation. Hub actions reconcile only the selected application, reuse an already installed matching artifact, report deployment phase timings, and support removing an application and its persisted resources. Separate Hub desired configuration files from Host-owned runtime configuration, rebuild recovery targets when Host becomes ready, and split the management page into business modules.
- 90a4903: Replace the composite application transport with application-owned `ApiClient` and `RealtimeClient` services. Client plugins, examples, and application templates now use object-style HTTP request options through the shared API client, while realtime subscriptions resolve their dedicated WebSocket client.
- 20d2cf2: Replace the account menu language select with a labeled shadcn submenu that displays the current language and uses radio items for selection, with keyboard navigation and selected-language indicators.
- 90a4903: Preserve configured API and realtime endpoints after splitting the client services. Integrate file inventory and the plugin-owned inbox with the shared API and realtime clients, including reconnection refresh and isolated event listeners.

  Allow the Oracle driver install script in both templates’ standalone deployment workspace settings.

  Resolve SQLite auto-incrementing bigint metadata correctly, narrow Oracle LOB values before reading their type, preserve legacy file timestamps, and rebuild the AI registry against the current API client.

- 19ae76a: Route generated NocoBase 3 applications to their local development guidance instead of globally installed NocoBase 2 Skills.
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [566492d]
- Updated dependencies [566492d]
- Updated dependencies [566492d]
  - @nocobase/app-plugin-repository-example@0.1.0-beta.0

## 1.0.0-beta.15

### Patch Changes

- 15c77a6: Move Workflow source parsing and Artifact generation behind the `workflow build` command while retaining the public build API for applications with custom Instructions. The command uses Node's native TypeScript loading in a disposable process and removes esbuild entirely. CLI build modules remain in the published package, but production servers do not load them or TypeScript at runtime.

## 1.0.0-beta.14

### Minor Changes

- 813da59: Rewrite the template's package name into the generated application's own, in `client/runtime.ts`, `client/service-provider.ts`, and `server/providers/app-example.ts`, and set `displayName` to the application name instead of dropping it. The client previously declared an i18n namespace the server did not share, and `pnpm client:inspect` refused to run because the two disagreed.
- 813da59: Install the deployable `dist/` with pnpm rather than npm, and add the database driver the application declares to `dist/package.json`. The driver was missing from that manifest, so a deployment installed no driver at all and failed on its first query.
- 813da59: Ship `.prettierignore` in the published package, so `pnpm format:check` in a generated application does not fail on the lockfile.
- 813da59: Discover tests with a glob instead of a hand-maintained list of filenames, and pass an empty run so `pnpm test` works in a generated application, which ships no tests. The list named a file that no longer existed while several real test files were absent from it and were never run; those covering removed sources are deleted.

### Patch Changes

- 8d88ff4: Replace the public AI Employee LLM service filesystem loader with the application `config.yml` contract at `ai.llmServices`. Configured model entries use a simple label/value array and are converted internally to custom mode. The App plugin validates and synchronizes declarative service definitions at startup and on application-config reload while preserving repository-managed enabled state for matching services. The default App template includes a commented configuration example, and the App config validator supports unique object properties for rejecting duplicate service names.
- 43d5bf0: Publish the application-owned AI Employee frontend Registry with its chat components. Plugin-owned development showcases now live under `client/dev`, outside the materialized Registry item, and are excluded from production application builds. The Registry uses the application-scoped `@nocobase/app-client` transport for JSON, upload, and streaming requests instead of the deprecated Portal SDK client. The Default and Hub templates scan plugin Registry source for Tailwind utilities, so materialized components retain their intended responsive layout and sizing.
- 813da59: Declare browser-only packages as devDependencies rather than dependencies, and make `react-i18next` an optional peer of `@nocobase/i18n` provided by `@nocobase/app-client`. Client code is bundled by the consuming application, so these entries did nothing for the bundle while `dist/package.json` pulled every one of them into the server deployment to be installed and never required.
- cee3251: Add authenticated realtime subscriptions, refresh their identity after authentication changes, and invalidate in-app notification state through user-scoped events.
- 813da59: Build the workspace packages a template depends on by selecting them with pnpm rather than listing them by hand, and drop the unused `Dockerfile`. The hand-written list had drifted: `@nocobase/config` was missing from it, so building a template on its own failed at "Generate server package".
- 813da59: Add `pnpm deps:check`, which fails when server code imports a package declared only in devDependencies. That mistake resolves in every development checkout and is absent exactly once, on the deployed server, where it surfaces as a bare `Cannot find package`.

## 1.0.0-beta.13

### Patch Changes

- 66dba5d: Pass the complete client plugin composition to `defineAppRuntime()`.

  The runtime now resolves plugin route component overrides from the same `AppClientPlugins` object as every other plugin contribution, while application route overrides remain a separate declaration.

  The Client Application now validates the auth provider and guest login route required by authenticated routes internally, keeping those details out of application composition roots.

## 1.0.0-beta.12

### Minor Changes

- 6f9b399: Rewrite the template's agent and human documentation around building an application rather than developing a plugin. `README.md` now describes the project structure, how to run it, and what each of its own pnpm scripts does; `AGENTS.md` describes how to build a feature — pages, shadcn/ui components, endpoints, database access, migrations, and translations — and routes to a new `skills/nocobase-app-development/` skill whose references carry the detail. The nested `client/AGENTS.md` and `server/AGENTS.md` are rewritten to match: the server guide previously told agents to put new domain APIs in a plugin package, the opposite of what an application scaffold should say, and the client guide was largely about a `client-old/` directory that no longer exists.

  The page-to-sidebar path is now written down. Declaring a route makes the URL work but leaves the page out of navigation, which needs a Refine resource registered in `client/service-provider.ts`; the documentation previously described only the route half, so a page added by following it would have been unreachable from the sidebar. The guidance also now separates the directories business code belongs in from the framework scaffolding the template replaces on upgrade, and asks that both be updated together when an application changes that structure.

  The authorization Skill moves from `@nocobase/authorization` to `@nocobase/app-plugin-authorization` and is renamed `nocobase-app-plugin-authorization`. Skills synchronize from registered plugins, so one published by a library could never reach an application; its example also imported `@nocobase/authorization/database`, which an application does not depend on, and now imports the types the plugin re-exports.

  The guidance now points at the plugins an application already has. A prompt asking for approvals, notifications, or per-user record access was answerable only by building those from scratch, because nothing told an agent that `app-plugin-workflow`, `app-plugin-notification`, and `app-plugin-authorization` are installed and publish their own Skills — `.agents/skills/` was described only as generated output not to edit. Server route guidance also covered `can()` but not `authorize()`, so an ownership rule like "a salesperson sees only their own customers" had no documented path other than filtering rows in memory after fetching them, and scheduled work had no guidance at all.

  Application-owned migrations now reach the build. `database/migrations` and `database/seeds` exist in the template, and `tsconfig.server.json` compiles `database/**/*.ts`, so a migration an application writes is typechecked and emitted to `dist/database/` — which `scripts/build-server-dist-package.mjs` already expected to find. `pnpm migrate` applied such a migration before this change, but `pnpm build` silently dropped it. The unreferenced `tsconfig.migrations.base.json` is removed.

  `app-template-hub` receives the same framework-level change, since it is the same application scaffold with a different product identity: the rewritten documentation and the `nocobase-app-development` Skill, `CLAUDE.md`, and the migration build fix, which it had the identical version of. The repository `AGENTS.md` now records that framework changes to one template belong in the other by default, with the parts that stay template-specific.

## 1.0.0-beta.11

### Major Changes

- 174eab5: Consolidate the browser packages into `@nocobase/app-client`.

  `@nocobase/app-sdk` is gone; its API client now lives in `@nocobase/app-client` and is imported from there. `@nocobase/app-portal-sdk` is deprecated and keeps only what still has consumers: `NocoBaseClient` and the runtime configuration it reads, which exist to reach a v2 NocoBase server, and the route surface containers under `/routing`. Its ACL, auth, data, extension, i18n, and system-settings modules are removed, as is the route tree that `/routing` used to export alongside the surfaces.

  `@nocobase/app-client` gains `resolveAppBase()`, which reports the path the application is mounted at.

  Four plugins built their API client at import time instead of resolving it from the application's service container, so they could not see `api.baseURL` from the application configuration. They now resolve it, which means an application that configures a base URL gets one client rather than two that disagree.

  The injected browser global `NOCOBASE_PORTAL_BASE` is renamed to `APP_BASE_PATH`. Its value has always been the `APP_BASE_PATH` environment variable, and the old name grouped it with the settings that address a v2 NocoBase server. Those keep their names. A client and the server that serves it must be upgraded together.

  `@nocobase/app-plugin-data-provider` is removed. It forwarded the Portal data provider, and applications built on the current client runtime do not use it.

  The Hub template is rebuilt from the default template and now runs the same client and server stack as every other v3 application. Its `/api/apps` endpoint and its v2 API proxy are gone, so a hub's `.env` no longer configures them.

  The Portal SDK's template compatibility check is removed with the rest: it had been disabled behind a constant, and its install script cost every generated project a `pnpm-workspace.yaml` `allowBuilds` entry it did not need. `createPortalViteConfig` no longer takes the plugin that injected it.

- 174eab5: Remove the shadcn Registry both templates shipped. Its recipes were written against the Portal SDK modules that no longer exist — ACL, extensions, routing, i18n, and system settings — so materializing one into an application would have installed code that cannot compile. The Registry the authentication plugin publishes is unaffected, and `client/extensions/nocobase-auth-ui` stays where it is.

### Minor Changes

- ab7b341: Add `defineDevRoutes()`, for pages that exist only while developing an application.

  It takes the same shape as `defineSettingsRoutes()` — pages, one level of groups, `navigation` and `access` — and mounts under `/dev` instead of `/settings`. The two are separate path spaces, so the same relative path may appear in both and resolve to `/settings/orders` and `/dev/orders`.

  What makes it different is that nothing it declares reaches a production bundle. The guard lives inside `defineDevRoutes()` rather than at each call site, so a plugin author calls it unconditionally the way they call `defineSettingsRoutes()` and cannot forget it. A production build replaces `import.meta.env.PROD` with `true`, which makes the argument unreachable and lets the bundler drop the page components behind it, along with any module only those pages import. The templates guard their `/dev` route and the dev entry in the header the same way, so a production build carries no dev route, no dev layout chunk, and no dev entry point.

  This draws its boundary at the build output, not at runtime permissions. A page that has to exist in production but be restricted by role is still a Settings Route with `access`, enforced by the server.

  Both templates' headers offer a dev entry beside the settings gear, visible only during development. A surface withdraws its own entry: the settings centre shows the dev entry but not the gear, the dev tools show the gear but not the dev entry, and the application shell shows both.

  Both templates gain a `client/layouts/` directory. The settings centre's chrome — the navigation rail, group disclosures, the mobile page select, and the per-page access filtering — is now one `SurfaceLayout` that the settings centre and the dev tools each render with their own copy, rather than a second copy of the same layout. The Hub template's settings navigation picks up the translation the default template already had.

  `client:inspect` reports the resolved dev routes and accepts `--type dev-routes`.

### Patch Changes

- ab7b341: Fix `client:inspect`, which failed with `.glob is not a function`.

  The command runs under tsx and imported the application's client declaration modules directly. Those modules are written for a bundler: `client/source-extensions.ts` calls `import.meta.glob()`, which only a bundler implements. This surfaced once `client/runtime.ts` began importing source extensions — before that the inspector never reached a module that needed one.

  Declarations now load through Vite, so aliases such as `@/` and compile-time `define` constants resolve exactly as they do in a real build, rather than being an approximation the inspector maintains separately. The environment is configured to transform modules and nothing else — no HMR, websocket, file watching, or dependency pre-bundling — because each of those leaves a handle open that stops the command from exiting once it has printed its result. The server is closed on every path, including failures.

  The tests missed this because they run under Vitest, which is built on Vite and therefore implements `import.meta.glob` — the declaration modules loaded fine there while the real command was broken. `client:inspect` is now also exercised as a child process under tsx, the way a developer runs it, and that test fails if the loader regresses or if the command stops exiting on its own.

## 0.1.0-beta.10

### Minor Changes

- ac3f033: Replace aggregated application configuration objects and config factories with typed module-owned configuration definitions. Applications now compose defaults, file providers, environment layers, validation, explicit reloads, and subscriptions through `AppConfig`, while providers read their configuration through `app.config.get(definition)`.
- ac3f033: Export every server plugin from its package's `./server` entry point, and update application composition, plugin discovery, and generated plugins to use the unified entry point.

### Patch Changes

- 78cf0a2: Add machine-readable plugin lifecycle results and a read-only plugin registration inspector for Agent workflows.
- 78cf0a2: Complete the four-Route full-stack example and add a stable Agent-facing Client inspection protocol.
- 78cf0a2: Add a complete App-facing Plugin Skill example with a reusable Notice component, an authenticated Server API, target-App integration tests, and capability-aware Skill scaffolding. Clarify System Info ownership, authorization, and behavioral verification guidance.
- 78cf0a2: Keep synchronized `.agents` content out of generated application source control while preserving local Plugin Skill synchronization and inspection.
- 1b5f10f: Accept `--template hub` in `create-app`, and scaffold a hub as a hub rather than as an app.

  A hub has no database, so the app flow was wrong for it in every step that touches one: it would have asked which dialect to use, added a driver dependency the hub never loads, and written a `config.yml` the hub never reads. A template now declares what it is through `nocobase.templateKind`, and `create-app` reads that to decide which flow applies — falling back to the package name so a local path to a checkout predating the field still works. The kind is settled after the template is downloaded, because a package specifier or a local path does not reveal it any earlier.

  A generated hub gets the scaffolding `nb3 hub create` already produced: `.env` derived from the template's `.env.example` with `APP_NAME` set to the project name, `.nb3/hub.json` so the `nb3 hub` commands can find it, `app-dist/` for the apps it serves, the runtime directories it writes into, and the matching `.gitignore` entries. `--db-dialect` is reported as ignored rather than silently dropped when it is passed alongside a hub template.

- 78cf0a2: Generate runtime-aware TypeScript, ESLint, Node engine, and development dependency configuration for Client-only, Server-only, and full-stack plugins, including stable package-scoped Queue Job identities.

  Keep plugins aligned with the Agent development contract by giving Queue, System Information, and Workflow Routes path-scoped authentication, documenting the Queue API path and Database declaration source accurately, and storing example tests under each plugin's root test directory.

- fb1a752: Unify Client and Server application composition around the explicit `serviceProviders` contribution and rename Client React tree contributions to `reactProviders`.

  Replace Client bootstrap modules with application-owned ServiceProvider lifecycle hooks, make the default Client start through `ClientApplication` and render through the Browser host, and update built-in plugins and runtime inspection to the new static contribution protocol.

- 78cf0a2: Add declaration-level Server plugin inspection with real Route contribution order, and make the Routes example own a path-scoped authentication boundary.
- fb1a752: Transport public Client configuration through a versioned, safely escaped JSON data block in SPA HTML and read it automatically during Client runtime resolution.

  Apply the same HTML transformation to production static responses and development Vite proxy responses, and document the public `config.yml` Client section in the default template.

## Unreleased

### Patch Changes

- Show Client and Server locale declarations in application inspection without executing locale loaders.
- Make locale-only Client inspection skip unrelated Route and Provider factories.
- Include explicit Client Route and Settings order in inspection snapshots.

- Simplify Client startup into Runtime definition, application creation, and rendering stages by using the shared `@nocobase/app-client/runtime` API.

## 0.1.0-beta.9

### Minor Changes

- 7cdffbd: Add explicit `server/plugin.ts` definitions for Providers, API routes, root routes, database sources, and queue jobs. Register routes in a dedicated Application phase after Provider boot, add reusable HTTP and runtime composition helpers to their owning packages, and remove the default template's duplicate runtime layer and legacy plugin discovery contract.

### Patch Changes

- 7cdffbd: Add reusable application-scope cancellation and disposer lifecycle primitives, and use them for the default template standalone scope.
- 7cdffbd: Add reusable application-scope path, environment, and routing resolvers, while keeping default-template configuration mappings application-owned.
- 7cdffbd: Move public base-path mounting and mounted origin proxy adapters into `@nocobase/app-server-kit` so standalone applications can reuse the host-neutral runtime boundary.
- ce4eab8: Add a focused ServiceProvider plugin example with a tokenized heartbeat
  service, lifecycle management, and an HTTP status route. Pass the Application
  directly to providers and standardize service access through `app.container`.
- 7cdffbd: Replace separate API and root route arrays with one ordered `routes` contribution array. Route factories now receive the Application, create and return their own Hono router, and are mounted automatically at `/api` or the application root according to their definition.

  Standardize plugin server modules around `providers/index.ts` and `routes/index.ts` collection entries, `services/` domain implementations, and a stable `tokens.ts` public contract.

  Generated plugins now declare conventional database and queue contribution directories by default. Missing optional directories are ignored until executable migrations, seeds, or jobs are added.

  Generated plugins now include an App-facing starter Agent Skill under the package's `skills/` directory. Plugin registration and skill synchronization copy these package-owned Skills into registered applications' `.agents/skills/` directories.

  Unify Client page contributions behind one `routes` loader. Plugins now use `defineAppRoutes()` and `defineSettingsRoutes()` to add child Routes to the application's two built-in Client Routes, mirroring how Server plugins use `defineRootRoutes()` and `defineApiRoutes()` with the built-in Hono routers.

- 7cdffbd: Add reusable Node HTTP, WebSocket, and standalone server definition adapters with graceful shutdown handling, Vite overrides, mounted application lifecycle ownership, standard listen configuration, and startup cleanup. Reduce the default template standalone entry to binding its root directory, Runtime Definition, and shared server factory. Derive the application package name from its root package metadata and keep standard standalone routing defaults in the Node runtime instead of repeating them in each Runtime Definition.
- 12dfb68: Add the template-based `@nocobase/create-plugin` scaffold with complete client and server examples, including shadcn configuration for plugin-owned runtime UI and an application-owned Registry component recipe with build, materialize, and publishing metadata. Reuse the `nb3 app plugin` commands from the monorepo root, and register exported server plugin definitions in the application's explicit `server/plugins.ts` composition root.
- 8438765: Add Resend, Feishu, and DingTalk notification Providers; allow Feishu and DingTalk to be enabled together with logical IM targets and channel-scoped `single` or `all` Provider routing; add provider-aware recipient resolution and structured delivery errors; add an access-controlled Notification logs page to Hub settings; and document secure template configuration and authenticated Provider verification.
- 7cdffbd: Move server plugin manifest resolution, Provider loading, and database or queue contribution discovery into the public `@nocobase/app-server-kit/plugins` entry. The default application template now consumes the shared implementation.
- 7cdffbd: Add declarative application Runtime Definitions, shared application Scope, path, and disposal contracts, reusable Node standalone Scope and environment loading utilities, and focused Runtime Config section resolution. Resolve plugins before config factories and pass the complete resolved Runtime into application assembly, making Runtime plugins the single source for both configuration contributions and provider or route registration. Use the shared Runtime assembly across app-host and the default application template so embedded and standalone modes no longer maintain separate structural copies. Remove the template-local Scope and config-loading infrastructure, require standalone entrypoints to pass their resolved application root explicitly, and remove the legacy `/v2/api` proxy contract in favor of each application's local `/api` router.

## 0.1.0-beta.8

### Patch Changes

- a0cc151: Fix plugin utility classes missing from the stylesheet, which left plugin pages unstyled in a generated application: spacing collapsed, buttons stretched full width, and badge colours disappeared.

  The `@source "../node_modules/@nocobase/app-plugin-*/client"` globs never matched anything. pnpm links every dependency as a symlink into its store, and Tailwind's scanner does not expand a wildcard through one, so no plugin file was ever scanned — in this repository or in a generated application. It only looked correct here because workspace plugins resolve to TypeScript sources that Vite compiles, and the Tailwind Vite plugin scans what Vite transforms. An installed plugin resolves to prebuilt `dist/client` output, which Vite does not transform, so neither mechanism saw it.

  A `tailwind.config.mjs` now resolves each plugin's client directory to its real path before scanning, which gets past the symlink, and covers both `client` and `dist/client` so a workspace plugin and an installed one are scanned the same way. `@nocobase/app-client` is scanned through the same mechanism, replacing a `@source` that pointed outside a generated application's directory and resolved to nothing there.

## 0.1.0-beta.7

### Minor Changes

- 062f5b1: Add `settings` to `defineClientPlugin`, a fourth contribution type alongside `bootstrap`, `routes`, and `providers`. A plugin points it at a module that default-exports an array of setting definitions, or a function of the plugin options returning one, and each entry becomes a page in the application's settings centre.

  An entry is either a page — `id`, `title`, an optional `icon` and `access` rule, and a `pageLoader` — or a group that carries an icon and title once for a set of pages. Ids are single URL segments and nesting comes from the tree, so a page under a group is served at `/settings/<group>/<page>`, and a plugin contributing one page declares it without a group and gets `/settings/<id>`. Groups nest one level. Settings and routes share one path space, so a route and a page that would mount at the same address fail resolution with both identities named.

  The default template renders the settings centre, reusing the application shell's chrome — brand, sidebar collapse, theme, and user menu — with `Back to app` where the workspace label sits and no gear pointing at itself. The left rail collapses by group the way the product sidebar does. A page whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either, and a group whose pages are all denied disappears with them. A setting whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either. Authorization's four administration pages now arrive this way, at the URLs they already had, and no longer appear in the product sidebar.

  `client:inspect` gains `--type settings`, and `pnpm plugin:create` scaffolds a `client/settings.ts` entry.

- c8f38c8: Register client plugins explicitly in the application's `client/plugins.ts` instead of discovering them from `nocobase.plugins` through a Vite virtual module.

  Each plugin now ships a `client/plugin.ts` descriptor, exported as `./client/plugin`, that declares its bootstrap, routes, providers, and route component overrides. An application composes them with `defineClientPlugins([...])`, where array order is bootstrap order and a plugin is enabled by being present. The entry is real, type-checked application source: it can be read, diffed, and edited, and Vite reloads it like any other module.

  Plugins can also accept options. `defineClientPlugin` takes an options type that reaches the bootstrap context, the routes and providers factories, and the route component overrides, so an application can pass a custom login page or a notification label at registration.

  `@nocobase/app-plugin-registry-example` only drops its now-unread `nocobase.plugin.client` manifest field; it contributes no client extensions.

### Patch Changes

- f09425b: Add the File plugin with a minimal route-and-store server API, system-administrator Demo management, default-disk fixture initialization, safe Unicode filenames, bounded multipart uploads, hardened content delivery, same-origin requests, observable setup, and independently installable Registry UI.
- 39bd8ec: Fix `pnpm app:dev` hanging at `Starting app dev server...` when a stale process from another project still listens on the Vite port. Port selection bound the wildcard address `0.0.0.0`, which succeeds even when another process holds `127.0.0.1` on the same port, while the readiness probe requested that loopback address and reached the other process instead. The dev server therefore polled a foreign server for two minutes and failed with a misleading `HTTP 404`.

  Port selection now also probes the loopback addresses behind a wildcard host, so it picks a port that the readiness probe can actually reach. Only a genuine `EADDRINUSE` rules a port out, which keeps hosts without an IPv6 stack from discarding usable ports.

- 1a9732a: Re-export the client registration factory as the default from `client/index.ts`, so an application registers a plugin by importing `<package>/client` instead of `<package>/client/plugin`. `client/plugin.ts` still defines the factory and its `./client/plugin` subpath still resolves; the barrel simply re-exports it.

  Every plugin now declares `sideEffects: false`. An application imports the barrel, which also carries types, helpers, and components, and without that declaration a bundler must assume each of those matters and keeps them in the application entry chunk. With it, importing `<package>/client` costs exactly what importing `<package>/client/plugin` cost: the entry chunk is byte-identical for all eight plugins, where before it grew by 696 bytes for authentication and 88 for file.

  The declaration was checked rather than assumed: every client module's top-level statements are pure declarations, with no global assignment and no bare `import './x.css'`. The CSS imports under `app-plugin-workflow/registry` are copied as source by `registry materialize` and never bundled through `exports`. A plugin that later introduces a module-level side effect must drop the declaration.

  `@nocobase/app-plugin-workflow` additionally points `./client` at `./client/index.ts` rather than `./dist/client/index.js`, matching every other plugin. Consuming the built output made the barrel resolve to a stale artifact, which failed the build outright.

- c8f38c8: Add `nb3 app plugin register` and `nb3 app plugin unregister`, so an application generated from the template can install, wire, and remove a plugin. Both are available as `pnpm plugin:register` and `pnpm plugin:unregister`.

  Registering installs the package, records the dependency and the `nocobase.plugins` entry, imports the plugin in `client/plugins.ts`, and copies the skills it ships into `.agents/skills`. Unregistering reverses all four. The editing logic is shared with this repository's own `plugin:register` scripts; only the plugin lookup and the recorded dependency range differ.

  Only a plugin that ships a `./client/plugin` export is written into `client/plugins.ts`. A server-only plugin is registered without it, because importing an export it does not have leaves the application unable to build.

  An application without TypeScript still gets the install, the manifest entry, and the skills; only the `client/plugins.ts` edit is skipped, and the exact lines to add are printed so they can be applied by hand or by an agent.

- a38f531: Restore the `plugin:register`, `plugin:unregister`, `plugin:update`, `plugin:skills:sync`, and `client:inspect` scripts, along with the `@nocobase/nb3-cli` dependency they invoke. A merge resolution dropped them, which left the workflow documented in `docs/cli/README.md` unrunnable: the scripts these docs tell users to run did not exist in the template.

  Nothing at runtime reads these scripts, so their absence broke no build and failed no test. A new test asserts the documented command surface, so the next time one goes missing it fails loudly instead of silently.

## 0.0.1-beta.6

### Patch Changes

- eb195d0: Roll production log files daily and retain up to seven files by default.

## 0.0.1-beta.5

### Patch Changes

- 8fb9319: Declare the pnpm version this package is developed with, so working on it uses the same pnpm as the rest of the monorepo.

## 0.0.1-beta.4

### Patch Changes

- 0465323: Introduce the plugin-based authorization core and permission management UI. Replace the previous authorization API with composable core, database, permission-set, default-access, sharing-rule, restriction-rule, and page plugins; add route access metadata to the application client; publish and enable the authorization app plugin in the default template; and correct the Hub documentation to use the v3 Portal SDK package name.

## 0.0.1-beta.3

### Patch Changes

- 31245b6: Align `nocobase.defaultTemplateVersion` with the package version. Releases now synchronize the two, so an application generated from the template no longer inherits a stale template version.

## 0.0.1-beta.2

### Patch Changes

- 89fc34a: Upgrade Agent Annotations to version 0.1.5 and prevent its runtime files from triggering repeated Vite page reloads.

## 0.0.1-beta.1

### Patch Changes

- 509d812: Localize the shadcn UI components used by applications, plugins, and registries so they can customize their presentation independently. Remove the `@nocobase/app-client/ui` entry point and migrate its consumers to package-local components.

## 0.0.1-beta.0

### Patch Changes

- da1b1b0: 首次发布。
