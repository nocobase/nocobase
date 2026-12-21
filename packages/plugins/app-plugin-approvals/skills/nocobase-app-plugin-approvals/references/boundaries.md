# Boundaries and handoff

In Pro online sessions, start with `approvals data options --json` (`flows/view`). It lists business table metadata. Each connection has a `name`, write mode and `collections`. Each collection has a `name`, `operations` and scalar `fields` (name, type and whether the field is writable). `main` is the default database and writes there are transactional. Other names use `outbox` for writes. The result is schema metadata.

For a missing entry, compare the requested target with `approvals options --include-collections --json`. The designer lists collections it can import, so ask the responsible person to confirm the connection and table when that list is inconclusive. Ask the administrator to confirm the receipt collection before adding an ERP write and use `check` to validate the prerequisite. If check uncovers an unresolved boundary, remove the blocked hook from the candidate before verifying the rest.

Complete fields, flow, people and generated forms that are independent of the integration. Leave a new candidate's blocked hook unset, or review the existing hook before editing so unrelated behavior survives. Test the completed path and mark the deferred behavior and cases pending. Reply in the conversation with the designer link and the appropriate handoff below. Keep the handoff in that conversation.

## The business table is missing

**Developer** — “The candidate's purchasing form and manager step are ready. The budget reservation is pending. Please provision `main.departmentBudgets` with `department` (string primary key), `remainingMinor` and `heldMinor` (nonnegative integers in one currency unit). Provision `main.departmentBudgetHolds` with `documentId` (string primary key), `department` (string) and `amountMinor` (positive integer). Seed the approved budgets, register both collections and tell the approval administrator when they are ready to test.”

Supply the actual intended collection names, key, field types, required constraints, and purpose. The application developer owns provisioning and migrations.

## Pro only — an external database lacks receipts

**Developer or database administrator** — “Register `approvalHookReceipts` on the external connection with `id` as the sole string primary key (at least 64 characters) and `affectedRows` as a non-null integer. Grant the application connection account read, insert, update and delete on the receipt table. The receipt and business update must commit in the same database transaction. Confirm the table before the ERP write is added to the candidate.” Read-only ERP access can be verified independently when permitted.

## The session lacks flows/manage

**Approval coder** — “The requested changes need a manager. A person with `approvalFlows.flows/manage` needs to add the `hooks/<moment>.ts` event files to this candidate and run the deferred hook cases.” A person may also grant the needed permissions through the normal administrator workflow. Keep the source files unset until the authorized edit.

## Enable or switch versions, open or close submissions

**Approval publisher** — “Open the candidate's designer at `<app entry URL>/settings/approvals/flows/<key>/<no>/flow`. Review the check and test results and the change summary shown before enabling it against the current version, then choose **Use this version** in the designer when the candidate is ready.” The pages do not mark which changes an agent made; the change summary is what the publisher confirms, so say in your handoff what you changed. To open or close submissions, point to the approval's **Enable approval flow** switch. For a version switch, link to the requested version in the designer. If required work is pending, include it with the link and ask the responsible person to finish it before enabling the version.
