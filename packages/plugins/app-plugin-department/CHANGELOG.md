# @nocobase/app-plugin-department

## 3.0.0-beta.6

### Minor Changes

- da7db27: Offer a member list action that sets `availableWhenEmpty`, such as an import, beside Add department while the organization has no department.

### Patch Changes

- 019d249: Let plugins declare user scope types with `declareUserScope()` while registering their providers, so commands can check conditions without starting the application. Department declares its leader and member conditions this way.
- 253b6c6: Keep changes another server process saved to the department directory when the directory lock expires in a slow or paused process. The late save now rolls back completely and returns `LOCK_TIMEOUT` instead of overwriting them or leaving active assignments in deleted departments. The new `departmentDirectoryState` table is created on upgrade.
- 9b8f3a4: Reduce processing time when removing several departments in a single directory write.
- Updated dependencies [454b686]
- Updated dependencies [019d249]
- Updated dependencies [0e2d7ef]
  - @nocobase/app-plugin-authorization@3.0.0-beta.7
  - @nocobase/app-plugin-users@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.8

## 3.0.0-beta.5

### Minor Changes

- bf36d6f: Keep the search of Departments & members in the address and keep its results on screen after a choice, with the chosen department or person marked. A link with `?q=<name>&person=<userId>` fills the search box, selects exactly that person and points out their row; it replaces `?person=&personName=`. The person's name and its clear button above the list are gone: emptying the search box returns to the department shown before.

### Patch Changes

- 26a0ccc: On a phone, point out a located member only once the search results above the list have loaded, and scroll their card clear of the message at the bottom of the screen. Long search results no longer push the card out of sight.
- 832550a: Every settings list shows the same table heading as Users. The personal, system and member API key lists use the standard data table, become cards on phones, and mark expiring, expired and disabled keys with the standard status badges.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3

## 3.0.0-beta.4

### Minor Changes

- 8c686de: Allow extensions to validate and save multiple department removals, member transfers and job title changes together.
- d373ccf: Department members and job titles use the standard table: members sort by name, job titles by name, current holders or departments, and row actions are in a menu that says why a used job title cannot be deleted. The member and job title list APIs accept an optional `orderBy`.
- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

### Patch Changes

- 8c686de: A page that embeds the department pages can choose how Add members looks separately from Add department and Add job title, with `addMembersButton`.
- e9fb740: Add members asks before discarding a changed department, also before anyone is chosen, and Delete department stays open while it runs.
- 96fcf5b: Browser Back and Forward now ask before discarding unsaved changes in the job title, department, add members and member dialogs and drawers, as Cancel and the close button already do. While a save is running they stay on the form. On a phone, choosing Discard after Cancel or the close button now closes the form.
- 8c686de: Reduce the time it takes to save large department directory updates.
- 8c686de: Deleting a top-level department no longer shows an error before a department is chosen for its records. Names in the Members and Job titles lists are easier to tap on a phone. A page that embeds the department pages can word what deleting a department does.
- 8c686de: The Members and Job titles lists can return to their default order from the sort menus. A page that embeds them can have them read their source again in place, point out one row, and word the message after something was added. The parts of the list pages, the unsaved input question and `createDepartmentApi` are exported for pages of other plugins. The job title dialog keeps its values when the list behind it is read again, and the department tree takes less of a narrow page.
- 8c686de: Other plugins can now show the department pages over their own data or read-only, take over saving in the editors, add tabs to the Departments module, and keep drawers and dialogs to one region of the page. The member list API accepts `search` to filter by name or username.
- e9fb740: The department, member and job title forms stay open while they are being saved, also when closed with the close button.
- 8c686de: Keep Add job title at the right of the list toolbar and in the empty state instead of the page header.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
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
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.3

### Patch Changes

- 299fe15: Show the required asterisk after the label of every required field when editing a model price, changing the password or display name, editing a mail template or label, and adding a department, members or a job title.
- b2b91d4: Give the right-side drawers of system settings one width and title size, lay out a member's departments in two lines each, and align a scheduled run's timeline with the drawer's content.
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [331eecc]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [7560ea9]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-plugin-users@3.0.0-beta.5
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.2

### Patch Changes

- e075c27: Choose the leaders or members of the applicant's own department, or of one any number of levels above it, with a choice of what happens when nobody leads it. The people picker groups its menu, asks whom to preview for and shows how the people were found; flows spell out whom each step names, and an approval's activity shows how its people were found.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [5c95324]
- Updated dependencies [e075c27]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [4238cb0]
- Updated dependencies [41becc5]
- Updated dependencies [f04a12b]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.4
  - @nocobase/app-plugin-users@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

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
