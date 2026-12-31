# @nocobase/app-plugin-users

## 3.0.0-beta.7

### Minor Changes

- 019d249: Let plugins declare user scope types with `declareUserScope()` while registering their providers, so commands can check conditions without starting the application. Department declares its leader and member conditions this way.

### Patch Changes

- Updated dependencies [454b686]
- Updated dependencies [0e2d7ef]
- Updated dependencies [0e2d7ef]
  - @nocobase/app-plugin-authorization@3.0.0-beta.7
  - @nocobase/app-plugin-api-keys@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.8

## 3.0.0-beta.6

### Minor Changes

- e1c7a62: Show a list with no records, no matching records or a failed first load as one centered message on the page instead of an empty table with a zero count. Clear filters and Retry sit under the message, and a failed load no longer offers actions that need the list. System settings › Users and › Runtimes use it.

  `@nocobase/app-client` exports `ListEmpty`, `ListNoResults` and `ListError`, with `page` and `inline` densities and default text in every built-in language. `DataTable` and `ListFeedback` render them and take `placeholder` for a page's own icon, title, description and density.

  An application generated from the template now scans the installed `@nocobase/app-client` for Tailwind classes, which it silently skipped before. An existing application merges the new `tailwind.config.mjs` to get these messages styled; see the upgrade Skill's list feedback checklist.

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
- Updated dependencies [1d01ef7]
- Updated dependencies [6ee5d95]
- Updated dependencies [e1c7a62]
- Updated dependencies [958bd4c]
- Updated dependencies [e9fb740]
- Updated dependencies [1952789]
- Updated dependencies [fc6a48b]
- Updated dependencies [fc4c63a]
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
  - @nocobase/app-plugin-notification@3.0.0-beta.6
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-api-keys@3.0.0-beta.5
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.3

## 3.0.0-beta.5

### Patch Changes

- 331eecc: Match the dropdown width of the searchable Mail filters and the user role selection to their fields.
- 7560ea9: Use type-only imports and re-exports for invitation results, public previews and acceptance inputs. Keep distinct acceptance results because only the server includes the user ID.
- Updated dependencies [4e47726]
- Updated dependencies [2632174]
- Updated dependencies [ac0b4d7]
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [b2b91d4]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [ea6cc25]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-plugin-notification@3.0.0-beta.5
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.4

### Patch Changes

- e075c27: Choose the leaders or members of the applicant's own department, or of one any number of levels above it, with a choice of what happens when nobody leads it. The people picker groups its menu, asks whom to preview for and shows how the people were found; flows spell out whom each step names, and an approval's activity shows how its people were found.
- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- f04a12b: Stop sending invitations and email notifications to placeholder addresses ending in `.invalid`, which accounts created by an authenticator without an email address carry.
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
- Updated dependencies [f04a12b]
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
  - @nocobase/app-plugin-api-keys@3.0.0-beta.4
  - @nocobase/app-plugin-notification@3.0.0-beta.4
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
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
- 3872359: Describe the people picker as adding people instead of conditions: the button is "Add people", each entry reads "1. Users with a role", and the empty state, hints and errors say that everyone listed is included.
- d37eb89: Explain that previewing users needs permission to view users when the user scope picker's preview is refused, instead of asking to try again.
- 98e3163: Let members who may only view users open a user from the Users list: the name links to a read-only User details drawer.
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
- Updated dependencies [05377a1]
- Updated dependencies [904f991]
- Updated dependencies [3900b4a]
- Updated dependencies [eac8722]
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
- Updated dependencies [67e148d]
- Updated dependencies [9e91683]
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-api-keys@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/mailer@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Patch Changes

- 33b859f: Clarify the Chinese copy of the invitation dialog, Account and security, Notifications and My mailboxes, and show a pointer cursor on the "Go to Preferences" and "Show runs" links.
- Updated dependencies [4e41770]
- Updated dependencies [98d78bc]
- Updated dependencies [5964de1]
- Updated dependencies [2ffe2ab]
- Updated dependencies [4e41770]
- Updated dependencies [5178479]
- Updated dependencies [482bff9]
- Updated dependencies [98d78bc]
- Updated dependencies [ccb5801]
- Updated dependencies [27f5398]
- Updated dependencies [bae9564]
- Updated dependencies [59fc924]
- Updated dependencies [e95ecfd]
- Updated dependencies [f45dcee]
- Updated dependencies [33b859f]
  - @nocobase/app-plugin-api-keys@3.0.0-beta.2
  - @nocobase/audit@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.26
  - @nocobase/app-server@5.0.0-beta.25
  - @nocobase/app-plugin-authentication@3.0.0-beta.2
  - @nocobase/app-plugin-notification@3.0.0-beta.2

## 3.0.0-beta.1

### Minor Changes

- 48d3a89: Allow user scope conditions to declare context requirements, validate them before resolution and limit picker choices to available conditions.

### Patch Changes

- 5879c10: Invitation emails choose their mailer at each invitation, so the first mailer added on System settings › Notifications, or a changed default, is used without a restart. `users.invitations.mailer` can be changed at runtime (it is writable and applies live), so System settings › Authentication can choose the invitation mailer.
- 85b372e: Isolate people from service accounts in user management, defer session changes until commit, and index active directory searches.
- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- 4efe5cb: Protect privileged and service accounts, restrict delegated role assignments and invitations, and protect passwords in operation receipts.
- a9d710d: Show required fields in the user form, the invitation dialog, the knowledge change proposal and the realtime example's new task form with the red required mark, and announce them as required to assistive technology.
- af5da5b: Signing out now leaves the signed-in pages as soon as the server confirms it, even when the next session read fails, and a password change that signs out other devices keeps this device marked current until its new session can be read. `useAuthentication()` adds `signedOut()`, `adoptSession(token)` and `pendingSessionToken`.
- 3b3e2a0: Fix invitation identity checks and concurrent state changes, large role filters, scoped account creation and preference updates. Clean up deleted users' preferences and direct role assignments.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
- 0609c74: Shorten the CJK name of the Users settings page to match the other System settings items: 用户 (zh-CN), 使用者 (zh-TW), ユーザー (ja-JP), and 사용자 (ko-KR).
- d1ce77c: `GET /api/users/{userId}` is now the CLI command `user get`, beside the other user commands, instead of a separate `users get`, and an API key holding users view is offered it.
- faca341: Fix invitation sign-in recovery, language and preference races, stuck retries in user actions and forms, empty single-role values, invitation limits, user scope picker issues and translations. `UserForm` is now loaded lazily, the public invitation lookup returns the password policy, and the unused data table search and view options components are removed.
- e7d8e31: Mark Name and Password as required on the invitation page and show its form errors in the language the visitor switches to; keep the account action confirm button off after a refusal the dialog cannot change, such as disabling the last superuser; and say that revoking sessions signs the account out on every browser and device.
- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [d1ce77c]
- Updated dependencies [c95f9f0]
- Updated dependencies [e5e13c9]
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
- Updated dependencies [a1191ca]
- Updated dependencies [eb81b81]
- Updated dependencies [343dc6b]
- Updated dependencies [af5da5b]
- Updated dependencies [3b3e2a0]
- Updated dependencies [6bd3106]
- Updated dependencies [cf23bfe]
- Updated dependencies [3cb65d3]
  - @nocobase/app-server@5.0.0-beta.24
  - @nocobase/app-plugin-api-keys@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@3.0.0-beta.1
  - @nocobase/app-plugin-authorization@3.0.0-beta.1
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.25
  - @nocobase/app-plugin-notification@3.0.0-beta.1
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/mailer@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 2.0.0-beta.32

### Patch Changes

- e7729f6: Pass the request language to account removal hooks, export `idsScope` for record scopes that match a set of IDs, and document using the Organization plugin instead of a separate department table.
- e7729f6: Keep the Users “My department” scope in sync with each person's primary department when live organization changes take effect.
- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [05117b1]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-notification@2.0.0-beta.22
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 2.0.0-beta.31

### Patch Changes

- 0eecfbe: Answer `400 INVALID_ARGUMENT` with reason `INVALID_USERNAME` and a field violation on `username` when creating a user, editing a user or accepting an invitation with a username that breaks the username rules, instead of a 500. The New user, Edit user and invitation forms now state the username rules under the field, check them before sending, show the server's refusal under Username, and explain a save whose result is unknown with a Retry action that sends the original input again. Only a retry refused for a reason that proves the first save was never made (an invalid or taken username, email or password) frees the form for a corrected save; any other refusal keeps the original operation key and points to the Users list. A reopened form asks to check the list before saving anew. The invitation page locks the details while an acceptance's result is unknown, retries only that request, and sends the invitee to sign in when the retry finds the account already created.
- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [85624f7]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.48

## 2.0.0-beta.30

### Minor Changes

- e2c9409: Let server plugins subscribe to user account disable, enable, and delete events after the change commits.
- de55a43: User management now invites people, resets passwords and deletes users from `/settings/users`. Holders of the invite grant get an Invite users dialog, which takes several addresses and the roles the new accounts get and shows each address's result with a link to copy when no email went out, and the open invitations under the list, each with Copy new link for its inviter, Resend email and Revoke. Revoking an invitation is now audited and logged as a security event. The dialog waits for the roles an invitation gives by default before sending and offers a retry when they fail to load, and the original inviter of an invitation with roles is offered Resend email and Copy new link only while they may still assign roles. The row menu adds Edit, Reset password, with a show-password button and the application's password length, where a retry after an unknown outcome sends the password first entered, and Delete, offered only when the application configured user deletion (`GET /api/users/options` now reports `deletionEnabled` and `passwordPolicy`) and never for the viewer's own account.

  The list shows the username and creation date, shows roles as labels with a "+N" for the rest, sorts by name, email or creation date, has a refresh button, and shows one card per user with a Sort menu on a phone. `GET /api/users` accepts `sort=email` and `sort=createdAt`, and the account service's list sorts by them.

  Confirmation dialogs no longer nest a paragraph inside a paragraph, forget the last error when reopened, keep their text while closing, and enabling a user is no longer styled as destructive. Errors name the actual reason, such as disabling the last account that holds a required role or a protected role, instead of saying the input is invalid, and an email or username conflict marks that field. The New user and Edit user forms use the list's read of the role options instead of reading them again and shows one error when they fail, explains when the viewer may create users but not assign roles, and the Edit user form no longer marks the roles as required. The roles hint mentions the access every signed-in user keeps when the application grants it. Emails are checked after trimming, the success message uses the saved name, and the Simplified Chinese status reads 已禁用 consistently.

### Patch Changes

- 8bc0034: Enforce the configured agent actions on direct requests to CLI routes and document how the Default template derives mail and user scope commands from the authorization catalog.
- 9432400: Allow personal and system API keys to read the user directory with an explicit sensitive permission. Keep account changes restricted to signed-in people and exclude directory access from quick selections and the read-only template.
- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- 87ac490: Rebuild the Preferences page in personal settings around a searchable language picker, color mode cards and theme preset previews, and save the color mode and theme preset to the signed-in account so they follow people across browsers and tabs. A language change now switches the interface only after it is saved, so a failure leaves everything in the previous language; switching shows a loading indicator instead of a blank screen. The personal settings dialog keeps its menu expanded when the sidebar is collapsed and scrolls as one column on phones, and the way back on a phone lists the personal settings pages.
- c86221c: Users are described by their email in role member lists and member pickers, instead of their username; a user without an email is still described by their username.
- b8f2103: Add user record scopes for self, department and non-protected accounts. Offer directory-dependent scopes only when relevant account attributes are populated. Document the page and action permissions of each rule plugin. Require a signed-in person for rule management, including previously ejected API routes. Support unified resource references in data rules and migrate rule administration permissions and user record scopes with rollback support.

  If you ejected any of the five Data rules pages from `@nocobase/app-plugin-authorization`, migrate the overrides in `client/overrides/` to the corresponding rule plugin (`@nocobase/app-plugin-authz-default-access`, `@nocobase/app-plugin-authz-sharing-rules` or `@nocobase/app-plugin-authz-restriction-rules`).

- b0bb42e: Separate the Users page from account actions, enforce record scopes on directory queries and account changes (including previously ejected write routes), and require a sign-in session for personal preferences.
- Updated dependencies [8bc0034]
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
- Updated dependencies [aa32ebb]
- Updated dependencies [31f20e4]
- Updated dependencies [585f28e]
- Updated dependencies [684ba17]
- Updated dependencies [87aa522]
- Updated dependencies [78ef556]
- Updated dependencies [8325ee5]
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
  - @nocobase/app-plugin-api-keys@1.0.0-beta.36
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/audit@0.1.0-beta.3
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/app-plugin-notification@2.0.0-beta.18
  - @nocobase/mailer@1.0.0-beta.4
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 2.0.0-beta.29

### Patch Changes

- 6ae54eb: Declare which configuration paths are writable, how changes apply, which paths are secret, and which fields each driver accepts. Export those declarations and path types in a value-free build manifest, and report fields that do not belong to the selected variant.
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
  - @nocobase/app-plugin-authorization@1.0.0-beta.46
  - @nocobase/app-plugin-notification@2.0.0-beta.17

## 2.0.0-beta.28

### Minor Changes

- 9ef3abd: Make the invitation page (`invite`) ejectable: its state and form are exported from `@nocobase/app-plugin-users/client` as `useInvitationPage`, `InvitationAcceptForm`, `InvitationLanguageSelect`, `InvitationLoginLink` and `InvitationProblem`. The plugin development Skill now says how a route that is public on purpose fits the ejectable route rules.
- c48fc3c: An application can take over a page or an API route it does not own. `nocobase plugin eject <package> <unit...>` copies a plugin's page or endpoint into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and generates the registrations in `client/overrides/index.ts` and `server/overrides/index.ts`; `--list`, `--status`, `--merged`, `--check`, `--sync` and `--remove` list, compare, record, verify, regenerate and undo. A route that cannot be ejected is overridden by a module written by hand under `server/overrides/_app/`.

  The server runtime definition accepts `apiRouteOverrides`: each route takes the place of the plugin or framework route with the same method and path, in place, or takes a single path under a catch-all route such as `/auth/*`. Start fails when an override matches nothing and when an endpoint is overridden twice, and `Application#overriddenApiRoutes` lists what was taken over. A client route component override keeps the route's presentation with `presentation: 'inherit'`.

  User management is the first plugin written this way: every endpoint is one route file built from `@nocobase/app-plugin-users/server/route-kit`, the Users list and the user form are thin pages built from exported hooks and components, the client is published as TypeScript source with declarations, and the package ships its server source. On a phone the Users list now keeps its table rather than showing a card per user. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`.

  The Default template wires both registration modules into its runtime and tests that every overridden route requires sign-in and that the directories match their registrations, with `requestOverriddenApiRoutesAnonymously()` and the `application` option of `renderWithApp()` from `@nocobase/app-testing`. The application, upgrade, plugin development and Users Skills describe the workflow.

### Patch Changes

- c6726f3: Draw every badge at one compact size close to shadcn's (22px high, 6px side padding, extra-small text), and draw status badges as a light ground with coloured text, without an outline. `size='sm'` is still accepted and draws the same badge.
- Updated dependencies [0709d4e]
- Updated dependencies [f4e2488]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/app-plugin-notification@2.0.0-beta.16
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 2.0.0-beta.27

### Patch Changes

- d42346c: Retire the Examples application template. `@nocobase/app-template-examples` is no longer published, and `create-app` drops the `examples` template alias, so `--template examples` no longer names a template; `default` is the open-source template. The Default template, the Skills shipped with the application, library and plugin packages, and the comments in the server, CLI and database driver packages no longer refer to the Examples template.
- 413c22b: Drag scope conditions to reorder them and allow pickers to keep role and record selection in multiple-choice mode.
- Updated dependencies [dd350ad]
- Updated dependencies [f9cda9a]
- Updated dependencies [246e624]
- Updated dependencies [d42346c]
  - @nocobase/app-plugin-notification@2.0.0-beta.15
  - @nocobase/app-server@5.0.0-beta.16
  - @nocobase/app-plugin-authentication@2.0.0-beta.29

## 2.0.0-beta.26

### Minor Changes

- bd2e80a: Add user scopes for choosing people: `userScopeServiceToken` resolves an ordered list of conditions (specific users, one or several roles, or a type another plugin registers, such as a department) into the enabled people it names, for a subject such as whoever starts the work when a condition is relative to a person, without duplicates and in configuration order, with clear errors for an unregistered type or a deleted role. `POST /api/users/scopes/resolve`, `GET /api/users/scopes/candidates` and `GET /api/users/scopes/types` serve it over HTTP, and the exported `UserScopePicker` edits a scope, with paged user search, reordering, a preview and phone layout; other plugins add their own condition types through `userScopeTypesToken`, and can offer one or several records, such as departments, with `UserScopeChoiceField`, the field the role condition's Multiple roles switch uses. Previewing a scope for someone other than the signed-in user requires `update` on that user.

### Patch Changes

- bba3c5b: On phones, the primary "New" action beside a list page's title (users and API keys) shows as a plus icon that keeps its full accessible name. The remove button on each chip of a multi-select is now named after the option it removes.
- bd93080: Show users as cards on phones and keep the user list's search, filters and sort on one toolbar row.
- Updated dependencies [047b455]
- Updated dependencies [35b5b3d]
- Updated dependencies [446e66c]
- Updated dependencies [dbf19f9]
- Updated dependencies [dbf19f9]
  - @nocobase/authorization@1.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.44
  - @nocobase/app-client@4.0.0-beta.17
  - @nocobase/app-plugin-notification@2.0.0-beta.14
  - @nocobase/app-server@5.0.0-beta.15
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.25

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- 91beb98: Use a shared TypeScript project graph for framework builds and keep incremental build metadata outside the published packages.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-plugin-notification@2.0.0-beta.13
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.24

### Patch Changes

- 888bca5: Configure audit body capture and additional redaction in application YAML. Body capture defaults to off, and target resolution can use any available context without reading disabled bodies. Application and route redaction use `{ fields, paths }`.
- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [c1f20c6]
- Updated dependencies [cf23bfe]
  - @nocobase/audit@0.1.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.42
  - @nocobase/app-plugin-notification@2.0.0-beta.12

## 2.0.0-beta.23

### Patch Changes

- 52d0b0d: Configure audit capture for application operations and send events to multiple named destinations, including JSON Lines files. Configuring a destination enables explicitly declared audit operations by default. Audit uses the application authentication settings for its trusted proxies and forwarded IP headers.

  The official templates assemble auditing with `AuditProvider` and ship the file driver. Custom application composition roots can add the provider and the audit configuration factory when they use audit routes or transports. Applications using only `@nocobase/app-server` can start without the audit package.

  Built-in audit operations store English default names and translation keys. The official templates load Repository labels in the viewer's language, and JSON Lines keeps the original event names. Separate labels identify assigning and removing permission sets and enabling and disabling users and keys.

- Updated dependencies [cc0bf33]
- Updated dependencies [4561d5f]
- Updated dependencies [87e3dac]
- Updated dependencies [52d0b0d]
- Updated dependencies [c12d990]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [1b92cdb]
- Updated dependencies [78bdca8]
- Updated dependencies [91a8ff2]
- Updated dependencies [87e3dac]
- Updated dependencies [9acf418]
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-notification@2.0.0-beta.11
  - @nocobase/audit@0.1.0-beta.0
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.41
  - @nocobase/app-client@4.0.0-beta.14

## 2.0.0-beta.22

### Minor Changes

- a6b9b74: The API keys plugin now ships its own pages: Personal settings › API keys lists a person's keys with what each can do, its expiry and last use, and rotates or revokes them; New key picks a key's permissions from the role editor's table limited to what the person holds (actions only a person may take greyed out with the reason, record scopes no wider than theirs, high-risk actions only after a warning), with templates and the Everything I can do, Read only and Clear quick settings, and shows the secret once with a copy button and a `curl` example; a key's read-only detail strikes through the permissions its owner has lost. An application replaces a page with `routeComponentOverrides` (`API_KEY_ROUTES`) or leaves them out with `apiKeys({ routes: false })`.

  Administrators can grant `settings:personalApiKeys/create` to an existing role to allow its members to create personal API keys, unless the application sets its own policy. The system settings page uses `settings:apiKeys` `read` and `manage`. A key that acts as its owner in full ("Same as me") is now refused with `SAME_AS_ME_DISABLED` unless the application sets `apiKeys.allowSameAsMe: true`; existing keys keep working. `GET /api/apiKeys/:keyId` answers a key with the permissions it lost (`lapsed`), `GET /api/apiKeys/objects/:business` the records a key may be limited to, and `GET /api/apiKeys` says in `meta` whether the caller may create keys. The authorization plugin adds `GET /api/authorization/permissionSets/grantableOptions`, the permission catalogue limited to what the caller holds, and `KeyPermissionEditor` (`loadKeyPermissionEditor` from `client/settings`), and its permission editor takes `builtInTabs`, human-only and lapsed actions, object footnotes and disabled scope options.

  Managing accounts is now a person's only: every action of the `user` resource is declared `humanOnly`, so no API key may be given one or take one. A new key's composite actions are pinned to the record scopes its maker holds when it is made (`GrantableAction.policy`, and filled in for a scope the request leaves out), so a key does not widen when its maker's roles do later. `GET /api/authorization/permissionSets/grantableOptions` lists only what the caller holds; a key's detail reads its catalogue, with the actions it lost, from `GET /api/apiKeys/:keyId/catalog`.

- a6b9b74: System keys act as no person: a record access can be declared `personal` (the built-in "records I own" and "records I created" are), and a key scope marked `personless` gets no records from default access or sharing rules that select by one, while restriction rules still apply; sharing rules refuse subjects a subject type keeps from being shared with (`filterShareable`), which the users plugin uses to refuse service accounts. Permission Sets can be protected by key prefix, so every process protects a system key's hidden set, including one another process created later.

  A system key's data scope may be limited to chosen records the person giving it can see (`GET /api/apiKeys/scopeRecords`, the permission table's "Selected records"), checked again on the server; every record or records of another person are refused. Permission changes are serialized per key and written with their activity in one transaction. Owners must be active members, and owners are told a week before a system key expires. Idle disabling follows the rule each key took when it was created or rotated, and rotating clears the last reminder. Managed keys are only viewed, disabled or deleted by administrators; notices to their manager are stored and delivered again until taken. `adopt` takes the key to adopt, keeps its own scope and runs in one transaction. The system key and members' key lists filter and page in the database. Permission check shows a key's state, what it covers and the records it keeps, refuses everything for a disabled or expired key, and opens from a personal key's detail too.

- a6b9b74: `notify()` writes to each person in the language they chose, as one send: the users plugin tells the notification plugin each person's language through the new `notificationUserLocalesToken`, and the user preferences service gains `getForUsers(userIds, key)`. A repeated `notify()` call returns the first send only when it is the same request (kind, people, data, target and source, with dates compared by their instant; data `notify()` cannot compare, such as a `Map`, is refused); another request under the same idempotency key, including a direct `send()`, fails with `IDEMPOTENCY_KEY_CONFLICT`. Channels can name the key the delivery log files a recipient under with `recipientKey()`, and web-push files each push under its device, so the delivery log finds every device's push. Saving the same personal notification choice from two places at once no longer fails.
- a6b9b74: Ship the User management pages with `@nocobase/app-plugin-users`: registering `users()` now adds the user list at `/settings/users`, the New user dialog and the Edit user drawer to the Accounts and permissions category of System settings, with the same paths, route names, page access and behavior the templates had. The client entry exports `USERS_ROUTE_ID`, `USER_CREATE_ROUTE_ID` and `USER_EDIT_ROUTE_ID`, so an application can replace any one of these pages through `routeComponentOverrides` while the others stay the plugin's, and exports `UserForm` and `RoleSelection` for replacement pages. The templates no longer contain their own copy of these pages. An application created from an earlier template removes its `settingsUsers` route entry, or turns its customized copy into a route override, before updating; otherwise `/settings/users` is registered twice.

### Patch Changes

- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- a6b9b74: Use the available width on settings pages, manage role names, copies, and deletion from the role list while configuring permissions in the adjacent panel, hide empty permission tabs, align user totals with pagination, and list Database under System.
- 1048669: Document how to create demo accounts with roles through the Users service in sample data, that `db reset` needs `db sample` afterwards to build service-registered sample data, and the primary key types of the lifecycle log tables.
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
  - @nocobase/authorization@1.0.0-beta.17
  - @nocobase/app-plugin-authorization@1.0.0-beta.39
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-notification@2.0.0-beta.10
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.21

### Patch Changes

- 761fb01: Preserve API request IDs when reporting failed account, push and demo operations through the application toaster.
- Updated dependencies [761fb01]
  - @nocobase/app-client@4.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.23

## 2.0.0-beta.20

### Minor Changes

- c74760f: Invitation emails are written in one language instead of every supported language. The language is chosen when inviting (`locale` on the invite endpoints, defaulting to the inviter's interface language and then the application's default), kept on the invitation and reused by resends. Only a language without email text falls back to the application's default language and English. The subject follows the email's language, and the expiry is formatted for that language and marked as UTC.

  The accept page opens in the invitation's language, offers a language picker, and stores the language on screen as the new account's language. Lookups return the invitation's `locale`, and accepting takes an optional `locale`. Projects' invite dialog gains an email language field. The notification template preview now renders each language separately. Traditional Chinese and Japanese wording and list separators are corrected.

  This adds the migration `202611110001_user_invitation_locale`, which adds a nullable `userInvitations.locale` column. Existing invitations keep a null language and use the resending person's language.

### Patch Changes

- 74f1bf8: The user locale provider no longer hides the application while an already known session refreshes. It keeps the last identity until the refresh answers and only hides the page to swap the language when the identity really changes (sign-in, sign-out or another account). A sign-up page with automatic sign-in turned off now shows its "Registration request submitted" result instead of being unmounted and showing an empty form.
- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38
  - @nocobase/app-plugin-notification@2.0.0-beta.9

## 2.0.0-beta.19

### Patch Changes

- efa464a: Keep a demo visitor's language choice in their own browser session instead of the shared demo account. Demo Mode now isolates the `i18n.locale` preference that the language switcher saves, replacing the unused `locale` key, and Users shares that key between its client and server.
- Updated dependencies [d88875e]
- Updated dependencies [57912f1]
- Updated dependencies [57912f1]
- Updated dependencies [57912f1]
- Updated dependencies [e1f584e]
  - @nocobase/app-server@5.0.0-beta.4
  - @nocobase/app-client@4.0.0-beta.10
  - @nocobase/db@1.0.0-beta.28
  - @nocobase/app-plugin-notification@2.0.0-beta.8
  - @nocobase/app-plugin-authentication@2.0.0-beta.20

## 2.0.0-beta.18

### Minor Changes

- 03fac04: Make the notification template page readable for administrators. Template details open in a drawer with an address of their own (`/settings/notifications/templates/:templateId`; older `?template=` links redirect), the filters form a compact toolbar showing display names, cards are grouped by category and open on click, and the copy avoids technical wording. Template registrations accept translation keys (`{ ns, key, defaultValue }`) for every administrator-facing field, translatable channel, channel type and source names, and a `localeMode` field; `combined` marks a message that carries every language, so the preview offers no language choice. Otherwise the preview starts in the interface language and lists language names. `NotificationTemplateView` text fields are now `string | { ns, key, defaultValue }`. The Users invitation and the notification example registrations are translated and the invitation declares `localeMode: 'combined'`.

### Patch Changes

- Updated dependencies [2d18eb2]
- Updated dependencies [03fac04]
- Updated dependencies [3642d82]
  - @nocobase/db@1.0.0-beta.27
  - @nocobase/app-server@5.0.0-beta.3
  - @nocobase/app-plugin-notification@2.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.20

## 2.0.0-beta.17

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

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
  - @nocobase/app-plugin-notification@2.0.0-beta.6
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 2.0.0-beta.16

### Patch Changes

- 215795d: Describe the optional identity guard when listing personal preferences in API and command-line documentation.
- 9601146: Describe the optional identity precondition for preference reads in the API and CLI documentation.

  Allow preference reads to use a caller-owned database transaction.

- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/app-client@4.0.0-beta.9
  - @nocobase/app-plugin-authentication@2.0.0-beta.19

## 2.0.0-beta.15

### Minor Changes

- 6507d01: Persist signed-in users' explicit language choices across browsers and devices, isolate language changes across identities, and expose validated recipient language resolution for background jobs. Accounts without a saved language use the application default; unowned legacy browser choices are not imported. Preference caches are now scoped to the application mount path and authentication session.

### Patch Changes

- 3681eb0: Provide a permission-protected, read-only notification template directory with synthetic previews that reuse business send renderers, plus application integration and source upgrade guidance.
- Updated dependencies [78bdca8]
- Updated dependencies [3681eb0]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-authorization@1.0.0-beta.36
  - @nocobase/app-plugin-notification@2.0.0-beta.5
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1

## 2.0.0-beta.14

### Minor Changes

- 4411984: Configure named application mailers once for password reset, user invitations and email notifications. App-server validates `mailers`, adds explicit environment mappings and a private startup snapshot, and registers a `MailSenderFactory` from which Authentication, Users and each email notification channel create their own exclusive sender and close it after stopping their own work, so closing one never affects another. Legacy inline senders, channel selection and standalone Auth, Provider factories and hand-composed hosts keep working without new arguments. New applications can send reset and invitation emails without installing Notification. Restart after changing email configuration; configuration reload does not hot-switch active senders.

### Patch Changes

- 4411984: Wait for invitation delivery bookkeeping even when closing the sender fails, and reuse the same shutdown promise for repeated calls.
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
  - @nocobase/mailer@1.0.0-beta.2
  - @nocobase/app-plugin-authorization@1.0.0-beta.35
  - @nocobase/app-plugin-notification@2.0.0-beta.4

## 2.0.0-beta.13

### Minor Changes

- 5a4ebe0: Allow new invitees to choose an optional username for sign-in, with inline conflict feedback that preserves their form and a secondary sign-in link below account creation.

## 2.0.0-beta.12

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
  - @nocobase/authorization@1.0.0-beta.16
  - @nocobase/app-plugin-authorization@1.0.0-beta.34
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-plugin-notification@2.0.0-beta.3

## 2.0.0-beta.11

### Minor Changes

- e3d9a52: Prevent overlapping form submissions with a shared submission controller and preserve operation identifiers across uncertain retries. Standard Repository writes can commit operation receipts atomically with business data and replay successful results for 24 hours after checking current access.

  New application templates require operation identifiers and install receipt storage and bounded cleanup. Existing applications must reconcile the provider, migration and copied form sources, migrate their callers, and then enable strict mode; updating dependencies alone does not activate protection. Custom actions must explicitly join the receipt transaction and provide current authorization and result visibility checks. Cross-connection and unadapted external side effects are outside this guarantee.

### Patch Changes

- Updated dependencies [451bf75]
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
  - @nocobase/app-client@4.0.0-beta.4
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/app-plugin-authorization@1.0.0-beta.33
  - @nocobase/db@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.15

## 2.0.0-beta.10

### Patch Changes

- 25e7bd3: Make Member a visible, editable creation default and honor explicitly empty role lists. Initialize new person accounts transactionally across existing creation paths. Preserve existing Member grants and users through a new transactional seed before removing the global assignment, without restoring later role removals. Keep protected administrators and authenticated account basics unchanged.

  Stop old account writers and upgrade Authentication, Authorization, and Users together before applying database tasks and reopening traffic. Existing applications must also merge the updated template user pages and translations; plugin upgrades do not replace application-owned source. Restore a database backup with matching old packages if rollback is required.

- Updated dependencies [25e7bd3]
  - @nocobase/app-plugin-authentication@2.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.32

## 2.0.0-beta.9

### Patch Changes

- d3d4c5d: Preserve standard settings list position across details and edits, display localized role names, and support scoped member configuration with a safe return destination. Keep unsupported workflow ordering static and document the shared navigation contract without changing stored permissions or business configuration.

  Provide contextual setup readiness components and a live required-role membership adapter in both templates, with typed unavailable states and safe configuration links. Guide builders to connect feature-specific initialization checks to authorized business services without startup scans, automatic grants or fabricated relationship defaults.

  Explain empty user and role lists when creation is unavailable, report the specific completed account action, and distinguish invalid requests and generic data conflicts from retryable failures without changing permissions or discarding input.

  Simplify user management to one edit drawer for basic information and roles, with underlined names as the edit entry and inline account controls, a searchable role picker, one atomic Save and shared leave guards. Preserve legacy URLs and resolve return paths from the actual route mount so remapped settings pages retain their list context.

  Allow user profile fields and submitted role scopes to be updated in one transaction, requiring each affected action independently and preserving omitted scopes and legacy profile-only callers.

  Keep localized pagination summaries on one line with content-sized widths and wrap complete control groups at narrow widths, preventing Chinese labels from splitting under desktop table layouts.

  Use quiet, consistent outlined account-action buttons and semantic green enabled/gray disabled status badges in user management, keeping existing action confirmations and authorization.

  Standardize clickable record fields through RecordLink: foreground text at rest, an underline on hover, and visible keyboard focus. Reuse it for user, role, data-scope and example workflow record links while preserving native navigation and list query context.

- f8f64ad: Remove the Notification TestAdapter protocol, built-in form descriptors, generic test-send routes and permission, and test client methods. Channel classes now implement only their delivery lifecycle. Existing send/sendTransient contracts, retries, logs, and inbox records remain unchanged.

  Applications should remove test buttons and test API clients, then verify delivery through their business flows or a server-side send() call. Log pages must read provider identities from recorded deliveries rather than test target metadata. Update the notification Skill and example guidance to match, and republish consumers against the new notification package line.

  Explicitly include Node.js types in both application templates' client typechecks, whose shared contracts reference server package sources in the workspace, so compilation no longer depends on the removed notification test imports to load those types.

- Updated dependencies [f8f64ad]
- Updated dependencies [f8f64ad]
  - @nocobase/app-plugin-notification@2.0.0-beta.0
  - @nocobase/app-server@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.12

## 2.0.0-beta.8

### Minor Changes

- 799c227: Let an application role scope refuse who acts on whom. A scope's optional `assertCanAdminister(userId, actorId, action, connection)` is called for `update`, `disable`, `enable`, `reset-password`, `revoke-sessions` and `assign-role` with the authenticated actor, inside the action's transaction and before anything changes; a refusal answers `FAILED_PRECONDITION`. An application can then keep, for example, anyone but an owner from resetting an owner's password. The management service's account methods take the actor as an optional last argument; calls without one are not checked.

### Patch Changes

- Updated dependencies [62da032]
  - @nocobase/app-client@4.0.0-beta.1
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/app-plugin-notification@1.0.0-beta.29

## 2.0.0-beta.7

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
- Updated dependencies [06e53be]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/app-plugin-notification@1.0.0-beta.29
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.15
  - @nocobase/app-client@4.0.0-beta.0

## 2.0.0-beta.6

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
  - @nocobase/app-plugin-authorization@1.0.0-beta.29
  - @nocobase/app-plugin-notification@1.0.0-beta.28
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.5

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

- 49f61b9: Show optional settings permissions separately from business actions in CLI identity output, and explain run-token-only permissions. Add available-command typo suggestions, a hint for truncated text, and clean shutdown when a pipe closes early. Describe route schema inputs so generated CLI help and reference tables explain their parameters. The manifest identity and whoami JSON result gain an optional settings list; command admission and authorization are unchanged.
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
  - @nocobase/app-plugin-authorization@1.0.0-beta.28
  - @nocobase/authorization@1.0.0-beta.14
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-notification@1.0.0-beta.27

## 2.0.0-beta.4

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.27
  - @nocobase/app-plugin-notification@1.0.0-beta.27
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/authorization@1.0.0-beta.13
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 2.0.0-beta.3

### Patch Changes

- ca0bfe2: Return invitation links after successful email delivery and let authorized original inviters generate a fresh link without sending email. Show copy controls for newly created and resent invitations, confirm rotation, and explain when a concurrent change makes the link unavailable. Keep scalar URLs complete in CLI text output; structured fields retain their compact display.

  Preserve registration through invitation links without requiring an email channel or configured public origin. Links use app.publicOrigin when configured and otherwise the invitation request origin. Acceptance leaves the new account's email unverified. Existing accounts must sign in with the invited identity, and each token accepts only its own invitation. Only token hashes are stored; rotation invalidates the previous link.

  When no authentication base URL is configured, derive the trusted origin for cookie writes from each request URL using Better Auth's proxy-header policy. This allows same-origin invitation acceptance with unrelated or session cookies while rejecting cross-origin writes and preserving configured origins.

  Retrieve plugin invitations through their domain-authorized endpoint. Recheck the original inviter's current role and project permissions. Other managers may resend email but do not receive credentials; scoped credentials remain email-only. Renewal ignores deleted projects if at least one remains, checking access to each remaining project, and rejects renewal if all selected projects are gone.

  Send invitation credentials through a transient notification attempt without durable message snapshots, automatic retries or raw provider diagnostics. Preserve safe failure categories and submission status. Batches use at most five concurrent sends and a shared 30-second mail-delivery budget. Recheck each link after sending or exhausting the budget so concurrent closure or rotation does not expose invalid links or discard other recipients and existing-account project updates.

- Updated dependencies [251d19e]
- Updated dependencies [ca0bfe2]
  - @nocobase/app-plugin-authentication@2.0.0-beta.5
  - @nocobase/app-plugin-notification@1.0.0-beta.26

## 2.0.0-beta.2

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

- c796cb9: Remove the AI employee packages from the repository

  `@nocobase/app-plugin-ai-employee`, `@nocobase/ai-employee` and `@nocobase/app-plugin-ai-employee-example` were already deprecated and no template installed them; they are now deleted and will not be released again. The Default and Examples templates drop `@nocobase/ai-employee-avatars`, which only the plugin's avatars used.

  Generated plugins' `AGENTS.md` and the copies shipped with existing plugins no longer list `@nocobase/ai-employee` among the identity-sensitive packages. The HTTP API references in the application development Skill use other plugins for their examples, and the upgrade Skill tells an application that still depends on the removed packages to review their usage before removing them, because the runtime will move past what their peer ranges accept.

  `pnpm build` no longer copies `ai/skills` into `dist/ai/skills`. The AI employee plugin was the only reader of that directory; an application that keeps Skills there for another purpose has to copy them itself, for example from a build hook.

- c796cb9: Remove NocoBase Hub. `@nocobase/app-plugin-hub`, `@nocobase/app-template-hub` and `@nocobase/hub-cli` are no longer published, and every package that offered or described the Hub drops it.

  Breaking for `@nocobase/app-installer`: it installs, upgrades and rolls back from a deployment archive only. `install --template`, `install --keep-source`, `upgrade --to`, `upgrade --rebuild`, `upgrade --keep-source` and `status --offline` are removed, as are the `latest` and `updateAvailable` members of the `status` result and the `rebuilt` and `notes` members of the `upgrade` result. An installation an earlier version built from the published Hub template is refused with `STATE_UNSUPPORTED`; manage it with the app-installer version that installed it. The error codes that only a template build reported (`PNPM_MISSING`, `PNPM_UNSUPPORTED`, `REGISTRY_UNREACHABLE`, `VERSION_NOT_FOUND`, `DISK_LOW`, `CREATE_FAILED`, `DRIVER_INSTALL_FAILED` and `BUILD_FAILED`) are no longer produced, and pm2 always kills the process tree of an application it stops.

  Breaking for `@nocobase/create-app`: `--template hub` is no longer a template name, and a generated application no longer gets a `.env`.

  The Default template no longer depends on `@nocobase/hub-cli`, so an application generated from it has no `pnpm nocobase hub` commands. An application upgraded from an earlier version that published to a Hub removes the dependency with `pnpm nocobase package remove @nocobase/hub-cli` and deletes `.nocobase/hub.json`; the `nocobase-app-upgrade` Skill describes the steps. The application Skills, the plugins' documentation and the in-app test notification text no longer mention the Hub.

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.3
  - @nocobase/app-plugin-authorization@1.0.0-beta.26
  - @nocobase/app-plugin-notification@1.0.0-beta.25
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.1

### Minor Changes

- 37c8d20: Describe every environment variable an application reads, and write the description into the build. An environment mapping now carries optional metadata — `description`, `secret`, `required`, `generate` (`secret`, `secretKeys` or `password`) and `firstStartOnly` — given as the second argument of `envString`, `envInteger` and `envBoolean` (the third of `envStrings`), and the helpers record the value's `type`. `@nocobase/config` also exports `isSecretPath`, which tells a secret path by its last word. Metadata changes nothing about how a variable is read.

  `AppConfig.environmentVariableMappings()` in `@nocobase/app-server` returns each variable's full mapping with its absolute path, `{ AUTH_SECRET: { path: 'auth.secret', type: 'string', … } }`; `sectionEnvironmentVariables()` still returns the paths alone. `@nocobase/app-server/config` adds `buildVariablesManifest`, `requiredOf`, `isExamplePlaceholder` and `KNOWN_EXAMPLE_PLACEHOLDERS`: a variable is required unless the code defaults or `config.example.yml` give its path a real value — `admin123` and `replace-with-a-unique-secret` count as none — it can be generated, or `required: false` says so. `@nocobase/app-server/database` adds `connectionEnvironment(connection, prefix = 'DB')`, which maps `<prefix>_DIALECT`, `_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD`, `_SSL` and `_FILENAME` onto a connection, and `defineAppDatabaseConfig` takes a second argument, `{ env, validate }`, to declare them. `AppIdentityConfig` gains `sampleData`. `SECRETS_KEYS`, `API_BODY_LIMIT` and `API_TIMEOUT` carry their metadata, and `AUTH_SECRET` from `@nocobase/app-plugin-authentication` is a secret a deployment may generate.

  `@nocobase/app-plugin-users` exports `defineUsersConfig` and `USERS_ENVIRONMENT` from `@nocobase/app-plugin-users/server/config`, mapping `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` onto `users.initialAdmin`, read only on the first start; `UsersConfig` declares `initialAdmin`.

  `@nocobase/app-cli` adds `pnpm nocobase config variables [--out <file>]`, which prints the manifest — every variable with its path, description, whether it is a secret, required, generated or read only on the first start — and `pnpm build` writes it to `dist/variables.json` before generating the server package; a failure fails the build. `config env` marks each variable as a secret or required, and its `--json` entries gain `secret` and `required`.

  The templates declare `DB_*` for the main connection in `server/config/database.ts`, `INITIAL_ADMIN_*` in `server/config/users.ts` (new in Default and Examples; Hub switches to `defineUsersConfig`), `APP_SAMPLE_DATA` for `app.sampleData`, and a description on every variable they map. `config.example.yml` no longer shows `${NAME}`, which was never expanded. Nothing changes for an application that sets none of the new variables: `users.initialAdmin` keeps its example values and `config init` is unchanged. To adopt this in an existing application, copy `server/config/database.ts`, `server/config/users.ts` (and its entry in `server/config/index.ts`), `app.ts` and the `env` declarations of the other section files from the new template version.

- bc1e83f: Move the invitation routes onto the HTTP API specification. The public invitation routes are now `POST /api/users/invitations/lookup` and `POST /api/users/invitations/accept` (previously under `/api/users/invitations/public/`), and an unknown token answers `400 INVALID_ARGUMENT` with reason `INVITATION_NOT_FOUND` and a field violation on `token`. `GET /api/users/invitations` answers `{ data: [...], meta: { total } }`. `UsersClient.lookupInvitation()` and `acceptInvitation()` call the new paths.
- bc1e83f: Invite users by email. Holders of the new `invite` action on `user` invite several addresses at once from the users page; each address without an account gets a link to `/invite/:token` to set a name and password. Server code invites through `UserManagementService.invite`, can attach data and a summary for the invitee, and registers `onInvitationAccepted` to act in the acceptance transaction. Emails go through the notification Channel named by `users.invitations.emailChannel` (`system-email` by default).
- bc1e83f: Add per-user preferences. The migration `202610020201_create_user_preferences` creates the `userPreferences` table, one JSON value per person and key; `userPreferencesServiceToken` resolves `UserPreferencesService` (`list`, `get`, `set`, `setMany`, `remove`, `removeAll`); and `/api/users/me/preferences` lets the signed-in person read and write their own (`GET`, `PATCH`, `PUT /:key`, `DELETE /:key`), refusing scoped API keys and service-account keys. The new `@nocobase/app-plugin-users/client/preferences` entry exports `useUserPreference`, which keeps a local cache for the first paint, takes the server's values as the source of truth, and moves a value an application kept in `localStorage` to the server once.

### Patch Changes

- bc1e83f: Name the command-line commands of users, API keys and the in-app inbox. The routes carry `x-cli` hints: `user list|create|update|delete|enable|disable|reset-password|revoke-sessions|options|role-scope set|invitation …|preference …` (the invitation link's `lookup` and `accept` stay off the command line), `api-key list|create|rotate|delete|scope-options|scope-objects`, and `inbox list|delete|mark-read|mark-unread|mark-all-read|unread-count`.
- be0fbbd: Client code merges class names with the `cn` package instead of `clsx` and `tailwind-merge`, so the plugins declare `cn` as a peer dependency in their place. The application templates provide it; an application that does not declare `cn` yet adds it to its `devDependencies`, or the client build cannot resolve these plugins. The AI employee registry item `nocobase-ai` lists `cn` instead of `clsx` and `tailwind-merge`, and the authentication plugin drops the two unused development dependencies.
- bc1e83f: Declare the invitation and personal preference routes in the API document, under the `Users` tag. The public `POST /api/users/invitations/lookup` and `POST /api/users/invitations/accept` declare no credential.
- bc1e83f: Confirm deleting, enabling or disabling a user, revoking an invitation and discarding role changes in an AlertDialog that names the user or invitation, and give the user dialogs consistent widths with a footer that stays in view.
- bc1e83f: Select popups grow with their options instead of taking the trigger's width, up to `max-w-sm` or the space beside them, and wrap a long option rather than cutting it off. The UI guidelines add this as rule I12, with the class every `SelectContent` takes.
- bc1e83f: Put a table row's actions behind one "…" menu instead of side-by-side buttons in different styles, with destructive actions last, after a separator, and still confirmed first. This covers the users and user invitations tables.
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
- Updated dependencies [6993158]
- Updated dependencies [a6796d9]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [37c8d20]
- Updated dependencies [bc1e83f]
- Updated dependencies [6162033]
  - @nocobase/app-client@2.0.0-beta.1
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.1
  - @nocobase/authorization@1.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.25
  - @nocobase/app-plugin-notification@1.0.0-beta.23
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 2.0.0-beta.0

### Major Changes

- e123790: Move `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication`, `@nocobase/app-plugin-users`, `@nocobase/app-plugin-hub`, `@nocobase/app-plugin-workflow` and `@nocobase/app-plugin-ai-employee` to the 2.0.0 prerelease line. The HTTP API migration released in 1.0.0-beta.N changed every route and the error body, but in prerelease mode a `major` changeset on a version that is already a `1.0.0` prerelease only increments the prerelease number, so nothing in the version said the change was breaking. These packages now release as `2.0.0-beta.0`, and every package that depends on or peers with one of them is released again so that its published range is `^2.0.0-beta.0` rather than a `^1.0.0-beta` range the new versions do not satisfy. An application upgrading to these versions upgrades all of them together.

### Patch Changes

- Updated dependencies [e123790]
  - @nocobase/app-client@2.0.0-beta.0
  - @nocobase/app-plugin-authentication@2.0.0-beta.0
  - @nocobase/app-server@2.0.0-beta.0
  - @nocobase/app-plugin-authorization@1.0.0-beta.24

## 2.0.0-beta

Moves the package to the 2.0.0 prerelease line, so that the breaking changes released as 1.0.0-beta.14 show in the major version. This version is never published; the first release on the line is 2.0.0-beta.0.

## 1.0.0-beta.14

### Major Changes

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

### Patch Changes

- 3f01f61: Pages read a failed request's cause from `ApiClientError.reason`, which replaced `code`.
- 7dbc54b: A permission-set service bound with `withTransaction(connection)` to a `@nocobase/db` connection now publishes its grant-change notifications after that transaction commits, and drops them on rollback, instead of publishing nothing and leaving it to the caller. Call `notifyAssignmentsChanged(subject)` on the bound service inside the transaction; calling the unbound service again after the commit is no longer needed and only repeats the refresh. A transaction of any other type keeps the previous behaviour. The authorization Skill and READMEs describe the new pattern.

  User management registers `onRoleScopesChanged` with `afterCommit` inside the transaction that changes the role scopes, so a failing notification is reported through the connection's `onTransactionCallbackError` instead of failing a request whose change has already committed, and deleting a user who no longer exists notifies nobody.

- 0b933b3: The user management routes under `/api/users`, every authorization route under `/api/authorization` (the permission snapshot, Permission Sets, the inspector, and the default-access, sharing-rule and restriction-rule settings) and `GET /api/i18n/locales` are now described in the application's OpenAPI document, with their parameters, response schemas and error statuses, and listed in Swagger UI at `/api/swagger/docs` under the `Users`, `Authorization` and `I18n` tags. `GET /api/i18n/locales` declares `security: []`, because the sign-in page reads it before anyone is signed in. `PUT /api/i18n/locale` is hidden from the document because it only changes the browser's session. Input validation answers exactly as before. Each route lists `403` only where it checks a permission, so `GET /api/authorization/permissions` lists `401` and `500`; the `400` for invalid input comes from the input validators, and a route that can answer `400` for another reason declares it with its reasons, such as `INVALID_AUTHORIZATION_INPUT` on rule create and update, `PROTECTED_PERMISSION_SET` on Permission Set changes, and the password and role-scope reasons on user routes.

  The settings routes behind the `/api/authorization` dispatcher are forwarded at request time, where the document generator cannot see them, so at boot the authorization plugin registers every `authz.routes` registration with the application's API documentation through app-server's generic `addApiRouter()` and `addUndeclaredApiRoute()`. Routes registered through `authz.routes.add(path, createRouteHandler(router))` are documented automatically at their full `/api/authorization/...` path and checked like any other route; declare each route of the router with `describeRoute()`. A handler that is a plain function rather than a `createRouteHandler` router keeps working but cannot be described: the plugin logs a warning naming its path and registers it as an undeclared route, so `findUndeclaredApiRoutes(app)` and `pnpm openapi:check` report it like any route that declares nothing. A route a router declares outside the path its handler is registered under, which the dispatcher never forwards to, is left out of the document, logged, and reported the same way. `documentAuthorizationRoutes(apiDocs, authz.routes, onWarning?)` performs that registration, for a plugin's tests to assert on with `findUndeclaredApiRoutes` and the generated document without starting an application. `createRuleSupportRoutes` accepts an optional `name` for its operation ids, and the extension exports `AUTHORIZATION_API_TAGS`, `documentAuthorizationRoutes` and response schemas such as `SubjectRuleSchema` and `TotalMetaSchema`.

  `AuthorizationRouteRegistry` in `@nocobase/authorization/core` gains `entries()`, which lists every registration with its handler, sorted by path like `list()`.

  The default-access, sharing-rule and restriction-rule plugins no longer declare `hono`, which none of their code imports. The authorization plugin's README describes the rule request bodies as validated through `apiValidator()`.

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
  - @nocobase/app-plugin-authorization@1.0.0-beta.23
  - @nocobase/authorization@1.0.0-beta.11
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.13

### Patch Changes

- 9291dbb: Pass `locales` the same way on the client and the server

  `defineClientPlugin`, `defineServerPlugin` and both sides' `defineAppRuntime` now accept the `locales/index.ts` module itself or a function importing it, typed as the new `LocalesContribution` from `@nocobase/i18n`, which also exports `resolveLocalesContribution` to turn either into the module. Previously the client took only the module and the server only a function, so a plugin wired the same file two different ways. The module is the recommended form on both sides: each language in it is already a separate dynamic import, so importing the map statically loads no translations early. Existing `locales: () => import('./locales/index.js')` declarations keep working unchanged. `@nocobase/app-server` exports `AppServerPluginLocales` for the widened type and keeps `AppServerPluginLocalesLoader` as a deprecated alias. The bundled plugins, the application templates' `server/runtime.ts` and plugins generated by `create-plugin` now import their server locales statically.

- e77641b: Point plugin guidance at `@nocobase/jobs` for background work, and at the rebuilt `@nocobase/queue` only for what jobs cannot do

  The Scheduler Skill now hands a target's lengthy work to a `JobExecutor` owned by the target's Provider, with the occurrence's own execution record as the reference, so a repeated start of the same occurrence returns the same reference; the job decides and reports its terminal outcome itself, because it cannot tell which executor attempt is the last. Recurring work without administrator visibility goes to a `ScheduleExecutor`, and only a one-time delay goes to a queue. Its description of Scheduler's own backend now names the jobs service and `scheduler.jobs` instead of the removed `queue.queues.schedule` connection. The Notification Skill's diagnostics check the jobs configuration Deliveries run on instead of a queue manager.

  The plugins' `AGENTS.md` list `@nocobase/queue` as a host-owned contract rather than a job registry. The jobs README states that background work goes there by default, the i18n Skill speaks of background jobs rather than queue jobs, and the departments example no longer composes the removed `QueueProvider` in its tests.

- Updated dependencies [9291dbb]
- Updated dependencies [9291dbb]
- Updated dependencies [ec4b764]
- Updated dependencies [e77641b]
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/app-client@1.0.0-beta.24
  - @nocobase/app-server@1.0.0-beta.32
  - @nocobase/app-plugin-authorization@0.2.0-beta.22
  - @nocobase/app-plugin-authentication@1.0.0-beta.24
  - @nocobase/authorization@0.1.0-beta.10
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.12

### Major Changes

- db16945: Toasts go through a toaster that `@nocobase/app-client` defines and the application implements, so code that reports a result no longer depends on how toasts are rendered.

  - **App client.** `useToaster()` returns the application's `Toaster`. Its `show({ type, title, description, action, duration, id, onClose })` returns an id that `close(id)` takes, and `resolveToaster(app.services)` returns the same toaster outside React. The application registers the implementation under `toasterToken`; `@nocobase/app-client` registers none. Without one, nothing throws: each toast is logged to the console instead, an error toast as an error, and the first says how to register a toaster. Clicking a toast's action runs its `onClick` and leaves the toast open.
  - **Templates.** `client/lib/toaster.ts` forwards toasts to the Base UI `toast` manager that the mounted `Toaster` renders, and decides their presentation for the whole application: an error written as plain text is announced at once, while one with an action, or with an element for its title or description, keeps the default priority. `client/service-provider.ts` registers it in `register()`. The account menu, the language switcher and the Examples route overlay demo show their toasts through `useToaster()`.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `useToaster()` instead of `Toast.useToastManager()` from `@base-ui/react/toast`, and no longer choose a toast's priority. They need the `@nocobase/app-client` that exports it, and the application has to register a toaster: without one nothing throws, but their toasts only reach the console, and a Hub page whose only content is an error shows nothing. They no longer require a Base UI `Toast.Provider`.
  - **Skills.** The frontend references and each affected plugin's Skill describe `useToaster()`, and the `nocobase-app-upgrade` edge case "Notifications and the application toaster" replaces "Notifications and the Base UI toast".

  Upgrade an existing application with the `nocobase-app-upgrade` Skill, which brings `client/lib/toaster.ts` and its registration together with the new `@nocobase/app-client` and plugin ranges; follow the same steps when upgrading by hand. `pnpm nocobase plugin update` is not enough on its own: the plugins stay inside the application's `^1.0.0-beta` ranges, so it installs them, but it leaves `@nocobase/app-client` where it is, and their pages then fail to load for want of `useToaster`.

### Patch Changes

- Updated dependencies [db16945]
  - @nocobase/app-client@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@1.0.0-beta.24

## 1.0.0-beta.11

### Major Changes

- 2217eb2: Remove `@nocobase/app-plugin-notification-provider` and show every notification through the Base UI toast the templates already ship. The package is no longer published, and Sonner is no longer a dependency of anything.

  - **Templates.** `client/react-providers.ts` mounts the `Toaster` from `client/components/ui/toast.tsx` once, in the `application` layer, and the account menu and language switcher call `toast.add` from `@/components/ui/toast`. A rule at the end of `client/styles.css` lifts the toast viewport above dialogs and sheets, which share its `z-50`. The plugin and `sonner` leave `client/plugins.ts` and `package.json`, and no Refine notification provider is registered.
  - **Plugins (breaking).** Hub, Users, Workflow and AI employee pages report through `Toast.useToastManager()` from `@base-ui/react/toast` instead of Sonner or Refine's `useNotification()`, so they now require the application to mount a Base UI `Toast.Provider`; without one their pages fail with `Base UI: useToastManager must be used within <Toast.Provider>`. They move to `1.0.0` for that reason, which keeps an existing application's `^0.1.0` ranges, and so `pnpm nocobase plugin update`, from installing them before the toaster is in place. Hub notifications appear where the application's toaster places them rather than top-right. `sonner` and `@refinedev/core` are no longer peers.
  - **Skills.** The frontend references describe `toast.add` from `@/components/ui/toast` in place of Sonner, and each affected plugin's Skill names the toaster requirement and the error that reveals it.

  Upgrade an existing application by moving to this template release with the `nocobase-app-upgrade` Skill, which brings the new plugin ranges together with the toaster. Its "Notifications and the Base UI toast" edge case (`packages/app/app-skills/skills/nocobase-app-upgrade/references/edge-cases.md`) lists the steps, their order, and how to verify the pages afterwards; follow the same steps when upgrading by hand.

### Patch Changes

- dbf5631: Replace guidance that named removed commands and layouts. The Hub's development page names the archive `nocobase build --tar` actually writes, `storage/exports/dist.tar.gz`. The scheduler Skill synchronizes with `pnpm nocobase scheduler sync` instead of `nb3 schedule:sync` and gives the deployed form, `node dist/cli/index.js scheduler sync --finalize`. The repository example applies its migrations and seeds with `nocobase db apply`, the CLI example's Skill matches its manifest and the stdout-only `--json` contract, and the i18n Skill no longer presents `pnpm i18n:check` as the monorepo form of `locales check`. Plugin `AGENTS.md` files carry the current dependency rules from the plugin template.
- Updated dependencies [757eedf]
- Updated dependencies [1b139b6]
- Updated dependencies [02d5402]
- Updated dependencies [dbf5631]
- Updated dependencies [05af1d4]
- Updated dependencies [4adcf24]
- Updated dependencies [ec92b20]
- Updated dependencies [ec92b20]
- Updated dependencies [757eedf]
  - @nocobase/app-plugin-authorization@0.2.0-beta.20
  - @nocobase/app-server@1.0.0-beta.27
  - @nocobase/db@1.0.0-beta.16
  - @nocobase/app-plugin-authentication@1.0.0-beta.24
  - @nocobase/app-client@1.0.0-beta.21
  - @nocobase/authorization@0.1.0-beta.9
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.10

### Patch Changes

- c8ddd7d: Consolidate the authorization API. Resource types are either catalog types (`settings`, `composite`, `database.collection`), whose items and actions must be registered, or record types (`page`, `user`, `notification`, `hub.app`, `hub.host`), which declare type-level actions and judge each record; there are no `*` items. Business resources become composite resources, a built-in core mechanism: every Authorization has `authz.compositeResources` (which replaces `authz.business`) and reserves the `composite` resource type, so `businessPlugin()` is gone with no replacement and `resourceTypes.add({ type: 'composite' })` throws; `defineBusinessResource` is `defineCompositeResource`, every `Business*` type is `CompositeResource*` (`CompositeResource`, `CompositeResourceBuilder`, `CompositeResourceActionBuilder`, `CompositeResourceReference`, `CompositeResourceConditions`, `CompositeResourceApi`, `BindableCompositeResourcePermission` and so on) and the grant policy is `{ type: 'composite', scopes }`. Resource types carry no `title`: they are never displayed, and the library holds no translation keys. A composite composes exactly the grants its definition lists, on any type except another composite. A data scope no longer names a `collection`: it targets the one resource its grant actions address (`dataScopeTarget(action, key)`), whose type must declare `recordAccess: true` on `resourceTypes.add`, as `database.collection` does; `define` checks this when the type is registered, and `authz.compositeResources.validate()` and first use check types registered later. The library holds no display concepts. `@nocobase/app-plugin-authorization` provides `authz.ui`, also exposed to plugin setup contexts: `ui.sections.add` for the top-level sections `pages`, `business` and `administration` and one level of subsections (with `extend: true` for a subsection another plugin owns, as workflow owns `automation` and scheduler extends it), `ui.groups.add` for right-side groups, `ui.place(ref, { section, group? })`, and `ui.defaultSection(type, section)`. `pagesPlugin` registers the `pages.page` subsection, the only one the client fills, from its route tree. The client no longer remaps the `@nocobase/authorization` namespace. `authz.settings.add` no longer takes `section`; settings items and composites are placed with `authz.ui.place`, and unplaced ones land in their type's default section "Other". Startup validation runs after every provider has booted and reports unknown subsections and groups, placements of unregistered resources and unfit data scopes, throwing in development and logging a warning in production. A resource holds at most one default-access rule: the table is unique on `(resourceType, resourceId)` as well as `key`, and a second rule raises `DefaultAccessConflictError`, answered with 409. `authorizationToken` is the only service token: `permissionSetsToken` is gone, `authz.db` is now `authz.database`, settings items are registered with `authz.settings.add` and checked with semantic actions, and rule plugins build on `@nocobase/app-plugin-authorization/server/extension`. The client exposes `AuthorizationClient.snapshot/revision/invalidate/onInvalidated` and renamed management components. Every client page route must now declare `authz` (a check or `'skip'`); nothing is inferred from the route name. The authorization migrations and seeds were edited in place, including the new `key` column on default-access rules, so existing databases must be reset and reinstalled. A stored composite grant that no longer expands — an unknown action or data scope, an invalid scope value or policy — is skipped for that grant alone instead of failing every check of the identity: it permits nothing, a direct check of its action denies with `INVALID_GRANT`, and `createAuthorization({ onInvalidGrant })` is told once, which the application plugin logs; `authz.compositeResources.validateGrant` explains a stored grant, and the plugin's startup validation scans every stored Permission Set, throwing in development and warning in production. `authz.database.collections.add` treats a re-registration with the same actions as a no-op even when its title or description differ, keeping the first and reporting a startup warning through `collections.warnings()`; only different actions throw. `authz.resourceTypes.get(type).items.add(item)` remains the generic low-level item registration that `settings.add`, `database.collections.add` and `compositeResources.define` build on.
- Updated dependencies [f6c3cd8]
- Updated dependencies [c8ddd7d]
- Updated dependencies [f3917b6]
- Updated dependencies [0b37436]
- Updated dependencies [d18e964]
- Updated dependencies [0231d46]
  - @nocobase/app-server@1.0.0-beta.26
  - @nocobase/app-client@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@1.0.0-beta.23
  - @nocobase/authorization@0.1.0-beta.9
  - @nocobase/app-plugin-authorization@0.2.0-beta.19

## 0.1.0-beta.9

### Patch Changes

- 441a3ef: Remove the legacy Viewer Hub role and keep filter labels on one line

  The Hub role picker offered a third option, `hub-viewer`, that was already
  impossible to assign: it rendered as a locked row explaining that the
  assignment was protected. It only existed to keep older installations
  readable, and the Hub has no such installations, so the role is gone. The
  picker now offers the two roles that can actually be assigned, and a new
  migration deletes the Permission Set together with its assignments.
  `HUB_ACTIVE_ROLE_KEYS` disappears with it, because it only existed to name
  the subset of `HUB_PERMISSION_SET_KEYS` that excluded the legacy role.

  `SelectValue` also stretched its trigger instead of staying on one line, so
  "All permission sets" wrapped to two lines and overflowed the fixed-height
  control on the Users page. It now truncates, and the permission set filter is
  wide enough to show its own default label.

- Updated dependencies [d7543b5]
  - @nocobase/app-plugin-authentication@1.0.0-beta.22

## 0.1.0-beta.8

### Patch Changes

- 80ef702: Match the user search as literal text, and stop reporting server faults as invalid input.

  `UserAdministrationService.list` now reads through the Repository, whose `includes` treats the search term as literal text: `%` and `_` typed into the user search box mean themselves instead of acting as SQL wildcards, where `%` previously listed every account. The page is ordered by creation time with `id` as a tiebreaker, so accounts created in the same instant cannot repeat or disappear between pages.

  The `/api/users` routes answer `400 INVALID_USER_INPUT` only for their own request parsing. A `TypeError` raised anywhere else, such as a defect in a registered `UserRoleScope`, is no longer returned to the caller as invalid input carrying an internal message; it surfaces as a server error.

- Updated dependencies [cda1175]
- Updated dependencies [e286e0d]
- Updated dependencies [808bf34]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [4e58fe3]
- Updated dependencies [80ef702]
  - @nocobase/app-plugin-authentication@1.0.0-beta.21
  - @nocobase/app-plugin-authorization@0.2.0-beta.18
  - @nocobase/app-server@1.0.0-beta.25
  - @nocobase/db@1.0.0-beta.15
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.7

### Patch Changes

- d696700: Give every settings surface the token that matches what it is, so panels stop disagreeing with one another.

  The permission set editor is where this shows: its two tabs sit in one panel, and the permission configuration tab painted itself `bg-background` while the assignment tab inherited the panel's `bg-card`, so switching tabs changed the page colour under the same heading. The same mistake is spread across the settings pages, and none of it is visible under a preset whose page and card are near-identical.

  Each token names a layer rather than a shade, and every site now uses the one that describes it. A panel resting on the page is `bg-card`, which is what the AI tools and skills pages already used while the LLM service, MCP service, conversation, API key, user and notification log panels named the page surface instead — two lists in one plugin, one framed and one flat. A dialog or drawer is `bg-popover`, which is what the shared `Sheet`, `Dialog` and `Popover` primitives use and what six hand-rolled drawers and dialogs did not. An opaque sticky header, footer or table head names the surface it scrolls within rather than the page behind it. A form control names no surface at all and inherits the one it sits on, the way the shared `Input` and `Textarea` do with `bg-transparent`; twenty hand-rolled inputs, selects and text areas were pinned to the page colour and showed through as a differently coloured box inside every card.

  The styling reference now states which token describes which layer, and why picking one because it happens to look right is what puts a page-coloured block inside a panel.

- Updated dependencies [709f9ed]
- Updated dependencies [d696700]
- Updated dependencies [fa01814]
- Updated dependencies [ca3188e]
- Updated dependencies [38e5253]
- Updated dependencies [fa01814]
- Updated dependencies [7bde7bd]
- Updated dependencies [5380642]
- Updated dependencies [3187ace]
- Updated dependencies [d4783c2]
- Updated dependencies [d696700]
- Updated dependencies [5380642]
- Updated dependencies [c5f4438]
- Updated dependencies [3187ace]
- Updated dependencies [38e5253]
- Updated dependencies [38e5253]
  - @nocobase/app-plugin-authentication@0.1.0-beta.20
  - @nocobase/app-plugin-authorization@0.2.0-beta.17
  - @nocobase/db@1.0.0-beta.13
  - @nocobase/app-server@1.0.0-beta.23
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.1.0-beta.6

### Minor Changes

- 64b3fdb: Support registered authorization subject selectors with permission-checked search, pagination, and name resolution. Share the dynamic picker across permission-set assignments, sharing rules, and restriction rules, and integrate the existing user service.

### Patch Changes

- 64b3fdb: Separate authorization services from application integration: the library provides decisions, permission-set and access-rule services, store contracts and handlers; the application plugin owns database adapters, migrations, identities and management UI.

  Add configurable root and default permission sets, protected-set metadata, transaction-bound service APIs, and integration with user management and Hub roles. Add database authorization for explicitly registered collections through Repository policies, plus a runnable example plugin.

  Provide a permission-set workspace with routed editing and user assignments, nested resource groups, field and record-scope controls, and a permission inspector. Localize management UI and request-specific resource labels. Application routes may declare signed-in access without a page grant.

  Migration ownership changes inline the existing table definitions in the application plugin. This changes the checksums of previously executed migrations; upgrade compatibility must be resolved before deploying to an existing database.

- 64b3fdb: Separate business resource declarations from underlying handler registration through `resourceTypes`. Remove transitional registration aliases and legacy title decoding. Store rule record IDs directly in each action's JSON, preserving independent named scopes without auxiliary record tables. Initialize the sales example and Hub permission titles directly in their final form, without development-version upgrade scripts.
- 64b3fdb: Integrate source-qualified database authorization and native relation policies with AI data services. Preserve explicit route group extensions, translated resource search, Hub ownership checks, API key cleanup, and protected permission-set assignments across user deletion. Update shared application guidance for the split authorization plugins.
- 64b3fdb: Separate permission-set assignment management from CRUD, use one configure permission for default access, and register an independent permission inspector with its own options and subject selection endpoints. Reflect the operations in management controls and the user inspection shortcut.
- 64b3fdb: Add composed business operations with named data scopes and categorized business and administration groups. Permission and rule editors expose only this catalog; page, collection and custom resource handlers remain internal authorization targets.

  Enforce per-operation default access, sharing and restriction scopes while preserving field permissions. Return resolved underlying decisions and repository policies for inspection and execution.

  Use translation descriptors for permission titles, integrate permission-set assignments into user management, and demonstrate independent project, quote and order scopes with direct and team-based assignments.

- 64b3fdb: Remove Refine from client authorization checks. Use `AuthorizationClient.can({ resource, action })` instead of the removed two-argument signature, and import `useCan` from `@nocobase/app-plugin-authorization/client`. Migrate page guards, navigation, and notification visibility while preserving session isolation and realtime permission invalidation.

  Remove the Refine access-control configuration and legacy global authorization client accessors. Resolve the application-owned client through `useAuthorizationClient()` or `authorizationClientToken`. Settings actions now revoke stale access immediately; route checks no longer bypass the authorization page or translate Refine CRUD action names.

  Unify route authorization under `authz: 'skip' | { resource: { type, id }, action }`. Normalize default rules during registration and share them across page guards, navigation, permission discovery, and inspection. Remove the legacy `access` field and string resource adapter.

  Limit settings action checks to the actions each page uses, keep the permission-set action helper internal, and avoid rebuilding navigation twice when selecting a route.

- 64b3fdb: Move default user permission-set integration into the Users plugin and remove duplicated template providers. Add application-owned preset title metadata for client-side localization without overwriting custom names. Preserve Hub's custom role scope and share searchable assignment selection between user creation and editing.
- 64b3fdb: Replace inline user permission editing with a searchable drawer that previews changes and saves them together. Clarify permission-set terminology and show compact direct-assignment summaries.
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
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
- Updated dependencies [64b3fdb]
  - @nocobase/app-client@1.0.0-beta.19
  - @nocobase/authorization@0.1.0-beta.8
  - @nocobase/app-plugin-authorization@0.2.0-beta.15
  - @nocobase/app-server@1.0.0-beta.21
  - @nocobase/app-plugin-authentication@0.1.0-beta.18
  - @nocobase/db@1.0.0-beta.11
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.0.2-beta.5

### Patch Changes

- 365a9fe: Complete English and Chinese translations for authentication, route feedback, authorization, shared controls, File and Notification Registry components, and development examples. Use concise semantic keys consistently for the new translations. Resolve AI Registry copy from the active language and localize development navigation and section headings. Translate MCP configuration guidance, tool drawer labels, and transport descriptions.
- 60fa139: Add confirmed user deletion for Hub platform administrators. Protect the current user, the last active platform administrator, and users who own applications. Revoke sessions and API Keys transactionally while retaining an inactive identity record for historical attribution. Prevent new applications and publishing keys from being created for deleted owners.
- d4ca00e: Use useApiClient() for React API client access across application pages, plugins and shared examples, preserving application-scoped client resolution.
- Updated dependencies [d4ca00e]
- Updated dependencies [365a9fe]
- Updated dependencies [365a9fe]
- Updated dependencies [60fa139]
- Updated dependencies [24e771f]
- Updated dependencies [60fa139]
- Updated dependencies [26ac480]
  - @nocobase/app-client@1.0.0-beta.18
  - @nocobase/app-plugin-authorization@0.2.0-beta.13
  - @nocobase/app-plugin-authentication@0.1.0-beta.17
  - @nocobase/db@1.0.0-beta.9
  - @nocobase/app-server@1.0.0-beta.18
  - @nocobase/authorization@0.1.0-beta.7
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.0.2-beta.4

### Patch Changes

- 028dd7c: Use host-provided peers for shared database types, authorization errors, service tokens, cache registries, and repository filter metadata. Declare their production providers in all application templates so deployments with automatic peer installation disabled retain the required runtime packages. Document the provider contract for generated plugins.

  Existing applications upgrading these packages must add compatible versions of their required shared peers to production dependencies: @nocobase/db, @nocobase/service-provider, @nocobase/repository-input, @nocobase/authorization, @nocobase/caching, @nocobase/i18n, and @nocobase/queue for the standard server stack, plus @nocobase/ai-employee when using its plugin. Update the lockfile and verify the production install; peer declarations do not remove incompatible historical versions automatically.

- Updated dependencies [028dd7c]
  - @nocobase/app-client@1.0.0-beta.17
  - @nocobase/app-plugin-authentication@0.1.0-beta.16
  - @nocobase/app-plugin-authorization@0.2.0-beta.12
  - @nocobase/app-server@1.0.0-beta.17
  - @nocobase/authorization@0.1.0-beta.7
  - @nocobase/db@1.0.0-beta.8

## 0.0.2-beta.3

### Patch Changes

- 6acf3bc: Use plugin-owned PageContainer components to unify settings page width, spacing, and responsive padding across database exploration, user management, API keys, workflows, and notification logs.

  Use plugin-owned PageHeader components for consistent titles, descriptions, and page actions while preserving permission checks and workflow detail navigation.

  Preserve spacing below workflow tabs and wrap workflow list filters and actions on narrow screens.

  Restore spacing between workflow detail back links and headings, and keep execution duration cells aligned when table rows grow.

- Updated dependencies [89955c5]
  - @nocobase/authorization@0.1.0-beta.6
  - @nocobase/app-plugin-authentication@0.1.0-beta.15
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7

## 0.0.2-beta.2

### Patch Changes

- a60decd: Require an explicit absolute baseDir for Server plugins and resolve migrations, seeds, jobs, and package metadata from the loaded plugin copy. Generate and validate database task manifests during builds so TypeScript and JavaScript share source checksums, with verified legacy JavaScript history conversion and synchronized plugin scaffolding and application templates.
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [63db898]
- Updated dependencies [a60decd]
- Updated dependencies [1a85a86]
- Updated dependencies [1a85a86]
- Updated dependencies [1c70f60]
- Updated dependencies [63db898]
  - @nocobase/app-server@1.0.0-beta.15
  - @nocobase/db@1.0.0-beta.7
  - @nocobase/app-plugin-authentication@0.1.0-beta.14
  - @nocobase/app-plugin-authorization@0.2.0-beta.10
  - @nocobase/app-client@1.0.0-beta.16
  - @nocobase/i18n@1.0.0-beta.4
  - @nocobase/service-provider@0.0.2-beta.1

## 0.0.2-beta.1

### Patch Changes

- ceb356b: Register the SQLite dialect used by the users plugin service tests.
- Updated dependencies [ceb356b]
- Updated dependencies [f17f3a6]
- Updated dependencies [f17f3a6]
- Updated dependencies [f17f3a6]
- Updated dependencies [43d25b4]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [40e2d49]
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
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [e11b855]
- Updated dependencies [ceb356b]
- Updated dependencies [40e2d49]
- Updated dependencies [590861e]
- Updated dependencies [ceb356b]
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
- Updated dependencies [ceb356b]
- Updated dependencies [c960d07]
- Updated dependencies [c960d07]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
- Updated dependencies [ceb356b]
  - @nocobase/app-server@1.0.0-beta.11
  - @nocobase/app-client@1.0.0-beta.14
  - @nocobase/app-plugin-authentication@0.1.0-beta.11
  - @nocobase/db@1.0.0-beta.5
  - @nocobase/authorization@0.1.0-beta.5

## 0.0.2-beta.0

### Patch Changes

- e3fa827: Add reusable user administration and Hub-scoped role-based authorization. Authentication now supports disabled accounts, transaction-aware administration, stable duplicate-identity conflicts, Session revocation, and immediate Realtime disconnects. Authorization supports protected Permission Sets, atomic scoped assignment replacement, and Client permission invalidation. The Users page supports protected role options, readable multi-role editing, explicit unassigned states, and a distinction between direct roles and authenticated-user defaults; password reset and database Session revocation share one transaction. The default App exposes its direct Authorization Permission Sets as application roles while keeping System administrator changes in Authorization. The Hub defines Administrator, Operator, and Viewer roles, batch-loads their user assignments, enforces every Hub and user-management action on the server, protects the final enabled Administrator, and hides unauthorized Client controls. Both templates register the reusable Users plugin; Hub exposes Applications, User management, and a read-only role matrix directly in its control-plane navigation, while the default App keeps Users in Settings. Only the Hub template receives Hub roles, disables public sign-up, and omits ordinary App Settings, workflows, notifications, and example plugins.
- Updated dependencies [e3fa827]
- Updated dependencies [c3e02bf]
- Updated dependencies [0a3fa83]
- Updated dependencies [1d042c0]
  - @nocobase/app-server@1.0.0-beta.9
  - @nocobase/authorization@0.1.0-beta.4
  - @nocobase/app-plugin-authentication@0.1.0-beta.10
  - @nocobase/app-plugin-authorization@0.2.0-beta.9
  - @nocobase/app-client@1.0.0-beta.12
  - @nocobase/db@1.0.0-beta.4

## 0.0.1

### Patch Changes

- Add reusable user administration APIs and a configurable management page,
  with server-side action authorization, transactional application role scopes,
  account state changes, password reset, and Session revocation.
