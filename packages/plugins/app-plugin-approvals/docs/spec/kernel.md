# Approval kernel

This specification covers the community portions of the model, engine, versioning and API contracts. See [edition boundaries](../edition-split.md) and the [file schemas and examples](../../skills/nocobase-app-plugin-approvals/references/files.md). The contracts for shipped field types live in `shared/schemas` and `shared/definition`.

## Delivery and version selection

An approval key identifies a directory and a flow. Store metadata in `approval.json`, the ordered steps in `flow.json`, field definitions in `model.json` and field access by step in `permissions.json`. A candidate also carries its locale strings and hooks. Keep target-specific assignments separate from reusable definitions. Validate the package against the target application's roles and people before a version is enabled.

An import records a delivery. A change creates or reuses a candidate, leaving the current version available to new applicants until a manager switches it. The current version and the switch that accepts submissions are independent. A manager can enable a reviewed version and open submissions in the same transaction. Validation errors and unresolved required people block enabling it. Delete only unused, noncurrent versions. Deleting a flow requires that it have no documents. A directory left in the deployment can be imported again at startup.

## Data model

The default connection owns all 13 collections. The migration is `202612170001_approvals_create_collections`. A database that already applied this migration keeps its history and rows. `approvalFlowDocuments.pluginSource` names the plugin source that started a document. A draft with a source waits for its applicant, so the badge, the lists and the detail filter on this column, not on `ext`. No legacy approval or task-center record is imported.

| Collections                                                       | Responsibility                                                                     |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `approvalFlows`, `approvalFlowVersions`, `approvalFlowDeliveries` | Stable key, versioned files and assignments, import results and origin             |
| `approvalFlowSettings`                                            | Submission switch                                                                  |
| `approvalFlowDocuments`, `approvalFlowAttachments`                | Applicant, version, title and JSON values, optional business reference and files   |
| `approvalFlowRuns`, `approvalFlowNodeRuns`, `approvalFlowTasks`   | One round per submission, one attempt per visit, assignments, decisions and copies |
| `approvalFlowEvents`, `approvalFlowRequests`                      | Participant-visible history and request deduplication                              |
| `approvalFlowTransitions`, `approvalFlowEffectRuns`               | Lifecycle transitions and their effects                                            |

## Document lifecycle

| Operation           | From                    | To           | Rule                                                                                                                                |
| ------------------- | ----------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Save                | New or draft            | `draft`      | Drafts must be enabled. No review task is created.                                                                                  |
| Submit              | New or draft            | `running`    | Check the initiator, version, field permissions and values. Snapshot initial data after the start hook.                             |
| Approve             | `running`               | `approved`   | The engine reaches the end of the selected path.                                                                                    |
| Reject              | `running`               | `rejected`   | An eligible reviewer rejects at a step that allows it.                                                                              |
| Return to applicant | `running`               | `returned`   | Close the current round for revision.                                                                                               |
| Resubmit            | `returned`              | `running`    | Begin a new round at the first step with the original version and assignments.                                                      |
| Withdraw            | `running`               | `returned`   | Apply the version's withdrawal policy. The default allows withdrawal before the first action. Close the current round for revision. |
| Cancel              | `returned`              | `withdrawn`  | The applicant closes a request they withdrew or got back. It ends for good.                                                         |
| Terminate           | `running` or `returned` | `terminated` | A document manager must give a reason. Hooks run by default.                                                                        |

If a leave or end hook fails with `HOOK_FAILED`, a manager with `approvalFlows.documents/manage` can confirm termination with `skipHooks: true`. Only termination supports this option. It skips the business logic in `afterLeave` and end hooks. Waiting plugin steps still receive `leave('cancelled')`, pending tasks close, and the applicant is notified. The timeline and audit log record the manager, reason, and skipped hooks.

The run's `revisionCause` tells a withdrawn request (`withdraw`) from a returned one (`return`) while the document is `returned`. By default, end hooks run when a document reaches a final state, so a withdrawal runs none and a cancellation runs them once with the outcome `withdrawn`. Documents withdrawn before withdrawal led to revision keep the final `withdrawn` state.

A version switch affects future submissions. In-flight documents retain their version, including on resubmission. An applicant who needs a new version starts a separate request.

## Advancement in a transaction

1. Walk the node sequence from the current position. At a branch, evaluate conditions in order against the latest merged document values, including permitted edits and hook changes. Follow the first match or the default, then resume after the branch. The form preview cannot predict later edits.
2. At a copy step, issue a task to each recipient and continue immediately. Marking a copy read does not advance the run.
3. At an approval or handling step, resolve active people and create tasks. A step with no eligible handler fails with `NO_ASSIGNEE` and rolls back the action that reached it. An applicant's own approval follows `onApplicant`.
4. In `any` mode a single positive decision completes the step. In `all` mode each assignee must agree or complete the work. Sequential approval releases the next task after the preceding approval. Cancel remaining open tasks when the step closes. A rejection ends the run.
5. A return to `previous` or another allowed visited step keeps the document running. Cancel outstanding tasks at the current step, create a fresh attempt at the target and reevaluate subsequent branches. Preserve earlier attempts and events.
6. When no step remains, commit the conclusion through the lifecycle. A business record identified by `refKey` remains separate. Completing the approval does not automatically update that record.

## Visibility and concurrency

The server checks identity, participation, the current run and pending assignment on each decision. A system management grant alone cannot decide someone else's task. Fields are hidden, read-only, editable or required for each step. Apply these rules to returned values and snapshots as well as submissions. File access follows document visibility.

Each decision carries the run revision the reviewer saw. Check it inside the transaction so two decisions cannot silently overwrite each other. Replaying the same request ID and request body must not create a second document or complete a task twice. Comments and read receipts leave the decision revision intact. A resubmission competes against the returned round and preserves its history.

Read the assembled OpenAPI document for request bodies and response schemas under `/api/approvalFlows`. The four personal lists are scoped to the signed-in person. Management lists use the flow and document grants in [the access contract](../../shared/access.ts).

## Application notification text

The notification host stores application overrides in `notificationTemplates` under `approvalFlows.<event>`. Approvals reads them through `templates.listOverrides()` and maps the shared channel `*` to `default` for the designer and recipient renderer. Without the host, application overrides are empty. Version and node settings stay in approval files. Recipient field permissions still apply before delivery.
