# @nocobase/app-plugin-table-views

## 3.0.0-beta.4

### Patch Changes

- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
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

### Patch Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

- eac8722: Return complete list metadata and structured size errors, honor all granted fields and collection keys, protect rule submissions, and resume incomplete knowledge indexing.
- 7997237: Report saved and failed table settings in a toast, with Retry on a failure, remove the Done button from the settings drawer, group its footer buttons on the right and use the underlined tabs. Keep unsaved changes, late results and Retry with their own table when a page switches from one table to another.
- 37954cb: Keep a table settings change made at the moment the previous one finishes saving, instead of losing it when another setting is changed right after.
- 6c29ccc: Keep the Table settings button in place when switching between lists: settings already read are reused for the whole application, and while a list's settings are read for the first time the button shows disabled instead of disappearing. A change still being saved is kept when the list is opened again before the save finishes. Restore defaults waits for a change that is still being saved, so that change no longer comes back afterwards.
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
  - @nocobase/repository-input@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.1

### Patch Changes

- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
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
  - @nocobase/repository-input@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.4

### Patch Changes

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
  - @nocobase/repository-input@0.1.0-beta.4

## 0.1.0-beta.3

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

## 0.1.0-beta.2

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
- Updated dependencies [0709d4e]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.1.0-beta.1

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- e90ca5b: Keep newer table settings visible when an earlier automatic save finishes.
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
  - @nocobase/app-server@5.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.29

## 0.1.0-beta.0

### Minor Changes

- 1928595: Add `@nocobase/app-plugin-table-views`, personal table settings for server-paged lists. Each person can arrange a registered table's columns (order, visibility, display names, widths, frozen leading columns), sort, default conditions, row height and rows per page, and export the rows it shows as CSV; someone with the publish permission can make an arrangement everyone's default. The plugin stores at most one record per person and table and one everyone default per table, enforced by a unique index on every supported database, and two first saves at once become one record. `registerTableViewPermissions` lists "Use table settings" and "Set everyone's table default" in the permission workspace of an application without operations of its own, and `operationTableViewAccess` guards a table with permission checks. Applications that ran the earlier saved-views version of this plugin keep each person's settings in effect and each table's newest everyone default; the `202612030001_table_views_one_per_person` migration deletes shared views and every other saved view. The plugin does nothing until an application registers it.

### Patch Changes

- 1928595: Preinstall `@nocobase/app-plugin-table-views` (personal table settings) in the Default and Examples templates without registering it, so new and upgraded applications look and behave exactly as before: no `tableViews` table, no route, no permission and no request until `pnpm nocobase plugin register table-views`. The plugin's Skill arrives with it and says which lists to offer table settings for and how to turn them on. In Examples, the procurement list shows personal table settings, export and the Business › Table settings permissions once the plugin is registered, and its plain list until then. The `nocobase-app-development` Skill points list pages to the plugin, and the `nocobase-app-upgrade` Skill keeps the plugin unregistered during an upgrade and merges the `DataTable` extension props only when a table turns the settings on. The Default and Examples DataTable tests now compare the table without the extension props with its markup from before them.
- @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/repository-input@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-authorization@1.0.0-beta.44

## 0.0.1

### Patch Changes

- Add the initial plugin scaffold.
