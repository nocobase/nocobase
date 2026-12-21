# Leave balance reservation

Start with the [shared files](recipes.md). Replace matching files and add the files below.

> “When staff submit annual leave, reserve the days. Deduct them only after the manager approves and release the reservation if the request is rejected or withdrawn. Two requests must not spend the same balance.”

Prerequisites on `main` are `approvalExampleLeaveBalances` with applicant ID as its primary key and integer `remaining` and `held`, `approvalExampleLeaveHolds` with a unique `documentId`, `applicantId` and integer `days`, and `approvalExampleLeaveDebits` with a unique `documentId`, `applicantId` and integer `days`. The app must already register `hr.recordApprovedLeave` if it is to record the approved leave as shown below. A missing balance is a rejection and belongs with HR. The applicant can update the title after return, and the reserved days and start date stay fixed. The original reservation survives a return and clears on a final outcome. The conditional balance update guards concurrent requests. A mismatch aborts the operation transaction, so the caller can retry against the current balance.

**`approval.json`**

```json
{
  "name": "Annual leave",
  "title": "Annual leave · {{title}}",
  "summary": ["startsOn", "days"]
}
```

**`model.json`**

```json
{
  "fields": [
    {
      "name": "title",
      "type": "string",
      "nullable": false,
      "ui": {
        "title": "Request title"
      }
    },
    {
      "name": "startsOn",
      "type": "date",
      "nullable": false,
      "ui": {
        "title": "Start date"
      }
    },
    {
      "name": "days",
      "type": "integer",
      "nullable": false,
      "validation": {
        "minimum": 1
      },
      "ui": {
        "title": "Days"
      }
    }
  ]
}
```

**`permissions.json`**

```json
{
  "fields": {
    "title": { "start": "req", "resubmit": "edit", "mgr": "read" },
    "startsOn": { "start": "req", "resubmit": "read", "mgr": "read" },
    "days": { "start": "req", "resubmit": "read", "mgr": "read" }
  }
}
```

**`lib/leave-balance.ts`**

```ts
import type {
  BaseContext,
  HookWriteRepository,
} from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export async function readBalance(ctx: BaseContext<Values>) {
  const row = await ctx.db
    .repository('approvalExampleLeaveBalances')
    .findOne({ filter: { id: ctx.document.applicant.id } });
  return (
    row && {
      id: ctx.document.applicant.id,
      remaining: Number(row['remaining']),
      held: Number(row['held']),
    }
  );
}

export async function changeBalance(
  repo: HookWriteRepository,
  previous: { id: string; remaining: number; held: number },
  heldDelta: number,
  remainingDelta: number,
) {
  const { updatedCount } = await repo.updateMany({
    filter: previous,
    values: {
      held: { increment: heldDelta },
      remaining: { increment: remainingDelta },
    },
  });
  if (updatedCount !== 1)
    throw new Error('The balance changed. Retry the request.');
}
```

**`hooks/beforeStart.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBalance } from '../lib/leave-balance';

export default defineHook<Values, 'beforeStart'>({
  id: 'check-annual-leave',
  title: 'hook.leave.check.title',
  description: 'hook.leave.check.description',
  kind: 'validate',
  async run(ctx) {
    if (ctx.resubmit) return;
    const balance = await readBalance(ctx);
    if (!balance || ctx.values.days > balance.remaining - balance.held)
      return ctx.reject({
        field: 'days',
        message: 'Insufficient available annual leave.',
      });
  },
});
```

**`hooks/afterStart.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBalance, changeBalance } from '../lib/leave-balance';

export default defineHook<Values, 'afterStart'>({
  id: 'reserve-annual-leave',
  title: 'hook.leave.reserve.title',
  description: 'hook.leave.reserve.description',
  kind: 'write',
  async run(ctx) {
    if (ctx.resubmit) return;
    const balance = await readBalance(ctx);
    const days = ctx.values.days;
    if (!balance || days > balance.remaining - balance.held)
      throw new Error('The balance changed. Retry the request.');
    await changeBalance(
      ctx.db.repository('approvalExampleLeaveBalances'),
      balance,
      days,
      0,
    );
    await ctx.db.repository('approvalExampleLeaveHolds').createOne({
      values: {
        documentId: ctx.document.id,
        applicantId: ctx.document.applicant.id,
        days,
      },
    });
  },
});
```

**`hooks/afterEnd.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBalance, changeBalance } from '../lib/leave-balance';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-annual-leave',
  title: 'hook.leave.settle.title',
  description: 'hook.leave.settle.description',
  kind: 'write',
  async run(ctx) {
    const holds = ctx.db.repository('approvalExampleLeaveHolds');
    const hold = await holds.findOne({
      filter: { documentId: ctx.document.id },
    });
    const balance = await readBalance(ctx);
    const days = Number(hold?.['days']);
    if (
      !balance ||
      !hold ||
      !Number.isSafeInteger(days) ||
      days <= 0 ||
      balance.held < days ||
      balance.remaining < balance.held
    )
      throw new Error('The leave reservation needs reconciliation.');
    const approved = ctx.outcome === 'approved';
    await changeBalance(
      ctx.db.repository('approvalExampleLeaveBalances'),
      balance,
      -days,
      approved ? -days : 0,
    );
    await holds.deleteMany({ filter: { documentId: ctx.document.id } });
    if (approved) {
      await ctx.db.repository('approvalExampleLeaveDebits').createOne({
        values: {
          documentId: ctx.document.id,
          applicantId: ctx.document.applicant.id,
          days,
        },
      });
      await ctx.fn('hr.recordApprovedLeave', {
        title: ctx.values.title,
        days,
        startsOn: ctx.values.startsOn,
      });
    }
  },
});
```

**`locales/en-US.json`**

```json
{
  "hook.leave.check.title": "Check available annual leave",
  "hook.leave.check.description": "Reject the request when the days exceed the available balance.",
  "hook.leave.reserve.title": "Reserve annual leave",
  "hook.leave.reserve.description": "Hold the requested days until the approval ends.",
  "hook.leave.settle.title": "Settle annual leave",
  "hook.leave.settle.description": "Release the hold, and deduct and record the days when approved."
}
```

**`locales/zh-CN.json`**

```json
{
  "hook.leave.check.title": "检查可用年假",
  "hook.leave.check.description": "申请天数超过可用余额时拒绝提交。",
  "hook.leave.reserve.title": "预占年假",
  "hook.leave.reserve.description": "预占申请天数，直至审批结束。",
  "hook.leave.settle.title": "结算年假",
  "hook.leave.settle.description": "释放预占。审批通过时扣减并记录年假天数。"
}
```

**`tests/fixtures/records.json`**

```json
{
  "collections": {
    "approvalExampleLeaveBalances": [
      { "id": "t-alice", "remaining": 8, "held": 2 },
      { "id": "t-other", "remaining": 12, "held": 0 }
    ],
    "approvalExampleLeaveHolds": {
      "primaryKey": "documentId",
      "fields": { "days": "integer", "applicantId": "string" }
    },
    "approvalExampleLeaveDebits": {
      "primaryKey": "documentId",
      "fields": { "days": "integer", "applicantId": "string" }
    }
  }
}
```

**`tests/fixtures/functions.json`**

```json
{
  "hr.recordApprovedLeave": {
    "result": { "refKey": "approvalExampleLeaves:fixture" }
  }
}
```

**`tests/deduct.test.json`**

```json
{
  "title": "Approval converts the reservation into one annual leave debit",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Vacation", "startsOn": "2027-02-09", "days": 6 }
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": [{ "applicantId": "t-alice", "days": 6 }]
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveBalances",
      "filter": { "id": "t-alice" },
      "delta": { "remaining": 0, "held": 6 }
    },
    { "action": "approve", "as": "manager" },
    { "expect": "document", "status": "approved" },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveDebits",
      "rows": [{ "applicantId": "t-alice", "days": 6 }]
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveBalances",
      "rows": [
        { "id": "t-alice", "remaining": 2, "held": 2 },
        { "id": "t-other", "remaining": 12, "held": 0 }
      ]
    },
    {
      "expect": "calls",
      "calls": [
        {
          "name": "hr.recordApprovedLeave",
          "args": { "title": "Vacation", "days": 6, "startsOn": "2027-02-09" }
        }
      ]
    }
  ]
}
```

**`tests/withdraw.test.json`**

```json
{
  "title": "Withdrawal releases the reservation and leaves the balance intact",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Vacation", "startsOn": "2027-02-09", "days": 4 }
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": [{ "days": 4 }]
    },
    { "action": "withdraw" },
    { "expect": "document", "status": "withdrawn" },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveDebits",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveBalances",
      "filter": { "id": "t-alice" },
      "delta": { "remaining": 0, "held": 0 }
    }
  ]
}
```

**`tests/reject.test.json`**

```json
{
  "title": "Manager rejection releases the reservation without a debit",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Vacation", "startsOn": "2027-02-09", "days": 4 }
    },
    {
      "action": "reject",
      "as": "manager",
      "comment": "Coverage is unavailable"
    },
    { "expect": "document", "status": "rejected" },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveDebits",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveBalances",
      "filter": { "id": "t-alice" },
      "delta": { "remaining": 0, "held": 0 }
    },
    { "expect": "calls", "calls": [] }
  ]
}
```

**`tests/held-balance.test.json`**

```json
{
  "title": "A request cannot spend days already reserved by another request",
  "steps": [
    {
      "action": "save",
      "values": { "title": "Vacation", "startsOn": "2027-02-09", "days": 7 }
    },
    {
      "expect": "precheck",
      "event": "start",
      "result": { "ok": false, "fieldViolations": [{ "field": "values.days" }] }
    },
    {
      "action": "submit",
      "expectError": { "reason": "HOOK_REJECTED", "field": "values.days" }
    },
    { "expect": "document", "status": "draft" },
    { "expect": "pendingExactly", "tasks": {} },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveHolds",
      "rows": []
    },
    {
      "expect": "writes",
      "collection": "approvalExampleLeaveBalances",
      "filter": { "id": "t-alice" },
      "delta": { "remaining": 0, "held": 0 }
    }
  ]
}
```

The JSON cases cover a competing hold through the fixture. They run actions in sequence. To verify live contention, use an isolated application with the recipe provisioned and two simultaneous submissions by the same applicant. Set available days to 6 and request 4 in each submission. Verify one committed hold of 4 days and one refused submission. If the write guard loses a race, the operation rolls back and the caller sees a failure rather than an extra hold.

**Report example**

- **Candidate** — Annual leave, `annual-leave` v1, `/main/settings/approvals/flows/annual-leave/1/flow`.
- **Verified** — Check clear. Pro simulation showed check and reservation at start, then settlement at the end. Deduction, rejection, withdrawal and competing-hold cases passed. Simultaneous submissions need a concurrency check in an isolated application.
- **Adjustable** — Manager role and read-only date and day fields after a return.
- **Handoff** — Approval publisher reviews the reservation rules and enables the version with **Use this version** after verification.
