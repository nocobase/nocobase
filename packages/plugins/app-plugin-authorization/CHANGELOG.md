# @nocobase/app-plugin-authorization

## 3.0.0-beta.7

### Patch Changes

- 454b686: Separate approval design, executable code, and publishing permissions for users and delegated credentials.
- Updated dependencies [0e2d7ef]
  - @nocobase/app-plugin-authentication@3.0.0-beta.8

## 3.0.0-beta.6

### Minor Changes

- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

- fe92a09: Simplify the role and API key permission editor with neutral risk tooltips, true select-all checkboxes, compact toolbar controls, and shorter action labels with hover descriptions across all 12 locales.

### Patch Changes

- 6ee5d95: Show the error of a required input inside an input group, such as the password on the sign-in page, below the input instead of inside it.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- bb5954b: Changing a password or display name and inviting users now ask before Cancel, the close button, Escape or a click outside drops what was typed. While a password or display name is being saved, its dialog stays open and the browser's Back button does not leave the page.

  A failed save now shows above the first field of the change password, display name, invite users, new role and model service dialogs and of the Appearance page, and what was typed stays. A wrong current password, a new password of the wrong length, two new passwords that differ and an Appearance value the server refuses are told under their own fields.

  The model service dialog marks its required fields, and deleting a role asks in an alert dialog that a click outside no longer closes.

- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
- Updated dependencies [0b6afc3]
- Updated dependencies [95224fb]
- Updated dependencies [820f016]
- Updated dependencies [65b6632]
- Updated dependencies [e1c7a62]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [fc6a48b]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.5

### Patch Changes

- 4e47726: Reuse directory search and ID resolution across inspector and permission set routes.
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/db@3.0.0-beta.4

## 3.0.0-beta.4

### Patch Changes

- 5c95324: Approval permissions are set in one place: the role editor lists them under System settings → Approvals only, and the review before saving counts each added permission and each high-risk one once. Permission check counts a settings permission several pages list once.

  A settings page that lists several resources and declares a default, such as Approvals with flows and items, no longer turns the default on when the role can already view one of them, and neither the role editor nor Permission check reports it as opening empty while any of them can be viewed.

  Approval management (`/settings/approvals`) now has its own page grant, `page:settings.approvals/access`. The migration `202612230001_approval_settings_page_access` gives it to every role that could open the page before, and moves grants stored under the former `approvalFlows` resource type to the current one, so the role editor shows them and can turn them off; API keys and agents receive no page. Both sides of the package export `SETTINGS_APPROVALS_PAGE_ID` and `SETTINGS_APPROVALS_PAGE` for an application's seed. The `approvalFlows.*` resources moved to the `settings` surface, so an agent that follows its person's business permissions no longer takes them: give such an agent the approval permissions it needs by name. A person who holds the page grant alone sees which permission is missing. An agent given `approvalFlows.documents/manage` and `approvalFlows.documents/view` can look people up through `GET /api/approvalFlows/people`. `@nocobase/app-plugin-approvals/server/route-kit` exports `communityRouteMetadata`, `OPERATION_ACTIONS` and `OPERATION_ALTERNATIVES` for extensions that change only some operations.

- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- 4238cb0: Keep an action's data scope as it is when View is narrowed and widened again in a role or API key, unless the action is set to Same as view, and list every action whose records actually change, with its scope before and after, in the review before a role is saved.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate the Roles & permissions, API keys and Notifications pages in full into all twelve languages, including the inbox, browser push and channel setup, and revise the Japanese, Korean and Russian wording. The dialog for rotating a personal key now says that its lifetime starts over and may be shorter, and the hint of the bulk permission buttons says that sensitive and app-managed operations are left as they are. Delivery errors and the reasons in Permission check are shown in the reader's language. The reason a stored grant no longer applies is translated too: the core adds `explainGrant` and a `problem` with a code and the names involved, next to the unchanged English text. So is the reason a stored write grant no longer applies, such as a field that cannot be written: `writePolicyProblems` in `@nocobase/db` returns the same kind of `problem` beside each `message`. The role editor's hint now says that permission changes take effect after saving, and the browser push summary no longer counts a paused device as one that is on. Reminders about idle and expiring API keys now arrive in the recipient's own language. The breadcrumbs of the data rule pages now match the names of their tabs. The plugin development Skill gains a translation guide with a glossary and tone rules for each language.

  Approvals and its task center are translated in full into all twelve languages too, now including Korean and Russian: every page, dialog, error and validation message, the default notification templates, and the sample shown in their preview. A shortened list of people now counts only those it leaves out: "A, B and 2 more" for four people, not "and 4 more". The summary fields of an approval flow name their type exactly as Form fields does, the preview of a notification template shows its sample words in the template's language, and filters and summary cards no longer cut off longer wording.

- 41becc5: Translate Agents, runtimes, model services, skills, usage, MCP access and the chat in full into all twelve languages, and rewrite the Japanese, Korean and Russian wording, which was partly literal or wrong. Known refusals, such as an agent that already exists or a model that is no longer available, are explained in the interface language instead of the server's English. The translation guide adds the terms for a coding tool, reasoning effort and quota. Filters, search hints and the usage selectors are as wide as their text needs, and the hint in Add agent says that the model service will be saved, not that it already was. When a model service cannot be reached or a model does not answer, the reason, such as a refused key, a timeout or a reply that could not be read, is given in the interface language too, and a refusal that has no translation yet shows a general message instead of English. Importing a skill tells an archive that unpacks to more than the size limit, or is itself over the upload limit, from one that cannot be read, and a damaged archive is refused instead of answering an internal error. The switch of a model service says enabled and disabled as the rest of the page does, and a column of per-tool limits has room for “no limit” in every language. The French hint of an empty required field in user and role forms now reads like the other hints.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [41becc5]
- Updated dependencies [f7210cd]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
- Updated dependencies [41becc5]
  - @nocobase/app-plugin-authentication@3.0.0-beta.4
  - @nocobase/app-server@5.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

## 3.0.0-beta.3

### Minor Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- eac8722: Use the selected language for form errors, stop resizing on unmount, and standardize demo and mail errors and notification logs.
- 05377a1: Show the Roles and permissions pages and the API keys pages in Japanese instead of English, and correct the Japanese names of business operations and record scopes.
- 904f991: Refuse API keys sent in a custom `apiKeyHeaders` header on routes that require a sign-in, keep a key's idle rule and reminders when the key is edited, refuse every API key on `GET /api/authorization/permissionSets/grantableOptions`, leave a session that was only read unchanged, keep a session started over a stale cookie or after a sign-out in the same request, and refuse an LDAP DN whose BER value is not followed by a separator.
- eac8722: Return complete list metadata and structured size errors, honor all granted fields and collection keys, protect rule submissions, and resume incomplete knowledge indexing.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 67e148d: Fix creating or saving a system API key after selecting every permission: the permission table no longer offers a system key actions limited to related records, and a newly selected action is saved with the data scope the table shows.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- Updated dependencies [9e91683]
- Updated dependencies [ae95a11]
- Updated dependencies [98e3163]
- Updated dependencies [9e91683]
- Updated dependencies [4ba202d]
- Updated dependencies [eac8722]
- Updated dependencies [ae95a11]
- Updated dependencies [e15894b]
- Updated dependencies [3900b4a]
- Updated dependencies [4ba202d]
- Updated dependencies [2bab457]
- Updated dependencies [ca3156c]
- Updated dependencies [23d57bf]
- Updated dependencies [3892ceb]
- Updated dependencies [ff6111f]
- Updated dependencies [c377b0f]
- Updated dependencies [16ec355]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Minor Changes

- 2ffe2ab: List System settings permissions in one flat table that follows the settings menu's order, showing the submenu or module above a page as a short path such as `AI › Providers`, searchable by it, and following an application's `systemSettingsMenu` through the new `settingsMenu` field of the page catalog. A submenu a plugin declares at the root with `kind: 'submenu'` is listed with its pages, and an agent's custom actions list System settings in the same order and under the same paths, placed by the new `useSettingsMenuSlots` hook from the settings menu and each action's new `pages` field in `GET /api/agents/actions`, so a member who may not grant a settings page still sees its actions under that page. Operations in every permission editor now wrap by their own width instead of a fixed four-column grid, risk and status tags no longer break inside, the Enter page column keeps its title on one line, and the role list gives the role name its own line.

### Patch Changes

- 4e41770: Let a host show a row of the API key permission table on request: `KeyPermissionEditor` takes `reveal` and `PermissionEditor` takes `revealObjects`, which open Business operations, clear the search or reset the filter only when it hides the row, and unfold its group, keeping what is set.
- 27f5398: Pickers for users, role members, data rule subjects, system key owners and the keys checked in Permission check now list 20 at a time and load more on request, and a new system key names its default owner instead of showing a user ID.
- Updated dependencies [5964de1]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- 870b3c5: Mark the "Shared with" and "Applies to" fields of sharing and restriction rules as required with a red asterisk, announce them to assistive technology as a required group, and show the "Business object" asterisk in the same red.
- 6afc09a: Permission check's low-level debug view now shows operations an unrestricted role or a whole-table grant reaches as every record and field instead of `conditional`, and a system key's own permission set is shown under its own heading instead of among the roles of the key's holder.
- 7ba8ff4: Fix the permission editor's checkboxes for a module or group: they show as fully checked once every operation they can turn on is on, including modules with only sensitive or high-risk operations, and a second click turns the group off again; high-risk operations still need their own confirmation. The risk warnings of Users now belong to Assign roles and Delete, so viewing users no longer shows the role-assignment warning and deleting users explains its own risk.
- 5846d2e: Make the permission editor easier to read: a message about an operation that stayed off stays visible at the top of the list while scrolling, group bars read as section labels above their modules, partly selected boxes show a dash, locked boxes are grey, and the System administrator and API key notes are clearer.
- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- a1191ca: Add members on a role now offers only the member types the role accepts. The built-in Member role, which can only be given to users, no longer offers departments and says that only users can be added. When the server refuses a member type, the dialog says the role cannot be given to that type instead of asking to check the input.
- eb81b81: Shorten and clarify the descriptions, hints and labels across System settings and Personal settings. Interface and appearance and Preferences now say what they set under their titles; the appearance defaults link to Preferences, the hidden System settings entry shows the application's own settings address, the key rules link to Roles and permissions only for people who may open it, and the Schedules note on Running links to the Runs tab.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- 3cb65d3: Hide and reject record scopes that require missing table fields and require at least one recipient when creating or updating a sharing rule.
- Updated dependencies [d1ce77c]
- Updated dependencies [dda452b]
- Updated dependencies [66f2678]
- Updated dependencies [dda452b]
- Updated dependencies [7643de5]
- Updated dependencies [af5da5b]
- Updated dependencies [5879c10]
- Updated dependencies [91c033b]
- Updated dependencies [85b372e]
- Updated dependencies [85b372e]
- Updated dependencies [94a6905]
- Updated dependencies [85b372e]
- Updated dependencies [ec289b2]
- Updated dependencies [ebf826a]
- Updated dependencies [94a6905]
- Updated dependencies [fbd0875]
- Updated dependencies [ebf826a]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.51

### Minor Changes

- e7729f6: Pass the request language to account removal hooks, export `idsScope` for record scopes that match a set of IDs, and document using the Organization plugin instead of a separate department table.

### Patch Changes

- e7729f6: Support membership filters in repository queries and access policies so large identifier sets can be matched without a separate equality check for every identifier.
- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 1.0.0-beta.50

### Patch Changes

- 584aa2c: Align Business operations in `PermissionEditor` with the same four-column responsive grid and two-column wide-action spanning used by System settings.

## 1.0.0-beta.49

### Minor Changes

- e55d1ca: Enforce Agent action permissions and human-only exclusions on `OnlineAgent` (Chat Agent) credentials, add `actionScope` (`caller_business` | `custom`) with a database migration and API support, add actions-only mode (`showScopes`), inline human-only person icon tooltips, and shared helper loaders to `@nocobase/app-plugin-authorization`, and upgrade Agent editing to a full two-tab child page (`Basic settings` and `Action permissions`) with a sticky save bar reusing the shared permission editor UI.

## 1.0.0-beta.48

### Patch Changes

- 85624f7: Show high-risk permission descriptions in the confirmation dialog and beside selected actions in the role editor.
- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20

## 1.0.0-beta.47

### Minor Changes

- b8bc80f: System and personal API key permissions now use the role editor's shell. System settings shows each module beside the actions it allows, without a page column, and page access and people-only actions are no longer listed as locked choices: they are left out and named in a folded note under the table. The quick settings bar (Read only, Clear and, for personal keys, templates and Everything I can do) is part of the key permission editor, so system keys offer it too; Read only and Clear set the whole key, extension tabs included, and drop grants no tab shows. Extension tabs such as Multi-portal set only the resources of the surfaces they declare, as in the role editor. The system key detail switches between Permissions and Activity with a segmented control, the two record pickers are one component, and Same as me states that it never includes page access or people-only actions and that reading the user directory needs a Custom key. In the role editor, a role administrator who is not a system administrator now sees the data rules in effect on each business object, and the wide default access warning, for the rule kinds they may view.
- 87aa522: Rebuild Permission check around the role editor. All permissions now shows what a member or API key may do in the role editor's own read-only tabs — Page access, Business operations, System settings and each extension tab such as Multi-portal — filled from the server's decisions, with the roles each row comes from; an API key has no Page access tab and people-only operations show as unavailable. An operation within a data scope lists, under the scope's registered title, its role scope, default access, sharing rules and restriction rules, while raw table conditions move to a folded low-level debug view. A Pages and operations summary flags pages that open empty and operations no page opens. Check one now also checks pages, groups its picker by the editor's tabs and says why a refusal happened. A new Configuration health tab, backed by `GET /api/authorization/inspector/health`, lists stored grants that no longer apply, resources no tab lists and pages named only by their path. Fixed: changing the subject, object or mode no longer reads everything again or keeps an old error, a rule list that fails to load shows an error with Retry instead of "No rule applies", every error on the page offers Retry, and an API key is no longer described as a user.
- 78ef556: Simplify the role and API key permission editors. Tabs, modules, groups and the save bar no longer show counts. Page access, Business operations and System settings share one collapsible group header, a segmented filter and a light notice with Undo. Page access groups pages into Menu pages and Other pages, keeps public pages checked and locked, and links each page to its operations. Business operations lists View beside the other operations of each module, with its data scope right after it, and groups modules only when the application names more than one group. System settings shows a module, an Enter page switch and its actions in an aligned grid ordered from View to high-risk ones. Permission IDs show under their titles, and every list switches between columns and a stacked layout by its own width.
- 5e0c017: Rebuild the role editor around page access and action access. A role now has a Permissions draft and a Members section that applies at once, New role opens that draft instead of creating an empty role, and the system administrator shows every permission on, read-only, extension tabs included; its permissions are split into Page access, Business operations and System settings, followed by extension tabs, each showing its icon and title with an unsaved marker, and offering filters, search and an optional view of permission IDs. Business operations and System settings are listed from what the server registers instead of an application selection: View is turned on with a page and turned off with what needs it, both with Undo; settings actions warn when their page is closed unless they work without it; capabilities without a settings page are listed last; data rules in effect are shown under each table; and grants that name removed actions can be cleaned up. Role administration becomes the `authorization.roles` resource opened by `pageAccess('settings.roles')`, is for people only and refuses API keys, keeps write-only grants such as assigning members working, and existing role grants are migrated, including roles only named like system keys. Extension tabs can declare an icon and owned surfaces, which decide the unified resources they read and save, receive lapsed grants and whether the role is unrestricted, report their high-risk actions for the review before saving, and reuse the editor's table. System settings lists one row per settings page, so Data rules no longer asks to open Roles, and opening a page turns on what its resources declare for it. Members are listed without loading every role, removals are confirmed, role operations confirm themselves, the role list keeps its search, loading, retry and empty states on phones, and the role dialog marks required fields and shows a taken key beside it. The application selection, `navigation.relatedSettings` and the template's leftover role editor copy are deprecated or removed.
- ff23220: Allow routes to accept alternative permissions, reserve page access for people, and share page and action checks between client and server. Apply an API key's selected record IDs only to their own collection. Keep database server sources out of browser type checks that use the shared authorization helpers.

### Patch Changes

- 718e9b2: A plugin that configures a single sign-on or social provider for its own use can now hide it with `signInMethodsToken`'s `hideProvider(providerId)`: the Authentication settings page and `GET /api/authentication/providers` leave it out, so it is not shown as a configured provider, does not turn the single sign-on row on and is not offered for linking in Account and security. The plugin adds its own row with `add()` to show its status.

  The Authentication settings page keeps Add a provider on the single sign-on and social rows once they are on, links to User management only for those who may read users and points to the row actions there, copies each configuration example with one click, translates its comments and notes every value an environment variable sets, and shows a spinner on Retry while the settings are read again. The single sign-on, two-factor and passkey guides lead their breadcrumb through Authentication, and stay available when the Authentication page is replaced or ejected; the single sign-on guide names social sign-in in its title and breadcrumb when it guides one, starts over when the address switches between the two, and translates the Feishu, DingTalk and WeCom presets and the comments of its configuration example. A method's database migration is shown as a translated note beside its code (`configNote` in `GET /api/authentication/settings`). The menu uses its own icon, the pages use the shared page container and header (`SettingsPage` stays exported for ejected pages), and every language now translates the whole plugin.

  Account and security only offers Change password once it knows the person has a password, empties the Change password dialog when it is cancelled, ignores a password change answered after the dialog was closed and sends no second change until the first is answered, shows a spinner, an error and a retry while devices, linked accounts or providers load or fail instead of listing every provider as not linked, and stops acting on a list whose refresh failed until it is read again, re-enables Link when linking returns no address, asks before unlinking an account and before signing out of all other devices, and explains `SESSION_NOT_FRESH`, `ACCOUNT_NOT_FOUND` and `APP_ACCESS_DENIED`. The authorization plugin binds the new `authenticationPermissionCheckToken`, through which these pages check permissions.

- 9fcbd08: Update the application, upgrade and plugin Skills to explain separate page and action grants, scoped repository access and verification of migrated permissions.
- 9432400: Allow personal and system API keys to read the user directory with an explicit sensitive permission. Keep account changes restricted to signed-in people and exclude directory access from quick selections and the read-only template.
- c86221c: New role opens a dialog again, like renaming, duplicating and deleting a role, and opens the new role once it is created; the `/settings/roles/create` address now opens that dialog over the role list. A role's Members are a tab beside its permission tabs instead of a separate switch above them, and are listed in a plain table, as compact cards on phones, with a lighter Check permissions link and Remove button and a note that member changes apply at once without touching unsaved permission changes. The role form's creation fields are deprecated and stay in its model, and a role form page ejected earlier opens the New role dialog from that address too and keeps its texts.
- d39a6af: Separate settings page access from API operations, migrate saved grants, and restrict sensitive operations to signed-in people. Agent run tokens can read Knowledge documents and propose changes when authorized. They can no longer edit documents directly, manage permissions, or accept or reject proposals, even when acting for the initiator.

  Stop all replicas before applying the authorization migration and restart them together.

- 9fcbd08: Use separate browser page grants and server action policies in plugin examples and scaffolding. Mark legacy permission registration APIs as deprecated.
- b8f2103: Add user record scopes for self, department and non-protected accounts. Offer directory-dependent scopes only when relevant account attributes are populated. Document the page and action permissions of each rule plugin. Require a signed-in person for rule management, including previously ejected API routes. Support unified resource references in data rules and migrate rule administration permissions and user record scopes with rollback support.

  If you ejected any of the five Data rules pages from `@nocobase/app-plugin-authorization`, migrate the overrides in `client/overrides/` to the corresponding rule plugin (`@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules` or `@nocobase/app-plugin-authz-restriction-rules`).

- b0bb42e: Separate the Users page from account actions, enforce record scopes on directory queries and account changes (including previously ejected write routes), and require a sign-in session for personal preferences.
- Updated dependencies [ead00ec]
- Updated dependencies [585f28e]
- Updated dependencies [2dbf444]
- Updated dependencies [718e9b2]
- Updated dependencies [218da73]
- Updated dependencies [52a582f]
- Updated dependencies [6b96db6]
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
- Updated dependencies [18a8c01]
- Updated dependencies [0d02342]
- Updated dependencies [0be93bb]
- Updated dependencies [1d0fb8d]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [4af2f32]
- Updated dependencies [bfc4951]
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
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 1.0.0-beta.46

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
  - @nocobase/audit@0.1.0-beta.2
  - @nocobase/service-provider@0.1.0-beta.3
  - @nocobase/app-client@4.0.0-beta.19

## 1.0.0-beta.45

### Minor Changes

- 0709d4e: Publish editable source for API key, authentication and authorization settings pages and API endpoints, so applications can eject and customize them while keeping their existing routes and access policies.

### Patch Changes

- Updated dependencies [0709d4e]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 1.0.0-beta.44

### Patch Changes

- 047b455: Agents get business actions without application wiring. A plugin marks an action that every agent may take for a person who holds it with `agentDefault: true`, next to `humanOnly` for one no agent takes. Without a catalog or a gate of the application's own, the agents plugin offers the actions of the businesses placed under Business, gives every agent the `agentDefault` ones, and lets a run hold those the person who woke it holds. The role editor lists the businesses plugins place under Business without the application selecting them, and marks human-only actions. The Agent page's Business actions tab lists the actions only a person takes, links to Roles & permissions, and previews what a chosen person could do through the agent (`GET /api/agents/{agentId}/reach`).
- Updated dependencies [047b455]
- Updated dependencies [35b5b3d]
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.43

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 91beb98: Use a shared TypeScript project graph for framework builds and keep incremental build metadata outside the published packages.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.42

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [c1f20c6]
- Updated dependencies [cf23bfe]
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.27

## 1.0.0-beta.41

### Patch Changes

- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

- 1b92cdb: Use ampersands in English settings navigation labels, including “Roles & permissions” and “Workflows & automation”.
  Use “角色与权限” for the Simplified Chinese roles and permissions label.
- 78bdca8: Use “Authentication” in English and “身份认证” in Simplified Chinese in navigation, page headings and permission settings.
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
  - @nocobase/audit@0.1.0-beta.0
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-client@4.0.0-beta.14

## 1.0.0-beta.40

### Patch Changes

- 019d5ec: Answer 409 `PERMISSION_SET_CONFLICT` instead of 500 when a Permission Set is assigned to a subject that already holds it, including concurrent requests.
- Updated dependencies [fcc0c18]
  - @nocobase/app-server@5.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.25

## 1.0.0-beta.39

### Minor Changes

- a6b9b74: The API keys plugin now ships its own pages: Personal settings › API keys lists a person's keys with what each can do, its expiry and last use, and rotates or revokes them; New key picks a key's permissions from the role editor's table limited to what the person holds (actions only a person may take greyed out with the reason, record scopes no wider than theirs, high-risk actions only after a warning), with templates and the Everything I can do, Read only and Clear quick settings, and shows the secret once with a copy button and a `curl` example; a key's read-only detail strikes through the permissions its owner has lost. An application replaces a page with `routeComponentOverrides` (`API_KEY_ROUTES`) or leaves them out with `apiKeys({ routes: false })`.

  Administrators can grant `settings:personalApiKeys/create` to an existing role to allow its members to create personal API keys, unless the application sets its own policy. The system settings page uses `settings:apiKeys` `read` and `manage`. A key that acts as its owner in full ("Same as me") is now refused with `SAME_AS_ME_DISABLED` unless the application sets `apiKeys.allowSameAsMe: true`; existing keys keep working. `GET /api/apiKeys/:keyId` answers a key with the permissions it lost (`lapsed`), `GET /api/apiKeys/objects/:business` the records a key may be limited to, and `GET /api/apiKeys` says in `meta` whether the caller may create keys. The authorization plugin adds `GET /api/authorization/permissionSets/grantableOptions`, the permission catalogue limited to what the caller holds, and `KeyPermissionEditor` (`loadKeyPermissionEditor` from `client/settings`), and its permission editor takes `builtInTabs`, human-only and lapsed actions, object footnotes and disabled scope options.

  Managing accounts is now a person's only: every action of the `user` resource is declared `humanOnly`, so no API key may be given one or take one. A new key's composite actions are pinned to the record scopes its maker holds when it is made (`GrantableAction.policy`, and filled in for a scope the request leaves out), so a key does not widen when its maker's roles do later. `GET /api/authorization/permissionSets/grantableOptions` lists only what the caller holds; a key's detail reads its catalogue, with the actions it lost, from `GET /api/apiKeys/:keyId/catalog`.

- a6b9b74: System keys act as no person: a record access can be declared `personal` (the built-in "records I own" and "records I created" are), and a key scope marked `personless` gets no records from default access or sharing rules that select by one, while restriction rules still apply; sharing rules refuse subjects a subject type keeps from being shared with (`filterShareable`), which the users plugin uses to refuse service accounts. Permission Sets can be protected by key prefix, so every process protects a system key's hidden set, including one another process created later.

  A system key's data scope may be limited to chosen records the person giving it can see (`GET /api/apiKeys/scopeRecords`, the permission table's "Selected records"), checked again on the server; every record or records of another person are refused. Permission changes are serialized per key and written with their activity in one transaction. Owners must be active members, and owners are told a week before a system key expires. Idle disabling follows the rule each key took when it was created or rotated, and rotating clears the last reminder. Managed keys are only viewed, disabled or deleted by administrators; notices to their manager are stored and delivered again until taken. `adopt` takes the key to adopt, keeps its own scope and runs in one transaction. The system key and members' key lists filter and page in the database. Permission check shows a key's state, what it covers and the records it keeps, refuses everything for a disabled or expired key, and opens from a personal key's detail too.

- a6b9b74: The API keys plugin now has system keys: each acts as a service account of its own, not as any member, with a hidden protected permission set whose grants an administrator gives one by one from what they hold, changes at any time and sees recorded with who changed what, before and after. System keys take records as all or selected ones only. Managed keys are system keys another feature creates, adjusts and rotates for a person through `createManaged`, `setPermissionsManaged` and `rotateManaged`, never beyond that person, and its manager is told when an administrator disables or deletes one; `adopt` lists an application's own service-account key as a system key without changing its secret. System settings › API keys shows system keys, managed keys, members' personal keys (filtered and revoked without seeing the key) and rules: whether "same as me" keys are allowed, the longest and default lifetime of a personal key, and disabling keys unused for a number of days, with a reminder a week before; opening it takes `settings:apiKeys/read` and changing anything `manage`. Roles and permissions › Permission check can check a system key or a member's personal key.

  The authorization plugin's role tabs declare `targets` (`'role'`, `'apiKey'`) and the `resourceTypes` they edit, so a tab declared for keys appears in a key's permission table too, receiving the value, a change callback, whether it is editable and, for a key, the ceiling of what its maker holds. Permission check takes other kinds of subject (`checkSubjects` on the client, `inspector.identities.add` on the server), and `KeyPermissionEditor` takes `systemKey` to offer only all or selected records.

- a6b9b74: Add two settings pages to the authentication plugin. System settings › Accounts › Sign-in and authentication (`/settings/authentication`) shows the effective sign-in methods, registration, password, password recovery and session settings, where each value comes from (environment variable, `config.yml`, code or default), the problems to fix such as password recovery being off or `app.publicOrigin` missing, a "How to change" snippet per section, and a "How to enable" guide for single sign-on, social sign-in, two-factor authentication and passkeys that builds the callback URL where one is needed and an editable prompt for a development agent to turn the method on in the application's repository; it is read-only and saves nothing. Personal settings › Account › Account and security (`/me/security`) lets every signed-in person change their password, sign out of other devices, see and sign out command-line and browser sessions, and link or unlink single sign-on and social accounts through Better Auth's own endpoints. Applications replace either page with `authentication({ settingsComponentLoader, accountSecurityComponentLoader })` or `routeComponentOverrides`, and name the providers their sign-in page shows a button for with `authentication({ signInButtons })`.

  The authentication plugin adds `GET /api/authentication/settings`, which needs the new `authentication.settings` settings item's `read` action and never returns a secret, signing key, client secret or mail credential, and `GET /api/authentication/providers`, the providers a signed-in person can link. Other plugins add rows to the page's sign-in methods with `signInMethodsToken`; the API keys plugin adds its API keys row. The authorization plugin declares the `authentication.settings` item and binds `authenticationSettingsAccessToken`. The templates' `config.example.yml` points to the new page.

- a6b9b74: Data rules in Roles and permissions now edit Default access, Sharing rules and Restriction rules side by side: each kind is a tab its plugin adds, its rules read as one sentence in the list, and a rule is created, edited and deleted in a side sheet over the list, naming who a sharing or restriction rule applies to, its reason and a preview. A sharing rule never offers every record. Closing a rule with unsaved changes asks once, and the old Default access create and edit addresses open the sheet. A new Permission check tab, for unrestricted roles, picks a user and lists everything the user may do with the role it comes from, or checks one operation step by step through roles, default access, sharing and restriction rules. It only reads.
- a6b9b74: A role's members list the other roles each member holds and link to Permission check with the member picked; sharing and restriction rules list who they apply to; Permission check names each matching role once, as a link to the role, and states its conclusion as a full sentence.
- a6b9b74: Operations in the role editor are a table of every object, grouped: each row checks View with its data scope and the object's other operations directly, a data scope opens from a tag beside its operation, and a checkbox per object, per group or for everything turns on every operation except high-risk ones, or turns them all off. On phones each object becomes a card with the same checkboxes.
- a6b9b74: Rework a role's detail in Roles and permissions into the Page access, Operations, System settings and Members tabs, followed by the tabs other packages register through `roleTabs`. A composite now names the pages it is used on with `usedOn(...)` and an action the pages that turn it on with `defaultFor(...)`; neither grants anything, and the options routes return both. Checking a page turns on its declared operations at their default scope and says so, each page shows how many of its operations are on and whether it opens empty, each operation lists the pages it is used on and warns when none of them is open, and operations used on no page are grouped under Other operations. System settings pages offer None, View and Manage above their individual switches and mark high-risk actions. Saving a role first reviews every change and marks high-risk grants, and members are added and removed at once. The page explains how roles, default access, sharing and restriction rules combine. The customer and sales examples declare the pages their operations are used on.
- a6b9b74: Polish the role editor: "How permissions are worked out" opens from a link in a dialog, a role shows its name and key with a Rename button, page access gains search, "Only checked", collapsible groups and an "Everyone" tag for public pages (left out of the counts), each object lists the pages it is used on and groups its quick settings under "Bulk set", an operation that is off hides its data scope, system settings pages fold their operations away behind "Set one by one" and summarise what the role sees, and the save bar stays at the bottom of the screen only while there are unsaved changes.
- a6b9b74: Move the Roles and permissions pages out of the application templates into `@nocobase/app-plugin-authorization`. Its client plugin now registers them in the System settings' Accounts and permissions category, with the Roles and Data rules tabs, the role editor and Default access; an application passes its page catalog, business objects and page titles through the plugin's `pageCatalog`, `workspace` and `pageTitles` options, or leaves the pages out with `routes: false`. Other packages extend the page through `authorizationSettingsToken` from the new `@nocobase/app-plugin-authorization/client/settings` entry point: `pageTabs` adds a top tab, `ruleTabs` a kind of data rule and `roleTabs` a tab of a role's detail. Default access now registers its tab under Data rules this way. The tab bar shows only the tabs the viewer may open. Route names, paths and settings ids are unchanged, so links and existing grants keep working. The templates drop their copies of these pages, components and tests, and the upgrade guide describes the move.
- a6b9b74: System settings in the role editor are a table like Operations: each settings page checks Open page and its manage operations directly, object by object, with a checkbox per page and per group that turns on every operation except high-risk ones; turning on a high-risk operation, in either tab, now asks first and shows what it allows.

### Patch Changes

- a6b9b74: `SystemApiKeys.adopt` reads the grants the account holds in its own transaction instead of trusting the caller (given `permissions` must each be held, `ADOPT_NOT_HELD`), and answers again only for the same key (`ALREADY_SYSTEM_KEY` otherwise). Chosen records are checked against what the giver reaches, restriction rules included, under every role. Disabling or deleting a managed key commits its state, activity and notice together, and the manager gets the notice's `noticeId` on every attempt. `GET /api/apiKeys/scopeRecords` searches and pages in the database, and the system key list pages. Permission check shows, for a key's chosen records, which it reaches now and which the roles and rules leave out (`POST /api/authorization/inspector/records`), and reads a format-1 key's record limits as converted. A Permission Set prefix protection reserves its prefix against other owners, and API keys report sets already named in `system-key-` at boot.

  "Same as me" personal keys stay off by default. An application whose callers create them — Studio's CLI and tests do — sets `apiKeys.allowSameAsMe: true`; for Studio that one configuration line is the only change this release needs.

- a6b9b74: `SystemApiKeys.adopt` refuses when a Permission Set already carries the account's reserved name (`SYSTEM_KEY_SET_TAKEN`), so an application's role and its members never receive the import, and answers a repeated import only for the same key and the same requested grants, in any order or split, as recorded on the system key itself. Deleting a system key whose service account could not be removed, even after the account was marked deleted, finishes when it is deleted again, and its manager is told once. Roles already named in the reserved `system-key-` prefix are listed by the migration that creates their list, again if it is rolled back and applied again (a rollback that would forget the name of a deleted role is refused), and keep working as they are in every process; no system key takes one of their names, and a failure to read the list protects the whole prefix and is logged as an error. A set another owner protects by name under the prefix, such as a configured root set, stays theirs, so the application still starts. Permission check and the record picker tell a failed read from records that are not reached, and the picker adds a page only once it arrives.
- 1048669: The permission inspector is no longer a settings item, so role editors no longer offer it as a grantable permission. Its routes admit only an unrestricted identity, such as a holder of the root Permission Set, and refuse anyone else whatever settings they hold.
- 1048669: The permission options list each registered collection with the title it was registered with, so permission editors can name data scopes without showing table names.
- a6b9b74: Show the Data rules tab only while a kind of rule the person may read is installed, open it at that kind's own address (`/settings/sharing-rules` and `/settings/restriction-rules` join `/settings/default-access`), send a stored link to a kind of data rule whose plugin is not installed to a page the person may open, such as Roles, instead of a denial, fit the role page on a phone, fill a new rule's key from its name, name the Roles and permissions settings groups as the page does, hide the members' Type column when every member is of one type, and open a permission's data scope from Permission check, where a condition without a value no longer shows `undefined`.
- 1048669: Document table-keyed authorization policies, role assignments, sample data, and workflow management. Support action-specific scope captions by slot key, and keep template route tests compatible with application settings registration.
- a6b9b74: Show the optional worker ID release permission under Cluster and distributed, and display the risk level registered for settings actions in the role editor.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- 1048669: Saving a role keeps every scope it has on other objects' records while that object's View is off, so opening a seeded role and saving it, or only renaming it, no longer clears them; the editor shows the stored value read-only with "Needs X view" until an administrator turns that View on. The authorization guides explain how preset roles grant the View of the objects their operations read.
- 1048669: Match a page to its primary business object by ID unless the app explicitly maps the page. Document how to configure the three role editor tabs, translate action descriptions and scope titles, and verify scoped access.
- 1048669: Keep template navigation tests compatible with application menu and account routes. Document how to assign existing users through User management, provision demo accounts, and configure lifecycle storage and test composition.
- a6b9b74: Show plugin permission tabs before Members and include their individual grant changes in the role review. Tabs can narrow the resources they edit within a shared resource type.

  Settings pages can group their management actions by resource and initialize the record scope for a newly granted action while retaining existing scope limits.

  Applications can exclude objects from the new data rule picker while keeping existing rules editable.

  Simplify the Roles and permissions header and hide Data rules when there are no configurable objects or saved rules.

- a6b9b74: Allow role editors to change the system administrator role’s display name while keeping its key and permissions protected.
- a6b9b74: Use the available width on settings pages, manage role names, copies, and deletion from the role list while configuring permissions in the adjacent panel, hide empty permission tabs, align user totals with pagination, and list Database under System.
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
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
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/authorization@1.0.0-beta.17
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.38

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.21

## 1.0.0-beta.37

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- 6fbf389: Reuse resolved Collection metadata during database authorization to avoid redundant schema reads while preserving primary key and generated value handling.
- Updated dependencies [7508a76]
- Updated dependencies [fb4659d]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 1.0.0-beta.36

### Patch Changes

- 78bdca8: Sign in new accounts by default in application templates, warn about ambiguous registration configurations, and expose request acceptance for neutral unsigned-in feedback.
- Updated dependencies [78bdca8]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1

## 1.0.0-beta.35

### Patch Changes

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

## 1.0.0-beta.34

### Patch Changes

- 83f28b1: Batch effective permission set reads so request query counts remain constant as users hold more roles.
- 88d35b8: Wait for both permission topics on each connection identity preparation while preserving HTTP fallback.
- 88d35b8: Share the initial permission read after both topics are acknowledged and retain HTTP fallback and reconnect recovery.
- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- b29a336: Keep saved Agent descriptions current when reopening the editor before a list refresh completes, and expose the existing authorization permission topic constants to client integrations.
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/authorization@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0

## 1.0.0-beta.33

### Minor Changes

- e3d9a52: Prevent overlapping form submissions with a shared submission controller and preserve operation identifiers across uncertain retries. Standard Repository writes can commit operation receipts atomically with business data and replay successful results for 24 hours after checking current access.

  New application templates require operation identifiers and install receipt storage and bounded cleanup. Existing applications must reconcile the provider, migration and copied form sources, migrate their callers, and then enable strict mode; updating dependencies alone does not activate protection. Custom actions must explicitly join the receipt transaction and provide current authorization and result visibility checks. Cross-connection and unadapted external side effects are outside this guarantee.

### Patch Changes

- Updated dependencies [451bf75]
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
  - @nocobase/app-client@4.0.0-beta.4
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/db@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.15

## 1.0.0-beta.32

### Patch Changes

- 25e7bd3: Make Member a visible, editable creation default and honor explicitly empty role lists. Initialize new person accounts transactionally across existing creation paths. Preserve existing Member grants and users through a new transactional seed before removing the global assignment, without restoring later role removals. Keep protected administrators and authenticated account basics unchanged.

  Stop old account writers and upgrade Authentication, Authorization, and Users together before applying database tasks and reopening traffic. Existing applications must also merge the updated template user pages and translations; plugin upgrades do not replace application-owned source. Restore a database backup with matching old packages if rollback is required.

- Updated dependencies [25e7bd3]
  - @nocobase/app-plugin-authentication@2.0.0-beta.15

## 1.0.0-beta.31

### Patch Changes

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

- Updated dependencies [0c5c4ff]
- Updated dependencies [0c5c4ff]
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-client@4.0.0-beta.2

## 1.0.0-beta.30

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- 06e53be: Clarify role permission categories, group account actions for individual review, omit bulk-selection controls and authorization counts, expose registered action descriptions, and place Agent administration under system tools. Show labelled selections for multiple data ranges and correctly describe an empty scope as granting no additional record access while preserving default, sharing and restriction rules. Synchronize the Registry and both templates without changing permission identifiers or existing grants.
- Updated dependencies [1952789]
- Updated dependencies [06e53be]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.15
  - @nocobase/app-client@4.0.0-beta.0

## 1.0.0-beta.29

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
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
- Updated dependencies [7afd595]
  - @nocobase/app-client@4.0.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.11
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.28

### Patch Changes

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
- Updated dependencies [1cdbaf4]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [0037dd2]
- Updated dependencies [c0b7537]
- Updated dependencies [eb4b081]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-client@3.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/app-plugin-authentication@2.0.0-beta.10
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.27

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.6
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.13
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.26

### Minor Changes

- c796cb9: Plugins no longer contribute Settings or Dev pages. Every page a plugin registered under `/settings/...` or `/dev/...` is removed, together with the components, locale keys and tests only those pages used; an application that wants such a page builds it on the plugin's HTTP API and client and declares it among its own routes.

  - `@nocobase/app-plugin-api-keys`: the API keys page, `createApiKeysRoutes`, `normalizeApiKeysRoutePath`, `API_KEYS_PAGE_ACCESS`, `API_KEYS_ROUTE_ID` and the `./client/routes` entry are removed. The client factory takes no options, so call `apiKeys()`.
  - `@nocobase/app-plugin-authorization`: the Permission Sets and Permission Inspector pages, the `./client/routes` entry and the `./client/management` entry the rule plugins built their pages from are removed. `useCan`, `AuthorizationClient`, the provider and the HTTP API are unchanged.
  - `@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-restriction-rules`, `@nocobase/app-plugin-authz-sharing-rules`: the rule pages and the `./client/routes` entry are removed. The client registers only the locale for the title its server registers.
  - `@nocobase/app-plugin-database-explorer`: the explorer page and the `./client/routes` entry are removed. `DatabaseExplorerClient` and `DATABASE_EXPLORER_ACCESS` remain.
  - `@nocobase/app-plugin-mail`: the account overview page and every Dev page are removed, along with the browser acceptance suite that drove them. `MailWorkspacePage` and `MailAccountsPage` remain; `MailWorkspacePage` takes an `accountsHref` that names the application's accounts page, and its empty state links there only when it is given. `mail.oauthReturnUrl` now defaults to the application root instead of `/dev/mail/accounts`; set it to the page that renders `MailAccountsPage`.
  - `@nocobase/app-plugin-notification`: the notification logs page and the `./client/routes` entry are removed; the `logs-ui` registry item is unchanged.
  - `@nocobase/app-plugin-notification-in-app`: the Dev inbox page, the `routes` export and the `./client/routes` entry are removed. Render `NotificationInAppInbox` inside `NotificationInAppProvider` in an application page.
  - `@nocobase/app-plugin-scheduler`: the schedule list and detail pages are removed. The client registers only the locales for the titles its server registers.
  - `@nocobase/app-plugin-users`: the user management page and the `mount`, `path`, `title` and `componentLoader` options are removed, together with `createUsersRoutes`, `USERS_PAGE_ACCESS` and `USERS_ROUTE_ID`. The plugin contributes only the invitation page at `/invite/:token`, which `inviteComponentLoader` still replaces; build a user management page on `UsersClient`.

- c796cb9: Remove the Settings and Dev route surfaces. `@nocobase/app-client` no longer exports `defineSettingsRoutes()`, `defineDevRoutes()`, `isAppClientSettingsRouteGroup()`, `isAppClientDevRouteGroup()` or their definition, contribution and registered-route types, and the resolved runtime no longer carries `settingsRouteTree`, `devRouteTree`, `settings`, `settingGroups`, `devRoutes` or `devRouteGroups`. `AppClientSettingsRouteNavigation` is renamed `AppClientRouteNavigation` and `AppClientSettingIcon` is renamed `AppClientRouteIcon`. A contribution to any parent other than `app` now fails registration with a message that names `defineAppRoutes()`. Plugins contribute no settings or dev pages; an application that wants a configuration page declares it with `defineAppRoutes()` in its own navigation, for example under a Settings group.

  The default and examples templates drop the settings layout, the `/settings/*` route, the dev route plumbing, and the Settings and Inbox buttons in the header; the `/inbox` page and the inbox block stay. The examples template no longer registers `@nocobase/app-plugin-departments-example`, which is removed. Upgrading an application means removing `defineSettingsRoutes([])` from `client/routes.ts`, the `settingsRouteTree` and `devRouteTree` props passed to `AppRouter`, and any settings layout it kept, and moving its own settings pages to `defineAppRoutes()`. Every package that depends on or peers with `@nocobase/app-client` is released again so that its published range accepts `3.0.0-beta.0`.

### Patch Changes

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.3
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.25

### Minor Changes

- bc1e83f: `/api/authz` accepts scoped API keys (`auth.required({ scopedKeys: true })`): the permissions snapshot and every registered check run through `authz`, which narrows them to the key's scope. The README explains scoped credentials and why code that derives permissions from `permissionSets.getEffective` must intersect with `identity.keyScope`.

### Patch Changes

- bc1e83f: `GET /api/authz/permission-sets` and `GET /api/authz/permission-sets/effective/:type/:id` leave out Permission Sets whose protection is `hidden`.
- be0fbbd: Client code merges class names with the `cn` package instead of `clsx` and `tailwind-merge`, so the plugins declare `cn` as a peer dependency in their place. The application templates provide it; an application that does not declare `cn` yet adds it to its `devDependencies`, or the client build cannot resolve these plugins. The AI employee registry item `nocobase-ai` lists `cn` instead of `clsx` and `tailwind-merge`, and the authentication plugin drops the two unused development dependencies.
- bc1e83f: Show confirmations as an AlertDialog and give the rule drawer the standard drawer width.
- bc1e83f: The plugins' Skills name the NocoBase UI Library items that present their APIs: `permission-editor` for authorization, and `attachment-list` for files.
- bc1e83f: Select popups grow with their options instead of taking the trigger's width, up to `max-w-sm` or the space beside them, and wrap a long option rather than cutting it off. The UI guidelines add this as rule I12, with the class every `SelectContent` takes.
- 6162033: Declare `@testing-library/user-event` as a development dependency, which the package's tests now use to open menus and selects. Nothing an application installs changes.
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [be0fbbd]
- Updated dependencies [bc1e83f]
- Updated dependencies [6993158]
- Updated dependencies [a6796d9]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
  - @nocobase/app-client@2.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.24

### Patch Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.
- Updated dependencies [e123790]
  - @nocobase/app-client@2.0.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.0
  - @nocobase/app-server@2.0.0-beta.0

## 1.0.0-beta.23

### Major Changes

- 3f01f61: Every failed `/api` response now has one body, `{ error: { code, status, reason, domain, message, localizedMessage?, fieldViolations?, metadata?, requestId } }`, following Google's AIP-193: `code` is the HTTP status, `status` one of a fixed set such as `NOT_FOUND`, and `reason` the stable, machine-readable cause clients branch on.

  - `@nocobase/app-server/router` exports `ApiError`, which a route throws to answer in that body, and `parseApiInput()`, which validates input against a zod schema inside Hono's `validator()` and answers `400 INVALID_ARGUMENT` naming every invalid field. The application renders anything a route does not: an unexpected error is an opaque `500 INTERNAL`, Hono's `HTTPException` and any error carrying a 4xx `status` keep it, and an unknown `/api` path is a JSON `404 ROUTE_NOT_FOUND` instead of the SPA page. Every `/api` response carries the request's id in `x-request-id`, reusing a safe id the caller sent, and the request log uses the same id. Repository routes report their errors in the new body, with the Repository error code as `reason` and `domain` `app`; a write refused by Policy carries its `path` and `details` in `metadata`.
  - `ApiClientError` (from `@nocobase/api-client`, re-exported by `@nocobase/app-client`) replaces `code` with `reason` and `domain`, read from the new body; `requestId` falls back to the body when the header is absent. Replace `error.code === 'X'` with `error.reason === 'X'`.
  - `AuthorizationDeniedError` carries `reason` `AUTHORIZATION_DENIED` and `domain` `authorization`, and its `getResponse()` answers the new body.
  - `auth.required()` answers an anonymous request with `401 UNAUTHENTICATED`, reason `AUTHENTICATION_REQUIRED`, and a credential Better Auth refuses with its status and Better Auth's code as `reason`, instead of `{ code: 'UNAUTHORIZED' }` and Better Auth's own body. Better Auth's own routes under `/api/auth/` are unchanged.
  - The authorization routes answer a denial with `403 PERMISSION_DENIED` and invalid settings input with `400 INVALID_ARGUMENT`, reason `INVALID_AUTHORIZATION_INPUT`, instead of `{ code: 'FORBIDDEN' }` and `{ code: 'INVALID_AUTHORIZATION_INPUT' }`.

- 21d274c: The users, authentication and authorization HTTP APIs follow the HTTP API specification: camelCase paths, standard methods, validated input and the standard error body. Every route checks permission before it validates the request, every JSON body is a strict schema that rejects unknown fields with `400 INVALID_ARGUMENT` and reason `INVALID_INPUT`, and every failure is `{ error: { code, status, reason, domain, message, requestId } }`. Clients branch on `ApiClientError.reason`.

  Users (`/api/users`):

  - `GET /users?search=` is now `GET /users?q=`, and answers `{ data: [...], meta: { page, pageSize, total } }` instead of `{ data: { items, page, pageSize, total } }`. `UsersClient.list()` still returns `{ items, page, pageSize, total }` and takes `q` instead of `search`.
  - `DELETE /users/:userId` with body `{ confirm: true }` is now `DELETE /users/:userId?confirm=true`, answering `204` with no body; deleting a user who no longer exists answers `404 USER_NOT_FOUND`.
  - `PUT /users/:userId/role-scopes/:scope` is now `PUT /users/:userId/roleScopes/:scope`.
  - `POST /users/:userId/reset-password` is now `POST /users/:userId/resetPassword`, and `POST /users/:userId/revoke-sessions` is now `POST /users/:userId/revokeSessions`; both answer `204` instead of `{ data: { success: true } }`.
  - Errors: `USER_NOT_FOUND` is `404 NOT_FOUND`; `SELF_DELETE_NOT_ALLOWED`, `USER_DELETION_NOT_CONFIGURED`, `PROTECTED_ROLE_ASSIGNMENT` and a role scope's `UserRoleScopeError` with status `409` (such as Hub's `HUB_ADMIN_REQUIRED` and `USER_HAS_APPS`) are `400 FAILED_PRECONDITION` with domain `users`; `LAST_ASSIGNMENT` is `400 FAILED_PRECONDITION` with domain `authorization` instead of `409`; `USER_EMAIL_CONFLICT`, `USER_USERNAME_CONFLICT` and `USER_IDENTITY_CONFLICT` are `409 ALREADY_EXISTS` and `PASSWORD_TOO_SHORT` and `PASSWORD_TOO_LONG` are `400 INVALID_ARGUMENT`, all with domain `authentication`; a role scope named in a request body or filter that does not exist is `400 ROLE_SCOPE_NOT_FOUND`. `INVALID_USER_INPUT` is replaced by `INVALID_INPUT`. The users page no longer shows a server's `message`.

  Authentication: a cookie-bearing write from an untrusted origin answers `403 PERMISSION_DENIED`, reason `INVALID_CSRF_ORIGIN`, domain `authentication`, instead of `{ code: 'INVALID_CSRF_ORIGIN' }`. `/api/auth/*` is unchanged. The API key documentation describes a rejected key in the standard error body.

  Authorization (`/api/authz` is now `/api/authorization`):

  - `/authz/permissions` → `/authorization/permissions`.
  - `/authz/permission-sets[...]` → `/authorization/permissionSets[...]`; `PUT /permission-sets/:key` → `PATCH /permissionSets/:key`, which changes only the fields it names (`title: null` clears the title); `DELETE /permission-sets/:key/assignments/:id` → `DELETE /permissionSets/:key/assignments/:assignmentId`.
  - `GET /authz/permission-sets/effective/:type/:id` → `GET /authorization/permissionSets?subjectType=:type&subjectId=:id`.
  - `POST /authz/inspector/decision` → `POST /authorization/inspector/decide`; `POST /authz/inspector/batch` → `POST /authorization/inspector/batchDecide`; `POST /authz/inspector/configured` with `{ subject }` → `GET /authorization/inspector/configuredAccess?subjectType=&subjectId=`.
  - `GET <surface>/subjects/:type?search=` → `?q=`, answering `{ data: [...], meta: { page, pageSize, total } }` instead of `{ data: { items, total } }`; `pageSize` defaults to 20 instead of 30. `AuthorizationClient.listSubjects()` still returns `{ items, total }`.
  - `GET <rule>/records/:collection` no longer decodes the collection name a second time. It pages by `page` and `pageSize` (default 20, at most 100) and answers `{ data, meta: { page, pageSize, total } }` instead of silently truncating at 100 records, and a name the database holds no Collection for is `404 COLLECTION_NOT_FOUND` instead of an empty list. The settings pages' record pickers request the first page of 100.
  - `GET /permissionSets`, `GET /permissionSets/:key/assignments` and each `GET /<rule>` answer `{ data, meta: { total } }`.
  - A rule create or rename to a key another rule of the same plugin already uses is `409 ALREADY_EXISTS` with reason `RULE_ALREADY_EXISTS` and `metadata.key`, checked before the write and mapped from the unique index, instead of an opaque `500`. A rule key may not be `options`, `subjects` or `records`, the fixed segments beside `/<rule>/:key`, and a sharing or restriction rule may not list a subject twice; both are `400 INVALID_INPUT` with a field violation on `key` or the repeated `subjects.<index>`. `INVALID_AUTHORIZATION_INPUT` for a rule the registered model refuses names the offending field, such as `resource.id` or `actions.0.scopeKey`, in `fieldViolations`.
  - The rule plugins are served at `/api/authorization/defaultAccess`, `/api/authorization/sharingRules` and `/api/authorization/restrictionRules` instead of `/api/authz/default-access`, `/api/authz/sharing-rules` and `/api/authz/restriction-rules`; `PUT /<rule>/:key` → `PATCH /<rule>/:key`, which changes only the fields it names; deleting an unknown rule answers `404 RULE_NOT_FOUND` instead of `204`. Their settings item ids, such as `authorization.sharing-rules`, are unchanged.
  - Errors, all with domain `authorization`: `PROTECTED_PERMISSION_SET` is `400 FAILED_PRECONDITION` instead of `403`; `PERMISSION_SET_SUBJECT_NOT_ALLOWED` is `400 INVALID_ARGUMENT` instead of `403`; `LAST_ASSIGNMENT` is `400 FAILED_PRECONDITION` instead of `409`; `PERMISSION_SET_CONFLICT` and `DEFAULT_ACCESS_CONFLICT` are `409 ALREADY_EXISTS` (the latter with `metadata.existing`); `PERMISSION_SET_NOT_FOUND`, `ASSIGNMENT_NOT_FOUND`, `UNKNOWN_SUBJECT_TYPE` and `RULE_NOT_FOUND` are `404 NOT_FOUND`. `INVALID_PAGINATION` and `INVALID_SUBJECT_IDS`, and the inspector's `INVALID_AUTHORIZATION_INPUT` for a malformed body, are replaced by `INVALID_INPUT`; `INVALID_AUTHORIZATION_INPUT` remains for a grant or rule the registered model does not accept. Listing the assignments of an unknown Permission Set answers `404`.
  - Repository endpoints guarded by `authz.database.authorizeRepository()` are matched as `POST /{name}/{action}`, and a refused one answers `403 PERMISSION_DENIED` with reason `AUTHORIZATION_DENIED` instead of `{ code: 'FORBIDDEN' }`.
  - `@nocobase/app-plugin-authorization/server/extension`: `createRuleSupportRoutes(authz, rule)` is now `createRuleSupportRoutes(authz, { path, settings })`, so a rule's camelCase route prefix and its settings item id are named separately; `createSettingsRouter(translate?)` takes a translator for a rule plugin's own domain errors and hands everything else to `apiErrorHandler`; new exports `settingsAccess(id, action)` middleware, `toAuthorizationApiError`, `AUTHORIZATION_ERROR_DOMAIN`, `AuthorizationInputError`, `assertRuleKeyAvailable`, `rethrowRuleConflict`, `ruleAlreadyExists`, `RESERVED_RULE_KEYS`, and the zod schemas `DataScopeRuleBody`, `DataScopeRulePatchBody`, `SubjectRuleBody`, `SubjectRulePatchBody`, `RuleParams`, `RuleKeyInput`, `SubjectsInput`, `ReferenceInput`, `TitleInput`, `RecordSelectionInput` and `RuleActionInput`. `validateDataScopeRule` throws `AuthorizationInputError`, a `TypeError` naming the offending field.
  - `@nocobase/authorization` documents that an uncaught `AuthorizationDeniedError` answers the standard error body, and that the application plugin's surface is `/api/authorization`.
  - `permissionSetErrorMessage()` reads `ApiClientError.reason`, and the management pages show a server failure as `errors.requestFailed` instead of its `message`. Client surface names passed to `loadOptions`, `listSubjects`, `useAuthorizationPageData` and `SubjectPicker`'s `settings` are camelCase: `permissionSets`, `inspector`, `defaultAccess`, `sharingRules`, `restrictionRules`.

### Minor Changes

- 21d274c: Permission Sets can no longer be saved with a write grant that every write would reject. `POST /api/authorization/permissionSets`, and a `PATCH` that replaces `grants`, now check each `database.collection` `create` and `update` grant against the Collection's metadata and answer `400 INVALID_ARGUMENT` with reason `INVALID_AUTHORIZATION_INPUT`, domain `authorization`, and one `fieldViolations` entry per offending member, such as `grants.0.actions.1.policy.fields.2`, when a listed field does not exist or is one a write cannot set (auto-increment, generated or optimistic-lock version), when a listed relation does not exist, or when `through` is given on a relation that is not `belongsToMany`. Such a grant used to save and then fail every write it allowed with an opaque `500`. Read and delete grants, `'*'`, and Collections the database does not hold are not checked, and a `PATCH` that changes only the key or title still saves a set whose stored grants have gone stale. Clients that saved such grants must remove the offending fields.

  An `update` grant with `fields: '*'` on a Collection whose primary key is an auto-increment column failed every write with `500 INTERNAL`, because `'*'` resolved to every field, the primary key included, and db refuses a Policy naming a field it assigns itself. `'*'` on `create` and `update` now resolves to the fields a write may set. `AuthorizationCollection` gains `writableFields` accordingly.

  The startup scan of stored Permission Sets now also reports `database.collection` write grants, given directly or composed by a stored composite grant's definition, that name a field or relation a write can no longer use, for example after a field was dropped or a seed wrote the grant directly. As for composite grants that no longer expand, it throws in development and warns in production.

  `@nocobase/db` exports the rule those checks share: `writableFields(collection)` lists the fields a write may name, `isManagedField(collection, field)` says whether the database or Repository assigns a field, and `writePolicyProblems(collections, collection, policy)` returns every member of a write policy that does not fit the Collection metadata, each with its path, instead of throwing `INVALID_WRITE_POLICY` on the first. The Repository's own write-policy validation now runs on the same code.

- 0b933b3: The user management routes under `/api/users`, every authorization route under `/api/authorization` (the permission snapshot, Permission Sets, the inspector, and the default-access, sharing-rule and restriction-rule settings) and `GET /api/i18n/locales` are now described in the application's OpenAPI document, with their parameters, response schemas and error statuses, and listed in Swagger UI at `/api/swagger/docs` under the `Users`, `Authorization` and `I18n` tags. `GET /api/i18n/locales` declares `security: []`, because the sign-in page reads it before anyone is signed in. `PUT /api/i18n/locale` is hidden from the document because it only changes the browser's session. Input validation answers exactly as before. Each route lists `403` only where it checks a permission, so `GET /api/authorization/permissions` lists `401` and `500`; the `400` for invalid input comes from the input validators, and a route that can answer `400` for another reason declares it with its reasons, such as `INVALID_AUTHORIZATION_INPUT` on rule create and update, `PROTECTED_PERMISSION_SET` on Permission Set changes, and the password and role-scope reasons on user routes.

  The settings routes behind the `/api/authorization` dispatcher are forwarded at request time, where the document generator cannot see them, so at boot the authorization plugin registers every `authz.routes` registration with the application's API documentation through app-server's generic `addApiRouter()` and `addUndeclaredApiRoute()`. Routes registered through `authz.routes.add(path, createRouteHandler(router))` are documented automatically at their full `/api/authorization/...` path and checked like any other route; declare each route of the router with `describeRoute()`. A handler that is a plain function rather than a `createRouteHandler` router keeps working but cannot be described: the plugin logs a warning naming its path and registers it as an undeclared route, so `findUndeclaredApiRoutes(app)` and `pnpm openapi:check` report it like any route that declares nothing. A route a router declares outside the path its handler is registered under, which the dispatcher never forwards to, is left out of the document, logged, and reported the same way. `documentAuthorizationRoutes(apiDocs, authz.routes, onWarning?)` performs that registration, for a plugin's tests to assert on with `findUndeclaredApiRoutes` and the generated document without starting an application. `createRuleSupportRoutes` accepts an optional `name` for its operation ids, and the extension exports `AUTHORIZATION_API_TAGS`, `documentAuthorizationRoutes` and response schemas such as `SubjectRuleSchema` and `TotalMetaSchema`.

  `AuthorizationRouteRegistry` in `@nocobase/authorization/core` gains `entries()`, which lists every registration with its handler, sorted by path like `list()`.

  The default-access, sharing-rule and restriction-rule plugins no longer declare `hono`, which none of their code imports. The authorization plugin's README describes the rule request bodies as validated through `apiValidator()`.

### Patch Changes

- 7dbc54b: A permission-set service bound with `withTransaction(connection)` to a `@nocobase/db` connection now publishes its grant-change notifications after that transaction commits, and drops them on rollback, instead of publishing nothing and leaving it to the caller. Call `notifyAssignmentsChanged(subject)` on the bound service inside the transaction; calling the unbound service again after the commit is no longer needed and only repeats the refresh. A transaction of any other type keeps the previous behaviour. The authorization Skill and READMEs describe the new pattern.

  User management registers `onRoleScopesChanged` with `afterCommit` inside the transaction that changes the role scopes, so a failing notification is reported through the connection's `onTransactionCallbackError` instead of failing a request whose change has already committed, and deleting a user who no longer exists notifies nobody.

- be0fbbd: Tests in these plugins and example plugins take their fixtures from `@nocobase/app-testing` alone: database fixtures such as `createDatabaseTest()`, `describeMigration()` and `expectCollection()` from `@nocobase/app-testing/server`, and the command runner from `@nocobase/app-testing/cli`. Each package replaces its `@nocobase/db-testing` development dependency with `@nocobase/app-testing`. Nothing any of them ships changes.
- be0fbbd: Database tests in these plugins and example plugins take their database from `@nocobase/db-testing` instead of configuring an in-memory SQLite database, so they run on SQLite by default and on the database `NOCOBASE_TEST_DB_DIALECT` selects otherwise. Schema assertions that read `PRAGMA` output or `sqlite_master` are written with `expectCollection()` against Field and Collection names, migration up and down tests use `describeMigration()`, and the SQLite triggers that made a write fail are replaced by spies on the write. Each package replaces its `@nocobase/db-sqlite` development dependency with `@nocobase/db-testing`; nothing any of them ships changes.
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [299b35a]
- Updated dependencies [463a7a8]
- Updated dependencies [7e5b7d4]
- Updated dependencies [463a7a8]
- Updated dependencies [21d274c]
- Updated dependencies [be0fbbd]
- Updated dependencies [7f9450e]
- Updated dependencies [4403687]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [7dbc54b]
- Updated dependencies [463a7a8]
- Updated dependencies [be0fbbd]
- Updated dependencies [463a7a8]
- Updated dependencies [7dbc54b]
- Updated dependencies [3f01f61]
- Updated dependencies [21d274c]
- Updated dependencies [21d274c]
- Updated dependencies [7dbc54b]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [0b933b3]
- Updated dependencies [be0fbbd]
- Updated dependencies [be0fbbd]
- Updated dependencies [21d274c]
  - @nocobase/app-server@1.0.0-beta.33
  - @nocobase/app-client@1.0.0-beta.25
  - @nocobase/app-plugin-authentication@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.17
  - @nocobase/authorization@1.0.0-beta.11
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.22

### Patch Changes

- 9291dbb: Pass `locales` the same way on the client and the server

  `defineClientPlugin`, `defineServerPlugin` and both sides' `defineAppRuntime` now accept the `locales/index.ts` module itself or a function importing it, typed as the new `LocalesContribution` from `@nocobase/i18n`, which also exports `resolveLocalesContribution` to turn either into the module. Previously the client took only the module and the server only a function, so a plugin wired the same file two different ways. The module is the recommended form on both sides: each language in it is already a separate dynamic import, so importing the map statically loads no translations early. Existing `locales: () => import('./locales/index.js')` declarations keep working unchanged. `@nocobase/app-server` exports `AppServerPluginLocales` for the widened type and keeps `AppServerPluginLocalesLoader` as a deprecated alias. The bundled plugins, the application templates' `server/runtime.ts` and plugins generated by `create-plugin` now import their server locales statically.

- Updated dependencies [9291dbb]
- Updated dependencies [9291dbb]
- Updated dependencies [ec4b764]
- Updated dependencies [e77641b]
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/app-client@1.0.0-beta.24
  - @nocobase/app-server@1.0.0-beta.32
  - @nocobase/app-plugin-authentication@1.0.0-beta.24
  - @nocobase/authorization@0.1.0-beta.10
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.21

### Minor Changes

- 2f97f00: The inspector shows inherited access. `POST /inspector/configured` also answers `identity.subjects`, the subjects a user inherits from, and per effective permission set the assignments that bring it (`ConfiguredPermissionSet` in `sets`); the inspector page shows which subjects the user inherits from and whether each granting set comes through one of them or a direct assignment. A subject option's `title` and `description` may be a `{ key, ns }` translation descriptor, which the subject picker, assignment lists, rule panels and inspector render in the viewer's language; the client `SubjectOption` types them as `LocalizedText`. A permission-set assignment change on any subject other than a user now refreshes every signed-in client, so members of a department see the change without reloading.

### Patch Changes

- 2f97f00: A denied `require` now answers `403 { code: 'FORBIDDEN', message }` from any Hono route without an `onError` mapping: `AuthorizationDeniedError` carries `status: 403` and a `getResponse()` that Hono's default error handler honours. A record access that resolves to no records for a principal who holds the grant, such as a user in no department, now yields a conditional decision whose scope matches no rows, with the `EMPTY_RECORD_ACCESS` reason, so a bound Repository returns an empty result and updates or deletes nothing instead of refusing to run. A principal without a grant, or a grant whose data scopes configure no selection, is still denied.
- 2f97f00: The authorization Skills are self-contained: they no longer send readers to the example plugins or rely on their sample ids, and use a neutral `org.team` subject type in their snippets. Organisation work, such as departments, positions and department heads, is routed to the application development Skill's organisation reference, and each rule plugin's Skill links its permission design guide for department baselines, cross-department sharing and department-assigned restrictions, noting that the guide's core needs permission sets alone.
- Updated dependencies [a4ee8aa]
- Updated dependencies [2f97f00]
  - @nocobase/app-server@1.0.0-beta.28
  - @nocobase/authorization@0.1.0-beta.10
  - @nocobase/app-plugin-authentication@1.0.0-beta.24

## 0.2.0-beta.20

### Patch Changes

- 757eedf: Check unrestricted access from the client, and never offer unrestricted-only pages as grants

  `AuthorizationClient.can` and `useCan` accept `'unrestricted'` in addition to a `{ resource, action }` check, typed as the new exported `AuthorizationRequirement`. It passes only when the session's permission snapshot is unrestricted, as root's is, and nothing can grant it. Route guards and menus use it for pages whose `authz` is `'unrestricted'`, which is what a protected App or settings page without a declared `authz` now defaults to.

  The permission workspace and inspector list only routes whose `authz` checks `page` `access`, so an unrestricted-only page is never offered as a page grant. The client development guidance in the plugin's Skill now describes `authz` inheritance, the defaults for a page that omits it, and the unrestricted requirement.

- 1b139b6: List Permission Sets first and the Permission Inspector last in the authorization settings subsection, with the rule plugins between them. `authz.ui.place` accepts an optional `order` within a subsection; unordered resources follow in registration order. The permission workspace now shows a resource's key under its name, and its sidebar leads with subsections, keeping section headers as muted labels.
- Updated dependencies [02d5402]
- Updated dependencies [dbf5631]
- Updated dependencies [05af1d4]
- Updated dependencies [4adcf24]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [757eedf]
  - @nocobase/app-server@1.0.0-beta.27
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@1.0.0-beta.24
  - @nocobase/app-client@1.0.0-beta.21
  - @nocobase/authorization@0.1.0-beta.9
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.19

### Minor Changes

- c8ddd7d: Consolidate the authorization API. Resource types are either catalog types (`settings`, `composite`, `database.collection`), whose items and actions must be registered, or record types (`page`, `user`, `notification`, `hub.app`, `hub.host`), which declare type-level actions and judge each record; there are no `*` items. Business resources become composite resources, a built-in core mechanism: every Authorization has `authz.compositeResources` (which replaces `authz.business`) and reserves the `composite` resource type, so `businessPlugin()` is gone with no replacement and `resourceTypes.add({ type: 'composite' })` throws; `defineBusinessResource` is `defineCompositeResource`, every `Business*` type is `CompositeResource*` (`CompositeResource`, `CompositeResourceBuilder`, `CompositeResourceActionBuilder`, `CompositeResourceReference`, `CompositeResourceConditions`, `CompositeResourceApi`, `BindableCompositeResourcePermission` and so on) and the grant policy is `{ type: 'composite', scopes }`. Resource types carry no `title`: they are never displayed, and the library holds no translation keys. A composite composes exactly the grants its definition lists, on any type except another composite. A data scope no longer names a `collection`: it targets the one resource its grant actions address (`dataScopeTarget(action, key)`), whose type must declare `recordAccess: true` on `resourceTypes.add`, as `database.collection` does; `define` checks this when the type is registered, and `authz.compositeResources.validate()` and first use check types registered later. The library holds no display concepts. `@nocobase/app-plugin-authorization` provides `authz.ui`, also exposed to plugin setup contexts: `ui.sections.add` for the top-level sections `pages`, `business` and `administration` and one level of subsections (with `extend: true` for a subsection another plugin owns, as workflow owns `automation` and scheduler extends it), `ui.groups.add` for right-side groups, `ui.place(ref, { section, group? })`, and `ui.defaultSection(type, section)`. `pagesPlugin` registers the `pages.page` subsection, the only one the client fills, from its route tree. The client no longer remaps the `@nocobase/authorization` namespace. `authz.settings.add` no longer takes `section`; settings items and composites are placed with `authz.ui.place`, and unplaced ones land in their type's default section "Other". Startup validation runs after every provider has booted and reports unknown subsections and groups, placements of unregistered resources and unfit data scopes, throwing in development and logging a warning in production. A resource holds at most one default-access rule: the table is unique on `(resourceType, resourceId)` as well as `key`, and a second rule raises `DefaultAccessConflictError`, answered with 409. `authorizationToken` is the only service token: `permissionSetsToken` is gone, `authz.db` is now `authz.database`, settings items are registered with `authz.settings.add` and checked with semantic actions, and rule plugins build on `@nocobase/app-plugin-authorization/server/extension`. The client exposes `AuthorizationClient.snapshot/revision/invalidate/onInvalidated` and renamed management components. Every client page route must now declare `authz` (a check or `'skip'`); nothing is inferred from the route name. The authorization migrations and seeds were edited in place, including the new `key` column on default-access rules, so existing databases must be reset and reinstalled. A stored composite grant that no longer expands — an unknown action or data scope, an invalid scope value or policy — is skipped for that grant alone instead of failing every check of the identity: it permits nothing, a direct check of its action denies with `INVALID_GRANT`, and `createAuthorization({ onInvalidGrant })` is told once, which the application plugin logs; `authz.compositeResources.validateGrant` explains a stored grant, and the plugin's startup validation scans every stored Permission Set, throwing in development and warning in production. `authz.database.collections.add` treats a re-registration with the same actions as a no-op even when its title or description differ, keeping the first and reporting a startup warning through `collections.warnings()`; only different actions throw. `authz.resourceTypes.get(type).items.add(item)` remains the generic low-level item registration that `settings.add`, `database.collections.add` and `compositeResources.define` build on.

### Patch Changes

- 0b37436: Fit the default access page to the available height on large screens, so the page no longer scrolls around the resource table that already scrolls on its own. `PermissionsPage` gains an opt-in `fill` prop and `ManagementTable` accepts a `className` for pages that lay out their own scroll regions; on viewports too short for a usable layout the page keeps a minimum height and scrolls once as a whole.
- Updated dependencies [f6c3cd8]
- Updated dependencies [c8ddd7d]
- Updated dependencies [f3917b6]
- Updated dependencies [d18e964]
- Updated dependencies [0231d46]
  - @nocobase/app-server@1.0.0-beta.26
  - @nocobase/app-client@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@1.0.0-beta.23
  - @nocobase/authorization@0.1.0-beta.9

## 0.2.0-beta.18

### Patch Changes

- 808bf34: Remove the authorization workspace dependency cycle by keeping rule plugin dependencies one way and running cross-plugin coverage in the authorization example. Verify each rule plugin's management handler and migration in its own test suite.
- Updated dependencies [cda1175]
- Updated dependencies [e286e0d]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [80ef702]
  - @nocobase/app-plugin-authentication@1.0.0-beta.21
  - @nocobase/app-server@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.15
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.17

### Patch Changes

- d696700: Stop the `bubblegum` theme from turning settings pages into competing hues, and fix the token misuse it exposed.

  The preset was carried over from tweakcn verbatim, and upstream spends the generic surface and outline roles on decoration: `--card` was a cream 101 degrees of hue away from the pink `--background`, `--border` was `--primary` itself at chroma 0.18 against a median of 0.02 across the other thirty presets, and `--muted` was a cyan. One demonstration card and a few dividers carry that; a settings page stacking several panels over dozens of hairlines does not, and pages showed pink, cream, cyan and teal at once. Six light values are retuned — `--card`, `--border`, `--muted`, `--input`, `--sidebar-border` and `--sidebar-primary` — keeping those roles in the background's hue family and leaving the preset's colour in `--primary`, `--secondary` and `--accent`. The dark values, the radius, and every other preset are unchanged, and `THIRD-PARTY-NOTICES.md` records the deviation.

  The same pages also used tokens for something other than their role, which no neutral preset makes visible. Authorization's two page shells and four Hub pages painted the whole page with `bg-muted/20`, which is the page surface and belongs to `bg-background`; under a preset whose `--muted` is a real colour that was a film over the entire viewport. The AI employee page's read-only fields hand-rolled `bg-muted/40` instead of using the shared `Input` and `Textarea` with `disabled`, three information callouts were fixed `bg-blue-50`, and the MCP transport labels were fixed `bg-blue-100`/`bg-green-100`/`bg-amber-100`; the transports now take their three tones from the theme's chart series, which is what a preset defines to be told apart.

  Three fixed colours on settings pages are corrected while they are in hand. The AI employee page's missing-knowledge-base warning and the schedule detail page's target-issue icon named a light-mode ink with no dark counterpart, so both were close to unreadable on a dark card; they now carry one. The routes example reported a load failure in a fixed red, which is what `--destructive` is for.

  The theme authoring reference and the token reference now state the rule, so a preset converted tomorrow is checked against it.

- d696700: Give every settings surface the token that matches what it is, so panels stop disagreeing with one another.

  The permission set editor is where this shows: its two tabs sit in one panel, and the permission configuration tab painted itself `bg-background` while the assignment tab inherited the panel's `bg-card`, so switching tabs changed the page colour under the same heading. The same mistake is spread across the settings pages, and none of it is visible under a preset whose page and card are near-identical.

  Each token names a layer rather than a shade, and every site now uses the one that describes it. A panel resting on the page is `bg-card`, which is what the AI tools and skills pages already used while the LLM service, MCP service, conversation, API key, user and notification log panels named the page surface instead — two lists in one plugin, one framed and one flat. A dialog or drawer is `bg-popover`, which is what the shared `Sheet`, `Dialog` and `Popover` primitives use and what six hand-rolled drawers and dialogs did not. An opaque sticky header, footer or table head names the surface it scrolls within rather than the page behind it. A form control names no surface at all and inherits the one it sits on, the way the shared `Input` and `Textarea` do with `bg-transparent`; twenty hand-rolled inputs, selects and text areas were pinned to the page colour and showed through as a differently coloured box inside every card.

  The styling reference now states which token describes which layer, and why picking one because it happens to look right is what puts a page-coloured block inside a panel.

- Updated dependencies [709f9ed]
- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [38e5253]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [3187ace]
- Updated dependencies [d4783c2]
- Updated dependencies [5380642]
- Updated dependencies [c5f4438]
- Updated dependencies [3187ace]
- Updated dependencies [38e5253]
- Updated dependencies [38e5253]
  - @nocobase/app-plugin-authentication@0.1.0-beta.20
  - @nocobase/db@1.0.0-beta.13
  - @nocobase/app-server@1.0.0-beta.23
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.16

### Patch Changes

- 43592e9: Support users.initialAdmin credentials for fresh installations, preserving legacy defaults when omitted and assigning root permission to the configured administrator without resetting existing accounts.
- Updated dependencies [43592e9]
- Updated dependencies [43592e9]
  - @nocobase/app-plugin-authentication@0.1.0-beta.19
  - @nocobase/db@1.0.0-beta.12
  - @nocobase/app-server@1.0.0-beta.22

## 0.2.0-beta.15

### Minor Changes

- 64b3fdb: Separate authorization services from application integration: the library provides decisions, permission-set and access-rule services, store contracts and handlers; the application plugin owns database adapters, migrations, identities and management UI.

  Add configurable root and default permission sets, protected-set metadata, transaction-bound service APIs, and integration with user management and Hub roles. Add database authorization for explicitly registered collections through Repository policies, plus a runnable example plugin.

  Provide a permission-set workspace with routed editing and user assignments, nested resource groups, field and record-scope controls, and a permission inspector. Localize management UI and request-specific resource labels. Application routes may declare signed-in access without a page grant.

  Migration ownership changes inline the existing table definitions in the application plugin. This changes the checksums of previously executed migrations; upgrade compatibility must be resolved before deploying to an existing database.

- 64b3fdb: Separate business resource declarations from underlying handler registration through `resourceTypes`. Remove transitional registration aliases and legacy title decoding. Store rule record IDs directly in each action's JSON, preserving independent named scopes without auxiliary record tables. Initialize the sales example and Hub permission titles directly in their final form, without development-version upgrade scripts.
- 64b3fdb: Return translation descriptors for authorization options and translate them on the client. Language changes update resource, action, group, scope and subject labels without reloading permission data or discarding edits. Rule plugins expose their resource titles in client locales.
- 64b3fdb: Add independent Policy-shaped relation permission declarations and immutable fluent builders, resolve target record scopes, and require explicit relation grants when narrowing repository API policies. Extend the sales authorization example with delivery-team associations, nested delivery checks, many-to-many collaborator notes, and an interactive relationship editor.

  Replace the business resource and collection/page declaration factories with callback-based authorization resources and reusable database permissions. Bind configuration keys at the action boundary, retain direct registration, and migrate the sales example without changing persisted grant or rule shapes.

  Move record access registration to the authorization core, add portable defineRecordAccess declarations, and consume repository-input FilterAst values only in the DB adapter. Migrate the sales example and policy selectors to generic resource references.

  Remove obsolete Business-prefixed public contracts and unused page/registry-bound builder entry points. Keep resource grant construction internal to the authorization package.

  Remove directional input/output objects from database grant fields. Use field lists or '*' per action, reject obsolete object-shaped grants, and update examples, documentation and tests. Request field directions remain supported.

- 64b3fdb: Support entry-level parent references for settings routes contributed by different plugins. Preserve route ownership and localization while resolving nested groups independently of plugin order.

  Split default access, sharing rules and restriction rules into application plugins that own management endpoints, stores, migrations and UI. Keep pure authorization rules and Store contracts in the authorization library and move permission-set management HTTP handlers to the application plugin. Update all application templates to explicitly compose the new plugins. The migration ownership change assumes a fresh installation.

- 64b3fdb: Add business-action authorization middleware for existing Repository route definitions. Intersect request constraints with endpoint policies, reject incomplete multi-scope shortcuts, and demonstrate project queries and editing in the authorization example. The example's project edit now uses `salesProjects:updateOne` with Repository input/output and 404 for out-of-scope targets.

  Document when to use generated CRUD versus custom business handlers in the authorization development Skill. Remove the separate authorization example Skill and its package publication entry.

  Remove the collection-aggregated `authz.db.repositories` adapter and its public types. Use `authz.db.authorizeRepository` with explicit business-action mappings for generated Repository routes.

- 64b3fdb: Add composed business operations with named data scopes and categorized business and administration groups. Permission and rule editors expose only this catalog; page, collection and custom resource handlers remain internal authorization targets.

  Enforce per-operation default access, sharing and restriction scopes while preserving field permissions. Return resolved underlying decisions and repository policies for inspection and execution.

  Use translation descriptors for permission titles, integrate permission-set assignments into user management, and demonstrate independent project, quote and order scopes with direct and team-based assignments.

- 64b3fdb: Support registered authorization subject selectors with permission-checked search, pagination, and name resolution. Share the dynamic picker across permission-set assignments, sharing rules, and restriction rules, and integrate the existing user service.
- 64b3fdb: Add composable, typed authorization builders with plugin-owned page and database grants, immutable scopes, and record-access policy registration. Support portable build/reference/register APIs and pure permission-set and rule DSL builders. Convert the sales example and its per-table seed data to shared fluent declarations while preserving authorization behavior.

  Separate page entry permissions from business data operations. Expose registered pages independently in permission sets and the inspector, and restrict business composition to database grants.

- 64b3fdb: Remove Refine from client authorization checks. Use `AuthorizationClient.can({ resource, action })` instead of the removed two-argument signature, and import `useCan` from `@nocobase/app-plugin-authorization/client`. Migrate page guards, navigation, and notification visibility while preserving session isolation and realtime permission invalidation.

  Remove the Refine access-control configuration and legacy global authorization client accessors. Resolve the application-owned client through `useAuthorizationClient()` or `authorizationClientToken`. Settings actions now revoke stale access immediately; route checks no longer bypass the authorization page or translate Refine CRUD action names.

  Unify route authorization under `authz: 'skip' | { resource: { type, id }, action }`. Normalize default rules during registration and share them across page guards, navigation, permission discovery, and inspection. Remove the legacy `access` field and string resource adapter.

  Limit settings action checks to the actions each page uses, keep the permission-set action helper internal, and avoid rebuilding navigation twice when selecting a route.

- 64b3fdb: Unify grantable resource registration through getResource(type).items and separate recursive display groups. Move authorization settings to module-qualified items under the built-in settings resource, replace the database collections registration entry point, and preserve page navigation groups in the resource picker. Existing authorization settings grant records are not migrated.

  Replace the permission-set list and separate detail view with a collapsible, searchable sidebar and routed permission configuration and user-assignment tabs. Keep edits in the workspace with save/discard controls and protected-set restrictions. Present registered resources in an expandable tree with searchable field configuration in a local floating panel, and toggle simple permissions directly between full access and no grant.

- 64b3fdb: Add a paginated subject permission overview with grouped resource matrices, scope and field details, and structured authorization reasons. Reuse built-in rule lists within each authorization scope to avoid repeated database reads during batch inspection.

### Patch Changes

- 64b3fdb: Run permission assignment revocation and replacement in a transaction, hold protected permission set locks before reading assignments, and notify permission changes only after commit. Concurrent removals can no longer delete the last active administrator assignment.
- 64b3fdb: Integrate source-qualified database authorization and native relation policies with AI data services. Preserve explicit route group extensions, translated resource search, Hub ownership checks, API key cleanup, and protected permission-set assignments across user deletion. Update shared application guidance for the split authorization plugins.
- 64b3fdb: Document business authorization development, scope-rule configuration, inherited subjects and server enforcement in the published Skills, with application-level guidance to select the authorization workflow. Make installed Skills self-contained with client integration, code-versus-seed decisions, complete API contracts and the current sales collaboration and delivery examples.
- 64b3fdb: Keep page and business permission categories visible before resources are defined, with localized guidance for asking AI to develop the model and configure initial permissions. Expose the page catalog even without server-registered pages so client-declared page permissions remain configurable.
- 64b3fdb: Remove obsolete database field editors, user-directory helpers, and unused authorization management components. Preserve underlying grant policies when saving permission sets, share scope labels across rule plugins, and centralize unsaved-change handling in the permission workspace.
- 64b3fdb: Separate permission-set assignment management from CRUD, use one configure permission for default access, and register an independent permission inspector with its own options and subject selection endpoints. Reflect the operations in management controls and the user inspection shortcut.
- 64b3fdb: Support settings navigation order across plugin contributions. Place the authorization inspector after rule management and align authorization page headings with other settings pages.

  Each rule plugin owns its shadcn primitives instead of importing them from the authorization management API.

- 64b3fdb: Disable rule creation and show setup guidance when no eligible business resources are defined. Remove fallback raw resource IDs and free-form action inputs from management editors.
- 64b3fdb: Focus authorization Skills on designing and implementing application business permissions. Consolidate repeated API guidance, add a policy-bound transactional workflow example, require model development and accompanying business permission configuration according to each requested change, and correct seed imports and optional-rule examples.
- 64b3fdb: Install page authorization automatically alongside permission sets and database authorization in createAppAuthorization. Remove explicit pages() installation from application configuration; the Default, Examples and Hub templates now configure only optional access-rule plugins. Page grants and route access behavior remain unchanged.
- 64b3fdb: Use consistent shadcn selects, checkboxes, and search inputs throughout authorization settings, including filter groups and scope drawers.
- 64b3fdb: Align all five authorization settings pages with the default access page's full-width layout, title, description, and spacing, while retaining the permission-set workspace's collapsible sidebar and internal scrolling.
- 64b3fdb: Carry optional localized display titles on authorization sources and render inspection explanations from returned decisions. Remove the hard-coded rule-plugin pipeline, plugin-name labels and separate permission-set title catalogue; preserve explanations from custom plugins.
- 64b3fdb: Declare built-in administration resources with the authorization fluent builder and separate their registration and record-access validation from application composition. Remove redundant page-action validation already enforced by the resource registry.
- 64b3fdb: Match inspector operations to the permission-set and default-scope action styling, with equally sized status icons and consistent spacing. Deduplicate grant explanations by source identity while preserving user-context requirements and full technical decisions.
- 64b3fdb: Mark inspector resource groups as configured only when their own resources have matching configuration, instead of marking every group sharing the same resource type. Preserve wildcard and unrestricted indicators.
- 64b3fdb: Add a configured-resources filter to the permission inspector, applying it before pagination while preserving action column positions and unrestricted access.
- 64b3fdb: Explain inspected business operations using a concise result, deduplicated permission-set names and named data scopes. Show the inspected subject's name, collapse effective filters and fields, and keep underlying checks and raw output in one technical section. Simplify redundant Boolean conditions only for display.
- 64b3fdb: Unify custom record-scope editing around native DB filter nodes, with nested AND/OR groups, typed scalar values, and consistent empty-group validation across permission sets and access rules.
- 64b3fdb: Move default user permission-set integration into the Users plugin and remove duplicated template providers. Add application-owned preset title metadata for client-side localization without overwriting custom names. Preserve Hub's custom role scope and share searchable assignment selection between user creation and editing.
- 64b3fdb: Prevent the permission management API from renaming protected permission sets or renaming other sets onto protected keys. Default permission sets still allow title and permission updates.
- 64b3fdb: Remove unused resource-handler group registries and item grouping metadata. Derive page display groups exclusively from client navigation routes, including pages also registered by the server, while keeping business resource groups separate.
- 64b3fdb: Display settings permissions as grouped module rows with individually labeled action toggles and module, group, and filtered bulk selection. Keep database permissions in the existing matrix.
- 64b3fdb: Show default access in a grouped full-width table with inline scope updates and URL-addressable drawer configuration and edit sharing and restriction rules in URL-addressable drawers with visible scope sections and unsaved-change confirmation.
- 64b3fdb: Move workflow and schedule settings and detail routes to the read actions of system administration resources, grouped under Automation, instead of ordinary page permissions.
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
- Updated dependencies [64b3fdb]
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/app-server@1.0.0-beta.21
  - @nocobase/app-plugin-authentication@0.1.0-beta.18
  - @nocobase/db@1.0.0-beta.11
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.14

### Patch Changes

- 9628cdd: Improve workflow and scheduler management pages with consistent layouts, filters, tables, and switches. Keep page layout and UI components local to their owning plugins, and align authorization pages with the same layout conventions.

  Normalize workflow and execution URLs under `/settings/workflow` and scheduler URLs under `/settings/schedules`, retaining the automation menu group without adding it to URLs. Update scheduler target links and the examples homepage entry. Use bookmarkable workflow/run child routes, preserve queries and browser history, and link execution detail titles to their workflow.

  Improve the workflow execution canvas with reorganized run controls, fullscreen viewing, terminal edge markers, direct empty-branch connections, and theme-aware styling. Unify node dialogs with consistent titles and close controls, collapsible descriptions, execution results and status colors, and explanatory states for unexecuted nodes.

- Updated dependencies [c84bfe8]
- Updated dependencies [e9da3c2]
  - @nocobase/db@1.0.0-beta.11
  - @nocobase/app-server@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@0.1.0-beta.18

## 0.2.0-beta.13

### Patch Changes

- 365a9fe: Complete English and Chinese translations for authentication, route feedback, authorization, shared controls, File and Notification Registry components, and development examples. Use concise semantic keys consistently for the new translations. Resolve AI Registry copy from the active language and localize development navigation and section headings. Translate MCP configuration guidance, tool drawer labels, and transport descriptions.
- 365a9fe: Match translated resource names when searching permissions, preserve the pagination slot across locales, and retranslate stored upload errors when the language changes.
- Updated dependencies [d4ca00e]
- Updated dependencies [60fa139]
- Updated dependencies [24e771f]
- Updated dependencies [60fa139]
- Updated dependencies [26ac480]
  - @nocobase/app-client@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@0.1.0-beta.17
  - @nocobase/db@1.0.0-beta.9
  - @nocobase/app-server@1.0.0-beta.18
  - @nocobase/authorization@0.1.0-beta.7
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.12

### Patch Changes

- 028dd7c: Use host-provided peers for shared database types, authorization errors, service tokens, cache registries, and repository filter metadata. Declare their production providers in all application templates so deployments with automatic peer installation disabled retain the required runtime packages. Document the provider contract for generated plugins.

  Existing applications upgrading these packages must add compatible versions of their required shared peers to production dependencies: @nocobase/db, @nocobase/service-provider, @nocobase/repository-input, @nocobase/authorization, @nocobase/caching, @nocobase/i18n, and @nocobase/queue for the standard server stack, plus @nocobase/ai-employee when using its plugin. Update the lockfile and verify the production install; peer declarations do not remove incompatible historical versions automatically.

- Updated dependencies [028dd7c]
  - @nocobase/app-client@1.0.0-beta.17
  - @nocobase/app-plugin-authentication@0.1.0-beta.16
  - @nocobase/app-server@1.0.0-beta.17
  - @nocobase/authorization@0.1.0-beta.7
  - @nocobase/db@1.0.0-beta.8

## 0.2.0-beta.11

### Patch Changes

- 1fea79a: Refresh permission snapshots, navigation, and route guards when sessions or permissions change, and discard obsolete permission responses without requiring a browser reload. Support explicit type:id domain resources in client access checks without rewriting their actions.
- Updated dependencies [415d763]
  - @nocobase/app-server@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@0.1.0-beta.15

## 0.2.0-beta.10

### Patch Changes

- a60decd: Require an explicit absolute baseDir for Server plugins and resolve migrations, seeds, jobs, and package metadata from the loaded plugin copy. Generate and validate database task manifests during builds so TypeScript and JavaScript share source checksums, with verified legacy JavaScript history conversion and synchronized plugin scaffolding and application templates.
- 1a85a86: Add breadcrumb labels to plugin routes so nested pages show their navigation path.
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1a85a86]
- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7
  - @nocobase/app-plugin-authentication@0.1.0-beta.14
  - @nocobase/app-client@1.0.0-beta.16
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.9

### Minor Changes

- e3fa827: Add reusable user administration and Hub-scoped role-based authorization. Authentication now supports disabled accounts, transaction-aware administration, stable duplicate-identity conflicts, Session revocation, and immediate Realtime disconnects. Authorization supports protected Permission Sets, atomic scoped assignment replacement, and Client permission invalidation. The Users page supports protected role options, readable multi-role editing, explicit unassigned states, and a distinction between direct roles and authenticated-user defaults; password reset and database Session revocation share one transaction. The default App exposes its direct Authorization Permission Sets as application roles while keeping System administrator changes in Authorization. The Hub defines Administrator, Operator, and Viewer roles, batch-loads their user assignments, enforces every Hub and user-management action on the server, protects the final enabled Administrator, and hides unauthorized Client controls. Both templates register the reusable Users plugin; Hub exposes Applications, User management, and a read-only role matrix directly in its control-plane navigation, while the default App keeps Users in Settings. Only the Hub template receives Hub roles, disables public sign-up, and omits ordinary App Settings, workflows, notifications, and example plugins.

### Patch Changes

- Updated dependencies [e3fa827]
- Updated dependencies [c3e02bf]
- Updated dependencies [0a3fa83]
- Updated dependencies [1d042c0]
  - @nocobase/app-server@1.0.0-beta.9
  - @nocobase/authorization@0.1.0-beta.4
  - @nocobase/app-plugin-authentication@0.1.0-beta.10
  - @nocobase/app-client@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.4

## 0.2.0-beta.8

### Patch Changes

- 52d1107: Resolve the shared UI packages through the workspace catalog: `@base-ui/react`, `class-variance-authority`, `clsx`, `lucide-react`, `shadcn`, `tailwind-merge`, and `tw-animate-css`.

  Every package already agreed on one version for each of these — the catalog is what keeps them agreeing. A range edited in one manifest and not the others would otherwise put two copies of a UI primitive into an application's bundle, which is the kind of drift nothing reports until a component behaves differently depending on which plugin rendered it.

  Peer dependencies use `catalog:` too. `pnpm pack` resolves it before publishing, so a consumer still reads an ordinary range.

- 52d1107: Declare the packages each plugin's browser code imports as peer dependencies, so an application that installs the plugin can resolve them while a server deployment installs none of them.

  A plugin's `client/` is not bundled by the plugin: `build` is `tsc`, so `dist/client/*.js` keeps its bare imports and the consuming application's Vite build resolves them. That application has only what the published manifest declares, and npm does not publish `devDependencies` — so a client import declared only there fails with `Could not resolve "…"`. `sonner` and `@xyflow/react` both shipped that way. Ten of these plugins appeared to work only because `app-template-default` happened to declare the same package for its own use; `@nocobase/app-plugin-hub`'s CodeMirror imports had no such coincidence and were unresolvable wherever it was installed.

  Peer dependencies are what satisfy both sides. An application installs one shared copy, and a deployment — which sets `autoInstallPeers: false` — installs none, so packages a server never requires stay out of it. Each keeps a matching devDependency so the workspace still resolves it and the version used here stays pinned. None is marked `optional`: an optional peer is not auto-installed anywhere, including in the application that needs it.

  `create-plugin` emits the same shape and its generated `AGENTS.md` teaches it, so a plugin created tomorrow declares its browser packages as peers rather than repeating the mistake.

- 52d1107: Declare each peer dependency once, dropping the devDependency that used to accompany it.

  The pairing was required on the grounds that a peer range is wide enough for development to drift off this repository's copy. It is not: pnpm installs a peer and links it into the plugin's own `node_modules`, resolving `workspace:^` to the same package `workspace:*` would. A plugin with the devDependency removed still links, typechecks, builds, and tests against it — verified against a clean install with every plugin's `node_modules` deleted first.

  What remained was a second declaration that changed nothing and had to be kept in step with the first. `pnpm peers:check` no longer asks for it, and `create-plugin` no longer emits it.

- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
- Updated dependencies [52d1107]
  - @nocobase/app-plugin-authentication@0.1.0-beta.9

## 0.2.0-beta.7

### Patch Changes

- 90a4903: Replace the composite application transport with application-owned `ApiClient` and `RealtimeClient` services. Client plugins, examples, and application templates now use object-style HTTP request options through the shared API client, while realtime subscriptions resolve their dedicated WebSocket client.
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [a864497]
- Updated dependencies [a864497]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
- Updated dependencies [90a4903]
  - @nocobase/db@1.0.0-beta.3
  - @nocobase/app-server@1.0.0-beta.7
  - @nocobase/app-client@1.0.0-beta.10
  - @nocobase/app-plugin-authentication@0.1.0-beta.7

## 0.2.0-beta.6

### Patch Changes

- 813da59: Declare browser-only packages as devDependencies rather than dependencies, and make `react-i18next` an optional peer of `@nocobase/i18n` provided by `@nocobase/app-client`. Client code is bundled by the consuming application, so these entries did nothing for the bundle while `dist/package.json` pulled every one of them into the server deployment to be installed and never required.
- Updated dependencies [8d88ff4]
- Updated dependencies [43d5bf0]
- Updated dependencies [813da59]
- Updated dependencies [cee3251]
  - @nocobase/app-server@1.0.0-beta.6
  - @nocobase/app-client@1.0.0-beta.9
  - @nocobase/app-plugin-authentication@0.1.0-beta.6
  - @nocobase/db@1.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.5

### Minor Changes

- 6f9b399: Rewrite the template's agent and human documentation around building an application rather than developing a plugin. `README.md` now describes the project structure, how to run it, and what each of its own pnpm scripts does; `AGENTS.md` describes how to build a feature — pages, shadcn/ui components, endpoints, database access, migrations, and translations — and routes to a new `skills/nocobase-app-development/` skill whose references carry the detail. The nested `client/AGENTS.md` and `server/AGENTS.md` are rewritten to match: the server guide previously told agents to put new domain APIs in a plugin package, the opposite of what an application scaffold should say, and the client guide was largely about a `client-old/` directory that no longer exists.

  The page-to-sidebar path is now written down. Declaring a route makes the URL work but leaves the page out of navigation, which needs a Refine resource registered in `client/service-provider.ts`; the documentation previously described only the route half, so a page added by following it would have been unreachable from the sidebar. The guidance also now separates the directories business code belongs in from the framework scaffolding the template replaces on upgrade, and asks that both be updated together when an application changes that structure.

  The authorization Skill moves from `@nocobase/authorization` to `@nocobase/app-plugin-authorization` and is renamed `nocobase-app-plugin-authorization`. Skills synchronize from registered plugins, so one published by a library could never reach an application; its example also imported `@nocobase/authorization/database`, which an application does not depend on, and now imports the types the plugin re-exports.

  The guidance now points at the plugins an application already has. A prompt asking for approvals, notifications, or per-user record access was answerable only by building those from scratch, because nothing told an agent that `app-plugin-workflow`, `app-plugin-notification`, and `app-plugin-authorization` are installed and publish their own Skills — `.agents/skills/` was described only as generated output not to edit. Server route guidance also covered `can()` but not `authorize()`, so an ownership rule like "a salesperson sees only their own customers" had no documented path other than filtering rows in memory after fetching them, and scheduled work had no guidance at all.

  Application-owned migrations now reach the build. `database/migrations` and `database/seeds` exist in the template, and `tsconfig.server.json` compiles `database/**/*.ts`, so a migration an application writes is typechecked and emitted to `dist/database/` — which `scripts/build-server-dist-package.mjs` already expected to find. `pnpm migrate` applied such a migration before this change, but `pnpm build` silently dropped it. The unreferenced `tsconfig.migrations.base.json` is removed.

  `app-template-hub` receives the same framework-level change, since it is the same application scaffold with a different product identity: the rewritten documentation and the `nocobase-app-development` Skill, `CLAUDE.md`, and the migration build fix, which it had the identical version of. The repository `AGENTS.md` now records that framework changes to one template belong in the other by default, with the parts that stay template-specific.

### Patch Changes

- Updated dependencies [6f9b399]
  - @nocobase/authorization@0.0.1-beta.3

## 0.2.0-beta.4

### Minor Changes

- 174eab5: Consolidate the browser packages into `@nocobase/app-client`.

  `@nocobase/app-sdk` is gone; its API client now lives in `@nocobase/app-client` and is imported from there. `@nocobase/app-portal-sdk` is deprecated and keeps only what still has consumers: `NocoBaseClient` and the runtime configuration it reads, which exist to reach a v2 NocoBase server, and the route surface containers under `/routing`. Its ACL, auth, data, extension, i18n, and system-settings modules are removed, as is the route tree that `/routing` used to export alongside the surfaces.

  `@nocobase/app-client` gains `resolveAppBase()`, which reports the path the application is mounted at.

  Four plugins built their API client at import time instead of resolving it from the application's service container, so they could not see `api.baseURL` from the application configuration. They now resolve it, which means an application that configures a base URL gets one client rather than two that disagree.

  The injected browser global `NOCOBASE_PORTAL_BASE` is renamed to `APP_BASE_PATH`. Its value has always been the `APP_BASE_PATH` environment variable, and the old name grouped it with the settings that address a v2 NocoBase server. Those keep their names. A client and the server that serves it must be upgraded together.

  `@nocobase/app-plugin-data-provider` is removed. It forwarded the Portal data provider, and applications built on the current client runtime do not use it.

  The Hub template is rebuilt from the default template and now runs the same client and server stack as every other v3 application. Its `/api/apps` endpoint and its v2 API proxy are gone, so a hub's `.env` no longer configures them.

  The Portal SDK's template compatibility check is removed with the rest: it had been disabled behind a constant, and its install script cost every generated project a `pnpm-workspace.yaml` `allowBuilds` entry it did not need. `createPortalViteConfig` no longer takes the plugin that injected it.

- 1527426: Declare identity-sensitive runtime packages as peer dependencies of every plugin.

  A plugin used to list `@nocobase/app-server`, `@nocobase/db`, `@nocobase/service-provider`, `@nocobase/i18n`, `@nocobase/queue`, `@nocobase/app-portal-sdk`, and the plugins it builds on among its `dependencies`. Each of these carries state that only works while exactly one copy of the module exists in the process: `ServiceContainer` keys its bindings by the token object itself, React contexts match only the provider created from the same module, and `@nocobase/queue` registers job classes into a global `Locator`. A `dependencies` range lets a package manager install a second copy to satisfy it, which splits that state.

  The monorepo could never show the problem, because `workspace:` links every consumer to one directory. It appears once a plugin is installed from a registry into an application, and it appears at runtime rather than at install time: a service that is registered reports `Service "..." is not registered`, or a context reads `undefined` under a mounted provider.

  Each of these packages is now a peer dependency paired with a devDependency. The peer is the published contract that makes the installing application provide the single copy; the devDependency pins this repository's copy for development and tests, which the deliberately wide peer range does not. Applications built from the templates are unaffected — they already install every one of these packages directly, which is what satisfies the new peer ranges.

  `pnpm plugin:create` generates the same shape, and `pnpm peers:check` enforces it in CI.

### Patch Changes

- Updated dependencies [174eab5]
- Updated dependencies [ab7b341]
- Updated dependencies [1527426]
- Updated dependencies [174eab5]
  - @nocobase/app-client@1.0.0-beta.6
  - @nocobase/app-server@1.0.0-beta.4
  - @nocobase/app-plugin-authentication@0.1.0-beta.5
  - @nocobase/db@1.0.0-beta.2
  - @nocobase/authorization@0.0.1-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.3

### Minor Changes

- ac3f033: Export every server plugin from its package's `./server` entry point, and update application composition, plugin discovery, and generated plugins to use the unified entry point.

### Patch Changes

- fb1a752: Unify Client and Server application composition around the explicit `serviceProviders` contribution and rename Client React tree contributions to `reactProviders`.

  Replace Client bootstrap modules with application-owned ServiceProvider lifecycle hooks, make the default Client start through `ClientApplication` and render through the Browser host, and update built-in plugins and runtime inspection to the new static contribution protocol.

- Updated dependencies [fb1a752]
- Updated dependencies [948304d]
- Updated dependencies [78cf0a2]
- Updated dependencies [ac3f033]
- Updated dependencies [fb1a752]
- Updated dependencies [ac3f033]
- Updated dependencies [78cf0a2]
- Updated dependencies [fb1a752]
- Updated dependencies [fb1a752]
  - @nocobase/app-client@1.0.0-beta.5
  - @nocobase/app-server-kit@0.1.0-beta.3
  - @nocobase/app-plugin-authentication@0.1.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.2.0-beta.2

### Patch Changes

- ce4eab8: Add a focused ServiceProvider plugin example with a tokenized heartbeat
  service, lifecycle management, and an HTTP status route. Pass the Application
  directly to providers and standardize service access through `app.container`.
- 7cdffbd: Replace separate API and root route arrays with one ordered `routes` contribution array. Route factories now receive the Application, create and return their own Hono router, and are mounted automatically at `/api` or the application root according to their definition.

  Standardize plugin server modules around `providers/index.ts` and `routes/index.ts` collection entries, `services/` domain implementations, and a stable `tokens.ts` public contract.

  Generated plugins now declare conventional database and queue contribution directories by default. Missing optional directories are ignored until executable migrations, seeds, or jobs are added.

  Generated plugins now include an App-facing starter Agent Skill under the package's `skills/` directory. Plugin registration and skill synchronization copy these package-owned Skills into registered applications' `.agents/skills/` directories.

  Unify Client page contributions behind one `routes` loader. Plugins now use `defineAppRoutes()` and `defineSettingsRoutes()` to add child Routes to the application's two built-in Client Routes, mirroring how Server plugins use `defineRootRoutes()` and `defineApiRoutes()` with the built-in Hono routers.

- 7cdffbd: Add explicit `server/plugin.ts` definitions for Providers, API routes, root routes, database sources, and queue jobs. Register routes in a dedicated Application phase after Provider boot, add reusable HTTP and runtime composition helpers to their owning packages, and remove the default template's duplicate runtime layer and legacy plugin discovery contract.
- Updated dependencies [b049266]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [ce4eab8]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
- Updated dependencies [7cdffbd]
  - @nocobase/app-client@1.0.0-beta.4
  - @nocobase/app-server-kit@0.1.0-beta.2
  - @nocobase/app-plugin-authentication@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.0
  - @nocobase/app-database@0.0.1-beta.1

## 0.2.0-beta.1

### Minor Changes

- 062f5b1: Add `settings` to `defineClientPlugin`, a fourth contribution type alongside `bootstrap`, `routes`, and `providers`. A plugin points it at a module that default-exports an array of setting definitions, or a function of the plugin options returning one, and each entry becomes a page in the application's settings centre.

  An entry is either a page — `id`, `title`, an optional `icon` and `access` rule, and a `pageLoader` — or a group that carries an icon and title once for a set of pages. Ids are single URL segments and nesting comes from the tree, so a page under a group is served at `/settings/<group>/<page>`, and a plugin contributing one page declares it without a group and gets `/settings/<id>`. Groups nest one level. Settings and routes share one path space, so a route and a page that would mount at the same address fail resolution with both identities named.

  The default template renders the settings centre, reusing the application shell's chrome — brand, sidebar collapse, theme, and user menu — with `Back to app` where the workspace label sits and no gear pointing at itself. The left rail collapses by group the way the product sidebar does. A page whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either, and a group whose pages are all denied disappears with them. A setting whose `access` rule is denied is left out of the navigation and cannot be reached by its URL either. Authorization's four administration pages now arrive this way, at the URLs they already had, and no longer appear in the product sidebar.

  `client:inspect` gains `--type settings`, and `pnpm plugin:create` scaffolds a `client/settings.ts` entry.

- c8f38c8: Register client plugins explicitly in the application's `client/plugins.ts` instead of discovering them from `nocobase.plugins` through a Vite virtual module.

  Each plugin now ships a `client/plugin.ts` descriptor, exported as `./client/plugin`, that declares its bootstrap, routes, providers, and route component overrides. An application composes them with `defineClientPlugins([...])`, where array order is bootstrap order and a plugin is enabled by being present. The entry is real, type-checked application source: it can be read, diffed, and edited, and Vite reloads it like any other module.

  Plugins can also accept options. `defineClientPlugin` takes an options type that reaches the bootstrap context, the routes and providers factories, and the route component overrides, so an application can pass a custom login page or a notification label at registration.

  `@nocobase/app-plugin-registry-example` only drops its now-unread `nocobase.plugin.client` manifest field; it contributes no client extensions.

- 1a9732a: Re-export the client registration factory as the default from `client/index.ts`, so an application registers a plugin by importing `<package>/client` instead of `<package>/client/plugin`. `client/plugin.ts` still defines the factory and its `./client/plugin` subpath still resolves; the barrel simply re-exports it.

  Every plugin now declares `sideEffects: false`. An application imports the barrel, which also carries types, helpers, and components, and without that declaration a bundler must assume each of those matters and keeps them in the application entry chunk. With it, importing `<package>/client` costs exactly what importing `<package>/client/plugin` cost: the entry chunk is byte-identical for all eight plugins, where before it grew by 696 bytes for authentication and 88 for file.

  The declaration was checked rather than assumed: every client module's top-level statements are pure declarations, with no global assignment and no bare `import './x.css'`. The CSS imports under `app-plugin-workflow/registry` are copied as source by `registry materialize` and never bundled through `exports`. A plugin that later introduces a module-level side effect must drop the declaration.

  `@nocobase/app-plugin-workflow` additionally points `./client` at `./client/index.ts` rather than `./dist/client/index.js`, matching every other plugin. Consuming the built output made the barrel resolve to a stale artifact, which failed the build outright.

### Patch Changes

- Updated dependencies [062f5b1]
- Updated dependencies [c8f38c8]
  - @nocobase/app-client@1.0.0-beta.3

## 0.1.1-beta.0

### Patch Changes

- 0465323: Introduce the plugin-based authorization core and permission management UI. Replace the previous authorization API with composable core, database, permission-set, default-access, sharing-rule, restriction-rule, and page plugins; add route access metadata to the application client; publish and enable the authorization app plugin in the default template; and correct the Hub documentation to use the v3 Portal SDK package name.
- b269e38: Publish this package. It was marked private, so it never reached the registry even though the default template depends on it and enables it, which left `pnpm install` in a generated application failing with a 404.
- Updated dependencies [0465323]
- Updated dependencies [0465323]
  - @nocobase/authorization@0.0.1-beta.1
  - @nocobase/app-client@1.0.0-beta.2
  - @nocobase/app-server-kit@0.0.1-beta.1
