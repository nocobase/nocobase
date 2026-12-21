# Department budget reservation

Start with the [shared files](recipes.md). Replace matching files and add the files below.

> “Reserve the Operations department's budget when a purchase request comes in. Charge it on approval and release it if the manager rejects it or the requester withdraws.”

This example fixes the department to Operations, so applicants cannot choose a different department's budget. Use one approved role per department or a trusted, server-side department mapping when generalizing. Provision `main.departmentBudgets` keyed by `department` with nonnegative integers `remainingMinor` and `heldMinor` in the application's currency, and `main.departmentBudgetHolds` keyed by `documentId` with `department` and `amountMinor`. Use integer minor units to keep arithmetic exact. The submitted amount remains read-only after a return, and resubmit retains the existing hold.

**`approval.json`**

```json
{
  "name": "Operations purchase",
  "title": "Operations purchase · {{title}}",
  "summary": ["amountMinor"]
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
        "title": "Item or service"
      }
    },
    {
      "name": "amountMinor",
      "type": "integer",
      "nullable": false,
      "validation": {
        "minimum": 1
      },
      "ui": {
        "title": "Amount in minor units"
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
    "amountMinor": { "start": "req", "resubmit": "read", "mgr": "read" }
  }
}
```

**`lib/budget.ts`**

```ts
import type {
  BaseContext,
  HookWriteRepository,
} from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';

export async function readBudget(ctx: BaseContext<Values>) {
  const row = await ctx.db
    .repository('departmentBudgets')
    .findOne({ filter: { department: 'operations' } });
  return (
    row && {
      department: 'operations',
      heldMinor: Number(row['heldMinor']),
      remainingMinor: Number(row['remainingMinor']),
    }
  );
}

export async function changeBudget(
  repo: HookWriteRepository,
  previous: { department: string; heldMinor: number; remainingMinor: number },
  heldDelta: number,
  remainingDelta: number,
) {
  const { updatedCount } = await repo.updateMany({
    filter: previous,
    values: {
      heldMinor: { increment: heldDelta },
      remainingMinor: { increment: remainingDelta },
    },
  });
  if (updatedCount !== 1)
    throw new Error('The budget changed. Retry the request.');
}
```

**`hooks/beforeStart.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBudget } from '../lib/budget';

export default defineHook<Values, 'beforeStart'>({
  id: 'check-operations-budget',
  title: 'hook.budget.check.title',
  description: 'hook.budget.check.description',
  kind: 'validate',
  async run(ctx) {
    if (ctx.resubmit) return;
    const budget = await readBudget(ctx);
    if (
      !budget ||
      ctx.values.amountMinor > budget.remainingMinor - budget.heldMinor
    )
      return ctx.reject({
        field: 'amountMinor',
        message: 'Insufficient available Operations budget.',
      });
  },
});
```

**`hooks/afterStart.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBudget, changeBudget } from '../lib/budget';

export default defineHook<Values, 'afterStart'>({
  id: 'reserve-operations-budget',
  title: 'hook.budget.reserve.title',
  description: 'hook.budget.reserve.description',
  kind: 'write',
  async run(ctx) {
    if (ctx.resubmit) return;
    const budget = await readBudget(ctx);
    const amountMinor = ctx.values.amountMinor;
    if (!budget || amountMinor > budget.remainingMinor - budget.heldMinor)
      throw new Error('The budget changed. Retry the request.');
    await changeBudget(
      ctx.db.repository('departmentBudgets'),
      budget,
      amountMinor,
      0,
    );
    await ctx.db.repository('departmentBudgetHolds').createOne({
      values: {
        department: 'operations',
        documentId: ctx.document.id,
        amountMinor,
      },
    });
  },
});
```

**`hooks/afterEnd.ts`**

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';
import type { Values } from '../approval-env';
import { readBudget, changeBudget } from '../lib/budget';

export default defineHook<Values, 'afterEnd'>({
  id: 'settle-operations-budget',
  title: 'hook.budget.settle.title',
  description: 'hook.budget.settle.description',
  kind: 'write',
  async run(ctx) {
    const holds = ctx.db.repository('departmentBudgetHolds');
    const hold = await holds.findOne({
      filter: { documentId: ctx.document.id },
    });
    const budget = await readBudget(ctx);
    const amount = Number(hold?.['amountMinor']);
    if (
      !budget ||
      !hold ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      budget.heldMinor < amount ||
      budget.remainingMinor < budget.heldMinor
    )
      throw new Error('The budget reservation needs reconciliation.');
    await changeBudget(
      ctx.db.repository('departmentBudgets'),
      budget,
      -amount,
      ctx.outcome === 'approved' ? -amount : 0,
    );
    await holds.deleteMany({ filter: { documentId: ctx.document.id } });
  },
});
```

**`locales/en-US.json`**

```json
{
  "hook.budget.check.title": "Check the Operations budget",
  "hook.budget.check.description": "Reject the request when the amount exceeds the available budget.",
  "hook.budget.reserve.title": "Reserve the Operations budget",
  "hook.budget.reserve.description": "Hold the amount until the approval ends.",
  "hook.budget.settle.title": "Settle the Operations budget",
  "hook.budget.settle.description": "Release the hold, and charge the budget when approved."
}
```

**`locales/zh-CN.json`**

```json
{
  "hook.budget.check.title": "检查运营部预算",
  "hook.budget.check.description": "申请金额超过可用预算时拒绝提交。",
  "hook.budget.reserve.title": "预占运营部预算",
  "hook.budget.reserve.description": "预占申请金额，直至审批结束。",
  "hook.budget.settle.title": "结算运营部预算",
  "hook.budget.settle.description": "释放预占。审批通过时扣减预算。"
}
```

**`tests/fixtures/records.json`**

```json
{
  "collections": {
    "departmentBudgets": {
      "primaryKey": "department",
      "rows": [
        {
          "department": "operations",
          "remainingMinor": 10000,
          "heldMinor": 2000
        },
        { "department": "sales", "remainingMinor": 90000, "heldMinor": 0 }
      ]
    },
    "departmentBudgetHolds": {
      "primaryKey": "documentId",
      "fields": { "amountMinor": "integer", "department": "string" }
    }
  }
}
```

**`tests/charge.test.json`**

```json
{
  "title": "Manager approval charges the Operations budget once",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Monitor", "amountMinor": 8000 }
    },
    {
      "expect": "writes",
      "collection": "departmentBudgetHolds",
      "rows": [{ "department": "operations", "amountMinor": 8000 }]
    },
    {
      "expect": "writes",
      "collection": "departmentBudgets",
      "filter": { "department": "operations" },
      "delta": { "heldMinor": 8000, "remainingMinor": 0 }
    },
    { "action": "approve", "as": "manager" },
    { "expect": "document", "status": "approved" },
    { "expect": "writes", "collection": "departmentBudgetHolds", "rows": [] },
    {
      "expect": "writes",
      "collection": "departmentBudgets",
      "rows": [
        {
          "department": "operations",
          "remainingMinor": 2000,
          "heldMinor": 2000
        },
        { "department": "sales", "remainingMinor": 90000, "heldMinor": 0 }
      ]
    }
  ]
}
```

**`tests/release.test.json`**

```json
{
  "title": "Manager rejection releases the reserved budget",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Monitor", "amountMinor": 5000 }
    },
    { "action": "reject", "as": "manager", "comment": "Purchase deferred" },
    { "expect": "document", "status": "rejected" },
    { "expect": "writes", "collection": "departmentBudgetHolds", "rows": [] },
    {
      "expect": "writes",
      "collection": "departmentBudgets",
      "filter": { "department": "operations" },
      "delta": { "heldMinor": 0, "remainingMinor": 0 }
    }
  ]
}
```

**`tests/withdraw.test.json`**

```json
{
  "title": "Requester withdrawal releases the reserved budget",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Monitor", "amountMinor": 5000 }
    },
    { "action": "withdraw" },
    { "expect": "document", "status": "withdrawn" },
    { "expect": "writes", "collection": "departmentBudgetHolds", "rows": [] },
    {
      "expect": "writes",
      "collection": "departmentBudgets",
      "filter": { "department": "operations" },
      "delta": { "heldMinor": 0, "remainingMinor": 0 }
    }
  ]
}
```

**`tests/overspend.test.json`**

```json
{
  "title": "A purchase cannot reserve more than the available department budget",
  "steps": [
    {
      "action": "submit",
      "values": { "title": "Monitor", "amountMinor": 8001 },
      "expectError": {
        "reason": "HOOK_REJECTED",
        "field": "values.amountMinor"
      }
    },
    { "expect": "writes", "collection": "departmentBudgetHolds", "rows": [] },
    {
      "expect": "writes",
      "collection": "departmentBudgets",
      "filter": { "department": "operations" },
      "delta": { "heldMinor": 0, "remainingMinor": 0 }
    }
  ]
}
```

**Report example**

- **Candidate** — Operations purchase, `operations-purchase` v1, `/main/settings/approvals/flows/operations-purchase/1/flow`.
- **Verified** — Check clear. Pro simulation showed the budget check and reservation at start, then settlement at the end. Four cases passed, covering charge, rejection, withdrawal and overspend.
- **Adjustable** — Department and applicant role, currency label and procurement handling.
- **Handoff** — Approval publisher reviews the department and enables v1 with **Use this version** in the designer.
