# @nocobase/app-plugin-mail

## 3.0.0-beta.6

### Minor Changes

- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

### Patch Changes

- e9fb740: The connect account drawer asks before it discards typed credentials and stays open while the server checks them. `MailAccountConnector` takes an optional `onDirtyChange`.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- e22982f: Download less JavaScript before the first page. The Mail client, the inbox popover's contents and the approval form rules are downloaded when they are first used, and the Agent usage page shows its figures before it downloads the charts, with a retry when they cannot be loaded. The client behind `mailClientToken` and `useMailClient()` keeps its methods but is no longer `instanceof MailClient`.
- 9932395: Update LDAP, mail and agent dependencies to address security advisories and preserve token reporting for agents using earlier ACP responses.
- fc6a48b: Show the same required asterisk in every form, after the label with one size, weight and gap. `@nocobase/app-client` exports it as `RequiredMark`, and `Label` and `FieldLabel` draw it with their new `required` prop. The Transfer to field of Delete department has it after its label, and Add price for a coding tool marks its model and prices.
- 22af7af: Line up the settings search with the sidebar menu, the back arrow and title of the settings list on a phone with its entries, and the Mail folders with the shortcuts at the bottom of the Mail sidebar. Searchable Mail lists show a hand until they open and a text cursor while they are searched.
- fe92a09: Simplify the role and API key permission editor with neutral risk tooltips, true select-all checkboxes, compact toolbar controls, and shorter action labels with hover descriptions across all 12 locales.
- e9fb740: On a touch screen, side drawers and bottom panels now follow a finger toward their edge and close past half their size or on a quick flick. Unsaved input still asks to discard, a running save keeps the panel open, and a drag over a stacked picker closes only the picker. `@nocobase/app-client` exports this as `useSwipeDismiss` and `OverlayActionsContext`, and route dialogs docked to the bottom take `swipeSide='bottom'`. On a phone, choosing Discard after closing a route drawer now closes it.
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
- Updated dependencies [cba3b38]
- Updated dependencies [bb5954b]
- Updated dependencies [ceeebd2]
- Updated dependencies [fc6a48b]
- Updated dependencies [fe92a09]
- Updated dependencies [e9fb740]
  - @nocobase/app-plugin-authentication@3.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.29
  - @nocobase/app-server@5.0.0-beta.29
  - @nocobase/jobs@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-api-keys@3.0.0-beta.5
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/authorization@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.3

## 3.0.0-beta.5

### Minor Changes

- b269c4c: Open large mailboxes faster: the conversation list reads messages in order only until the page is full, and the Inbox, Drafts and Unread counts no longer load messages. `GET /api/mail/messages/count` and `mail.countMessages()` answer how many messages match the list filters. `GET /api/mail/messages` and `GET /api/mail/conversations` answer `meta.total` with the first page only, so keep it while following `pageToken`. A migration adds two indexes to the mail messages table.

### Patch Changes

- 331eecc: Match the dropdown width of the searchable Mail filters and the user role selection to their fields.
- caecc45: Separate IMAP folder verification and copy reconciliation while preserving request order and cleanup rules.
- 4e47726: Keep the fields shared by mail queries, composition inputs and message summaries consistent.
- b6ff24d: Share OAuth and request error handling across Gmail and Microsoft while retaining provider-specific timeouts and messages. Reuse Graph draft payloads and the temporary draft submission path without deleting drafts after uncertain sends.
- 299fe15: Show the required asterisk after the label of every required field when editing a model price, changing the password or display name, editing a mail template or label, and adding a department, members or a job title.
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

## 3.0.0-beta.4

### Minor Changes

- bdab863: Offer Gmail (IMAP), Yahoo Mail, iCloud Mail, Zoho Mail, Fastmail, Tencent Exmail, Alibaba Mail and QQ Mail as presets when adding an IMAP/SMTP Provider, show Providers with these keys by a translated name, tell members which password to enter, and export the list as `MAIL_PROVIDER_PRESETS`.

### Patch Changes

- c8b02a5: Pick who a data rule applies to in place and explain whom it covers, keep one primary action per page, ask before a dialog drops typed input with clearly named buttons, keep form failures beside the form, name denied pages for people instead of by route, and fix creating extraction tasks in the office flows example.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate Departments, Organization, System config, Mail and the built-in settings categories in full into all twelve languages, now including Korean and Russian, and rewrite the Japanese wording. Department errors, the department picker and the summaries of organization changes appear in the reader's language instead of only English or Chinese, and the mail date picker shows Korean and Russian month and day names. Mail settings now says correctly who can read your mail: members who can view Team mailboxes can read your synchronized mail except unsent drafts, and members who can process it can also change its read status and stars, archive it, and move or delete it through the API. The confirmation of a Team mailboxes batch action says the change reaches the mail provider right away, and deleting a department explains that its members are only removed from that department and which job title and head status they have after a transfer. French uses "service" for a department throughout. The mail configuration error points to the provider settings instead of an account, and the department picker's limit error follows the reader's language; `departmentErrorHandler` in `@nocobase/app-plugin-department/server/picker-kit` lets an ejected route do the same. The translation guide adds the term for a member of a department. On a phone, Mail settings shows that explanation in full, and the filters of Team mailboxes are as wide as their text needs, wrapping onto another line instead of cutting it off. The description of Team mailboxes, which says who can read the mail there, also shows in full on a phone.
- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
- Updated dependencies [5c95324]
- Updated dependencies [c599f41]
- Updated dependencies [021b633]
- Updated dependencies [f04a12b]
- Updated dependencies [c8b02a5]
- Updated dependencies [062ab88]
- Updated dependencies [f04a12b]
- Updated dependencies [f5a6c74]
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
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/jobs@3.0.0-beta.4
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.3
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4

## 3.0.0-beta.3

### Minor Changes

- 4ba202d: API keys and agents can be given the operations and system settings that used to be out of their reach; page access is not one of them. Operations that used to be reserved for signed-in people, such as changing roles, data rules, accounts, authentication, mail and model services, managing API keys, deleting approval flows and editing knowledge, are now marked sensitive or high risk instead: select-all and templates, a plugin's own included, never tick them, a high-risk one asks for a confirmation, and their endpoints accept a key or an agent that was given the action.

  A personal key that follows its owner (Same as me) takes every action its owner may take through the API, reading the user directory and high-risk actions included; only page access and browser sign-in flows stay out of its reach. An agent works with Community approvals by the approval permissions it was given and its person holds; what it does is recorded in the history as done by an agent, and what a person does in their own name, such as approving, stays closed to it. The initial permissions of a Custom personal key leave out every sensitive and high-risk action. An agent that follows its person's business permissions takes no high-risk action: give it a custom scope and select the action by name. A key or an agent that manages API keys can never give a key more than it holds itself. An agent edits or manages knowledge only when it was given `kb.knowledge/edit.*` or `manage.*` by name. It edits a skill only when it was given `agents.skills/manage` or `agents.workspace/edit.*` itself, not because its person created the skill.

  For plugin authors: declare `risk: 'sensitive' | 'high'` instead of `humanOnly`, which is for `page:*` only, and accept scoped credentials on the route with `auth.required({ scopedKeys: true })`. `Authorization.risk(resource, action)` reads an action's risk, and an issued credential's `actions()` answers what it was given. `ScopedApiKeys.templatePermissions()` still returns a template's risky actions. An ejected New personal key page calls `applyTemplate` instead of `chooseTemplate` and drops its `confirming` dialog. `HUMAN_ONLY_SETTINGS` and `HUMAN_ONLY_BUSINESSES` of the agents plugin and `HUMAN_ONLY_KEYS` and `KEY_EXCLUDED_KEYS` of the approvals plugin are gone.

### Patch Changes

- eac8722: Use the selected language for form errors, stop resizing on unmount, and standardize demo and mail errors and notification logs.
- 1c7b433: Fit each row of the Mail message list on three lines, the sender and time, the subject with its markers, and a single line of preview with the first label and any schedule status, so about twice as many messages show at once. The checkbox stays in place with the unread dot below it, and mail the user sent names its recipients as "To …". In All accounts, each row carries its account's colored alias, matching a colored dot beside the account in the sidebar, and an open message says which account it was received in or sent from when the user has more than one account.
- ff6111f: Put Compose beside Back in the Mail sidebar, ask for a recipient only when sending, stop marking an untouched new message as unsaved or leaving a draft of it, show the account on list rows only when several mailboxes are connected, and make two-character Chinese, Japanese and Korean avatars smaller.
- e13107a: Move the Mail workspace's pages to `/mailboxes`, `/mailboxes/team` and `/mailboxes/accounts`, matching the Mailboxes title. The former `/mail`, `/mail/team` and `/mail/accounts` stay as hidden routes (`legacyMail`, `legacyMailTeam`, `legacyMailAccounts`) that replace themselves with the new page, keeping the query and hash, so bookmarks and OAuth return addresses configured as `/mail/accounts` keep working, and `/me/mail` now goes straight to `/mailboxes/accounts`. `mail.oauthReturnUrl` defaults to `/mailboxes/accounts`, and `@nocobase/app-plugin-mail/client` exports `MAIL_PAGE_PATH`, `MAIL_TEAM_PAGE_PATH` and `MAIL_ACCOUNTS_PAGE_PATH`. Route names, the `/api/mail` and `/api/me/mail` APIs, the OAuth callback `/mail/oauth/callback`, Provider webhooks under `/mail/webhooks` and `/settings/mail` are unchanged; with `workspaceRoutes: false` the former addresses are left out along with the workspace, so an application can still claim them.
- 56ae1fd: Preinstall Mail without enabling it by default in new applications: `@nocobase/app-plugin-mail` now declares the `preinstall-only` policy and carries its configuration field metadata directly in `mailConfig`, while `@nocobase/app-template-default` moves it to `devDependencies` and leaves it unregistered until enabled on demand with `pnpm nocobase plugin register mail`. Shared outbound mailers (`mailers`) for password reset, user invitations and email notification channels remain unaffected.
- ca3156c: Start the application when Mailboxes is registered without its `mail` configuration section. The OAuth callback and starting an authorization now use the built-in defaults instead of failing. `@nocobase/app-plugin-mail/server/route-kit` exports `resolveMailConfig`. The unused `factory` and `environmentVariables` members of `nocobase.appConfig` in the package manifest are removed; `pnpm nocobase config env` lists the variables.
- fc6a48b: Unify mobile filter sheets across `DataTableFilterSheet` and system settings plugins into a swipeable bottom `Drawer` with a rounded top, drag handle, centered title without a top-right close button, and a persistent two-button footer (`Clear filters` resetting in place when active, paired with a primary `Done` button).
- 2bab457: Update archive diagnostics for tar 8 and patch database, email, document extraction, WebSocket and web push dependencies.

  MySQL 8 connections and backups using `caching_sha2_password` without TLS can fail on first login or after a server restart. Enable verified TLS before upgrading. Only on a trusted network, if TLS is unavailable, explicitly set `driverOptions.allowPublicKeyRetrieval: true` on the connection to allow retrieval of the server public key.

- ca3156c: Register a plugin's configuration section together with the plugin. A plugin declares the section in `nocobase.appConfig` and ships its file under `templates/`; `plugin register` creates that file in `server/config/` and adds the section to `server/config/index.ts`, also for a plugin registered earlier without it, and `plugin unregister` and `plugin remove` take both out again. A configuration file the application changed or uses elsewhere is never deleted: the command changes nothing and fails with `PLUGIN_STILL_REFERENCED`, naming the file. When `server/config/index.ts` cannot be edited, the plugin is registered and the command ends as `partial-success` with the code to add. `config check` suggests `plugin register` for a section it can add. Mailboxes, Knowledge base, Approvals, Verification, LDAP sign-in and Demo mode declare their sections.

  Under `--json`, the plan of `plugin register`, `plugin unregister` and `plugin remove` gains `configChanged` and `configFiles`, and the plan of `plugin register` also `configSection`, `configFile` and `skippedConfig`. A section left to register by hand is reported in `issues` with the code `PLUGIN_CONFIG_NOT_REGISTERED`, and a name or file in its way fails with `PLUGIN_CONFIG_CONFLICT`. `plugin register --disabled` fails with `PLUGIN_CONFIG_STILL_REGISTERED` while the section is still registered. A plugin that is still referenced now fails with `PLUGIN_STILL_REFERENCED` instead of `PLUGIN_COMMAND_FAILED`.

- c377b0f: Unify System settings page headers, refresh buttons, and mobile filter toolbars across core plugins and the Default template: keep `PageHeader` actions aligned on the right on every viewport with icon-only action buttons below `sm`, place one consistent outline icon Refresh button at the far right of non-form settings headers, inline the Personal API keys link into the API keys header note, remove Scheduler's disabled placeholder New task button, and collapse mobile (`< 768px`) list filter bars into a single row with a search input (or primary range selector) and a bottom filter sheet.
- 9e91683: Point the comments of page, list and overlay components at the current frontend rules (`ui-rules.md`) instead of two removed documents. Behaviour is unchanged.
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
  - @nocobase/app-server@5.0.0-beta.26
  - @nocobase/app-plugin-authentication@3.0.0-beta.3
  - @nocobase/app-plugin-api-keys@3.0.0-beta.3
  - @nocobase/authorization@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.3
  - @nocobase/jobs@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.27
  - @nocobase/app-plugin-concurrency@3.0.0-beta.2
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.2

### Minor Changes

- 5178479: Add composable sidebar menu primitives, resolvers, and fold state hooks (`item`, `submenu`, `group`, `divider`, `hide`, `remaining`, `resolveAppMenu`, `resolveSettingsMenu`, `isPromotedSettingsPath`, `useMenuFolds`) to `@nocobase/app-client` (also exported at `@nocobase/app-client/menu`), together with `navigation.visibility: 'optional'` across main app, System settings, and Personal settings menus. Add thin `client/config/app-menu.ts` alongside `client/config/settings-menu.ts`, a `client/config/menu-icons.ts` registry so menu entries can name Lucide icons as strings, and unified `ComposedNavigation` in `@nocobase/app-template-default`, attach optional navigation metadata to built-in Mail, Team mail, Agent conversations, and Inbox pages so applications can include them by route ID, and allow promoting System settings pages into the main sidebar while keeping navigation inside the application shell without a synthetic System settings breadcrumb.
- ccb5801: Turn Mail into a workspace with its own sidebar. Inside `/mail` the application's sidebar now draws the Mail navigation (Back, Compose, the account picker, Inbox, Unread, Starred, Sent, Drafts, Archive, Spam and Trash, each account's own folders and the labels, kept as icons with tooltips when the sidebar is collapsed and closing the phone drawer after a pick), with unread inbox mail counted in red and Team mailboxes, Mail settings and Mail administration in its footer for the people allowed to open them; the workspace shows only the message list and the conversation. Under All accounts, Archive, Spam and Trash now list those folders of every account. My mailboxes moves out of personal settings to Mail settings at `/mail/accounts`, which carries a red count while an account must be reconnected and offers Use now on each template to write a message from it; `/me/mail` redirects there keeping its query and hash, also reporting an older link's `status=success&accountId=…`, and `mail.oauthReturnUrl` now defaults to `/mail/accounts`. A person who may only read Team mailboxes opens Mail on Team mailboxes. The Mail navigation, its counts and the composer are shared across the Mail pages by a React provider that loads once a Mail page opens, keeps the composer open when the phone drawer closes or the person moves between Mail pages, follows changes made in other windows, and sends no request outside them; the Mail page's `templateVariables` reach that composer. A new header button opens Mail with the unread count; `mail({ headerAction: false })` leaves it out, and `workspaceRoutes: false` leaves out the workspace, the redirect and the button while Mail administration stays. `MailWorkspaceView` and the exported pages keep their own navigation when embedded elsewhere, and the `reload` a workspace action receives now reloads the accounts too. `MailComposerRequest` gains an optional `template`, and `MailTemplateManager` an optional `onUse`. Navigation and header badges accept a new `danger` tone, drawn in red, for something that stops working until the viewer acts. The Default template's configuration example and the Mail example's README describe the new places.

### Patch Changes

- 1a35167: Show Approvals (`/approvals`) and Mail (`/mail`) in the main sidebar menu by default once registered, and mark their top-right header buttons (`approval-flows-todo` and `mail`) as `visibility: 'optional'` so they stay out of the header unless explicitly enabled via `client/config/header-menu.ts` (or `mail({ headerAction: true })`). Shorten the Approvals main menu label from "Approval center" to "Approvals" (and label its sidebar footer link to System settings as "Approval administration").
- 33b859f: Clarify the Chinese copy of the invitation dialog, Account and security, Notifications and My mailboxes, and show a pointer cursor on the "Go to Preferences" and "Show runs" links.
- a51c513: Assign explicit default main-menu `navigation.order` values (`Approvals`: 100, `Mailboxes`: 110, `Knowledge`: 120) so built-in collaboration workspaces appear in a consistent order below application business pages (`0`) and platform entry pages (`10`/`20`).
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
  - @nocobase/jobs@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@3.0.0-beta.2

## 3.0.0-beta.1

### Minor Changes

- 02ed71b: Let people dismiss the failed synchronizations and failed sends of the Mailboxes settings banner, each kind on its own, with the banner's close button or by opening that kind's log; a dismissed kind stays hidden on every tab and visit until it fails again. The settings sync and send logs report when the latest matching record last changed (`meta.latestUpdatedAt`).
- a2675d6: Align Mail's pages with the rest of the application and edit the runtime settings in place.

  - Buttons, inputs, dialogs, menus, badges and date fields take the application template's sizes and styles, in both densities and in dark mode.
  - System settings › Mailboxes › Runtime configuration is one form with a save bar that appears once something changed, instead of a dialog for each group.
  - Page tabs, status filters, tables and pagination look and work as on other pages. The numbered pages and the page jump are gone.
  - Deleting a message permanently, applying a template and sending without a subject ask in a dialog of the application, and a scheduled send uses a calendar with a time and refuses a time in the past.
  - An open date calendar no longer loses a click when the form around it renders again, and an HTML message no longer cuts off its last line.
  - The Mail list pages by conversation: a page holds up to 50 conversations, its count and Select all agree, a conversation no longer appears on two pages, and an action on a conversation reaches all of its matching messages. `GET /api/mail/conversations` (`MailClient.listConversations()`) answers these rows, and `MailMessageList` takes them as `rows`; its `messages` prop still works and is deprecated, because it cannot keep a conversation on one page.

- 4e58728: Harden Mail against hostile messages, cross-site account binding and internal network access. Message HTML is now parsed in an inert document; forms, SVG, MathML and other active subtrees are removed before any traversal, so markup can no longer hide scripts from the sanitizer or crash the workspace, and a body that still fails to render shows a notice instead. Mail markup never loads an image or CSS URL from the application's host: received mail shows Mail's attachment URLs only where they replace the message's own inline CIDs, the composer only for its own uploads, sender CSS loses `@import` and such URLs, and decoded CSS can no longer close its `style` element. Connecting a Gmail or Microsoft 365 mailbox now binds the OAuth callback to the browser and user that started it with a short-lived HttpOnly cookie, through the new `browserBindingHash` column of `mailAuthorizationStates`. The built-in credential store encrypts OAuth tokens and IMAP/SMTP passwords with the application's `secrets.keys`, reads existing plain rows and re-encrypts them with `nocobase secrets rotate`, and warns when no key is configured. IMAP/SMTP connections without implicit TLS now require STARTTLS, and every connection refuses loopback, private, link-local and metadata addresses, including after DNS resolution, with `MAIL_HOST_NOT_ALLOWED` and one message saying the server address is not allowed; deployments opt out with `mail.imapSmtp.allowPlaintext` (`MAIL_IMAP_SMTP_ALLOW_PLAINTEXT`) and `mail.imapSmtp.allowedPrivateHosts` (`MAIL_IMAP_SMTP_ALLOWED_PRIVATE_HOSTS`). A push webhook URL saved at runtime must use `app.publicOrigin`, and Gmail push can be verified by its Pub/Sub OIDC token instead of a secret in the URL once both `mail.gmailPushAudience` (`MAIL_GMAIL_PUSH_AUDIENCE`) and `mail.gmailPushServiceAccount` (`MAIL_GMAIL_PUSH_SERVICE_ACCOUNT`) are set; the token must carry that service account as a verified email. The OAuth callback fails without completing the authorization when the session cannot be read. Every `/api/me/mail/*` route now requires `mail.workspace/use`. Team mailboxes no longer list or open members' drafts and never show their notes, to-dos or labels. Another member's sync run answers 404 like a missing one, bulk sending checks the account before its idempotency key, and a missing or expired upload answers 404.

### Patch Changes

- c861b2a: Keep mail delivery, attachment cleanup and mailbox synchronization reliable during concurrent requests and provider interruptions.
- 887a818: Fix inline images in Team mailboxes, a crash when clearing the initial sync date, and forwarding or retrying messages whose body was not downloaded; keep the composer's inline attachments, draft status and scheduled time consistent; keep the workspace page and open conversation after archiving or deleting. Mail settings show each Provider's configuration key, label every Gmail push address with its Provider, recover from a configuration conflict without losing the form, and validate lengths, credentials in URLs and return pages. Translate leftover copy, add singular count forms, drop unused locale keys, load `MailWorkspacePage` and `MailAccountsPage` lazily from the client entry, declare `#components`, `#lib` and `#hooks` imports, remove the unused `@sinclair/typebox` dependency, and correct the README and Skill.
- ebf826a: Close plugin dialogs, sheets and confirmations with the mobile Back gesture, show the backdrop of confirmations opened inside another dialog, enlarge their close buttons on phones, and let the Agents conversation details be swiped closed.
- 343dc6b: Make the filter bars of the settings lists alike: Review member keys, the Schedules and Runs tabs of Schedules and the Plugins list put the search first, then their filters as gray segments (Schedules and Plugins keep their counts), side by side from the left and wrapping on a narrow screen, and show a Reset button while any filter or search differs from its default. The Runs tab chooses its schedule in a searchable field and its time range in a standard select instead of the browser's native lists. The Mail accounts tab hides its status row while there is no status to choose.
- 91b804a: Show Refresh on the Mailboxes, Plugins, Database and File storage settings pages and in My mailboxes as one outline icon button with a "Refresh" tooltip that ends its group of actions, spins while it refreshes and ignores repeated presses until the refresh finishes.
- 6bd3106: Reorder the System settings categories and built-in pages so `/settings` opens User management first, with no dividers and `systemSettingsMenu` left `undefined` by default so custom categories follow `navigation.order`. The built-in categories are now ordered `account`, `ai`, `messages`, `automation`, `data`, `application`, `system`; the built-in plugins give their settings pages explicit orders; File storage and the Database Explorer move to Data and files; and MCP access moves into the AI submenu between Skills and Usage. Every settings URL, route id and page grant is unchanged; `MCP_SETTINGS_CATEGORY` from `@nocobase/app-plugin-agents/client/routes` is deprecated and now names the AI category.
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
- Updated dependencies [94a6905]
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
  - @nocobase/app-plugin-concurrency@3.0.0-beta.1
  - @nocobase/audit@3.0.0-beta.1
  - @nocobase/authorization@3.0.0-beta.1
  - @nocobase/i18n@3.0.0-beta.1
  - @nocobase/jobs@3.0.0-beta.1
  - @nocobase/service-provider@3.0.0-beta.1

## 3.0.0-beta.0

## 1.0.0-beta.39

### Patch Changes

- 56e12f7: Use shared named entry operations for Mailbox settings and prevent deletion of saved Providers when a deployment lock takes effect. Custom routes calling `buildMailSettingsOverview()` now pass `providerInspections` from `namedEntryConfig(config, 'mail.providers').inspect()` in place of `providerGroup` and `locked`.
- 1e23ad0: **Breaking change** — Remove the centralized `/settings/config` page, its client options, `GET /api/config`, `GET /api/config/status`, the remote `config items` and `config nodes` commands, and `configFormRegistryToken`. Plugins now own their settings pages, permissions and APIs. Use Interface and appearance for branding, layout and the default language, and Mailboxes for mail providers and runtime settings. Inspect configuration and node status locally with `nocobase config list`, `get` and `status`.
- Updated dependencies [5b4ae76]
- Updated dependencies [88259c1]
- Updated dependencies [56e12f7]
- Updated dependencies [56e12f7]
- Updated dependencies [1e23ad0]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [e7729f6]
- Updated dependencies [fca1cdf]
- Updated dependencies [eb4004e]
- Updated dependencies [7a3c815]
  - @nocobase/audit@0.1.0-beta.4
  - @nocobase/app-server@5.0.0-beta.22
  - @nocobase/app-client@4.0.0-beta.23
  - @nocobase/app-plugin-authorization@1.0.0-beta.51
  - @nocobase/app-plugin-authentication@2.0.0-beta.35
  - @nocobase/db@1.0.0-beta.35

## 1.0.0-beta.38

### Minor Changes

- 4b8b17c: Administrators add, edit, disable and delete mail Providers on System settings › Mailboxes, and change the synchronization interval, batch size, log retention, push and the page shown after connecting there, without editing `config.yml` or restarting. Providers are listed in a table with search and filters. Each has a name that can be changed at any time, while accounts keep referring to a generated id. Changes to one written in `config.yml` are saved over it without editing the file, and clearing a field returns to the file's value. What `config.locked` or an environment variable covers stays locked.

  These changes need the new `mail.settings/manage` permission, which the root role holds; grant it to any other role that should configure Mailboxes. `mail.admin/manage` still only retries and cancels members' jobs. `GET /api/mail/settings/overview` no longer accepts an Agent's run token, because it describes the deployment. An application that ejected the `mailGetSettingsOverview` route ejects it again: `buildMailSettingsOverview()` takes the configuration's `items` instead of `env` and `layers`, and `configLayers()` is gone.

  The plugin is now called Mailboxes in every language: Mailboxes and Team mailboxes in the navigation, My mailboxes in personal settings and Mailboxes in system settings. Package name, routes and configuration paths are unchanged.

  `mail.providers`, `mail.automaticSyncIntervalMs`, `mail.syncBatchSize`, `mail.logRetentionDays`, `mail.oauthReturnUrl`, `mail.pushWebhookUrl` and `mail.pushWebhookSecret` now apply live. The new `mail.pushEnabled` (`MAIL_PUSH_ENABLED`, default `true`) turns push off while its address and secret stay configured, and the webhook refuses notifications whenever push is off or has no address. Accounts of a disabled Provider are no longer scheduled for synchronization, which used to fail repeatedly.

### Patch Changes

- 597094f: Saving mail settings that change nothing now answers `409 CONFIG_REVISION_CONFLICT` for an outdated `revision` and `400 CONFIG_STORE_DISABLED` without a configuration store, as any other save does. Saving the value an environment variable currently sets replaces a different saved value instead of leaving the old one to return when the variable is removed. A mail Provider added through the API without a `title` is refused when its `name` is already shown for another Provider, and a generated name avoids such names.
- Updated dependencies [584aa2c]
  - @nocobase/app-plugin-authorization@1.0.0-beta.50

## 1.0.0-beta.37

### Patch Changes

- 6961ba4: Runtime configuration is now a capability plugins build on. `app.config.toApiError()` and `app.config.requestRestart()` join `app.config.update()`, so a plugin changes its own settings from its own routes.

  BREAKING: `PATCH /api/config` and `POST /api/config/restart` are removed, with the `config update` and `config restart` commands of an application's own CLI. Use `nocobase config set --target store`, or an application route that calls `app.config.update()`. `GET /api/config` and `GET /api/config/status` stay. The Application configuration page at `/settings/config` is read-only and no menu or settings page links to it.

  The runtime configuration store is on by default (`config.store.type: database`) when `@nocobase/app-plugin-config` is registered and the application has a default database connection. Set `config.store.type: none` or `APP_CONFIG_STORE=none` to keep it off. With the store on, `nocobase config set` and `config unset` without `--target` change the store for every setting it can hold; add `--target file` where a script prepares `config.yml`. The installer keeps writing `--set` values to `config.yml`.

  `FileStorageConfigLink` and `NotificationConfigLink` are removed from the page kits of the file and notification plugins; an ejected copy of their settings pages drops the import and the element.

- Updated dependencies [5339f7b]
- Updated dependencies [e63ec2e]
- Updated dependencies [6961ba4]
- Updated dependencies [85624f7]
- Updated dependencies [55ceadd]
- Updated dependencies [0eecfbe]
  - @nocobase/app-client@4.0.0-beta.21
  - @nocobase/app-plugin-authentication@2.0.0-beta.33
  - @nocobase/app-server@5.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.48

## 1.0.0-beta.36

### Patch Changes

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

- 39769f2: Allow signed-in users to manage their own mailbox connections under /api/me/mail independently of page access. Separate sending, team processing and administration permissions and migrate existing grants.
- d14ece8: The Mail page's search and participant filters fit on one line, each named by its icon and placeholder instead of a title and a paragraph of hints; a participant that is not a full address or @domain still says so while it is wrong.
- b0e639d: Rework Personal settings › Mail accounts: the page is shown only to people who may use Mail, keeps one card per tab, asks before unsaved signatures, templates or labels are dropped, and shows the connect error only in the connect drawer. The IMAP/SMTP form connects from its own button or with Enter and can reveal the password, accounts show one action with the rest in a menu and become cards on phones, lists can be searched and keep the saved item open, signatures can be made the default in their form, and the Activity tab has a compact switch and a refresh button. The rich text editor asks for link and image addresses in a popover, shows which formatting is in effect, and lets signatures and templates embed local images.
- d14ece8: Every list Mail offers to choose from (Connect account's mail account type, the Mail page's account, the composer's From address and its heading and font size, the signature account, Team mail's and the settings page's filters, and rows per page) is the application's Select instead of the browser's native list; the editor keeps the selected text a heading or font size applies to.
- 7eae7fe: Rebuild System settings › Mailbox connections (`/settings/mail`) as a read-only view with diagnostics. Providers, including disabled ones, are listed with their account counts and what needs attention (certificate verification turned off, accounts awaiting reauthorization, a disabled Provider that still has accounts); a dialog shows each Provider's configuration with secrets only as set or not, and a guide gives a `config.yml` excerpt with literal values and a prompt for a development agent for every registered Provider type, and the `MAIL_*` variables for the runtime configuration. A banner and tab counts show accounts needing reauthorization (revoked accounts keep their own status) and failed syncs and sends in the last 24 hours. Each tab loads and fails on its own with Retry, and Refresh reloads them all. Accounts filter by every status, including failed removals now shown in red, with a member or address search, a searchable Provider list and pages. Sync and send logs keep their time window while paging, show an account filter as a removable chip, ask before retrying or cancelling a member's work and confirm the result. Runtime settings are grouped and name the `MAIL_*` variable that sets them, and copy buttons return to Copy after a moment. `GET /api/mail/settings/overview` adds each Provider's `enabled` flag and its configuration without secrets, and `GET /api/mail/settings/accounts` accepts `page` and `pageSize` and returns `meta.statusCounts`. Shared pieces used by every Mail page: tabs follow the router and the arrow, Home and End keys, pagination hides its page buttons when everything fits on one page, keeps the rows-per-page choice while a smaller page size would still split the list, and offers no page entry for lists paged by token, long lists can be searched, dates follow the application's language, and the Chinese wording consistently uses 邮箱接入, 邮箱账号 and 账号.
- 2f054b9: Refine the Mail workspace and Team mail. Mail spans the full page width, opens conversations at their newest message, moves the participant filter into a Filter popover with a removable chip, adds a clear button to search, multi-select batch actions with a result summary, hover actions on rows, compact list times, counts beside Inbox, Drafts and Unread, a searchable account selector, Compose at the top of the sidebar, and a loading skeleton and guidance for the conversation pane. The composer sends the images of an inserted signature, including the default one, or an applied template as inline attachments instead of `data:` images, which mail apps such as Gmail on the web do not show; an image that cannot be uploaded stays embedded with a notice, and the message can still be sent. `MailMessageList` drops its `nextCursor` and `onLoadMore` props and the `loadMore` label: the workspace pages with its pagination bar instead; it gains `showAccount`, `checkedKeys`, `onCheckedChange` and `quickActions`. Team mail adds read status, starred and folder filters with Reset filters, live participant validation, searchable member and account selectors, confirmation before marking read or archiving, Mark unread and Unstar, clickable rows with direction, attachment and preview, a card list on narrow screens, and a detail drawer with every recipient, the folder, attachment downloads and previous and next navigation. A member's body that has not been downloaded is explained rather than retried.
- 0be93bb: Manage named mailers, notification channels and mail providers through the runtime configuration API and CLI. Credentials are sealed per field and resetting an entry restores its deployment values.
- 585f28e: Enable validated scalar overrides for client settings, locale, logging, API limits, authentication, agents and mail. Refresh client settings on the next page request and restrict concurrency writes to the default backend selector.
- Updated dependencies [8bc0034]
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
  - @nocobase/app-plugin-api-keys@1.0.0-beta.36
  - @nocobase/app-plugin-authorization@1.0.0-beta.47
  - @nocobase/app-server@5.0.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.32
  - @nocobase/app-client@4.0.0-beta.20
  - @nocobase/db@1.0.0-beta.34
  - @nocobase/authorization@1.0.0-beta.20

## 1.0.0-beta.35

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

## 1.0.0-beta.34

### Minor Changes

- a783550: Publish Knowledge and Mail page and API route sources so applications can eject and customize them with the NocoBase CLI.

### Patch Changes

- Updated dependencies [0709d4e]
- Updated dependencies [79dccfb]
- Updated dependencies [c48fc3c]
  - @nocobase/app-plugin-authentication@2.0.0-beta.30
  - @nocobase/app-plugin-authorization@1.0.0-beta.45
  - @nocobase/jobs@1.0.0-beta.9
  - @nocobase/app-server@5.0.0-beta.17
  - @nocobase/app-client@4.0.0-beta.18

## 1.0.0-beta.33

### Patch Changes

- 919e61b: Show each Provider as a card on phones in Mailbox connections settings, so its type, capabilities, account count and source are visible without scrolling sideways.
- Updated dependencies [18fc7f3]
  - @nocobase/i18n@2.0.0-beta.3
  - @nocobase/app-client@4.0.0-beta.16
  - @nocobase/app-server@5.0.0-beta.14
  - @nocobase/app-plugin-authentication@2.0.0-beta.28

## 1.0.0-beta.32

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-plugin-authorization@1.0.0-beta.43
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.31

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-authorization@1.0.0-beta.42

## 1.0.0-beta.30

### Patch Changes

- 169b1fb: Use the same page title size (`text-2xl`) on the mail pages as on the other settings pages.
- 1b92cdb: Group Notifications and Mailbox connections under Communications in system settings and list Authentication before API keys.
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
  - @nocobase/authorization@1.0.0-beta.18
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-plugin-authorization@1.0.0-beta.41
  - @nocobase/app-client@4.0.0-beta.14

## 1.0.0-beta.29

### Patch Changes

- 3635b25: Answer 409 `MAIL_TEMPLATE_ALREADY_EXISTS` instead of 500 when a user creates or renames a mail template to a name they already use, including concurrent requests.
- Updated dependencies [019d5ec]
- Updated dependencies [fcc0c18]
  - @nocobase/app-plugin-authorization@1.0.0-beta.40
  - @nocobase/app-server@5.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.25

## 1.0.0-beta.28

### Minor Changes

- 8ff2df3: Applications can disable system settings, personal settings, chat, inbox and mail workspace routes independently. All five are enabled by default, so existing applications keep their pages when upgrading. Plugins can turn off their own pages with `{ disabled: true }` on `defineAppRoutes()` and the settings route helpers; disabled routes behave like `excludedRouteIds`, so overrides and header actions that target them no longer fail.

### Patch Changes

- Updated dependencies [300f760]
- Updated dependencies [29c62bd]
- Updated dependencies [28a7606]
- Updated dependencies [8ff2df3]
- Updated dependencies [28a7606]
  - @nocobase/app-client@4.0.0-beta.13
  - @nocobase/app-plugin-authentication@2.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.10
  - @nocobase/jobs@1.0.0-beta.8
  - @nocobase/app-plugin-authorization@1.0.0-beta.39

## 1.0.0-beta.27

### Minor Changes

- 00f16da: Download an individual message as a provider-supplied .eml file from the Mail workspace.
- a6b9b74: Mail registers its own pages: **Mail** (`/mail`, with the unread count in the navigation), **Team mail** (`/mail/team`), **Personal settings › Messages › Mail accounts** (`/me/mail`) and **System settings › Messages › Mail** (`/settings/mail`), each replaceable by route name with `routeComponentOverrides`; `mail({ routes })` moves or hides the two navigation entries. `mail.oauthReturnUrl` now defaults to `/me/mail`. Team mail and Mail settings permissions are registered with the authorization plugin and can be granted on the role permission page, and every `/api/mail` route checks the same requirement its page declares. Applications extend the pages through `mailExtensionsToken`: `providerTypes`, `slots.messageAside`, `slots.composeToolbar`, `slots.workspaceActions`, `templateVariables` and `composer.onComplete`; the existing page props keep working. New `GET /api/mail/settings/overview`, member, account, result and time filters on `/settings/syncRuns` and `/settings/submissions`, which now page by `pageToken` instead of `page` so rows added or cleaned up between two pages neither repeat nor go missing, and retry and cancel of other members' runs and sends under `/settings`, offered only to a caller holding `manage`. Each `/api/mail` route declares the permission it checks as its `x-cli.action`, so the command line offers it only to callers holding that permission. `GET /api/mail/submissions?groupByBatch=true` now lists single and scheduled sends beside whole bulk sends, counting each as one entry. Finished sync runs and sends are deleted after `mail.logRetentionDays` (`MAIL_LOG_RETENTION_DAYS`, default 90, `0` keeps them), and a migration indexes both log tables by creation time. `/settings/submissions` no longer returns subjects, bodies or addresses, and failures on the settings logs no longer name the recipients of a partial delivery. Mail Example drops its five pages and extends Mail's pages instead, with a **Set up demo mailboxes** workspace action.

  **Permission upgrade, without a compatibility layer:** `page:mail.workspace/access` is unchanged. `page:mail.management/access` is replaced by `mail:mail.management/view` (read-only Team mail), plus `mail:mail.management/process` for marking read, starring and archiving in bulk. `page:mail.admin/access` is replaced by `settings:mail.admin/read` (read-only Mail settings), plus `settings:mail.admin/manage` for retrying and cancelling other members' syncs and sends. Former grants are not converted and no longer open any route: check the application's role seeds and any code that writes these grants directly, and grant the replacements.

- aa05454: Choose the folders each mail account synchronizes. Connecting an account now lists its folders first, then a "Confirm sync scope" dialog offers the entire mailbox (including folders created later) or selected folders; the account list's Sync button opens the same dialog, synchronizes normally when the scope is unchanged and restarts the initial synchronization once when it changes. IMAP, Microsoft 365 and Gmail synchronize only the chosen folders in initial, automatic and push runs; narrowing the selection shows how many local messages it deletes, then removes local messages left in no chosen folder without touching the mail server; a chosen folder deleted on the server takes its local messages with it on the next run. `PATCH /api/mail/accounts/:accountId` accepts `syncFolderIds` and answers the initial run a change scheduled as the optional `syncRun`, which the account list follows from the first confirmation; `POST /api/mail/accounts/:accountId/previewSyncFolders` previews the deletion, and `GET /api/mail/accounts/:accountId/folders?includeUnsynced=true` lists unselected folders, with `meta.initialSyncCompleted` telling whether an unchanged scope syncs incrementally. Migration `202611180001_mail_account_sync_folders` adds the nullable `syncFolderIds` column; existing accounts keep synchronizing every folder.

### Patch Changes

- a6b9b74: Show mail icons in the settings menus, group Mail accounts under Integrations, and list Agent after Preferences in personal settings.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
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
  - @nocobase/jobs@1.0.0-beta.7
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.26

### Patch Changes

- 7f138bc: Report protocol-specific mailbox connection failures with localized explanations and credential-safe structured diagnostics for connection, synchronization, IDLE, and sending failures.
- Updated dependencies [38854ec]
- Updated dependencies [8339722]
  - @nocobase/app-server@5.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.22

## 1.0.0-beta.25

### Patch Changes

- a1af7f0: Require imapflow 2.2.9 or later, which IMAP synchronization needs to read each message's email ID.
- dd0a34f: Upgrade SMTP sending to Nodemailer 10 with its bundled declarations and security fixes. The framework's Node.js 24 requirement already satisfies Nodemailer 10's Node.js 20 minimum.

  Align Notification Providers' SMTP test dependency with the shared transport so its mocks intercept the runtime version.

- 44cb25f: Import new IMAP messages promptly during mailbox verification and between synchronization runs.

  Screen historical copies without downloading out-of-range bodies, yield slow imports for new arrivals, and resume history-complete partial synchronization safely.

  Share the top-page history budget across folders in each call and commit bounded top history pages and new folder copies earlier, with redacted notification-to-commit timing for diagnosing slow delivery.

- Updated dependencies [b33e134]
  - @nocobase/app-plugin-authentication@2.0.0-beta.22
  - @nocobase/app-server@5.0.0-beta.5

## 1.0.0-beta.24

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- 1724828: Speed up IMAP synchronization with batched copy verification, tolerate concurrent mailbox changes, and reuse idle connections for attachment downloads.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-authorization@1.0.0-beta.38

## 1.0.0-beta.23

### Patch Changes

- 8be5180: Reduce mobile page padding consistently across application templates and plugin pages while preserving tablet and desktop spacing.
- @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-plugin-authorization@1.0.0-beta.37

## 1.0.0-beta.22

### Patch Changes

- bb1dff2: **Breaking configuration migration:** Concurrency, Jobs and Queue now declare named configurations under `backends`, with `default` selecting a name in that map. Move all direct entries into `backends` in both YAML and application-owned configuration factories. Legacy, unknown and mixed top-level fields are rejected even when unused; Queue no longer ignores `connections`, `worker`, `jobs` or invalid defaults with a Memory fallback. Preserve existing adapter names, connections, namespaces, persistence paths and business resource names; no Redis data migration is required.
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

## 1.0.0-beta.21

### Minor Changes

- 139e754: Support safe IMAP selected-copy moves and deletion to Trash, with explicit source folders, durable protection for incomplete moves, attachment relocation, and visible deletion eligibility explanations.

  Discard stale IMAP content results whose attachment locations were retired or protected by a move, preserving the current message and allowing a fresh content retry.

### Patch Changes

- 6cc8acf: Show the last two non-whitespace characters of CJK names in default text avatars, with a shared avatar initials utility that preserves existing Latin and email fallback rules.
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
  - @nocobase/app-plugin-authorization@1.0.0-beta.35

## 1.0.0-beta.20

### Patch Changes

- 4027fde: Parse and preserve recipient display names, show invalid recipients beside composer fields, and reject invalid single or bulk sending requests before creating deliveries while keeping unfinished drafts editable.

## 1.0.0-beta.19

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

## 1.0.0-beta.18

### Patch Changes

- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

- 182d2d2: Advance queued mailbox deletion through bounded, yielding sweeps so small mailboxes do not wait one relay interval per cleanup stage, while preserving per-batch leases, transactions and failure backoff.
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
  - @nocobase/jobs@1.0.0-beta.5
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24

## 1.0.0-beta.17

### Patch Changes

- 58531da: Require HTTP-compatible UUID and clipboard helpers in browser source while preserving Node APIs. Use the shared helpers for mail composition, demo links, example records, template copy actions and workflow request identifiers.
- Updated dependencies [58531da]
- Updated dependencies [7f36872]
  - @nocobase/app-client@4.0.0-beta.3
  - @nocobase/jobs@0.1.0-beta.4
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/db@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-plugin-authorization@1.0.0-beta.31

## 1.0.0-beta.16

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- Updated dependencies [1952789]
- Updated dependencies [06e53be]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-authorization@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.0

## 1.0.0-beta.15

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Make mail synchronization and office workflow views refresh from committed state notifications, including empty sync results, failures, cancellation and lifecycle transitions. Add optional periodic reconciliation to the shared refresh scheduler, pause hidden views, and retain one-minute reconciliation for transient announcements and out-of-band changes. Reduce existing task, run, session and chat fallback reads to one minute while retaining time-based computer status checks, external indexing status reads, deployment health probes and bounded initialization waits.

  Announce knowledge rechunking start and completion even when no chunks change, and support optional committed status notifications from external indexers. Continue tracking pending index work when some sections have already failed.

  Preserve application providers when `renderWithApp` rerenders its page. Exercise mail refresh through real application services and fix the mail account navigation translation key exposed by those checks.

- 1952789: Reconnect the mail accounts Refresh action and workspace error retry action to realtime snapshot recovery after transient retries are exhausted. Preserve running synchronization state and resume account removal notifications without starting another synchronization job.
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
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/jobs@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.14

### Minor Changes

- dcd45ed: Give IMAP messages a reliable identity and track every remote copy. A message is identified by the server's OBJECTID `EMAILID`, then Gmail's `X-GM-MSGID`, then an RFC `Message-ID` proven by byte-identical MIME, and otherwise by its folder, UIDVALIDITY and UID. Each copy is stored in the new `mailMessageImapLocations` collection; read state, star state and folders are derived from the verified copies, flag changes and permanent deletion apply to every copy (permanent deletion now requires UIDPLUS), and a message without copies is removed only when a sync run completes after two matching full verification passes. Migration `202610250001_mail_imap_message_locations` upgrades existing IMAP locator messages and remote draft mirrors offline, preserving their identities, UUIDs and business data while backfilling locator sources and recorded positions. It does not contact mail servers or invent positions for local drafts, SMTP-accepted RFC records or other providers. Unsafe locators and conflicting tuple ownership fail preflight before structural changes; populated destructive rollback remains prohibited. UID, UIDVALIDITY, identity source and location status bounds are validated by application writes; this migration does not install database CHECK constraints, so direct database writes can bypass those bounds.

  Keep opaque remote attachment IDs out of local upload UUID queries so localized drafts can read their remote attachments on PostgreSQL while preserving upload ownership and expiration checks.

### Patch Changes

- 1993feb: Add user-event as a mail plugin test dependency.
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [1cd749c]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/db@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.9
  - @nocobase/app-plugin-authorization@1.0.0-beta.27

## 1.0.0-beta.13

### Minor Changes

- f675e8d: Add an optional participant filter to personal and managed message lists, public client query types and the Mail workspace. Full email addresses and @domain values match exact trimmed, lowercased From/To/Cc addresses; Bcc, Reply-To, display names and message content are excluded. Existing q keyword search, ownership boundaries, full conversation details and thread counts remain unchanged.

  Add the internal mailMessageParticipants schema and backfill historical addresses from stored sender/recipient JSON. Existing installations must use a maintenance window: back up the database, stop application writes and Mail synchronization/background workers, deploy and apply the migration, verify the complete historical backfill, then restart. Bounded reads and inserts limit memory and SQL parameters, not transaction duration or locks; this is not an online backfill. Measure mailbox size, migration time, lock/log impact and additional participant-row/index storage and write cost before upgrading. Invalid or unsupported historical addresses are skipped without truncating or rewriting original mail data.

  This release also corrects the released `202609030001_create_mail_tables` migration, which could never install on MySQL with utf8mb4 because two full unique indexes exceeded the 3072-byte key limit, or on SQL Server because signatures and message-folder links had duplicate account cascade paths. Fresh installations retain account foreign-key checks without a second direct cascade for those descendants; their identity/message parents still own cascading deletion. Fresh installs use an outbound storage-key limit of 667 characters (generated keys are 50 characters) and a provider subscription-ID limit of 412 characters, keeping each composite key within the limit. Existing successfully migrated databases are not resized or truncated. Operators of those installations should expect a checksum warning on the next `nocobase db apply`; review this correction and acknowledge it with `nocobase db repair` before proceeding.

  Cross-database regression fixtures now use valid local UUIDs without changing provider identifiers or search behavior.

## 1.0.0-beta.12

### Patch Changes

- 2a54505: Add optional fourth-argument completion details to MailComposer and MailWorkspaceComposer, preserving existing callback arguments. Details include every submission returned by that operation and a detached snapshot of the actual client request, or a separate saved-draft reference. Preserve pending, scheduled, failed and unknown statuses; a transport failure without a response has no submission IDs. Support asynchronous completion callbacks and isolate integration errors through optional onCompletionError without delaying closing, changing the send outcome or retrying mail. Business integrations should associate and deduplicate by submission ID rather than querying the latest sending record; this client callback is not a durable delivery event.
- 2a54505: Align the email address and optional login name inputs in the IMAP/SMTP account connection form. Keep helper text beneath the login name without stretching neighboring field grids, while preserving the stacked narrow-screen layout.

  Use consistent Chinese optional-field wording for the login name and sender name in the account connection form.

- 2a54505: Show specific English and Chinese guidance when a mail provider rejects account credentials, including checking the login name, password or authorization code, IMAP/SMTP access, and app-password requirements. Preserve the existing error reason and field violations without changing the connection form.
- 2a54505: Clarify the IMAP/SMTP Username as an optional login name with persistent help text in English and Chinese. Default omitted or blank login names to the mailbox address on the server, and trim explicit names without changing their case.
- 2a54505: Expose the application's resolved `NODE_ENV` to server providers without inheriting an embedded application's host process environment. Mail now warns once during production startup when its effective OAuth return URL still points to the legacy `/dev/mail/accounts` destination. The current root (`/`) default does not trigger the warning or register an account route: applications must register their own authenticated personal account page and configure `mail.oauthReturnUrl` to that page. This warning does not block startup, change configuration, or verify arbitrary client routes.
- 2a54505: Expose `prepareMailReply` and `MailComposerRequest` from the public client entry so custom pages can share the workspace's complete reply preparation, including incomplete-content loading and referenced inline-image uploads. Preserve existing recipient, subject, reply association and draft behavior. The browser-only helper does not open, save or send mail; callers retain loading, error and composer-session guards.
- 2a54505: Expose `useMailUnreadCount` and `MailUnreadCountState` from the public client entry for custom menus, and reuse the Hook in the navigation icon. Preserve current-user count semantics, local/realtime/reconnect/focus refresh, polling, debounce and serialized requests. The Hook distinguishes an unknown initial count from zero, retains the last successful count on refresh failure, and exposes loading/error state. Consumers must remount with session changes; separate Hook instances fetch independently without a global cache.
- 2a54505: Adapt the mail workspace to its available width: retain the three-column desktop view, show the message list or conversation on narrow screens, and provide mailbox navigation in a keyboard-accessible drawer. Returning to the list preserves its page and scroll position and ignores stale conversation responses.
- 2a54505: Compose all seven MAIL_* environment mappings with the Mail configuration section and preserve them in the examples application. Keep the legacy fully prefixed application-level mappings compatible. Deployment environment values now override configuration files and code defaults automatically: review existing OAuth, sync, webhook and jobs variables before upgrading, including empty or invalid integers. Applications with custom parsers must retain or override the section rules explicitly; calling the defaults factory alone does not inherit them. Mail server configuration and webhook secrets remain outside public browser configuration.
- 2a54505: Add optional accountsHref and headerActions to MailWorkspacePage. Applications can link the empty and populated workspace to their own personal account page and append actions without replacing Compose or Sync. The public MailAccountsPage remains available for application-owned personal account routes; the plugin registers no built-in Dev, settings or management pages or routes. Applications must register and authorize their account page and configure mail.oauthReturnUrl separately to their account page; the current default returns to the application's root.
- Updated dependencies [2a54505]
  - @nocobase/app-server@2.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.7

## 1.0.0-beta.11

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@3.0.0-beta.1
  - @nocobase/app-plugin-authentication@2.0.0-beta.6
  - @nocobase/app-plugin-authorization@1.0.0-beta.27
  - @nocobase/app-server@2.0.0-beta.4
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/jobs@0.1.0-beta.3
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.10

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

- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [c796cb9]
- Updated dependencies [98e79a5]
- Updated dependencies [fb7b576]
  - @nocobase/app-server@2.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.3
  - @nocobase/app-plugin-authorization@1.0.0-beta.26
  - @nocobase/app-client@3.0.0-beta.0
  - @nocobase/i18n@1.0.0-beta.6
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/jobs@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1

## 1.0.0-beta.9

### Patch Changes

- a6758ec: Point published package repository metadata to nocobase/nocobase while preserving each package's monorepo directory.
- Updated dependencies [487921c]
  - @nocobase/app-server@2.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.2
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/jobs@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1
  - @nocobase/app-plugin-authorization@1.0.0-beta.25

## 1.0.0-beta.8

### Patch Changes

- 860ef32: Move Mail and its offline provider example into the open-source NocoBase 3 workspace. Keep their package names, public APIs, database migrations, and version history, and publish future releases through the OSS release pipeline. The Examples template loads both plugins with three offline demo providers. Other templates keep Mail opt-in and do not load the demo.
- Updated dependencies [bb8484b]
  - @nocobase/app-client@2.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.1
  - @nocobase/db@1.0.0-beta.18
  - @nocobase/i18n@1.0.0-beta.5
  - @nocobase/jobs@0.1.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.1
  - @nocobase/app-plugin-authorization@1.0.0-beta.25

## 1.0.0-beta.7

### Patch Changes

- 391ff55: Republish against the 2.0.0 prerelease line of `@nocobase/app-server`, `@nocobase/app-client`, `@nocobase/app-plugin-authentication` and `@nocobase/app-plugin-ai-employee`. Those packages moved from `1.0.0-beta.N` to `2.0.0-beta.0` so that the breaking HTTP API changes they carry show in the major version, and the ranges these plugins published before, such as `^1.0.0-beta.33`, do not accept a 2.0.0 prerelease. This release changes no code; it publishes ranges such as `^2.0.0-beta.0` so the plugins install alongside the new versions.

## 1.0.0-beta.6

### Major Changes

- a220bf4: Move the commercial plugins' HTTP routes to the HTTP API rules: paths are camelCase segments under each plugin's namespace, standard methods replace `resource:action` actions, every input is validated, success answers `{ data }` or `{ data, meta }`, and every failure answers the standard error body, whose `reason` clients branch on.

  **Mail: routes follow the HTTP API rules.** Every route stays under `/api/mail`; these paths change:

  | Before                                                                    | After                                                                                  |
  | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
  | `GET /api/mail/unread-count`                                              | `GET /api/mail/messages/countUnread`                                                   |
  | `GET /api/mail/settings/operation-logs`                                   | `GET /api/mail/settings/syncRuns` and `GET /api/mail/settings/submissions`, each paged |
  | `GET /api/mail/sync-runs`                                                 | `GET /api/mail/syncRuns`                                                               |
  | `GET /api/mail/sync-runs/{syncRunId}`                                     | `GET /api/mail/syncRuns/{syncRunId}`                                                   |
  | `POST /api/mail/sync-runs/{syncRunId}/retry`                              | `POST /api/mail/syncRuns/{syncRunId}/retry`                                            |
  | `POST /api/mail/sync-runs/{syncRunId}/cancel`                             | `POST /api/mail/syncRuns/{syncRunId}/cancel`                                           |
  | `POST /api/mail/messages/bulk`                                            | `POST /api/mail/messages/sendBulk`                                                     |
  | `POST /api/mail/messages/drafts`                                          | `POST /api/mail/messages/saveDraft`                                                    |
  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/draft-conflict` | `POST /api/mail/accounts/{accountId}/messages/{messageId}/resolveDraftConflict`        |
  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/content/retry`  | `POST /api/mail/accounts/{accountId}/messages/{messageId}/retryContent`                |
  | `PATCH /api/mail/accounts/{accountId}/messages/{messageId}/labels`        | `POST /api/mail/accounts/{accountId}/messages/{messageId}/modifyLabels`                |
  | `POST /api/mail/management/messages/actions`                              | `POST /api/mail/management/messages/batchApply`                                        |

  `POST /api/mail/authorizations`, `/accounts/connect`, `/templates`, `/labels`, `/attachments` and `/accounts/{accountId}/signatures` answer `201` instead of `200`. `DELETE /api/mail/accounts/{accountId}` answers `202` with the account in its `removing` status, or `202` with no body when the removal already finished. `PATCH` on a template, label or signature changes only the fields it sends; an omitted field keeps its stored value instead of being cleared. The OAuth callback and the push webhook are root routes and unchanged, including the callback's own error body for a missing `state`.

  Lists page in the standard way. `/syncRuns`, `/submissions`, `/settings/syncRuns`, `/settings/submissions` and `/management/messages` take `page` and `pageSize` and answer `{ data, meta: { page, pageSize, total } }`, replacing `offset`, `limit`, `withTotal` and the `{ items, total }` body; their unpaged variants are removed, and the administrators' operation logs are no longer one unpaged object silently cut at 200 rows. Bounded lists (`/providers`, `/accounts`, an account's identities, signatures and folders, `/templates`, `/labels`, `/settings/accounts`, `/management/accounts` and a managed account's folders) answer `{ data, meta: { total } }`. `/messages` and a conversation's messages take `pageSize` and `pageToken` and answer `meta: { nextPageToken, total }`, replacing `cursor`, `offset`, `limit` and `withTotal`. Search is `q` instead of `query`. `pageSize` defaults to 20 and is capped at 100. Every JSON body is validated by a strict schema, so an unknown field, including the previously ignored `automaticSyncIntervalMinutes`, sync `batchSize` and sync `maxMessages` (which no longer capped an import), is `400 INVALID_INPUT`. `initialSyncReceivedAfter`, `receivedAfter` and `scheduledAt` must be RFC 3339 date-times.

  Errors use the standard body `{ error: { code, status, reason, domain: 'mail', message, localizedMessage, requestId } }` in place of `{ error: { code, ns, key, params, message } }`; the translated text moves to `localizedMessage`. `MAIL_ACCESS_DENIED` (`403`), `MAIL_IDEMPOTENCY_CONFLICT` (`409`), `MAIL_MESSAGE_NOT_FOUND` and `MAIL_SYNC_RUN_NOT_FOUND` (`404`) and `INVALID_MAIL_REQUEST` (`400`, or `415` for an upload that is not multipart) keep their reasons. A JSON body over 8 MiB or an attachment upload over 27 MiB is `413` with reason `BODY_TOO_LARGE` instead of `INVALID_MAIL_REQUEST`. The catch-all `422 MAIL_REQUEST_FAILED` is gone: a missing account, identity, signature, label, template, submission, draft, attachment or folder is `404` when the path names it and `400` with a field violation when the body does (`MAIL_ACCOUNT_NOT_FOUND` and the like); a state that forbids the operation is `400 FAILED_PRECONDITION` (`MAIL_ACCOUNT_INACTIVE`, `MAIL_ACCOUNT_REMOVING`, `MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED`, `MAIL_SYNC_RUN_STATE_INVALID`, `MAIL_SUBMISSION_STATE_INVALID` and others); a taken label name or an account connected to another user is `409 ALREADY_EXISTS`; an outdated draft revision is `409 ABORTED MAIL_DRAFT_REVISION_OUTDATED`; a Provider failure is `MAIL_PROVIDER_REQUEST_FAILED`, `429` when rate-limited and `503` when unreachable, with the public Provider error in `metadata`; a missing account behind `/management/accounts/{accountId}/folders` is `404 MAIL_ACCOUNT_NOT_FOUND`; input Mail rejects below the schema, such as an unreadable `pageToken`, is `400 INVALID_MAIL_REQUEST` with a field violation; anything unexpected, a `TypeError` included, is an opaque `500`.

  `MailService` gains `updateSignature` and `updateTemplate`, `updateLabel` takes `MailUpdateLabelInput`, `removeAccount` resolves the removing account, `listManagedOperationLogs` is replaced by `listManagedSyncRunsPage` and `listManagedSubmissionsPage`, and `MailStartSyncInput` drops `maxMessages`. `MailClient` follows: `listManagedOperationLogs` and `MailManagedOperationLogsView` are replaced by `listManagedSyncRunsPage` and `listManagedSubmissionsPage`, `removeAccount` resolves the removing account, `listSyncRunsPage` and `listSubmissionsPage` take an options object, `listManagedMessages` takes `{ page, pageSize, q, ... }`, `listMessages` and `listConversationMessages` take `pageSize`, `pageToken` and `q`, and `listSyncRuns` and `listSubmissions` are removed. `mailErrorMessage` shows the server's `localizedMessage` for display, and the workspace recognizes a missing message by its `reason`. The Mail example's pages use the new paging.

  **AI Knowledge Base: routes follow the HTTP API rules.** Knowledge bases are served under `/api/aiKnowledgeBases`, addressed by their public key, and every other resource of the plugin under `/api/aiKnowledgeBase`; the `/api/ai/...:action` routes are removed:

  | Before                                                                                     | After                                                                                                                                                                |
  | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `GET /api/ai/aiKnowledgeBase:list`                                                         | `GET /api/aiKnowledgeBases` (`page`, `pageSize` up to 100, `q`, `vectorDatabaseKey`)                                                                                 |
  | list filtered by `filter[key]`                                                             | `GET /api/aiKnowledgeBases/{key}`                                                                                                                                    |
  | `POST /api/ai/aiKnowledgeBase:create`                                                      | `POST /api/aiKnowledgeBases` (`201`)                                                                                                                                 |
  | `POST /api/ai/aiKnowledgeBase:update?filterByTk={id}`                                      | `PATCH /api/aiKnowledgeBases/{key}`                                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBase:destroy?filterByTk={id}`                                     | `DELETE /api/aiKnowledgeBases/{key}` (`204`)                                                                                                                         |
  | `POST /api/ai/aiKnowledgeBase:runHitTest`                                                  | `POST /api/aiKnowledgeBases/{key}/search`                                                                                                                            |
  | `GET /api/ai/aiKnowledgeBase:checkVectorStoreChanged?key=`                                 | `GET /api/aiKnowledgeBases/{key}/vectorStoreStatus`                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBase:confirmVectorStoreChanged?key=`                              | `POST /api/aiKnowledgeBases/{key}/confirmVectorStoreChange`                                                                                                          |
  | `GET /api/ai/aiKnowledgeBase:listStorageDisks`                                             | `GET /api/aiKnowledgeBase/storageDisks`                                                                                                                              |
  | `GET /api/ai/aiKnowledgeBase:listExternalVectorStoreProviders`                             | `GET /api/aiKnowledgeBase/vectorStoreProviders`                                                                                                                      |
  | `GET /api/ai/aiKnowledgeBaseDocs:list?filter[knowledgeBaseKey]=`                           | `GET /api/aiKnowledgeBase/documents?knowledgeBaseKey=` (`q` searches titles)                                                                                         |
  | `GET /api/ai/aiKnowledgeBaseDocs:get?filterByTk=`                                          | `GET /api/aiKnowledgeBase/documents/{documentId}`                                                                                                                    |
  | `GET /api/ai/aiKnowledgeBaseDocs:download?filterByTk=`                                     | `GET /api/aiKnowledgeBase/documents/{documentId}/download`                                                                                                           |
  | `POST /api/ai/aiKnowledgeBaseDocs:upload?knowledgeBaseKey=`                                | `POST /api/aiKnowledgeBase/documents` (`201`; `knowledgeBaseKey` is a form field, the query parameter is no longer read)                                             |
  | `GET /api/ai/aiKnowledgeBaseDocs:getUploadStorage?knowledgeBaseKey=`                       | `GET /api/aiKnowledgeBases/{key}/uploadConstraints`                                                                                                                  |
  | `POST /api/ai/aiKnowledgeBaseDocs:vectorization?knowledgeBaseKey=&id=`                     | `POST /api/aiKnowledgeBases/{key}/vectorizeDocuments` with `{ documentIds? }` (`202`); re-vectorizing every document of the App is no longer possible in one request |
  | `POST /api/ai/aiKnowledgeBaseDocs:destroy?filterByTk=`                                     | `DELETE /api/aiKnowledgeBase/documents/{documentId}` (`204`), or `POST /api/aiKnowledgeBase/documents/batchDelete` with `{ documentIds }` (`204`)                    |
  | `GET /api/ai/aiKnowledgeBaseDocSegments:list?knowledgeBaseDocsId=`                         | `GET /api/aiKnowledgeBase/documents/{documentId}/segments` (`q`, `enabled`)                                                                                          |
  | `GET /api/ai/aiKnowledgeBaseDocSegments:getSegment`                                        | `GET /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}`                                                                                              |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:updateSegment`, `:updateQuestions`, `:setEnabled` | `PATCH /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}`                                                                                            |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:deleteSegment`                                    | `DELETE /api/aiKnowledgeBase/documents/{documentId}/segments/{segmentUid}` (`204`)                                                                                   |
  | `POST /api/ai/aiKnowledgeBaseDocSegments:regenerate`                                       | `POST /api/aiKnowledgeBase/documents/{documentId}/regenerateSegments` (`202`)                                                                                        |
  | `GET /api/ai/aiVectorDatabases:list`, `:listEnabled`                                       | `GET /api/aiKnowledgeBase/vectorDatabases` (`enabled=true` for the enabled ones)                                                                                     |
  | `GET /api/ai/aiVectorDatabases:get?filterByTk=`                                            | `GET /api/aiKnowledgeBase/vectorDatabases/{id}`                                                                                                                      |
  | `POST /api/ai/aiVectorDatabases:create`                                                    | `POST /api/aiKnowledgeBase/vectorDatabases` (`201`)                                                                                                                  |
  | `POST /api/ai/aiVectorDatabases:update?filterByTk=`                                        | `PATCH /api/aiKnowledgeBase/vectorDatabases/{id}`                                                                                                                    |
  | `POST /api/ai/aiVectorDatabases:destroy?filterByTk=`                                       | `DELETE /api/aiKnowledgeBase/vectorDatabases/{id}` (`204`)                                                                                                           |
  | `POST /api/ai/aiVectorDatabases:testConnection?filterByTk=`                                | `POST /api/aiKnowledgeBase/vectorDatabases/{id}/testConnection`                                                                                                      |
  | `POST /api/ai/aiVectorDatabases:testConnection`                                            | `POST /api/aiKnowledgeBase/vectorDatabases/testConnection`                                                                                                           |
  | `GET /api/ai/aiVectorDatabases:findRelatedKnowledgeBase?vectorDatabaseKey=`                | `GET /api/aiKnowledgeBases?vectorDatabaseKey=`                                                                                                                       |
  | `GET /api/ai/aiVectorDatabases:listProviders`                                              | `GET /api/aiKnowledgeBase/vectorDatabaseProviders`                                                                                                                   |

  A success is `{ data }` and a list `{ data, meta: { page, pageSize, total } }` instead of `{ data: { data, meta: { count, page, pageSize } } }`; `paginate=false` is gone and `pageSize` is capped at 100. The editor catalogs (`storageDisks`, `vectorStoreProviders`, `vectorDatabaseProviders`) answer `{ data, meta: { total } }`. Every id in a response (knowledge base, document, segment, vector database, and a segment's document and shard ids) is a string and `enabled` a boolean on every database, where SQLite and MySQL answered numbers and `0`/`1` before; ids are accepted only as strings, including a segment question's `id`. Deletes answer `204` with no body instead of `{ success: true }`. JSON bodies are validated and strict, so an unknown field, such as `managedBy` or a counter, is `400 INVALID_INPUT`, and a knowledge base's `key` can no longer be changed by an update. Errors use the standard body `{ error: { code, status, reason, domain: 'aiKnowledgeBases', message, requestId } }` in place of `{ code, message, errors }`: no AI settings access is `403 AI_SETTINGS_ACCESS_REQUIRED` (was `FORBIDDEN`); a missing knowledge base, document, segment or vector database named in the path is `404` (`KNOWLEDGE_BASE_NOT_FOUND`, `DOCUMENT_NOT_FOUND`, `SEGMENT_NOT_FOUND`, `VECTOR_DATABASE_NOT_FOUND`) where some answered `200 null` or `500` before, and one named in the body is `400` with a field violation; `LOCAL_KNOWLEDGE_BASE_REQUIRED` is `400 FAILED_PRECONDITION`; a stale segment hash is `409 ABORTED SEGMENT_CONTENT_CHANGED`; a config-managed vector database is `400 FAILED_PRECONDITION VECTOR_DATABASE_CONFIG_MANAGED` and one still in use `400 VECTOR_DATABASE_IN_USE` (both were `409`); an existing vector table is `409 ALREADY_EXISTS TABLE_ALREADY_EXISTS`; a duplicate knowledge base key is `409 KNOWLEDGE_BASE_ALREADY_EXISTS`; missing vector settings, a disallowed disk and invalid connection properties are `400` (`VECTOR_CONFIG_REQUIRED`, `STORAGE_DISK_NOT_ALLOWED`, `INVALID_CONNECT_PROPS`) instead of `500`; upload errors keep their codes as reasons, with `413 UPLOAD_TOO_LARGE` for a file over 100 MiB, `415 UNSUPPORTED_UPLOAD_CONTENT_TYPE` for a request that is not multipart, `400 UNSUPPORTED_FILE_TYPE` for an extension that is not accepted (was `415`) and `503 UNAVAILABLE STORAGE_UNAVAILABLE`; an upload request over 101 MiB or a JSON body over 1 MiB is rejected with `413 BODY_TOO_LARGE` before it is read; a missing document named in `batchDelete` is `400 DOCUMENT_NOT_FOUND` with a field violation even when the body names only one. An unexpected failure is an opaque `500` that no longer carries the underlying message.

  The client service now speaks these routes through `createKnowledgeBaseApiTransport(api)`, which replaces `createKnowledgeBaseActionClient`; `KnowledgeBaseApiTransport` and `KnowledgeBaseRequestOptions` replace `KnowledgeBaseActionClient` and `KnowledgeBaseActionOptions`. `updateKnowledgeBase` and `deleteKnowledgeBase` take the knowledge base's key instead of its id. `normalizePagedResult` reads only `{ data, meta }` and no longer accepts a bare array, `rows`/`count` or a nested `data`; `normalizeKnowledgeBaseError` reads `status` and `reason` from `ApiClientError` and no longer parses the payload; `conflict` is set only for `SEGMENT_CONTENT_CHANGED`. The embedding services and models the editor offers come from the AI Employee plugin's `GET /api/aiEmployee/models?type=EMBEDDING`. The Registry items carry the same changes and require plugin version `>=1.0.0-beta.0 <2.0.0`; the `providers` item no longer calls the removed S3 presign and ZIP encoding actions, and no longer offers `.zip` uploads, which the server rejects.

  **Pro example: `GET /api/pro-example` is now `GET /api/proExample`** and answers `{ data: { scope, plugin, message } }`; an anonymous request gets the standard `401` error body.

- 7b77c1a: Define a deliberate Mail integration surface, publish the composer components and HTTP contract, and make Provider capabilities extensible.

### Minor Changes

- b6d3ac4: Run mailbox synchronization and scheduled sending on the application's jobs service instead of `@nocobase/queue`. Mail submits its tasks to its own executor on the `@nocobase/app-plugin-mail` scope, starts consuming when the application starts, and lets running tasks finish before it shuts down. The application must compose `JobExecutorServiceProvider` from `@nocobase/app-server/jobs` and a `jobs` configuration, as the default template does; without it, Mail refuses to start and says what to add. `mail.jobs`, or its override `MAIL_JOBS`, names the `jobs` configuration the tasks run on, so Mail can have its own `concurrency` or backend; left out, they follow `jobs.default`, and a name that `jobs` does not define stops the application from starting. `@nocobase/jobs` replaces `@nocobase/queue` as a peer dependency. Deployments with more than one instance need a `redis` jobs configuration. Tasks still waiting in a queue connection are not moved: synchronization runs are recovered by maintenance, but let a `redis` or `database` queue connection drain scheduled messages before upgrading.
- ff22cac: Answer mail Provider failures with the status they mean instead of an opaque `500`. A route that waits for the Provider now answers `429 RESOURCE_EXHAUSTED` when Gmail, Microsoft Graph or an IMAP/SMTP server throttles it or a quota ran out, with `Retry-After` and `metadata.retryAfter` in seconds when the Provider gives a delay; `503 UNAVAILABLE` when the Provider cannot be reached, times out or fails on its side; and `400 FAILED_PRECONDITION` with reason `MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED` when the account's authorization was revoked or has expired. Connecting an account with credentials the Provider refuses answers `400 INVALID_ARGUMENT` with the new reason `MAIL_ACCOUNT_CREDENTIALS_INVALID` and a field violation on `password`, and any other Provider refusal while connecting or starting an OAuth authorization answers `400 FAILED_PRECONDITION` `MAIL_PROVIDER_REQUEST_FAILED`; all of these were `500` before. A Provider that cannot download attachments answers `400 FAILED_PRECONDITION` `MAIL_PROVIDER_OPERATION_UNSUPPORTED`. Clients that branched on `MAIL_PROVIDER_REQUEST_FAILED` for a revoked authorization on message actions now receive `MAIL_ACCOUNT_REAUTHORIZATION_REQUIRED` instead.

  Provider failures are classified more precisely, which background synchronization and sending also see: an OAuth token request that is throttled or fails with a 5xx is retried rather than marking the account for reauthorization, a non-JSON error page from a token endpoint is no longer reported as invalid content, Microsoft Graph's `Retry-After` is read as an HTTP date too, and IMAP `[THROTTLED]`, `[UNAVAILABLE]`, `[EXPIRED]` and `[AUTHORIZATIONFAILED]`, imapflow's throttling and socket timeouts, and SMTP replies that report a sending rate limit get their own categories.

  The OpenAPI document now lists `429` and `503` only on the routes that wait for the Provider — connecting an account, updating, moving or deleting a message, retrying message content and downloading a Provider attachment — and no longer on sending, bulk sending, saving drafts, resolving draft conflicts or starting an OAuth authorization, which never answered them.

### Patch Changes

- 7b77c1a: Add Gmail, Microsoft 365, and IMAP/SMTP mock accounts with account management, editable templates and signatures, labels, all mail, sync logs, a complete Mail workspace, and simulated delivery. Reuse Mail's account management page and its management panels in the example.
- ff22cac: Declare every `/api` route in the application's OpenAPI document, served as Swagger UI at `/api/swagger/docs` and as JSON at `/api/swagger` for a signed-in user or an API key. Mail's routes are tagged `Mail` with operationIds such as `mailSendMessage`, the knowledge base's are tagged `AiKnowledgeBase` with operationIds starting with `aiKnowledgeBases`, and the pro example's route is `proExampleGetGreeting`. Each route documents its parameters, request body, response schema and the error statuses it can return — `403` only where it checks a permission, and `400` from its input validators plus any other `400` it answers, such as a failed precondition — including the multipart attachment and document uploads (`413`, `415`) and the binary downloads. Inputs are now validated with `apiValidator`, which answers invalid input exactly as before. The knowledge base plugin moves from zod 3 to zod 4 (the workspace catalog version), because the document generator cannot read zod 3 schemas; its input `fieldViolations` now carry zod 4's wording, while their codes and reasons are unchanged. Requires the `@nocobase/app-server` release that adds the OpenAPI document. The pro example's README describes how its route is declared, which statuses it lists and how its test checks the declaration. The mail example's `AGENTS.md` describes the same declaration pattern.
- 7b77c1a: Skip empty IMAP UID ranges during incremental sync so mailboxes with sparse UIDs complete without repeatedly scheduling empty pages.
- 7b77c1a: Open Mail logs on the Sync logs tab by default.
- 7b77c1a: Use Shadcn components for the Mail client's interactive controls.

## 0.1.0-beta.5

### Patch Changes

- 7f1312d: Add virtual standard folders that aggregate matching folders across mail accounts while preserving direct access to each account's actual folders. Show mailbox accounts as collapsible folder trees, localize provider system folders, and order folders by mail function before custom names. Export Mail environment mappings for applications to wire through the current configuration API.
- 7f1312d: Harden IMAP mailbox selection and UID validation, reconcile remotely deleted messages during synchronization, and preserve local messages when provider searches fail.
- 7f1312d: Localize the initial mail sync date picker in Chinese and keep the connected accounts table scrollable on narrow screens.

## 0.1.0-beta.4

### Patch Changes

- 7b54d97: Show actionable, localized mail provider error details for Gmail quota, authorization, and timeout failures without exposing raw provider messages.
- 7b54d97: Bound first-time mailbox imports to a recent date, batch Gmail message reads, and pace quota usage with retry backoff.
- 7b54d97: Use an aligned calendar popover for selecting the initial mail sync date.

## 0.1.0-beta.3

### Minor Changes

- 47f218d: Declare the Mail environment variables on `mailConfig`

  `mailConfig` now declares `MAIL_OAUTH_CALLBACK_URL`, `MAIL_OAUTH_RETURN_URL`, `MAIL_AUTOMATIC_SYNC_INTERVAL_MS`, `MAIL_SYNC_BATCH_SIZE`, `MAIL_PUSH_WEBHOOK_URL` and `MAIL_PUSH_WEBHOOK_SECRET` itself, the way the current OSS template declares every section's variables, and `pnpm nocobase config env` lists them. Registering `mailConfig` in `server/config/index.ts` is all an application does to make them take effect; applications created from the current template have no `server/environment.ts` to edit.

  The README and Skill now say so, and tell agents to register the plugin with `pnpm nocobase plugin register mail`, since the `plugin:register` script alias no longer exists in generated applications.

## 0.1.0-beta.2

### Minor Changes

- c857ecb: Add a configurable OAuth return URL for production Mail account connection pages and preserve authorization status query parameters after callback completion.

### Patch Changes

- c857ecb: Make Mail startup resilient when the application has not registered its `mail` configuration namespace, validate configuration errors with actionable paths, and document the required application configuration wiring.
- c857ecb: Clarify production OAuth callback and return-page configuration for Mail integrations.

## 0.1.0-beta.1

### Patch Changes

- d646023: Remove duplicated package documentation from the published Mail plugin package and keep user-facing documentation in the main NocoBase documentation site.
- d646023: Use Microsoft Graph well-known folder identifiers when normalizing provider folders, preserve additional folders that share a standard type, and keep IMAP special-use Drafts folders consistent with normalized message draft state.
- d646023: Show account-specific mail folders inline with standard folders, add account markers in the all-accounts view, and keep folder selection in the current account scope.
- d646023: Remove the unreliable unread count badge from the mail folder sidebar while keeping message unread state and filtering unchanged.
- 339e583: Update Mail configuration guidance for applications generated from the OSS default template following retirement of the Pro template.
- 73e0030: Use date-scoped IMAP UID searches for initial mailbox history so sparse UID spaces do not require scanning empty ranges before the configured received-after boundary.

## 0.1.0-beta.0

### Minor Changes

- 5f89965: Add the Mail plugin with built-in Gmail, Microsoft 365, and IMAP/SMTP adapters, automatic provider registration, and extension contracts for third-party providers. Register Mail in the Pro default application template with server configuration and environment mappings.

  Provide account connection and lifecycle management, sending identities, reusable templates with current-record variables, rich-text signatures, inbound and outbound attachments, automatic draft saving and recovery, replies, forwards, scheduled delivery, and separate per-recipient bulk sending. Use a shared composer in the Mail center and development send page, preserve each account's message, attachments, and signature when switching senders, and preserve editing during background autosaves. Preserve forwarded content, formatting, and attachments without duplicating the original body. Confirm account deactivation and template or signature deletion, and explain template placeholder requirements.

  Add automatic and manual mailbox synchronization, push webhooks with subscription renewal, synchronization retry and cancellation, and a global unread indicator. Configure automatic synchronization through server configuration. Preserve IMAP folder pagination and mailbox selection, handle missing UIDNEXT metadata, retain Gmail recovery checkpoints, load Microsoft inline attachments, and prevent implicit permanent IMAP deletion. Refresh mailboxes after accepted sends and support configurable IMAP sent-copy archiving without retrying confirmed deliveries. Consolidate the unreleased schema into one initial migration, including synchronization recovery state, incomplete message metadata, and synchronization deletion records.

  Preserve request identity after lost send responses, distinguish temporary and permanent SMTP failures from unknown delivery outcomes, and report partially accepted deliveries with accepted and rejected recipients without retrying accepted recipients. Keep attachment preparation failures classified as unsent. Add persistent delivery histories with recipient details, expandable batch totals, safe retry and pending-delivery cancellation, and pagination that keeps complete batches together.

  Improve the responsive Mail center and conversation reading layout with isolated, script-disabled HTML rendering that preserves email styles and authenticated inline images. Resize message bodies as content loads, mark opened messages as read, preserve conversation expansion choices, keep single messages expanded, and show labels, notes, to-do controls, and localized action tooltips. Improve rich-text heading and font-size controls, paragraph spacing, form spacing, management selection, and signature ordering. Exclude drafts from non-draft lists before pagination and hide draft read-state controls.

  Unify account, management, and log table pagination with server-side totals, numbered pages, direct page entry, and page-size selection while retaining the Mail center's cursor pagination. Show account owner names and provide permission-protected management detail drawers and attachment downloads. Remove the unsafe cross-account move control, provider message ID column, standalone Mail application route, and administration operation-log page. Keep the development Mail center, account management, and consolidated send, bulk, and synchronization logs available, with redirects from the previous send tabs.

  Keep folder membership and signatures in dedicated sources of truth, enforce account and identity ownership, cascade account-owned records, and clean up temporary OAuth credentials and published outbox records. Preserve local draft attachment contents, scope the client to its application container, expose supported server integration and background-runtime contracts, and retain translation metadata in HTTP errors. Store provider credentials as plain JSON in the core credential store; encryption is left to a separate plugin. Expand persistence, ownership, provider, API, and UI regression coverage, enforce coverage thresholds, and update integration documentation and plugin guidance.

  Hide suspended accounts and their messages from the Mail center and unread count while preserving management access to synchronized mail. Explain this behavior in the deactivation confirmation.

  Fix Microsoft Graph attachment metadata queries by qualifying the fileAttachment contentId property, allowing draft and forwarded messages to send without HTTP 400 errors while preserving inline image metadata.

  Import all date-scoped mail history in resumable batches, interleave new-mail synchronization, recover abandoned queue tasks, and rescan expired cursors without skipping mail. Preserve incomplete message metadata, expose independent content retries, and display recovery and partial-content progress.

  Preserve mail error details in application logs, route cleanup and realtime failures through the shared logger, and record sending, synchronization, and retry outcomes with correlation fields without changing delivery behavior when logging fails.

  Show accepted messages with provider IDs in the known Sent folder immediately, reconcile them with later mailbox synchronization, and prevent stale provider drafts from reverting accepted messages. Hide synchronized duplicates of editable local drafts before pagination and preserve confirmed delivery when local cleanup fails.

  Reorganize the Mail application Skill into focused configuration, client integration, sending, and synchronization references. Clarify production OAuth return handling, provider capabilities, delivery retry boundaries, and resumable synchronization without a total history cap.

  Unify personal and management message mutations, including local draft deletion; refresh mailbox data on realtime changes while preserving reading and composing state; drain background synchronization work on shutdown. Separate shared contracts, scheduling, delivery, and composer state responsibilities while preserving existing public exports.

  Recover failed initial mailbox loads on realtime changes and mark newly displayed replies in an open conversation as read after refreshing.

  Fix PostgreSQL folder and label queries, index creation, and address searches with persisted text projections. Preserve editable Gmail drafts and attachments across changing provider message IDs. Honor Reply-To, keep explicit unread state and mailbox pagination during refreshes, bound automatic read writes, coalesce badge refreshes, preserve notifications across service boot order, and prefilter IMAP history by receipt date before downloading bodies.

  Store absent mail received and sent timestamps as SQL NULL so PostgreSQL accepts messages with missing date metadata and clears dates consistently on updates.

  Save drafts silently after two seconds of inactivity using local editing, inline save status and browser recovery, without interrupting typing, closing, attachments or sending. Retain a manual Save draft action that closes the composer only after the latest content is persisted. Preserve editing on failure, reload the latest draft before reopening and validate save acknowledgements against stale revisions. Transfer submitted content and attachments to durable outgoing snapshots, remove drafts after accepted, failed, unknown or partially accepted delivery, retry failed snapshots independently, and prevent late saves or synchronization from resurrecting closed drafts.

  Keep scheduled messages in Drafts with their send time and status until delivery, and require successful cancellation before editing or rescheduling. Preserve recipients and attachments, prevent cancelled jobs from sending, and protect in-progress and uncertain deliveries against duplicate sends. Show a dedicated detail banner and compact list badges, place cancellation beside the scheduled time, and expose full date and timezone details on hover.

  Allow sending without a subject after composer confirmation, including scheduled and separate delivery, and allow templates without a subject. Accept HTML-only and image-only bodies for single and bulk sends while retaining subject and body type and size validation and requiring a non-empty body. Preserve the authored message body when sending or saving so sanitized or edited signatures are not duplicated. Newly created and imported signatures are not automatically defaults; allow clearing a default, including the only signature, by clicking its Default badge.

  Support rich-text image uploads with authenticated previews, CID references, and proportional resizing through a drag handle or arrow keys. Preserve image dimensions and inline delivery data through drafts and sends. Hide inline images from attachment lists, counts and indicators while retaining their body previews; keep regular image and document attachments visible. Allow deleting selected editor images and drop attachment references when the final body reference is removed. Clear retained inline font sizes when changing heading levels, track the caret in the heading selector, and align heading spacing in the editor and message details.

  Include original content and inline images in replies, preserve quotes through draft saves, and prevent duplicate original bodies in Microsoft replies. Allow removing and restoring quoted content while preserving authored text and attachments, without the provider reinserting removed reply content. Collapse recognized HTML and plain-text history when reading, with accessible expansion controls. Adapt HTML bodies to light and dark application themes while restoring sender formatting on returning to light mode.

  Show sender and recipient names with address fallbacks, avoid duplicate sender addresses, and show recipients in message details. Place header actions beneath timestamps in narrow detail panes. Add global reply and forward buttons below conversation details, targeting the latest non-draft message regardless of collapsed state or loading older pages. Exclude drafts from conversation content and counts before pagination while keeping them in Drafts.

  Align mail page containers and headers with the application template layout. Remove the duplicate mail center header and conflicting height constraints, place search in the mailbox toolbar, and keep log navigation below its page header. Show the current message range and total on one line immediately before compact previous and next arrow buttons, with the whole pagination group aligned right. Clarify English and Chinese copy for account connections, synchronization, signatures, label deletion and provider acceptance, including automatic synchronization after connection and initial progress in Sync logs. Throttle focus refreshes to once every 30 seconds and avoid reloading composer identities and folders when account metadata is unchanged.

  Bound background IMAP body reads to 2 MiB per message and on-demand content reads to 16 MiB. Stream attachments independently without downloading entire messages, preserve synchronization pagination and checkpoints, enforce protocol response allocation limits, and avoid encoded attachment sizes in download Content-Length headers.

  Remove accounts asynchronously in bounded database batches with durable work, restart recovery, retryable cleanup failures and visible removal status. Fence late synchronization and sending results so removed accounts cannot be repopulated. Return HTTP 202 for removal while preserving provider messages. Index active synchronization recovery and align removal folder batches with the existing index to reduce scans and sorting.

  Use one initial migration for the complete unreleased Mail schema, including address search, account cleanup, synchronization recovery, scheduled drafts and draft states. Development databases that ran the former migration sequence require a fresh database for this baseline.

  Remove icons from the Mail development submenu while retaining its parent navigation icon.

### Patch Changes

- 5f89965: Clarify mailbox provider configuration, stable instance names, OAuth callbacks and secret handling, and optional client-side sent-mail archiving in the template example and Mail configuration guide.
- 5f89965: Normalize core mail folders across IMAP, Gmail, and Microsoft providers, and group SMTP sent messages with IMAP replies using RFC reply headers when provider conversation IDs are unavailable, including existing stored messages.
- 5f89965: Keep automatic mailbox synchronization running when maintenance tasks fail, and isolate account scheduling errors so other accounts can continue syncing.

## 0.0.1

### Patch Changes

- Add authenticated mail sending with persisted idempotency and explicit
  indeterminate submission results.
- Add resumable, bounded mailbox synchronization through a transactional
  Outbox, Queue Job adapter, and initial-sync catch-up watermark.
- Add the Mail database schema, runtime service wiring, and Provider contracts.
- Add one-time PKCE OAuth orchestration and a replaceable database credential
  store for concrete Provider plugins.
- Add `/dev/mail/center` for mailbox-style inspection, `/dev/mail/management`
  for the complete synchronized message table, and `/dev/mail/send` for test
  sending.
- Add a development Mail workspace with account and folder navigation, indexed
  folder filtering, and Provider-native conversation detail.
- Recover interrupted pending sends, terminal OAuth failures, and expired sync
  cursors; paginate folder discovery and renew long-running sync leases.
- Add Server error translations, local shadcn UI primitives, and an App-facing
  Mail Plugin Skill.
- Add a permission-protected Mail account management page under Settings with
  explicit account-type selection and OAuth association.
- Keep account management in Mail settings and expose synchronization and send logs from the Mail development pages.
- Add a Settings send-log page backed by authenticated submission history.
- Show all users' connected mailboxes in Mail Settings while preserving
  account-owner synchronization boundaries.
- Remove account association controls from the all-user Mail account page.
- Move initial-sync limits and mailbox synchronization actions from Settings
  to the development Mail accounts page.
