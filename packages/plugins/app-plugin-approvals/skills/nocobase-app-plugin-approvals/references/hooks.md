# Hooks on the main database

An approval can run code when someone submits, an assignee acts, a step starts or ends, or the approval ends. The code ships with the approval package, in `approvals/<key>/hooks/`. Write one file per moment, check it, build the application and let a manager put the new version into use. The version page shows each event read-only under **Flow design → Events** and in a step's details.

| Capability                                                        | Edition   |
| ----------------------------------------------------------------- | --------- |
| Read and write main database collections with `ctx.db.repository` | Community |
| Call a synchronous server function with `ctx.fn`                  | Community |
| Read or write another database (`ctx.db.connection`, `outbox`)    | Pro       |
| Queue a function until after the commit with `ctx.enqueue`        | Pro       |
| Add or change events online, by hand or with the online Agent     | Pro       |

Without Pro, `approvals check` reports the Pro capabilities as `FEATURE_UNAVAILABLE`. Remove the call; no setting turns it on.

## Choose the moment

| File                             | Runs                                         | Can reject | Database   |
| -------------------------------- | -------------------------------------------- | ---------- | ---------- |
| `hooks/beforeStart.ts`           | when the applicant submits or resubmits      | yes        | read       |
| `hooks/afterStart.ts`            | after the submission is saved                | no         | read/write |
| `hooks/node.<key>.afterEnter.ts` | once when the step starts                    | no         | read/write |
| `hooks/node.<key>.beforeAct.ts`  | before an assignee's action is saved         | yes        | read       |
| `hooks/node.<key>.afterAct.ts`   | after an assignee's action is saved          | no         | read/write |
| `hooks/node.<key>.afterLeave.ts` | once when the step ends                      | no         | read/write |
| `hooks/afterEnd.ts`              | once when the approval ends, whatever result | no         | read/write |

A CC step has only `afterEnter` and `afterLeave`. Branches and steps other plugins add have none.

## Write to a main database collection

Every hook runs in the approval's own transaction: the business rows and the decision are saved together or not at all. An error in a hook rolls both back.

```ts
import { defineHook } from '@nocobase/app-plugin-approvals/hooks';

import type { Values } from '../approval-env';

export default defineHook<Values, 'afterEnd'>({
  id: 'record-expense',
  title: 'Record the expense',
  description: 'Adds an approved claim to the expense ledger.',
  kind: 'write',
  when: { outcome: ['approved'] },
  async run(ctx) {
    if (ctx.outcome !== 'approved') return;
    await ctx.db.repository('expenseLedger').upsertOne({
      filter: { documentId: ctx.document.id },
      create: { documentId: ctx.document.id, amount: ctx.values.amount },
      update: { amount: ctx.values.amount },
    });
  },
});
```

- `id`, `title`, `description` and `kind` are required. People reviewing the version read the title and description, so say what the event does to the business.
- `when` only describes the condition. Test `ctx.outcome` or `ctx.action` in the code as well.
- `ctx.document.documentNo` is the number an approval with `numbering` gave the document. It is null in `beforeStart` of the first submission, which takes the number, and on documents without one.
- Name collections with string literals, so the check can list what the event reads and writes. The collection must already exist; the application's developer adds it with a migration.
- `findMany` needs a `limit` from 1 to 200.
- A returned request can be submitted again, so write by a business key such as the document id, not with a plain insert.

To refuse an action, return `ctx.reject({ field: 'amount', message: ctx.t('hook.overBudget') })` from `beforeStart` or `beforeAct`. To fill in fields there, return `{ set: { … } }`.

## Call a server function

Use `ctx.fn` for logic the application already has, or that needs more than a repository. The developer registers the function in a server provider's `register()`, so the build can check the call without starting the application:

```ts
import {
  approvalFunctionsToken,
  defineApprovalFunction,
} from '@nocobase/app-plugin-approvals/server';
import { z } from 'zod';

container.resolve(approvalFunctionsToken).register(
  defineApprovalFunction({
    name: 'budget.reserve',
    title: 'Reserve budget',
    readOnly: false,
    args: z.object({ amount: z.number() }),
    result: z.object({ remaining: z.number() }),
    run: async ({ db }, { amount }) => reserveBudget(db, amount),
  }),
);
```

In a hook, `const { remaining } = await ctx.fn('budget.reserve', { amount })`. Write through the `db` the function receives, which is the approval's transaction. All hooks of one operation share three seconds, so do not call slow remote services; see [how to choose](delivery.md#choose-how-an-approval-hook-calls-a-service).

## Check and test

1. `pnpm nocobase approvals check approvals/<key>` checks the types, the function calls and the collections against the application.
2. For `pnpm nocobase approvals test approvals/<key>`, describe the collections in `tests/fixtures/records.json` (`{ "collections": { "expenseLedger": [] } }`) and answer functions in `tests/fixtures/functions.json` (`{ "budget.reserve": { "result": { "remaining": 100 } } }`).
3. `pnpm build` compiles the hooks into the delivery. Someone importing a package with hooks needs `flows/code`: hooks have system-level database access.
