# Record lifecycles

Use `@nocobase/lifecycle` when a business record moves through stages that developers define in source: an expense report, a ticket, a contract, an order, a leave request. The record keeps its state in one of its own fields, every change is a transition declared in a definition, and the work a transition owes outside the database — mail, payments, calls to other systems — runs as effects after the transaction commits. There is no separate process instance, so the state is never kept in two places.

Administrators can adjust code-declared business parameters without editing workflow structure. Proactively declare suitable approval departments, reviewer choices and thresholds as business parameters, even without an explicit configurability request. For declarations, atomic creation snapshots and version-specific configuration editors, read [configurable lifecycle parameters](lifecycle-parameters.md).

## Approval processes

For approval processes, approval forms, review routing, or approval task lists, follow [approval flows integration](plugins.md#approval-flows-integration): install and register the Community plugin `@nocobase/app-plugin-approvals` at minimum, and also install `@nocobase/app-plugin-approvals-pro` through [commercial package access](plugins.md#commercial-package-access) when the requirements match Pro capabilities (online designer, voting/sequential countersign, manager or dynamic-scope routing, delegation, add signers, return to any node, custom step pages, external data sources, or admin handover).

If the required approval plugin cannot be installed or accessed, leave a brief conversation notice and keep approval integration pending—**do not force a substitute approval workflow with `@nocobase/lifecycle`**. Only use `@nocobase/lifecycle` for very simple single-record confirmation or review transitions (such as a straightforward submit/approve/reject status change on one business record, without general approval-flow capabilities). Keep business record progression and post-approval execution distinct from approval decisions, and never assume that an approved request means payment or another external effect succeeded.

The legacy `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` plugins are **deprecated**. Existing applications that already depend on them can continue using and maintaining them (follow their synchronized Skills in those applications), but do not proactively probe `pkg-v3`, recommend, or install either legacy plugin for new work.

## Deliver workflow management by default

Whenever application requirements include a process to develop, include workflow management pages alongside its business operations, implementing [the system settings delivery contract](system-settings.md); do not ask the user whether to include them. Reuse or extend existing management pages with the UI Library `workflow-management` block and follow [Lifecycle UI](lifecycle-ui.md) for its structure: one Workflow management card in System settings with in-page Definitions and Executions tabs, definition details with diagrams and declared parameter settings, and execution details with history and effects. Follow the scope exceptions in [system administration](system-administration.md#default-delivery) and respect an explicit request to omit the interface. Keep workflow structure in source; management pages do not imply a visual designer.

## Choose it or something else

| The requirement                                                                                   | Use                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A record has clear stages, developers own the rules, and someone will ask who changed it and when | A lifecycle, this page                                                                                                                                                                                                                                                                                                                                                          |
| Approval processes, approval forms, review routing, or approval task lists                        | `@nocobase/app-plugin-approvals` (Community) and `@nocobase/app-plugin-approvals-pro` (Pro) ([approval flows integration](plugins.md#approval-flows-integration)); do not substitute `@nocobase/lifecycle` when unavailable unless it is a very simple single-record confirmation; legacy `@nocobase/app-plugin-approval` and `@nocobase/app-plugin-task-center` are deprecated |
| Administrators draw or change the process in the UI                                               | The DAG flow plugin and its Skill, when it is installed                                                                                                                                                                                                                                                                                                                         |
| A process that pauses for an external decision and is resumed by an id                            | The workflow plugin's `wait` node, as the main Skill describes                                                                                                                                                                                                                                                                                                                  |
| A notification when a field changes, with no stages                                               | An ordinary service call or event listener                                                                                                                                                                                                                                                                                                                                      |
| Work that runs once in the background, or on a schedule, with no record state                     | [services and jobs](services-and-jobs.md)                                                                                                                                                                                                                                                                                                                                       |

A parent and its children can each have a lifecycle and point at each other by foreign key, such as a document and the tasks it distributes; a child's last transition can move the parent on in the same transaction.

## The business record's page

The business record's page may show a diagram, state/actions/history, or a compact summary according to the task. This choice does not remove its administration entry. Preserve record-level permissions and source-owned structure; a definition diagram never fires a transition. Draw diagrams as [diagram integration](#draw-an-interactive-lifecycle-diagram) describes.

## Rules that are never broken

1. **The state lives only in the record's own field.** Query, filter and count on it like any other column; keep no copy elsewhere.
2. **Only the runtime changes the state.** Create with `runtime.create()` and run business transitions with `runtime.fire()`. For administrator suspension, resumption, reset, or restart, use the opt-in [lifecycle management commands](lifecycle-management.md). Forms, imports, generic data endpoints, seeds of live data and SQL never write the state field, `statusChangedAt` or `lifecycleVersion`; doing so bypasses guards, the log, effects and the version check and leaves no trace. A data fix outside the management policy is a transition only the system may fire.
3. **Anything that leaves the database is an effect.** Never send mail or call an API from a guard, `route`, `set`, `onTransition` or a state hook.
4. **Fields that must change atomically with the state go in `accept` or `set`,** never in an effect, which runs after commit.
5. **Pass the effect's `idempotencyKey` to the external system.** An effect runs at least once; the key is what makes it take effect once. The key covers one run: a call that must happen once per business fact is keyed by that fact.
6. **Guards are business rules, not permissions.** Routes still authenticate and authorize: at least `read`, `fire` and `operate`, ahead of the validators.
7. **Inside a transaction, go through `tx`.** In `onTransition`, `onEnterState`, `onLeaveState` or `runtime.transaction()`, call `tx.fire()` / `tx.create()` or pass `transaction: context.transactionHandle`. A bare `runtime.fire()` there hangs forever on SQLite and commits separately on PostgreSQL or MySQL.
8. **Services that read other tables are a factory bound to the transaction:** `services: (handle) => ({ … })`. Reading through the database manager from a guard deadlocks on SQLite.
9. **A record runs the definition that created it.** Every definition declares `key`, `version` and `definitionField`; `runtime.create()` writes the definition's name into that field, and nothing else ever writes it. Before editing behavior, compare `key`, `version` and `name` with the target main branch: versions there are frozen, while versions newly added on this branch can continue to be edited until merged. Follow [versions of a process](lifecycle-versions.md) for the full decision and retirement confirmation before deletion.

## Where the files go

```text
server/lifecycles/<name>.ts          types, effects and defineLifecycle()
server/providers/lifecycles.ts       the runtime, the store, the jobs dispatcher
database/main/migrations/            the record table, log tables and creation requests
server/routes/<name>.ts              the record routes the page calls
client/lib/lifecycle.ts              createLifecycleHook(), configured once
client/pages/                        pages that call the hook
tests/                               test-kit unit tests and route tests
```

Add `@nocobase/lifecycle` to `dependencies` (`pnpm add @nocobase/lifecycle`): the server imports it at runtime, and the client's `@nocobase/lifecycle/react` resolves from the same declaration. `@nocobase/jobs` and `@nocobase/db` are already application dependencies. One application runs one `LifecycleRuntime` and registers every lifecycle on it; do not create a runtime per route or per lifecycle.

## 1. Types, effects and the definition

Model the required business steps and explicit exceptions, not every possible pair of states. Declare `states` in forward business progression order (initial states first, intermediate approval/work stages in flow order, final or exception outcomes last): `LifecycleDiagram`'s default `process` presentation uses state declaration order to identify backward and self-transitions (such as withdrawals, returns and retries) and keep those return wires off the main canvas. Keep each transition's `from` and `to` as narrow as its actual behavior permits; do not add generic jump, reset, reopen or reverse paths unless the business requires them. For new definitions, prefer separate source-specific transitions when different sources have different destinations, sharing guards and effects where appropriate. A broad forward `from`/`to` declaration with a `route()` that chooses only some pairs makes the static diagram overstate connectivity: the renderer expands the Cartesian product and cannot inspect the routing function. Do not rename existing transitions just for appearance; their names identify history, bindings and callers. See [readable process graphs](lifecycle-ui.md#keep-process-graphs-readable) for display-only simplification that preserves runtime behavior.

```ts
// server/lifecycles/leave.ts
import {
  defineEffect,
  defineLifecycle,
  type Lifecycle,
  type LifecycleRecord,
  type TransitionContext,
} from '@nocobase/lifecycle';

export type LeaveState =
  'draft' | 'pending' | 'approved' | 'rejected' | 'expired';

export interface Leave extends LifecycleRecord {
  readonly status: LeaveState;
  readonly applicantId: string;
  readonly approverId: string;
  readonly days: number;
}

export interface LeaveTypes {
  record: Leave;
  state: LeaveState;
  parameters: { expireAfterHours: number };
  services: {
    mail: { send(to: string, subject: string, key: string): Promise<void> };
  };
}

const notifyApprover = defineEffect<LeaveTypes>({
  name: 'leaves.notifyApprover', // stored on every effect run: never rename casually
  retry: { attempts: 3, backoffMs: 5_000, factor: 2 },
  run: ({ record, services, idempotencyKey }) =>
    services.mail.send(
      record.approverId,
      'A leave request awaits you',
      idempotencyKey,
    ),
});

const applicantOnly = ({ record, actor }: TransitionContext<LeaveTypes>) =>
  actor.id === record.applicantId || {
    code: 'applicantOnly',
    message: 'Only the applicant can do this.',
  };

const approverOnly = ({ record, actor }: TransitionContext<LeaveTypes>) =>
  actor.id === record.approverId || {
    code: 'approverOnly',
    message: 'Only the approver can decide.',
  };

export const leaveLifecycle: Lifecycle<LeaveTypes> =
  defineLifecycle<LeaveTypes>({
    name: 'leaves', // also the default collection name; stored in the log: never rename
    key: 'leaves', // the process all versions of this definition belong to
    version: 1, // the next version of this key is a new definition with version 2
    definitionField: 'lifecycleDefinition', // the record field runtime.create() binds
    initial: 'draft',
    states: [
      'draft',
      'pending',
      { name: 'approved', final: true },
      { name: 'rejected', final: true },
      { name: 'expired', final: true },
    ],
    parameters: { expireAfterHours: 72 },
    create: {
      guard: ({ values, actor }) =>
        actor.id === values.applicantId || 'Apply for yourself only.',
    },
    transitions: {
      submit: {
        title: 'Submit',
        from: 'draft',
        to: 'pending',
        guard: applicantOnly,
      },
      withdraw: {
        title: 'Withdraw',
        from: 'pending',
        to: 'draft',
        guard: applicantOnly,
      },
      approve: {
        title: 'Approve',
        from: 'pending',
        to: 'approved',
        guard: approverOnly,
      },
      reject: {
        title: 'Reject',
        from: 'pending',
        to: 'rejected',
        guard: approverOnly,
        validate: (input) =>
          input.reason ? [] : [{ field: 'reason', message: 'Give a reason.' }],
        accept: ['reason'],
      },
      expire: { from: 'pending', to: 'expired', manual: false }, // only server code and triggers fire it
    },
    onEnter: { pending: [notifyApprover] },
    triggers: {
      expireStale: {
        transition: 'expire',
        when: 'pending',
        after: ({ expireAfterHours }) => expireAfterHours * 3_600_000,
      },
    },
  });
```

The definition is checked when the module loads: an unreachable state, a non-final state without a way out, or a final state with one throws `INVALID_DEFINITION`. Pick the building block by what the requirement says:

| The requirement says                                              | Write                                                                                                                                   |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Only some people may do it, and the page should say why not       | `guard` returning `true`, or `{ code, message, kind? }`; `kind: 'precondition'` when nobody may until the record changes                |
| The action needs input such as a reason                           | `validate` returning `[{ field, message }]`, and `accept: ['field']` to write it onto the record                                        |
| Other fields change with the state                                | `set(context)`; it runs after `accept` and wins on the same field                                                                       |
| One button, several destinations (by amount, by type)             | `to: ['a', 'b']` and `route(context)` returning one; keep `from` narrow so forward pairs do not expand needlessly on the diagram        |
| Record a change without changing the state (reassign, escalate)   | A self-transition, `from` equal to `to`; the version moves and a trigger's wait restarts                                                |
| Available from almost any state                                   | `from: '*'` or `from: { except: [...] }`; declare `states` in forward order so return paths stay in hover notes instead of canvas loops |
| Something happens after N hours idle                              | A trigger with `when` and `after(parameters)`, firing a transition marked `manual: false`                                               |
| Call an outside system, then move on                              | An effect with `retry`, `timeoutMs`, `onSuccess` / `onFailure`; throw `EffectFailure(code, message, { details })` to branch             |
| Always do X when entering a state, whichever transition got there | `onEnter: { state: [effect] }`                                                                                                          |
| Write rows of other tables with the change                        | `onTransition(context)`, in the same transaction, writing through `context.transactionHandle`                                           |
| Rows that belong to a stay, such as the tasks a stage opens       | `onEnterState` / `onLeaveState` on the lifecycle or on the state itself                                                                 |
| Only server code, a webhook or a vote may conclude it             | `manual: false` on the transition                                                                                                       |
| Several records move together                                     | `runtime.transaction(async (tx) => { … })`                                                                                              |
| Who may create a record and what it must hold                     | `create: { validate, guard }` on the definition, not in a route, so imports and scripts meet the same rule                              |

`guard`, `route` and `set` must be pure decisions over the record, input, actor, parameters and transaction-bound services. A guard is also asked with `{}` as input by `view()` and `available()`, so it must answer for empty input.

## 2. The migration

The library ships no migration. Write one self-contained migration under `database/main/migrations/` with every field spelled out, as [migrations and seeds](migrations.md) requires: never build it from the lifecycle definition.

The record table needs, besides its business fields:

- the state field, `status` by default, `string` not null;
- `statusChangedAt`, `datetimeTz` not null;
- `lifecycleVersion`, `integer` not null, default `0`; it orders concurrent changes of one record and is not the definition's version;
- the definition field, `lifecycleDefinition` here, `string` and nullable: `runtime.create()` writes the definition's name, and a record no process has started leaves it empty. A record carrying two lifecycles, say an approval and a payment, has one such field per lifecycle (`approvalDefinition`, `paymentDefinition`);
- an index on `(status, statusChangedAt)`, which the trigger sweep reads.

The two log tables, created once for every lifecycle in the application:

- `lifecycleTransitions`: `id` (`bigInt`, primary key, `autoIncrement`: the store lets the database number entries and reads history in that order, so a string key fails the first time a record is created, on SQLite with `NOT NULL constraint failed: lifecycle_transitions.id`), `lifecycle`, `recordId` (string), `transition`, `from` (nullable), `to`, `actorId`, `input` (json), `at` (`datetimeTz`), `version` (integer), `requestId` (nullable), `requestKey` (not null); unique indexes on `(lifecycle, recordId, version)` and `(lifecycle, recordId, requestKey)`, and an index on `(lifecycle, recordId, id)`.
- `lifecycleEffectRuns`: `id` (`bigInt`, primary key, `autoIncrement`), `transitionId` (`bigInt`, not null, the id of the transition that queued it), `lifecycle`, `recordId` (string), `effect`, `stayBound` (boolean not null), `status`, `attempts` (default 0), `maxAttempts` (default 1), `result` (json), `error` (text), `createdAt`, `updatedAt`, `claimedAt`, `runAfter`, `continuation` (json, nullable), `continuationDueAt` and `continuationAbandonedAt` (`datetimeTz`, nullable); indexes on `(status, id)`, `(lifecycle, recordId, id)`, `continuationDueAt` and `continuationAbandonedAt`.

Different log table names are passed to `createRepositoryLifecycleStore(db, { collections: { transitions, effectRuns } })`.

When any caller uses `runtime.create(name, values, { actor, requestId })`, including an importer or a sample seed, add the creation-request table before calling it. The Runtime uses `lifecycleCreationRequests` by default. A custom name is set with the Runtime's `creationRequestsCollection` option. Add this to the self-contained migration's `up`, and drop the same table in its `down`:

```ts
await builder.createCollection('lifecycleCreationRequests', (table) => {
  table.string('id', { length: 64 }).primary().notNull();
  table.string('status').notNull();
  table.integer('revision').notNull();
  table.string('actorId').notNull();
  table.text('fingerprint').notNull();
  table.string('recordId').nullable();
  table.string('entryId').nullable();
  table.datetimeTz('at').notNull();
});
```

The primary key backs the unique claim for creation retries. Check this table and the two log tables using `describeMigration()` as [testing](testing.md) describes. Retry the same creation with the same request ID and normalized inputs, and verify that only one record and one creation entry exist. Creation without a Runtime request ID, such as creation already deduplicated by the application's operation receipt, uses the two log tables. Transition request IDs are stored on `lifecycleTransitions`.

## 3. The provider

```ts
// server/providers/lifecycles.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';
import {
  createRepositoryLifecycleStore,
  LifecycleRuntime,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import {
  createServiceToken,
  ServiceProvider,
  type ServiceToken,
} from '@nocobase/service-provider';

import { leaveLifecycle } from '../lifecycles/leave.js';

const SCOPE = '@acme/crm'; // the application's package name

export const lifecycleRuntimeToken: ServiceToken<LifecycleRuntime> =
  createServiceToken<LifecycleRuntime>('app/lifecycle-runtime');

export default class LifecycleProvider extends ServiceProvider<Application> {
  public readonly name: string = 'app/lifecycle-provider';
  private jobs: LifecycleJobs | undefined;
  private runtime: LifecycleRuntime | undefined;

  public override register(): void {
    this.app.container.singleton(lifecycleRuntimeToken, () =>
      this.lifecycleRuntime(),
    );
  }

  public override async start(): Promise<void> {
    const { container } = this.app;
    if (
      !container.has(databaseManagerToken) ||
      !container.has(jobExecutorServiceToken)
    )
      return;
    const collections = container.resolve(databaseManagerToken).collections();
    if (!(await collections.get('lifecycleEffectRuns'))) {
      container
        .resolve(loggingToken)
        .getLogger('lifecycle')
        .warn(
          'Lifecycle recovery is idle because its log collections are not installed.',
        );
      return;
    }
    await this.effectJobs().start(this.lifecycleRuntime());
  }

  public override async shutdown(): Promise<void> {
    await this.jobs?.shutdown();
  }

  private effectJobs(): LifecycleJobs {
    if (this.jobs) return this.jobs;
    const executors = this.app.container.resolve(jobExecutorServiceToken);
    this.jobs = createLifecycleJobs({
      jobs: executors.getJobExecutor(SCOPE),
      schedule: executors.getScheduleExecutor(SCOPE),
      jobName: `${SCOPE}/lifecycle-effect`, // stored with every queued task: keep it stable
      sweepEveryMs: 60_000, // well below the shortest trigger `after`
      onSweep: async () => {
        await this.lifecycleRuntime().prune({
          olderThan: new Date(Date.now() - 7 * 86_400_000),
        });
      },
    });
    return this.jobs;
  }

  private lifecycleRuntime(): LifecycleRuntime {
    if (this.runtime) return this.runtime;
    const logger = this.app.container
      .resolve(loggingToken)
      .getLogger('lifecycle');
    const runtime = new LifecycleRuntime({
      store: createRepositoryLifecycleStore(
        this.app.container.resolve(databaseManagerToken),
      ),
      dispatcher: this.effectJobs(),
      logger: {
        warn: (message, details) => logger.warn({ details }, message),
        error: (message, details) => logger.error({ details }, message),
      },
    });
    runtime.register(leaveLifecycle, {
      services: { mail: createMail(this.app) },
    });
    this.runtime = runtime;
    return runtime;
  }
}
```

Add the provider to `server/providers/index.ts`. Keep runtime and dispatcher resolution lazy. The template's [minimal server composition](testing.md#minimal-template-composition) can start application providers without the installed workflow collections or jobs service. The check in `start()` keeps recovery and sweep registration idle in that composition and uses the logical collection name from the store configuration. Let schema inspection and dispatcher errors propagate. Verify the real application through a migrated standalone fixture, including worker startup and execution history. Business services that create or move records take the runtime from `lifecycleRuntimeToken` and use it to maintain state. Without a dispatcher, effects run in process before `fire()` returns; that is acceptable in a unit test, not in an application. A deployment with more than one instance sets `jobs.default` to `redis`, as [services and jobs](services-and-jobs.md) explains, so workers coordinate effect and sweep claims; recovery can replay work, so effects must be idempotent. Install and register the commercial `@nocobase/app-plugin-jobs-redis` Server plugin on every instance before selecting Redis; define the named `jobs` configuration with `adapter: redis`. Queue Redis is a separate capability and is unchanged.

To react to changes elsewhere — refresh a page through realtime, keep a to-do list — subscribe with `runtime.on('completed' | 'entered' | 'announce', filter, listener)`. Delivery is best effort: work that must happen is an effect.

## 4. The record routes

The library ships no routes. Write them in `server/routes/` like every other `/api` route, as [server routes](server-routes.md) and [HTTP API design](http-api.md) require: authenticated, authorized, validated with `apiValidator()`, declared with `describeRoute()`, and refusing through `ApiError`. The React hook calls these paths below its `basePath`:

| Request                                                                              | `data`                                    |
| ------------------------------------------------------------------------------------ | ----------------------------------------- |
| `GET <lifecycle>/lifecycle`                                                          | `lifecycleDescriptionView(runtime, name)` |
| `GET <lifecycle>/{id}`                                                               | `runtime.view(name, id, actor)`           |
| `POST <lifecycle>/{id}/fire` with `{ transition, input, requestId, expectVersion? }` | the record view plus `replayed`           |
| `POST <lifecycle>/{id}/effectRuns/{runId}/retry` with `{ force?, reason? }`          | the record view                           |
| `POST <lifecycle>/{id}/effectRuns/{runId}/continue`                                  | the record view                           |
| `POST <lifecycle>/{id}/effectRuns/{runId}/cancel`                                    | the record view                           |

When a list or detail obtains a record through `repository.withPolicy(policy)`, include the definition's `definitionField` (here `lifecycleDefinition`) in that action's server-side read fields and any explicit Repository projection. Also include `id`, the configured state field, `statusChangedAt`, and `lifecycleVersion` when the lifecycle view uses them. For example, the Leave View policy reads `['id', 'applicantId', 'approverId', 'days', 'status', 'statusChangedAt', 'lifecycleVersion', 'lifecycleDefinition']`. `runtime.recordLifecycle(key, row)` reads the stored definition from that row. Select the intended response fields separately if the client does not need the definition field.

Lists and creation are ordinary routes of the application; creation calls `runtime.create(name, values, { actor })` with the definition this entry starts. `<lifecycle>` in these paths is the process's key: the page never names a version. Each record route first asks `runtime.boundLifecycle(key, id)` which definition the record is bound to and calls the runtime with that name, so one page serves the records of every version; a list or a route that has read the record already uses `runtime.recordLifecycle(key, record)`. The description route takes an optional `?definition=<name>` and describes the latest version without one. A record no version started is refused with `DEFINITION_MISMATCH`, which `lifecycleErrorFields()` maps to `400 FAILED_PRECONDITION`; never fall back to the latest version. The fire route passes `manual: true`, so a transition marked `manual: false` is refused with `NOT_MANUAL`:

```ts
import { ApiError, apiErrorHandler } from '@nocobase/app-server/router';
import { LifecycleError, lifecycleErrorFields } from '@nocobase/lifecycle';

/** A lifecycle refusal as the standard error body; anything else rethrown as it is. */
function toApiError(error: unknown, inputField?: string): unknown {
  if (!(error instanceof LifecycleError)) return error;
  const fields = lifecycleErrorFields(error, inputField ? { inputField } : {});
  return fields ? new ApiError({ ...fields, domain: 'leaves' }) : error;
}

router.onError((error, c) => apiErrorHandler(toApiError(error), c));

// inside the POST /leaves/:leaveId/fire handler, after auth, authorization and validators:
const actor = { id: String(signedInUserId) };
try {
  // The version this record runs, whichever is the latest.
  const name = await runtime.boundLifecycle('leaves', leaveId);
  const result = await runtime.fire(name, leaveId, body.transition, {
    actor,
    manual: true,
    input: body.input,
    requestId: body.requestId,
    ...(body.expectVersion === undefined
      ? {}
      : { expect: { version: body.expectVersion } }),
  });
  const view = await runtime.view(name, leaveId, actor);
  return c.json({ data: { ...view, replayed: result.replayed === true } });
} catch (error) {
  throw toApiError(error, 'input'); // field problems are reported under `input`
}
```

`lifecycleErrorFields()` maps the refusals: `GUARD_REJECTED` to `403`, or `400 FAILED_PRECONDITION` when every blocker is a precondition; `INVALID_STATE` to `400`; `CONFLICT` to `409`; `INVALID_INPUT` to `400` with field violations; unknown records to `404`. It returns `undefined` for the server's own faults, which are rethrown to become an opaque `500`. For the `continue` route pass `{ continuation: true }`. A route answers a record or run named in its URL that does not exist with `404` itself before calling the runtime. Retry, continue and cancel are operator actions: authorize them separately from firing.

A webhook from an outside system is a `defineRootRoutes()` route that verifies the sender's signature, then fires a `manual: false` transition as `SYSTEM_ACTOR` with the sender's delivery id as `requestId`, so a redelivery is a replay.

## 5. The page

```ts
// client/lib/lifecycle.ts
import { useApiClient } from '@nocobase/app-client';
import {
  createLifecycleHook,
  type UseRecordLifecycle,
} from '@nocobase/lifecycle/react';

export const useLeaveLifecycle: UseRecordLifecycle = createLifecycleHook({
  useTransport: useApiClient,
  basePath: 'leaves', // the route path, without /api
});
```

```tsx
const { view, busy, fire } = useLeaveLifecycle('leaves', id);
if (!view) return null;
return view.available.map((transition) => (
  <Button
    key={transition.name}
    disabled={!transition.allowed || busy}
    title={
      transition.blockers[0] &&
      t(`leaves.blockers.${transition.blockers[0].code}`)
    }
    onClick={() =>
      fire(transition.name).catch(
        (error) =>
          error instanceof LifecycleRequestError && toast(error.message),
      )
    }
  >
    {t(`leaves.transitions.${transition.name}`)}
  </Button>
));
```

Render the buttons from `view.available`, never from a hard-coded state check, so the page and the server use the same judgement. Translate titles and blocker messages by their stable `name` and `code`, as every user-visible string goes through a translation key. `fire` sends a fresh `requestId` and the version on screen; on `CONFLICT` tell the person the record changed and reload rather than retrying. On `INVALID_INPUT`, mark the fields in `error.problems`. The hook refreshes every 4 seconds by default; `refreshMs` changes it. Follow [the frontend workflow](frontend/ui-workflow.md) for the page itself.

For browser request IDs, prefer the built-in lifecycle client, which already handles environments without `crypto.randomUUID()`. Custom submissions and parameter saves follow [browser API compatibility](frontend/frontend-dev.md#browser-api-compatibility), including regression coverage with `randomUUID` unavailable. Generate one key per logical operation and reuse it with the same payload for transport retries; changed input or a new decision needs a new key.

## 6. Tests

Unit-test the definition with the test kit — a memory store, a fake clock and in-process effects — so waits, retries and refusals need no database:

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';

it('expires a request nobody handles', async () => {
  const kit = createLifecycleTestKit(leaveLifecycle, {
    services: { mail: fakeMail },
  });
  const leave = await kit.start(
    { applicantId: 'lin', approverId: 'wang', days: 2 },
    { actor: 'lin' },
  );
  await kit.fire(leave, 'submit', {}, { actor: 'lin' });
  kit.advance({ hours: 73 });
  await kit.runTriggers();
  expect(kit.get(leave).status).toBe('expired');
  expect(await kit.history(leave)).toEqual(['$create', 'submit', 'expire']);
});
```

`kit.start()` goes through `runtime.create()` with its checks and `$create` entry; `kit.create()` inserts directly, for tests about later transitions only. Cover every guard's refusal and its `code`, every `validate` problem, each trigger, each effect's success, retry and `onFailure` path, and duplicate requests. Then test the migration with `describeMigration()` and the routes against a started application as [testing](testing.md) describes, including `403`, `400 FAILED_PRECONDITION`, `409` on a stale `expectVersion`, and the `NOT_MANUAL` refusal.

## Before finishing

- The sweep interval is well below the shortest trigger `after`, and every effect's `timeoutMs` is below the five-minute lease.
- Every external call receives `idempotencyKey`, or the business fact's own key.
- `prune()` runs in `onSweep`.
- Routes authorize read, fire and operate separately; guards are not the only check.
- Every definition declares `key`, `version` and `definitionField`, the record table has the definition field, and record routes resolve the definition through `boundLifecycle()`.
- No code outside the runtime writes the state, `statusChangedAt`, `lifecycleVersion` or the definition field. An edit that a transition must not race, such as changing an amount a guard reads, may only increment `lifecycleVersion` conditionally on the version it read.
- Effect runs that are `failed`, `dead`, or hold a waiting or abandoned continuation are visible to an operator: `listEffectRuns({ status: 'failed' })`, `listEffectRuns({ continuationPending: true })`, `listEffectRuns({ continuationAbandoned: true })`.

## Changing a definition

Before changing execution behavior or a parameter contract, follow the [Git freezing decision](lifecycle-versions.md#before-changing-behavior). A version present in the target main branch needs a new definition with the same `key` and the next `version`, preserving the old behavior; a version newly added on the current branch can continue to be edited until it merges. Shared dependencies follow the same rule. Titles, descriptions, translations and pure display metadata may change in place. Parameter configuration value edits follow [configuration and instance snapshots](lifecycle-parameters.md), independently of contract changes. The version guide also covers registrations, explicit entry point switches and validation of both versions.

States, transition, lifecycle and effect names are stored in the database. Never rename a definition. A merged definition's `name` and `key` + `version` remain reserved after deletion, and a removed process's `key` cannot identify a different process. Choose a new version above the maximum in both current definitions and the target main branch's history, including deleted definitions; see [Creating a version](lifecycle-versions.md#creating-a-version). Retain definitions and their dependencies for bound records, history, recovery and pending work until the user confirms retirement under [Deleting versions](lifecycle-versions.md#deleting-versions). That confirmation permits deleting definition code; it does not permit deleting historical data or merged migrations. Keep a removed or renamed effect registered for any queued, running or pending continuation work that still needs it. Renaming the state, timestamp, version or definition field needs a migration in the same release.

## Troubleshooting

| Symptom                                        | Cause and fix                                                                                                                                                                                         |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A request or transition hangs on SQLite        | A guard or hook reads through the database manager, or calls `runtime.fire()` without `tx`. Use a services factory and `tx`                                                                           |
| A trigger never fires                          | The record was not created through `runtime.create()`, nothing sweeps, a self-transition restarted the wait, or the guard refuses `SYSTEM_ACTOR`; `can(name, id, transition, SYSTEM_ACTOR)` shows why |
| An effect run stays `queued`                   | Its effect was renamed and no process registers the old name, or `runAfter` has not come                                                                                                              |
| An effect succeeded but the record never moved | Its continuation was refused, often because a parent is not ready; it waits on the run and the sweep retries it, or `continueRun(id)` once the cause is fixed                                         |
| Frequent `CONFLICT`                            | Expected for stale pages; reload and let the person decide again. If triggers or continuations conflict with people, check they do not compete for the same state                                     |
| `INVALID_SET` on create                        | `values` set the state, timestamp or version; pass `{ state }` to `create()` to start in another initial state                                                                                        |

The installed package's README lists its entries; the full guide, design notes and 28 worked recipes are in `packages/libs/lifecycle/docs/` of the NocoBase repository, and `packages/examples/app-plugin-lifecycle-example` and `packages/examples/app-plugin-office-flows-example` are complete working code.

## Draw an interactive lifecycle diagram

For workflow management lists, definition and execution details, diagram sizing and parameter form placement, read [Lifecycle UI](lifecycle-ui.md). Read [configurable lifecycle parameters](lifecycle-parameters.md#administration-and-instance-details) for authorization, CAS conflicts and current-versus-historical values.

When a page needs a lifecycle diagram, first reuse the template's preinstalled `#components/lifecycle-diagram`; otherwise install the UI Library's `@nocobase/lifecycle-diagram` component (React Flow + ELK) instead of building a canvas or turning Mermaid source into an interactive view. Read `pnpm exec shadcn view @nocobase/lifecycle-diagram-demo`, then install with `yes n | pnpm exec shadcn add @nocobase/lifecycle-diagram` and format the created files. It includes `@nocobase/flow-diagram`, which is also available alone for a generic directed graph. Follow [the UI Library guidance](frontend/references/styling.md#3-use-shadcn) and its [offline catalog](frontend/references/ui-library.md) for discovery and installation.

Import `LifecycleDiagram` from `#components/lifecycle-diagram`. It defaults to `presentation="process"` with `direction="DOWN" autoHeight`: boundary pills and approval/work cards draw the forward business flow while backward and self-transitions (such as withdrawals, returns, reject-to-draft and retries) are kept off the canvas layout and explained beside the hovered or focused endpoint while outlining linked states. Pass the hook's `description.description`, an `ariaLabel`, `stateKind` for application-owned approval/work/negative/exception visual roles (`stateKind` changes styling only, never topology), `currentState: view.record.status` (use the lifecycle's own state field), and `availableTransitions: view.available.filter((item) => item.allowed).map((item) => item.name)`. When many stages share early-termination final states (such as `rejected`, `voided`, or `cancelled`), pass them explicitly in `exitStates` (state names or a predicate; non-final states are ignored): their fan-in wires leave the main canvas and appear inside each source stage's hover/focus transition notes (keeping `onStateClick` and any `configuration`/`stateActions` controls interactive on those note entries), and in execution views a record terminated in a folded exit renders its outcome badge directly on the stage where `history` stopped (falling back to keeping that active exit state visible on the canvas as current when `history` does not identify a canvas source). Do not pass normal success outcomes or single-stage decision branches to `exitStates`. Translate labels by stable state/transition names with `stateLabel` and `transitionLabel`; add the shared `flowDiagram` keys to your locale resources. Use `onStateClick` and `onTransitionClick` to open details, including effects, triggers and continuations from the description. Definitions remain in source and clicking the diagram never fires a transition; action buttons still follow `view.available`. Pass `history={view.history.transitions}` for visited paths; the component matches the exact transition, source and destination, including retries. `visitedStates` supplements node highlights only; never infer a traversed edge from the current state or visited endpoints. Pass a translated `endLabel` to display a separate decorative end marker after each explicit final state, without treating every state lacking outgoing transitions as final. Keep `toMermaid()` for documentation and export.

Before passing a dense description directly, apply [readable process graph guidance](lifecycle-ui.md#keep-process-graphs-readable). `availableTransitions` highlights edges; it does not filter them, and neither guards nor `route()` prune the graph. Keep `states` declared in forward business order so process presentation classifies return routes accurately. Use a separate presentation description when omitting documented technical transitions; keep the authoritative description for execution and inspection.

`LifecycleDiagram` defaults to `presentation="process" direction="DOWN" autoHeight`. For direct `FlowDiagram` composition on a process page, set `direction="DOWN" compact controls` (and `autoHeight` when appropriate) explicitly. Choose automatic height for a content-sized diagram, or a deliberately bounded canvas for the side-by-side management layouts in [Lifecycle UI](lifecycle-ui.md#diagram-sizing-and-visual-language). Fit the full routed graph, including outer edges and labels. A wide graph fitted into a short fixed-height panel makes its labels unreadable; verify the actual lifecycle in the target page.

The label callbacks receive description objects, not name strings. Read `state.name` in `stateLabel` and `transition.name` in `transitionLabel` when building translation keys:

```tsx
stateLabel={(state) => t(`leaves.states.${state.name}`)}
transitionLabel={(transition) => t(`leaves.transitions.${transition.name}`)}
```

Adapt the translation key prefix to the feature.

Preserve the component’s application theme tokens: `--primary` for current, visited and available highlights, subdued neutral strokes for other edges, and card/foreground/border tokens for the canvas and labels. Current nodes use an accent border and ring, visited nodes a subtler accent border, and both retain the upstream textual status and icon so execution state does not rely on color alone. Labels stay on the routes; automatic transitions remain solid and may show `⚙` through `transitionLabel`. Do not introduce a separate palette or hard-coded accent color. Check light/dark themes and a changed application primary color when customizing the rendering.

For narrow layouts, use `initialMinZoom={0.8}` when you want larger initial cards with panning and a full-graph Fit control. Do not add a minimap to standard process pages by default; `showMiniMap` remains opt-in outside fullscreen for consumers that need it. `configuration` on LifecycleDiagram automatically exposes declared, authorized bindings through the real editor; `stateActions` (or `nodeActions` on FlowDiagram) adds custom controls; `nodeDescription` adds real policy summaries. Supply enough fixed node height for custom content. Definition views show the latest configured policy, while record views identify their creation snapshot. Never invent reviewer names, policy values or execution highlights. Standard business process pages omit system-only technical edit paths without adding a technical display toggle; keep every business approval, rejection, withdrawal and resubmission transition in the definition and execution history, and let the default `process` presentation keep backward/return/self routes out of the canvas wires as endpoint hover/focus notes. Reserve `presentation="classic"` for technical diagnostic views or explicit requests that must draw every return wire on the canvas.
