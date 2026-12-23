# @nocobase/app-plugin-approvals

## 3.0.0-beta.2

### Minor Changes

- bab5b1a: Declare delivery modes and time limits for approval functions and check post-hook delivery requests.
- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- facfa90: Precompile approval hooks against registered application functions so Community deployments can run saved versions without shipping TypeScript. Rebuild historical approvals from the repository before activating them again.
- d37eb89: Show the titles of approver and initiator types other plugins register, such as department leaders, on the flow diagram, in the node list, in a step's details and in the basic information, instead of their internal keys.
- b9246ed: Label the version action **Use this version** in every language, describe it as enabling a version in the Skill and documentation, tell a person uploading from several tabs that another of their uploads is still being saved, and stop expired unbound attachments whose storage deletion failed from counting toward the 50-file upload limit while the hourly sweep retries them.
- df88f33: Let extensions add controls to the document page header, beside the more-actions menu, and read and write approval package archives through the server SPI.
- 00e3122: Polish Chinese and English interface copy and unify terminology across Approvals.
- 3872359: Call choosing a version "Use this version" everywhere, keep "Enable" for opening an approval to submissions, and show versions that already have submissions as "Used" instead of "Frozen". The related hints and errors that were still English in other languages are now translated.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- b03bc22: Remove hook authoring guidance from the Community approvals Skill and make its examples work without hooks.
- 3892ceb: A route group without a path of its own no longer matches its parent's address on its own, so a heading group in a page's sidebar no longer leaves the page blank. Routes can declare `defaultChild` to open one of their pages in place of their own address, replacing it so Back skips it; start-up rejects a target that is not a descendant page with a static path. Opening the approval center at `/approvals` now shows Waiting for me at `/approvals/pending` instead of an empty page.
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [35873b0]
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
- Updated dependencies [45c135f]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
- Updated dependencies [89c33e2]
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
- Updated dependencies [3872359]
- Updated dependencies [d37eb89]
- Updated dependencies [98e3163]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/app-plugin-users@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/lifecycle@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.3
  - @nocobase/dev-config@3.0.0-beta.2
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/app-plugin-file@3.0.0-beta.2
  - @nocobase/app-plugin-concurrency@3.0.0-beta.2
  - @nocobase/db-sqlite@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.1

### Minor Changes

- e702338: The approval center gets its own sidebar: Start an approval, Waiting for me, Started by me, Handled by me and Copied to me with their counts, and approval management at the foot for those who may open it. Each list shows its name with an approval filter that searches the approvals and a search by title or number in one row; Started by me adds All, In progress, Drafts and Finished tabs. A document opened from a list keeps that list selected and named in the breadcrumb, including when moving on to the next item. The center can be added to the main menu with its pending count, and extensions can reuse `ApprovalTaskBoxView`, `useTaskCounts` and the center's path helpers; `centerNavItems` is deprecated in favor of route contributions.
- 9f3a395: Create versioned approval forms, route requests to reviewers in sequence or in parallel, and track progress in the approval center. Reviewers receive notifications when a request needs their attention.

### Patch Changes

- d702819: Share approval engine state across lifecycle hooks, transitions, node progression, and path previews without changing approval behavior.
- 1df3fe7: Separate document operations, prechecks, and task actions from the approval engine entry points while preserving the existing API.
- 3f3af41: Move Terminate on the approval page into the header's More actions menu on desktops and into the bottom bar's More menu on phones, so approval managers no longer hit it by accident.
- 71ec8e5: Split approval document views into domain modules while preserving the public API and query behavior.
- 8702647: Extract shared approval view types and helpers while preserving the existing entry point.
- 1a35167: Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
- bc856b9: Reduce the deployment size of Approvals by shipping only the release builds of QuickJS.
- 9bbfa43: Separate approval engine types, extension contracts, title formatting, errors, and persistence without changing approval behavior.
- 26ddeb0: Split approval definition management into focused modules while preserving the designer extension points.
- a51c513: Assign explicit default main-menu `navigation.order` values (`Approvals`: 100, `Mailboxes`: 110, `Knowledge`: 120) so built-in collaboration workspaces appear in a consistent order below application business pages (`0`) and platform entry pages (`10`/`20`).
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
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.2
  - @nocobase/app-plugin-file@3.0.0-beta.1
  - @nocobase/lifecycle@3.0.0-beta.1

## 3.0.0-beta.0
