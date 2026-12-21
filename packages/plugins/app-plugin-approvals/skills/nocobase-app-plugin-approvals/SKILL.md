---
name: nocobase-app-plugin-approvals
description: Use when building or changing approvals (审批、请假、报销、审批人、会签). Build, check, test, and deliver repository-managed NocoBase 3 approval flows using @nocobase/app-plugin-approvals. Covers flow.json, model.json, permissions.json, env.json, main-database hooks, and local CLI workflows.
metadata:
  short-description: Build and verify repository-managed approval flows
  domain-owner: '@nocobase/app-plugin-approvals'
---

# NocoBase Approvals (Community Edition)

This skill covers `@nocobase/app-plugin-approvals` — repository-managed approval flows, core runtime execution, main-database hooks, and local CLI verification (`nocobase approvals check`, `verify`, `build`, `test`, `versions list`, `versions env set`).

## Package layout

Each approval lives in `approvals/<key>/`:

- `approval.json`: metadata, display name, category, summary fields.
- `flow.json`: start settings, nodes (`approve`, `handle`, `branch`, `cc`), parallel or sequential review, assignees (`env`, `users`, `role`, `applicant`), and actions (`approve`, `reject`, `complete`, `return`, `withdraw`, `cancel`, `comment`).
- `model.json`: form field model (including `relation` references).
- `permissions.json`: per-node field permission matrix.
- `env.json`: environment-specific user bindings (`start.users`, `nodes.<key>.users`).
- `hooks/*.ts`: transactional lifecycle hooks against the main database (`defineHook`, `defineApprovalFunction`).
- `locales/*.json`: localized names and labels.
- `tests/**/*.test.json`: offline package tests executed via `nocobase approvals test`.

## Community vs Pro boundaries

Community definitions come from imports. Editing a definition in the designer, through an agent or with `push` requires Pro; the `flows/manage` permission decides who may. It is high risk: the holder, or an Agent acting for them, can write hooks that run inside the approval transaction with system-level database privileges and can read and write any table except the approval tables themselves, so grant it only to system administrators. In either edition, imports only create candidates that an administrator enables with **Use this version**, and developers can assign people on an unfrozen version.

When a check reports `FEATURE_UNAVAILABLE`, inspect the file, line and JSON Pointer in the problem. An empty pointer identifies the whole file. Check the spelling and the installed plugins. Offline `check`, `build` and `verify` load extensions registered in the application’s `cli/plugins.ts`. Online checks use the running application's registered extensions. Install and register the provider on the target application or remove the unsupported option entirely, including disabled switches.

- Community supports sequential review (`mode: "all"` with `sequential: true`, or legacy `mode: "seq"`), all return targets (`applicant`, `previous`, `visited`), and `onEmpty: "fail"`.
- Approvals Pro provides voting thresholds, deduplication, `onEmpty` values `admin` and `autoApprove`, environment scope selection, task transfers, delegation, added signers and notification overrides. It also handles custom step pages, external connections and named environment files. See [file formats](references/files.md) for the exact keys.
- Use installed selection types. Run `approvals check` and resolve any unsupported type at the reported path.
- Pro-only config keys: `approvals.agent: true`, `approvals.agentMaxSteps`, `approvals.ui.packages`, `approvals.env.file`.

If the commercial extension is installed, see the companion skill for commercial approvals for online designer workflows, custom step UI, external connections, personal delegation, handover, and online CLI sync (`pull` / `push` / `status` / `diff` / `simulate`).

## Approval center

People start and handle approvals at `/approvals`, which has its own sidebar in the application shell: Back, Start an approval, Waiting for me, Started by me, Handled by me and Copied to me, and Approval management for those who may view it. Each list filters by approval from its toolbar and searches by title or number; Started by me has a Drafts tab (`/approvals/mine?status=draft`). Link to the center's pages by path (`/approvals/pending`, `/approvals/new/<key>`, `/approvals/<id>`). The center appears in the main sidebar by default once registered (use `hide('@nocobase/app-plugin-approvals:approvals')` in `appMenu` to hide it, or `headerAction('approval-flows-todo')` in `client/config/header-menu.ts` to add the optional header button); to rearrange or turn off its sidebar, use `sidebarMenus['@nocobase/app-plugin-approvals:approvals']`. An extension adds a box as a page under that route and renders it with `ApprovalTaskBoxView` from `@nocobase/app-plugin-approvals/client`.

## Local CLI workflow

1. Default preinstalls `@nocobase/app-plugin-approvals` without enabling it. Install it if missing. Run `pnpm nocobase plugin register approvals`. Confirm server, client and CLI registration in their respective `plugins.ts` files.
2. Declare the Community section with `defineApprovalsConfig()` in `server/config/index.ts` as shown in [delivery](references/delivery.md). For Pro follow `nocobase-app-plugin-approvals-pro` instead. Run `pnpm nocobase config check`.
3. Inspect roles with `pnpm nocobase approvals options --json`. Create `approvals/<key>/`. Run `pnpm nocobase approvals check approvals/<key> --offline --json` and `pnpm nocobase approvals test approvals/<key> --json`. Resolve errors and explain warnings.
4. With startup imports enabled, start or restart `pnpm dev`. Inspect import diagnostics. Run `pnpm nocobase approvals versions list <key> --json`. Match the delivery, read its `no`, revision and current flag, and check `result.meta.enabled` separately. For personnel changes follow [the repository workflow](references/repository.md).
5. Report the key, candidate number, route, people, checks and outstanding work. Ask a human manager to review the candidate in System settings → Approvals, select **Use this version** if needed and enable submissions in the designer. Leave the switch untouched.

## Recipes

Start with [shared files](references/recipes.md), then choose [room booking](references/room.md), [purchase receiving](references/purchase.md), [leave balances](references/leave.md) or [department budgets](references/budget.md). External ERP writeback requires the Pro skill.

See the detailed references in `references/` for [repository workflow](references/repository.md), [file formats](references/files.md), [defaults](references/defaults.md), [delivery](references/delivery.md), [actions](references/actions.md), [tests](references/tests.md), and [errors](references/errors.md).
