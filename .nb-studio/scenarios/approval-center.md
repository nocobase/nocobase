---
function: Approval requests and tasks
---

```json
[
  {
    "key": "approvals.todo-boxes",
    "title": "A person browses their approvals in the todo center",
    "expected": "The Todo center opens Waiting for me. Handled by me lists completed tasks, Started by me shows requests and drafts, and Copied to me shows the reader’s copies."
  },
  {
    "key": "approvals.start-form",
    "title": "An initiator starts an approval from its form",
    "expected": "/approvals/new lists the approvals the person may start. Choosing one opens its form at /approvals/new/<key>, and submitting it opens the new approval's details at /approvals/<id>."
  },
  {
    "key": "approvals.resume-draft",
    "title": "An applicant submits a saved draft from Started by me",
    "expected": "The same approval opens in detail view with its current status and history. The draft badge and submission form disappear without a refresh."
  },
  {
    "key": "approval-actions.attachment-limit",
    "title": "An applicant saves uploads to a draft to free up space",
    "expected": "After 50 unsaved uploads, the next upload explains the limit. Saving the draft lets the applicant upload more files and keeps the saved attachments available after 24 hours."
  },
  {
    "key": "approval.approve-single-stage",
    "title": "A manager approves a submitted request",
    "expected": "The request moves to its next state, the manager's to-do disappears, and the timeline shows the approval with its comment. Only the eligible assignee can record the decision. An unrelated user cannot change the outcome.",
    "permission": true
  },
  {
    "key": "approval.reject",
    "title": "An approver rejects a request",
    "expected": "The request ends Rejected, other open tasks close, and the applicant sees the rejection in the history."
  },
  {
    "key": "approval.return-and-resubmit",
    "title": "An approver returns a request for revision and the applicant resubmits it",
    "expected": "After the applicant resubmits, the new round has fresh to-dos and the old to-do can no longer decide. An administrator's pending termination of the earlier round reports a conflict and leaves the new to-dos and both rounds' history intact."
  },
  {
    "key": "approval.multi-approver-policy",
    "title": "All assigned reviewers approve a request",
    "expected": "The request stays at the review step until the last required approval, then advances with each decision in the history."
  },
  {
    "key": "approval.copy-read",
    "title": "A copied colleague reads an approved request",
    "expected": "The copy appears under Copied to me without vote buttons, and marking it read moves it to Read. Only the recipient can mark their copy as read. Reading a copy leaves the approval decision unchanged.",
    "permission": true
  },
  {
    "key": "approvals.open-from-notification",
    "title": "A participant opens an approval from a notification",
    "expected": "The link in a new approval notification opens Approval details at /approvals/<id>, showing the approval's content and history."
  },
  {
    "key": "approvals.notice-inbox",
    "title": "An assignee opens an approval from the inbox",
    "expected": "The in-app message shows its own template without the default email URL and opens the correct approval."
  },
  {
    "key": "approvals.empty-assignee",
    "title": "An applicant submits a request with no eligible reviewer under the fail policy",
    "expected": "The form names the step with no eligible reviewer in the applicant's language, never a translation key or a generic error, and asks them to have an administrator add people to it. The typed values stay and no request is created."
  },
  {
    "key": "approvals.empty-next-step",
    "title": "An approver approves when the next step has no eligible reviewer under the fail policy",
    "expected": "The approval dialog names the next step in the approver's language and asks for an administrator to add people to it; the approver's task stays pending."
  },
  {
    "key": "approvals.draft-edit",
    "title": "An applicant revises a draft",
    "expected": "The saved draft reopens with the edited values and no pending reviewer task."
  },
  {
    "key": "approvals.draft-delete",
    "title": "An applicant discards a draft",
    "expected": "The draft disappears from Started by me and its old link no longer opens it."
  },
  {
    "key": "approvals.withdraw",
    "title": "An applicant withdraws a pending request",
    "expected": "The request is withdrawn and the reviewer no longer has a pending task."
  },
  {
    "key": "approvals.cancel-returned",
    "title": "An applicant cancels a returned request",
    "expected": "The canceled request is closed and no longer offers resubmission."
  },
  {
    "key": "approvals.handle",
    "title": "A handler completes a work item",
    "expected": "The next step opens and the history records who completed the work."
  },
  {
    "key": "approvals.comment",
    "title": "A participant comments on a request",
    "expected": "The comment appears with its author on the timeline without changing the decision."
  },
  {
    "key": "approvals.return-step",
    "title": "A reviewer returns a request to a previous step",
    "expected": "The earlier reviewer receives a new task and the previous decision remains in the history."
  },
  {
    "key": "approvals.attachment",
    "title": "A participant opens a file attached to a request",
    "expected": "A participant with access can read the original file. An unrelated user cannot download it.",
    "permission": true
  }
]
```
