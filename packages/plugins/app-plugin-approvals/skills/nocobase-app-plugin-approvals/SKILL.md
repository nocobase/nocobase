---
name: nocobase-app-plugin-approvals
description: Use when building or changing approvals (审批、请假、报销、审批人、会签). Build, check, test, and deliver repository-managed NocoBase 3 approval flows using @nocobase/app-plugin-approvals. Covers flow.json, model.json, permissions.json, env.json, and local CLI workflows.
metadata:
  short-description: Build and verify repository-managed approval flows
  domain-owner: '@nocobase/app-plugin-approvals'
---

# NocoBase Approvals (Community Edition)

This skill covers `@nocobase/app-plugin-approvals` — repository-managed approval flows, core runtime execution, and local CLI verification (`nocobase approvals check`, `verify`, `build`, `test`, `versions list`, `versions env set`).

## Package layout

Each approval lives in `approvals/<key>/`:

- `approval.json`: metadata, display name, category, summary fields.
- `flow.json`: start settings, nodes (`approve`, `handle`, `branch`, `cc`), parallel or sequential review, assignees (`env`, `users`, `role`, `applicant`), and actions (`approve`, `reject`, `complete`, `return`, `withdraw`, `cancel`, `comment`).
- `model.json`: form field model (including `relation` references).
- `permissions.json`: per-node field permission matrix.
- `env.json`: environment-specific user bindings (`start.users`, `nodes.<key>.users`).
- `locales/*.json`: localized names and labels.
- `tests/**/*.test.json`: offline package tests executed via `nocobase approvals test`.

When updating an existing flow, leave its extensions unchanged.

## Community vs Pro boundaries

Community definitions come from imports. Editing a definition in the designer, through an agent or with `push` requires Pro; the `flows/manage` permission decides who may. Reserve this high-risk permission for system administrators because imported code can access business data with system privileges. In either edition, imports only create candidates that an administrator puts into use with **Use this version**, and developers can assign people on a version that has no submissions yet.

When a check reports `FEATURE_UNAVAILABLE`, inspect the file, line and JSON Pointer in the problem. An empty pointer identifies the whole file. Check the spelling and the installed plugins. Offline `check`, `build` and `verify` load extensions registered in the application’s `cli/plugins.ts`. Online checks use the running application's registered extensions. Install and register the provider on the target application or remove the unsupported option entirely, including disabled switches.

- Community supports sequential review (`mode: "all"` with `sequential: true`, or legacy `mode: "seq"`), all return targets (`applicant`, `previous`, `visited`), and `onEmpty: "fail"`.
- Approvals Pro provides voting thresholds, deduplication, `onEmpty` values `admin` and `autoApprove`, environment scope selection, task transfers, delegation, added signers and notification overrides. It also handles custom step pages, external connections and named environment files. See [file formats](references/files.md) for the exact keys.
- Use installed selection types. Run `approvals check` and resolve any unsupported type at the reported path.
- Pro-only config keys: `approvals.agent: true`, `approvals.agentMaxSteps`, `approvals.ui.packages`, `approvals.env.file`.

If the commercial extension is installed, see the companion skill for commercial approvals for online designer workflows, custom step UI, external connections, personal delegation, handover, and online CLI sync (`pull` / `push` / `status` / `diff` / `simulate`).

## Approval center

People start and handle approvals at `/approvals`, one entry of the main menu. Its header offers Start an approval, and Approval administration to those who may view it; tabs switch between Waiting for me, Started by me, Handled by me and Copied to me. Each list filters by approval from its toolbar and searches by title or number; Started by me also filters by status: To revise (`/approvals/mine?status=returned`), In progress (`pending`), Drafts (`draft`) and Finished (`closed`). Link to the center's pages by path (`/approvals/pending`, `/approvals/new/<key>`, `/approvals/<id>`). The center appears in the main menu by default once registered (use `hide('@nocobase/app-plugin-approvals:approvals')` in `appMenu` to hide it, or `headerAction('approval-flows-todo')` in `client/config/header-menu.ts` to add the optional header button). It has no sidebar of its own, so `sidebarMenus` does not apply to it. An extension adds a tab by registering a page under that route with `navigation: { title, order, badge, visibility: 'optional' }`; `visibility: 'optional'` keeps the page out of the main menu. The page renders only its content, without a title or page padding, and can show a list of tasks with `ApprovalTaskBoxView` from `@nocobase/app-plugin-approvals/client`.

## Local CLI workflow

Only `pnpm nocobase approvals check [dir]` ships in the deployment CLI. It validates packages without importing candidates. In a source checkout, `test`, `build` and `verify` are available under the same topic. Explicit paths resolve from the working directory. Defaults resolve from the application root.

In the authenticated application CLI, use `approvals get <key>` for the overview, `approvals people list` to resolve IDs and `approvals versions env set <key> <no> --file people.json` to assign people. A publisher can confirm `approvals versions enable <key> <no> --revision <revision>` after review. It calls `POST /api/approvalFlows/:key/versions/:versionNo/enable` and opens submissions by default. To keep a closed flow closed, pass `--no-enable-flow`. This preserves the current submission setting even if it is already open.

To change submissions after enabling a version, run `approvals get <key> --json` again. Use `result.data.settingsRevision` as `revision` and `result.data.currentVersion.id` as `currentVersionId` in `settings.json`, for example `{"revision":1,"currentVersionId":"4","enabled":false}`. Run `approvals settings update <key> --file settings.json`. The version's own `revision` is for version changes. On `SETTINGS_CHANGED`, reload the overview and review the changes before retrying.

1. Default preinstalls `@nocobase/app-plugin-approvals` without enabling it. Install it if missing. Run `pnpm nocobase plugin register approvals`. Confirm server, client and CLI registration in their respective `plugins.ts` files.
2. The same command declares the Community section in `server/config/approvals.ts` and `server/config/index.ts`; run it again when an application registered the plugin without the section. For Pro follow `nocobase-app-plugin-approvals-pro` instead. Run `pnpm nocobase config check`.
3. Inspect roles with the application’s role settings. Create `approvals/<key>/`. Run `pnpm nocobase approvals check approvals/<key> --offline --json` and `pnpm nocobase approvals test approvals/<key> --json`. Resolve errors and explain warnings.
4. With startup imports enabled, start or restart `pnpm dev`. Inspect import diagnostics. In the authenticated application CLI run `approvals versions list <key> --json`. Match the delivery, read its `no`, revision and current flag, and check `result.meta.enabled` separately. For personnel changes follow [the repository workflow](references/repository.md).
5. Report the key, candidate number, route, people, checks and outstanding work. Ask a human manager to review the candidate in System settings → Approvals, select **Use this version** if needed and enable submissions in the designer. Leave the switch untouched.

## Recipes

Start with [shared files](references/recipes.md), then choose [room booking](references/room.md), [purchase receiving](references/purchase.md), [annual leave](references/leave.md) or [department budgets](references/budget.md).

See the detailed references in `references/` for [repository workflow](references/repository.md), [file formats](references/files.md), [defaults](references/defaults.md), [delivery](references/delivery.md), [actions](references/actions.md), [tests](references/tests.md), and [errors](references/errors.md).
