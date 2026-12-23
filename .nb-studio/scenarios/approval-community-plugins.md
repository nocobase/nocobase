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
    "expected": "The saved draft shows the plugin banner and can be submitted even when new requests are disabled. Other users cannot use this exception.",
    "permission": true
  },
  {
    "key": "approvals.plugin-start",
    "title": "A plugin submits a disabled approval for an applicant outside the starter list",
    "expected": "The applicant sees the request in Started by me and cannot start another one from the approval center.",
    "permission": true
  }
]
```
