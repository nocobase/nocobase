# Custom approval actions

## Configure a candidate

In the Pro remote CLI, read `approvals options --json` and look up `actionExtensions`. Each entry supplies a namespaced key, localized labels and the supported node types. Choose an `approve` or `handle` node listed in `nodes`. Preserve its other actions and set the named entry in `actions.extensions` to true. Omitting it or setting it to false disables it. The designer shows the same switches in **Flow design → Settings → What they can do**. A live document keeps the version it started on.

```json
{ "actions": { "extensions": { "example.consult": true } } }
```

The example package enables this switch on the finance step of Expense claim. A pending main assignee can ask a previous reviewer or copied participant in the current round. The recipient can reply once per question while the same task is pending. The question, the reply and their authors are public to readers of the document. Neither action grants access, counts a vote, changes assignment or delays approval. The reply shares the question's switch.

Check file structure offline in a repository. Online, inspect the Pro save diagnostics for registration and node compatibility. If a requested operation is missing, ask the application developer to install it. Never invent a key, add an API route in a candidate, impersonate a participant or execute a real decision to test a switch.

## Test with fixtures

Use an `executeAction` step with the fixture alias in `as`. Set `node` to pick that person's pending task, or omit it for document actions. Input fields can resolve a fixture user via `$user` and an earlier step's saved activity ID via `$event`. A repeated `requestId` tests replay. Use `"expect": "precheck", "event": "extension"` with the same fields and `"result": { "ok": true }` for a rollback.

In Pro, for `approvals simulate expense-claim 1 --file simulation.json --json`, replace the applicant ID with a real user for the path preview. Optional `actionSteps` run separately on a disposable database. The runner first submits the supplied values as the default applicant in `tests/fixtures/people.json`, then runs the steps against those fixture roles and simulated notifications. Read `execution.cases` and `execution.problems`. Omitting the steps only previews the path.

```json
{
  "applicant": "123",
  "values": {
    "title": "Office supplies",
    "amount": 100,
    "expenseType": "办公"
  },
  "actionSteps": [
    { "action": "approve", "as": "mike" },
    {
      "action": "executeAction",
      "as": "fiona",
      "node": "fin",
      "key": "example.consult",
      "input": {
        "recipient": { "$user": "mike" },
        "comment": "Delivery included?"
      },
      "saveAs": "question"
    },
    {
      "action": "executeAction",
      "as": "mike",
      "key": "example.reply",
      "input": { "replyTo": { "$event": "question" }, "comment": "Yes" }
    },
    {
      "expect": "notices",
      "items": [{ "type": "example.reply", "to": "fiona" }]
    }
  ]
}
```

## Application integration

Register trusted code in a server provider and the matching button during client plugin initialization. Both functions return a cleanup callback. No page or API override is needed.

```ts
import { registerApprovalAction } from '@nocobase/app-plugin-approvals/server';
import { z } from 'zod';

registerApprovalAction(app, {
  key: 'team.note',
  label: { 'en-US': 'Review note', 'zh-CN': '复核备注' },
  target: 'task',
  nodes: ['approve'],
  roles: ['assignee'],
  statuses: ['running'],
  bumpRevision: false,
  schema: z.strictObject({ comment: z.string().trim().min(1).max(4000) }),
  execute: (_context, { comment }) => ({ data: { comment } }),
});
```

```ts
import { registerApprovalActionButton } from '@nocobase/app-plugin-approvals/client';

registerApprovalActionButton({
  key: 'team.note',
  label: { 'en-US': 'Review note', 'zh-CN': '复核备注' },
  position: 'task',
});
```

Positions are `task`, `taskMore` and `header`. A custom `form` receives the visible document, the available action, the input value and an `onChange` callback. The default form sends `comment`. Use `activity` for custom timeline details. Register a document action with `switchKey` to share an existing switch. Roles are applicant, assignee, cc and admin. `admin` means a person who holds `approvalFlows.documents/view` and `approvalFlows.documents/manage`. This plugin registers both, so administrator actions work without the commercial extension. Task targets also require ownership of the pending task.

Keep `available(context)` pure. Return a boolean or selectable choices. Recheck the chosen input inside `execute` against the read-only round, tasks, participants and extension events. Return public activity fields as `data`. For a registered notification template, also return `notify` with `event`, `userIds` and optional `comment`. Use active participants only. Direct notifications omit document field placeholders. Keep all external effects out of callbacks because precheck executes and rolls back, and tests use the same code. The engine schedules notifications after commit and provides no task or routing mutations.

The detail lists `actions.extensions`. Send `key`, `input`, a task ID for task actions and the opened run revision to `POST /api/approvalFlows/documents/{id}/precheck` with `event` set to `extension`. For `executeAction` on the same document, replace `event` with a unique `requestId`. Revision-changing actions require the revision. Retry an uncertain submission with the original packet. A replay returns the current detail with `Idempotency-Replayed` set to true.
