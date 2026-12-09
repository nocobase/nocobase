# [Feature name] design

Use this as a temporary design document for a larger feature; durable design records may reuse individual sections. Keep applicable decisions and acceptance criteria; omit irrelevant sections and link existing contracts, shared patterns and design records instead of duplicating them. A routine CRUD page needs no separate design document.

| Item         | Details                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status       | Draft / Ready for implementation                                                                                                                                                                                                                                                                                                          |
| Routes       | `/<path>`; child routes: `/<path>/:id` (detail drawer), and on a page with tabs `/<path>/:id/<tab>/edit` under every tab for each overlay its header opens …                                                                                                                                                                              |
| Navigation   | Sidebar menu "[name]", icon `<LucideIcon>`; or: not shown in navigation                                                                                                                                                                                                                                                                   |
| Permissions  | All signed-in users (`authz: 'skip'`) / App page: the page grant `page:<id>`, and the business action `composite:<id>` `<action>` its endpoints check (a page grant authorizes no endpoint) / settings page: the settings item `settings:<id>` (`read`; writes check `update`), registered on the server and checked by its endpoints too |
| Page pattern | The UI reference page each view copies, from [the page types table](../ui-baseline.md): `list.tsx` / `detail-page.tsx` / `detail-drawer.tsx` / `form-dialog.tsx` / `settings.tsx` / `dashboard.tsx` …                                                                                                                                     |

## 1. Goals

Summarize the requested user operations and scope, including subsequent user decisions and any explicit exclusions. Identify who uses the feature and in what situation. For a full application or feature, include both the pages and the backend behavior they require.

For a cross-module change, link the existing business journey and name the affected roles, record states, entry points, return context and refresh behavior. Scope this to the requested change.

### Design inputs and reference agreement

Read [the shared design contract](../design-contract.md). Link the application's existing global design record and the page's existing exceptions (or record that none exist). Name the owning application/plugin and target host. For a plugin, include the plugin-owned implementation paths and the host's theme and layout contract.

| Reference ID | Original source and version/screen | Mode: faithful / structure / style | Must-preserve detail | Allowed difference | Viewport/state | Acceptance criterion |
| ------------ | ---------------------------------- | ---------------------------------- | -------------------- | ------------------ | -------------- | -------------------- |
| REF1         |                                    |                                    |                      |                    |                | D1                   |

One row per must-preserve detail, or "No UI reference"; [the design contract](../design-contract.md#decide-what-the-reference-means) covers choosing the mode and an inaccessible or unclear reference. Name where confirmed decisions will be retained after this task, such as `docs/ui/pages/<feature>.md`.

## 2. Data and endpoints

### Fields

| Field | Type | Required | Validation rules | Shown in list | Edited in form |
| ----- | ---- | -------- | ---------------- | ------------- | -------------- |
|       |      |          |                  |               |                |

### Endpoints

| Method and path | Parameters | Response | Errors |
| --------------- | ---------- | -------- | ------ |
|                 |            |          |        |

If an endpoint already exists, link its contract and record only the gaps needed by the page; if it does not, this is the contract the backend implements. Plan the required data, permissions, validation and error behavior before either side is implemented.

## 3. Page structure

Sketch only structure that the UI reference page and the design references do not already explain.

## 4. Component list

| Area / interaction | Component and underlying primitive | Source file / public import / registry item | Reused / Added / Composed / Custom | Custom gap, alternatives and verification |
| ------------------ | ---------------------------------- | ------------------------------------------- | ---------------------------------- | ----------------------------------------- |
|                    |                                    |                                             |                                    |                                           |

Fill it as [component selection](../component-selection.md#record-and-verify-the-source) describes, listing local wrappers with their underlying primitives and the owning plugin's paths for plugin UI. Map each custom/native interaction's behavior to an acceptance criterion.

## 5. States

| State         | Trigger | What is shown |
| ------------- | ------- | ------------- |
| Loading       |         |               |
| Empty         |         |               |
| No results    |         |               |
| Load failed   |         |               |
| Submitting    |         |               |
| Submit failed |         |               |

## 6. Interactions

Write each one as "trigger → result", with success and failure written separately:

- I-1 Click "[primary action]" → …
  - Success: …
  - Failure: …
- I-2 …

Also state which states are written to the URL, which actions need confirmation, and whether keyboard behavior has any special requirements.

## 7. Copy

Link existing copy keys for reused patterns; specify new or changed wording in every language the application offers (`client/locales/index.ts` lists them; the template offers these two). The wording goes in `client/locales/en-US.ts` and `zh-CN.ts`, as [the copy guide](../references/i18n.md) says:

| key | zh-CN | en-US |
| --- | ----- | ----- |
|     |       |       |

## 8. Phone layout

The UI reference pages already work at 390 and 375 px. Record only where this feature differs from the page it copies, one row per page or overlay:

| Page / region | Main task on a phone | Phone pattern (cards, Filters sheet, stacked fields, steps …) | Exceptions kept on purpose and why |
| ------------- | -------------------- | ------------------------------------------------------------- | ---------------------------------- |
|               |                      |                                                               |                                    |

## 9. Acceptance criteria

Each one must be checkable by an action or a screenshot. Cover the requested user operation across the UI and real endpoints, including saved results, refresh, permissions and failure handling. For a deliberately narrower deliverable, check that scope instead:

- [ ] D1 …
- [ ] D2 …

When the design changes, keep existing numbers unchanged and append new criteria at the end.

Every required reference detail, route, navigation entry (including its icon), permission and state must map to a criterion above; a missing criterion does not exempt a declared requirement. Include affected cross-module or host integration checks.

## 10. Open questions

Record reasonable assumptions and unresolved material business or scope decisions. For each necessary question, name the affected work and any prior user answer; do not ask again about resolved decisions. If the user explicitly requested review before implementation, record that here; routine design choices do not require confirmation.

## 11. Change log

Record changes made after the design was written.

| Date | Change | Reason | Affected acceptance criteria | Decision / handling |
| ---- | ------ | ------ | ---------------------------- | ------------------- |
|      |        |        |                              |                     |

## 12. Rule departures

One row per rule of [the rules](../ui-rules.md) this feature departs from, authorized as [the design contract](../design-contract.md#resolve-precedence) describes. A Pending row is not an approved exception.

| Rule id | Default and replacement | Scope and reason | Authorization: user instruction / confirmed design / Pending | Acceptance criterion |
| ------- | ----------------------- | ---------------- | ------------------------------------------------------------ | -------------------- |
|         |                         |                  |                                                              |                      |
