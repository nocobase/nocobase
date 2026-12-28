# @nocobase/app-plugin-demo-mode

## 3.0.0-beta.7

### Patch Changes

- 0760761: The passphrase form that resets the demo data uses the standard fields and says under the field when the passphrase is missing.
- Updated dependencies [8622a56]
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [4b3b8b2]
- Updated dependencies [832550a]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-plugin-agents@3.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6

## 3.0.0-beta.6

### Minor Changes

- 6fec74f: Allow demo visitors with the deployment passphrase to reset demo data and automatically sign visitors in on guest pages.

### Patch Changes

- 3aa7d9f: Keep daily demo resets running after application restarts and allow a schedule executor opened for cleanup to start consuming jobs on a later setup call.
- 65b6632: Hide Sign out in the account menu for visitors Demo Mode signed in automatically; people who signed in themselves keep it. Plugins can hide account menu entries for some viewers with `HideUserMenuItems`.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- Updated dependencies [e9fb740]
- Updated dependencies [53ea727]
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [3aa7d9f]
- Updated dependencies [65b6632]
- Updated dependencies [6ee5d95]
- Updated dependencies [e1c7a62]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [fc4c63a]
- Updated dependencies [e22982f]
- Updated dependencies [e9fb740]
- Updated dependencies [9932395]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-agents@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/jobs@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5

## 3.0.0-beta.5

### Patch Changes

- d0736e3: Share the session and read checks behind configuration and data routes and compute their management flag in one place. Preserve each resource’s denial behavior, explicit route registration and public route kit exports.
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [331eecc]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [7560ea9]
- Updated dependencies [4e47726]
- Updated dependencies [d57dab2]
- Updated dependencies [71dbb67]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [b2b91d4]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [5c53559]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-agents@3.0.0-beta.5
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-plugin-users@3.0.0-beta.5
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.4

### Patch Changes

- 062ab88: Show fixed names for the twelve supported languages in language menus, so Simplified and Traditional Chinese read 简体中文 and 繁體中文 instead of naming a region, and name them by script in notification template previews. Add `getLocaleDisplayName` to `@nocobase/i18n` for naming a language in the interface language.
- 6133368: Give the header more room on a phone. In the application template, the inbox and More buttons lose their border and ground until opened, their count sits on the icon, the account avatar is smaller and the page path keeps a gap to the buttons. The Demo Mode button shows a short text, such as “Demo”, below 640px and keeps its full accessible name. Wider screens are unchanged.
- 80657a5: Prevent quick sign-in visitors from importing, clearing or resetting demo data or changing demo settings. Administrators with existing browser sessions must sign in again with a password.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [021b633]
- Updated dependencies [f8fb399]
- Updated dependencies [5c95324]
- Updated dependencies [e075c27]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [e1b1e1c]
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
  - @nocobase/app-plugin-authorization@3.0.0-beta.4
  - @nocobase/app-plugin-users@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.4
  - @nocobase/jobs@3.0.0-beta.4
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3

## 3.0.0-beta.3

### Minor Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- eac8722: Use the selected language for form errors, stop resizing on unmount, and standardize demo and mail errors and notification logs.
- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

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
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [eac8722]
- Updated dependencies [eac8722]
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [cd4302f]
- Updated dependencies [eac8722]
- Updated dependencies [e3fd0f2]
- Updated dependencies [fc6a48b]
- Updated dependencies [89c33e2]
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
- Updated dependencies [3872359]
- Updated dependencies [d37eb89]
- Updated dependencies [98e3163]
  - @nocobase/app-plugin-agents@3.0.0-beta.3
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/app-plugin-users@3.0.0-beta.3
  - @nocobase/jobs@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Patch Changes

- bae9564: Show built-in maintenance schedules as read-only tasks, keep API key maintenance running without the Scheduler plugin, and enable run history settings in the default template.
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
- Updated dependencies [bae9564]
- Updated dependencies [3dac135]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-plugin-agents@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/jobs@3.0.0-beta.2
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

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
- Updated dependencies [5879c10]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [9c18e9b]
- Updated dependencies [ec289b2]
- Updated dependencies [d6bb34f]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [6afc09a]
- Updated dependencies [7ba8ff4]
- Updated dependencies [5846d2e]
- Updated dependencies [ebf826a]
- Updated dependencies [4efe5cb]
- Updated dependencies [a9d710d]
- Updated dependencies [a1191ca]
- Updated dependencies [eb81b81]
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
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-authorization@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-plugin-users@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/app-cli@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/jobs@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.2.0-beta.20

### Patch Changes

- 9fcbd08: Allow applications to mount Demo Mode settings without a fixed page ID.
- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- Updated dependencies [8bc0034]
- Updated dependencies [1a619b3]
- Updated dependencies [c259b27]
- Updated dependencies [635e4c7]
- Updated dependencies [d493a9d]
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
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [e613ce1]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [87aa522]
- Updated dependencies [78ef556]
- Updated dependencies [87ac490]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
- Updated dependencies [e2c9409]
- Updated dependencies [c86221c]
- Updated dependencies [5e0c017]
- Updated dependencies [c86221c]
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
  - @nocobase/app-plugin-agents@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-cli@1.0.0-beta.49
  - @nocobase/app-plugin-users@2.0.0-beta.30
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 0.2.0-beta.19

### Patch Changes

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
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.46

## 0.2.0-beta.18

### Patch Changes

- f4e2488: Publish source and support ejecting pages and API routes from the database explorer, demo mode, file, foundation, i18n, notification, in-app notification, web push, scheduler, table views and verification plugins. The eject command also accepts hyphenated client route names.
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
  - @nocobase/app-plugin-agents@2.0.0-beta.28
  - @nocobase/app-plugin-users@2.0.0-beta.28
  - @nocobase/app-cli@1.0.0-beta.47
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/jobs@1.0.0-beta.9
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 0.2.0-beta.17

### Patch Changes

- e564cf0: Speed up application builds and type checks with native TypeScript and incremental checking. Keep the TypeScript 6 compiler API available and avoid loading server-only types through browser-facing demo, authentication, and file contracts.
- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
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
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-plugin-users@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/service-provider@0.0.2-beta.2

## 0.2.0-beta.16

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [24d0cad]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-users@2.0.0-beta.24
  - @nocobase/app-plugin-agents@2.0.0-beta.22
  - @nocobase/app-plugin-authorization@1.0.0-beta.42
  - @nocobase/app-cli@1.0.0-beta.41

## 0.2.0-beta.15

### Patch Changes

- 8e7f898: Complete the Agent and inbox translations and allow Demo Mode to start when hosted model services are disabled.
- Updated dependencies [300f760]
- Updated dependencies [29c62bd]
- Updated dependencies [28a7606]
- Updated dependencies [8e7f898]
- Updated dependencies [f3ae984]
- Updated dependencies [8ff2df3]
- Updated dependencies [28a7606]
  - @nocobase/app-client@4.0.0-beta.13
  - @nocobase/app-plugin-agents@2.0.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/app-cli@1.0.0-beta.39
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-users@2.0.0-beta.22

## 0.2.0-beta.14

### Patch Changes

- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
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
- Updated dependencies [a9b9146]
- Updated dependencies [1048669]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
  - @nocobase/app-plugin-agents@2.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-users@2.0.0-beta.22
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/jobs@1.0.0-beta.7
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-cli@1.0.0-beta.38
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 0.2.0-beta.13

### Patch Changes

- 761fb01: Preserve API request IDs when reporting failed account, push and demo operations through the application toaster.
- Updated dependencies [761fb01]
- Updated dependencies [4967900]
- Updated dependencies [761fb01]
  - @nocobase/app-plugin-users@2.0.0-beta.21
  - @nocobase/app-plugin-agents@2.0.0-beta.16
  - @nocobase/app-client@4.0.0-beta.11
  - @nocobase/app-cli@1.0.0-beta.36
  - @nocobase/app-plugin-authentication@2.0.0-beta.23

## 0.2.0-beta.12

### Patch Changes

- 0d2ce49: Fix a blank application caused by Demo Mode matching routes nested in same-path groups, such as the default template's System settings categories, and skip that matching while Demo Mode is off.
- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [c74760f]
- Updated dependencies [74f1bf8]
- Updated dependencies [1952789]
- Updated dependencies [7884308]
- Updated dependencies [a6b6b7c]
- Updated dependencies [fcd59ee]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-users@2.0.0-beta.20
  - @nocobase/app-plugin-agents@2.0.0-beta.12
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38
  - @nocobase/app-cli@1.0.0-beta.34

## 0.2.0-beta.11

### Patch Changes

- efa464a: Keep a demo visitor's language choice in their own browser session instead of the shared demo account. Demo Mode now isolates the `i18n.locale` preference that the language switcher saves, replacing the unused `locale` key, and Users shares that key between its client and server.
- Updated dependencies [ff549a1]
- Updated dependencies [ff549a1]
- Updated dependencies [7d9c0a4]
- Updated dependencies [d88875e]
- Updated dependencies [efa464a]
- Updated dependencies [57912f1]
- Updated dependencies [57912f1]
- Updated dependencies [7e97024]
- Updated dependencies [57912f1]
- Updated dependencies [e1f584e]
  - @nocobase/app-plugin-agents@2.0.0-beta.11
  - @nocobase/app-server@5.0.0-beta.4
  - @nocobase/app-plugin-users@2.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.10
  - @nocobase/db@1.0.0-beta.28
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-cli@1.0.0-beta.33

## 0.2.0-beta.10

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- Updated dependencies [f37a169]
- Updated dependencies [bf9857b]
- Updated dependencies [8c9cdae]
- Updated dependencies [7508a76]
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
  - @nocobase/app-plugin-agents@2.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/app-plugin-authorization@1.0.0-beta.37
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/jobs@1.0.0-beta.6
  - @nocobase/app-plugin-users@2.0.0-beta.17
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 0.2.0-beta.9

### Patch Changes

- b3b3252: Automatically sign anonymous demo visitors in when opening protected deep links, retaining existing accounts and the complete destination URL.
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
  - @nocobase/app-plugin-users@2.0.0-beta.15
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1
  - @nocobase/app-cli@1.0.0-beta.32

## 0.2.0-beta.8

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- Updated dependencies [6cc8acf]
- Updated dependencies [1f0b3ba]
- Updated dependencies [4411984]
- Updated dependencies [9933a9a]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/app-plugin-agents@2.0.0-beta.3
  - @nocobase/app-plugin-users@2.0.0-beta.14
  - @nocobase/app-plugin-authentication@2.0.0-beta.18
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.32
  - @nocobase/app-plugin-authorization@1.0.0-beta.35

## 0.2.0-beta.7

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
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
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.34
  - @nocobase/app-plugin-agents@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-cli@1.0.0-beta.31
  - @nocobase/app-plugin-users@2.0.0-beta.12

## 0.2.0-beta.6

### Patch Changes

- 182d2d2: Reuse demo clock formatters and bound tracking writes and status reads, log cleanup failure diagnostics, and retry settled daily reset failures with durable claims, including retries after local midnight, while closing unacknowledged attempts only when their reset completed and pausing for manual recovery of an interrupted data operation until it has not moved for an hour, when the schedule takes it over.
- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

- 82f9c1d: BREAKING: Agents 2 removes legacy vector collections, their SQLite/pgvector stores, workers and public types. Migrate consumers before upgrading; active `agents.vectors` settings now fail startup, while `{ store: false }` remains an inert compatibility setting for the 2.x line. Model services, Embedding, usage recording and Knowledge's independent indexing remain available. Historical migrations and existing data are retained. See `@nocobase/app-plugin-agents/docs/vectors-migration.md` for API/configuration migration, backups and rollback. Republish direct consumers against the new Agents major version.
- Updated dependencies [b6934ad]
- Updated dependencies [c571810]
- Updated dependencies [b2c0dfd]
- Updated dependencies [311f6e1]
- Updated dependencies [d3f0c92]
- Updated dependencies [57ecc34]
- Updated dependencies [4c89e3c]
- Updated dependencies [a0b4568]
- Updated dependencies [483ac67]
- Updated dependencies [12b1f64]
- Updated dependencies [b6934ad]
- Updated dependencies [5ce4a7c]
- Updated dependencies [b6934ad]
- Updated dependencies [b2eed36]
- Updated dependencies [82f9c1d]
- Updated dependencies [8f3e54d]
- Updated dependencies [171f7fb]
- Updated dependencies [91b7602]
- Updated dependencies [eff2cb2]
  - @nocobase/app-plugin-authentication@2.0.0-beta.16
  - @nocobase/app-plugin-agents@2.0.0-beta.0
  - @nocobase/app-client@4.0.0-beta.5
  - @nocobase/jobs@1.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24
  - @nocobase/app-cli@1.0.0-beta.30

## 0.2.0-beta.5

### Minor Changes

- 4721806: Export shared server and client Demo Mode checks and a configurable request guard that refuses external effects before route handlers, with localized errors and explicit method/path exceptions.

### Patch Changes

- f037f2d: Make the demo writable collections environment variable optional in generated deployment manifests.
- 4721806: Show localized permission set names for demo sign-in accounts without dataset role labels, including existing administrators.
- 4721806: Prevent encoded line terminators from bypassing demo request guards and translate account role titles in the browser so language changes take effect without additional requests.

  Reduce repeated permission queries during automatic demo sign-in and keep entry independent of dataset role labels.

- 4721806: Display the daily reset time, language, and timezone in one row on wider screens.
- Updated dependencies [f9ada4a]
  - @nocobase/app-plugin-agents@1.0.0-beta.29

## 0.2.0-beta.4

### Patch Changes

- 4ccf1c8: Keep language, theme mode and color preset choices made through the Users preference API independent per demo visitor session and application, including when sharing or switching accounts. Return site defaults for new visitors while preserving the existing API protections and ordinary account preferences.
- Updated dependencies [07b14c0]
- Updated dependencies [451bf75]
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
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [cc0b521]
  - @nocobase/app-cli@1.0.0-beta.30
  - @nocobase/app-client@4.0.0-beta.4
  - @nocobase/app-plugin-agents@1.0.0-beta.28
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/app-plugin-users@2.0.0-beta.11
  - @nocobase/app-plugin-authorization@1.0.0-beta.33
  - @nocobase/db@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.15

## 0.2.0-beta.3

### Patch Changes

- df09e63: Ship plugin development guidance with the App's installed Skills, reserve its existing name for @nocobase/app-skills, and guide upgrades through verifying the project replacement before retiring old global installations. Update application and plugin entry points to use the version-matched project Skill.

  Synchronize project Skills as real copies, exclude dependencies installed inside executable examples, and preserve the targets of older project links during migration.

- Updated dependencies [82aa791]
- Updated dependencies [df09e63]
  - @nocobase/app-cli@1.0.0-beta.29

## 0.2.0-beta.2

### Patch Changes

- 14e042c: Automatically use secure, partitioned authentication cookies for HTTPS demo deployments so visitors can stay signed in inside a cross-site iframe. Preserve explicit deployment overrides and the existing cookie policy for HTTP development and non-demo applications.

## 0.2.0-beta.1

### Patch Changes

- f5b51a4: Restore the compact Demo Mode header menu with smaller text, tighter spacing, a narrower dropdown and the application's primary color. Keep account preloading, pending and retry states, keyboard access, and location-preserving switching unchanged.
- Updated dependencies [d78f586]
  - @nocobase/app-plugin-agents@1.0.0-beta.26

## 0.2.0-beta.0

### Minor Changes

- 97d20de: Replace floating and avatar-menu account switching with a standalone DemoModeMenu for application headers. The dropdown combines the demo environment notice, account names and roles, and the current-account check, with preloading and retryable account switching. Applications must mount the new client/menu component in their header and remove the former DemoAccountMenu, accountSwitcher and showFloatingAccountSwitcher integration.

  Replace calls to the former demoModeReactProviders factory with the static reactProviders export from client/react-providers.

  Ensure account switching reloads the document even when the destination differs only by its hash, so the previous account's client state is discarded while preserving the requested location.

### Patch Changes

- 4001a6e: Make the demo settings page read-only by removing data generation, clear, reset and dataset language controls while retaining status, progress, scheduled reset details and account entry links.

  Remove unused settings controls, mutation error messages and obsolete presentation guidance.

- e525be3: Expire matching legacy unpartitioned authentication cookies when Demo Mode issues partitioned sign-in cookies, preserving custom cookie names and scopes and cross-site iframe sessions. Verify the new session before reloading the demo home page so rejected cookies cannot cause an automatic sign-in reload loop.
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [2e5823a]
- Updated dependencies [671e1b3]
- Updated dependencies [e5d61bd]
- Updated dependencies [7fbcda4]
- Updated dependencies [7fbcda4]
  - @nocobase/app-plugin-agents@1.0.0-beta.25

## 0.2.0-beta

## 0.1.0-beta.3

### Minor Changes

- 756f3df: Offer every enabled person account through Demo Mode quick sign-in and automatically sign anonymous home-page visitors in as an existing Super Admin. Preserve existing sessions, account passwords and permissions. Add trusted server session creation to Authentication so Demo Mode no longer depends on dataset ownership or known passwords. Preload and share the account list so the account submenu opens immediately on hover, including when the floating entry is hidden.
- 756f3df: Make daily reset deployment-managed and always enabled in Demo Mode. Configure its hour, minute, time zone and dataset language with NOCOBASE_DEMO_RESET_HOUR, NOCOBASE_DEMO_RESET_MINUTE, NOCOBASE_DEMO_RESET_TIMEZONE and NOCOBASE_DEMO_RESET_LANGUAGE (defaults: 03:00 UTC, en-US), then restart the application. Display the resolved schedule and next run as read-only information without save controls or an enable switch. Ignore previously saved schedules and remove schedule writes from the configuration API and service.

### Patch Changes

- 9aaf46e: Publish the Demo Mode enabled flag and provide a shared route helper so applications omit demo management menus and routes outside demo deployments.
- Updated dependencies [756f3df]
- Updated dependencies [6380861]
  - @nocobase/app-plugin-authentication@2.0.0-beta.14
  - @nocobase/app-plugin-agents@1.0.0-beta.24

## 0.1.0-beta.2

### Patch Changes

- f92d471: Preserve the executing administrator's account and existing permissions during demo business-data cleanup, including failed resets. Reuse retained identities on regeneration, continue cleaning ordinary demo accounts, and persist the operation's actor for scheduled retries.
- 3dc3f77: Show the demo administration page as a single page instead of two tabs: the demo data, daily reset and demo accounts cards now appear together. The `TabsList` and `TabsTrigger` component slots and the `activeTabLabel` header prop are removed, and a `?tab=` query parameter is ignored.
- 58531da: Require HTTP-compatible UUID and clipboard helpers in browser source while preserving Node APIs. Use the shared helpers for mail composition, demo links, example records, template copy actions and workflow request identifiers.
- Updated dependencies [58531da]
- Updated dependencies [7f36872]
  - @nocobase/app-client@4.0.0-beta.3
  - @nocobase/app-plugin-agents@1.0.0-beta.23
  - @nocobase/jobs@0.1.0-beta.4
  - @nocobase/app-cli@1.0.0-beta.27
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/db@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-plugin-authorization@1.0.0-beta.31
  - @nocobase/app-plugin-users@2.0.0-beta.9

## 0.1.0-beta.1

### Patch Changes

- ef9ae6f: Simplify the demo settings page to Overview and Daily reset by removing visitor write, simulation and AI controls. Remove the obsolete chatTools option and DemoChatTool type, and restrict label kinds to count. Preserve existing write policies and their configuration APIs. Enable registered simulation adapters and integrated demo chat by default, deriving tool behavior from application-provided mocks or explicit local reads while preserving saved overrides. Keep application integration optional and leave ordinary Agent model selection unchanged.
- Updated dependencies [d490379]
- Updated dependencies [d490379]
- Updated dependencies [d490379]
- Updated dependencies [d490379]
- Updated dependencies [d490379]
- Updated dependencies [d490379]
- Updated dependencies [4c98f67]
- Updated dependencies [01e03b7]
  - @nocobase/app-plugin-agents@1.0.0-beta.22

## 0.1.0-beta.0

### Minor Changes

- 9c20e2d: Add Demo Mode for isolated demonstration deployments, enabled by the boolean `NOCOBASE_DEMO_MODE` environment variable or `demoMode.enabled` configuration and disabled by default, with application-owned repeatable datasets, full business cleanup, reusable visitor accounts, application-scoped quick sign-in redirects, progress reporting and daily scheduled resets. Track applied credentials across restarts so reset preserves unchanged sessions and applies password changes.

  Provide request-scoped write protection with logical-collection exceptions while preserving business authorization. Expose permission-gated data management, revision-safe policy APIs, CLI commands and composable settings components.

  Support optional official Agents integration with a persistent simulated model, application-owned Agent simulations and explicitly authorized online conversation policies. Preserve existing global defaults and disable the owned model when Demo Mode is disabled. Document raw OpenAI JSON and streaming response contracts. Non-AI applications can use demo data without installing Agents. Publish structural service contracts and browser-safe shared types.

  Publish a task-focused integration Skill with capability prerequisites, an executable non-AI example, settings-based management authorization and application-owned datasets and cleanup. Distinguish ordinary sample data from dedicated demo deployments, use automatic daily reset defaults and keep customization and simulation guidance conditional on the requested demo.

### Patch Changes

- Updated dependencies [39fa974]
- Updated dependencies [005418a]
- Updated dependencies [dfc9be3]
  - @nocobase/app-plugin-agents@1.0.0-beta.21

## 0.0.1

- Introduce isolated demo deployments enabled by the boolean `NOCOBASE_DEMO_MODE` environment variable or `demoMode.enabled` configuration, disabled by default, with request-scoped write protection, logical-collection exceptions and application-owned repeatable data generation and cleanup.
- Provide reusable visitor accounts, quick sign-in with application-scoped redirects, permission-gated lifecycle APIs and CLI, reset progress, persisted operation leases and a daily reset on the application's jobs service, firing once a day at the configured local time and every night at 03:00 by default. Preserve sessions for unchanged accounts and apply changed passwords using persisted salted snapshots.
- Offer optional official Agents integration, a persistent simulated model, application-owned simulations and explicit online conversation policies. Preserve existing global model defaults and disable the owned model when Demo Mode is disabled. Document the gateway's raw OpenAI JSON and server-sent event responses.
- Publish structural service contracts, composable management components with collection write exceptions, demo accounts and standard localized error handling, and a task-focused integration Skill with settings-based management authorization, an executable non-AI example and application-owned business adaptation. Use automatic reset defaults and keep customization and simulation guidance conditional on the requested demo.
