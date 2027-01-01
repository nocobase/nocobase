# @nocobase/app-plugin-agents

## 3.0.0-beta.9

### Patch Changes

- 42e0f18: Mirror the application shell in right-to-left languages such as Persian and Arabic. The sidebar, its collapse button and the phone's navigation drawer sit on the right, the Agent panel docks or floats on the left, and borders, arrows, swipes and the panel's resize handle follow. Left-to-right languages look and behave as before.
- acb9823: Report Claude Code as unavailable, with the reason and the fix, when it refuses to run because the runner's user is root; a root user that Claude Code accepts, such as in a sandbox, keeps working. A spent allowance or an empty prepaid balance that a service answers with a 429, 401 or 402 now ends the run as out of quota instead of being retried or reported as a sign-in problem. A Codex run that fails while Codex checks its ChatGPT workspace is reported as a network or a sign-in problem instead of an unknown error. When several runners cannot run a tool, one that only needs a sign-in is reported before one that runs as root.
- Updated dependencies [454b686]
- Updated dependencies [621892f]
- Updated dependencies [0e2d7ef]
- Updated dependencies [acb9823]
  - @nocobase/app-plugin-authorization@3.0.0-beta.7
  - @nocobase/agent-protocol@3.0.0-beta.3
  - @nocobase/app-plugin-authentication@3.0.0-beta.8
  - @nocobase/app-cli-client@3.0.0-beta.4

## 3.0.0-beta.8

### Patch Changes

- 8622a56: Explain in the Agents Skill when and how to preset new conversations with a Scope, who can select one, and that every tool must check the current user's permission itself. The registration methods and types carry the same guidance.
- 4b3b8b2: Load people on demand in the agent usage filter and search the active directory in pages.
- 832550a: Every settings list shows the same table heading as Users. The personal, system and member API key lists use the standard data table, become cards on phones, and mark expiring, expired and disabled keys with the standard status badges.
- 0760761: Reorganize long functions and duplicated or unused code without changing behavior.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6

## 3.0.0-beta.7

### Minor Changes

- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

### Patch Changes

- e9fb740: On a phone, Back or a swipe to the right from the Agent panel's conversation list returns to the conversation first, as the arrow does. The Add agent drawer stays open while agents are being added.
- 53ea727: Let a runtime's owner or administrator clear the old quota usage that paused a tool at its threshold, so it takes work again at once and keeps the threshold. Clearing a quota mark now also removes the usage reported with it, and `window` is optional when clearing.
- e1c7a62: Show a list with no records, no matching records or a failed first load as one centered message on the page instead of an empty table with a zero count. Clear filters and Retry sit under the message, and a failed load no longer offers actions that need the list. System settings › Users and › Runtimes use it.

  `@nocobase/app-client` exports `ListEmpty`, `ListNoResults` and `ListError`, with `page` and `inline` densities and default text in every built-in language. `DataTable` and `ListFeedback` render them and take `placeholder` for a page's own icon, title, description and density.

  An application generated from the template now scans the installed `@nocobase/app-client` for Tailwind classes, which it silently skipped before. An existing application merges the new `tailwind.config.mjs` to get these messages styled; see the upgrade Skill's list feedback checklist.

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- fc4c63a: Show the API key, AI usage, plugin and approval management lists on the page background instead of a white panel, as the other lists already are, and give the plugin list's header the same grey background as theirs.
- e22982f: Download less JavaScript before the first page. The Mail client, the inbox popover's contents and the approval form rules are downloaded when they are first used, and the Agent usage page shows its figures before it downloads the charts, with a retry when they cannot be loaded. The client behind `mailClientToken` and `useMailClient()` keeps its methods but is no longer `instanceof MailClient`.
- e9fb740: On a phone, a route drawer whose close asks a question now closes once the question is confirmed.
- 9932395: Update LDAP, mail and agent dependencies to address security advisories and preserve token reporting for agents using earlier ACP responses.
- bb5954b: Changing a password or display name and inviting users now ask before Cancel, the close button, Escape or a click outside drops what was typed. While a password or display name is being saved, its dialog stays open and the browser's Back button does not leave the page.

  A failed save now shows above the first field of the change password, display name, invite users, new role and model service dialogs and of the Appearance page, and what was typed stays. A wrong current password, a new password of the wrong length, two new passwords that differ and an Appearance value the server refuses are told under their own fields.

  The model service dialog marks its required fields, and deleting a role asks in an alert dialog that a click outside no longer closes.

- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- fe92a09: Simplify the role and API key permission editor with neutral risk tooltips, true select-all checkboxes, compact toolbar controls, and shorter action labels with hover descriptions across all 12 locales.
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
- Updated dependencies [9932395]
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
  - @nocobase/app-cli-distribution@3.0.0-beta.4
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/acp-bridge@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5

## 3.0.0-beta.6

### Patch Changes

- ae210cd: Size dialog footer actions the same when they are grouped in a layout element

  The shared footer rule matched only direct children, so buttons grouped in a `div` beside a hint kept the ordinary button height. Actions of the default and large sizes inside such a group now get the footer height too, while small and icon buttons keep theirs, and a long hint wraps before the action labels do. The model price dialog and the steps for adding a runner now use the standard footer. An existing application owns its copy of `client/styles.css` and receives the rule when it upgrades its template.

## 3.0.0-beta.5

### Minor Changes

- 2632174: Add runtime external CLI access configuration under **System settings › AI › CLI** (`/settings/cli`), allowing administrators to enable or disable external CLI access (off by default), enforce read-only mode, customize the active CLI command name and display name without rebuilding the tarball, and control open modules while keeping hosted runtimes, online agents, and MCP unaffected. Running `<command> update` follows a renamed command even at the same version and keeps people signed in.

### Patch Changes

- 4e47726: Keep message history filters and input validation consistent across chat endpoints.
- 4e47726: Reuse runner, run and variable request handling across personal and settings routes while keeping their authorization separate.
- d57dab2: Share model errors between the gateway and search providers without a circular import.
- 299fe15: Show the required asterisk after the label of every required field when editing a model price, changing the password or display name, editing a mail template or label, and adding a department, members or a job title.
- b2b91d4: Give the right-side drawers of system settings one width and title size, lay out a member's departments in two lines each, and align a scheduled run's timeline with the drawer's content.
- 5c53559: Remove a circular dependency between conversation storage, attachment handling and sharing.
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [e0db229]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [059d42e]
- Updated dependencies [4e47726]
- Updated dependencies [71dbb67]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-cli-client@3.0.0-beta.3
  - @nocobase/app-cli-distribution@3.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-file@3.0.0-beta.4
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.4

### Minor Changes

- f8fb399: Let an application ship skills with its code: `skills.declareShipped()` adds them to the library, updates the ones nobody changed when the application is upgraded, and leaves changed, renamed and deleted ones alone. An older release starting beside a newer one changes nothing. The Skills page marks them as app-provided and offers the newer version of a changed skill to compare, take or dismiss.

### Patch Changes

- 021b633: Keep a chat message the server refused, such as one sent while the agent was replying, when the page is reloaded: it shows again as "Not sent" with its files, to send again or discard. It is kept for the signed-in person in the current browser tab only, and forgotten once it is sent, discarded or the person signs out. A message whose files were deleted after a day says so, and discarding a message deletes its files. An application that mounts its own `ChatProvider` gets this by passing `memoryScope`.
- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate Agents, runtimes, model services, skills, usage, MCP access and the chat in full into all twelve languages, and rewrite the Japanese, Korean and Russian wording, which was partly literal or wrong. Known refusals, such as an agent that already exists or a model that is no longer available, are explained in the interface language instead of the server's English. The translation guide adds the terms for a coding tool, reasoning effort and quota. Filters, search hints and the usage selectors are as wide as their text needs, and the hint in Add agent says that the model service will be saved, not that it already was. When a model service cannot be reached or a model does not answer, the reason, such as a refused key, a timeout or a reply that could not be read, is given in the interface language too, and a refusal that has no translation yet shows a general message instead of English. Importing a skill tells an archive that unpacks to more than the size limit, or is itself over the upload limit, from one that cannot be read, and a damaged archive is refused instead of answering an internal error. The switch of a model service says enabled and disabled as the rest of the page does, and a column of per-tool limits has room for “no limit” in every language. The French hint of an empty required field in user and role forms now reads like the other hints.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [5c95324]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [e1b1e1c]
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
  - @nocobase/document-extractor@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.4
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/app-plugin-file@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

## 3.0.0-beta.3

### Minor Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- 33db4e3: Put the conversation list's search and filters behind icons on its title row, show All / Needs me / In progress as tabs with counts, collect the agent and source filters in one menu, and make an enabled web search easier to see.
- 98e3163: Let people save a Chat Agent they may chat with as their own default agent in personal settings, instead of refusing it with "You are not allowed to do this."
- 200551b: Show a plus on every New conversation button and name it on hover in the side panel's conversation list, so it no longer looks like an edit action.
- 018a494: Open a conversation right away on My conversations when the address names none: the latest that needs you, else the latest, else a new one. A phone still shows the list first.
- 9e91683: When the application server cannot reach a model service being added, say so and what to check instead of marking the API key as wrong. Listing models and checking a connection now answer an optional `reason`, `auth` or `network`, with a failure.
- eac8722: Validate installer arguments and paths, clean up completed remote runs, and honor JSON help and workspace build settings.
- cd4302f: Reduce the cost of replaying long conversations and loading skill versions and run events.
- eac8722: Return complete list metadata and structured size errors, honor all granted fields and collection keys, protect rule submissions, and resume incomplete knowledge indexing.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- 89c33e2: Release conversation channels after finalization errors and reconnect shared UI streams on the next request after Redis recovers.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 16ec355: Polish several system settings pages. Authentication renames its sign-in preview to "Sign-in page contents", since it lists both shown and hidden entries. The system key search and the MCP module search show a magnifier and a button that clears the search in one click; clearing the MCP search keeps which modules are open. "Reset to default" on Appearance and the other configuration settings is a small button with a restore icon that reads as clickable without hovering. The page size menu on Departments & members and Job titles is the same menu as the Users list, still offering 10, 20 and 50.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [89c33e2]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [eac8722]
- Updated dependencies [eac8722]
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [eac8722]
- Updated dependencies [e3fd0f2]
- Updated dependencies [fc6a48b]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [31e1633]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/document-extractor@3.0.0-beta.2
  - @nocobase/acp-bridge@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.3
  - @nocobase/app-cli-distribution@3.0.0-beta.2
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/markdown-mermaid@3.0.0-beta.2
  - @nocobase/app-cli-client@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/agent-protocol@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.2
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Minor Changes

- 5178479: Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.

### Patch Changes

- 2ffe2ab: List System settings permissions in one flat table that follows the settings menu's order, showing the submenu or module above a page as a short path such as `AI › Providers`, searchable by it, and following an application's `systemSettingsMenu` through the new `settingsMenu` field of the page catalog. A submenu a plugin declares at the root with `kind: 'submenu'` is listed with its pages, and an agent's custom actions list System settings in the same order and under the same paths, placed by the new `useSettingsMenuSlots` hook from the settings menu and each action's new `pages` field in `GET /api/agents/actions`, so a member who may not grant a settings page still sees its actions under that page. Operations in every permission editor now wrap by their own width instead of a fixed four-column grid, risk and status tags no longer break inside, the Enter page column keeps its title on one line, and the role list gives the role name its own line.
- bae9564: Show built-in maintenance schedules as read-only tasks, keep API key maintenance running without the Scheduler plugin, and enable run history settings in the default template.
- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [9f3a395]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [dacd417]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [1ae63e1]
- Updated dependencies [3dac135]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-authentication@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.1

## 3.0.0-beta.1

### Minor Changes

- d1ce77c: Add MCP access, an MCP server for external AI clients: clients such as Claude Code, Cursor, Codex and OpenCode connect to `/api/mcp` with an API key and use the application's business API through three tools (`list_modules`, `list_actions`, `invoke_action`), each call running with the caller's role permissions, row-level rules and key scope. It is off by default. The MCP entry of System settings (MCP access) turns it on, limits it to reads and chooses the modules it exposes, group by group, and the account menu's "Use in MCP client" shows the endpoint, each client's configuration and a prompt any other coding agent can follow to add the server, leaving the API key for the person to fill in. Request logs name MCP calls `mcp`.

### Patch Changes

- 9c18e9b: Grant Use MCP to roles and scoped API keys under Business operations, separately from View settings and Manage settings. Existing MCP grants migrate automatically.
- ec289b2: Support layered right-swipe and Back navigation on the mobile Agent conversation panel: render the panel in a full-screen right-side `Drawer`, nest historical conversations opened from the list in a second right-side `Drawer` with a Back button on single-column history headers, replace the overlay entry on mobile full-screen handoff, and collapse orphaned overlay entries on backward history traversal in `NavigationGuardProvider`.
- d6bb34f: Keep the header and page title bars on screen when a phone's software keyboard opens: the shell follows the dynamic viewport on Android and fits the visible area on iOS Safari, and the Agent panel no longer loses its top to the browser's scroll offset or keeps an empty strip above the keyboard.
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
- Updated dependencies [dc7da7d]
- Updated dependencies [86a85a2]
- Updated dependencies [eb81b81]
- Updated dependencies [91b804a]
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
  - @nocobase/agent-protocol@3.0.0-beta.1
  - @nocobase/app-plugin-file@3.0.0-beta.1
  - @nocobase/acp-bridge@3.0.0-beta.1
  - @nocobase/app-cli@3.0.0-beta.1
  - @nocobase/app-cli-client@3.0.0-beta.1
  - @nocobase/app-cli-distribution@3.0.0-beta.1
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/cli-envelope@3.0.0-beta.1
  - @nocobase/document-extractor@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/logging@3.0.0-beta.1
  - @nocobase/markdown-mermaid@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 2.0.0-beta.35

### Patch Changes

- 9e111d3: Keep the default agent for new conversations in sync between the side panel and My conversations, even after a reload.
- 897f436: Show Antigravity usage and pause new work only for the model group that reaches its quota or configured threshold.
- Updated dependencies [897f436]
- Updated dependencies [ed9e0cb]
- Updated dependencies [10b3e72]
- Updated dependencies [3965d60]
  - @nocobase/agent-protocol@0.1.0-beta.29
  - @nocobase/app-server@5.0.0-beta.23
  - @nocobase/app-cli@1.0.0-beta.55
  - @nocobase/app-client@4.0.0-beta.24
  - @nocobase/app-cli-client@0.1.0-beta.35
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/app-plugin-file@1.0.0-beta.42

## 2.0.0-beta.34

### Minor Changes

- 0934a71: Improve the chat panel and conversation pages: the panel reopens where the same person left it after a reload and forgets it on sign-out or a change of person; the panel's conversation list gains an "Open full screen" button and is replaceable as `PanelHistoryHeader`; `agents({ icon })` sets the chat's icon, and the header button reads "Open chat" / "Close chat"; Chinese copy says 对话 for conversations throughout; an online conversation's full page no longer repeats its agent under the title; a tool step registered with only a `label` no longer shows the raw tool name, and `label` also accepts a function or a translation key that follows the language; unread conversations show one dot after the title instead of a "New reply" tag, warnings use the theme's `--status-warning`, and the current and hovered rows use the navigation's colors; settings tags render as the standard `Badge`.
- a98ba37: Customize linked records, link visible page records on the first message, share the panel's default agent selection, and start online conversations by Chat Agent ID.

### Patch Changes

- 88259c1: Support `requiresAll` on CLI routes so the manifest and the default agent policy check every required action alongside the primary action and any alternatives.
- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [4c6ce56]
- Updated dependencies [56e12f7]
- Updated dependencies [998cdd5]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-cli-client@0.1.0-beta.34
  - @nocobase/app-cli@1.0.0-beta.54
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.42
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 2.0.0-beta.33

### Minor Changes

- e55d1ca: Enforce Agent action permissions and human-only exclusions on `OnlineAgent` (Chat Agent) credentials, add `actionScope` (`caller_business` | `custom`) with a database migration and API support, add actions-only mode (`showScopes`), inline human-only person icon tooltips, and shared helper loaders to `@nocobase/app-plugin-authorization`, and upgrade Agent editing to a full two-tab child page (`Basic settings` and `Action permissions`) with a sticky save bar reusing the shared permission editor UI.

### Patch Changes

- Updated dependencies [e55d1ca]
  - @nocobase/app-plugin-authorization@1.0.0-beta.49

## 2.0.0-beta.32

### Minor Changes

- 63d47f3: Choose the reasoning effort and a Coding Agent's runtime in the chat composer. A Chat Agent offers every thinking level: a new chat starts with the one chosen, and an existing chat saves a change at once. A Coding Agent offers the levels its runtimes report, and each message carries the chosen one. A new Coding Agent conversation can start on a chosen online runtime or on Auto, which follows the person's preference; an existing one can switch to another online runtime after a confirmation, and the switch applies with the next message, with a notice to undo it until then. A chosen runtime that goes offline holds the message until the person chooses again, and a switch the server refuses is kept for the next try. An existing conversation without a model to choose names its agent in the composer wherever it is shown, so `ConversationView` no longer takes `identity`. Where the composer is narrow, such as the side panel or a phone, the effort, the runtime and web search fold into one Conversation options button that marks a non-default choice. `GET /api/agents/chatAgents` now lists each Coding Agent's online runtimes the caller may start a conversation on, and `GET /api/agents/conversations/{id}/runners` says whether each runtime is shared with the team or personal.
- dd7aa0a: Add branded application CLI onboarding ("Use <App> in agent") for external coding agents through `@nocobase/app-plugin-agents`: support fallback distribution directories in `@nocobase/app-cli-distribution`, add a `userMenuItems` extension point in `@nocobase/app-client`, register the `agents.cli/use` permission, `GET /api/agents/cli/info` route, automatic universal CLI build hook (`afterServerBuild`) with layered `storage/runners/dist` -> `dist/runners` lookup and default `@nocobase/agent-runner` npm pin, account-menu onboarding dialog (agent prompt, manual setup, API key env vars, token regeneration, and admin empty-state guidance), single-source `nocobase.cli` branding and default bundled CLI Skill in `@nocobase/app-template-default`, conflict-free brand derivation in `@nocobase/create-app`, and updated application CLI guidance in `@nocobase/app-skills`.

### Patch Changes

- 6290703: Let a context chip in the Agent panel's composer, and the chips under a sent message, use the full width available before truncating its label.
- Updated dependencies [6dfdd78]
- Updated dependencies [d9fd004]
- Updated dependencies [9190175]
- Updated dependencies [e9d3901]
- Updated dependencies [1f2e5ee]
- Updated dependencies [dd7aa0a]
  - @nocobase/app-client@4.0.0-beta.22
  - @nocobase/app-server@5.0.0-beta.21
  - @nocobase/i18n@2.0.0-beta.4
  - @nocobase/app-plugin-authentication@2.0.0-beta.34
  - @nocobase/app-cli@1.0.0-beta.52
  - @nocobase/authorization@1.0.0-beta.21
  - @nocobase/app-cli-distribution@0.1.0-beta.5
  - @nocobase/app-plugin-file@1.0.0-beta.41

## 2.0.0-beta.31

### Patch Changes

- 8250d00: Show the agent picker in the composer's toolbar in the chat side panel as on the full-page view, keep the panel's header on one row with a conversation's agent and runner in the composer's toolbar, and list agents in one plain list without search, headings or gaps in both new and existing conversations, keeping an agent that cannot answer visible but disabled with the reason, even when it is the current one, and truncating a long name so the reason and the check stay visible. Remove the Chat Agent / Coding Agent switch from the side panel, its conversation list and the conversations page: the lists show every conversation and filter by any agent, a Chat Agent included, and a new conversation offers every agent, starting with the last used or default one, so the agent picked decides what it can do.
- e63ec2e: Check alternative business actions when listing CLI commands and handling direct agent requests and show invalid fields in terminal errors and in the optional JSON error.details.fieldViolations array.
- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

- a76c53f: Show a Chat Agent turn that reaches its step limit as paused with a Continue button instead of a failed reply, and let the virtual shell write to `/dev/null` so `2>/dev/null` and `> /dev/null` no longer stop the whole command.
- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [85624f7]
- Updated dependencies [f42755f]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-cli-client@0.1.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/app-cli@1.0.0-beta.51
  - @nocobase/app-plugin-file@1.0.0-beta.41
  - @nocobase/app-plugin-authorization@1.0.0-beta.48

## 2.0.0-beta.30

### Minor Changes

- 635e4c7: Count Chat Agent conversations in the usage report alongside Coding Agent runs. Each Chat turn is recorded as a finished run with its tokens, so the usage page, its agent, person, model and agent type filters, and a conversation's own usage now include Chat Agents. Usage viewers count everyone's conversations without seeing their titles, and the usage and cost of a deleted conversation or model service stay in the report. Chat usage recorded before this release is listed apart on the usage page, and Other model use now shows only the application's own model calls, with a daily trend and totals.

  The usage page adds key figures, an agent type filter, Reset filters, Chat and Coding badges, and CSV or JSON export, and groups models by the model service or coding tool that served them. On the Prices tab, every model of every model service can be priced, embedding and rerank models and disabled or deleted services included, with cache read and write prices, a currency and a note in a dialog that checks each amount. Deleting a model service keeps its prices. A price change made from an outdated table is refused with `REVISION_CONFLICT` when `PUT /api/agents/prices` carries the `revision` from `GET /api/agents/prices`, so two people saving at once never lose each other's prices.

### Patch Changes

- 8bc0034: Separate chat, personal and administrative Agent access and configure each agent's business, portal and system actions. Enforce key scopes and sign-in requirements for Agent writes with custom API key headers. Preserve authorization checks for previously ejected variable, skill, usage and runner routes. Stop application replicas before migrating existing grants and review custom API clients and ejected routes for the new paths.
- 1a619b3: The chat side panel and the conversations page no longer show the same conversation twice. While My conversations is showing, the side panel stays closed, and the Agent button and ⌘J / Ctrl+J move the focus to the page's message box, opening a new conversation first where a phone shows only the list. On a shared conversation's read-only snapshot the button is disabled and says why, and the shortcut does nothing. The side panel shows the agent, model and thinking choices in its header. Open in side panel now returns to the page the person came from, or to Home after a direct link or a refresh, and the panel stays open there. The Agent button has the shape of the header's other buttons, a new icon and a pressed state. The side panel can be dragged wider or narrower from its left edge, and keeps that width across visits. Between 768px and 1279px wide it covers the right side of the page instead of narrowing it. A panel opened expanded by a link offers Restore panel. Moving a panel draft to the full page keeps its uploaded files instead of uploading them again, and keeps the Chat Agent or Coding Agent switch. The full-page button is disabled while a message is being sent. A failure to move the draft shows in red and clears when the conversation changes.

  `/chat/:conversationId` now opens My conversations with that conversation selected; an application that leaves out the My conversations route keeps it as the conversation's own page. Both routes span the full content width, and the breadcrumb names the open conversation. The details column stays hidden until the person shows it, and the choice is kept. Messages and the message box keep a readable width. A conversation's title shows a placeholder while it loads. The empty conversation on this page no longer says that the page's content is sent as context. The page's conversation list searches titles and message text on the server and filters by agent and by where a conversation started. With both Chat Agents and Coding Agents configured, it switches between them. Each row names its agent and offers rename, share, archive or restore, and delete. The Archived button at the foot switches back to open conversations. Deleting the open conversation from its row returns to the list. Load more waits for the page it is loading, and a failed page shows with a retry. Switching between open and archived conversations no longer shows the other list for a moment. Each row opens with a button that no longer contains the row's other buttons. `ChatConversationPage` can restore an archived conversation, and its shared snapshot goes back to the conversation list.

  Personal settings › Agent puts the default agent, reasoning effort and the new runtime preference (`runnerPreference`) in one compact Preferences card. When no agent is available, it explains that instead of offering a system default. My usage counts cached tokens, as the Usage page does. It lists each agent, notes runs without a price, says when there were no runs, and stacks its figures on narrow screens. My runtimes shows busy, low disk, waiting for update and upgrade required, and lists runtimes shared with the team. It offers Add a runtime only to people who can open Runtimes settings, and tells everyone else to ask an administrator. Registered preference sections follow their `order` among the built-in ones. A failed background refresh keeps what was loaded. `EffortPreference` and `RunnerPreference` are exported from `client/profile`.

- c259b27: Fix the AI settings pages (Agents, Model services, Runtimes and Skills): actions now follow the permissions the server checks, the team default Agent is set from the Agent page again, the model service editor works with providers other plugins register and keeps invalid input visible, quota ceilings are saved per tool with the new `quotaLimitsPatch` field so concurrent saves no longer overwrite each other, skill drafts survive background refreshes and ask before being left, and the services, runtimes and skills lists gain search, filters and pages.
- d493a9d: A business plugin can now open the chat panel on a conversation in its online agent scope with `useChatPanel().openScopedChat({ scope, subject, uiSources, draft })`. The panel keeps its conversation when it is in the same scope and has no message yet, or when it is about the same subject, and replaces its context and draft with those of the latest entry, so a message never carries another record's context; otherwise it creates one conversation in that scope. A first message still being sent keeps the conversation for its own record. If creating the conversation fails, the panel stays as it was and the call rejects, so the context never lands in a conversation outside the scope. Clicks made while one is being created wait for it, so opening the agent from several places in a row no longer fills the history with untitled conversations, and a conversation in progress about the same record is not replaced.

  An `emptyState` slot registration can name a `scope`: it then replaces the panel's introduction on an empty conversation opened in that scope, also when the page asked to hide the introduction, so a business can explain what the agent may do there and offer examples that fill the message box. Every `emptyState` component now also receives the conversation, its scope and its subject.

- 8bc0034: Enforce the configured agent actions on direct requests to CLI routes and document how the Default template derives mail and user scope commands from the authorization catalog.
- a2cc867: Plugins can register application configuration forms with `defineConfigFormsProvider` or `registerConfigForms` from `@nocobase/app-client/config`. Agents, Knowledge, File, Mail and Notification now remove their forms when the client shuts down.
- 957e1b5: Give the Interface and appearance, Mailboxes, File storage and Notification channels sections of System settings › Application configuration panels of their own: a live preview of the application shell above grouped branding, color, layout and footer controls; the OAuth redirect URL to copy above the mail Providers; setting a default disk and testing a running disk from its row; and the built-in notification channels apart from the others. Mail, file storage and notification settings pages link to their section for people who may open it, and the AI agents and knowledge base sections get translated titles. Named entry cards accept extra row actions through `renderActions`, and a variant registration can give its rows an `icon`.
- 585f28e: Report missing configuration sections required by registered server plugins and their providers during configuration checks.
- 18a8c01: Harden file storage and make it start cleanly.

  `@nocobase/app-plugin-file`: the content route under `accessPath` now serves a record only when its `disk` is the exposure's disk and its `key` is exactly `<storagePrefix>/<uuid>.<ext>` (`<uuid>.<ext>` at the root), so a record written through a broad create or update Policy can no longer read other files on the disk, such as `config-store.yml` under the storage directory. Content URLs of objects stored under an earlier `storagePrefix` answer 404 until the objects are moved and their records updated. Every upload stores `Content-Disposition: attachment` with the object, and redirect mode now redirects only to a signed S3 or OSS URL, for public objects too, that makes the storage answer as an attachment; on a local disk or a custom driver it streams the file with the same headers as stream mode, so an uploaded HTML file can no longer run on a storage origin. Redirect mode checks that the object exists before redirecting, so a missing object answers 404 there too, and stream mode opens an S3 or OSS object once instead of checking it first. `getStorageUrl()` signs a bare `{ disk, key }` as an attachment named after the key. Stored filenames also drop C1 controls and bidirectional formatting characters and are capped at 255 characters. `uploadOne` and `uploadMany` now hold every file to the exposure's `maxSize`, which is now a per-file limit in bytes rather than a cap on the whole body, or without one to the exposure disk's `drive.disks.<disk>.maxFileSizeMb` (413 `FILE_TOO_LARGE`); `uploadMany` accepts at most `maxFiles` files per request, default 20 (400 `TOO_MANY_FILES`); and the body may carry `maxFiles` such files plus their multipart envelope (413 `BODY_TOO_LARGE`). The body's size, the file parts in every field and each file's size are checked on the request stream as it arrives, with or without a `Content-Length` and for chunked requests, so a batch over a limit is refused as a whole and reading stops at once, and a file sent outside the `file` field is refused instead of dropped. The file storage routes answer `Cache-Control: private, no-store`; a disk check times each step out after 15 seconds, deletes its temporary file again once a write that outlived its timeout lands, keeps the disk busy until then, joins a check already running for the same disk, is recorded in the audit log and logs through the application's logger. `GET /api/file/storage` reads each setting's source from the configuration's provenance, so values from the configuration store, a deployment file or the environment show as `config`, adds `sources.urls`, shows an OSS custom domain's host and counts it in the location's source, no longer flags a directory named `..files` as outside the application, and counts each feature's files per disk (`stats.disks`). A rolled back upload now tries to remove every object even when one removal fails.

  `@nocobase/drive`: an S3 disk may omit `credentials` to use the AWS SDK's default chain, such as an IAM role; a disk with an unknown `driver` fails when used instead of silently becoming an S3 disk; `parseDriveDiskConfig()` accepts `oss` disks with the rules the OSS driver applies; OSS errors keep the upstream error `code` (such as `AccessDenied`) without the SDK message; and the local filesystem driver refuses to read the backup bookkeeping under `.nocobase-backup`.

  `@nocobase/app-server`: serving the page no longer creates Drive while the routes are built, so an application whose default disk is an `s3` disk without a bucket starts and an administrator can open the file storage settings to see why; an `s3` placeholder whose bucket holds only spaces is dropped like an empty one.

  `@nocobase/app-plugin-agents` and `@nocobase/app-plugin-mail` no longer create Drive while booting for the same reason: Agents falls back to the default upload limit until Drive can be created, and Mail creates Drive when an attachment is first stored.

  `@nocobase/app-template-default`: new applications no longer declare an empty `s3` disk, which the file storage page reported as incomplete; `config.example.yml` carries a commented S3 disk example instead.

- e613ce1: Keep business Skills available alongside team defaults in online chats, allow applications to set a model step limit for a scope, and tell users when a turn reaches that limit.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- Updated dependencies [b8bc80f]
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
- Updated dependencies [723f1ba]
- Updated dependencies [9432400]
- Updated dependencies [5e0140d]
- Updated dependencies [18a8c01]
- Updated dependencies [bd5ddee]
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
- Updated dependencies [5e0140d]
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-cli@1.0.0-beta.49
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/app-plugin-file@1.0.0-beta.40
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 2.0.0-beta.29

### Minor Changes

- 855c007: Enable native web search for Ollama Cloud chat models using the configured model service key.
- 9a9f07d: Support Command Code over ACP in Runner tools and personal sessions.
- 0cbafeb: Add TRAE CLI as an optional coding tool for Runners and personal ACP sessions. Runner detection reports the installed version and sign-in instructions when TRAE CLI requires login.

### Patch Changes

- c0f142a: Continue existing conversations with the first available allowed model when their selected model is unavailable, or return a model unavailable error if no allowed model can answer.
- f919569: Give application developers a checked pattern for read-only agent access to business data, and explain when a route refuses the built-in agent's credential.
- 477e321: Preserve ACP tool categories, titles, and file locations in runner events and update the same tool step in live and reloaded conversations when details arrive after it starts.
- e4898fb: Allow an idle native conversation to refresh its scoped model list and select a newly added model while keeping its saved prompt and tools.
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
- Updated dependencies [9a9f07d]
- Updated dependencies [14b10c0]
- Updated dependencies [0cbafeb]
  - @nocobase/app-server@5.0.0-beta.18
  - @nocobase/app-cli@1.0.0-beta.48
  - @nocobase/db@1.0.0-beta.33
  - @nocobase/app-plugin-authentication@2.0.0-beta.31
  - @nocobase/logging@0.1.0-beta.9
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/acp-bridge@1.0.0-beta.10
  - @nocobase/agent-protocol@0.1.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.39
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.46
  - @nocobase/app-cli-client@0.1.0-beta.32

## 2.0.0-beta.28

### Minor Changes

- 7dcca87: Let applications eject and customize the Agents pages and API endpoints, and ship their source in the plugin package.

  Update any application overrides or exclusions that use `runtimes-connect`, `skills-new`, or `skills-detail` to use `runtimesConnect`, `skillsNew`, or `skillsDetail`, respectively.

  Tests that mounted the Agents route factories can import the production `routes` array from `@nocobase/app-plugin-agents/testing` and call each contribution’s `createRouter(app)` in mounting order.

- 22ca428: Add a `hideEmptyIntro` option to `openChat`, so a page that hands over only its context can open the chat panel on a new conversation without the empty conversation's introduction.

### Patch Changes

- 5b76191: Make the UI component check pass on the Default template: the checker accepts a concealed file input opened by a Button, a native element in either branch of a primitive's conditional `render`, a click handler that only stops propagation, pointer dragging on a separator and a key-delegating canvas; the template's and the agents panel's attachment file name, filter condition remove button and flow diagram note rows use `Button`, and its thumbnail, long text and home capability cards carry reviewed exceptions.
- Updated dependencies [ba83269]
- Updated dependencies [0709d4e]
- Updated dependencies [f4e2488]
- Updated dependencies [c48fc3c]
- Updated dependencies [10b7ca8]
  - @nocobase/app-cli@1.0.0-beta.47
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-plugin-file@1.0.0-beta.38
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18
  - @nocobase/app-cli-distribution@0.1.0-beta.4

## 2.0.0-beta.27

### Minor Changes

- e90ca5b: Add agent is one drawer for Chat Agents and Coding Agents: check models from the listed model services or coding tools and each becomes an enabled agent with default settings. Every source is listed in its own section: models whose agent is enabled stay there, checked and locked; a model whose agent was disabled can be checked to enable that agent again with its settings kept, instead of adding another; and a source that cannot be used now shows its fix above its models, and a model service or a runtime can be added from the drawer. People who manage model services can also add a chat model the provider does not list by its model ID, below a service's models or from a search that found nothing; it joins the service only when its agent is added. A provider without a model list can be connected from the drawer through a model ID that answers with the key, and updating a model service accepts `addModels`, which adds models without dropping ones added meanwhile. What an agent is good at is now optional when adding, editing and enabling it, and it is shown and edited only in the agent's settings, no longer as a column of the Agents list.

  The Agents list has a row menu for editing and enabling or disabling each agent. Chat Agents can also be deleted there, which makes their models selectable again. People with view permission can open read-only settings from the list.

  The descriptions of Chat Agents and Coding Agents now say what each kind does and what it needs, and the Usage page names the agent types Chat and Coding, as the Agents list does.

- 30e7d75: The Agent panel and conversation page now show an agent's reply as a transcript instead of a bubble: its reasoning and tool calls fold into one summary line per group ("Thought 2 times · Ran 2 commands · Read 1 file") that opens to one row per step, with command output in a terminal box (its last 200 lines), file edits as diffs with their line counts, MCP calls as server and tool, and web search sources as links. A group stays open while the agent works on it and when a step failed, and folds away when the reply finishes. Calls waiting for approval show an amber card with the command and then a one-line receipt (with the reason of a denial); sub-agents and todo lists get cards of their own; each finished turn ends with its duration and tokens; a failed run shows its reason with Retry when the run's record shows its agent never took the message (starting it again with the same message, files and page context; otherwise it says to send the message again), and the run log; where the run's events can be read, each call shows how long it took and a sub-agent card shows its steps; messages sent while the agent works say they are queued; code blocks show their language with a Copy button. `agents.toolRenderers.add` accepts `label` and `summary` (and makes `component` optional) so an application tool without a card reads as its label and one line among the steps. A person's long message (such as a pasted log) and an earlier agent answer longer than about 400px fold to a preview with Show more and Show less; the latest answer always shows whole.
- e90ca5b: The Agents list explains why an agent is unavailable now: its "Unavailable now" tag opens a tooltip on hover, keyboard focus or tap that names the reason and where to fix it (its model not checked as a chat model, the model service turned off, without an API key or deleted, or no runtime online), and the Source column gives the same reason in short. The agent list API adds `serviceProblem` to tell a Chat Agent's unavailable service apart.
- e90ca5b: Chat Agents: each chat model of a model service becomes an agent added on the Agent page, with a name, what it is good at, a reasoning level, web search and who may chat with it. The chat panel lists the Chat Agents a person may use by name, and each brings its own model, thinking level and the team's default skills; a conversation whose agent is gone stays readable but cannot continue. The Agent page shows Chat and Coding Agents in one table with a type filter, adds an agent by choosing its type first, and edits one on a single settings page with a read-only source, including a Coding Agent's permission level. An upgrade adds a Chat Agent for every enabled chat model.
- e90ca5b: Saving a model service can add a Chat Agent for each chat model newly checked in it. The option sits below the models, checked by default, and counts only chat models that were not offered before and have no agent yet; models that already have one are marked in the list. It is not offered for a service saved off or to people who cannot manage agents. The model service API takes `addChatAgents` for the same: the service is saved first and the answer reports each model's agent. The toast lists the agents added with a link to the Agent page, or names each model whose agent could not be added and why, with a retry for those alone.

### Patch Changes

- e73ef29: Run the agent conversation's message scrollbar along the right edge of the side panel and the conversations workspace, with space between the messages and the scrollbar.
- ac7d875: Show actionable failures in Agent conversations, let model-service administrators inspect safe provider codes, remember optional approval denial reasons, and open all saved tool output from its preview.
- 25c06fc: Say a failed, cancelled or unconfirmed agent reply once, with one status card in the reply's place: a short title, the reason or a reminder to check completed actions, and Resend or Refresh history on the latest turn only. The repeated notices below the messages and above the composer are removed.
- e90ca5b: Explain Chat Agents in the Agents plugin Skill: the chat panel answers only through them, how to add them through the API or when saving a model service, editing, disabling and deleting them, the upgrade migration, and the reasons an agent shows "Unavailable now" and where to fix each.
- eabb5d1: Chat Agent conversations show the Chat Agent's name instead of "Online agent": on the conversation's agent tag, as the author of its replies and in its details, following a rename, and marked unavailable once the agent is disabled or deleted. A conversation without a Chat Agent, such as one started before Chat Agents existed, shows its model service and model. The chat agent list and the "My default chat agent" setting list the real Chat Agents and Coding Agents only; with no team default set, the first Chat Agent is the default, and a default saved as the former online agent reads the same way. When both kinds are configured, a new conversation and the conversation list offer a Chat Agent / Coding Agent switch. A shared conversation shows its recipients the same agent name, avatar and availability as its owner.
- e90ca5b: Switching a chat to another Chat Agent now brings that agent's thinking level and turns web search off when the agent does not allow it. A conversation whose Chat Agent is gone stays read-only even when another agent is chosen, and a chat-panel conversation whose scope gives its models can be created again.
- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- Updated dependencies [049ce37]
- Updated dependencies [a5b0f1d]
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
- Updated dependencies [b2eb716]
  - @nocobase/agent-protocol@0.1.0-beta.27
  - @nocobase/app-cli-distribution@0.1.0-beta.3
  - @nocobase/app-cli-client@0.1.0-beta.31
  - @nocobase/app-cli@1.0.0-beta.46
  - @nocobase/app-server@5.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.29
  - @nocobase/app-plugin-file@1.0.0-beta.37

## 2.0.0-beta.26

### Patch Changes

- 0aa9a2d: Open the Agent panel at once on its first use. The panel's code and the data its first screen shows (the agents, the chat models and the conversation list) now load once the page has finished loading after sign-in and the browser is idle, and as soon as the Agent button is hovered or focused, into the plugin's query cache. Until the code arrives, a placeholder of the panel's size — its title bar, loading rows and the message box's outline — stands in for it beside the page, or full screen on a phone; ⌘J / Ctrl+J and Escape close it and return the focus as they do for the panel. The panel no longer goes through `React.lazy`, whose Suspense reveal throttle held a first opening back for up to 300 ms after its code had arrived, and it loads only the panel rather than the conversation page and workspace that share its entry. A browser with data saving turned on loads the panel only when it is reached for.
- @nocobase/app-cli@1.0.0-beta.45
  - @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/markdown-mermaid@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.44
  - @nocobase/app-plugin-file@1.0.0-beta.37

## 2.0.0-beta.25

### Patch Changes

- 047b455: Agents get business actions without application wiring. A plugin marks an action that every agent may take for a person who holds it with `agentDefault: true`, next to `humanOnly` for one no agent takes. Without a catalog or a gate of the application's own, the agents plugin offers the actions of the businesses placed under Business, gives every agent the `agentDefault` ones, and lets a run hold those the person who woke it holds. The role editor lists the businesses plugins place under Business without the application selecting them, and marks human-only actions. The Agent page's Business actions tab lists the actions only a person takes, links to Roles & permissions, and previews what a chosen person could do through the agent (`GET /api/agents/{agentId}/reach`).
- 754ead8: Compress runner event and completion reports to reduce bandwidth and help large reports pass through request-size limits. Use JSON when the application lacks gzip support or replies with HTTP 415.
- Updated dependencies [047b455]
- Updated dependencies [35b5b3d]
- Updated dependencies [12a2031]
- Updated dependencies [dbf19f9]
- Updated dependencies [754ead8]
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
- Updated dependencies [e29cabb]
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.44
  - @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-plugin-file@1.0.0-beta.37
  - @nocobase/app-cli@1.0.0-beta.45
  - @nocobase/agent-protocol@0.1.0-beta.26
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-cli-client@0.1.0-beta.30
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/markdown-mermaid@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.24

### Patch Changes

- 99a369c: Allow indexed enum equality lookups while preserving case-sensitive filtering under the supported default collations. Add indexes for agent session lookups by subject and scheduler occurrence reconciliation by status.
- b2f673a: Load conversation usage faster by keeping each conversation run's latest context window on the run instead of searching its event history.
- 3969b7e: Reduce duplicate reads when loading or acknowledging agent conversations and pause conversation polling in hidden tabs.
- a54f2e0: Reduce database contention from frequent Runner requests by throttling authentication timestamp writes.
- deb6faa: Keep runner system prompts stable across resumed turns and deliver workspace changes and recovery history through the user turn.
- d25946f: Report run-only Claude usage after resuming a session and use the reporting price table to estimate conversation costs, including cache-write tokens.
- 14ea7dd: Reduce database work when runners report a batch of run events.
- Updated dependencies [f2abfd0]
- Updated dependencies [10906e8]
  - @nocobase/app-cli@1.0.0-beta.43
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/markdown-mermaid@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-plugin-file@1.0.0-beta.36

## 2.0.0-beta.23

### Minor Changes

- f4903ea: Narrow the usage report to one subject with `subjectKind` and `subjectId`, covering every day of that subject's runs unless a start is given. Subjects the caller may no longer see are no longer named in the report: runs they woke or own there still count, under one unnamed row.

### Patch Changes

- 6c48b5d: Load run usage reports faster and fetch group filter options without generating a second report.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 91beb98: Use a shared TypeScript project graph for framework builds and keep incremental build metadata outside the published packages.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [404c4c1]
- Updated dependencies [16eddb5]
  - @nocobase/app-cli@1.0.0-beta.42
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.36
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/markdown-mermaid@0.1.0-beta.3
  - @nocobase/app-cli-client@0.1.0-beta.29
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.22

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- 24d0cad: Give OpenCode time to activate providers on offline machines, recognize credentials configured in OpenCode JSONC, and show model discovery failures with safe diagnostics on the runtime details page. Load run skills alongside skills from the operator's OpenCode configuration.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [24d0cad]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.42
  - @nocobase/app-plugin-file@1.0.0-beta.35
  - @nocobase/agent-protocol@0.1.0-beta.25
  - @nocobase/acp-bridge@1.0.0-beta.9
  - @nocobase/app-cli-client@0.1.0-beta.28
  - @nocobase/app-cli@1.0.0-beta.41

## 2.0.0-beta.21

### Minor Changes

- 2b77e0d: Let an application explain why a protected skill is read only through `SkillSettings.useReadOnlyNote`.
- 2b77e0d: Skills expose their `SKILL.md` front matter `metadata` and who wrote their current version (`updatedById`, null for the application), and an application may bind `skillPolicyToken` to keep skills from being edited, deleted or attached to a scope's defaults through the admin API (403 `SKILL_PROTECTED`). A skill's view reports `canDelete`, checking a scope's new attachments reads only those skills, and the skill page's settings extension receives the skill and may hide the team default mount.
- 5e73680: An application may bind `usagePolicyToken` to decide who sees every run in the usage reports (`GET /api/agents/usage` and `/usage/models`); everyone it refuses sees the runs they started or own. Unbound, a reader of usage (`agents.prices` read) still sees every run.

### Patch Changes

- 55277b8: Improve agent availability lookup times on installations with a large run history.
- 5e73680: Expose the data hooks, cache keys, and runtime helpers for application-owned Agent management pages. Remove the scope UI exports, the exported Agent list wrapper, and the skill list customization hook. Applications can continue to use the plugin's built-in management pages.
- 11f5151: Show online agent conversations and their token costs by agent in Usage, including model usage received before a turn was stopped or interrupted.
- 26ba243: Reuse runner selection diagnostics and prepared subject data for model fallback. Read PostgreSQL collection definitions, including those declared by subjects and mounts, before locking the agent. Abort cancelled run claims before dispatch. Prepare and batch knowledge snapshot reads separately from recording the snapshot.
- Updated dependencies [2b77e0d]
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
  - @nocobase/agent-protocol@0.1.0-beta.24
  - @nocobase/app-cli@1.0.0-beta.41
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.41
  - @nocobase/app-client@4.0.0-beta.14
  - @nocobase/app-cli-client@0.1.0-beta.27
  - @nocobase/app-plugin-file@1.0.0-beta.34

## 2.0.0-beta.20

### Minor Changes

- f3ae984: Allow applications to disable hosted model services independently of Runner execution.
- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.

### Patch Changes

- 300f760: Allow applications to exclude contributed routes by ID and hide toolbar shortcuts linked to excluded or inaccessible pages.
- 8e7f898: Complete the Agent and inbox translations and allow Demo Mode to start when hosted model services are disabled.
- Updated dependencies [300f760]
- Updated dependencies [29c62bd]
- Updated dependencies [28a7606]
- Updated dependencies [8ff2df3]
- Updated dependencies [5fcb0c8]
- Updated dependencies [6a3bb3e]
  - @nocobase/app-client@4.0.0-beta.13
  - @nocobase/app-plugin-authentication@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/app-cli@1.0.0-beta.39
  - @nocobase/app-plugin-file@1.0.0-beta.34
  - @nocobase/app-plugin-authorization@1.0.0-beta.39

## 2.0.0-beta.19

### Minor Changes

- a6b9b74: Add the `settingsRoutes` client option: `agents({ settingsRoutes: true })` registers Agents, Runtimes, Skills, Models and Usage as System settings pages in the built-in AI category, under `/settings`, each behind its existing page grant. The route definitions are also exported ready-made as `agentsSettingsRoutes` from `client/routes`. Pages mounted there link to one another inside `/settings`: creating, cancelling or deleting a skill returns to the library where it is mounted, and an agent in Usage opens the agents page. Without the option the plugin still registers no routes.
- a6b9b74: The Agents plugin now brings its own UI: registering `agents()` adds the ✦ button in the header (header action `agent`, its badge the conversations waiting for the viewer), the Agent panel beside the content (loaded the first time it opens; full screen on phones), the conversation page `/chat/:conversationId` (route `agentChat`), System settings › AI (Agent, Model services, Runtimes, Skills, Usage) and Personal settings › Preferences › Agent. The UI Library's `agent-chat` block moved into the plugin and is generated from it. Customize with options (`agents({ headerAction, panel: { width, defaultOpen }, chatPath })`), extension points (`useAgentContext`, `AskAgentButton`, `agents.toolRenderers.add`, `agents.slots.composerActions|messageActions|emptyState.add`, `agents.preferenceSections.add`), `agents.components.replace(name, Component)`, `routeComponentOverrides` and `headerActionOverrides`; the `settingsRoutes` option is gone because the settings pages are always registered.

  The settings pages and their API check settings items instead of page grants: Agent `agents.agents`, Model services `agents.services`, Runtimes `agents.runners`, the new Skills `agents.skills` and Usage `agents.prices`. The usage report is open to anyone signed in (every run for a reader of usage, otherwise their own runs); the Usage page shows the prices in a Prices tab (`?tab=prices`). Migration `202611210001_ag_settings_grants` gives existing roles the matching Skills and Usage grants, so they keep what they could do; rolling it back removes only the grants it added. Each agent can limit who may chat with it to roles (`chatRoles`, migration `202611210002_ag_agent_chat_roles`; existing agents stay open to everyone): others, managers of agents included, do not see it in the panel and the chat API answers 403 to creating, sending, queueing and switching; only root chats with every agent, and the team default Agent must stay open to everyone. The Agent page opens an agent's details with its settings, business actions, default skills and runs, read-only for who does not manage agents. A person sets their own reasoning effort in Personal settings › Preferences › Agent (`ChatPreferences.effort`, migration `202611210003_ag_chat_preference_effort`), which new conversations take where the agent offers it. Other plugins register model service providers with `agents.models.providers.register`, listed by `GET /api/agents/modelProviders`.

  `@nocobase/app-client` adds layout extensions: a plugin's `layoutExtensions` contribute a provider around the signed-in layout and an aside the layout renders beside its content (`AppLayoutProviders`, `AppAsideOutlet`). Both templates render them and register the Agents plugin only, with no Agent page code; Examples drops its copied `nocobase-agent-chat` block, its Agent pages under business navigation and the hard-coded header chat button. Applications that copied the block before should delete it (and the code mounting it), or keep it with `agents({ headerAction: false, panel: false })`.

- a6b9b74: API key permissions now take the shape of a permission set's grants. `POST /api/apiKeys` accepts `permissions` (the same resources, actions and composite record scopes a role holds, plus the records a business is limited to), checks that the maker holds each action (`KEY_SCOPE_EXCEEDS_YOURS`) and that a key may hold it (`KEY_ACTION_HUMAN_ONLY`), and every key answers `permissions`; `GET /api/apiKeys/grantable` lists what the caller may give and the templates resolved to it. Keys are stored in a new format `2` of the `permissions` column. Actions can be declared human-only (`humanOnly: <reason>`, with an optional `risk`) where they are registered with the authorization plugin: any API key, including one without permissions and a service account's, is then denied them with `KEY_HUMAN_ONLY`, while a signed-in person keeps them. Plugins register key templates and record sources with `authz.credentials`, and a key's composite record scopes restrict records like a restriction rule (`KeyScope.policy`). Releases marks configuring, deleting and protected deploys human-only and registers the "CI deploy" and "CI upload" templates and the Apps record source; projects registers its projects record source; agents marks managing model services human-only.

  Deprecated, still working for one more minor release and then removed: scope groups and presets (`KeyScopeGroupDeclaration`, `KeyScopePresetDeclaration`, `apiKeyScopesToken`'s `groups.add`, `presets.add`, `mapAccess`), the `scope` field of `/api/apiKeys`, `GET /api/apiKeys/scopeOptions` and `/scopeObjects/:group`, `ScopedApiKeys.scopeOptions`, `scopeObjects` and `setScope`, `encodeKeyScope` and `decodeKeyScope`, and the `KEY_SCOPE_GROUPS` and `KEY_SCOPE_PRESETS` of releases, projects and agents. They keep their behaviour and convert to format `2`. Keys stored in format `1` keep working and are converted in the background on the first request after the upgrade, exactly as they are enforced then, so no key widens and none has to be regenerated. To migrate, register templates and record sources with `authz.credentials`, mark the actions no key may hold `humanOnly`, and send `permissions` instead of `scope`; the API keys README describes the formats.

### Patch Changes

- a6b9b74: Use the Agent robot icon in the header and label the button with its current open or close action.
- a6b9b74: Link to agent settings when no agents are available to chat and the user can access those settings.
- 44395d2: Support Antigravity CLI on runtimes and list it between Pi and DeepSeek Harness, with Gemini CLI last.
- a6b9b74: Add a File storage page under System settings › System. It lists the configured disks with their location, visibility, size limit, completeness and setting sources, lists the features that store files with their disk, download method, file count and total size, and checks that a disk can be written, read, linked and deleted. Plugins declare the features that store files with `registerUsage()`, file repositories exposed with `defineFileRepositoryApiRoutes()` are listed automatically as public links, and the projects, knowledge, agents and agent sessions plugins list their file tables. Responses never include credentials or absolute server paths.
- acc1f0d: Add default GPT-6.2 Astra and Sol prices for Codex, OpenCode, and Pi while preserving existing prices.
- a6b9b74: Show mail icons in the settings menus, group Mail accounts under Integrations, and list Agent after Preferences in personal settings.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- a9b9146: Remove the notes saying online agents only read skill scripts from the skill list, skill detail, default skills section and the new file or folder dialog. The skill file tree marks the `scripts` folder with a single icon instead of a "Script" badge on every file.
- a6b9b74: Open My conversations to see online and runtime agent conversations in one history and choose a model or a runtime agent directly from the same picker before sending the first message in a new conversation. Open a sidebar conversation on the page with its draft, selected agent, attachments and page context.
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
- Updated dependencies [acc1f0d]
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
  - @nocobase/acp-bridge@1.0.0-beta.8
  - @nocobase/agent-protocol@0.1.0-beta.23
  - @nocobase/authorization@1.0.0-beta.17
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.33
  - @nocobase/app-cli@1.0.0-beta.38
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/app-cli-client@0.1.0-beta.26
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/markdown-mermaid@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.18

### Minor Changes

- 2c66475: Let native online agent conversations choose a thinking level (the AI SDK's seven reasoning levels: provider default, none, minimal, low, medium, high or extra high) for any online chat model, passed to the provider through the AI SDK, with a notice in the conversation when the model reports it does not support the level, and a thinking level menu beside the model choice in the Examples chat and the UI Library agent-chat block.
- 39f8245: Name agents of a model the catalog does not know readably for every tool (`example-provider/qwen3.8-flash` → "OpenCode · Qwen3.8 Flash"), and save a new agent whose name another agent holds with its provider after the name ("OpenCode · Qwen3.8 Flash（opencode）") instead of `#2`; existing agents keep their names. Show every agent's whole model id in the agent list, the edit dialog and conversation details, and its name without the tool, with the whole id on hover, in chips, pickers and the runtime's runs. Show what the coding tool said when a run failed as one line of at most 300 characters, under the runtime's recent runs to people who may read the run's task or conversation; add `failureDetail` to that list and `model`, `shortName` and `modelTitle` to conversation agents. A failed run's message has keys, credentials, labelled and quoted values and long random strings removed when it is stored and again when it is read. OpenCode reports only its own error message as the failure; the stderr tail goes to the runner's log.
- 188e419: Support SSH repository checkouts, pushes and build jobs on capable runners with deployment keys and verified host fingerprints.

  Keep existing work and use the new origin when a task switches between HTTPS and SSH. Include classified SSH checkout and push failures in the run result.

### Patch Changes

- Updated dependencies [88bb385]
- Updated dependencies [188e419]
  - @nocobase/app-cli-distribution@0.1.0-beta.2
  - @nocobase/agent-protocol@0.1.0-beta.22
  - @nocobase/app-cli-client@0.1.0-beta.25

## 2.0.0-beta.17

### Minor Changes

- a1cfe45: Retire operation plans, intake uploads and text extraction, and their commands. Issue and sub-issue creation use their manual forms. Issue history still identifies changes made through a retired plan, and old run inputs remain readable.

### Patch Changes

- 848e4db: Remove retired Codex quota windows from runtime usage and quota thresholds when a fresh account snapshot arrives.
- 18636df: Retry private registry authorization failures once with the run's token and cover application creation and template downloads. Deploy the application before upgrading runners to protocol 17.
- Updated dependencies [848e4db]
- Updated dependencies [e830c36]
- Updated dependencies [b6d6ca0]
- Updated dependencies [b737800]
- Updated dependencies [858fcc4]
- Updated dependencies [a727ebe]
- Updated dependencies [18636df]
- Updated dependencies [a1cfe45]
- Updated dependencies [b83a645]
  - @nocobase/agent-protocol@0.1.0-beta.21
  - @nocobase/app-server@5.0.0-beta.8
  - @nocobase/app-cli-client@0.1.0-beta.24
  - @nocobase/db@1.0.0-beta.29
  - @nocobase/app-cli@1.0.0-beta.37
  - @nocobase/app-plugin-authentication@2.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.32

## 2.0.0-beta.16

### Minor Changes

- 4967900: Let conversation owners select an eligible runtime with their next message while idle. Message admission atomically commits the runtime and fresh tool session, preserving saved history and leaving the binding unchanged when admission fails.
- 761fb01: Collect bounded, sanitized runner diagnostics through heartbeat requests, retain UTC-dated runner journals with configurable cleanup, merge downloaded archives into local timelines, and propagate request IDs to application error toasts.

  Apply one credential-key rule in structured and text logs, hiding numeric credentials while preserving token-count field names.

  Stream runner diagnostics one temporary file at a time with abort cleanup, per-runner export queues, progress and file-consumption callbacks. Intersect up to 500 selected runs with the requested dates, remove selected-run priority and file-count preferences, and provide `logs export` plus local `logs timeline` commands.

### Patch Changes

- Updated dependencies [761fb01]
- Updated dependencies [761fb01]
  - @nocobase/app-cli-client@0.1.0-beta.23
  - @nocobase/logging@0.1.0-beta.8
  - @nocobase/agent-protocol@0.1.0-beta.20
  - @nocobase/app-client@4.0.0-beta.11
  - @nocobase/app-cli@1.0.0-beta.36
  - @nocobase/app-plugin-authentication@2.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.32

## 2.0.0-beta.15

### Patch Changes

- a2474ed: Refer to the NocoBase 3 source branch as `v3`, its new name, in Skills references, the Agents documentation and the Distributed Skill.
- f8174b2: Wait for in-flight conversation lists before reconciling detail snapshots, avoiding duplicate reads when detail arrives first.
- Updated dependencies [8647bb2]
  - @nocobase/app-plugin-authentication@2.0.0-beta.23

## 2.0.0-beta.14

### Minor Changes

- b2e2a1e: Support DeepSeek's official Search API in Native OnlineAgent web search using existing model-service credentials and bounded source evidence.

### Patch Changes

- 3112daa: Derive dedicated CLI operation keys from explicitly marked OpenAPI header schemas. The CLI generates or reuses a key, preserves it in success and failure output, and reports uncertain results without replaying writes. Upgrade the CLI and server together for operation-key commands. Online shells expose authorized commands but refuse unsupported writes before sending. Ordinary headers and existing commands retain their behavior.
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
- Updated dependencies [3112daa]
  - @nocobase/app-cli-client@0.1.0-beta.22
  - @nocobase/app-server@5.0.0-beta.6
  - @nocobase/app-cli-distribution@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.22
  - @nocobase/app-plugin-file@1.0.0-beta.31

## 2.0.0-beta.13

### Minor Changes

- e103671: Show each enabled coding tool's runs against its own concurrency limit beside its tag in the runtime list ("Runs 1/2"), instead of under the runtime's status.

### Patch Changes

- 8db22e3: Send files uploaded by conversation runs immediately with their replies and retain them with the conversation.
- fb306c9: Expose composable server-side CLI distribution without registering Agents, while preserving existing Agents download credentials and installation protocols.
- dd0a34f: Require the patched RE2JS release for agent output schema pattern validation.
- dd0a34f: Update the bundled pnpm release and resolve patched Undici, MCP SDK and request body parser versions for agent requests and runner tooling.
- Updated dependencies [b33e134]
- Updated dependencies [fb306c9]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
- Updated dependencies [dd0a34f]
  - @nocobase/app-plugin-authentication@2.0.0-beta.22
  - @nocobase/app-cli-distribution@0.1.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.35
  - @nocobase/document-extractor@0.1.0-beta.2
  - @nocobase/app-server@5.0.0-beta.5

## 2.0.0-beta.12

### Minor Changes

- 7884308: Show each enabled coding tool's quota beside its tag in the runtime list, and show only "Latest" or "Upgradable" in its version column. The runtime list now returns current tool quota marks, usage and pause thresholds.

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- fcd59ee: Simplify runtime quota threshold settings, show them read-only to viewers, distinguish missing quota data, and format quota windows in days or hours.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
- Updated dependencies [a6b6b7c]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/acp-bridge@1.0.0-beta.7
  - @nocobase/agent-protocol@0.1.0-beta.19
  - @nocobase/app-cli-client@0.1.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38
  - @nocobase/app-cli@1.0.0-beta.34
  - @nocobase/app-plugin-file@1.0.0-beta.31

## 2.0.0-beta.11

### Minor Changes

- d88875e: Configure per-disk upload limits through Drive, validate issue, comment and conversation attachments with shared File helpers, and use the same limits for issue, comment and conversation upload checks and messages.

  Conversation attachment size errors now use `FILE_TOO_LARGE` in the `file` domain instead of `UPLOAD_TOO_LARGE` in `agents`. Online Agent attachment reading follows the stored disk limit.

  Upload limits are embedded in the page’s public configuration, so client startup requires no separate upload-policy request.

### Patch Changes

- ff549a1: Keep reading a conversation's new messages when a stream reconnection discards the page being read, so a run failure notice saved meanwhile is shown without reloading.
- ff549a1: Keep a running chat response subscribed when a conversation read from before the current input still reports the conversation as idle, and report in `StreamState.finished` the response whose stream ended with the server's `finish`, so a stopped, cut-off or failed stream is no longer mistaken for a completed turn.
- 7d9c0a4: Preserve Claude rate-limit snapshots across independent quota windows and let runtime owners configure usage ceilings that pause new work without interrupting active runs.
- 7e97024: Filter agent runs by their subject visibility before listing, reporting or granting access to transcripts and realtime updates.
- e1f584e: The notification Skill no longer tells an agent that in-app inbox writes need a CSRF token, matching the in-app plugin, whose writes are protected by the authentication plugin's origin check. The in-app Skill's description no longer promises a Client page the plugin does not contribute. The agents and in-app Skills name their package's `docs/` and `README.md` files instead of linking outside the Skill folder, so the links no longer break once the Skills are synchronized into an application's `.agents/skills/`, and the agents extension points table links to `online-agent.md` by its real name.
- Updated dependencies [d88875e]
- Updated dependencies [57912f1]
- Updated dependencies [57912f1]
- Updated dependencies [57912f1]
  - @nocobase/document-extractor@0.1.0-beta.1
  - @nocobase/app-server@5.0.0-beta.4
  - @nocobase/app-plugin-file@1.0.0-beta.31
  - @nocobase/app-client@4.0.0-beta.10
  - @nocobase/db@1.0.0-beta.28
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-cli@1.0.0-beta.33

## 2.0.0-beta.10

### Minor Changes

- 411a9f3: Tell a subject's `onCancelRequested` which run asked for a stop (`CancelRequest.byRunId`), so an application can tell an agent cancelling its own work from a person stopping it.

## 2.0.0-beta.9

### Minor Changes

- ac6c1eb: A runner asks the application for the token of NocoBase's private npm registry (`https://pkg-v3.nocobase.com/`) only when an install of a run needs it: when the repository's committed `.npmrc` points a scope or the registry at it, or after an `@nocobase/*` package was not found on the default registry, which it then retries once with the private registry. The token goes into a run-private npm configuration for that one command and is redacted from what the run reports. The machine's own npm and pnpm settings stay in effect except those pointing at the private registry, so a project that needs no private package never reaches it. Protocol version 16 adds the `npmCredentials` feature and `RUNNER_ROUTES.npmCredential`; applications register where the token comes from with `npmCredentialProviders`. Update the application before the runners.
- d4d7b07: A person can choose which kind of runner their runs go to first: their own personal runners or the runners shared with the team (`runnerPreference` in the chat preferences, `auto` by default). A run keeps the choice its actor had when it was queued; runners of the other kind wait one more second before taking it, so they still take it when none of the preferred kind can. Claims read nothing more.

### Patch Changes

- a2dc459: Expose whether the current run starts an independent tool session so reviewers can verify their session before reviewing.
- Updated dependencies [a2dc459]
- Updated dependencies [2d18eb2]
- Updated dependencies [6a51d28]
- Updated dependencies [ac6c1eb]
- Updated dependencies [3642d82]
  - @nocobase/agent-protocol@0.1.0-beta.18
  - @nocobase/db@1.0.0-beta.27
  - @nocobase/app-server@5.0.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.33
  - @nocobase/app-cli-client@0.1.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-plugin-file@1.0.0-beta.30

## 2.0.0-beta.8

### Patch Changes

- 8be5180: Reduce mobile page padding consistently across application templates and plugin pages while preserving tablet and desktop spacing.
- @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.37
  - @nocobase/app-plugin-file@1.0.0-beta.30

## 2.0.0-beta.7

### Minor Changes

- c635b6c: Preserve quota-limited work on its original Runner and resume its original tool session after quota resets. Support strict session restoration without automatic fallback to a new session, and let an explicit replacement run take over preserved work exactly once (`replacesRunId`).
- 764fc1b: Share queued runs between runners in proportion to each runner's limit for the run's coding tool. A runner's claim now takes at most one run per request, and none when it takes jobs, so jobs are handed out at once. A run is handed out up to one second after it entered the queue, later the more of that tool the runner already runs against its limit, so idler runners take the next run first and a runner busy with one tool still takes another tool's runs at once. A claim that ends while it waits takes nothing. Runners need no update.
- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- f37a169: Expose a single composer notice priority and clarify how to continue after an incompatible runtime refuses a message.
- bf9857b: Clear a conversation's interrupted-stream state once it is idle and its history has caught up, including when a newer conversation read supersedes an explicit refresh.
- 8c9cdae: Let runtime owners and administrators clear quota marks that have a known reset time, and lift a mark (and its notice) when the same window later reports quota left.
- f37a169: Add `ChatSubmissions.restore()` so an application can put back a message an existing conversation refused before writing it, for example after a page reload, without sending it again.
- 3eff32d: Add `GET /api/agents/runAgents`, which lists the agents with a run on one subject (removed and archived ones included, within the caller's run visibility), so a run history's agent filter offers only those agents.
- 10aabd6: Start a fresh session when a runner agent switches between read-only and writable work, while preserving existing writable sessions.
- faa534f: Allow applications to place fixed instructions before changing run details in independent-session prompts while retaining ordinary session reuse.
- 4649c90: Keep temporary repository access failures queued with bounded backoff and structured diagnostics, independently of ordinary preparation failures, and retain actionable authorization refusals from running jobs.
- Updated dependencies [7508a76]
- Updated dependencies [fb4659d]
- Updated dependencies [c635b6c]
- Updated dependencies [6fbf389]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/agent-protocol@0.1.0-beta.17
  - @nocobase/app-plugin-authorization@1.0.0-beta.37
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/app-plugin-file@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-cli-client@0.1.0-beta.19
  - @nocobase/app-client@4.0.0-beta.9

## 2.0.0-beta.6

### Minor Changes

- 1f98579: Add named-user read-only conversation snapshots with completed-turn cutoffs, attachment authorization, revocation and application-defined recipient scopes. Include multi-recipient share management with per-recipient retries and historical views in the chat recipes and the example application.

### Patch Changes

- 7c25f88: Bind plugin peers to the shared client runtime version at release time and keep generated application session and draft-protection tests aligned with permission rechecks.
- d43fc18: Format shared conversation cutoffs in the application language and show the actual agent name in snapshot replies, with a deleted-agent fallback.
- 7c25f88: Preserve unsaved forms during permission rechecks by blocking departures and invalidating pending closes until authorization settles. Conceal disconnected confirmation portals and keep Projects rich-text editor effects safe when hidden content reconnects.
- 7c25f88: Share the route container contexts through `@nocobase/app-client/route-containers` so plugin dialogs, drawers and child pages open in the container the application shows while they load, keep a hosted child page's layout classes, and declare presentations for the remaining Examples and plugin overlays.
- Updated dependencies [4f0370e]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/acp-bridge@1.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.9
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 2.0.0-beta.5

### Patch Changes

- ef04803: Let host applications require fresh tool sessions and read bounded summaries of recent terminal runs for handoff context.

## 2.0.0-beta.4

### Minor Changes

- bfddb40: Add DeepSeek Harness as an ACP coding tool, with runner API-key detection, its CLI version, and full-access permissions.

### Patch Changes

- c627337: Refresh archived conversation lists after archiving, restoring, or undoing an archive.
- 49daa11: Restart running background agent connections after installing a new CLI version.
- 7fe7292: Rebalance the column widths of the runtime drawer's overview, workspaces and runs tables: short columns fit their content and the tool quota, directory and issue columns take the remaining width.
- Updated dependencies [49daa11]
- Updated dependencies [bfddb40]
- Updated dependencies [78bdca8]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-cli-client@0.1.0-beta.18
  - @nocobase/acp-bridge@1.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.36
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 2.0.0-beta.3

### Patch Changes

- 1f0b3ba: Include structured wait reasons in queued Runner conversation details and allow withdrawing an unclaimed initial turn before choosing another Agent.
- 9933a9a: Allow applications to define issued-credential admission consistently with their command policies. Support run-authenticated project creation, activity and label reads, issue uploads and project resources. Restrict comment edits and deletions to the authenticated originating run, and accept run credentials when reading a release.

  Apply the same trusted application admission to knowledge and owner-checked conversation routes without bypassing their business permissions or ownership checks.

  Check issue visibility before collecting plan rehearsal baselines so a refused row cannot disclose hidden issue fields or dependency identifiers.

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
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 2.0.0-beta.2

### Patch Changes

- a54cf2c: Expose the optional target update time in conversation links so applications can order linked work without fetching each record.
- 09646a9: Continue queued Runner conversation messages in the next turn after a user stops the current turn, keeping the original messages and excluding received or withdrawn inputs.

  Preserve saved input revisions across stream recovery without allowing older assistant snapshots to overwrite replayed output.

- f206179: Explain quota-blocked queued runs and model diagnostics with `toolQuota` and the earliest known reset time, reusing existing quota marks without changing scheduling or retries.

## 2.0.0-beta.1

### Patch Changes

- 88d35b8: Share conversation snapshot reads, wait for subscription acknowledgement, and avoid redundant agent catalog refreshes.
- 88d35b8: Reduce idle conversation recovery reads while preserving latest response revisions, missed messages, reconnect recovery and running refreshes.
- d04061e: Batch linked work in conversation snapshots and share cursor-based message refreshes across chat surfaces. Refresh changed conversation state without repeatedly reading archived lists, and reconcile saved history once after acknowledged reconnection.
- 88d35b8: Avoid redundant conversation detail and related-data reads after read acknowledgements while preserving cross-tab updates and reconnect recovery.
- 88d35b8: Allow runs to be filtered by multiple statuses in one paginated request.
- 36f61d0: Distinguish workspace preparation from Agent startup when reusing a runner workspace.

  Keep received replies before follow-up messages queued during an active conversation.

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- 88d35b8: Document every allowed run status for single and combined status filters in the API and command reference.
- b29a336: Keep saved Agent descriptions current when reopening the editor before a list refresh completes, and expose the existing authorization permission topic constants to client integrations.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
- Updated dependencies [b29a336]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/authorization@1.0.0-beta.16
  - @nocobase/app-plugin-authorization@1.0.0-beta.34
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.31
  - @nocobase/app-plugin-file@1.0.0-beta.28

## 2.0.0-beta.0

### Minor Changes

- 57ecc34: Allow applications to supply project workspaces for Runner conversations, retain their runner when changing agents, and continue from the latest conversation summary. Project selection is frozen after the first message. Project access checks can use the caller's transaction connection.

  Reject Agent changes when the conversation’s bound project runner cannot run the selected Agent, preserving its workspace and queued work.

- 8f3e54d: Allow Runner conversations to choose and retain reasoning effort from their current model's eligible runtime capabilities, and preserve the selected effort in each turn and run.

### Patch Changes

- c571810: Add batched causal run and input reads on the caller's connection so applications can avoid repeated progress lookups.
- b2c0dfd: Let runners scan up to two additional pages of queued runs when earlier candidates cannot run on them, preserving claim order and the existing capacity checks.
- 311f6e1: Offer six editable description templates through a compact selector with one-step Undo when adding or editing runner agents, and suggest a template for newer models in known families.
- 4c89e3c: Refresh run status when a realtime notification arrives before the first detail request finishes.
- 483ac67: Use supported Agent defaults for unselected conversation reasoning effort and fall back to coding tool defaults when capabilities are unknown or do not support the Agent default, retain only explicit non-default selections, and expose a display notice when a selected effort falls back to the tool default.
- b2eed36: Preserve pending conversation history reads when marking messages as read.
- 82f9c1d: BREAKING: Agents 2 removes legacy vector collections, their SQLite/pgvector stores, workers and public types. Migrate consumers before upgrading; active `agents.vectors` settings now fail startup, while `{ store: false }` remains an inert compatibility setting for the 2.x line. Model services, Embedding, usage recording and Knowledge's independent indexing remain available. Historical migrations and existing data are retained. See `@nocobase/app-plugin-agents/docs/vectors-migration.md` for API/configuration migration, backups and rollback. Republish direct consumers against the new Agents major version.
- 91b7602: Reuse active conversation streams when returning to a chat, synchronize saved history when a stream cannot be resumed, and release a pending browser subscription after its execution has durably finished.
- eff2cb2: Paginate runtime run history in groups of twenty with previous/next controls, page numbers and an exact total. Align runtime status and quota badge sizes and spacing, and show quota hints in a warning color.

  Adds a reversible index on runtime, start time and run id. Building the index during an upgrade scans existing run history and can briefly block run writes.

  Show owned conversations by title with their native entry in runtime history. Hide other conversations behind a localized label without exposing their title or link, using current ownership.

  Place the runtime history loading action below the table with the number of displayed runs, and keep dates on older runs readable.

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
  - @nocobase/app-plugin-file@1.0.0-beta.27

## 2.0.0-beta

### Breaking changes

Remove legacy vector collections and their workers, stores and public types. Model services, Embedding and Knowledge indexing remain available. See [the migration guide](docs/vectors-migration.md) before upgrading. Existing data and historical migrations are retained.

## 1.0.0-beta.29

### Patch Changes

- f9ada4a: Keep conversation message catch-up when a newer detail read supersedes a refresh.
  Preserve live runner replies while reconciling saved conversation history.

## 1.0.0-beta.28

### Minor Changes

- 22748f7: A message sent while a runner conversation's agent works is no longer refused as busy: `POST /api/agents/conversations/{conversationId}/queue` (`conversation message queue`) joins it to the run at work, which the runner steers into the running turn when its tool can and takes as the next turn otherwise, and `POST /api/agents/conversations/{conversationId}/messages/{messageId}/withdraw` takes it back while its runner has not taken it. A queued message carries `metadata.queue` (`queued`, `withdrawn` or `unanswered`), and the answer to it is its own response. The agent's todo list shows as a `data-plan` part, from Codex's `turn/plan/updated` and ACP plan updates; conversation usage adds `costUsd` from the cost Claude Code, Pi and OpenCode report. A live runner response opens at once and says where it stands before its first output (`data-phase`: `waiting`, `starting`, `thinking`).

  Runs respond faster. Claude Code starts with `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` unless the runner is started with `NOCOBASE_RUNNER_CLAUDE_NONESSENTIAL_TRAFFIC=1` or the run sets the variable itself. The events answer carries input that arrived for the run (`EventsResponse.inputs`, absent from older servers), so it reaches the agent with the next events rather than the next status poll, and tool steps, input, status, usage and error events are sent as they happen instead of at the next spool interval.

- 22748f7: A conversation no longer loses its context when its kept tool session cannot be resumed. When the brief changed since the session was kept, the claim starts a new session with the conversation's recent history, as a first one gets; when it resumes, the payload carries `prompt.recoveryContext` (that history), which the runner gives a new session should the kept one be gone on its machine. A subject's per-turn rules can now change without ending the kept session (`ConversationRuleLines.turn`).

  `DELETE /api/agents/conversations/{conversationId}` (`conversation delete`) deletes the owner's conversation for good: its open runs are cancelled, its messages, files (and their stored bytes), links and kept sessions are deleted, its inbox notices are settled, and runners remove its working directories and session files on their next workspace report. Conversations archived longer than `agents.conversations.archivedRetentionDays` (30 by default, 0 keeps them) are deleted the same way by a daily cleanup.

- 22748f7: Runners report how full the context window is after a turn, as a `status` event `context` with `{ used, size }`: Claude Code from the turn's per-model context window and the main thread's latest request, Codex from `thread/tokenUsage/updated` when it names the model's window, and ACP agents from their `usage_update`. OpenCode and Pi report none. A runner conversation's response ends with a `data-turn` part once its run has ended (how long the turn took, its input, cached and output tokens, and whether it completed, failed or was cancelled), and `GET /api/agents/conversations/{conversationId}/usage` (`conversation usage`) sums the tokens of a conversation's runs and returns its latest context window.
- 22748f7: Bind a conversation to the first runner that takes one of its runs: later runs wait for that runner, `ConversationSummary.runner` reports whether it is online, and `POST /api/agents/conversations/{conversationId}/switchRunner` lets the owner move on to another runner, which starts a fresh session with the history. A session whose working directory a runner no longer reports starts fresh as well. Conversations can be tied to records of kinds the application registers (`conversations.links`, `GET|POST|DELETE /api/agents/conversations/{conversationId}/links`, `linkKind` and `linkTargetId` on the conversation list), and every turn lists them as linked work; `conversations.rules.provide` may add `turn` sections, and `conversations.deliver` wakes a Runner conversation with `news.wake`. Conversations keep their owner's read position and what waits for them (`seenSeq`, `needsYou`, `POST …/markSeen`, `GET /api/agents/conversationAttention`, the `conversation.attention` event and the run command `conversation ask-owner`). Adds the `202611010001_ag_conversation_runner_attention` and `202611010002_ag_create_conversation_links` migrations.
- 22748f7: A runner conversation's responses now carry the agent's tool calls and their results as SDK `dynamic-tool` parts, live while the run streams (`tool-input-available`, then `tool-output-available` or `tool-output-error`) and in history replay, ordered among the response's reasoning and texts by the run's events. Inputs and outputs are bounded in the message; the run's transcript keeps them whole. The runner sends a conversation's tool steps as soon as they happen rather than at its next event interval.

### Patch Changes

- 22748f7: `useChatScroll` no longer takes a reader who just scrolled up back to the end when the layout changes (a window resize, content reflow) before the browser delivers their scroll event.
- 5782713: Allow Runner messages to confirm the final Agent selection atomically with message admission, avoiding switch notices for unused selections.
- 22748f7: Show a conversation's new messages and replies sooner. An accepted message is announced with its `seq`, so every page that shows the conversation reads it at once instead of waiting for the run's next announcement. The chat reads lists and details once per burst of announcements instead of once per announcement. The runner sends the first words of a reply preview after 50 ms and later text every 200 ms, instead of holding text for up to a second.
- 22748f7: A message the owner sends also announces the conversation without a `seq` once it settles what waited for them, so a listener that settles notices on `conversation.changed` (such as an application's inbox) hears that a reply was answered from the CLI or any surface that does not mark it seen. A run that fails after asking its owner a question now waits as `failed` rather than keeping the question. A runner's empty workspace report no longer forgets every session's directory, since it more likely means the runner could not read them. Tying a record a conversation already has answers `200` instead of `201`.
- 22748f7: Let an owner change the agent of an idle Runner conversation while retaining its history and links; the next message starts a fresh tool session. Refuse changes while any queued, running or finalizing work remains.
- 22748f7: The "Add runtime" dialog offers its agent prompt as one compact callout after choosing the system: a title, the whole description with a "View prompt" toggle, and "Copy the prompt for the agent" as the primary action, followed by the steps to install it by hand, instead of prompt and manual tabs.
- 22748f7: The Skills page's empty state shows a puzzle piece, matching the Skills navigation item, so the sparkles stand for conversations with agents alone.
- cc0b521: Allow task-linked conversation questions to settle when their task resumes, using the recorded status transition time while preserving newer questions and unread replies.
- Updated dependencies [07b14c0]
- Updated dependencies [451bf75]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
  - @nocobase/app-cli@1.0.0-beta.30
  - @nocobase/app-client@4.0.0-beta.4
  - @nocobase/agent-protocol@0.1.0-beta.16
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@1.0.0-beta.33
  - @nocobase/db@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.15
  - @nocobase/app-plugin-file@1.0.0-beta.27
  - @nocobase/app-cli-client@0.1.0-beta.17

## 1.0.0-beta.27

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- Updated dependencies [05f800a]
- Updated dependencies [7770b46]
- Updated dependencies [7770b46]
  - @nocobase/app-plugin-file@1.0.0-beta.27
  - @nocobase/app-cli@1.0.0-beta.28

## 1.0.0-beta.26

### Patch Changes

- d78f586: Pin official AI SDK providers to the compatible ai/provider-utils release set to prevent independent provider patch upgrades from breaking Agents builds. The workspace also constrains Ollama's provider-utils dependency; independently installed applications must manage Ollama's transitive dependency alignment themselves.

## 1.0.0-beta.25

### Patch Changes

- 2e5823a: Use the OpenAI-compatible SDK for Alibaba Qwen embeddings while preserving its existing chat SDK, service base URL, credentials, and dimension selection. Version Alibaba Knowledge embedding identities so generations created with the former native transport require an explicit rebuild instead of silently reusing vectors across the protocol change.
- 2e5823a: Allow Knowledge indexing to use a manually entered fixed Embedding model ID as well as catalog suggestions, including services with empty model lists. Keep unlisted models behind an explicit server-only gateway opt-in, preserve service and model-kind checks, and learn unknown vector dimensions from indexing responses without probing on edit or save. Rename the Chinese settings title and remove duplicate dialog close controls and standalone configuration headings.

  Show deployment guidance whenever no indexing instances are configured, including when earlier settings remain saved. Preserve those settings without presenting a stale form or old progress as configurable.

  Simplify zero-instance guidance and localize a clearer Agent configuration prompt: inspect supported indexing types, let the user choose, and edit knowledge.indexing in the actual config.yaml or existing config.yml without assuming a vector backend.

- 2e5823a: Add permission-filtered all-space Knowledge search and person-only search/read CLI commands for native OnlineAgent credentials. Register optional global Knowledge instructions with on-demand and always retrieval policies through existing context variables, preserving session snapshots and scoped credential restrictions.

  Export the existing native credential type for optional plugin integration.

- 2e5823a: Enable bash and skill as the default tools for new native OnlineAgent sessions, while preserving explicit tool overrides, saved session configuration, lazy sandbox creation, and Runner isolation.
- 2e5823a: Resolve OnlineAgent configuration in two phases so every prompt template receives final, independently normalized variables while prompt composition remains ordered and HTTP variables remain limited to selected-scope declarations. Preserve saved session snapshots without reevaluating global prompts on variable-only updates.
- 671e1b3: Retire the pending runner-agent state and obsolete discovery/cleanup interfaces. Migrate unused legacy discoveries away, preserving records with any run, business reference or audit other than automatic system creation as disabled. Ignore creation audits only when action is created and actorUserId is null, regardless of revision or change contents; delete those audits through the existing cascade when removing an otherwise unused agent, and mark models as added only for enabled or disabled runner agents. Deleted agents and their cascaded audits cannot be restored by rolling back the data migration; review custom application references before upgrading. Align all supported Agent page translations with explicit model addition.
- e5d61bd: Simplify runtime status to show online concurrency settings and optional per-tool limits, removing capacity diagnostics from the list and details.
- 7fbcda4: Restore completed runner reasoning summaries from existing run events in conversation history without changing message storage or model context.
- 7fbcda4: Render every logical assistant response as one bubble with ordered text and reasoning. Keep response identity and complete input/output groups consistent across live previews, cancellation and paginated history.

## 1.0.0-beta.24

### Patch Changes

- 6380861: Stream coding-tool conversation replies and supplied reasoning summaries through a bounded, redacted realtime preview channel. Automatically negotiate capable conversation runners, persist one completed snapshot per block, and preserve task execution, public log redaction and prompt history. Preserve token boundaries across chunks and verify that live text and reasoning match their completed snapshots. Preserve complete redaction context when choosing preview boundaries so token-like prose and punctuation remain consistent with completed snapshots.

  Upgrade the application before its runners: protocol 14 announces the outputBlocks feature, while the upgraded application continues serving older runners. Retain ACP partial answers on length limits, refusals and cancellation, safely redact values adjacent to private keys, reconcile divergent previews through normal history refresh, skip empty assistant messages, and suppress unused Codex delta notifications for tasks.

- Updated dependencies [756f3df]
- Updated dependencies [6380861]
  - @nocobase/app-plugin-authentication@2.0.0-beta.14
  - @nocobase/agent-protocol@0.1.0-beta.15
  - @nocobase/app-cli-client@0.1.0-beta.16

## 1.0.0-beta.23

### Patch Changes

- 58531da: Support plain HTTP origins when creating session and upload identifiers or copying text. Provide shared browser UUID and clipboard helpers so draft, submission and invitation actions work without secure-context APIs.

  Document capability checks and user-facing explanations for secure-context browser features, require HTTP-compatible UUID and copy actions, and return an explicit copy result for localized recovery UI.

- Updated dependencies [58531da]
  - @nocobase/app-client@4.0.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.27
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/authorization@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/markdown-mermaid@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-plugin-authorization@1.0.0-beta.31
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.22

### Minor Changes

- d490379: Prepare Native OnlineAgent document attachments in detached user-level model replay copies while preserving original messages, attachment authorization, public history and search text. Reuse the same preparation pipeline for realtime and background execution, history, approvals and message editing or regeneration.

  Apply Provider forwarding defaults with exact service/model/Provider/protocol/base URL overrides, bounded file and text budgets, and an instance-owned TTL/LRU cache that reauthorizes and reads current source bytes before every reuse. Unsupported user inputs become honest parsing-limitation descriptions without hiding permission, validation, budget, cancellation or genuine extraction failures.

  Support connection-pinned Kimi Files extraction for Moonshot documents by default and explicitly configured compatible services. Bound upload and content responses, attempt independent best-effort remote deletion, reuse remote results only within an execution, and keep credentials and remote identifiers out of messages. Preserve canonical tool evidence during approval and finalization recovery, and omit embedded DOCX images from extracted model text.

### Patch Changes

- d490379: Show safe, actionable, localized attachment preparation failures in live chat and saved history, including unconfigured image input, unreadable documents, extraction timeouts, and file or text limits. Keep Provider messages and document contents private, preserve cancellation and model capability checks, and use a generic localized explanation for historical failures without a saved reason.
- d490379: Declare official DeepSeek Flash JPEG, PNG, GIF, and WebP capability in the shared model capability catalog, and derive native file routing from it regardless of service name. Remove the duplicated Examples profile while preserving exact model and endpoint admission, explicit deployment-policy overrides, local document extraction, and existing file limits.
- d490379: Restore legacy PDF and image routing defaults for native agent providers while preserving DeepSeek behavior and exact model overrides. Moonshot now uploads supported documents to its selected Kimi Files service by default; an exact local profile disables remote extraction. Extract Ollama PDF text locally by default and describe explicit PDF-original overrides as unavailable when its SDK would silently omit them. Preserve authorization, budgets, cancellation and user-level document replay.
- d490379: Keep native agent conversations usable when a user attaches an unsupported file type. Describe the filename, MIME type and parsing limitation in user-level model replay instead of failing the execution, including historical follow-up and unsupported image inputs. Preserve original attachments, authorization, input budgets and genuine parsing or Provider failures; update the Examples regression coverage without granting additional image capabilities.
- d490379: Omit empty or whitespace-only system instructions from native agent model requests instead of sending an empty system message rejected by Moonshot/Kimi and other strict providers. Preserve nonempty instructions verbatim and keep extracted attachment content in user messages.
- 4c98f67: Clarify personal and shared runtime usage, offer agent prompts and manual installation for macOS, Linux and Windows through WSL, and explain how to recover missing coding tools with the service PATH. New runtimes default to three concurrent runs. Expand installation prompts in full and require Windows agents to verify WSL Ubuntu before continuing.
- 01e03b7: Keep runner agents visible according to their status, derive their model entry from their tool and model, and repair stale markers or missing model entries in existing installations.
- Updated dependencies [d490379]
  - @nocobase/document-extractor@0.1.0-beta.0

## 1.0.0-beta.21

### Minor Changes

- 39fa974: The chat's headless entry tells a panel which kind of agent it shows: `resolveChatAgentMode`, `configuredChatModes`, `agentsOfMode` and `chatAgentMode` split the catalog into the online agent and runner agents, and `useChatPanel()` carries `agentMode` with `setAgentMode` for a panel that switches between them. `GET /api/agents/conversations` takes `mode=online|runner` to list one kind's conversations. `ChatProvider` takes `memoryScope` (the signed-in person's id) and remembers the agent a new conversation last went to in `localStorage` (`lastAgentId`, `rememberAgent`, `readLastAgent`, `rememberLastAgent`); `newConversationAgent` takes it as a third argument, ahead of the person's and the team's defaults. Every addition is optional, and a panel that passes none of it behaves as before.

  The UI Library catalog in `nocobase-app-development` describes the updated `agent-chat` and `agent-composer` items: the panel's mode switch and the agent last used, and context chips that open a preview of what they carry.

- 005418a: Add native realtime message resend and text editing with atomic history replacement, original attachment and context retention, and authoritative cross-view synchronization. Add inline Edit, Copy, and Regenerate controls with direct execution and duplicate-submit protection to the Examples chat while keeping its composer drafts and application readiness safeguards.

  Use a single neutral inline editing surface with Cancel and Send outside the input. Remove the redundant attachment/context hint and hide duplicate message actions while editing.

- dfc9be3: Add opt-in native OnlineAgent web search with provider-level admission for configured OpenAI, Anthropic, Google and Alibaba chat models on official endpoints, using the selected model service with isolated retrieval, execution budgets, cancellation and usage recording. Remove model-name allowlists without claiming universal vendor compatibility. Alibaba uses its existing Chat Completions SDK with an instance-scoped search flag; source-free answers are explicitly unverified, not fabricated evidence, and display no source list. Other platforms retain strict search/source evidence requirements. Incompatible calls fail safely without fallback; other providers and compatible/custom endpoints remain unsupported.

  Expose derived model capabilities and published web-search contracts, preserve the existing configuration and SDK message lifecycle, and add localized search controls and overridable result cards to the Examples chat. Include locked-SDK offline provider fixtures and desktop/mobile compiled-deployment regression coverage; real provider acceptance is not implied.

  Align an unset Alibaba service endpoint with the Beijing default shown by the model-service editor instead of the SDK's implicit Singapore endpoint. Preserve explicitly configured regional endpoints and credentials.

  Present web search as a full-width segmented card with independent four-line result previews and Expand/Collapse controls. Pulse the globe only while searching, omit verification labels and disclaimers from the card, and preserve evidence states and safeguards in model output and persistence.

  Use one retrieval-only prompt across the four providers, returning concise facts and specific evidence gaps instead of polished answers or generic website recommendations. Guide the main model to batch distinct queries and avoid unnecessary repeated searches, while preserving structured source validation and the Alibaba-only unverified policy.

  Require forced search on Alibaba's isolated retrieval calls by sending both enable_search and search_options.forced_search. Keep ordinary chat requests unchanged and retain the unverified classification for source-free answers.

## 1.0.0-beta.20

### Minor Changes

- 4dc982a: Support server-selected runner tools with shared ACP catalog adapters, explicit tool migration, cached detection, model discovery, session recovery and runtime configuration. Native adapters retain precedence. Upgrade the server before protocol-13 runners; new runtimes default to Codex and Claude Code. Tools without model listing use their default model, while unavailable explicit models fail before sending a task.

  A runner's report no longer creates an agent for every tool and model it lists signed in: only a combination the application recommends is still created automatically, already enabled. Every other reported combination joins an available models list instead, for an administrator to create an agent from (`POST /api/agents/runnerAgents`, or select several at once); leftover pending agents from the old behavior that were never enabled and never ran can be listed and removed outright (`GET`/`POST /api/agents/cleanupCandidates`, `/cleanup`). Both lists are grouped by tool and paged (`GET /api/agents/availableModels` and `/cleanupCandidates` return one row per tool, with a `tool` parameter paging that tool's rows), so a tool reporting hundreds of models never ships them all in one response; the enable and cleanup dialogs became large drawers with a combined tool/model search, a four-state availability filter, per-tool collapse, virtualized rows past a threshold, cross-page multi-select and, for cleanup, a second confirmation before removing. Detection reports why a tool's status is what it is (`ToolInfo.statusReason`/`statusDetail`, optional additions within protocol 13), aggregated per tool so one runner's sign-in problem never hides another runner's working one, and runs behind the run's own code-host credential guard, so a tool that depends on a login command the guard refuses fails detection the same way it would fail a run. A run failure keeps the tool's own words instead of a placeholder, consecutive small text chunks of one turn merge into about one event a second, and an agent's generated name no longer breaks an @ mention.

  Confirm Amp authentication only through a reviewed adapter authentication check; unknown login state remains a detection failure. Keep Add agent requests owned by the full two-step flow so pending requests cannot be duplicated by returning or closing. Report ACP protocol incompatibility separately from tool release requirements, and explicitly identify unknown minimum releases.

  Make model selection and cleanup confirmations readable, render setup commands separately from expandable tool diagnostics, reuse catalog model names, and require Good at before adding agents. Show enabled agents with no usable runtime as unavailable without changing scheduling. Give actionable advice for incompatible ACP versions while keeping unknown minimum tool releases explicit.

  Filter available models by each model's status instead of its tool's aggregate state. Merge disjoint status results and counts with complete pagination, preserve per-tool searches when filters change, and show all states when no status is selected.

### Patch Changes

- Updated dependencies [4dc982a]
  - @nocobase/acp-bridge@1.0.0-beta.4
  - @nocobase/agent-protocol@0.1.0-beta.14
  - @nocobase/app-cli-client@0.1.0-beta.15

## 1.0.0-beta.19

### Patch Changes

- c94a01c: Display model-provided OnlineAgent reasoning in live and saved conversations without exposing provider metadata or signatures. Keep reasoning separate from answer text, preserve manual expand/collapse choices during updates, and render each part safely in the shared chat and Examples application.
- ffe5494: Apply each application's online runner slots and tool limits from heartbeat replies without restarting. Count tasks and build jobs independently per application, wake capacity waits after changes, and keep existing leases during shrinkage. New registrations default to four slots and online registration settings take precedence over legacy client hints.

  Remove local slot configuration flags from register and start. Retain existing local values only for older servers until all connected applications support online capacity. The runner status JSON now reports effective capacity and its source under each apps entry instead of top-level slots and toolSlots. Runtime pages show reported capacity, pending synchronization, legacy compatibility and the last offline report.

- 5875cb9: Expose cancellation actors and a transactional stop request callback, and allow status events to refresh issue progress even when the issue already has the target status.
- Updated dependencies [0c5c4ff]
- Updated dependencies [5b72947]
- Updated dependencies [6e3d66e]
- Updated dependencies [6e3d66e]
- Updated dependencies [ffe5494]
- Updated dependencies [0c5c4ff]
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-cli@1.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.31
  - @nocobase/agent-protocol@0.1.0-beta.13
  - @nocobase/app-client@4.0.0-beta.2
  - @nocobase/app-plugin-file@1.0.0-beta.26
  - @nocobase/app-cli-client@0.1.0-beta.14

## 1.0.0-beta.18

### Minor Changes

- f2712b9: Make run git credentials independent of the code host. Protocol 12 adds `RunGit.tools` and the `gitTools` runner feature: the runner wraps the code host CLIs a run names (such as `gh` or `glab`) so every call runs with the current credential of one of the run's repositories, fetched through the run's credential broker, and fails with the reason instead of falling back to the machine's login. A credential's username is now the only one git uses (`oauth2` for GitLab, `x-access-token` for a GitHub App); the runner no longer defaults it for runs (a build job's token without a username keeps the old default).

  Every run's agent now gets `git`, `gh` and `glab` wrappers that refuse `gh`/`glab` logins and token output, `credential.*` set with `git -c`/`--config-env` or written outside the repository's own config, `http.*.extraHeader` in any git configuration, and git URLs with a user in them.

  Repository access providers are told whether the runner wraps CLIs (`tools`) and who answers for the run's subject now (`responsibleUserId`), at the claim, in `prepare` and on every `issue`, so an application can issue credentials for a task's owner. `RunGit.tools` is dropped for runners without the feature and for repositories without a credential in the payload.

  The runner's workspace notes now tell the agent to open and update change requests with the code host's command line rather than an application `pr open` command.

  Update the application before its runners: a server speaking protocol 11 refuses a runner speaking 12.

- fb3b3c5: Allow applications to supply bilingual description suggestions by tool and model through agent defaults, with model catalog fallback and existing descriptions preserved.

### Patch Changes

- 5d49614: Strip NUL characters from what runners report — run events, summaries, failure details and job events — before storing it. PostgreSQL refuses NUL in text and JSON columns, so one event carrying a NUL byte in tool output failed every later events upload of its run.
- Updated dependencies [ab68344]
- Updated dependencies [f2712b9]
- Updated dependencies [f8f64ad]
  - @nocobase/app-cli-client@0.1.0-beta.13
  - @nocobase/agent-protocol@0.1.0-beta.12
  - @nocobase/app-server@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.17

### Minor Changes

- 4f0d96e: Add opt-in native OnlineAgent Skills and application-branded CLI execution using an isolated, lazily created just-bash environment. Load current Skill support trees, support virtual parameter files and read bindings, retain existing business authorization, and release execution resources across stop, approval and retryable finalization without replaying writes.

  Redact execution credentials and declare intentionally disabled optional archive-native build scripts in workspace, generated-application and deployment installation policies.

### Patch Changes

- b805e54: Reset chat drafts and unsent attachments on every explicit new conversation, apply business-entry prefill atomically, and ignore stale uploads, context snapshots and conversation-creation callbacks while preserving drafts on ordinary close/reopen and first-send promotion.
- b805e54: Clear carried work context when starting a fresh chat, while preserving page registrations and atomically including explicitly requested business context.
- 301d309: Reuse a fixed task worktree across runs and tools, preserve dependencies and sessions, isolate per-run files and cancellation, and protect cleanup with nonexclusive usage records covering worker startup. Reclaim sessions only with their owning directory. Leave commits and pushes to agents, give them an explicit HEAD-to-branch refspec for detached workspaces, refresh initialization after lockfile changes or artifact cleanup, and default idle artifact retention to 24 hours. Prefer an immediately available previous runner under the same ordered-model admission rules, aggregate affinity location and occupancy reads, and reserve actual upgrade interruptions for that runner for five minutes.

  Separate ordered-model claim eligibility from full waiting diagnostics, evaluate affinity in queue order, and reuse batched resource metadata without repeating capacity reads for every candidate and machine.

  Serialize cache fetch and worktree creation through a short cache mutex, retry transient Git lock conflicts, fall back to a detached remote branch when another directory owns it, and avoid optional index locks and per-remote-branch reporting commands. Both workspace-cleanup and repository-cache lock waits now time out after two minutes as retryable workspace-busy failures. Report disk pauses as unavailable capacity while continuing claims during periodic workspace collection.

- 1fcc7a8: Hide the built-in online agent and online usage and prices when no chat model is enabled. Reject new online defaults and conversations with a clear error while preserving saved preferences, historical conversations, usage and prices.
- 4f0d96e: Keep native Sandbox construction internal to Agents composition and unify authentication, preparation, execution, and retryable cleanup ownership.
- 4f0d96e: Restore detailed bash and skill tool guidance while describing the native Sandbox's current capabilities and limits accurately.
- 4f0d96e: Bundle a lightweight just-bash runtime with self-contained declarations and third-party licenses instead of installing the full runtime dependency tree.
- b805e54: Allow idle OnlineAgent conversations to switch models without starting a new conversation. Show a model-only picker for existing native chats, preserve conversation configuration and drafts, and prevent sends while a model change is being saved or reconciled.

  Keep unspecified model restrictions absent instead of replacing them with a default-model allowlist. Treat omitted and explicit empty lists as unrestricted while preserving their distinct stored shapes, and retain nonempty business restrictions when switching models.

- 0b5a9c1: Preserve saved model price precision when editing another price, reopening the editor, or reloading prices.
- Updated dependencies [62da032]
- Updated dependencies [8b30952]
- Updated dependencies [301d309]
- Updated dependencies [4f0d96e]
  - @nocobase/app-client@4.0.0-beta.1
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.26
  - @nocobase/agent-protocol@0.1.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-file@1.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/app-cli-client@0.1.0-beta.12

## 1.0.0-beta.16

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- 06e53be: Clarify role permission categories, group account actions for individual review, omit bulk-selection controls and authorization counts, expose registered action descriptions, and place Agent administration under system tools. Show labelled selections for multiple data ranges and correctly describe an empty scope as granting no additional record access while preserving default, sharing and restriction rules. Synchronize the Registry and both templates without changing permission identifiers or existing grants.
- a0ec885: Compare computer discovery data independently of JSON key order, keep runner event text within MySQL storage limits, and make issue searches case-insensitive across database dialects.
- Updated dependencies [1952789]
- Updated dependencies [06e53be]
- Updated dependencies [c63a6e8]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/app-plugin-file@1.0.0-beta.26
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.15
  - @nocobase/app-cli-client@0.1.0-beta.11
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.25

## 1.0.0-beta.15

### Major Changes

- baf80fe: Remove the old conversation start, fallback and restore HTTP operations and the conversation fallback/restore CLI commands without aliases. Replace start with POST /api/agents/conversations followed by POST /api/agents/conversations/:id/messages, or conversation create followed by conversation message send. These are two non-atomic requests and may leave an empty conversation if sending fails. Fallback and restore have no same-session replacement: explicitly create a new conversation with the desired executor/agent, without automatically copying history or changing an existing binding. Trusted domain start/fallback/restore methods remain available.

  Historical unbound conversations remain read-only, with owner-authorized cancellation of unfinished old runs. Browser callers must use the narrow configuration input: move tool lists, model lists and system-prompt policy into trusted server configuration, and declare business variables through selected-scope schemas. Existing thinking handling remains unchanged. Apply the visibility migration before serving requests; existing ordinary records default to visible and new background sessions are hidden, with known-session authorization preserved.

  Background run still acknowledges admission. Use get to wait for validated, saved and finalized results, or try with a finite observation budget; observation timeout does not cancel execution. Deliver can return null after saving a notice in the caller's transaction without waking a new-bound conversation. Remove proposed-plan quantity hints from consultation cards while retaining historical data and plan mechanisms, and consolidate the framework and application upgrade documentation.

### Minor Changes

- baf80fe: Add extensible UI context snapshots, application-owned tool renderers, and guarded browser form registries to Agents. Preserve exact originating message linkage through public history and recovery, and demonstrate reviewed, draft-only form proposals in Examples without saving records or continuing completed tools.
- baf80fe: Add a shared public chat-model catalog hook and explicit model selection when creating Online Agent conversations. Update the Examples chat selector to group models by service alongside Agents, with an online-model-or-runner conversation hint and vertical-only option scrolling, preserving Runner status, metadata, and draft content.
- baf80fe: Use shared AI SDK Chat owners for public chat clients, render ordered UIMessage parts and Runner source segments, and reconcile durable history, tool approval, recovery and independent Stop across application surfaces.
- baf80fe: Stream native text increments immediately and support callable Runner agents through the shared OnlineAgent realtime service, atomic conversation admission, canonical block history and unified chat controls. Preserve executor bindings, explicit configuration validation and cancellation confirmation, and exclude server business context from public message metadata.
- baf80fe: Persist native OnlineAgent UI messages directly, expose standard AI SDK response streams, and bind durable tool approval continuations to the owning conversation and execution. Keep private model evidence separate from public parts and retry failed finalization without rerunning effects.
- baf80fe: Extract Native execution ownership behind the execution-specific OnlineAgentBackend contract and delegate backend selection, session creation, restoration and configuration from OnlineAgentService. Replace the Runner-specific backend interface and forwarding wrapper with one concrete Runner session, require explicit unsupported-capability rejection, preserve accepted response ownership across failed sends, retain deferred HTTP configuration boundaries, pin shared recovery to accepted submissions and drain Runner admissions before shutdown without cancelling or redispatching remote work.

  Use admission-only Runner receipts to avoid treating post-commit conversation projection failures as failed inputs. The server-side `ConversationService.sendRealtime()` return contract is now `{ seq, run }`; ordinary conversation send and HTTP response contracts are unchanged.

  Keep startup repair on the session manager and shared producer probing on OnlineAgentService instead of duplicating them in every backend. Remove the public Service `isActive()` and `notify()` methods, the backend notification entry and the `OnlineAgentNotification` type. Existing transactional conversation notices and Runner event refresh are unchanged. Restore sessions by authorized persisted mode and binding metadata, reject invalid bindings or unavailable backends explicitly, and never use configuration reads to infer backend identity.

  Organize OnlineAgent internals under `server/online/agent/`, alongside the online model gateway and services, by Native execution, Runner execution, persistence, message conversion/validation and shared transport. Consolidate fragmented helpers and separate interfaces and data types from runtime implementations while preserving the public server entry points and execution behavior.

- baf80fe: Require a plain JSON Schema in OnlineAgent background `run()` calls instead of Zod. Pass the schema to the AI SDK for structured generation and validate the generated result before persistence. Reject invalid, remote-reference and oversized schemas before accepting execution.
- baf80fe: Add the OnlineAgent server service foundation with versioned conversation configuration, complete SDK message persistence, injectable business tools, shared execution control, and first-subscription stream caching. Preserve ordinary conversation and message identifiers without persistent request deduplication. Connect the original chat HTTP resources and first-subscription events to one shared browser submission and stream controller for application and Registry chat views. Preserve uploaded attachments, per-view drafts and unknown-outcome feedback without hidden retries or Runner fallback.

  Recognize no-content streaming responses by HTTP status even when a browser exposes an empty body, so completed chats read saved history without a false disconnect warning.

  Resolve Scope/Provider model changes consistently through the configuration API. Let users explicitly permit a new input after an unknown send result, and preserve Registry drafts and files when the shared client refuses a submission.

  Let application-provided Organize entries own their availability feedback while retaining default Runner availability hints.

  Bind the authoritative execution session ID to each business tool context so applications can associate business proposals with the current chat without trusting model-supplied identifiers.

- baf80fe: Export validated SDK UI message contracts for OnlineAgent integration and align application SDK dependencies with the matching React client.
- baf80fe: Project saved Runner blocks into SDK UI messages with stable source identities, support optional cross-instance Redis stream recovery and native Stop, and persist independent native business notifications.

### Patch Changes

- baf80fe: Keep an acknowledged realtime recovery from attaching an older stream after a new chat input has started, preserving the active SDK response and its writing state.
- baf80fe: Avoid empty assistant bubbles while thinking and redundant success notifications in shared Agents chat. Keep chat transcripts within their available width while preserving bounded scrolling for wide code blocks and tables, application-owned message extras, and actionable execution feedback.
- baf80fe: Rename the OnlineAgent configuration component to `OnlineAgentConfigurator` and expose it as `onlineAgent.configurator`. Update public exports, tool registration examples, and application consumers to use the consistent naming.
- baf80fe: Reauthorize bounded references from the most recent historical page for follow-up chat input, preserving current context priority and omitting stale parameters or inaccessible records.
- baf80fe: Persist partial tool approval decisions without executing tools or continuing the model until every approval in the step is answered. Automatically finalize saved terminal Runner conversations after final synchronization when their projection producer has restarted.
- baf80fe: Describe Runner cancellation history as a request until termination is confirmed, preserving existing notice identifiers and cancellation behavior.
- baf80fe: Read the chat Agent directory directly from the conversation service without changing the HTTP response or eligibility checks. Remove `chatAgents` from the OnlineAgent service, runtime contract, and constructor dependencies; server callers should use `conversations.chatAgents(userId)` instead.
- baf80fe: Show shared chat progress and safe outcomes, follow growing replies only near the bottom, and align Native defaults, read state and cancellation confirmation across chat consumers.
- baf80fe: Describe conversation configuration, native model selection and SDK message input in generated API and CLI help.
- baf80fe: Save notices for native and Runner OnlineAgent conversations in the caller's transaction without waking an execution, including when input is supplied. Preserve active execution results and propagate persistence errors.

  Reject direct HTTP tool, model-list and system-prompt overrides. Validate business variables against schemas declared by the selected scopes, while preserving trusted server SDK configuration and existing thinking handling.

  Add showInChatList with a non-null true default. Filter ordinary chat lists before database pagination, allow explicit visibility at ordinary conversation creation, and always hide new background sessions. Known-session ownership checks and direct reads remain unchanged.

- baf80fe: Keep conversation agent identifiers non-null with a default sentinel, keep historical conversations readable and read-only while permitting owners to cancel unfinished old runs, and allow application shutdown to complete with a warning if OnlineAgent finalization fails. Persist tool messages using the existing display roles while retaining their canonical SDK roles. Prefix OnlineAgent integration types, narrow server exports, and document the service and configuration API in the plugin Skill.
- baf80fe: Wait for the admitted OnlineAgent execution in get(), including validated result persistence, finalization and occupancy release. Add try({ wait }) for bounded observation with distinct pending, failed and cancelled results and safe errors. Preserve run() admission semantics and finalization retries without rerunning model or tools.

  Update translation and structured extraction examples to await results without status polling while preserving deadlines, disconnect handling and cancellation of late admission.

- baf80fe: Use `OnlineAgentService` directly as the application service contract and remove redundant service interfaces. Update application dependencies, tests, and integration guidance to use the complete service type while retaining the shared realtime-session and Runner-backend contracts.
- baf80fe: Integrate single-instance startup correction, transactional UI notifications and background result observation with standard SDK chat. Preserve approval barriers and actual tool occupancy while making interrupted-effect feedback advisory after finalization.
- baf80fe: Repair previous-process native conversation occupancy during server startup while preserving saved results. Keep interrupted tool facts in private model history, remove effect-review admission locks, and allow owners to cancel historical runs while keeping historical conversations read-only. Stop continues to wait for actual native tool termination and finalization; cancellation requests for Runner and historical runs still require terminal confirmation.
- baf80fe: Show OnlineAgent thinking feedback before the first stream event and place animated waiting feedback directly after the latest chat message in Examples and the Registry block.
- baf80fe: Remove the unused legacy realtime protocol and process-local replay manager after migrating public chat consumers to SDK UI messages. Keep background structured execution and its private model evidence separate from browser streams, and verify the installed application contract.

  Show writing indicators only for the active SDK response so saved partial replies stay still after cancellation, refresh and subsequent turns.

- baf80fe: Store native realtime OnlineAgent messages once as complete SDK UIMessage originals. Derive public history and streams through shared safe projections and model history through current tool converters, enforce lossless JSON tool results, and preserve approval, recovery and finalization idempotency.
- baf80fe: Keep committed chat messages, execution occupancy, paginated history and command results consistent across views. Confirm uncertain submissions into canonical history without resending or reconnecting, and guard delayed actions and Undo callbacks for the authenticated provider lifetime.

  Keep published client test fixtures, navigation guards and language providers in the same Router and application contexts as application pages, and exercise translation model selection through its keyboard interaction.

- baf80fe: Unify native realtime and background conversations on complete internal SDK UI messages, deriving safe public UI history and private model replay from the same original. Restore the common `OnlineAgent` interface with `RealtimeOnlineAgent` and `BackgroundOnlineAgent` subinterfaces and concrete session implementations. Background agents expose `run`, `get`, and `try` without `send` or browser-stream dependencies; structured results remain independently validated execution data. Update application consumers to use the background interface. Historical background ModelMessage storage is not supported by the new reader.
- @nocobase/app-server@3.0.0-beta.0
  - @nocobase/app-plugin-file@1.0.0-beta.25

## 0.1.0-beta.14

### Patch Changes

- c640d35: Clarify runtime coding tool quota percentages as used capacity.
- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Make mail synchronization and office workflow views refresh from committed state notifications, including empty sync results, failures, cancellation and lifecycle transitions. Add optional periodic reconciliation to the shared refresh scheduler, pause hidden views, and retain one-minute reconciliation for transient announcements and out-of-band changes. Reduce existing task, run, session and chat fallback reads to one minute while retaining time-based computer status checks, external indexing status reads, deployment health probes and bounded initialization waits.

  Announce knowledge rechunking start and completion even when no chunks change, and support optional committed status notifications from external indexers. Continue tracking pending index work when some sections have already failed.

  Preserve application providers when `renderWithApp` rerenders its page. Exercise mail refresh through real application services and fix the mail account navigation translation key exposed by those checks.

- 1952789: Add `refreshRealtimeQueries` to refresh active TanStack Query snapshots after pre-event requests settle, including initial loads, prefixes and predicates. Keep inactive snapshots invalid, expose refresh failures, and stop queued follow-ups when their owner is disposed. The application client now declares its TanStack Query peer contract.

  Use the shared catch-up behavior in Projects, Knowledge, Agents, Agent Sessions and the inbox. Refresh additional inbox topics after subscription readiness and preserve refresh promises so concurrent events coalesce correctly. Update application guidance to avoid reusing stale in-flight responses.

- 1952789: Retry transient subscription failures independently with bounded exponential backoff and jitter. Preserve permanent authorization refusals and correlation checks, cancel retries on disposal, and probe healthy foreground connections instead of rebuilding them.

  Retain stale snapshot state after failed reads and retry transient refresh failures without another realtime event. Expose refresh status, last successful synchronization, manual retry and separate subscription error callbacks. Clear previously authorized query data after an HTTP 401 or 403. Reuse the scheduler for Agent Sessions and subject run discovery while preserving slow reads and stream coalescing.

- 7afd595: Remove Refine from the client runtime

  The application shell no longer mounts Refine. `@nocobase/app-client` drops `app.refine`, `app.refineConfig`, `AppClientRefineConfig`, `AppClientRefineRegistry`, `AppClientRefineSetters`, `AppClientRefineSetterValue` and the provider-context methods `runWithProviderContext` and `runWithProviderContextAsync`, which existed only to attribute Refine settings to the provider that made them. Nothing in the repository read what was registered there: a title set through `app.refine.setOptions` never reached the page, and Refine resources never produced a menu entry.

  Refine also created the TanStack Query cache that pages read through `useQueryClient()`; `AppClientProviders` now creates it in the same place, the same way, so pages and plugins behave as before. `@tanstack/react-query` becomes a peer dependency of `@nocobase/app-client` and joins the identity-sensitive packages that plugins must declare as peers.

  `@nocobase/i18n/client` drops `createRefineI18nProvider`, `CreateRefineI18nProviderOptions` and `RefineI18nProvider`. `@nocobase/app-plugin-repository-example` drops its Client ServiceProvider and the `./client/providers` export, which only registered Refine resources.

  `nocobase build` builds the client with `vite build` instead of `refine build`, and `@nocobase/app-cli` no longer lists `@refinedev/cli` as an optional peer. The Default and Examples templates remove every `@refinedev/*` development dependency. The development and plugin Skills no longer mention Refine, and the upgrade Skill explains how an existing application removes its `this.app.refine` calls and Refine packages.

- 7356599: Vertically center runtime tool controls and quota details in their rows.
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [1952789]
- Updated dependencies [7afd595]
  - @nocobase/app-cli@1.0.0-beta.25
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.11
  - @nocobase/app-plugin-authorization@1.0.0-beta.29
  - @nocobase/app-plugin-file@1.0.0-beta.25
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/markdown-mermaid@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.13

### Minor Changes

- 32ed5e2: Report coding account quota windows, filter scoped exhausted tools before claims, and restore eligibility at known reset times or after an authorized manual clear. Show quota status and usage in runtime tabs and agent availability, and batch page reads independently of the catalog size.

  Runtime API and CLI: runtime get returns directory totals without directory rows; runtime list omits models, policy, variables, quota details and load, and caps takes at three with takesCount. Use the paginated runtime workspaces command for directory rows. Runtime quota clear takes structured tool/scope/target/window fields and no client revision; only unknown-reset marks may be cleared.

  Classify quota revision races as retryable REVISION_CONFLICT while known-reset clears fail with QUOTA_RESET_KNOWN / FAILED_PRECONDITION.

  Batch related-task visibility and missing blocker reads with the existing issue visibility filter, preserving per-request permissions and hidden blocker counts as task and project counts grow.

### Patch Changes

- Updated dependencies [22717d7]
- Updated dependencies [32ed5e2]
  - @nocobase/app-server@2.0.0-beta.9
  - @nocobase/agent-protocol@0.1.0-beta.10
  - @nocobase/app-plugin-file@1.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.10
  - @nocobase/app-cli-client@0.1.0-beta.10

## 0.1.0-beta.12

### Minor Changes

- c28f719: The agent queue reads a fixed number of queries however many runs are held or queued: each queued row carries the claim rules' quick explanation, the newest activity of all held runs takes two reads, and the exact reason a queued run waits is read only when its row is unfolded (`RunService.queueWait`, `GET /api/agentBoard/issues/:issueId/agents/:agentId/wait`). The queue refreshes from coalesced announcements with a 45-second fallback poll, and the agents' work marks on issue lists refresh only for announcements about the issues shown, with a 60-second fallback poll.

### Patch Changes

- 14b7aec: Make the run retry back-off and the runners sweep interval configurable: `agents.runs.retryBaseDelayMs` sets the first back-off of a failed run attempt (30 seconds by default, still doubling up to ten minutes) and `agents.runners.sweepIntervalMs` how often the sweep runs (30 seconds by default). The defaults are unchanged; shorter values are meant for tests.
- 56251bc: Reuse issue context, previous summaries, comment deltas and initialization reads for matching parameters within a transaction, reducing repeated work during runner claims.
- ff3ce5d: Clarify that native agents must use the CLI for management operations while explicitly authorized independent test instances allow browser and HTTP verification, with existing credential and permission protections preserved.
- f1f3bd7: Read the dashboard, usage and metrics reports with a fixed number of queries whatever the number of issues, runs and usage records: runs, usage and issues are read in one query each with only the columns the figures use, model usage outside runs is summed in the database, and issue facts are read in three queries instead of two per 200 issues. The Studio dashboard now loads each panel from its own route, `GET /api/reports/delivery`, `GET /api/reports/agents` and `GET /api/reports/projects` (CLI `report delivery`, `report agents`, `report projects`), each loading, failing and refreshing on its own; `GET /api/reports/dashboard` and `report dashboard` are removed.
- 644a773: Reuse claim-local run, capacity, skill and sealed variable reads, batch candidate agent reads, and update routine runner activity timestamps without a separate transaction while preserving dispatch writes and delivery audits.
- 8b9fff1: Read run status without a transaction when no new input needs delivery, while preserving cancellation, lease ownership checks, and input redelivery.
- 616561b: Give dispatched agent runs five minutes to start while their runtime stays online. Immediately requeue server-reclaimed pre-start runtime interruptions without consuming failure attempts or losing unhandled input, stopping after ten consecutive interruptions. Count runner-reported worker startup failures against the normal failure budget with backoff, and distinguish terminal runtime failures from agent failures. Count and list only inbox decisions whose in-app messages still exist, filtering before pagination.
- f2fa59b: Revoke all prior runner registrations and keys when the same owner registers the same name and host again, without a registration lock or new table. Simultaneous registrations may temporarily leave multiple active records, which the next registration revokes. Add a paginated runtime token list that exposes only usable token metadata within the caller's permissions, provide executable revoke/delete guidance, and require an explicit server for runner installation before any files are installed.
- 7abd72b: Allow administrators to configure global and new-project skill defaults in the attachment section, and show visible attachment targets by name with project settings links. Align new-project defaults CLI access with the existing settings permissions.
- c2132c9: Return only workspace totals from the runner list API and `runtime list`, read independent runner summaries concurrently, and fetch directory diagnostics when opening a runner's details. Scripts reading `workspaceUsage.workspaces` from the list must use `runtime get` or the single-runner API instead. The CLI table now includes directory counts, unpushed counts and free disk bytes.
- e94b470: Send selected PNG and JPEG images through the existing conversation attachment flow when organizing requirements. Keep the source requirements and files in memory across navigation, with a manual return to edit or choose another agent after a reading failure.
- 49f61b9: Show optional settings permissions separately from business actions in CLI identity output, and explain run-token-only permissions. Add available-command typo suggestions, a hint for truncated text, and clean shutdown when a pipe closes early. Describe route schema inputs so generated CLI help and reference tables explain their parameters. The manifest identity and whoami JSON result gain an optional settings list; command admission and authorization are unchanged.
- e8f52c9: Keep variable and agent capability dialog actions reachable by limiting dialog height and scrolling long form content internally.
- Updated dependencies [846e75f]
- Updated dependencies [d34b6eb]
- Updated dependencies [98b3862]
- Updated dependencies [525ace4]
- Updated dependencies [1cdbaf4]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [616561b]
- Updated dependencies [83e3609]
- Updated dependencies [00c5970]
- Updated dependencies [0037dd2]
- Updated dependencies [55fcee1]
- Updated dependencies [c0b7537]
- Updated dependencies [eb4b081]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/app-cli-client@0.1.0-beta.8
  - @nocobase/app-cli@1.0.0-beta.23
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-client@3.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/agent-protocol@0.1.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.10
  - @nocobase/app-plugin-authorization@1.0.0-beta.28
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/markdown-mermaid@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.11

### Minor Changes

- 862a542: Support global default skills and transactional defaults for newly created Studio projects. Resolve skills from global through application scopes to working directories in one query, with more specific targets winning. Stop reading and exposing legacy agent skill attachments while preserving agent variables.
- aae3508: Clear finished runs' events and prompt snapshots hourly after a configurable retention period, defaulting to 14 days. Keep run history and delivery records, and show a retention notice when an expired run has no process data.

### Patch Changes

- 42aaf81: Append authorized project manager follow-ups to compatible active runs, deduplicate source comments, preserve comment authorization when dispatching multiple agents, and guard run completion with Collection optimistic revisions.
- 8e4cf26: Recover runners and agent-session bridges after a protocol upgrade. Heartbeat answers now carry the server's runner protocol (`protocolVersion`), and a runner that speaks an older protocol while no newer version is offered logs what it speaks, what the application needs and how to update, instead of looking up to date. A bridge refused for its protocol now receives the protocols the application speaks in the error's `metadata`; `acp start` then updates the CLI as `update` does and exits non-zero so its launchd, systemd or Startup service starts it again on the new version, and when no update helps it still exits non-zero after a pause rather than stopping with success. A computer whose bridge was refused as too old is shown on My agents with the commands to update it.
- facfe5c: Clear failures when a retried agent run is dispatched or succeeds, and show queued retry explanations separately from current failures while preserving historical errors.
- c1d2601: Claim polls no longer lock or write anything for queued runs they cannot take: comment consent, identity and the agent's concurrency limit are decided from reads, and a transaction opens only for the run about to be claimed. Consent decisions use guarded updates on the request and on each run instead of locking the whole comment run chain, which had exhausted the database pool when several runners polled at once.
- c1d2601: Require owner consent before another person's comment can run on the owner's personal runner. Team runners can take the queued work directly. Keep consent within the comment's run chain, show decisions in Studio's existing Needs you card and inbox, and let the original commenter run pending or rejected work as themselves.
- 92afa27: Make My follow-ups fast for someone who owns many open issues. `GET /api/followUps` reads what every row's progress needs in a fixed number of queries instead of a few per issue, and a row no longer works out why queued work has not been claimed (`waiting`, `managerWait`): the issue's own progress (`GET /api/issueProgress/{issueId}`), shown beside the list, still does. A new `GET /api/followUps/issues?issueIds=…` answers the rows of the named issues, and the page uses it to refresh only the rows an announced change names, a burst at a time, reading the whole overview again only when the list itself changed, on reconnect, for a change that names no issue, and on its fallback poll. The follow star on an issue reads only what the viewer follows from a new `GET /api/followUps/following` (`follow-up following` on the command line) instead of the whole overview, and an agent session's issue progress reads its issues in the same fixed number of queries. The projects plugin's comment queries gain `newestByEach`, the agents plugin's runs gain `openOnEach`, and its run request list takes `subjectIds` and `statuses`.
- 943a9a8: Fix MySQL installation of the agents and releases plugins by removing the unused directory/status index and limiting archive artifact keys to 172 characters while preserving full-value uniqueness. Add a Collection builder inspection method and forward migrations to converge existing installations without truncating data; oversized legacy artifact keys stop the upgrade before any column or index change. Rebuild the existing artifact-key unique index within the migration transaction on SQL Server so indexed legacy columns can be shortened while retaining uniqueness, nullable behavior and the actual index name under custom naming configurations.

  This fix edits the released migrations `202610020003_ag_create_runs` and `202610020001_rel_create_tables` because their oversized indexes prevent fresh MySQL installations from reaching a later repair migration. Existing installations should expect checksum warnings on the next `nocobase db apply`; installations using `onChecksumMismatch: error` stop instead. After reviewing these exact changes, use `nocobase db repair --dry-run` and then `nocobase db repair` to acknowledge the new checksums, followed by `nocobase db apply` to perform the forward schema changes. Repairing checksums alone does not upgrade the schema. The forward corrections are irreversible because restoring the old indexes would make MySQL installations invalid again. See the plugins' `docs/mysql-installation-upgrade.md` for the upgrade and failed-installation recovery procedure.

- 4626949: Start issue runs from the earliest linked open pull request in the same repository, allow agents to manage branches and pull request associations without rewriting pushed history, and preserve shared local branches and stashes when removing run worktrees. Only published runner-created temporary branches are cleaned up. A run that ends on another branch is preserved by that branch, without a saved head or push failure on the starting target.
- c1d2601: Preserve owner-initiated comment delegation without extra personal runner consent and retain every unfinished target and input when the commenter chooses Run as me.
- bdb0581: Reduce the server load of open issue and My follow-ups pages. Issue change announcements are gathered for a moment and name the issues that changed, so a page refreshes only what it shows of them; Studio announces new runs on an issue, so issue pages, What it waits for, owner handoffs and My follow-ups fall back to a slow poll instead of polling every few seconds; a preview label the server failed to set no longer makes the issue page poll every three seconds. Polled reads check issue visibility without loading the whole issue page (`IssueQueries.visible`), What it waits for reads only the project manager's newest comments (`CommentQueries.newestBy`), My follow-ups shares lookups across its issues, and pull request marks check visibility in one read. A runner heartbeat no longer announces a runner change, waking every waiting claim and refreshing every runtimes page, unless its disk sample moved by a gigabyte, crossed the free-space threshold or changed size.
- f36da62: Keep a runner claiming work while it collects working directories. Collection no longer measures every directory's size by reading every file, which on runners with many directories took tens of minutes per round and held all claims meanwhile; only pruning the shared pnpm store still holds claims. Routine collection now runs an hour after the previous round ended (`WORKSPACE_REPORT_INTERVAL_MS`), still at once when the disk runs low, and the runner logs each round's start and duration. Workspace diagnostics show a directory's size only when a runner reported one.
- 99be3d0: Use short private per-run temporary directories on Linux and macOS so Unix sockets can start, reserve TMP and TEMP alongside TMPDIR, and reclaim temporary files through the existing run lifecycle and garbage collection.
- bdb0581: A public realtime topic can be defined with `authenticated: true` (`defineTopic` and `registerTopic` of `@nocobase/app-server/realtime`): subscribing without a signed-in principal is then refused with `AUTHENTICATION_REQUIRED`, as for a user topic, and publishing skips connections without one. The projects plugin's `pm:changes`, the agents plugin's `agents:runners` and Studio's `studio:issues:runs`, whose announcements name records by id, now reach signed-in connections only. The authentication plugin opens the realtime connection again when the signed-in person changes, so a page signed in without a reload receives these topics and user topics.
- Updated dependencies [8e4cf26]
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [e23633e]
- Updated dependencies [1cd749c]
- Updated dependencies [f36da62]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/agent-protocol@0.1.0-beta.8
  - @nocobase/app-cli-client@0.1.0-beta.7
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/app-cli@1.0.0-beta.22
  - @nocobase/db@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.23
  - @nocobase/app-plugin-authorization@1.0.0-beta.27

## 0.1.0-beta.10

### Minor Changes

- ddfe1b1: Discover agents from what runners report instead of having people create them. Each coding tool and normalized model a runner reports becomes one agent (`source: 'runner'`, a deterministic id, named from a model catalog such as "Claude · Opus 5.5"), pending until someone who manages agents writes what it is good at and enables it (`PATCH /api/agents/{agentId}` with `description`, `effort`, `enabled`); an application keeps agents of its own with `agents.ensureSystem`, and sets every discovered agent's instructions and actions with `agents.setDefaults`. A model a run reports unavailable is marked on that runner until the runner reports its models again, and an agent no runner reported for 14 days is shown without a runner and left out of `roster`. Online agents, consultations, the online executor, agent presets, creating, archiving and deleting agents, the chat model choice and the default chat model settings are removed; conversations go to an enabled agent and say why one cannot answer (`othersPersonal` added, `AGENT_NOT_ENABLED`). Model services remain for the application's own model calls through `models.gateway` (renamed from `online.gateway`). Claims carry `workspace.key` and `workspace.readOnly` from the subject's assembly (`SubjectAssembly.workspaceKey`, `readOnly`). The migration `202610240020_ag_runner_agents` adds the new columns, removes every existing agent (rows kept and marked deleted so history still names them), cancels their queued runs, withdraws their pending run requests and clears default chat agents.
- 6fc0af2: Require the issue owner to start or continue Studio project manager work, and ignore agent wakeups from comments on unstarted issues. Run the manager and its delegated steps as the current owner while preserving trigger audit information. Withdraw all queued agent work and request cancellation of held runs on owner transfers, without automatically restarting them. Correct legacy queued identities before claim and expose waiting reasons.

  Expose the existing transactional `Projects.activity` recorder for application issue events and deliver owner transfers to all work kinds before ordinary triggers, including executor clearing. Restore Studio wording for models, efforts, the start dialog and historical sub-issue activity.

  Preserve delegated execution identity throughout repeated retries, including handled inputs, and show the initiator of the current retry instead of copied retry history.

- abc3fcb: Keep enabled agents prominent, group new discoveries by tool and catalog model, and persist shared ignore and restore preferences with revision protection. Choose a provider without changing existing execution identities and show personal runner names. Discover only authenticated Pi providers and prevent model overrides from bypassing that filter. In Studio, authorize runs through their running identity and existing command scope instead of intersecting with legacy agent action lists, including reports, while retaining object permissions, credential scopes, read-only modes and human approval requirements.

  Show recognizable provider and runner labels when selecting a model and cap atomic bulk discovery operations at 256 selected groups with explicit counts and limits.

### Patch Changes

- 10e261b: Use a private linked Git worktree per run and save local continuation after stopping its tools. Fast-forward the resume reference, retain divergent heads as separately listed saved references, and preserve the directory on cleanup failure. Keep Codex state outside disposable worktrees. Other tools start fresh when their code directory changes; legacy sessions and clones are not migrated. Distinguish private local branches from task push targets and retain older runner compatibility.
- ee24e95: Clean idle build artifacts before pushed workspaces when disk space is low, pause new work until heartbeats detect recovery, and report disk-full failures for reassignment without counting a project-manager step failure. Show current disk capacity and workspace size, type and push diagnostics.

  Retry interrupted removal of verified pushed attempt directories from GC or the next run, stop their remaining processes before deleting remnants, and retain cleanup failure reasons without blocking later tasks. Preserve unpublished or uncommitted work for recovery.

  Verify the actual checkout branch and HEAD before retrying removal, report disk exhaustion even when local preservation metadata or events cannot be written, and continue safe pressure cleanup when diagnostic cache writes fail.

- 4748117: Allow the project manager to use an idle fallback after a configurable queue delay, exclude runners that cannot honor its workspace, and show selection and waiting reasons. Persist queue episodes through retries and restarts, withdraw unclaimed manager delegations after a configurable timeout, reliably report their cause in the dispatch thread, and publish identity-aware immediate capacity in each manager roster.
- fad531f: Initialize the project manager's name and description once in the installation's default language and allow administrators to edit them, including clearing the description. Restarts and unrelated settings saves preserve the identity. Later changes to the installation language do not rename an initialized manager.

  An upgrade seed preserves valid explicit settings, custom legacy agent values, empty descriptions, and unknown settings. Legacy agent values identical to the former built-in English defaults cannot be distinguished from manual writes and are initialized in the upgrade language when no valid explicit setting exists. A damaged `studioSettings.projectManager.value` stops initialization with a repair instruction instead of overwriting it.

  Resolve historical run inputs, notifications, delegation cards, plans, and consultation identity labels from stable agent IDs without rewriting historical text or execution snapshots. Legacy limit notices and plans whose identity cannot be recovered use neutral labels, and unresolved consultations mark the originally requested subject. Refresh identity caches when the manager is renamed.

  Mount application query effects inside the projects plugin's cache using its optional `queryEffects` composition point. Keep completed consultation labels current after renames and distinguish loading, inaccessible agents, and historical request snapshots.

- a2cf036: Interrupt agent runs for runner updates after stopping tools and preserving local continuation references. Requeue upgrade interruptions without consuming failure attempts or notifying project managers, retain task inputs, and report draining capacity and reasons in runner and queue views.
- Updated dependencies [157a914]
- Updated dependencies [8698e80]
- Updated dependencies [10e261b]
- Updated dependencies [9e99702]
- Updated dependencies [ddfe1b1]
- Updated dependencies [ee24e95]
- Updated dependencies [4748117]
- Updated dependencies [a2cf036]
- Updated dependencies [6758f9f]
  - @nocobase/app-cli-client@0.1.0-beta.6
  - @nocobase/agent-protocol@0.1.0-beta.7
  - @nocobase/app-server@2.0.0-beta.6
  - @nocobase/app-plugin-authentication@2.0.0-beta.8
  - @nocobase/app-plugin-file@1.0.0-beta.23

## 0.1.0-beta.9

### Patch Changes

- 65ec64a: Preserve failures after issue status transitions, isolate background card reconciliation failures, and return a specific failed precondition for repeated retries.
- 65ec64a: Prevent concurrent and repeated retries of the same run, retain retry attribution, and link retried runs to their replacements. Automatically settle obsolete failed-run decisions after retries, new work, reassignment, or issue completion, including outstanding cards from earlier releases.
- Updated dependencies [65ec64a]
- Updated dependencies [65ec64a]
  - @nocobase/agent-protocol@0.1.0-beta.6
  - @nocobase/app-cli-client@0.1.0-beta.5

## 0.1.0-beta.8

### Minor Changes

- 3668ab1: Tell each issue run what was said since the agent's last run. A subject's assembly may add a note to the turn of a resumed session (`turn.resumed`) or of a fresh one (`turn.fresh`), chosen once the claim knows which it is. The comment threads list (`GET /api/projects/issues/{issueId}/comments`, `issue comment list`) takes `since` to return only what was written after it. Studio uses both: a resumed run hears that no comment arrived, the few new comments, or how many and the `--since` command that reads them; a fresh session or a first run is told to read the issue's comments before acting.

### Patch Changes

- 693e43d: Update agent guidance to refer to the renamed `nocobase-app-plugin-development` Skill.
- Updated dependencies [d54dd59]
- Updated dependencies [d54dd59]
  - @nocobase/app-plugin-authentication@2.0.0-beta.7
  - @nocobase/app-cli@1.0.0-beta.20

## 0.1.0-beta.7

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/agent-protocol@0.1.0-beta.5
  - @nocobase/app-cli@1.0.0-beta.19
  - @nocobase/app-cli-client@0.1.0-beta.4
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.27
  - @nocobase/app-plugin-file@1.0.0-beta.23
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.13
  - @nocobase/cli-envelope@0.1.0-beta.1
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/markdown-mermaid@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.6

### Minor Changes

- 4044a42: Allow workflow Run agent rules to start a fresh session on every stage entry while preserving working directories and other agents' sessions. Preserve the choice across queued run merges, confirmation requests and retries, and expose it in run responses.

  New software development workflows enable fresh sessions for proposal review and code review. Existing workflows are unchanged: workflow owners can enable “Start a new session every time” in the rule editor. The agents database migration adds `freshSession` columns to runs and run requests with a default of false; no existing workflow configuration is migrated.

- 0f7ed64: Give a run's git a repository credential whenever it needs one, instead of one handed out at the claim that a long run outlives, and say why a push failed.

  - Protocol version 9 adds the `gitCredentials` runner feature, `RunGit.onDemand` (repository URLs whose credential the runner asks for), `POST /api/agents/runners/runs/:runId/gitCredentials` (`GitCredentialRequest` → `GitCredential`), the reasons `REPO_ACCESS_UNAVAILABLE` and `REPO_ACCESS_DENIED`, the run failures `repoAccessUnavailable` (retried) and `repoAccessDenied`, and `RepoReport.failure` (`authFailed`, `credentialUnavailable`, `credentialDenied`, `leaseLost`, `rejected`, `error`). Nothing of version 8 changed: an application on this version still hands claim-time credentials to runners without the feature. A runner of this version is refused by an application that does not know version 9, so update the application before its runners.
  - Repository access providers may implement `issue(request)`. For a runner with the feature the claim tells them `onDemand` (in `forRun`'s context and `prepare(run, { onDemand })`), they list their repositories in `RunGit.onDemand` and mint nothing at the claim; the plugin then calls `issue` outside any transaction, within 15 seconds, only while that runner holds that attempt of the run under a live lease, and only for a URL the claim listed, compared exactly. `issue` answers a credential with its expiry, null when the repository is not its own, or throws `RepoAccessError('unavailable' | 'denied', message)` with a message safe to show; with `refresh` it should issue a new credential rather than a cached one. Each issued credential is added to the run's redaction, and is never stored. A provider without `issue` keeps working as before.
  - Migration `202610100002_ag_add_run_git_credentials` adds `agRuns.gitCredentialUrls` (the URLs the claim listed) and `agRunRepos.failureReason` and `failureDetail`; a run's repositories (`RunRepo`) gain optional `failure` so existing application schemas remain compatible. The server always supplies it, null when the repository was pushed or not tried. Applications should show it, since a run that completed may still have work that was not pushed.
  - The runner keeps a run's credentials in the worker's memory and no longer puts any password in the agent's environment. The agent's git gets them through the runner's credential helper, which reaches the worker over a Unix socket private to the run; the runner's own git (checkout, submodules, the end-of-run push, which previously sent no credential) uses the same, never the host's credential helpers, and retries once with a fresh credential when the remote refuses one. The agent is told on stderr why git got no credential, and each failure is recorded as an `error` event with `meta.kind` `gitCredential`.
  - Host-side operations in task checkouts use the safe Git wrapper, retaining its metadata and configuration checks, protected hooks and fixed push URL/refspec. Run credentials disable restoration of host helpers; the agent environment clears helpers per repository URL before installing the runner's helper. Confirmed pushes update remote-tracking refs and the protected workspace record so cleanup recognizes pushed work.

- e9301ed: Check a subject’s admission policy in the claim transaction and cancel outdated issue runs without failing or retrying them. The same policy, with the subject's new optional `selectInputs`, also decides whether input may join a working run and whether pending input is delivered to it: input the subject rejects waits in a queued run for the claim to admit or cancel, and pending input it no longer admits or selects is marked handled instead of being delivered, or of holding the run's completion open. The runner completes again, rather than starting a turn with an empty prompt, when input it was told is pending never arrives. Studio permits its executor only in execution statuses and workflow agents only in their current stage; an agent mentioned by name, or answered under its own comment, runs in any stage, except the executor. Earlier stage instructions are left out of the turn rather than cancelling the run, which is cancelled only when nothing else remains. Approving a proposal now requires an eligible executor (`DESIGN_EXECUTOR_REQUIRED` otherwise). Requeue live workspace contention without consuming execution attempts, bounded by a six-hour wait, with a compatible failure fallback for older applications.

  Filter obsolete stage instructions consistently from the assembled task, turn and delivered inputs. Record permission-rejected executor claims atomically and notify the owner once with the required pull request permission and reassignment options. Preserve restart after an acknowledged project move.

- ee41a40: Show the executing agent's active work on issue tables and boards using scoped batch summaries, with pending approvals taking precedence and visible-page refreshes.

### Patch Changes

- 69309da: Normalize the runner artifact response description's string quoting to satisfy the shared formatter, without changing its text or runtime behavior.
- a50b4f6: Expose the chat query cache for application submission coordinators and keep conversation details and history current after sends. Explain unavailable header targets and query recovery conversations only when creation results are unknown. Keep upload tasks attached to their draft when an editor switches conversations, preserving pending sends across remounts.
- ca0bfe2: Normalize formatting of the agent distribution API description without changing its content or behavior.
- ee217d5: Start a fresh conversation with context recovery instructions when the requested conversation no longer exists, and report its session so later runs resume it. Claude checks its session file before opening the query, preserving immediate handling of startup errors. Cancelled runs now also report their confirmed session.
- b4c2116: Add compatible directory settlement diagnostics and repository-scoped merged head evidence. Recheck ended workspaces before cleanup, permit untracked leftovers only after commit and tracked-change checks, preserve unpushed submodule commits, cancel a removal when the follow-up report no longer confirms the work is over, and show low disk reports with permission-aware workspace diagnostics.
- 107edd5: Keep in-flight subject run requests when refresh signals arrive so slow responses can update the shared run cache instead of being repeatedly cancelled by discovery polling.
- c1b397d: Correct Alibaba Qwen's default DashScope base URL.
- 90d5fab: Remove a working directory once its subject's work is over, on the subject's status alone. Studio counts an issue as over when it is done or cancelled, whatever its pull requests are, and resolves directories without a known run by their issue key. The agents plugin no longer checks which runner worked on a subject, so legacy directories on any runner are decided too, and no longer asks bindings for commit evidence. The runner removes an ended directory with anything never pushed in it, and logs that it did; it still keeps one a run holds or used since the report, and one the second report no longer confirms as ended. Directories whose work goes on keep their unpushed-work protection. Runners released earlier still keep ended directories with unpushed work, since decisions now carry no commit evidence.

  New runners connected to older applications that only return legacy remove lists continue protecting unpushed commits and changes. Only a settled directory decision permits discarding unpushed work; automatic collection confirms that decision in a second report before deletion.

- Updated dependencies [251d19e]
- Updated dependencies [ca0bfe2]
- Updated dependencies [0f7ed64]
- Updated dependencies [e9301ed]
- Updated dependencies [ee217d5]
- Updated dependencies [b4c2116]
  - @nocobase/app-plugin-authentication@2.0.0-beta.5
  - @nocobase/app-cli-client@0.1.0-beta.3
  - @nocobase/agent-protocol@0.1.0-beta.4

## 0.1.0-beta.5

### Minor Changes

- 40a5679: An application can name the runner and its CLI on npm when it has no tarball of them. `agents.dist.npm` maps a product to its npm package and an exact version, such as `{ nocobase-runner: { package: '@nocobase/agent-runner', version: '1.0.0' } }`; a product `agents.dist.dir` has a current version of is still served from there exactly as before. Only callers that say they understand the answer receive it: the resolve route (`/api/agents/dist/products/<product>/targets/<target>`) answers `{ kind: 'npm', product, version, package, channel }` (or `kind=npm` lines with `format=env`) to a request with `accept=npm`, and a heartbeat answer carries `npmUpgrade` instead of `upgrade` only to a runner that declares the new `npm` feature. Every other caller gets what it got before: the artifact when there is a tarball, otherwise a 404 and no update.

  `@nocobase/agent-protocol` adds `DistNpmPackage`, `DistResolution`, `DIST_ACCEPT_NPM`, `NpmUpgradeNotice`, `HeartbeatResponse.npmUpgrade` and the `npm` runner feature (`NPM_UPGRADE_FEATURE`), and moves `PROTOCOL_VERSION` to 8 so that a runner announcing `npm` is refused cleanly by a server that does not know it. Nothing of protocol 7 changed: a server speaking 8 still serves runners speaking 3 to 7. A runner speaking 8 is shown as needing an upgrade by an application that serves only up to 7, so upgrade the application before its runners.

  NocoBase Studio pins the runner it serves to the exact `@nocobase/agent-runner` version it was built with, recorded by `pnpm build` in `dist/server/agents/served-versions.json` (the runner stays out of the deployment's dependencies), and names it on npm when its image carries no runner tarballs. Redeploying Studio moves runners that understand npm updates to that version.

- 13620d9: The runner and an application's CLI can now be installed and updated from npm when the application serves no tarball of them and names the exact npm version instead (`agents.dist.npm`). The install script asks with `accept=npm`; for an npm answer it checks for Node.js 24 or newer and `npm` (or `NOCOBASE_NPM`), runs `npm install --prefix <prefix>/versions/<version> --no-save --no-audit --no-fund --omit=optional <package>@<version>` and writes a launcher at `versions/<version>/bin/<command>`, so `current`, the linked command and the runner's user service work as they do for a tarball, and links `<prefix>/node` to the Node.js it checked. The runner declares the `npm` feature and installs a heartbeat's `npmUpgrade` the same way between runs; `nocobase-runner update` and `<cli> update` follow either answer, and an installation moves between tarball and npm versions in both directions (`installNpmVersion`, `npmLauncherScript` and `UpdateTarget` in `@nocobase/app-cli-client/install`). An application that answers no npm form is handled exactly as before.

  `@nocobase/agent-runner` and `@nocobase/app-cli-client` now depend on exactly the `@nocobase/agent-protocol` they were built with, and `@nocobase/studio-cli` and `@nocobase/agent-runner` on exactly their `@nocobase/app-cli-client`, so a version installed from npm behaves as it was built.

  `nocobase skills sync` no longer reads Skills from a packaged application CLI (a dependency declaring `nocobase.cli`, such as `@nocobase/studio-cli`): its `skills/` is for that command's users. NocoBase Studio declares `@nocobase/studio-cli`, so its build pins `nb-studio` to the version it was built with, and its CLI documentation and home-page agent prompt say that `nb-studio` needs Node.js 24 or newer with npm. The application development Skill documents `nocobase cli build --universal`.

- 459c33f: `nocobase cli build --universal` packs the application's CLI, or with `--runner` the runner, into one platform-independent tarball, `<product>-v<version>-universal.tar.gz`, that carries no Node.js and runs on the machine's own Node.js 24 or newer; without `--targets` it is the only tarball packed. Its launcher runs on `NOCOBASE_NODE`, the installation's `<prefix>/node`, `node` on PATH, or the Node a previous standalone version of the installation still carries, so a runner's user service, whose PATH usually has no `node`, keeps starting.

  The agents plugin serves that tarball to every platform without a tarball of its own (one built for the platform still wins) and marks the answer with `universal: true` (`universal=true` with `format=env`); answers for platform tarballs are unchanged. For a universal tarball the install script checks that `node` is Node.js 24 or newer before downloading, stops with how to install it otherwise, and links `<prefix>/node` to it; with `--runner` it prints a `corepack enable` hint when `pnpm` is missing. The "Add runtime" dialog says the host needs Node.js 24 or newer.

  An update of an installed CLI or runner to a version without a bundled Node (`applyUpdate` of `@nocobase/app-cli-client/install`) first leaves the Node it runs on in `<prefix>/node` (`pinNode`), copied when it is a Node an older version bundles, so a runner that updates itself from a standalone version keeps a Node after the old versions are removed.

### Patch Changes

- 9d28d61: The install script checks for npm with an explicit `if`, which shellcheck accepts.
- 97bd30b: The runner now runs agents with full access and the real home of the user it runs as, and is no longer a sandbox. Codex runs with approval policy `never` and the `danger-full-access` sandbox, accepting any approval it still asks for; Claude Code runs in `bypassPermissions` mode with no hooks; OpenCode and Pi have every permission request allowed. The command policy (allowed commands, denied patterns, download rules, path checks) and the isolated per-workspace home are gone; each run still gets its own TMPDIR, and Codex a per-workspace `CODEX_HOME` linking `auth.json` and `config.toml` from `~/.codex`. The push guard (the `pre-push` hook that let a checkout push only its run's branch) is removed, and an earlier runner's is deleted on upgrade; the run's short-lived repository credential is still provided, so protect default branches on the code host.

  Operators: an agent can now read and change anything the runner's user can, including SSH keys, cloud credentials and `~/.nocobase-runner`. Run the runner as a dedicated OS user that holds only what agents need, in a container or in a VM, and not as root (Claude Code refuses `bypassPermissions` as root). `start --agent-home` is gone. Agents' tool policies keep their idle timeout and turn limit; their permission mode and command patterns are accepted and no longer enforced, and the agent page no longer shows the command rules.

- d3763a2: Studio's `pnpm build` now packs the universal `nocobase-runner` and `nb-studio` packages into `dist/runners/`, at the exact versions it records in `dist/server/agents/served-versions.json` (`nb-studio` at `@nocobase/studio-cli`'s version, the runner at `@nocobase/agent-runner`'s), and fails when they differ. Studio serves them from there by default, so every build, deployment archive and image serves the runner and CLI it was built with, including to runners installed from a package, which can only update from one. `agents.dist.dir` in `config.yml` and `NB_STUDIO_RUNNERS_DIST` still take precedence, and npm stays the fallback for a Studio without packages, such as `pnpm dev`. The build installs the packages' dependencies with npm, so it needs access to the npm registry. The Dockerfile no longer takes a `runners-dist/` directory, and it rejects a prebuilt `dist/` without `dist/runners`. The published package now includes `ai/`, the Skills `nb-studio` ships, which an installed Studio needs to pack it.

  `nb-studio` packages are now versioned as `@nocobase/studio-cli` rather than as Studio. An installation that served `nb-studio` packed with `pnpm nocobase cli build` and no `--version` handed out Studio's version, which sorts higher, so `nb-studio update` does not offer the new package there: install `nb-studio` again with the install script.

  The agents plugin's documentation describes building the runner and CLI into an application's own build output as an alternative to separate CI artifacts.

  `@nocobase/studio-cli` now shares Studio's version line (a `fixed` changesets group), so the `nb-studio` Studio serves keeps the versions earlier Studio builds handed out and `nb-studio update` offers it to existing installations.

- Updated dependencies [40a5679]
- Updated dependencies [91f5344]
- Updated dependencies [17a183c]
- Updated dependencies [13620d9]
- Updated dependencies [97bd30b]
- Updated dependencies [459c33f]
  - @nocobase/agent-protocol@0.1.0-beta.3
  - @nocobase/app-cli@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.4
  - @nocobase/app-cli-client@0.1.0-beta.2

## 0.1.0-beta.4

### Minor Changes

- 5aae93b: Add optional raw event type filtering to run event queries and the generated CLI. Apply filters before sequence pagination while preserving the default unfiltered history and existing access checks.

  Add a reversible run/type/sequence index so following a sparse event type does not repeatedly scan unrelated events in long runs. Pagination cursors retain their existing meaning.

  Document complete transcript loading, scoped filter preferences, and filter label translation in the UI Library catalog.

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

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
- Updated dependencies [fb7b576]
  - @nocobase/app-cli@1.0.0-beta.17
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.3
  - @nocobase/app-plugin-authorization@1.0.0-beta.26
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/app-plugin-file@1.0.0-beta.22
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/markdown-mermaid@0.1.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.3

### Minor Changes

- 97d94dc: Preserve each run attempt's runtime, owner, tool version, requested model and reasoning effort, and expose primary-tool models reported during execution in run lists and details. Retain execution history when a retry releases its holder. Existing runs expose known usage models without inventing historical runtime snapshots.

  Allow applications to attach execution snapshots to agent activity traces and return the originating run and attempt on comments. Applications must wire these facts into their run views, CLI projections and activity badges; installed UI Library component copies require an explicit update.

  Separate requested settings from tool-reported effort, retaining report provenance and change times. Codex reports resolved thread settings and explicitly marks per-turn overrides unreported when the tool returns no resolved value. Apply reader machine permissions to execution history and action sources, skip unchanged snapshot writes, and filter/deduplicate legacy model queries in the database. Custom application outputs must apply the provided machine projections, and projects hosts can supply the same rights through `Viewer.seesExecutionMachine`.

- d942ae9: Add run requests to the agents plugin: when someone other than the person who answers for a subject wakes an agent on it, the work waits for that person to confirm it, or runs on the asker's own account.

  - `runs.enqueue` takes `responsibleUserId`, `requestedByUserId` (the source of the chain of work), `causedByRunId` (work a run caused keeps that run's source) and `execution: 'auto' | 'mine'`. When the source is the responsible, or no responsible is given, work is queued as before. When the source is someone else, `auto` stores a run request instead of queueing anything. `mine` queues the work at once as the source, on their own runner or a team runner, and is refused with `NO_RUNNER_AVAILABLE` when no online runner would take it by the claim's rules (`eligibility.canClaim`, the agent's team-only variables included).
  - Breaking for callers that read the result: `EnqueueResult` is now `RunEnqueued | RunRequestPending`, and `outcome` gains `'pending'`. A pending result has a `requestId` and has `runId` and `inputId` set to `null`. Check `outcome` before using `runId`. Work that names no responsible is never pending.
  - `actorUserId` is optional on `EnqueueRequest` when a `responsibleUserId` is given.
  - New `runs.requests` service:
    - `confirm` and `reject`: only by the responsible. Confirming queues the work as the responsible with the input as it was asked, and its actor is the asker.
    - `withdraw` and `runAsRequester`: only by the asker.
    - `list`, `get` and `pendingOn` read requests.
    - `reassign`: for when the subject's responsible changes. A request whose seven days already ran out is expired instead of being renewed or queued.
    - `expireDue`: run by the sweeper. A request expires after seven days and the asker gets a `run_request_expired` notice. Any path that finds a request past its expiry treats it as expired, even before the sweep.
  - A request keeps the work's `fireAt` and `maxAttempts`, and confirming restores them. A `fireAt` that has already passed means the work runs now. Work with a `parentRunId` (a consultation) is never made to wait for confirmation and is refused instead.
  - New routes, for people by session or unscoped API key only:
    - `GET /api/agents/runRequests`
    - `GET /api/agents/runRequests/{requestId}`
    - `POST /api/agents/runRequests/{requestId}/confirm`, `reject`, `withdraw` and `runAsMe`
    - CLI commands: `run request list|get|confirm|reject|withdraw|run-as-me`.
  - New events: `runRequest.created`, `confirmed`, `rejected`, `withdrawn`, `superseded` and `expired`. Breaking type rename: `RunnerNotice` is now the single `AgentsNotice` interface, which adds `run_request_expired` alongside the existing runner and run notices, with subjects of kind `runner`, `run` or `runRequest`. Applications must replace imports and references to `RunnerNotice` with `AgentsNotice`; no old-name alias is exported. Both `notice` and `notice.cleared` use this interface.
  - Runs record `requestedByUserId` and `confirmedByUserId`. Migration `202610090002_ag_create_run_requests` creates `agRunRequests`, adds both columns to `agRuns`, and fills `requestedByUserId` of existing runs from `actorUserId`. It runs after the team runner variables migration (`202610090001_ag_add_team_runner_variables`).
  - The sweeper's report gains `requestsExpired`.
  - Work is merged or appended only into runs with the same `actorUserId`, including `mine`, `runAsMe` and confirmed requests.
  - Subjects can bind `responsibleUserId(conn, subjectId)` to recheck current responsibility when confirming or rejecting. Without a resolver, applications must reassign requests when responsibility changes. A reassignment that has no usable responsible expires the request, notifies its requester and preserves execution as the requester.
  - `auto` requests require the requester's own agent permission. Identical pending snapshots reuse the existing request without renewing its expiry or emitting another creation event, including when database drivers return attempt counts as strings or equivalent scheduling times in different representations. Run request mutation routes declare concurrent settlement errors (409).
  - `@nocobase/agent-protocol` adds the error reasons `RUN_REQUEST_NOT_FOUND`, `RUN_REQUEST_SETTLED` and `NO_RUNNER_AVAILABLE`.

- f94ebc6: Pass proxies and CA certificates to coding tools, let the runner's owner pass and set variables, and let an agent take a variable from the runner.

  - The runner passes the proxy variables (`HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, `NO_PROXY`, upper and lower case) and the CA variables (`SSL_CERT_FILE`, `NODE_EXTRA_CA_CERTS`) from its own environment to every coding tool by default. The values of the proxy variables are redacted from what a run reports, since a proxy URL may carry a password.
  - `nocobase-runner start --pass-env NAME` and `service install --pass-env NAME` (repeatable) pass a variable from the runner's environment to every run. The names are remembered in the settings for later starts; `nocobase-runner env unset NAME` forgets one.
  - `service install` writes the installing shell's proxy, CA and `--pass-env` variables, with their current values, into the launchd plist or systemd unit beside `PATH`, and prints the names it wrote. The unit or plist is now written with mode 0600, `%` is escaped for systemd, and `--dry-run` and `--json` show `<hidden>` instead of the values.
  - `nocobase-runner env set NAME [VALUE]`, `env unset NAME` and `env list` keep the runner's local variables (`apps/<key>.json`, 0600). `set` reads the value from standard input when it is left out, and `list` shows names only.
  - Coding tool detection uses the whitelist, passed variables and local variables of its application, rather than the runner's whole environment. Heartbeats refresh detection when local variables or passed names change, without sharing local keys between applications.
  - A run's `workspace.passthrough` names are now provided only by the runner's local variables and its `--pass-env` names, no longer by any variable of the runner's environment. A run that asks for a name the runner does not provide fails before anything is prepared, with `setupFailed` and a message naming `nocobase-runner env set NAME` and `--pass-env NAME`.
  - Protocol: `RegisterRequest` and `HeartbeatRequest` gain an optional `variables`, the names of the variables the runner provides (names only, at most `MAX_RUNNER_VARIABLES`, validated by `RunnerVariableNamesSchema`). A server that does not know the field ignores it, and a runner that does not send it is shown as not reporting.
  - Agents plugin: a variable can be taken from the runner. `PUT /api/agents/variables/{scopeKind}/{scopeId}/{name}` takes `fromRunner: true` without a value (`variable set ... --from-runner`), which keeps the name only (new collection `agRunnerVariables`, migration `202610090005_ag_add_runner_variables`), and `Variable.fromRunner` marks such variables in lists. Such names merge with the other variables by scope like any variable, and a claim puts those whose last entry is taken from the runner into `workspace.passthrough` instead of `workspace.env`. The variable dialog has a "Take from the runtime" option, and the list a badge. Runner-owned names are rejected; older declarations of reserved names fail preparation explicitly.
  - Agents plugin: a runner's reported names are kept on the runner (`agRunners.variables`, `Runner.variables`, null when it reported none), and the runtime's sheet lists them under "Variables from this machine". Runners are not chosen by them.

- 1832cfc: Report models and available reasoning efforts detected by Pi, OpenCode and Codex through optional protocol 7 capability fields, with explicit detection status and periodic background refresh. Bound model counts and identifier lengths, and keep configuration, paths and credentials out of failure reasons. Store capabilities per runner and return model suggestions through existing visibility rules without changing Agent configuration. Discard invalid or unfamiliar advisory fields without rejecting registration or heartbeats.

  Run model discovery with the agent environment whitelist in empty temporary directories, terminate discovery process groups on cancellation and wait for cleanup during runner shutdown. Preserve Pi provider/model identifiers, discard invalid efforts individually and avoid reporting successful detection when every received model is invalid.

  Pi's startup version and authentication checks now also use the restricted environment. API keys supplied only through the runner daemon's environment no longer count as a Pi login during detection; configure Pi's persistent authentication for the runner user. Pass run-specific variables explicitly through the application's run environment or passthrough contract instead of relying on implicit daemon environment inheritance. Those run-specific variables are not used for host capability discovery.

- 0170880: Remove a runner's working directories once their work is over. Every ten minutes the runner reports each working directory it keeps for an application, with the last run that worked in it, whether it holds work that was never pushed and when it was last used, and the free space on the disk holding them (`POST /api/agents/runners/workspaces`). The application finds each run's subject and asks the subject's binding whether its work is over (the new optional `SubjectBinding.workspaces.settled`), never while a run on that subject has not finished, and answers which directories may go. Callers who may not see a runner's machine see only the counts and the disk of `Runner.workspaceUsage`, without the directories. The runner removes them, except a directory with unpushed work, which it keeps and reports as unpushed: changes not committed (untracked files included), or a HEAD past both where the runner started the checkout and what it last saw the remote task branch hold after pushing. The runner keeps its record of each working directory in its own directory (`~/.nocobase-runner/workspaces/`), out of the agent's reach, and checks a record an earlier runner left inside the working directory: caches are derived from the repository URL, paths must stay inside the directory, and what it says was pushed is ignored. The existing retention rules (7 days after a fully pushed run, 30 days unused) no longer remove a directory with unpushed work either. Whether a branch was merged is never judged from the default branch's history, so squash merges count as merged once the application says the work is over. A runner keeps reporting only to an application whose heartbeat answer announces it (`HeartbeatResponse.workspaces`); older runners and older applications keep the existing retention rules. The runner also watches the free space on the disk holding its working directories, reading it from the file system rather than measuring directories, against `min-free-disk`: 5 GB by default, or a size or a share of the disk (`nocobase-runner register --min-free-disk 20G`, or `nocobase-runner config set min-free-disk 20G|10%|off`). It removes on its own only the directories whose work is over, least recently used first, never a pushed directory whose work goes on; when the disk is still low after that, it logs once per collection how many pushed and unpushed directories remain and that `nocobase-runner gc` can remove them. `min-free-disk` replaces the earlier `workspace-limit` setting, which upgrading drops from the runner's settings with a one-time log line. `nocobase-runner gc` lists every working directory with its application, subject, server status, unpushed state and last use, with the disk's free space and the threshold, and with `--apply` removes what the rules allow, filtered by `--ended`, `--older-than` and `--subject`; `--force` also removes unpushed work. The application keeps each runner's last report (`agRunners.workspaceUsage`, added by a migration) and shows it as `Runner.workspaceUsage`.

### Patch Changes

- d89339e: Claude Code now reports its models and their reasoning efforts through the Agent SDK's `supportedModels()`, without sending a prompt, instead of reporting model detection as unsupported.

  Codex reasoning efforts are now `low`, `medium`, `high`, `xhigh`, `max` and `ultra`, as current Codex releases advertise them: `minimal` is gone, and `max` is passed to Codex as itself rather than as `xhigh`. An agent entry already saved with an effort its tool no longer takes keeps it until the entry is changed.

  In an agent's tools and models, the effort select stays aligned with the rest of its row, and the reported efforts are listed on a line of their own below the entry, naming only efforts that can be chosen. Model suggestions no longer carry a "Built-in" badge. In the agents list, a long description wraps within the name column, two lines at most, with the full text on hover. The agents list now shows the agents everyone can use first, the application's own in the order it added them, then the viewer's own agents, then the ones others share with them, each group by the name shown in the viewer's language; list entries carry `owned`, whether the caller owns the agent.

  The runner now gives agents its own Node.js and pnpm: it ships pnpm 11.7.0 and writes `node` and `pnpm` launchers first on each run's PATH, and keeps pnpm from switching to the version a repository's `packageManager` names, so `pnpm install` works on a machine without pnpm or with another Node.js. `nocobase-runner config set agent-tools system` keeps the machine's own instead. The runner's own `pnpm store prune` also uses the bundled pnpm, so garbage collection no longer needs pnpm on the runner's PATH.

- de5254b: Merge built-in model suggestions with visible runtimes' model reports in Agent editors, show reporting runtimes and their current readiness, and suggest their reported reasoning efforts without changing saved configuration. The model combobox expands to fit model names and source badges on one line, within the available viewport, and uses the correct singular or plural runtime count.
- 8974f9c: Retry a run's preparation when git fails for a passing cause. The runner retries cloning, fetching and the submodules' update three times, after 2, 5 and 15 seconds, when git's error names a cut-off TLS handshake, a reset, refused or timed-out connection, a name that did not resolve, or an HTTP 5xx or 429, and aborts a transfer slower than 1 KiB/s for a minute instead of hanging. Each retry is a `status` event in the run. A repository that does not exist, credentials the host refuses, a certificate the runner does not trust, any other HTTP 4xx, and an error that names no passing cause fail at once, with a hint of what to fix where git names the cause. When every retry fails, the run fails with the new retryable reason `prepareNetwork`, and the application queues it again under the run's retry policy. The failure's error event records how many retries were made and the last error, also when the last attempt failed for a permanent cause. Submodules an earlier preparation could not finish, nested ones included, are finished by the next preparation of the same worktree. The application announces the reasons it accepts on each run (`RunHeader.acceptedFailures`), and the runner reports `checkoutFailed` to an application that does not announce `prepareNetwork`.
- 97d94dc: Retain the latest actual reasoning effort observation across repeated reports so delayed reports cannot overwrite newer facts, while preserving value and source change times.
- Updated dependencies [d89339e]
- Updated dependencies [d942ae9]
- Updated dependencies [9235602]
- Updated dependencies [de5254b]
- Updated dependencies [f94ebc6]
- Updated dependencies [1832cfc]
- Updated dependencies [8974f9c]
- Updated dependencies [0170880]
- Updated dependencies [0daf996]
  - @nocobase/agent-protocol@0.1.0-beta.2
  - @nocobase/app-cli@1.0.0-beta.16

## 0.1.0-beta.2

### Minor Changes

- 57c59a0: Queue work as the person it runs as, and let a variable keep its runs on team runners.

  - New work for an agent on a subject now merges only into a run working as the same person (`actorUserId`). Work woken by someone else starts a run of its own instead of borrowing the identity of a run already queued or held, and the owner's own work is no longer swallowed by a run another person's comment queued, which their personal runner would never take. Runs of one agent, subject and thread are still claimed one at a time, so the second waits with `sameWorkActive`. A retry likewise looks only at open runs of the person retrying.
  - Variables gain `teamRunnersOnly`, off by default and off for every existing variable (migration `202610090001_ag_add_team_runner_variables`, which also adds `agRuns.teamOnlyVariables`). Without it nothing changes: a run's variables go to whichever runner takes it, including the personal runner of anyone who may use the agent, and the variables settings now say so. Jobs also enforce the mark on the exact stored variables referenced by their prepared spec, including repository credentials. Custom job secret sources may throw `JobSecretsNotAllowed` (exported from `server/tokens`) to report this runner mismatch; a personal runner leaves such a job queued without a preparation failure, continues to other jobs, and receives no values or delivery audits from the refused claim. A run that gets a variable marked `teamRunnersOnly` is taken only by a team runner: a personal runner leaves it, the run notes which variables asked for a team runner, and its wait answers the new reason `secretsNotAllowed` with those variables (`RunWait.variables`). The mark is checked and the values are opened in the claim's own transaction, so a runner receives exactly what was checked. `PUT /api/agents/variables/{scopeKind}/{scopeId}/{name}` takes `teamRunnersOnly`, and without `value` changes only the mark of an existing variable; the variable dialog has a "Team runtimes only" checkbox, and replacing a value with an empty field keeps the stored one.
  - Waits are now a code and its values, never text: `RunWait` gains `params` (`RunWaitParams`), the values each reason's words need, such as `{ tool, used, limit }` for `toolSlotsFull`, `{ variables }` for `secretsNotAllowed`, `{ active, limit }` for `concurrencyFull`, `{ features }`, `{ until }`, `{ tool }`, `{ runners }` and `{ detail }` for the others; it is optional, and the earlier fields stay. `RUN_WAIT_REASONS` adds `secretsNotAllowed`.
  - The agents plugin's client words waits: `formatRunWait(t, wait)` and `runWaitBlocks(wait)` from `@nocobase/app-plugin-agents/client/runs`, with texts in the plugin's namespace (`runWait.reasons.<reason>`, English and Chinese) and the page's `t`, so they follow a language switch. An application uses it as it is, rewords any reason in its locale file's `overrides` for that namespace (a reason this version does not know included), or formats waits itself; a reason with no text reads as "Queued (<reason>)".
  - The `agent-queue` Registry item no longer knows any wait reason: `AgentQueueWait.reason` is a string, the `AgentQueueWaitReason` type and `labels.queue.reasons` are removed, `waitText` and `isBlockingWait` become `waitView`, and the new `formatWait` prop words a wait (`{ text, detail?, blocking? }`), showing the reason code without it. Applications with a copy of the item, Studio included, sync it once and pass `formatWait`, such as `formatRunWait` with `runWaitBlocks`; a reason added later then needs no change to the copy.
  - The projects plugin's intake progress no longer words wait reasons itself: `IntakeAiProgress` gains an optional `waitParams`, and the application gives the words through the new `IntakeWaitFormatContext` (from `@nocobase/app-plugin-projects/client/kit`), such as the agents plugin's `formatRunWait`; without it a queued request reads as waiting, naming the reason. Its own texts per reason are removed.
  - Applications should forward the new `run_secrets_not_allowed` notice (to the run's actor and owner, naming the variables) and its `notice.cleared`, sent once a runner takes the run. Repository access providers that mint credentials in `prepare` may implement `discard(run, prepared)`, called when a claim is skipped or rolled back.
  - New `eligibility` service (`runnersFor`, `canClaim`, `mayQueue`, `teamOnly`): whether a runner would take an agent's work done as a person, by the claim's rules including team-only variables, for callers deciding before a run exists. `availability` accepts the person (`actorUserId`) and uses it, and `GET /api/agents/available` now answers `online` for the caller: an agent whose only online runners would not take the caller's work reads as offline. Enqueue itself never refuses for this; such work waits.
  - The added data fields remain optional for consumers constructing their own objects: `RunWait.variables` and `RunWait.params` may be omitted, and `Variable.teamRunnersOnly` may be omitted (treated as false). The API still supplies the mark when listing stored variables.

- 0fd2538: Answer conversations with an online agent when a runner agent cannot run for the person. The team's chat settings gain `onlineFallbackAgentId`, an online agent set on the agents page or with `conversation settings update --online-fallback-agent`. A conversation started with a runner agent that no runner may run for its owner now, such as one whose only online runner is someone else's personal runner, starts on that online agent as if switched, and the owner may switch back; `chatAgents` reports it per agent as `fallbackAgentId`. `POST …/fallback` may now switch a runner conversation to the online fallback agent, and a conversation's `mode` follows the agent it answers with. Without an online fallback agent set, runner conversations do not switch automatically.

  Runner availability uses the same claim eligibility as execution, including required features and variables restricted to team runners. Existing runner conversations also switch on the next message when no eligible runner remains, transferring unanswered queued messages to the online agent. Manual switching skips an unavailable system default, and switching back is offered only when the original agent can answer again.

  The configured online fallback is available for automatic and manual switching only while an enabled model service offers its default answering model. If that model becomes unavailable, new and existing conversations retain the original runner agent and record a system notice explaining why the online fallback cannot answer.

  Repeated messages during the same fallback failure keep a single explanatory notice. A changed failure reason or a failure after availability recovers records a new notice.

  Consumer behavior changes: a conversation's `mode` now follows its current agent when switching or restoring, rather than remaining fixed for its lifetime. Switching between runner and online agents clears the selected model. Clients should read the returned conversation's `mode` after each switch.

### Patch Changes

- 41cc0b8: Only a runner's owner may change it. A manager of runners (`agents.runners` manage) can no longer rename someone else's runner, change its slots, coding tools or job setting, or share a personal runner with the team, which would have sent everyone's work to another person's machine with their tools' sign-ins and credentials; `PATCH /api/agents/runners/:runnerId` answers `403` instead. A runner whose owner can no longer act (none recorded, or an account the application reports disabled or deleted) is changed by managers of runners, so it is not left unchangeable. Managers keep revoking any runner as an emergency measure, and deleting it once revoked: revoking someone else's runner now tells its owner through a `runner_revoked` notice and is recorded in the application's `security` log. Runner summaries gain `canRevoke`, and `canManage` and `canChangeTrust` now mean the caller may change the runner; the Runtimes page shows someone else's runner read only, with revoke or delete as the only menu items.
- Updated dependencies [487921c]
- Updated dependencies [a6758ec]
  - @nocobase/app-server@2.0.0-beta.2
  - @nocobase/app-cli@1.0.0-beta.15
  - @nocobase/app-cli-client@0.1.0-beta.1
  - @nocobase/app-plugin-file@1.0.0-beta.21
  - @nocobase/markdown-mermaid@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.2
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1
  - @nocobase/app-plugin-authorization@1.0.0-beta.25

## 0.1.0-beta.1

### Minor Changes

- 476f988: A call to an OpenCode base URL (Zen or Go) carries `x-opencode-session` automatically, as OpenCode Go requires: the same session id for every model call of a conversation and a new one for each call outside any, so no service setting is needed. Every request to a provider names the plugin first in its user agent (`nocobase-agents/<version>`). The service form says which provider type serves which of OpenCode's model families.
- b8df35c: Limit a runner's concurrent runs per coding tool, beside its total slots, so a machine with Claude Code and Codex can run, say, at most two Claude runs and one Codex run at once.

  - `@nocobase/agent-protocol`: optional `toolSlots` on registration, `load.tools` on the heartbeat and `tools` on the claim (`ToolSlots`, `ToolLoad`). They are additions within protocol 7: a side that does not know them ignores them.
  - `@nocobase/agent-runner`: `register --slots` and `start --slots` take a total, limits per tool, or both (`3,claude=2,codex=1`). The limits hold across every application the machine serves; each claim says how many runs of each limited tool the runner can still take, and the heartbeat reports them.
  - `@nocobase/app-plugin-agents`: runners and registration tokens keep `toolSlots`, set on registration or on the runtime's settings and in the "Add runtime" dialog. A claim takes a run only when both the runner's total and the run's tool have room, using the agent's next tool while its first is full and passing over a run none of whose tools has room. A queued run waiting on a full tool reads `toolSlotsFull` rather than `runnersBusy`, and the runtimes page shows the runs by tool against each limit. The migration `202610080001_ag_add_runner_tool_slots` adds the columns. A runtime's settings list its coding tools in one table (on or off, sign-in, limit, runs now), and a tool's switch is now saved with "Save" together with the rest of the form instead of at once. The "Add runtime" dialog keeps the limits per tool under "Advanced" for the checked tools, and its button reads "Generate install command". A limit above the max concurrent runs is pointed out, since the total bounds it.
  - `@nocobase/app-plugin-projects`: words the `toolSlotsFull` wait reason.

  Every field this adds to the shared types is optional, so code that builds these objects itself needs no change: `Runner.toolSlots` and `Runner.toolLoad`, `RunnerSummary.activeByTool`, `RegistrationToken.toolSlots`, and `HeldItems.byTool` of `Slots`. The server always fills them in. A missing field reads as no limit per tool and nothing known about its use, and the runtimes page then shows no use per tool. `RUN_WAIT_REASONS` gains `toolSlotsFull`, so a `Record` keyed by every `RunWaitReason` needs an entry for it.

  Applications using a copied UI Library `agent-queue` block must merge the `toolSlotsFull` reason and wording changes from `ui-library/registry/agents/agent-queue` into their copy. This PR updates the registry source, including an optional label with an English fallback, but a plugin upgrade does not update installed source. Add `queue.reasons.toolSlotsFull` to the application's translations to show the new reason in its locale.

### Patch Changes

- 220700e: Size the Y axis of the usage page's daily trend chart to its tick labels, so cost amounts with a currency prefix are no longer clipped at the left edge.
- Updated dependencies [bb8484b]
- Updated dependencies [dc91aab]
- Updated dependencies [b8df35c]
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.2
  - @nocobase/app-plugin-file@1.0.0-beta.20
  - @nocobase/agent-protocol@0.1.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.14
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/markdown-mermaid@0.1.0-beta.0
  - @nocobase/service-provider@0.0.2-beta.1
  - @nocobase/app-plugin-authorization@1.0.0-beta.25

## 0.1.0-beta.0

### Minor Changes

- 68d4feb: Add `@nocobase/app-plugin-agents`: agents for NocoBase applications. Work agents drive a coding tool (Claude Code, Codex, OpenCode or Pi) on the runners people connect, which the plugin registers, hands runs to through a long-poll claim with slots, leases and a sweeper, and serves the runner and the application's CLI to as tarballs with a one-line install script. Online agents call a model of the model services the plugin keeps (OpenAI, Anthropic, Google, DeepSeek and other providers through the AI SDK) and run on the server with a sandboxed shell, their skills and the application's CLI. Both share runs, people's conversations with agents (with attachments and page context), transcripts, skills and variables, business-action permissions bounded by the person who woke the agent, consultations between online agents, usage and cost reports, and an embedding, rerank and text gateway for the application's own model calls. The application assembles it through extension points (subjects, scopes, business actions, presets, the action gate, conversation sources) and its CLI commands come from its own routes through `cliRoute()`. The package ships the `nocobase-app-plugin-agents` Skill.

### Patch Changes

- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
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
- Updated dependencies [be0fbbd]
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
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [e538d12]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [6162033]
- Updated dependencies [37c8d20]
  - @nocobase/agent-protocol@0.1.0-beta.0
  - @nocobase/app-cli-client@0.1.0-beta.0
  - @nocobase/markdown-mermaid@0.1.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.14
  - @nocobase/app-client@2.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/app-plugin-file@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 0.0.1

Initial version.
