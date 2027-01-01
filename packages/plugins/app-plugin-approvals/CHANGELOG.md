# @nocobase/app-plugin-approvals

## 3.0.0-beta.7

### Minor Changes

- 019d249: Show the events of an approval version read-only in the community edition, on the version page's Events tab and in each step's details, and export the event components for extensions. `approvals check --offline`, `build`, `verify` and `test` now accept people conditions that other plugins declare, such as department leaders. `ExtensionAccessFlag` no longer includes `remove`; deleting approvals has its own permission.
- 707b225: Allow approval extensions to manage child steps and let participants select the task that determines their form permissions.
- ef14580: Show the child steps of an approval extension's container step in the flow diagram, the node list, the expected path, the progress and the activity, and let a person with pending tasks at several steps switch between them without losing what they typed.
- 3edb8bc: Let approval extensions offer `afterEnter` and `afterLeave` hooks on the steps they add. A step type declares them with `hooks`, and approvals can then write `hooks/node.<key>.afterEnter.ts` and `hooks/node.<key>.afterLeave.ts` for the step. Hooks of a phase the type does not declare still fail the check.

### Patch Changes

- 885be9a: Enforce approval field permissions when uploading, downloading, and reusing attachments.
- ef14580: Show in the progress when a container step was rejected, returned or skipped, name the step of each task a container opened in the approval lists, and count a container's child steps under the expected path.
- ef14580: Pass matched child steps to approval previews, mark group errors in the node list, and open the linked task when switching documents.
- f52561b: Identify system actions in approval hooks and include fields saved by plugin steps alongside changes made on submission.
- dbf95cb: Reject unsupported approval node hooks before activation and explain which hooks can run instead.
- 454b686: Separate approval design, executable code, and publishing permissions for users and delegated credentials.
- d848c6b: Remove the deprecated extension interfaces. **Upgrade `@nocobase/app-plugin-approvals` and `@nocobase/app-plugin-approvals-pro` together**: an Approvals Pro release that still subclasses the management service does not start with this version, and the package manager does not prevent that combination.

  If you wrote your own approval extension:

  - Replace the registry's `management` slot and `removeFlow` with `definitionHooks`. `ApprovalManagement` is exported as a type only; call the service through `approvalManagementToken`.
  - `/server` no longer re-exports `/server/spi`: import engine and extension contracts from `/server/spi`. Configuration, functions, actions, notifications and the node type contracts stay in `/server`.
  - `/server/spi` no longer exports the names marked `@deprecated`: import shared types and functions such as `Flow` and `MODEL_FILE` from `/definition`, and route schemas such as `VersionParams` from `/server/route-kit`.
  - `/client/designer` exports a fixed list of designer components and helpers instead of everything in its modules.

- b793a3d: Require document view permission for scoped API keys to read approval documents, timelines and attachments, and prevent them from acting as participants.
- Updated dependencies [454b686]
- Updated dependencies [019d249]
- Updated dependencies [0e2d7ef]
  - @nocobase/app-plugin-authorization@3.0.0-beta.7
  - @nocobase/app-plugin-users@3.0.0-beta.7
  - @nocobase/app-plugin-authentication@3.0.0-beta.8

## 3.0.0-beta.6

### Patch Changes

- 4b3b8b2: Load approval management lists and designer role members in batches as the number of flows and roles grows.
- 832550a: Every settings list shows the same table heading as Users. The personal, system and member API key lists use the standard data table, become cards on phones, and mark expiring, expired and disabled keys with the standard status badges.
- 0760761: Reorganize long functions and duplicated or unused code without changing behavior.
- Updated dependencies [0760761]
- Updated dependencies [4b3b8b2]
- Updated dependencies [cc64f90]
- Updated dependencies [832550a]
- Updated dependencies [0760761]
- Updated dependencies [0760761]
- Updated dependencies [15e0891]
  - @nocobase/app-server@5.0.0-beta.30
  - @nocobase/app-plugin-authentication@3.0.0-beta.7
  - @nocobase/app-plugin-notification@3.0.0-beta.7
  - @nocobase/app-client@4.0.0-beta.30
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/app-plugin-authorization@3.0.0-beta.6
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3

## 3.0.0-beta.5

### Minor Changes

- 0ede83a: Rebuild the approval center as a list beside the selected document. The sidebar folds the approvals of each list under it and shows returned and unread numbers; returned and withdrawn requests move from Waiting for me to Started by me → Returned. Approvers can move through the list with J and K and continue with the next task after a decision. The list's scrollbar floats over its right edge without taking width from the rows. An approval's status stands beside its title, with the current step and waiting time below. Approvals print from a dedicated layout, and copies stay unread until their reader marks them.

  `sidebarMenus` can still turn the center's sidebar off but no longer rearranges its entries. Extensions add lists and footer links with `centerNavItems`, supply their numbers with `TaskBoxProvider.groups`, and replace the print view with `documentPrint`.

- aa69c2c: List the drafts a plugin started for someone under Drafts in Started by me, marked To submit, instead of under Returned. The Drafts tab shows how many of them wait in red before all drafts, and Returned counts returned and withdrawn requests only. `GET /approvalFlows/tasks/groups` reports them as `toSubmit`, and the `includePluginDrafts` parameter of `GET /approvalFlows/documents` is removed.
- 7b05b06: Let plugin steps keep the people they name in the environment configuration, say why they ended a request in each reader's language, show what every visit of a step came to in Activity, and add a queue of requests without tasks to the approvals list. The simple condition editor also reads and writes `not (field hasAny [...])`.
- 9d67961: Label requests waiting to be submitted apart from those to revise, let plugin steps show live progress in Activity, use plugin results in the condition editor, save a draft after a required value is cleared, and let a plugin supply the dialog that deletes an approval.
- 63f2ab6: Allow approval plugins to save validated document changes, branch on typed step results, cancel requests, and send drafts to applicants for submission.
- ceeebd2: Every settings list now tells an empty list, a search or filter without matches and a failed first load apart, with one centered message on the page instead of an empty table, a zero count or a bordered box. Search and filters give way to the message only when there are no records at all. Clear filters and Retry sit under the message. Create buttons wait until the list has loaded; data rules, job titles, the first department and the first role now offer theirs in the page header.

  Mail settings no longer reports zero accounts, templates, labels or signatures, or offers to connect a first mailbox, when they could not be loaded.

  An application that ejected one of these pages keeps its own copy. The plugin list's `empty` content now replaces the whole list instead of a row inside its frame.

### Patch Changes

- bb5954b: Times and dates in approval flows, items, approval pages, printouts and notification texts now follow the interface language, such as `Dec 23, 08:49 AM` in English, instead of a fixed `12-23 08:49`. A title cut short in the items list shows in full on hover. `formatTime` from `@nocobase/app-plugin-approvals/definition` takes the locale as its second argument, before `now`, and `formatShownValue` takes it as an optional last argument.
- 0057221: Return to the approval list where it was left on a phone: going back keeps the scroll position and no longer leaves a second copy of the list in the browser history, also after a decision closes the document. The phone's Back gesture no longer dismisses an action while it is being submitted, and the entries of the More menus stay on one line.
- d90cab6: Let extensions customize approval definitions with `definitionHooks` on the extension registry (`editable`, `writtenFiles`, `review`, `activated` and `removing`) and call the management service's version operations directly. Add `appliesToNode`, `canonical`, `APPROVAL_KEY_PATTERN` and `TestRunStatus` to `/definition` and `branchNames` to `/client/designer`. Subclassing the management service, `removeFlow`, the re-export of `/server/spi` from `/server` and the `/server/spi` names marked `@deprecated` still work and will be removed during the beta.
- 1952789: Require Hono 4.13.28 or later to address a security advisory in the HTTP server.
- fc6a48b: Show page titles in System settings and Personal settings at 20px instead of 24px on phones; the desktop size is unchanged.
- fc4c63a: Show the API key, AI usage, plugin and approval management lists on the page background instead of a white panel, as the other lists already are, and give the plugin list's header the same grey background as theirs.
- e22982f: Download less JavaScript before the first page. The Mail client, the inbox popover's contents and the approval form rules are downloaded when they are first used, and the Agent usage page shows its figures before it downloads the charts, with a retry when they cannot be loaded. The client behind `mailClientToken` and `useMailClient()` keeps its methods but is no longer `instanceof MailClient`.
- 55b6535: Let approval managers terminate requests after hook failures, replay concurrent decisions once, remove drafts and attachments when deleting unused flows, and clarify unknown configuration errors.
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
  - @nocobase/app-plugin-users@3.0.0-beta.6
  - @nocobase/app-plugin-file@3.0.0-beta.5
  - @nocobase/audit@3.0.0-beta.5
  - @nocobase/i18n@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/lifecycle@3.0.0-beta.3

## 3.0.0-beta.4

### Patch Changes

- 2b49d66: Separate approval package assertions by kind while preserving failure diagnostics.
- f899246: Separate scalar, relation and source metadata mapping for imported approval fields.
- f8c1961: Reserve approval version activation and submission changes for publishers and remove both operations from the remote CLI.
- 059d42e: Bring the File storage pages in line with the other settings pages: check actions sit in the page header and the row menus, both lists use the standard table, and a disk's details show its status beside its name, its settings in a grid and the check result step by step. The name of approval attachments in the list of features is now translated.
- 4e47726: Keep approval version responses and knowledge file proposal fields consistent with their respective API schemas.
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
- Updated dependencies [71dbb67]
- Updated dependencies [4e47726]
- Updated dependencies [299fe15]
- Updated dependencies [b2b91d4]
- Updated dependencies [89b4fcd]
- Updated dependencies [4f91786]
- Updated dependencies [ea6cc25]
- Updated dependencies [4e47726]
  - @nocobase/app-plugin-authentication@3.0.0-beta.5
  - @nocobase/app-server@5.0.0-beta.28
  - @nocobase/app-plugin-users@3.0.0-beta.5
  - @nocobase/app-plugin-notification@3.0.0-beta.5
  - @nocobase/db@3.0.0-beta.4
  - @nocobase/app-plugin-file@3.0.0-beta.4
  - @nocobase/lifecycle@3.0.0-beta.3
  - @nocobase/app-cli@3.0.0-beta.5
  - @nocobase/db-sqlite@3.0.0-beta.2
  - @nocobase/app-plugin-authorization@3.0.0-beta.5

## 3.0.0-beta.3

### Minor Changes

- 1e2ef26: Allow approval extensions to validate people selections, maintain independent environment lists and filter a task's people picker.
- a9501c1: Allow plugins to register approval steps, resume waiting documents and start or terminate approvals.
- 5c95324: Approval permissions are set in one place: the role editor lists them under System settings → Approvals only, and the review before saving counts each added permission and each high-risk one once. Permission check counts a settings permission several pages list once.

  A settings page that lists several resources and declares a default, such as Approvals with flows and items, no longer turns the default on when the role can already view one of them, and neither the role editor nor Permission check reports it as opening empty while any of them can be viewed.

  Approval management (`/settings/approvals`) now has its own page grant, `page:settings.approvals/access`. The migration `202612230001_approval_settings_page_access` gives it to every role that could open the page before, and moves grants stored under the former `approvalFlows` resource type to the current one, so the role editor shows them and can turn them off; API keys and agents receive no page. Both sides of the package export `SETTINGS_APPROVALS_PAGE_ID` and `SETTINGS_APPROVALS_PAGE` for an application's seed. The `approvalFlows.*` resources moved to the `settings` surface, so an agent that follows its person's business permissions no longer takes them: give such an agent the approval permissions it needs by name. A person who holds the page grant alone sees which permission is missing. An agent given `approvalFlows.documents/manage` and `approvalFlows.documents/view` can look people up through `GET /api/approvalFlows/people`. `@nocobase/app-plugin-approvals/server/route-kit` exports `communityRouteMetadata`, `OPERATION_ACTIONS` and `OPERATION_ALTERNATIVES` for extensions that change only some operations.

- fae215f: Withdrawing an approval now takes it back to its applicant instead of ending it. The applicant changes and resubmits the same document as a new round from the first step, or cancels it for good; a document returned by an approver can be canceled the same way. "Waiting for me" lists withdrawn and returned documents under "To revise", the badges count them (`toRevise` in the task counts), and lists, details and approval management tell the two apart (`revisionCause`).

  For plugins and hooks, a withdrawn document is `returned`, not `withdrawn`: a waiting step still gets `leave('cancelled')`, but `afterEnd` and its `withdrawn` outcome now run only when the applicant cancels. Code that releases something on withdrawal should do it when a step is left or the document is canceled. Documents withdrawn before this change stay ended and read "Canceled".

### Patch Changes

- 8e25633: Load approval filters and the list of approvals you can start faster when many flows are configured.
- eb128c7: Let approval center lists clear the approval filter and search in one step, show summary amounts as the approval page does, name a linked approval instead of showing its key, return from an approval to the same scroll position, search and page for the same person only, and explain after a reload that an unconfirmed submission's values were not kept.
- 0550990: Match Simplified Chinese approval notifications and inbox actions to the wording on the approval page.
- eb128c7: Fill `{{applicant.nickname}}` in an approval's title with the applicant's name; it was left empty, so titles such as `{{applicant.nickname}}: {{reason}}` started with a colon. Titles of approvals already submitted keep the text they were stored with.
- 4d530f4: Keep approval checks read-only, limit development commands to source checkouts and use approvals versions enable with the new /enable endpoint.
- 5968780: List the approvals of every version by default on an approval's Items tab, without a separate count on the tab, and name each approval's version on phone cards. Center the approval's title on its icon when it has no category.
- c84ea53: Shorten the status of approvals waiting for their applicant to "Withdrawn" and "Returned" in lists, details and approval management.
- e075c27: Choose the leaders or members of the applicant's own department, or of one any number of levels above it, with a choice of what happens when nobody leads it. The people picker groups its menu, asks whom to preview for and shows how the people were found; flows spell out whom each step names, and an approval's activity shows how its people were found.
- 66ca3f3: Align Traditional Chinese sequential approval and request labels, and clarify the French status for requests returned for changes.
- abf99ee: Page approval drafts in the database, search for literal percent signs and underscores in task titles, and stop automatic updates when approval hooks remain pending.
- f7210cd: Show pages sooner by downloading editors, the mail composer and the chat runtime only when they are used, and only the visitor's own language. `I18nRuntime` takes `fallbackLoading: 'onDemand'` for browsers, and `ChatApi.transport()` is no longer part of the agents client.
- 41becc5: Translate the Roles & permissions, API keys and Notifications pages in full into all twelve languages, including the inbox, browser push and channel setup, and revise the Japanese, Korean and Russian wording. The dialog for rotating a personal key now says that its lifetime starts over and may be shorter, and the hint of the bulk permission buttons says that sensitive and app-managed operations are left as they are. Delivery errors and the reasons in Permission check are shown in the reader's language. The reason a stored grant no longer applies is translated too: the core adds `explainGrant` and a `problem` with a code and the names involved, next to the unchanged English text. So is the reason a stored write grant no longer applies, such as a field that cannot be written: `writePolicyProblems` in `@nocobase/db` returns the same kind of `problem` beside each `message`. The role editor's hint now says that permission changes take effect after saving, and the browser push summary no longer counts a paused device as one that is on. Reminders about idle and expiring API keys now arrive in the recipient's own language. The breadcrumbs of the data rule pages now match the names of their tabs. The plugin development Skill gains a translation guide with a glossary and tone rules for each language.

  Approvals and its task center are translated in full into all twelve languages too, now including Korean and Russian: every page, dialog, error and validation message, the default notification templates, and the sample shown in their preview. A shortened list of people now counts only those it leaves out: "A, B and 2 more" for four people, not "and 4 more". The summary fields of an approval flow name their type exactly as Form fields does, the preview of a notification template shows its sample words in the template's language, and filters and summary cards no longer cut off longer wording.

- 41becc5: Rewrite the Japanese, Korean and Russian text of Users, sign-in and account security, LDAP, Knowledge, Scheduled tasks, File storage, Plugins, table views, Demo mode, the database explorer and audit operations, and correct wrong wording in the other languages; in Knowledge, words such as "Propose", "Slug" and "Space actions" had been translated with an unrelated meaning in seven languages. The built-in password reset and email verification messages are now written in the language of the page they were requested from, in any of the twelve languages, instead of English and Chinese together; `AuthRequestOptions` takes an optional `locale` for this, and a custom `auth.passwordReset.template` is unaffected. Knowledge explains more refusals in the interface language, and Demo mode shows its dates, counts and the reason an operation failed in that language. The Plugins page shows the name and description of every built-in plugin in the twelve languages, and the table settings drawer names its close button in the interface language instead of the application's. Knowledge and Scheduled tasks no longer show the server's English message for a refusal they do not recognise, and explain missing records and missing permissions in the interface language. The LDAP connection test now says that the service account's credentials are used and that the selected user's own password is not sent, and the notices on restricted Knowledge name the space's managers.
- Updated dependencies [0059b6b]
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
  - @nocobase/app-plugin-notification@3.0.0-beta.4
  - @nocobase/i18n@3.0.0-beta.2
  - @nocobase/app-cli@3.0.0-beta.4
  - @nocobase/app-client@4.0.0-beta.28
  - @nocobase/db@3.0.0-beta.3
  - @nocobase/app-plugin-concurrency@3.0.0-beta.3
  - @nocobase/app-plugin-file@3.0.0-beta.3
  - @nocobase/audit@3.0.0-beta.4
  - @nocobase/lifecycle@3.0.0-beta.2
  - @nocobase/db-sqlite@3.0.0-beta.1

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
