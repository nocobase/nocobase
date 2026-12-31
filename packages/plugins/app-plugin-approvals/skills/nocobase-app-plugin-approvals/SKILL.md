---
name: nocobase-app-plugin-approvals
description: Use when building or changing approvals (审批、请假、报销、审批人、会签). Build, check, test, and deliver repository-managed NocoBase 3 approval flows using @nocobase/app-plugin-approvals. Covers flow.json, model.json, permissions.json, env.json, and local CLI workflows.
metadata:
  short-description: Build and verify repository-managed approval flows
  domain-owner: '@nocobase/app-plugin-approvals'
---

# NocoBase Approvals (Community Edition)

**Designer conversation (Pro)** — Start with `/skills/nocobase-app-plugin-approvals-pro/references/quick.md` for ordinary approvals. For events, subflows or custom pages, follow the Pro entry instead. Use the session CLI and stop at a verified candidate. Skip local setup, repository commands and delivery scripts.

**Repository work** — This skill covers `@nocobase/app-plugin-approvals` — repository-managed approval flows, core runtime execution, and local CLI verification (`nocobase approvals check`, `verify`, `build`, `test`, `list`, `versions list`, `import`, `enable`, `disable`), plus people and version copies through the remote CLI (`approvals versions env set`, `approvals versions copy`).

## Package layout

Each approval lives in `approvals/<key>/`:

- `approval.json`: metadata, display name, category, summary fields.
- `flow.json`: start settings, nodes (`approve`, `handle`, `branch`, `cc`), parallel or sequential review, assignees (`env`, `users`, `role`, `applicant`), and actions (`approve`, `reject`, `complete`, `return`, `withdraw`, `cancel`, `comment`).
- `model.json`: form field model (including `relation` references).
- `permissions.json`: per-node field permission matrix.
- `env.json`: the people of one environment. `start.users` and `nodes.<key>.users` fill `{"type":"env"}`; `start.initiators`, `nodes.<key>.assignee` and `nodes.<key>.to` replace the defaults of `flow.json`.
- `locales/*.json`: localized names and labels.
- `hooks/*.ts`: code that runs at a moment of the flow, on the main database; see [hooks](references/hooks.md).
- `tests/**/*.test.json`: offline package tests executed via `nocobase approvals test`.

When updating an existing flow, leave its extensions unchanged.

## Community vs Pro boundaries

Community definitions come from imports. Online design requires Pro. Remote CLI discovery and execution use the caller’s permissions intersected with the credential’s grants. In the sandbox use `<cli> approvals --help` and check each command result. Give users and Agents only the actions they need under System settings. All flow actions require `flows/view`. Grant sensitive `flows/manage` for design, simulation, testing and importing candidates without code. Add high-risk `flows/code` for writing or importing hooks and custom pages. Hooks have system-level database access. Grant `flows/configure` for personnel, `flows/delete` for deletion and high-risk `flows/publish` for publication. On upgrade only existing roles with manage gain code and publish. Existing Agent and restricted API key grants stay unchanged.

When a check reports `FEATURE_UNAVAILABLE`, inspect the file, line and JSON Pointer in the problem. An empty pointer identifies the whole file. Check the spelling and the installed plugins. Offline `check`, `build` and `verify` load extensions registered in the application’s `cli/plugins.ts` and people conditions from its registered server plugins, such as Department's `department.leaders`. Online checks use the running application's registered extensions. Install and register the provider on the target application or remove the unsupported option entirely, including disabled switches.

- Community supports sequential review (`mode: "all"` with `sequential: true`, or legacy `mode: "seq"`), all return targets (`applicant`, `previous`, `visited`), and `onEmpty: "fail"`.
- Community supports hooks on the main database (`ctx.db.repository`) and synchronous functions (`ctx.fn`), written in the package. Approvals Pro adds other databases, `HookOutbox`, `ctx.enqueue`, and adding or changing events online or with the online Agent.
- Approvals Pro provides voting thresholds, deduplication, `onEmpty` values `admin` and `autoApprove`, task transfers, delegation, added signers and notification overrides. It also handles custom step pages, external connections and named environment files. See [file formats](references/files.md) for the exact keys.
- Use installed selection types. Locally run `approvals check`. Online inspect the saved `result.data.problems`. Resolve any unsupported type at the reported path.
- Pro-only config keys: `approvals.agentMaxSteps`, `approvals.ui.packages`, `approvals.env.file`.

If the commercial extension is installed, see the companion skill for commercial approvals for online designer workflows, custom step UI, external connections, personal delegation, handover, and local workspace sync (`sync pull` / `sync push` / `sync status` / `diff` / `simulate`).

## Approval center

People start and handle approvals at `/approvals`, which shows a list beside the document selected in it and has its own sidebar: Back, Start an approval, Waiting for me, Started by me, Handled by me and Copied to me, each with its approvals folded under it, and Approval management for those who may view it. Returned and withdrawn documents are under Started by me → Returned (`/approvals/mine?status=returned`), and drafts under its Drafts tab (`/approvals/mine?status=draft`), where those a plugin created for the person are marked To submit. Link to the center's pages by path (`/approvals/pending`, `/approvals/new/<key>`, `/approvals/<id>`). The center appears in the main sidebar by default once registered (use `hide('@nocobase/app-plugin-approvals:approvals')` in `appMenu` to hide it, or `headerAction('approval-flows-todo')` in `client/config/header-menu.ts` to add the optional header button). `sidebarMenus['@nocobase/app-plugin-approvals:approvals']: false` turns its sidebar off; its entries cannot be rearranged there. An extension adds a list with `centerNavItems` and a page under that route that renders `ApprovalTaskBoxView` from `@nocobase/app-plugin-approvals/client`.

## CLI workflow

Only `pnpm nocobase approvals check [dir]` ships in the deployment CLI. It validates packages without importing candidates. In a source checkout, `test`, `build` and `verify` are available under the same topic. Explicit paths resolve from the working directory. Defaults resolve from the application root.

Use `approvals functions list` for registered functions and `approvals tasks list --box pending` for your own tasks (personal credentials only). Follow [error guidance](references/errors.md) before retrying. Use `approvals versions get <key> <no> --names-only` for the revision and filePaths, then `--paths flow.json,model.json` for selected contents. In the authenticated application CLI, use `approvals get <key>` for the overview, `approvals people list` to resolve IDs and `approvals versions env set <key> <no> --file people.json --names-only` to assign people. To change the people of a version that has submissions, run `approvals versions copy <key> <no>` first and edit the copy. People can do the same on the Community version page: **Copy as new version** at the top of a used version opens the copy at the same step, where the people are changed directly and saved automatically. A step without editable cards is read-only for that version or person.

Online agents cannot confirm publication. Versions used for submissions stay frozen.

1. Default preinstalls `@nocobase/app-plugin-approvals` without enabling it. Install it if missing. Run `pnpm nocobase plugin register approvals`. Confirm server, client and CLI registration in their respective `plugins.ts` files.
2. The same command declares the Community section in `server/config/approvals.ts` and `server/config/index.ts`; run it again when an application registered the plugin without the section. For Pro follow `nocobase-app-plugin-approvals-pro` instead. Run `pnpm nocobase config check`.
3. List role keys with remote `approvals roles list`. Create `approvals/<key>/`. Run `pnpm nocobase approvals check approvals/<key> --offline --json` and `pnpm nocobase approvals test approvals/<key> --json`. Resolve errors and explain warnings.
4. With startup imports enabled, start or restart `pnpm dev`. Inspect import diagnostics. In the authenticated application CLI run `approvals versions list <key> --json`. Match the delivery, read its `no`, revision and current flag, and check `result.meta.enabled` separately. For personnel changes follow [the repository workflow](references/repository.md).
5. Report the key, candidate number, route, people, checks and outstanding work. Leave publication to a reviewer with view and publish access. They can use `approvals versions enable <key> <no> --revision <revision>` or **Use this version** in System settings → Approvals.

## Recipes

Start with [shared files](references/recipes.md), then choose [room booking](references/room.md), [purchase receiving](references/purchase.md), [annual leave](references/leave.md) or [department budgets](references/budget.md).

See the detailed references in `references/` for [repository workflow](references/repository.md), [file formats](references/files.md), [defaults](references/defaults.md), [delivery](references/delivery.md), [actions](references/actions.md), [hooks](references/hooks.md), [tests](references/tests.md), and [errors](references/errors.md).
