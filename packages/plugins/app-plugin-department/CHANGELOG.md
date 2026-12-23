# @nocobase/app-plugin-department

## 3.0.0-beta.1

### Patch Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

- 72bb190: Show a loading placeholder on the Departments & members and Job titles pages until they know whether any department or job title exists, so the list and its actions no longer flash before the empty state.
- 17fd11e: Size the department member list's columns by their content and keep the Head and Disabled badges on the name's line.
- c165c0f: Name the current department, person, Everyone or Assigned/Unassigned filter at the start of the Departments & members toolbar, replace the two empty sections of a search without matches with one message and a Clear search button that keeps the selection, pre-select the current department with a note in Add members, warn about becoming unassigned only when an edit removes every department, and reword the member, department head and job title hints.
- c02c9e3: Departments now uses the standard line tabs of the other System settings pages, keeps keyboard focus on the selected tab after switching with the keyboard, and keeps standard control heights and text size on phones, in both the default and the compact theme, instead of enlarged buttons, inputs, filters, pagers and tree rows; the department tree's expand buttons and the remove buttons on chosen departments and people are now at least 24 px in every theme. The frontend rules now say that narrow screens change the layout, not control sizes, and that module tabs use the standard line tabs.
- 41548f3: Show the job title search, the enabled/disabled status filter and each job title's department count on wide screens too, and offer Clear filters when a search or filter finds nothing, so a condition set at one window width stays visible and clearable at the other.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 16ec355: Polish several system settings pages. Authentication renames its sign-in preview to "Sign-in page contents", since it lists both shown and hidden entries. The system key search and the MCP module search show a magnifier and a button that clears the search in one click; clearing the MCP search keeps which modules are open. "Reset to default" on Appearance and the other configuration settings is a small button with a restore icon that reads as clickable without hovering. The page size menu on Departments & members and Job titles is the same menu as the Users list, still offering 10, 20 and 50.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- 94f1c88: Move `@nocobase/app-plugin-department` onto the NocoBase 3 version line, from `0.1.0-beta.0` to `3.0.0-beta.1`, like every other package. New plugins created with `@nocobase/create-plugin` start at `3.0.0-beta.0` instead of `0.0.1`.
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
- Updated dependencies [89c33e2]
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
- Updated dependencies [3872359]
- Updated dependencies [d37eb89]
- Updated dependencies [98e3163]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/app-plugin-users@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/app-plugin-concurrency@3.0.0-beta.2
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.0

### Minor Changes

- 29f5d2e: Enable the Community department directory by default in new applications, with department and member management, job titles, and a concise Edit action in the department tree.
- 662ed82: Rename positions to job titles throughout the department directory, before its first release. The tables are created as `departmentJobTitles` and `departmentAssignments.jobTitleId`, the HTTP routes are `/api/departments/job-titles` with `departmentListJobTitles`, `departmentCreateJobTitle`, `departmentUpdateJobTitle` and `departmentDeleteJobTitle`, and request and response fields, error reasons, route ids, page addresses, ejectable page keys and client and server exports use `jobTitle` names. A database created from an earlier development build of this plugin has to be recreated.

### Patch Changes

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
  - @nocobase/app-plugin-users@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 0.0.1

### Patch Changes

- Introduce the Community department directory, member management, and job titles in the open-source workspace.
