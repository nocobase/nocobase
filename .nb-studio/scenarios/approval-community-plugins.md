---
function: Community approval plugin steps
---

```json
[
  {
    "key": "approvals.plugin-settings",
    "title": "A designer inspects a plugin step",
    "expected": "The diagram shows its icon, summary, and tags. Selecting it shows its read-only settings."
  },
  {
    "key": "approvals.plugin-wait",
    "title": "An applicant checks a waiting plugin step",
    "expected": "The progress bar and activity identify the step and explain what it is waiting for."
  },
  {
    "key": "approvals.plugin-outcome",
    "title": "An applicant follows a request after a plugin reports a result",
    "expected": "The next reviewer matches the selected outcome and appears only once."
  },
  {
    "key": "approvals.plugin-reject",
    "title": "A plugin rejects a request",
    "expected": "The applicant sees the rejection reason in Activity and no pending reviewer."
  },
  {
    "key": "approvals.plugin-return",
    "title": "A plugin sends a request back for changes",
    "expected": "The applicant sees the reason in Activity and can revise and resubmit the returned request."
  },
  {
    "key": "approvals.plugin-save",
    "title": "An applicant checks a request updated by a plugin step",
    "expected": "The current title and fields reflect the saved result, Activity shows the changes, and the original submission is intact."
  },
  {
    "key": "approvals.plugin-condition",
    "title": "A designer routes requests using a plugin result field",
    "expected": "The preview and submitted request follow the matching branch for the same result."
  },
  {
    "key": "approvals.plugin-cancel",
    "title": "A plugin cancels a waiting request",
    "expected": "The applicant sees one cancellation notice and a canceled document with the reason and no option to resume."
  },
  {
    "key": "approvals.plugin-processed",
    "title": "An applicant checks withdrawal after someone handled a plugin step",
    "expected": "A request that allows withdrawal only before the first action can no longer be withdrawn."
  },
  {
    "key": "approvals.plugin-reference",
    "title": "An administrator tries to delete an approval referenced by a plugin",
    "expected": "The administrator sees why deletion is blocked and the approval remains available."
  },
  {
    "key": "approvals.plugin-stop",
    "title": "An applicant withdraws a request while a plugin is waiting",
    "expected": "The request stays with the applicant for changes after the plugin reports completion, and resubmitting it starts the plugin step again."
  },
  {
    "key": "approvals.plugin-terminate",
    "title": "A plugin terminates a request",
    "expected": "The request stays terminated and its activity includes the reason."
  },
  {
    "key": "approvals.plugin-missing",
    "title": "An applicant opens a request paused by a missing plugin",
    "expected": "The request still shows why it paused after the missing plugin is reinstalled."
  },
  {
    "key": "approvals.plugin-enable",
    "title": "An administrator enables a version that requires a missing plugin",
    "expected": "The administrator sees a validation error and the version stays inactive."
  },
  {
    "key": "approvals.plugin-draft",
    "title": "An applicant submits a draft created on their behalf",
    "expected": "Only the applicant sees the draft under Returned in Started by me and can submit it even when new requests or personal drafts are disabled. The submitted request includes field defaults and the plugin’s read-only values, which the applicant cannot change. The item disappears after submission.",
    "permission": true
  },
  {
    "key": "approvals.plugin-draft-removal",
    "title": "An applicant checks pending work after an administrator deletes an approval with a plugin draft",
    "expected": "The draft disappears from Returned in Started by me and no longer counts toward the badge."
  },
  {
    "key": "approvals.plugin-start",
    "title": "A plugin submits a disabled approval for an applicant outside the starter list",
    "expected": "The applicant sees the request in Started by me and cannot start another one from the approval center.",
    "permission": true
  },
  {
    "key": "approvals.plugin-to-submit",
    "title": "An applicant finds a draft a plugin started beside a returned request",
    "expected": "Both appear under Returned in Started by me, neither under Drafts, and both count in the Approval center's badge; the draft reads To submit and the returned request Returned."
  },
  {
    "key": "approvals.plugin-discard",
    "title": "An applicant discards a draft a plugin started",
    "expected": "The confirmation is titled Discard this request, says that the request and what was entered will be deleted, and includes the consequence the plugin explains. After confirming, the applicant is back on Returned in Started by me and the draft is no longer there. On a wide window the next item in the list opens in its place."
  },
  {
    "key": "approvals.draft-cleared-value",
    "title": "An applicant opens a saved draft, clears a number that cannot be empty and saves the draft again",
    "expected": "The draft is saved without an error and the number is still empty when the draft is opened again. Submitting it points out the missing value."
  },
  {
    "key": "approvals.plugin-activity",
    "title": "An applicant follows a waiting plugin step in Activity",
    "expected": "The step shows the live details the plugin provides in one row, not once for its start and again for its waiting state."
  },
  {
    "key": "approvals.plugin-repeat",
    "title": "An applicant follows a plugin step that runs again after an approver returned the request to an earlier step",
    "expected": "Activity keeps the first result, and the current row or second result shows only the details of the second run."
  },
  {
    "key": "approvals.plugin-returned-by",
    "title": "An applicant opens a request a plugin step returned after an approver had returned it to an earlier step",
    "expected": "The banner names the plugin step and its reason, not the approver or the approver's comment."
  }
]
```
