# Test cases

An approval's test cases live in its `tests/` directory, next to `flow.json`. Each version carries its own tests. Editing cases on a version without submissions updates its revision. Importing only case changes creates no new version, and a test diagnostic never prevents using the version. Each case runs on a throwaway database with test people of its own, so it never touches the application's data and needs nobody real.

Quote the user's original request in your working notes. Give every explicit rule a case with a recognizable title, including equality at a threshold, denied actions, and each promised business effect. In Pro, when a browser is unavailable, use `approvals simulate <key> <no> --file <json>` online or `pnpm nocobase approvals simulate <key> <no> --file <json>` locally and `path` and `visible` cases to verify routing, assignees and field access. Report any custom page rendering that still needs a browser.

```
tests/
  fixtures/people.json        the test people and their roles
  fixtures/documents.json     named form values, reused by cases
  approve/small.test.json     one case per file; its id is approve/small
  limits.test.ts              test code: listed, run only locally (localOnly)
```

## Run the package and separate TypeScript tests

From the app root run `pnpm nocobase approvals test approvals/expense-claim --json`. Read each report in `result.approvals` (on failure, `error.details.approvals`). Only `passed` and `failed` count toward `executed`. Check `notRun` and each case's status and message even on exit 0. A browser case needs a separate browser suite. For a failure, inspect `failedStep`, `expected`, `actual`, `nodePath` and `conditions` alongside `flow.json`.

The default app Vitest projects only collect files under the app's own tests directory. To run trusted local TS and TSX tests in place, save this as `vitest.approvals.mjs` at the app root. Use the app's installed Vitest and jsdom. Use `// @vitest-environment node` at the top of a Node-only test.

```js
export default {
  test: {
    include: ['approvals/*/tests/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    passWithNoTests: false,
  },
};
```

```sh
pnpm exec vitest run --config vitest.approvals.mjs approvals/expense-claim/tests/start.test.tsx
pnpm exec vitest run --config vitest.approvals.mjs approvals/expense-claim/tests/limits.test.ts
```

After pushing or importing a candidate, select it in the designer and open **More actions → Test results → Run tests**. This runs the saved revision's isolated JSON cases. The report remains separate from local test output. Rerun after edits, including changes to tests or people. A filtered run cannot establish that the whole suite passed.

## people.json

```json
{
  "actors": {
    "alice": { "roles": ["staff"] },
    "mike": { "roles": ["manager"] },
    "fiona": { "roles": ["finance"] }
  },
  "defaultApplicant": "alice",
  "env": {
    "nodes": { "ceo": { "users": ["grace"] } },
    "start": { "users": ["alice"] }
  }
}
```

`actors` are aliases with the roles the flow names. `env` stands in for `env.json`: the people a step or the start names directly, by alias. `defaultApplicant` starts documents when a case or step names nobody.

The test people have no departments or other relations, so a step assigned by another plugin's condition, such as `department.leaders`, finds nobody and a case that submits the flow fails with `The fixture has no provider for this condition type`. Check such a flow with `approvals check` and try it in a running application.

## documents.json

```json
{
  "small": { "title": "Taxi", "amount": 320 },
  "large": { "title": "Booth", "amount": 8800 }
}
```

## A case

```json
{
  "title": "Exactly 5000 skips the general manager",
  "tags": ["smoke"],
  "steps": [
    { "action": "submit", "valuesFrom": "small", "values": { "amount": 5000 } },
    { "action": "approve", "as": "mike", "comment": "OK" },
    { "expect": "pendingExactly", "tasks": { "fin": ["fiona", "frank"] } }
  ]
}
```

Top level: `title` and `steps` are required; `tags`, `applicant` (an alias), `skip` (a reason; the case is `skipped`) and `runs: "browser"` are optional.

For extensions see [action steps and isolated simulations](actions.md).

**Actions** (`action`, by `as`, the applicant when left out): `submit` (starts and submits a document, or submits the draft `save` made), `save`, `resubmit`, `withdraw`, `cancel`, `terminate`, and on the actor's open task `approve`, `reject`, `complete`, `return` (`target`: `applicant` or a node key), `markRead`, and with Pro only `transfer`, `assign` (`userId`: an alias), `addSigners` (`userIds`) and `opine` (`agree`). `withdraw` leaves the document `returned`, to `resubmit` or `cancel`; `cancel` ends it `withdrawn`. `node` picks the task when the actor has several. `values` / `valuesFrom` give form values; on a task they are the fields that step may write. `view` with `saveAs` remembers the revision someone saw, and a later action with `opened` acts on it, to test a decision made on a stale page.

**Files**: an attachment field takes `{ "$file": "invoice.pdf" }` (optionally with `size`) in `values`: the runner records it as a file the actor uploaded and puts its reference in the document, so required attachments and who may change them can be tested without uploading anything.

**Expected failure**: add `"expectError": { "reason": "FIELD_NOT_WRITABLE", "field": "financeNote" }` to an action; the step passes only when the action fails with that reason (and field).

**Assertions** (`expect`):

| `expect`         | Checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `path`           | Without starting anything: `startable` (may `as` start it), `nodes` (the steps a document with these `values` takes, in order) and `assignees` (`{ "fin": ["fiona"] }` or `{ "fin": { "users": [...], "mode": "all" } }`).                                                                                                                                                                                                                                                 |
| `pendingExactly` | The open tasks right now, by node: `{ "tasks": { "fin": ["fiona", "frank"] } }`; `{}` means none. Copies are not tasks.                                                                                                                                                                                                                                                                                                                                                    |
| `document`       | `status`, `title`, `refKey`, `documentNo`, `data` (a subset of the values), `initialValues`, `revision`.                                                                                                                                                                                                                                                                                                                                                                   |
| `visible`        | Use `node` for a static permission column. After submission use `as` instead to open the participant’s detail with their combined access. Check `fields` (visible), `hidden`, `readonly` or `editable` lists.                                                                                                                                                                                                                                                              |
| `copies`         | Check the latest run's copy count for `actor`, optionally restricted to `node`. With `read`, every matching copy must have that state.                                                                                                                                                                                                                                                                                                                                     |
| `notices`        | Match recorded deliveries so far on this document by event `type`, optional recipient alias `to`, `channel`, and rendered `title` and `body`. Specify a channel to check its wording. Each item consumes a distinct delivery. Set `exact: true` to reject extra deliveries, for example when only in-app tasks and no copies should be sent. Empty `items` requires no deliveries. The isolated notifier supports in-app, email and web-push and sends nothing externally. |

For a flow that copies Grace and assigns Mike on submission, declare both aliases in the fixture and use these steps after submitting as Alice.

```json
[
  { "expect": "copies", "actor": "grace", "count": 1, "read": false },
  {
    "expect": "notices",
    "items": [{ "type": "todo", "to": "mike", "channel": "in-app" }]
  },
  {
    "expect": "visible",
    "as": "alice",
    "fields": ["amount"],
    "hidden": ["financeNote"]
  }
]
```

Inside `data` and other values, `{ "$any": true }`, `{ "$absent": true }`, `{ "$contains": "x" }`, `{ "$match": "^PO-" }`, `{ "$len": 2 }` and `{ "$approx": 0.1, "digits": 2 }` match by meaning. `{ "clock": "+2d" }` or `{ "clock": "2026-02-01T09:00:00Z" }` moves the case's clock.

## Statuses

| Status         | Meaning                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `passed`       | Every step did what it said.                                                                                                        |
| `failed`       | `failedStep` (from 1) did not: the report gives `expected`, `actual`, and for a path the branch `conditions` behind the difference. |
| `error`        | The case could not run: the approval does not import, or this deployment lacks SQLite.                                              |
| `skipped`      | `skip` was set, or the run stopped (cancelled, out of time, over 200 cases).                                                        |
| `needsBrowser` | A page case (`runs: "browser"`, `open`, `fill`): not run here.                                                                      |
| `localOnly`    | Test code, `*.test.ts(x)`: run it locally or in CI.                                                                                 |
| `unsupported`  | Uses a planned assertion such as `changes`; `missing` identifies the missing capability.                                            |

In Pro online sessions, save cases with the definition in one `versions edit`. Inspect `result.data.problems` and resolve errors. Run `approvals check <key> <no> --json` separately only for missing or truncated diagnostics or after personnel changes. Simulate each branch, then run `approvals test run <key> --version <no> --json`. Read `approvals test get <run-id> --json` for the final report. Follow a failed step back to its original requirement and fix the draft or a mistaken fixture, then rerun that case and the full candidate suite. Record failing, skipped, browser-only and unsupported cases with their actual status.
