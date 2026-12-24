# @nocobase/lifecycle

## 3.0.0-beta.3

### Patch Changes

- ad12f2d: Separate lifecycle definition checks into ordered validation stages while preserving diagnostics.
- Updated dependencies [8964dc1]
- Updated dependencies [4e47726]
- Updated dependencies [4e47726]
- Updated dependencies [4f91786]
  - @nocobase/db@3.0.0-beta.4

## 3.0.0-beta.2

### Patch Changes

- eac8722: Release resources after failed startup or delivery, validate persisted job ownership, and handle long timer delays safely.
- 89c33e2: Avoid retaining completed HTTP requests, close aborted WebSocket upgrades safely, report scheduled transition failures after sweeping healthy records, describe the built-in concurrency backend and reject overflowing relay intervals.
- Updated dependencies [eac8722]
- Updated dependencies [3900b4a]
  - @nocobase/jobs@3.0.0-beta.3
  - @nocobase/db@3.0.0-beta.2

## 3.0.0-beta.1

### Patch Changes

- cf23bfe: Start all NocoBase 3 packages below `3.0.0` on the `3.0.0-beta.x` version line (beginning at `3.0.0-beta.1`) to avoid confusion with NocoBase 2 and avoid `0.x` semver caret breaks after exiting prerelease, and republish `>=3.0.0` packages against the updated workspace dependency ranges.
- Updated dependencies [85b372e]
- Updated dependencies [cf23bfe]
  - @nocobase/db@3.0.0-beta.1
  - @nocobase/jobs@3.0.0-beta.1

## 3.0.0-beta.0

## 0.1.0-beta.7

### Minor Changes

- 0a61940: Add a transactional `management.onResume` hook so lifecycle definitions can update related business records when an instance resumes.
- b430b2d: Expose a transaction-aware query for the transition that ended a lifecycle stay.

### Patch Changes

- Updated dependencies [a6b9b74]
- Updated dependencies [1048669]
  - @nocobase/jobs@1.0.0-beta.7
  - @nocobase/db@1.0.0-beta.30

## 0.1.0-beta.6

### Minor Changes

- 51453de: Let administrators suspend, resume, reset, or restart a lifecycle instance and review the audit history in the ticket example.

## 0.1.0-beta.5

### Minor Changes

- 2bef6a7: Freeze complete, version-specific lifecycle parameters atomically with record creation, including business drafts. Keep instance parameters unchanged during edits, submissions, retries, continuations and worker restarts, and calculate state deadlines from state entry using the creation snapshot.

  Remove the deferred snapshot boundary and independent startup-proof mechanism while retaining creation request idempotency. Reject missing or invalid instance snapshots without reading current configuration. Preflight complete historical payloads before configuration or schema writes, prefer reliable creation evidence, and supplement formerly live historical parameters once from their bound version's upgrade-time configuration. Preserve submitted thresholds and actual historical times; reject lost fixed snapshots or malformed evidence.

  Update examples, parameter history, protected version editors and upgrade guidance. Custom LifecycleStore adapters must implement findRecords for bounded primary-key batch reads.

  Recognize released per-source parameter revisions when recovering verified creation usage, preserve original group revisions and remove obsolete read modes from the recovered payload. Complete released partial submission snapshots only with their missing live fields, marking only upgrade-time additions as upgrade origin.

  Expose default, configuration and upgrade parameter origins in schemas and instance details. Keep old definitions available and explicitly route new records to new behavior versions; old records can continue without waiting for completion.

  Preserve the released default-based behavior of early expenses when supplementing missing parameters, keeping their approval limits and waiting duration independent of administrator configuration.

- 2bef6a7: Lifecycle definitions can now have several versions. A definition declares `key` (the process it is a version of), `version` (a positive integer, unique within the key) and `definitionField` (the record field naming the definition that created the record). A definition without `key` or `version` is registered as its name and 1 with a warning; the next minor release requires them. Registration refuses a version already taken, a key that is another definition's name, versions of one key that differ in collection or record fields, two versions without a `definitionField`.

  `runtime.create()` writes the definition field in the same statement as the record, and no `set`, `accept` or creation value may write it. Every record operation, effect and continuation refuses a record bound to another definition, or to none, with the new `DEFINITION_MISMATCH` code (`FAILED_PRECONDITION`, with `metadata.bound`). Trigger sweeps only take their own definition's records through the new `IdleRecordQuery.match`. `boundLifecycle()` and `recordLifecycle()` find a record's definition from the process key or any version name, and `groups()`, `group()` and `groupStates()` list the versions and the union of their states. `RecordView` gains `lifecycle` and `definitionVersion`, descriptions gain `key`, `version` and `definitionField`, and `ParameterReadContext` gains `key`, while each concrete definition version owns its parameter contract and stored configuration. `LifecycleTestKit.create()` binds the record it inserts.

  The lifecycle and office flow examples and the procurement and onboarding examples declare `key`, `version` and `definitionField: 'lifecycleDefinition'` on every definition, and their record routes and services act through the definition the record is bound to. The lifecycle example's description route takes an optional `definition` to describe one version. Office flow extractions and dispatch tasks also use runtime creation so their binding, applicable snapshot and creation history share the business transaction. This adds the migrations `202611130002_lifecycle_example_definition_binding`, `202611130003_office_flows_definition_binding`, `202611130004_procurement_definition_binding` and `202611130005_onboarding_definition_binding`, which add a nullable `lifecycleDefinition` column to each lifecycle table and bind existing records to the only definition that table has had. The Skill's procurement and onboarding business examples carry the same changes.

- 2bef6a7: `useLifecycle()` and the hooks `createLifecycleHook()` returns draw a record with the definition it is bound to rather than the latest version: with a record id they read the record first and describe `view.lifecycle`. `LifecycleClient.describe()` takes an optional definition name, sent as the `definition` query parameter.

  The lifecycle example adds a second expense version, `expenses-v2`, on the same table: reports above a new audit limit wait for an audit step. It reuses the first version's parameter groups and keeps its new `auditLimit` in a new `expenseAudit` group, so first-version reports resolve the same values as before. New reports start the second version; the sample data keeps reports of both. The expense list filters by the union of both versions' states (`GET /expenses?status=`), its metadata lists those states, and each report's page draws the version it runs.

  Workflow management in the Examples template lists each process once, by key, described by its latest version, with execution counts over every version. `GET /workflows/definitions/{workflowId}` takes `version`, and an id naming a version by its own definition name, as older links do, describes that version. `GET /workflows/executions` takes `version` with `workflowId`, and every execution carries its `definition` and `version`; records of several versions on one table are counted and paged by their binding. An execution detail describes the record's own version. The pages add a version switch kept in the URL, a version column and filter for executions, and a link from an execution to its version. A key registered by two workflow sources is refused at startup.

  The application development Skill explains when a change becomes a new version, how to copy a definition, the frozen parameter groups versions share, which entry points move and what to list at delivery, and how management pages show versions. The upgrade Skill adds the checklist for giving existing definitions a key, a version and a backfilled binding field, with a conflict list for records whose definition cannot be determined.

## 0.1.0-beta.4

### Patch Changes

- a0b4568: **Breaking:** Move ordinary and recurring Redis Jobs out of the open-source runtime into the commercial `@nocobase/app-plugin-jobs-redis` Server plugin. Redis deployments must install and register a compatible plugin on every producer and consumer as part of the framework upgrade; selecting an unregistered backend now fails explicitly instead of falling back to Memory. Move Redis-specific type imports from `@nocobase/jobs` to `@nocobase/app-plugin-jobs-redis/config`.

  Add application-owned, paired backend registration through `jobExecutorServiceToken`'s `registerImplementation(name, implementation)` and public `JobsImplementation` contracts from `@nocobase/jobs`, without a separate registry token. Keep the existing Jobs service token, lazy executors and Memory behavior. Registration opens no resources and is not frozen by boot or executor startup. Services require no setup; configuration and missing implementations are validated when an executor is requested, and consumers still own executor startup. Default and Examples templates now declare only Memory. Preserve existing Redis connection, namespace, scopes and job identities; no database or Redis data migration is required. Queue Redis is unchanged.

  Existing YAML overrides that relied on template defaults must explicitly declare `adapter: redis` for each Redis Jobs configuration; `connection` alone no longer selects Redis. Updated template examples document the commercial Server plugin installation and registration prerequisite.

  Selected configurations with missing, empty or non-string adapters are rejected instead of silently using Memory.

  Release the framework first and verify its exact version is downloadable from the customer registry before pinning and releasing the compatible commercial plugin. Redis users must wait through any publication gap and upgrade the framework and plugin together.

- Updated dependencies [a0b4568]
- Updated dependencies [12b1f64]
  - @nocobase/jobs@1.0.0-beta.5
  - @nocobase/db@1.0.0-beta.24

## 0.1.0-beta.3

### Minor Changes

- c1ab9d4: Add committed record-change notifications for effect and continuation updates, a cancellable snapshot refresh API, and event-driven Lifecycle examples with serialized retries and periodic reconciliation. Preserve existing transition events and the React hook's default polling interval while allowing slow reads to finish. Keep effect cancellation active while asynchronous change notifications are pending. Wait for in-flight actions and repeat overlapping snapshot reads so delayed action responses cannot discard newer committed state. Revalidate effect claims after asynchronous preparation to skip expired or replaced attempts, and preserve replacement cancellation when stale attempts finish.

## 0.1.0-beta.2

### Minor Changes

- 43d7d1f: Add code-declared lifecycle parameter groups with asynchronous execution resolution, immutable configuration versions, atomic CAS saves, first-submission snapshots, per-execution usage facts and flat reviewer selection rules. Demonstrate shared configuration editors, optional diagram bindings, snapshot expense thresholds, live ticket policy and finite candidate review workflows, and document application integration.

## 0.1.0-beta.1

### Patch Changes

- cf23bfe: Republish every package so the `latest` dist-tag points at its current beta release, matching `beta`.
- Updated dependencies [cf23bfe]
  - @nocobase/db@1.0.0-beta.19
  - @nocobase/jobs@0.1.0-beta.3

## 0.1.0-beta.0

### Minor Changes

- b9f1157: Add `afterEntry(callback)` to the context of `onEnterState` hooks, typed as `EnterStateHookContext`, with `EnterStateHook` for the hook itself; leave hooks, `onTransition` and `tx` do not carry it. The callback runs in the entry's transaction once every entry hook of the state, the state's own and the lifecycle's, has run and the entry's effect runs are registered, on a transition and on `runtime.create()` alike. A callback that throws rolls the whole entry back. One that moves the record on through `tx` ends a stay that has begun, unlike a hook doing so, which ends it before it begins: the entered state's `onEnter` effects are still queued and run, but their continuations are dropped because the record has left the stay they served. Work can be queued only while the entry hooks run; queuing it later, from a callback or through a kept context, throws. It lets a second layer such as an approval conclude a stay that needs no decision once the business's own entry hooks have run.
- 71dbc34: Let a second layer of state run while a record waits in a state, such as the tasks of an approval stage or a conversation with an assistant. `runtime.transaction(work)` runs one transaction across every registered lifecycle: `tx.fire()` and `tx.create()` check what `fire()` and `create()` check, `tx.read()` reads through the transaction store, `tx.handle` writes rows of the caller's own, and `tx.afterCommit()` schedules a best-effort callback; events, effects and callbacks follow the commit in the order they were registered, a callback registered before a `tx.fire()` running before that transition's events, and none of them happen on a rollback, and each lifecycle call uses a savepoint, so a caught refusal undoes only that call. `onEnterState` and `onLeaveState` declare hooks that run in the transaction of every transition entering or leaving a state, `runtime.create()` included, a self-transition running both; they and `onTransition` receive the transaction as `tx`. A hook or `onTransition` that fires its own record onward through `tx`, or through a lifecycle call given its transaction handle, directly or through a call it made in turn, ends the transition that ran it: the hooks still to come do not run, the entered state's `onEnter` effects are not queued while the transition's own effects are, nothing announces the state it entered, and `fire()` or `create()` returns the record as the hook's transition left it. Only a transition of the same lifecycle on the same record counts, so a hook that advances the version itself, as a fence or an edit does, or fires another lifecycle sharing the record's version field, lets the transition carry on. A state definition may carry its own `onEnterState` and `onLeaveState`, which run before the lifecycle's for that state, so a module can provide a whole state for a business to list. A transition declared `manual: false` is fired only by server code: `fire()` refuses human actions marked with `manual: true` with `NOT_MANUAL`, `available()` leaves it out, `can()` refuses it with a `manual` blocker, `announce` skips it and `toMermaid()` marks it. The memory store keeps field-level rollback and explicit `within` transaction nesting, and adds `records()` to list a collection's rows.

  Mark human actions in the lifecycle and office-flow example routes so system-only transitions cannot be fired through those endpoints.

- 71dbc34: Add `@nocobase/lifecycle`, record lifecycles for applications: a business record keeps its state in one of its own fields, every change is a transition declared in source, and the effects a transition owes run after it commits

  `defineLifecycle()` declares states, transitions with `from`, `to`, `guard`, `validate`, `accept`, `route` and `set`, `onEnter` effects, and triggers that fire a transition on records idle in a state for longer than a parameter allows; it rejects an unknown state, a multi-target transition without a route, or a trigger waiting where its transition cannot start when the module loads. `defineEffect()` declares an effect with retries, a stable idempotency key per run, and `onSuccess`/`onFailure` transitions, fired with the effect's result or its error as input; an effect that throws an `EffectFailure` fails at once, unless it asks to be retried, and hands its `code` and `details` to `onFailure`, so the next transition branches on a code rather than on a message. `LifecycleRuntime.fire()` checks the state, writes the record, a transition log entry and the effect runs it owes in one transaction, guarded by a conditional update on the state and on a version every transition increments, so concurrent transitions of one record, self-transitions included, cannot both commit, and dispatches the effects after commit; an attempt `recover()` took back cannot record a result, an effect's outcome and the transition it continues with commit together, and a run interrupted on every attempt becomes `dead` rather than running forever; `runTriggers()` finds idle records by a query rather than a timer per record, and `recover()` hands over queued runs and takes back attempts whose process stopped. A guard refuses with a message or `{ code, message, kind }`, which `available()`, `can()` and the refusal from `fire()` report as blockers, each a `permission` refusal unless the guard marks it a `precondition` that nobody may get past until the record changes; `validate` may return a list of field problems, checked before the guards in `fire()` and in a `can()` given input, so a guard there reads only input that passed, while `available()`, `view()` and a `can()` without input ask the guards with `{}`, which a guard must answer as well; `can()` takes the input a button would send and answers its problems or blockers without throwing, for a transition whose answer depends on its input; `addGuard()` lets other code veto transitions without touching the definition; and `create()` starts a record in an initial state with a log entry and the state's `onEnter` effects, so a record's history starts at its creation, after checking the definition's `create`: `validate` over the values, then `guard` over the values, the state and the actor, refusing as a transition does, so who may create what is one rule for every route, import and script. `fire()` and `create()` take a `transaction` to join — the handle an `onTransition` receives, or the `@nocobase/db` connection of the caller's own transaction — nested in it as a savepoint, so a parent creates its children and a child moves its parent on in one commit, a refusal undoes only the nested call, and effects and listeners wait for the outermost commit and are dropped on rollback. `onTransition` writes related rows inside a transition's transaction, and `on()` tells listeners about `completed`, `entered` and `announce` events after commit. States and transitions carry titles, `final` and `meta`, `from` takes `'*'` or `{ except }`, the definition refuses unreachable states and states with no way out that are not final, and `toMermaid()` draws a description as a state diagram. Effects take a backoff factor, a cap, `shouldRetry` and `timeoutMs`; `fire()` takes a `requestId` that makes a repeated request a replay, refuses one already used for another transition on the record, or by another actor, with `REQUEST_REUSED` rather than replaying it, and refuses an empty one, or one starting with `$`, which the library keeps for its own log entries, with `INVALID_REQUEST_ID`; and `listEffectRuns()`, `retryRun()`, `cancelRun()` and `prune()` let an operator see, rerun, stop and clear effect runs; a continuation is logged under a request id naming its run and outcome, so a run continues its record at most once per outcome, and `retryRun()` refuses with `RUN_SETTLED` a run whose `onFailure` already moved the record on, or waits to, unless given `force`, the only settled runs it refuses, so a caller checks the record before retrying a dead or cancelled one. A continuation is nested in the transaction that records its effect's outcome, so a refusal, its own or one raised by a lifecycle call in its `onTransition`, rolls back the whole continuation and leaves the outcome recorded; a refusal saying its own record moved on leaves nothing to follow, while any other refusal, such as a parent a lifecycle call in its `onTransition` could not move yet, an old definition in a rolling deploy or a bug in `set`, keeps the continuation on the run as `continuation`, which `reclaim()` tries again once due, backing off from a minute to an hour, taking at most a configurable batch per sweep, trying a `CONFLICT` again soon without counting it, backing an error that is not a refusal, such as a database outage, off as a refusal without counting it toward giving up, so an outage never gives up on a continuation and a bug that throws an ordinary error is tried at most hourly and logged on its 1st, 2nd, 4th… try, and giving up after a configurable number of refused tries, ten by default or about four hours, by marking it `abandonedAt` and saying so once; a write that clears or rewrites a continuation is conditioned on the continuation it read, so two sweeps cannot both act on it; a continuation needs its lifecycle but not its effect, and a process that does not register the lifecycle puts it off rather than letting it hold the batch; `continueRun()` tries one at once, given up on or not, refusing a run whose lifecycle is unknown with `UNKNOWN_LIFECYCLE`, `listEffectRuns({ continuationPending: true })` lists the waiting ones and `listEffectRuns({ continuationAbandoned: true })` the ones given up on, which usually need a person to continue them once the parent they waited for is ready, and `prune()` keeps both, since such a run is the only record of an outcome its record never followed; neither runs the effect again, which only a `CONFLICT` or a failure that is not a refusal does; and the continuation of an `onEnter` effect follows only the stay its run was queued for, so once the lifecycle has logged another transition of the record, a self-transition included, since it enters the state again and queues its `onEnter` effects anew, it is dropped rather than moving the new round on, while an edit that only advances the version leaves it in place, and the continuation of an effect the transition itself declares is checked only against the state the record is in, as any transition is; its listeners and effects come before those of what its `onTransition` started; and an `EffectFailure` whose `details` are not JSON is recorded as an ordinary failure without them. An attempt whose outcome could not be recorded goes back in the queue after its backoff rather than staying claimed, `reclaim()` hands over again, without waiting for a restart, attempts whose lease expired and queued runs whose dispatch was lost, a retry counts its attempts on from the ones before so a late attempt cannot pass for a new one, and a trigger pages past the records its guard refuses so they cannot starve the ones behind them, passing over its own refusals quietly and logging one a lifecycle call inside the transition raised on the 1st, 2nd, 4th… sweep it recurs on for that record. `@nocobase/lifecycle/jobs` provides `createLifecycleJobs()`, the dispatcher that runs effects as `@nocobase/jobs` jobs, waits out backoffs, and sweeps triggers and expired attempts on a schedule. The library ships no HTTP routes, which belong to the plugin under its namespace and declared for the application's API document: `lifecycleErrorFields()` turns a refusal into the fields of the standard error body for an `ApiError`, with the blockers and problems in `metadata`, answering a guard refusal whose blockers are all preconditions with `FAILED_PRECONDITION` and any other with `PERMISSION_DENIED`, and, given `continuation: true`, answering a refusal `continueRun()` threw as a `FAILED_PRECONDITION` with its own code as the reason, a `RECORD_NOT_FOUND` or `UNKNOWN_LIFECYCLE` raised inside the continuation included, while a route answers a record or a run its URL names that does not exist with `404` before calling it, and `lifecycleDescriptionView()` builds what a page draws a lifecycle from. `@nocobase/lifecycle/react` provides `createLifecycleHook()`, configured once with a plugin's transport and base path so a page calls a single hook, built on `useLifecycle()` over any transport with `request()`, such as an application's API client; it calls the record routes the guide lists, reads `{ data }`, and rejects a refusal with the standard body's `reason`, blockers and problems. `createRepositoryLifecycleStore()` persists through `@nocobase/db` Repositories, and hands registered service factories the transaction's connection so a guard can read other collections inside the transition, since on SQLite a read elsewhere would wait for the only connection. The plugin that owns the lifecycles declares the log tables in its own migration: the transition log keeps the caller's nullable `requestId` and a not-null `requestKey`, the `requestId` or `$v:<version>` without one, under a unique index on `(lifecycle, recordId, requestKey)`, a plain index that behaves the same on every dialect, Oracle, Dameng and MSSQL included, and the effect runs keep a nullable `continuation`, a nullable `continuationDueAt` the sweep finds the due ones by, and a nullable `continuationAbandonedAt` an operations page finds the ones given up on by. A plugin declares `@nocobase/lifecycle` as a peer and the application provides it, because plugins share one runtime and recognise its errors by identity. `@nocobase/lifecycle/testing` runs a lifecycle on a memory store with a fake clock, in-process effects and simulated failures, so waits, retries and continuations are unit tests: its `InProcessDispatcher` holds a retry until the fake clock passes its backoff, and `runDue()` runs it, unless `retries: 'immediate'` asks for every retry at once, and the memory store's rollback undoes only the failed transaction's own writes, so a run a worker claimed meanwhile stays claimed.

  Add `@nocobase/app-plugin-lifecycle-example`, which runs two lifecycles on the application's database and jobs service behind pages shaped like the products they model: a help desk where customers file tickets, agents take them from a queue and reply, a ticket left waiting closes itself and a customer can reopen it, with the conversation read from the transition log and each email's delivery shown under its reply; and expense reports with itemized lines, routed by amount to automatic approval or to the manager and finance, which approvers approve, send back or reject with a reason, an idle manager is passed over for theirs, and payment runs as an effect that marks the report paid with its reference. One person can act as every role, and each record shows its transitions and effect runs, with buttons to retry, cancel or continue a run — continue rather than retry when a run's continuation waits, which the run also says it is waiting on, or that the sweep gave up on it — and a continuation refused again is answered `400 FAILED_PRECONDITION` with the refusal's code as the reason. Its routes live under `/api/lifecycleExample`, page their lists, change only the fields a `PATCH` sends and move the report's version on with every edit, so a submit decided on the report before an edit landed is refused with `409` rather than routed on the old amount, answer `{ data }`, refuse in the standard error body, a refusal the record's state causes with `400 FAILED_PRECONDITION` and one the person causes with `403`, and are declared in the API document. The examples template registers the plugin's server and client.

  Add `@nocobase/app-plugin-office-flows-example`, two office processes built from six lifecycles: a data usage request whose form asks follow-up questions by answer, passes three managers and reaches an acceptance that cannot return it once an extraction task exists nor finish while one is open, with extraction tasks created for each period and moved off weekends and the 2026 public holidays; and an incoming document approved by the office and distributed to departments, whose clerks countersign and may hand it to execution teams, executors or assisting departments, with each person reminded once per document and level and every distribution traced on the document. Its routes live under `/api/officeFlowsExample`, page their lists, take only the fields a state lets the persona edit and change only those a `PATCH` sends, answer `{ data }`, refuse in the standard error body, a refusal the record's state causes with `400 FAILED_PRECONDITION`, one the person causes with `403`, and a missing or unknown field the request names with a field violation, and are declared in the API document. The examples template registers the plugin's server and client.

### Patch Changes

- 71dbc34: Fence effect continuations against concurrent transitions so an outcome from an earlier stay cannot advance a newer stay of the same record.
- 71dbc34: Persist whether each effect run belongs to the entered state in the required boolean `stayBound` field. Preserve transition-owned continuations when a hook immediately moves the record onward, even when the same effect also appears in `onEnter`, and keep a run's binding stable across definition changes. Update both examples' unreleased migrations and the lifecycle example API schema.
- @nocobase/db@1.0.0-beta.18
  - @nocobase/jobs@0.1.0-beta.2

## 0.0.1

### Patch Changes

- Add record lifecycles: states kept on the record, transitions declared in source, effects dispatched after commit with retries, and condition triggers that advance idle records.
