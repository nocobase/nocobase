# @nocobase/app-plugin-agent-sessions

## 1.0.0-beta.26

### Patch Changes

- bb3f461: Use type-aware Oxlint without installing ESLint and edit plugin registrations independently of the application’s TypeScript version.
- Updated dependencies [e564cf0]
- Updated dependencies [bb3f461]
- Updated dependencies [91beb98]
- Updated dependencies [16eddb5]
  - @nocobase/app-plugin-authentication@2.0.0-beta.28
  - @nocobase/app-plugin-file@1.0.0-beta.36
  - @nocobase/app-client@4.0.0-beta.15
  - @nocobase/app-server@5.0.0-beta.13
  - @nocobase/db@1.0.0-beta.32
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.25

### Patch Changes

- 1952789: Declare whether each product plugin is enabled by default, preinstalled only, available separately, or deprecated.
- cf23bfe: Stop publishing CHANGELOG.md in the package; the changelog stays in the repository.
- Updated dependencies [888bca5]
- Updated dependencies [1952789]
- Updated dependencies [24d0cad]
- Updated dependencies [cf23bfe]
  - @nocobase/app-plugin-authentication@2.0.0-beta.27
  - @nocobase/app-plugin-file@1.0.0-beta.35
  - @nocobase/agent-protocol@0.1.0-beta.25
  - @nocobase/acp-bridge@1.0.0-beta.9

## 1.0.0-beta.24

### Patch Changes

- cc0bf33: Run outstanding sample data when enabled on existing databases. Write seed history only after a successful run and omit disabled sample seeds from dry-run plans. Apply the preview environment's sample data setting on every deployment and document the guidance for adding sample seeds to business changes.
- Updated dependencies [2b77e0d]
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
  - @nocobase/agent-protocol@0.1.0-beta.24
  - @nocobase/app-server@5.0.0-beta.12
  - @nocobase/db@1.0.0-beta.31
  - @nocobase/app-plugin-authentication@2.0.0-beta.26
  - @nocobase/app-client@4.0.0-beta.14
  - @nocobase/app-plugin-file@1.0.0-beta.34

## 1.0.0-beta.23

### Patch Changes

- a6b9b74: Add a File storage page under System settings › System. It lists the configured disks with their location, visibility, size limit, completeness and setting sources, lists the features that store files with their disk, download method, file count and total size, and checks that a disk can be written, read, linked and deleted. Plugins declare the features that store files with `registerUsage()`, file repositories exposed with `defineFileRepositoryApiRoutes()` are listed automatically as public links, and the projects, knowledge, agents and agent sessions plugins list their file tables. Responses never include credentials or absolute server paths.
- a6b9b74: Declare the plugin's title and one-line description in English and Chinese under `nocobase` in `package.json`, which the App Foundation plugins page lists it by.
- Updated dependencies [a6b9b74]
- Updated dependencies [44395d2]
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
- Updated dependencies [a6b9b74]
- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/app-client@4.0.0-beta.12
  - @nocobase/acp-bridge@1.0.0-beta.8
  - @nocobase/agent-protocol@0.1.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.24
  - @nocobase/app-server@5.0.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.33
  - @nocobase/db@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.22

### Patch Changes

- 761fb01: Collect bounded, sanitized runner diagnostics through heartbeat requests, retain UTC-dated runner journals with configurable cleanup, merge downloaded archives into local timelines, and propagate request IDs to application error toasts.

  Apply one credential-key rule in structured and text logs, hiding numeric credentials while preserving token-count field names.

  Stream runner diagnostics one temporary file at a time with abort cleanup, per-runner export queues, progress and file-consumption callbacks. Intersect up to 500 selected runs with the requested dates, remove selected-run priority and file-count preferences, and provide `logs export` plus local `logs timeline` commands.

- Updated dependencies [761fb01]
  - @nocobase/agent-protocol@0.1.0-beta.20
  - @nocobase/app-client@4.0.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.23
  - @nocobase/app-plugin-file@1.0.0-beta.32

## 1.0.0-beta.21

### Patch Changes

- 1952789: Update authentication, editor, and validation dependencies to patched releases.
- Updated dependencies [44bf26a]
- Updated dependencies [1952789]
  - @nocobase/app-server@5.0.0-beta.5
  - @nocobase/acp-bridge@1.0.0-beta.7
  - @nocobase/agent-protocol@0.1.0-beta.19
  - @nocobase/app-plugin-authentication@2.0.0-beta.21
  - @nocobase/app-plugin-file@1.0.0-beta.31

## 1.0.0-beta.20

### Minor Changes

- a2a6385: Add Russian (ru-RU) and Korean (ko-KR) to the plugins Studio uses, and correct terminology in their existing translations: an issue is a task (it was translated as a magazine issue or a problem in several languages), a runtime is an execution environment, Agent and My Agent stay consistent, and an issue's executor and the backlog status read correctly. The remaining English strings in the agents plugin's translations are translated. Calendars follow Russian and Korean, and a browser asking for Traditional Chinese (zh-HK, zh-Hant-TW) now lands on zh-TW instead of zh-CN.

### Patch Changes

- Updated dependencies [7508a76]
- Updated dependencies [fb4659d]
- Updated dependencies [c635b6c]
- Updated dependencies [1cda4c3]
- Updated dependencies [7d970d6]
- Updated dependencies [bb1dff2]
- Updated dependencies [a2a6385]
  - @nocobase/app-plugin-authentication@2.0.0-beta.20
  - @nocobase/app-server@5.0.0-beta.2
  - @nocobase/agent-protocol@0.1.0-beta.17
  - @nocobase/db@1.0.0-beta.26
  - @nocobase/app-plugin-file@1.0.0-beta.30
  - @nocobase/i18n@2.0.0-beta.2
  - @nocobase/app-client@4.0.0-beta.9

## 1.0.0-beta.19

### Patch Changes

- 4f0370e: Keep agent settings available when agents return long display text or invalid choice identifiers, and show concrete discovery failures with field details.
- Updated dependencies [4f0370e]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [7c25f88]
- Updated dependencies [215795d]
  - @nocobase/acp-bridge@1.0.0-beta.6
  - @nocobase/app-client@4.0.0-beta.9
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 1.0.0-beta.18

### Patch Changes

- f27c1d9: Give a linked task's title the whole first line in a session's details, with its key and status on the line below.
- 2bef509: Show a session's usage in its details the same way as a runner conversation: a thin context bar, then one row each for input, cached and output tokens and the cost.
- 49daa11: Explain how to recover agent settings discovery by updating the CLI and restarting the background connection.
- e800687: Remove the project name from session list rows while keeping project filtering available.
- Updated dependencies [bfddb40]
- Updated dependencies [78bdca8]
- Updated dependencies [9998ac4]
- Updated dependencies [87f1ea5]
- Updated dependencies [6507d01]
  - @nocobase/acp-bridge@1.0.0-beta.5
  - @nocobase/app-plugin-authentication@2.0.0-beta.19
  - @nocobase/app-client@4.0.0-beta.8
  - @nocobase/app-server@5.0.0-beta.1
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 1.0.0-beta.17

### Patch Changes

- cf23bfe: **Breaking:** Remove the deprecated `@nocobase/app-server/mailer` entry and its `Mailer`, `mailerToken`, `createMailer`, `MailerProvider`, and notification configuration exports. Replace `MailExecutions.close(waitMs)` and `drain()` with `stop()` and `wait()`; transport `close()` now cancels supported network work and waits for its original completion without a nested timeout. Application owners must apply the outer shutdown budget. Create exclusive senders with `@nocobase/app-server/mailers` and declare notification config with `@nocobase/app-plugin-notification-providers/config`. Existing inline SMTP/Resend YAML, environment mappings, and provider/channel APIs remain supported.

  Default and Examples now show `mailers.default: system` and explicitly map `MAILERS_SYSTEM_*`; the example configuration remains empty at runtime. The previous `MAILERS_TRANSACTIONAL_*` sample prefix was not published. Applications may still choose any valid mailer name and custom environment prefix.

- de91b90: Allow applications to render a shared conversation header for saved and empty sessions, including panel navigation and native actions. Preserve an explicit list entry when the panel also supports a wide history column.

  Dismiss page detail overlays when opening a linked record, while retaining desktop detail columns.

- Updated dependencies [6cc8acf]
- Updated dependencies [9933a9a]
- Updated dependencies [1e018f1]
- Updated dependencies [cf23bfe]
- Updated dependencies [4411984]
  - @nocobase/app-client@4.0.0-beta.7
  - @nocobase/app-plugin-authentication@2.0.0-beta.18
  - @nocobase/db@1.0.0-beta.25
  - @nocobase/app-server@5.0.0-beta.0
  - @nocobase/app-plugin-file@1.0.0-beta.29

## 1.0.0-beta.16

### Patch Changes

- 6a340f9: Use Enter for new lines on phones and the send button to submit messages. Keep desktop shortcuts and prevent IME confirmation from sending.

## 1.0.0-beta.15

### Patch Changes

- cf23bfe: Move Redis realtime broadcasting to the commercial Realtime Redis plugin. Register its Server plugin before selecting Redis in an application, or import the standalone broker from its `/broker` entry. Preserve the Memory default, service identity, authorization and recovery protocol, and republish runtime consumers against the new host and realtime major versions. Install the compatible commercial cohort before deploying the final removal.
- 43a0d7b: Show the session list before the details when the page has room for only one of them, and keep the details open or closed through the shared session layout.
- Updated dependencies [88d35b8]
- Updated dependencies [88d35b8]
- Updated dependencies [83f28b1]
- Updated dependencies [cf23bfe]
  - @nocobase/app-client@4.0.0-beta.6
  - @nocobase/app-plugin-authentication@2.0.0-beta.17
  - @nocobase/app-server@4.0.0-beta.0
  - @nocobase/app-plugin-file@1.0.0-beta.28

## 1.0.0-beta.14

### Patch Changes

- ab9d1c6: Align the session page toolbar with full session lists, and support folding and reopening the sidebar with shared layout preferences.
- da84b86: Wrap long unbroken strings, such as hashes, URLs and words without spaces, inside a person's message bubble instead of letting the bubble grow past the conversation and cut off the start of each line.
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
  - @nocobase/app-server@3.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24
  - @nocobase/app-plugin-file@1.0.0-beta.27

## 1.0.0-beta.13

### Patch Changes

- 22748f7: `agentSessionsRoute()` takes a `listHeading` component, drawn in place of the page list's title, so an application can put a switch to its other sessions there.
- Updated dependencies [451bf75]
- Updated dependencies [22748f7]
- Updated dependencies [22748f7]
- Updated dependencies [e3d9a52]
- Updated dependencies [22748f7]
  - @nocobase/app-client@4.0.0-beta.4
  - @nocobase/agent-protocol@0.1.0-beta.16
  - @nocobase/app-server@3.0.0-beta.4
  - @nocobase/db@1.0.0-beta.23
  - @nocobase/app-plugin-authentication@2.0.0-beta.15
  - @nocobase/app-plugin-file@1.0.0-beta.27

## 1.0.0-beta.12

### Patch Changes

- 05f800a: Publish editable file upload/preview and notification delivery-log UI through the UI Library. Install `@nocobase/file-component-ui` or `@nocobase/notification-logs-ui` with shadcn, and merge their bundled locale resources into the consuming application. Existing application-owned copies remain usable; reconcile upstream changes while preserving customizations. The default template keeps its File UI installation path and now tracks the UI Library source.

  Remove plugin-owned Registry recipes, their build/materialize commands, the Registry example plugin, and the `registry` capability from the plugin scaffold. Plugins can continue to install UI Library items into their own client source. Update plugin development guidance to use this single source distribution channel.

  Preserve custom file download callbacks for images opened from FileList, including preview toolbar and fallback downloads.

- Updated dependencies [05f800a]
  - @nocobase/app-plugin-file@1.0.0-beta.27

## 1.0.0-beta.11

### Patch Changes

- e5e7498: Normalize shared client imports in session, invitation and release components without changing their behavior.
- Updated dependencies [756f3df]
- Updated dependencies [6380861]
  - @nocobase/app-plugin-authentication@2.0.0-beta.14
  - @nocobase/agent-protocol@0.1.0-beta.15

## 1.0.0-beta.10

### Patch Changes

- 58531da: Support plain HTTP origins when creating session and upload identifiers or copying text. Provide shared browser UUID and clipboard helpers so draft, submission and invitation actions work without secure-context APIs.

  Document capability checks and user-facing explanations for secure-context browser features, require HTTP-compatible UUID and copy actions, and return an explicit copy result for localized recovery UI.

- Updated dependencies [58531da]
  - @nocobase/app-client@4.0.0-beta.3
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/db@1.0.0-beta.22
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/service-provider@0.0.2-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.9

### Minor Changes

- e98d0f7: Let hosts inspect session context tags and transfer draft text, selected references and context through the existing memory cache. Let hosts supply consistent panel header controls while retaining session commands, and show history beside mounted panel drafts with host-owned labels and actions. Align the standalone My Agent history with panel history, including a neutral new-session icon, search and status filters, plain empty rows and footer archive access. Allow applications to retain manual issue forms without AI intake tabs.

### Patch Changes

- 700d037: Name the archived view on the My Agent page and show an archived placeholder instead of an unarchived session while it is open, keeping that session and any unsent draft for the return. Starting a new session from Archived exits the archived view in both list layouts. Remove the unused new-session title and subtitle translations.
- 5d4d4a1: Show detailed start failure messages and app-relative configuration actions supplied by the host application.
- Updated dependencies [0c5c4ff]
- Updated dependencies [ffe5494]
- Updated dependencies [0c5c4ff]
  - @nocobase/app-server@3.0.0-beta.3
  - @nocobase/app-plugin-authentication@2.0.0-beta.13
  - @nocobase/agent-protocol@0.1.0-beta.13
  - @nocobase/app-client@4.0.0-beta.2
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.8

### Patch Changes

- f491fa4: Keep long conversations scrollable within an embedded panel so the reply composer stays visible.
- Updated dependencies [f2712b9]
- Updated dependencies [f8f64ad]
  - @nocobase/agent-protocol@0.1.0-beta.12
  - @nocobase/app-server@3.0.0-beta.2
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.7

### Patch Changes

- 120943f: Keep permission notices until requests stop waiting, mark replies read only at the visible transcript end or on sending, and expose read progress and application list marks.
- Updated dependencies [62da032]
- Updated dependencies [301d309]
- Updated dependencies [4f0d96e]
  - @nocobase/app-client@4.0.0-beta.1
  - @nocobase/app-server@3.0.0-beta.1
  - @nocobase/agent-protocol@0.1.0-beta.11
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-file@1.0.0-beta.26

## 1.0.0-beta.6

### Patch Changes

- 1952789: Complete all ten supported languages in plugin and example plugin catalogues, including model suggestions and test Web Push notifications. Align calendars and invitation emails, support locale-specific plural forms, and validate resource loading and formatting.

  Correct joined translation text and distinguish configuration save actions, refund stages, and domain-specific operation labels.

- a0ec885: Compare computer discovery data independently of JSON key order, keep runner event text within MySQL storage limits, and make issue searches case-insensitive across database dialects.
- Updated dependencies [1952789]
  - @nocobase/app-plugin-authentication@2.0.0-beta.12
  - @nocobase/app-plugin-file@1.0.0-beta.26
  - @nocobase/i18n@2.0.0-beta.1
  - @nocobase/app-client@4.0.0-beta.0

## 1.0.0-beta.5

### Patch Changes

- 1952789: Require explicitly declared realtime topics and authorize dynamic resources before subscription and delivery. Isolate the server core behind a broker contract, retain the application adapter and service tokens, and handle asynchronous publication throughout plugins and examples. Add acknowledged browser subscriptions, bounded recovery and heartbeat handling, shared React refresh helpers, original-session revalidation, transport limits, and usage documentation. The included adapter remains in-process; events are transient and clients recover by refetching after acknowledgement.
- 1952789: Make mail synchronization and office workflow views refresh from committed state notifications, including empty sync results, failures, cancellation and lifecycle transitions. Add optional periodic reconciliation to the shared refresh scheduler, pause hidden views, and retain one-minute reconciliation for transient announcements and out-of-band changes. Reduce existing task, run, session and chat fallback reads to one minute while retaining time-based computer status checks, external indexing status reads, deployment health probes and bounded initialization waits.

  Announce knowledge rechunking start and completion even when no chunks change, and support optional committed status notifications from external indexers. Continue tracking pending index work when some sections have already failed.

  Preserve application providers when `renderWithApp` rerenders its page. Exercise mail refresh through real application services and fix the mail account navigation translation key exposed by those checks.

- 1952789: Add `refreshRealtimeQueries` to refresh active TanStack Query snapshots after pre-event requests settle, including initial loads, prefixes and predicates. Keep inactive snapshots invalid, expose refresh failures, and stop queued follow-ups when their owner is disposed. The application client now declares its TanStack Query peer contract.

  Use the shared catch-up behavior in Projects, Knowledge, Agents, Agent Sessions and the inbox. Refresh additional inbox topics after subscription readiness and preserve refresh promises so concurrent events coalesce correctly. Update application guidance to avoid reusing stale in-flight responses.

- 1952789: Retry transient subscription failures independently with bounded exponential backoff and jitter. Preserve permanent authorization refusals and correlation checks, cancel retries on disposal, and probe healthy foreground connections instead of rebuilding them.

  Retain stale snapshot state after failed reads and retry transient refresh failures without another realtime event. Expose refresh status, last successful synchronization, manual retry and separate subscription error callbacks. Clear previously authorized query data after an HTTP 401 or 403. Reuse the scheduler for Agent Sessions and subject run discovery while preserving slow reads and stream coalescing.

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
  - @nocobase/app-plugin-file@1.0.0-beta.25
  - @nocobase/app-server@3.0.0-beta.0
  - @nocobase/i18n@2.0.0-beta.0
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/service-provider@0.0.2-beta.2

## 1.0.0-beta.4

### Patch Changes

- e897e4f: Keep Markdown nodes mounted while session records and knowledge documents refresh or their rendering options change.
- Updated dependencies [22717d7]
- Updated dependencies [32ed5e2]
  - @nocobase/app-server@2.0.0-beta.9
  - @nocobase/agent-protocol@0.1.0-beta.10
  - @nocobase/app-plugin-file@1.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.10

## 1.0.0-beta.3

### Minor Changes

- b322dcf: Allow owners to withdraw individual queued agent messages through server execution claims and computer removal acknowledgements. Bridge protocol 4 requires upgrading and restarting the computer connection; messages already delivered to older bridges cannot be safely withdrawn. Each new message carries its complete instructions and work context. Offline withdrawals remain pending until confirmed, and editing a withdrawn message preserves images and the current draft.

  Unsequenced pre-upgrade commands still on the server cannot be authorized by the new bridge and display a warning asking the owner to send a new message. They are never silently executed without a claim.

  Avoid returning unused command payloads during enqueueing so large prompts also work on Oracle.

  Confirm each turn’s reports before claiming its successor so errors, usage and completion details keep their transcript boundary. Settle cancelled pending claims even when an approval response is delayed or lost, preventing archived sessions from remaining active or replaying closed messages.

### Patch Changes

- baa743e: Run pinned ACP adapters from bridge-managed installations with Node.js and repair deleted adapter or dependency files using an installation inventory. Inspect and report each agent independently so a slow installation cannot block other agents, merge registration updates, and display bounded startup commands and error output in computer and new-session views even while another agent is usable.
- Updated dependencies [b322dcf]
- Updated dependencies [baa743e]
  - @nocobase/acp-bridge@1.0.0-beta.3

## 1.0.0-beta.2

### Major Changes

- 55fcee1: Replace the built-in agent session MCP endpoint and tool registration API with the Studio CLI and shared Skill. Bridge protocol 3 requires a matching CLI upgrade. Session agents use the bridge-selected login profile, validate session ownership before creating linked tasks, default to the session project and Backlog, and read linked work and issue progress through CLI routes. Prepare the shared Skill before starting or restoring sessions and explain unsupported agents or installation failures. Teach both bundled Skill copies to discuss and search before recording work and combine related requirements into as few tasks as practical.

### Minor Changes

- c272997: A new session's first message takes over the agent its choices were discovered with, instead of starting another. The new-session page chooses the session's id with the draft and names it in `discoverChoices` (`sessionId`); the bridge runs that discovery's agent with the session's environment and keeps it, with its open ACP session, for up to five minutes and at most one per computer, and the session created with that id applies its own choices to it and prompts it. While a session's agent opens, the bridge reports what it is doing (`startup`: starting the agent, opening its session, applying settings), stored as `agentSessions.startup` and shown on the session page. Both protocol fields are optional, so older bridges and applications keep working as before.
- 8f58ed1: The sessions can be shown in a panel the application draws beside its other pages: `@nocobase/app-plugin-agent-sessions/client/panel` exports `AgentSessionsPanel`, showing one session, a new session or the list with buttons between them and to the full page, and `useLinkedSessions`. The session page, the new session and the list are laid out by their container's width instead of the screen's, so the page itself looks as before. What the application attaches, such as the record the panel was opened beside, shows above the message until removed and goes with it, as a `#` mention or as text. `GET /api/agentSessions/sessions` takes `linked=<kind>:<refId>` to list the viewer's sessions tied to one record.
- 5d04db9: A new session's first message no longer waits for the agent's choices to be discovered. Sent before they arrive, or after discovery failed, it carries only the settings the person chose, which the session checks before its first prompt, and the agent keeps its own defaults for the rest; sent once they have arrived, it carries every choice as shown, as before.
- c4659bd: Share token-based CLI setup instructions and dialogs between the account menu and My Agent, install the CLI skill, and explain local agents, connected computers and Runners. Replace the agent sessions install option with an application-provided connectPrompt component while preserving the default checklist and the offline service command.

### Patch Changes

- 89d5165: On a phone the session header hides where the session runs, which the details list, and keeps the offline notice to one line; beside open details it drops the duplicated task summary, and the details list the session's tasks as compact rows. The waiting filter reads 等你确认.
- de0861a: Draw linked records with the status icon and the waiting label their application gives (`SessionLink.status.icon` and `needsYou`), order the session's bar by status, and let an application open a session's records in a panel beside the conversation (`linkPanels`), or in a sheet on a phone.
- 02ba348: Keep session list actions and selectors on one line in English and Chinese, move archive navigation to the list heading, and prevent long names from crowding session details and computer controls on narrow screens.
- 49f61b9: Describe the session identifier in generated CLI help and API documentation.
- 3cb2bf8: Expose an optional, removable observer for committed session reminder events, without changing delayed notices or bridge lifecycle behavior.
- 00c5970: Keep the new-session editor available while the recent-session list loads, and preserve deliberate draft and configuration changes when the list arrives.
- 00c5970: Return agent settings before process cleanup, preserve editable drafts and model selections during discovery, display confirmed messages immediately, and bound realtime refresh rates with recovery reads and optional timing diagnostics.
- 00c5970: Keep agent settings discovery, selected models and unsent drafts across menu navigation in an authenticated application cache. Share pending discovery requests and retain live invalidation between visits while discarding cached state when the signed-in user changes.
- 01c3b00: Keep a compact task count available in the collapsed mobile conversation header.
- 00c5970: Keep transcript read progress separate from prompt confirmations so queued messages cannot hide a preceding reply's final streamed content.
- 00c5970: Allow explicit retries of unconfirmed agent messages without duplicating sessions, messages, commands or images. Commit a new session and its first message together, retain immutable browser submission input, and support file uploads within the caller's transaction.
- 109ab4e: Expose an on-demand check for available computers and agents, allow a host-specific new-session placeholder, and clear message text when starting a new automatic attachment scope.
- 20d4b5f: Keep retained composer drafts synchronous so continuous IME input is not interrupted, while preserving drafts across navigation.
- c0cab26: Support replaceable automatic context in new session drafts, preserve manual attachments and stop following after removal or submission. Keep sidebar session details inside the panel and highlight the record open in the host page.
- Updated dependencies [f584e87]
- Updated dependencies [846e75f]
- Updated dependencies [c272997]
- Updated dependencies [98b3862]
- Updated dependencies [1cdbaf4]
- Updated dependencies [5fe8773]
- Updated dependencies [b22d999]
- Updated dependencies [00c5970]
- Updated dependencies [616561b]
- Updated dependencies [83e3609]
- Updated dependencies [00c5970]
- Updated dependencies [0037dd2]
- Updated dependencies [55fcee1]
- Updated dependencies [c0b7537]
- Updated dependencies [eb4b081]
- Updated dependencies [14b7aec]
- Updated dependencies [49f61b9]
- Updated dependencies [0037dd2]
  - @nocobase/acp-bridge@1.0.0-beta.2
  - @nocobase/db@1.0.0-beta.21
  - @nocobase/app-client@3.0.0-beta.2
  - @nocobase/app-server@2.0.0-beta.8
  - @nocobase/agent-protocol@0.1.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.24
  - @nocobase/app-plugin-authentication@2.0.0-beta.10
  - @nocobase/i18n@1.0.0-beta.7
  - @nocobase/service-provider@0.0.2-beta.2

## 0.1.0-beta.1

### Minor Changes

- e23633e: Discover installed agents' real model and configuration choices before a new session's first message. Show loading, fixed, unsupported, offline and retry states, isolate settings by computer, agent and directory, and validate selected values before sending a prompt. Persist acknowledged dependent settings when existing sessions change models so reopening keeps their configuration. Bridge protocol version 2 requires upgrading the application CLI.

### Patch Changes

- 8e4cf26: Recover runners and agent-session bridges after a protocol upgrade. Heartbeat answers now carry the server's runner protocol (`protocolVersion`), and a runner that speaks an older protocol while no newer version is offered logs what it speaks, what the application needs and how to update, instead of looking up to date. A bridge refused for its protocol now receives the protocols the application speaks in the error's `metadata`; `acp start` then updates the CLI as `update` does and exits non-zero so its launchd, systemd or Startup service starts it again on the new version, and when no update helps it still exits non-zero after a pause rather than stopping with success. A computer whose bridge was refused as too old is shown on My agents with the commands to update it.
- 8558f9f: Show the full title of truncated session work links on hover or keyboard focus.
- 1ccefb5: Reduce the mobile session header and reply box, keep linked task counts and actual statuses visible, and fit replies to the keyboard viewport. Defer header folding until its height change can be compensated without moving the message being read, including at scroll boundaries. Preserve the compensated reading position when the header resize reaches the automatic bottom-follow observer.
- 9478dc0: Use the current Studio interface language for task titles and descriptions created in My Agent sessions, respecting explicit user language requests and refreshing instructions after a language switch or session restoration.
- Updated dependencies [8e4cf26]
- Updated dependencies [69e212c]
- Updated dependencies [943a9a8]
- Updated dependencies [943a9a8]
- Updated dependencies [e23633e]
- Updated dependencies [923a8e5]
- Updated dependencies [1cd749c]
- Updated dependencies [f36da62]
- Updated dependencies [bdb0581]
- Updated dependencies [9b946f4]
  - @nocobase/agent-protocol@0.1.0-beta.8
  - @nocobase/acp-bridge@0.1.0-beta.1
  - @nocobase/app-server@2.0.0-beta.7
  - @nocobase/db@1.0.0-beta.20
  - @nocobase/app-plugin-authentication@2.0.0-beta.9
  - @nocobase/app-plugin-file@1.0.0-beta.23

## 0.1.0-beta.0

### Minor Changes

- 157a914: Add `@nocobase/app-plugin-agent-sessions`: conversations in the browser with the coding agents on people's own computers (Codex, Claude Code, Gemini CLI, GitHub Copilot, Cursor, OpenCode and more, on macOS, Linux or Windows), connected with `<cli> acp service install` or `acp start`; each computer authenticates with its own key, revoked by removing it. Each session is its owner's alone and keeps its full transcript in the application, redacted of secrets, with the images sent stored through the file plugin. A new session starts from the model, reasoning effort, speed, mode and commands the agent offered on that computer, in a folder chosen by browsing the computer rather than typing a path, and may work for one of the application's projects (`registerProjects`); messages sent while the agent works wait their turn, and the owner answers the agent's permission requests and changes its choices from the page. Applications tie their own records to sessions with `registerLinkKind` on `agentSessionsToken`, so a session shows how they stand, its owner starts their work in one step and mentions them in a message with `#`, and the agent knows them as the session's tasks: each message tells it what changed since the last one, and `list_session_work` tells how each is going; tell the agents how to work with `registerInstructions`; and give the agents their tools as an MCP server over HTTP at `/mcp/agent-sessions` with `registerTools` and `defineSessionTool`. The page `/agent-sessions` lists the sessions with their records, filters for those waiting for the owner and by project, archives them with one key, and works on a phone. Applications hear of what happens in a session while its owner is not looking with `registerNotices` (the agent waits for permission, a turn ended or failed), told only of what the session's page did not show them and settled once they see it.

### Patch Changes

- 933694f: Clarify how My Agent and Studio's project manager share onboarding work.
- a1d02ff: Open conversation image attachments in a viewport-fitted overlay with zoom controls and keyboard closing.
- Updated dependencies [157a914]
- Updated dependencies [10e261b]
- Updated dependencies [9e99702]
- Updated dependencies [ddfe1b1]
- Updated dependencies [ee24e95]
- Updated dependencies [4748117]
- Updated dependencies [a2cf036]
  - @nocobase/acp-bridge@0.1.0-beta.0
  - @nocobase/agent-protocol@0.1.0-beta.7
  - @nocobase/app-server@2.0.0-beta.6
  - @nocobase/app-plugin-authentication@2.0.0-beta.8
  - @nocobase/app-plugin-file@1.0.0-beta.23

## 0.0.1

Initial version.
