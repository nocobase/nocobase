# @nocobase/app-plugin-approvals

Approvals with their own form fields: versioned approval definitions (`approvals/<key>/`), an engine on `@nocobase/lifecycle`, an approval center and a designer.

The plugin replaces the deprecated `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center`. It shares no table, route or global name with them, so all three can be installed in one application; it neither reads their data nor migrates it.

## Choosing extensions

Register this plugin on both sides of the application. It supports user, role and applicant assignments, any-one and unanimous approval, including sequential review. A step without an eligible person raises `NO_ASSIGNEE` and rolls back the operation. Set `settings.onEmpty` to `fail` to keep this behavior when adding extensions.

Register the commercial extension alongside this plugin on both sides for the designer, voting, delegation, handover, additional signers and custom pages. The commercial default for an empty step is `admin` (Needs a handler). Select `autoApprove` to complete it automatically. Submitted documents offer Print approval record and Export approval record (CSV) in More actions. Both read every page of activity.

## What it provides so far

- **Tables**: all tables use the `approvalFlow` prefix on the default connection. Documents store their JSON data in `approvalFlowDocuments`. An optional `documentNo` holds the number from the approval's `numbering`, counted per approval and period in `approvalFlowNumberCounters`. An optional `refKey` identifies a related business record.
- **Permissions** (`shared/access.ts`): the businesses `approvalFlows.flows` (`view`, `manage`, `code`, `publish`, `configure`, `delete`) and `approvalFlows.documents` (`view`, `manage`), each an authorization resource on the `settings` surface, so an agent that follows its person’s business permissions never takes them and has to be given them by name. `approvalFlows.documents/manage` is the one administrator permission: its holders terminate running or returned approvals and take the `admin` role of registered approval actions, while transferring tasks belongs to the commercial extension, which also adds its own actions to both businesses. Flow design requires `manage`. Writing or importing code also requires `code`, and publishing, enabling, disabling or directly editing a live version requires `publish`. On upgrade, only existing roles with flow management permission gain both new actions. Agent and restricted API key grants stay unchanged. Each business also answers grants made on the former `approvalFlows` resource type. The approval center at `/approvals` needs no page grant: every signed-in person opens it and sees only their own approvals and tasks, and the plugin adds no grant to the built-in member set. Approval management at `/settings/approvals` shows to whoever holds the page grant `page:settings.approvals/access` (`SETTINGS_APPROVALS_PAGE_ID`, and the whole check as `SETTINGS_APPROVALS_PAGE`, both exported from `/server` and `/client` for an application’s seed) and opens the first tab they may view: its flows tab (`/settings/approvals/flows`) and the designer also need `approvalFlows.flows/view`, its items tab (`/settings/approvals/items`) also needs `approvalFlows.documents/view`, and an extension's tab follows; with none of them the page says which permission is missing. The role editor lists the page and both approval resources under System settings only, and opening the page turns on `approvalFlows.flows/view` when neither view is on yet; turning on an action only offers to open the page. The migration `202612230001_approval_settings_page_access` gives the page to roles that held either view, or the handover action, before it existed, and moves grants stored under the former type to the current one, which the role editor matches; API keys and agents never hold pages. The person pickers come from the users plugin, but in the designer their Users with a role condition lists the roles from `GET /api/approvalFlows/options`, so an approval manager needs neither Users · View users nor the Roles and permissions settings to choose roles.
- **Approval center** (`/approvals/pending`, `/approvals/mine`, `/approvals/done`, `/approvals/cc`, `/approvals/new`, `/approvals/<id>`): a list beside the document selected in it (`/approvals/<box>?item=<id>`). `/approvals` draws its own route sidebar (`sidebar.contentLoader`, `client/components/center-sidebar.tsx`): Back, Start an approval, the lists Waiting for me, Started by me, Handled by me and Copied to me with the approvals each holds folded under it, and Approval management in the footer for people who may view it. Because the sidebar draws itself, `sidebarMenus` can turn it off but not rearrange its entries; the pages then link the lists, filter by approval and offer Start an approval themselves. The path names the list, and the approval (`approval`), the status tab (`status`) and the selected document are query parameters; the search stays on the page. From 1024 px wide the list and the document stand side by side; below that the document replaces the list. The menu badge counts pending tasks, returned documents and any vacant seats an extension reports (`delegatedVacant`). The center appears in the main menu by default (`hide('@nocobase/app-plugin-approvals:approvals')` in `appMenu` hides it); the header button (`approval-flows-todo`) is optional (`headerAction('approval-flows-todo')` in `client/config/header-menu.ts` adds it). It needs no Task Center plugin.
- **Counts**: `GET /approvalFlows/tasks/counts` feeds the badges and is polled every minute in the active window. `GET /approvalFlows/tasks/groups` feeds the sidebar's approvals and numbers; it is read when the center opens, when the window regains focus, after an action and when the counts change, never on a timer.
- **Extending the center**: `ApprovalClientSlots.centerNavItems` adds a list to the sidebar (`placement: 'box'`, with its `tabs`, `badge` and `icon`) or a plain link in its footer (`placement: 'footer'`). On the server, the `TaskBoxProvider` of the same key supplies the list (`page`, which receives the selected tab as `status`) and, with `groups`, its approvals and numbers. The page itself is a route under the center's that renders `ApprovalTaskBoxView`. A `TaskSummary` may name whom the viewer acts for (`actingFor`), which the row shows beside the document's number, and a `status` (`{ label, alert? }`), which stands in the row's top right corner in place of the approval's own status. `documentPrint` replaces the built-in print view. `useTaskCounts` and `COUNTS_QUERY_KEY` share the counts' polling and refresh, and `CENTER_PATH`, `CENTER_ROUTE_ID`, `tasksPath`, `startPath` and `documentPagePath` name the center's pages.
- **Copied to me**. Only the recipient can mark a copy as read or unread, from its card or the document, even after a return or final decision. Opening a link leaves all copies unchanged. Upgrade the server and any ejected markRead route before the client. Older clients can still omit `read` to mark a copy read. New clients hide the controls when the response lacks copy metadata. No data migration is needed.
- **Configuration**: the `approvals` section of `config.yml`, checked at startup.
- **Definition files** (`shared/schemas/`, `shared/definition/`): the schemas of `approval.json`, `flow.json`, `permissions.json`, optional `notifications.json` and `env.json`, the node types' `configSchema` with their `x-env` environment values, and the condition language of a branch's `when` (`shared/expressions.ts`).
- **`nocobase approvals check [dir]`**: checks structure and semantics in one approval directory, or on each approval in the approvals directory. With the application it also checks roles and applicant fields. `--offline` checks form fields against `model.json`, `--env prod` checks `env.prod.json` for missing people without importing, `--json` prints the problems. Errors exit with code 1, warnings alone with 0.
- **Local review** follows the [repository workflow](skills/nocobase-app-plugin-approvals/references/repository.md). Only `pnpm nocobase approvals check [dir]` ships in the deployment CLI. It validates packages without importing candidates. In a source checkout, `test`, `build`, `verify`, `list`, `versions list`, `import`, `enable` and `disable` are available under the same topic. Explicit paths resolve from the working directory. Defaults resolve from the application root.

Local writes use the application database without signing in. Use only a trusted development checkout with `NODE_ENV=development`. Run `pnpm nocobase approvals import [dir]` to create candidates without confirmation. Add `--dry-run` to preview directories. If any candidate is invalid, check `error.details.approvals` in the JSON output for each directory’s result. Valid imports are retained. Startup import still runs when configured. There is no directory watcher. Use `list --category <category> --q <text>` and `versions list <key> --page 1 --page-size 20` to inspect the result. Resolve unknown users and missing assignments before activation.

Run `pnpm nocobase approvals enable <key> --dry-run` to review the only initial version or reopen the reviewed version. To select another candidate, specify its number or `--latest`. Review the problems, missing people, data access and latest test. Use `disable <key> --dry-run` to review in-flight requests and references. Omit `--dry-run` to confirm interactively. In automation, pass `--force` after review and use `--json` for a single result document. For activation, `--revision` pins the version revision. For toggles it pins the settings revision. Otherwise the command uses its preflight snapshot. Optional `--actor <userId>` records an existing user. Omitting it records no user.

- **Remote management**. In the authenticated application CLI, use `approvals get <key>` for the overview, `approvals people list` to resolve IDs and `approvals versions env set <key> <no> --file people.json` to assign people. `approvals versions copy <key> <no>` copies a version with its people, which is how to change the people of one that documents already use.

Review changes and assignees before publishing. With `approvalFlows.flows/view` and `approvalFlows.flows/publish`, use **Use this version** or the confirmed remote commands `approvals versions enable` and `approvals settings update`. Direct edits to an enabled flow’s current version require publish in addition to the edit permission. Once used for submissions, a version stays frozen.

- **Pro** `nocobase approvals sync pull / status / push <key>`. Select a version with `sync pull --version <no>` or `sync pull --current`. Use `--bind` to keep files already in the directory. Subsequent commands use the same bound version.
- **`nocobase approvals test [dir]`**: runs the JSON test cases under each approval's `tests/`, each on a throwaway SQLite database with the test people of `tests/fixtures/people.json`, without the application. A failed case or an error in the test files exits with code 1; `--only <id>` and `--tag <tag>` select cases. Online in Pro, `approvals test run / get / cancel` run the same cases on the selected version or the current version.
- **`nocobase approvals build`**: registered as an `afterServerBuild` command. Checks every approval offline, fails the build on an error, then copies `approvals/` into `dist/approvals/` with a `manifest.json` of each content hash and the commit, which the import at startup records as the version's origin.

Set the application default title and body for each built-in notification event and each language in System settings → Notifications → Notification kinds. Each event uses one shared default template across channels with optional channel-specific overrides, and email automatically appends the document link when inheriting a shared body without `{{document.url}}`. Community sends six kinds: a new task, a copy, and a request approved, rejected, returned or terminated. Approvals Pro adds four, for a task without an assignee, reminders, delegations and subflows. Each subsequent send reads those defaults, including sends for in-flight documents. Store approval-wide notification settings (`enabled`, `channels`, and per-event `events`, supporting both shared `"default"` copy and per-channel overrides) in `notifications.json`. An event set to `false` is not sent; `"enabled": false` inside an event's object does the same on every channel, including ones added later, and keeps its copy. Approve, handle and CC nodes carry their own optional `notifications` in `flow.json`, including inside branches. Renaming or moving the node preserves its locale keys. Check the permission columns, `env.nodes`, `env.scopes` and step filenames separately after a rename.

In its server provider’s boot phase, an extension may register its own kind with `await registerApprovalNoticeEvent(app, definition)` from `@nocobase/app-plugin-approvals/server`. Supply a namespaced event key, its recipient context (one of the built-in events), labels, locales, variable descriptions, built-in title and body, and optional synthetic values for previewing extension variables. Registered events appear in the flow designer and in nodes that support their recipient context. After the business transaction commits, call `handle.notify({ documentId, taskId, factId, variables })` for a task event, or omit `taskId` for an applicant event. The approval plugin resolves the recipient, locked version, overrides, locale, visible fields and enabled channels. Reuse the same fact ID when retrying the same occurrence. Release the registration with `handle.unregister()` on shutdown.

## Delivering approvals from Git

In an application with the package installed, run `pnpm nocobase plugin register approvals`, then verify the package is in `dependencies` and registered in `server/plugins.ts`, `client/plugins.ts` and `cli/plugins.ts`, and its configuration section in `server/config/index.ts`. The CLI registration adds the build command. Without it a build can succeed while omitting the approvals.

Keep each approval in `approvals/<key>/`. Check the directory with `pnpm nocobase approvals check approvals/<key> --offline`, repeat without `--offline` against the development database and run `pnpm nocobase approvals test approvals/<key>`. Commit the reviewed files and follow [Verify a Git delivery](skills/nocobase-app-plugin-approvals/references/delivery.md). Run `sh .agents/skills/nocobase-app-plugin-approvals/scripts/verify-build.sh` from the clean checkout to build and verify the extracted archive with `approvals verify`. Deploy only the archive produced by a successful build. A failed check can leave partial output and an older archive on disk. Compare the Git SHA and the definition hash in `dist/approvals/manifest.json` with `origin.commit` and `hash` in `approvals versions list <key> --json`. Without Git metadata the commit is omitted. Uncommitted edits do not change the recorded SHA.

Imports and online editing coexist in every environment: with Pro, permissions decide who may change definitions online. Set `APPROVALS_ENV_FILE` (or `approvals.env.file`) on every non-development target, even without a matching file. For example, `APPROVALS_ENV_FILE=test` selects only `env.test.json`. The build includes all environment files. Leaving the selector unset reads `env.json` and can assign a real account with the same username as a test user. Keep real personnel out of Git. Check `unknownUsers` and `missing` in the import log and confirm the IDs in `approvals versions get <key> <no> --json`.

With no selector, the default is `env.json`. A missing named file supplies no people and never falls back to the default. Check same-name accounts by username and target ID using `approvals people list`. Investigate skipped names in `unknownUsers` even if another person fills the slot. Each entry in `missing` needs a local assignment before the version can be used.

After a pull, review each environment file separately. For applicant-only CC, remove `nodes.cc.users` when `cc.to` no longer contains `users`. A step's `users` have no effect either while the same step sets `assignee`, `to` or `initiators`. Follow the file and field in each `ENV_UNUSED` warning. Unused entries have no effect on review, delivery or dispatch. Recheck them before restoring a condition. An empty list with a required `users` condition blocks **Use this version**.

Startup import checks all approvals for changes. `import.only` (`APPROVALS_IMPORT_ONLY`) is deprecated. Its values `new` and `all` still affect the reported environment mode but no longer limit imports. Directory and ZIP imports and `approvals import` also offer independent candidates. A repeated startup never recreates a deleted candidate. To restore it, explicitly import the package or deliver a different definition or resolved assignment. Changing the commit or tests alone has no effect.

In **Version history**, expand **Git deliveries** to see the source, time, commit or ZIP name when available, version number and result of each import. Consecutive startups with the same delivery and skip result share one entry. A skip explains whether the package matches the current version, reuses a candidate, is unchanged or failed validation. Deleting the candidate preserves this record. Choose **Compare with current** to see the changes that using it would undo. Existing assignments take priority for matching slots. Check removed nodes and fill any remaining gaps before choosing **Use this version**.

A new approval starts with V1 current and submissions closed. Review the changes, requested data access and latest online tests in the designer before enabling the approval. **Use this version** makes the selected version current. Leave the submission checkbox clear to keep a disabled flow closed. Failed or missing tests trigger a warning and the version history records the reviewed result. In-flight documents keep their original version.

- Every delivery, at startup, from a directory or ZIP import, or from local `approvals import`, creates or reuses a candidate for human review; none becomes current by itself. Check directory and ZIP import differences for online changes an older package could undo. An administrator puts a candidate into use with **Use this version** and opens submissions in approval management. In deployed applications, both actions need `flows/view` and `flows/publish`, held by a person, or by an agent or API key and the person it works for. An agent without them leaves this to a person.
- Startup tracks the definition and the selected environment file's resolved assignments separately from local edits. Explicit imports leave the startup fingerprint intact. Restarting the same build preserves a manually selected ZIP, online changes and rollbacks. Tests alone never change the definition hash. A changed file can fill empty slots without replacing existing assignments. If the current definition differs from Git, a change to the delivered assignments can deliver the Git definition again.
- A package that cannot be read or imported is logged by key. Its current version stays in place and startup continues with the remaining packages. Explicit imports still report failures to their caller.

## Community and Pro

See the [community contract](docs/edition-split.md) and [kernel specification](docs/spec/kernel.md).

Community supports import, read-only version history, deletion of unused noncurrent versions and deletion of flows with no submitted requests. Deleting a flow also removes its drafts and their attachment records. After commit, Approvals deletes the files it owns and leaves files linked from other collections in place. If the flow directory remains in Git, the next startup imports it again. Remove it from the deployed source to keep the flow deleted. Administrators with `approvalFlows.documents/manage` can terminate requests and run registered administrator actions.

Community supports events written as code, by a developer or a local Agent, and shipped with the approval package: hooks that read and write the main database in the approval's transaction (`ctx.db.repository`) and hooks that call synchronous server functions (`ctx.fn`). The version page lists every moment of the flow with its events, what they touch and their code in the read-only **Events** view of **Flow design**, and a step's own events in its details. Approvals Pro adds reading and writing other databases, writing them after the commit through `HookOutbox`, queued functions (`ctx.enqueue`), online editing of events and the online Agent that adds or changes them. Without Pro, a package that uses these reports `FEATURE_UNAVAILABLE`. See [hooks on the main database](skills/nocobase-app-plugin-approvals/references/hooks.md).

Community ships local Agent instructions in `skills/`. It does not install library skills.

An agent can be given the approval permissions like any other business action. Each supported remote operation — reading flows and documents, looking people up, assigning people, choosing the version in use and opening or closing submissions, deleting flows and versions, terminating requests — then works for it, online and as an `approvals` command of the application's command line, when both the agent was given the permission (with the `view` it requires) and the person it works for holds it. These are System settings permissions, so an agent that follows its person's business permissions takes none of them; select them by name. Starting, approving and the other things a person does in their own name need no permission, so they stay closed to agents, as do registered actions (`executeAction`). An extension's own rules (`routeMetadata`, `requestScope`) take precedence.

Approvals Pro adds online editing, task transfers and the online Agent. Community displays past transfers in the timeline. Its package check reports `FEATURE_UNAVAILABLE` for explicit `actions.transfer` settings, including `false`. Use roles or named people for assignment, or conditions other plugins register, such as Department's `department.leaders` with `{ from: 'subject', up: 0 }` for the applicant's own leaders. The offline `check`, `build` and `verify` commands know these conditions once the plugin is registered on the server, without starting the application. Conditions relative to the applicant resolve when the step is reached; the activity then shows how the people were found, to the applicant and to people who manage approvals. Both editions reject unregistered selection types.

## Extend approval definitions

In the server provider, resolve `approvalExtensionsToken` and assign one `ApprovalDefinitionHooks` object from `@nocobase/app-plugin-approvals/server/spi` to `registry.definitionHooks`. Every hook is optional, the registry accepts one object, and the community behavior applies to the hooks left out.

| Hook           | When it runs                                                                                                                                                                                            | Without it                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `editable`     | Read when a version is shown in the editor.                                                                                                                                                             | Definitions change by import only |
| `writtenFiles` | Synchronously, when a version is saved: after the permission and executable checks and before the transaction. Receives the community records of who wrote each file and returns the ones to store.     | The community records are stored  |
| `review`       | When a version's detail is read, and during activation after the executable check and before anything is written. Returns the latest trial run.                                                         | The version counts as not tried   |
| `activated`    | After the activation has committed. It is not awaited, so handle errors inside it.                                                                                                                      | Nothing                           |
| `removing`     | Awaited inside the deletion transaction, after draft cleanup and before the flow and its versions are deleted. Use `tx` for all cleanup, including trial runs. Throwing rolls back the entire deletion. | Nothing                           |

Read and change definitions through the service behind `approvalManagementToken`; `ApprovalManagement` is exported as a type only, so it cannot be subclassed.

`/server` exports what applications register: configuration, functions, actions, notifications and node types. Import everything else an extension needs from `/server/spi`, and shared types and pure functions from `/definition`.

## Custom actions

Use [the registration and testing guide](skills/nocobase-app-plugin-approvals/references/actions.md) to add an operation to a document or task. The example plugin registers a feedback request and its reply on the finance node of Expense claim.

## Audit

Auditing is off by default. With an `audit.transports` destination in `config.yml` the plugin records terminations with their reason, assignments, handovers (the person handing over as `source`, the recipient and the moved count as `targets`; previews are not recorded), external sync retries and version, settings and import changes, all under the `approvalFlows` resource. The Professional edition writes them only to the configured files, such as `logs/audit.2026-12-14.000000.jsonl`, and has no page for them; with the Enterprise edition's Audit Logs plugin and a `database` destination they appear in System settings › Audit logs.

A handover moves at most the oldest 200 open tasks at a time: the dialog then previews the rest, totals them by kind and repeats until nothing is left. Copies never move with a handover.

The user and administrator guides are in the NocoBase documentation under [Approvals](https://docs.nocobase.com/manual/foundation/approvals/overview/): [Start and handle approvals](https://docs.nocobase.com/manual/foundation/approvals/center/), [Manage approval requests](https://docs.nocobase.com/manual/foundation/approvals/manage/) and the [FAQ](https://docs.nocobase.com/manual/foundation/approvals/faq/). The developer reference covers [approval files](https://docs.nocobase.com/core/using-plugins/approvals/files/), [hooks and notification events](https://docs.nocobase.com/core/using-plugins/approvals/hooks/), [approval actions](https://docs.nocobase.com/core/using-plugins/approvals/actions/), [custom form pages](https://docs.nocobase.com/core/using-plugins/approvals/form-pages/) and the [command line and configuration](https://docs.nocobase.com/core/using-plugins/approvals/cli/).

## Configuration

The community factory handles repository imports. Use the Pro factory for `agent`, `agentMaxSteps`, named environments and custom step pages.

```yaml
approvals:
  import:
    enabled: true # import new versions from the approvals directory at startup
  # dir: approvals # the approvals directory, relative to the application root
  # timeZone: Asia/Shanghai # the time zone of the dates in document numbers; the server's by default
  # env:
  #   file: prod # read the environment's people from env.prod.json instead of env.json
  # ui:
  #   packages: [dayjs, react-number-format] # npm packages step pages may import, installed in the application's dependencies
```

`pnpm nocobase plugin register approvals` registers the section: it creates `server/config/approvals.ts` and adds `approvals` to `server/config/index.ts`. Run it again in an application that registered the plugin without the section. `pnpm nocobase config check` then knows it, `pnpm nocobase config set approvals.<item>=<value>` writes it and `pnpm nocobase config variables` lists the `APPROVALS_*` variables. Without it those commands report `approvals` as a section nothing reads, although the plugin reads it.

`config check` and `config set` then refuse any value that would stop the application from starting, reading the `APPROVALS_*` variables the same way, with their types listed by `config variables`. An `APPROVALS_*` variable that is set but empty or blank is refused rather than replacing the item in `config.yml` or falling back to the default, which could quietly select `env.json` instead of the production people file or turn a disabled import back on. Remove the variable to use `config.yml`, or give it a value. The application refuses to start either way. The offline commands check it only once the section is registered: then `config check` fails and `config set` refuses every write until the variable is removed or filled. Without the registration those commands know neither the section nor its variables, so `config check` only warns that nothing reads `approvals` and `config set` writes without checking it; register the section in every application that uses the plugin.

Remote CLI discovery and execution use the caller’s permissions intersected with the credential’s grants. Check `/api/cli/manifest`. Give users and Agents only the actions they need under System settings. All flow actions require `flows/view`. Grant sensitive `flows/manage` for design, simulation, testing and importing candidates without code. Add high-risk `flows/code` for writing or importing hooks and custom pages. Hooks have system-level database access. Grant `flows/configure` for personnel, `flows/delete` for deletion and high-risk `flows/publish` for publication. On upgrade only existing roles with manage gain code and publish. Existing Agent and restricted API key grants stay unchanged.

To change live personnel, grant both `flows/configure` and `flows/publish`. Without publish, work on a candidate.

Importing form fields from a business collection lists only collections a developer registered on the server (migrations or collection definitions), excluding the approval's own tables and system collections such as users and files, and only when the person importing holds `read` on the collection's data, for every record or with a record scope. Neither can be granted from approval management: grant the data permission to the role where the application manages data permissions.

An approval may have several editable database versions. Choose one for new submissions with **Use this version**. After its first successful formal run, including in test environments, the version shows **Used** and its files and local people can no longer be changed. Simulations keep the version editable. Even where definitions change only by import, as in Community, someone with configure permission can assign people on a candidate, directly or through an authorized agent. To replace an assignee on a used version, choose **Copy as new version** at the top of its page, or open the draft named there when one already exists, change the people on it, and have a publisher choose **Use this version** on it. Copying needs `flows/view` with `flows/configure` or `flows/manage`. The copy reports `sameDefinitionAs`, the version it was made from, while only its people can differ.

### People of an environment

`flow.json` holds the default people of an approval and the environment values of a version hold the people of this environment. Any position can be replaced here, not only one that names `{"type":"env"}`: `start.initiators`, `nodes.<key>.assignee` for an approve or handle step and `nodes.<key>.to` for a cc step. Each is a list of the conditions `flow.json` accepts at that position, except `env`. A list that is not empty replaces every default of the position, `start.allUsers` included; it never adds to them, and an environment cannot open an approval to everyone. `null` or `[]` goes back to the default. Without a replacement, `{"type":"env"}` still reads `users`.

The version page changes them in place, without editing the definition: where someone may change them, **Who can start** and the panel of an approve, handle or cc step show them as cards with every condition type a plugin registers, and otherwise as text. A change is saved as soon as every card is complete; one that is unfinished, leaves the step without people or could not be saved stays on the page, which says **Unsaved changes**, or **The change was not saved.** after a failed save, and asks before leaving. It also asks while a change is still being saved. A step replaced here is marked **Modified in this environment** and offers **Restore default**; one whose people `flow.json` leaves to the environment has no default to restore. **Replace people** in the node list swaps one person for another in every step that names them, in `users` as well as in the replacements; people `flow.json` names by id are changed at their step. A version in use changes directly only with `flows/publish` as well as `flows/configure`; otherwise, and for a used version, nothing changes on that version: **Copy as new version** at the top of the page copies it and shows the same step of the copy, ready to change. When the approval already has drafts, the top of the page opens the latest one instead, with the version history beside it when there are several, and **Copy as new version** stays in the More actions menu. The rest of the page stays read-only. An unfinished change has to be completed or discarded before the approval is enabled or the version used.

A new version keeps the people set here for every step whose key still exists, and drops those of removed steps. `defaultsUpdated` of a version lists the steps where `flow.json` has changed a default that this environment still replaces. Changing a step's people or restoring the default takes it off the list, and so does **Keep current people**, which sends the step's key in `keep` (`start` for who can start). Sending the same people again does not. `unavailablePeople` lists the steps that keep a version from being used because their people name something that does not exist here: a department, or a role set here. A role that only `flow.json` names is the warning `ROLE_UNKNOWN` and does not count. A package that names a department missing here is imported as a candidate with a `REFERENCE_NOT_FOUND` problem (a missing role is the warning `ROLE_UNKNOWN`, and a person named by id is not looked up, only reported as `PEOPLE_NOT_PORTABLE`), and can be used once its people are replaced. `approvals check` reports `PEOPLE_NOT_PORTABLE` for people and departments that `flow.json` names by id: use `{"type":"env"}` there and set the people in each environment.

For Pro sync, register both `@nocobase/app-plugin-approvals/cli` and the commercial CLI plugin in the application’s `cli/plugins.ts`. Bind a source directory with `pnpm nocobase approvals sync pull <key> --version <no> --dir <path>`. For an existing Git checkout add `--bind` to the initial pull to record the remote baseline while keeping local files. Use `sync status` and `sync push` with that key and directory to inspect or update the bound version. A new current version leaves the binding in place. Back up local edits and review any drift warnings. Pull the selected version into a fresh directory for comparison, merge the files and use `sync pull <key> --version <no> --bind` to rebind to the new version without replacing your work. A push keeps the target environment’s personnel configuration. Changed deliveries await review. The approvals directory defaults to `approvals/` beside the application's `database/` directory, so `dist/approvals/` in a dist deployment. `APPROVALS_IMPORT`, `APPROVALS_DIR`, `APPROVALS_ENV_FILE` and `APPROVALS_UI_PACKAGES` (comma-separated) override the items. `ui.packages` adds to `lucide-react`, which pages may always import: each package is compiled into the pages that import it, resolved from the application root, so the application installs it in its `dependencies` (a deployment installs no `devDependencies`); a listed package that is not installed is a warning, and a page importing a package that is not listed fails the version check with `UI_IMPORT`. An invalid value stops the application; items that do not take effect, and the removed `draft`, `activateOnSave`, `editable` and `import.activate`, are logged.

## Building and upgrading approvals

Community builds use TypeScript 6 from the application's development tools to check repository hooks against functions registered during provider registration. Keep development dependencies installed for development and builds. Rebuild the application after changing a function signature. The deployment manifest carries the checked scripts and access information. Import saves them with each version, separately from the original package files. Community servers run the scripts in QuickJS without TypeScript.

Running historical versions continue to work. On first use the server caches their executable script in the database. To use a version without a matching build record, restore its sources in the repository, rebuild and deploy. The same delivery refreshes matching versions without changing their source or revision.

Online editing extensions must provide their own `typescript6` dependency and call `registerTypeScript(ts)` from `@nocobase/app-plugin-approvals/server/spi` with the TypeScript default export during provider registration and in standalone CLI or simulation processes. When the compiler is available, **Use this version** rechecks the current types.

## Verification

```bash
pnpm --filter @nocobase/app-plugin-approvals lint
pnpm --filter @nocobase/app-plugin-approvals typecheck
pnpm --filter @nocobase/app-plugin-approvals test
pnpm --filter @nocobase/app-plugin-approvals build
```

## Register a plugin step

Register the same type on the server and client before importing an approval. The server owns execution. The client supplies labels and components. Keep both registrations available for the lifetime of versions that use them.

A plugin step has the node hooks its type declares with `hooks`: `afterEnter`, `afterLeave` or both. It never has `beforeAct` or `afterAct`, because nobody acts on the step itself. Any other node hook fails the check. Without a declaration, use `hooks/node.review.afterEnter.ts` if the next approval or handling step has the key `review`, or `hooks/afterEnd.ts` to run when the whole approval ends. The steps a container holds are ordinary approval or handling steps, so `hooks/node.<child key>.afterEnter.ts` and the other node hooks work for them whatever the container declares.

- `afterEnter` runs before the type's `enter`, and so before the hooks of the steps a container holds.
- `afterLeave` runs after `leave`, when the step and what it holds are closed. `ctx.outcome` is the declared outcome of a completed step. It is `rejected`, `returned` or `cancelled` when the step's result ends the round that way, and the document then already has its new status. A withdrawal or a termination gives `cancelled`, and so does a return by a step the container holds, with `ctx.target.node` naming where the document goes.
- `ctx.node.type` is the step's type. `ctx.assignees` and `ctx.actions` are empty.

A plugin step uses the normal key, name and description fields. Put its settings in `config`. Do not create an assignee column in `permissions.json` or an entry in `env.nodes` for it.

```json
{
  "type": "verification",
  "key": "vendor",
  "name": "Verify vendor",
  "config": "Procurement"
}
```

### Server

Resolve the tokens from `@nocobase/app-plugin-approvals/server/tokens` in the plugin's provider after Approvals has registered its services. Register once per application. Use the same registry in any isolated validator or simulation that loads these definitions.

```ts
const registry = app.container.resolve(approvalExtensionsToken);
registry.nodeTypes.set('verification', {
  type: 'verification',
  schema: { type: 'string', minLength: 1 },
  outcomes: ['verified', 'unconfirmed'],
  hooks: ['afterEnter', 'afterLeave'],
  resultFields: () => ({ score: 'number' }),
  compile: (team) => String(team).trim(),
  async preview(team) {
    return {
      description: String(team),
      outcome: 'verified',
      values: { score: 90 },
    };
  },
  async enter({ db, nodeRun, compiled, afterCommit }) {
    await saveVerification(db, String(nodeRun.id), compiled);
    afterCommit(() => notifyTeam(String(nodeRun.id)));
    return { kind: 'wait' };
  },
  async leave({ db, nodeRun }, reason) {
    await closeVerification(db, String(nodeRun.id), reason);
  },
  async view(run, viewer) {
    return visibleVerification(String(run.id), viewer.id);
  },
});

const { kernel } = app.container.resolve(approvalEngineToken);
await kernel.resumeNode({
  nodeRunId,
  requestId,
  result: { kind: 'complete', outcome: 'verified', values: { score: 90 } },
});
```

The example's persistence, notification and visibility functions belong to the plugin. Validate `config` with JSON Schema and optionally return definition problems from `check(config, context)` using `context.path`. Compilation is synchronous and cached. Keep preview read-only. Its outcome defaults to the first declared outcome. A following branch can use `steps.vendor.outcome == "verified"`. Optional completion `values` are stored in `run.ext.values`. Return only data authorized for the viewer from `view`. The client receives it as `node.pluginView`.

During `check(config, context)`, use `context.approvalKey`, `context.nodeKey`, `context.flow` and `context.documentModel` to validate mappings against the incoming package, even on first import. The model is undefined if it could not be parsed. Treat the shared definitions as read-only. Keep plugin options inside the node's `config`.

Use the supplied transaction connection for all writes in `enter` and `leave`. Schedule external work with `afterCommit` or persist an outbox entry. Return a final result directly from `enter` for synchronous work. A waiting step accepts a final result in a separate transaction through `resumeNode`. Reuse the request ID on retries. Completion continues the flow, `{ kind: 'reject', comment }` rejects the document and `{ kind: 'return', comment }` returns it to the applicant. These results call `leave` with `completed`. Withdrawal and termination call it with `cancelled`. A withdrawn document goes back to its applicant, who changes and resubmits it as a new round or cancels it, so end hooks run only when it is canceled, not when it is withdrawn. Later callbacks for closed nodes have no effect. A missing type prevents activation. A running document stops when it reaches the missing type and displays the reason. If the plugin was absent at entry, reinstalling it preserves the pause. The engine never called `enter`, so it skips `leave` and ignores `resumeNode` for that attempt. After restoring the plugin, withdraw the paused request and resubmit it, or terminate it. A step that already entered and was waiting before removal can still receive its normal callback after reinstallation.

The `values` in the `enter` and `leave` context contain the current document fields. Declare result types with `resultFields(config)` so later conditions can use `steps.<key>.values.<field>`, for example `steps.vendor.values.score >= 80`. A condition whose operator or value does not suit the type prevents activation, and `unknown` fits everything. When telling the types takes reading something else, such as another approval's form, also implement the asynchronous `resolveResultFields(config)`: the full check before a version is used awaits it and prefers its answer. It must name every result and may answer `relation` for people, files and records, which conditions cannot compare. A result that holds a number as text, such as a decimal, names it in `numbers`, as in `{ kind: 'complete', outcome: 'verified', values: { amount: '900.00' }, numbers: ['amount'] }`: conditions then compare it as a number, while `run.ext.values` and the history keep the text. Return representative values from `preview` for path simulation.

To simulate a particular path, pass a map keyed by node key as the last argument of `engine.previewPath(model, record, applicantId, undefined, [], simulatePeople, pluginResults)`. Each value has the same shape as `resumeNode`'s final result. A completion uses its declared outcome and values and overlays `save` on the preview record for later conditions. Rejection, return or cancellation stops the path at that step. Unspecified nodes use their normal preview. This is a read-only projection. Use package tests to exercise validation and actual transitions in isolation.

A complete result may also include `save: { title: 'Verified order' }`. The engine validates and saves these document fields, updates the title and records changes in the same transaction as the step result. The original submission stays intact. **Every `save` is trusted.** It bypasses field write permissions and attachment ownership checks. Authorize the source and construct the patch on the server. Never forward user input directly.

A step that takes people by name declares `envUsers: { requiredWhen: { 'config.team[].type': 'env' } }`, with paths from the node. Their list then lives in `env.json` `nodes.<key>.users`, as an approve step's does: it is changed with `flows/configure`, missing people are reported as `ENV_MISSING`, and `compile(config, { key, users })` receives their ids. Keep user ids out of `config`.

Words shown to people belong to their reader. Instead of a `comment`, a result can carry `cause`, facts of your own such as `{ why: 'expired', orderId }`, stored in `run.ext.cause` and never sent to a page as they are. Return what the viewer may know of it from `view`, and word it for one recipient of the notice in `describe(run, { userId, locale })`, or answer `undefined` when they may not know. A `comment` beside a `cause` reaches hooks only.

A result that rejects, returns or cancels the document can also carry `actorId`, the id of the user whose decision it was. The notice of the document's end then has that person as `{{actor.nickname}}`. Take it from a record on the server, not from user input. Without it the notice names nobody, even when somebody's action led to the result. It changes neither the activity nor the actor hooks see.

Return `{ kind: 'cancel', comment }` to end the document as `withdrawn`. This calls `leave` with `completed` and uses termination notification settings. In a package test, supply a waiting step's result with `{"action":"resumeNode","node":"vendor","result":{"kind":"complete","outcome":"verified","values":{"score":90}}}`. Tests simulate the step without running live callbacks.

Implement `hasProcessed(db, nodeRun)` to count work performed outside the approval as a first action. Use `await kernel.hasProcessed(db, documentId)` with the supplied connection to check another document across all rounds. Approval (even automatic), processing actions, registered processing events and plugin predicates count. Drafting and submitting alone do not. Withdrawal checks the current round under its own rule. Avoid circular lookups.

### Start or terminate a document

Only trusted server code can call these methods. Authenticate and authorize the initiating operation in the caller. Use a stable request ID per operation and a source label safe to display in activity.

```ts
const { documentId } = await kernel.startDocument({
  key: 'equipment',
  applicantId,
  requestId,
  submit: false,
  values: { item: 'Laptop' },
  source: 'Procurement',
});
await kernel.terminateDocument({
  documentId: runningId,
  requestId: stopId,
  reason: 'Order canceled',
  source: 'Procurement',
});
```

Use `submit: true` to submit immediately. The optional `skipEnabled` and `skipInitiator` flags default to false. Both still require an active applicant and a ready current version. A saved draft retains its own exemptions when that applicant opens and submits it. The form and preview accept the draft ID and verify ownership. HTTP clients cannot set the flags. Termination records the system actor, reason and source. Pass `describe({ userId, locale })` to word the reason of the applicant's notice in their language, or answer `undefined` to leave it out. The recorded `reason` still appears in Activity, so keep restricted details out of it.

If the plugin prepared its input against a particular definition, include its `versionId` and `revision` in `kernel.startDocument`. A stale definition fails with `DOCUMENT_CHANGED`. Pass the same arguments when replaying a request.

Set `skipDraft: true` to create a draft even when personal drafts are disabled. Plugin drafts with a ready current version appear in the applicant's Drafts tab under Started by me, labeled To submit, and count in the Approval center's badge. Call `await kernel.deleteDraft({ documentId, source })` with the creating source to discard its draft.

Pass `onDelete: async (db) => { ... }` to `kernel.deleteDraft` to update plugin records atomically. Use only the supplied connection and throw if the expected link has changed. The callback runs after the conditional draft deletion and before commit. Throwing restores both the draft and the plugin records and suppresses the deletion notification. If submission wins, deletion fails with `INVALID_DOCUMENT_STATE` or `DOCUMENT_CHANGED` and the callback does not run. After deletion commits, the old draft can no longer be submitted. Start any replacement only after the transaction commits.

`trustedValues: true` accepts server-authorized fields, relation snapshots and attachment references, with the same trust requirements as `save`. Missing fields receive normal defaults. The optional `onCreated(db, documentId)` runs once inside the creation transaction, after validation and before post-commit notifications. Use its connection to persist a link, throw to abort both writes and never lock another document. Replaying a receipt skips the callback. Only plugin-created drafts can omit required top-level fields when created or saved. Supplied values still undergo schema validation. Submission validates the complete document. For invalid values, inspect `details.fieldViolations[].field` (for example, `values.category` for an obsolete option). Compatible read-only values survive draft edits and submission. The applicant's own changes still require write access and validation.

Person snapshots provided through `trustedValues` or `save` keep their stored identity during later review and resubmission. Replacements are validated normally. Set `publishResults: true` only when every viewer of the document may see all returned `values` in its event history. A completed result can include a `comment` for that history.

Register `registry.beforeDeleteFlow.add(async (db, key) => { ... })` and throw to block deletion of a referenced flow. Use `registry.onDocumentEnd.add(async ({ documentId, actorId, status }) => { ... })` for final states and draft deletion (`deleted`) after commit. A listener may run before `startDocument` returns. Failures are logged, so make handlers idempotent and reconcile missed events.

### Client

Import `ApprovalClientNodeType`, `PluginNode` and `DocumentBanner` from `@nocobase/app-plugin-approvals/client` or its `/client/designer` entry. Use `Flow<PluginNode<string>>` for a flow containing the example. Wrap the pages in an `ApprovalSlotContext.Provider` and extend the value from `useApprovalSlots()` with `nodeTypes: [...base.nodeTypes, verification]` and `documentBanners: [...base.documentBanners, { key: 'procurement', component: ProcurementBanner }]`. Banners receive the document, including saved drafts. Filter them by approval key. `documentBadges` marks the viewer's own documents in Started by me. Drafts a plugin started are listed under its Drafts tab, labeled To submit, and carry `pluginDraft` on the document page, where the applicant discards them. `confirmations` receives the operation and the document, with the operation `discardDraft` for such a draft. `deleteDialog` replaces the dialog the approval list opens to delete an approval. It receives `DeleteApprovalDialogProps` and can render the exported `DeleteApprovalDialog` once nothing blocks the deletion. Translate the strings in the contributing plugin.

```tsx
const verification: ApprovalClientNodeType = {
  type: 'verification',
  icon: BadgeCheck,
  name: 'Vendor verification',
  description: 'Confirm vendor eligibility',
  defaultConfig: () => 'Procurement',
  summary: (team) => String(team),
  tags: () => ['External check'],
  Settings: ({ config, readOnly, onChange }) => (
    <input
      aria-label='Team'
      value={String(config)}
      readOnly={readOnly}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  activity: (event) => String(event.data.outcome ?? 'Verification requested'),
  step: (node) =>
    String(node.pluginView ?? node.description ?? 'Vendor verification'),
};
```

Replace `activity` with `timelineRow({ document, event, last, node })` to control the tone, badge and content of the step's row in Activity, such as a card or administrator actions. It is called without `event` for a waiting step, and for each event the step recorded. `view` is what `view` answers for the visit the row is about, so a step passed twice and an earlier round keep what each visit showed. `last` marks the last event of its visit. `node` is the step's current state, given for the waiting row and the last event of the current round. When a step returned the document, the page says `returnReason(node)`, such as a reviewer's comment, or `step(node)` without it. A row it returns has no default caption, so set `sub` to show one. Return `null` to hide an event another row covers. A waiting step keeps its row and default caption.

A step that holds child steps in `config.branches[].node` sets `container` on its client type. `branchLabel(config, index)` returns what stands over a child on the diagram and under its name in the node list, such as its condition, or `null`. `join(config)` words the bar where the children meet again. The plugin draws the children itself: side by side on the diagram, as a group in the node list, and under the step in the expected path, the progress and the activity. A designer adds its own control beside the container's name with the diagram's `containerAction` decoration. In a document's nodes, a visited child names its container's visit in `containerId`, and a child still to come names its container's key in `containerKey`. A finished container that did not succeed has `ended`, which the progress draws in place of the check: `rejected` for the result `reject` or an outcome named `rejected`, `returned` for `return`, `cancelled` for `cancel`, and `skipped` for an outcome named `skipped`, which a container completes with when none of its children match. A child's task names its container in `containerKey` in the task lists, whose rows then show the step's name. The expected path counts the children instead of their container, and `skippedChildren` on the container says how many its conditions leave out. In the current round the event that a container was entered has no row of its own, because the container's line stands for it. `timelineRow` is also called without `event` for a container that was cut short, by a return or a withdrawal. When the round is interrupted, the server type's `leave` finds the children in `container.children` already canceled and cannot open others. A viewer with pending tasks at several steps switches between them on the document page, which then shows the fields and page of the selected task's step.

A step with `envUsers` also implements `people(config)`, the conditions of whom it is for, so the node list shows them and finds a step whose people are missing. `summary(config, { people })` and `Settings` receive the people named in this environment.

`adminQueues` adds a tab to the approvals list for administrators. With `render`, the page reads the tasks of the server's `box`. With `list`, the component reads and shows its own items, such as documents without tasks, and its badge comes from `registry.counts.add(async (db, viewer) => ({ <box>: number }))`, declared in `registry.viewSchemas.counts`.
