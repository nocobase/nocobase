---
function: Community approval plugin steps
---

```json
[
  {
    "key": "approvals.visible-roles",
    "title": "A flow designer chooses an approval role",
    "expected": "The list offers ordinary roles and excludes hidden system key roles.",
    "permission": true
  },
  {
    "key": "approvals.container-preview",
    "title": "An applicant checks the expected route for a group with conditional steps",
    "expected": "The route includes matching steps and steps whose conditions cannot be evaluated. Later steps reflect the resulting group outcome and count, including when no steps match."
  },
  {
    "key": "approvals.container-linked-task",
    "title": "A participant follows a task link from one document to another",
    "expected": "The new document opens on the linked task with that task's editable fields."
  },
  {
    "key": "approvals.plugin-hook-resume",
    "title": "A workflow author checks the record written by a hook after a plugin resumes an approval",
    "expected": "The record identifies the system as the actor and lists the fields the plugin changed. Without a save, the record shows no changes."
  },
  {
    "key": "approvals.plugin-hook-submit",
    "title": "An applicant submits a request that a plugin completes immediately",
    "expected": "The record written by the completion hook names the applicant and includes both the submitted changes and the fields saved by the plugin. For a field changed twice, it shows the original and final values and omits the field if the plugin restored its original value."
  },
  {
    "key": "approvals.plugin-notice-actor",
    "title": "An applicant learns whose decision ended a request at a plugin step",
    "expected": "A rejection or return notice whose template includes the operator shows the person the plugin named. When the plugin names nobody, the notice shows no person."
  },
  {
    "key": "approvals.plugin-hook-terminate",
    "title": "A workflow author checks who stopped an approval",
    "expected": "Records written by the step exit and approval completion hooks identify the system when a plugin stopped the approval and the administrator when a person stopped it."
  },
  {
    "key": "approvals.container-task",
    "title": "A participant selects one of their pending tasks on a document",
    "expected": "The document shows the selected step's form and editable fields, and the tabs name the steps. What the person typed at each task is still there after switching back, and a switch that fails keeps the current task and its input. Selecting someone else's task does not grant access to their fields.",
    "permission": true
  },
  {
    "key": "approvals.container-return",
    "title": "A reviewer returns a request to a completed group of steps",
    "expected": "The group appears as one return target. A new visit opens only the steps that match the revised request."
  },
  {
    "key": "approvals.container-interrupt",
    "title": "An applicant withdraws a request while several reviews are open",
    "expected": "The request returns to the applicant and no reviewer can act on a task from the interrupted visit. The activity shows the group as not finished, with what each reviewer had done under it.",
    "permission": true
  },
  {
    "key": "approvals.container-task-next",
    "title": "A participant decides one of their pending tasks at several steps",
    "expected": "Only the fields changed at that task are submitted. The page goes on with the remaining task, whose unsent input and comment are still there, and leaving the page asks first."
  },
  {
    "key": "approvals.container-diagram",
    "title": "A designer inspects a step that holds other steps",
    "expected": "The diagram shows the held steps side by side under the step's name, each under its label, joined again by a bar with the step's wording; on a phone they are stacked in one box. The node list groups them under a selectable heading that flags errors in the group itself. Selecting a held step shows its read-only settings and, when it has one, its condition."
  },
  {
    "key": "approvals.container-progress",
    "title": "An applicant follows a request through a step that holds other steps",
    "expected": "The expected path before submitting, the progress and the activity show the held steps under that step without numbers of their own, whether they are to come, under way or done. A held step ended before its people decided says Not finished. When the group itself is rejected, returned or skipped, its mark in the progress says so instead of showing a check."
  },
  {
    "key": "approvals.container-task-list",
    "title": "A participant tells their pending tasks on one document apart in the list",
    "expected": "Waiting for me shows one row per task, and each row of a group's step names that step. Rows of ordinary steps look as before."
  },
  {
    "key": "approvals.container-path-count",
    "title": "A designer reads how many steps a simulated request goes through",
    "expected": "The total under the path counts the steps inside a group instead of the group, and those whose conditions are not met are counted as skipped."
  },
  {
    "key": "approvals.plugin-hook-check",
    "title": "An author checks an approval that assigns a hook to a plugin step",
    "expected": "Activation is blocked. When the step supports no events, each hook file has one error naming the step and suggesting afterEnter on the next approval or handling step or afterEnd on the entire approval."
  },
  {
    "key": "approvals.plugin-hook-step",
    "title": "An author records when requests enter and leave a plugin step that supports events",
    "expected": "Each request leaves one record of entering the step and one of leaving it, with the step's own result or whether it was rejected, returned or cancelled. An event the step does not support blocks activation, and the error names the events it supports."
  },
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
    "expected": "Only the applicant sees the draft under Drafts in Started by me, marked To submit, and can submit it even when new requests or personal drafts are disabled. The submitted request includes field defaults and the plugin’s read-only values, which the applicant cannot change. The item disappears after submission.",
    "permission": true
  },
  {
    "key": "approvals.plugin-draft-removal",
    "title": "An applicant checks pending work after an administrator deletes an approval with a plugin draft",
    "expected": "The draft disappears from Drafts in Started by me and no longer counts toward the badge."
  },
  {
    "key": "approvals.plugin-start",
    "title": "A plugin submits a disabled approval for an applicant outside the starter list",
    "expected": "The applicant sees the request in Started by me and cannot start another one from the approval center.",
    "permission": true
  },
  {
    "key": "approvals.plugin-to-submit",
    "title": "An applicant tells a draft a plugin started from their own drafts and returned requests",
    "expected": "The draft a plugin started appears only under Drafts in Started by me, marked To submit in a warning color, beside the applicant's own drafts marked Draft; the returned request appears only under Returned. The Drafts tab gives the drafts to submit in red before all drafts in gray, such as 1/3, or one number when there is only one kind, and matches the list for a single approval too. Returned gives only the returned requests, in red. The draft to submit and the returned request both count in the Approval center's badge and in the red number of Started by me; the applicant's own drafts do not."
  },
  {
    "key": "approvals.plugin-draft-save",
    "title": "An applicant saves a draft a plugin started to finish it later",
    "expected": "The link in the notification opens the draft's form directly. After saving, the applicant is on Drafts in Started by me with the draft still marked To submit and the entered values kept."
  },
  {
    "key": "approvals.plugin-discard",
    "title": "An applicant discards a draft a plugin started",
    "expected": "The confirmation is titled Discard this request, says that the request and what was entered will be deleted, and includes the consequence the plugin explains. After confirming, the applicant is back on Drafts in Started by me and the draft is no longer there. On a wide window the next item in the list opens in its place."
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
  },
  {
    "key": "approvals.plugin-people",
    "title": "An administrator assigns people to a plugin step",
    "expected": "The node list includes the plugin step and still shows it when filtered to Missing people. After people are chosen and saved, the step names them, also after reopening the version. Someone who may view the flow but not configure it sees the same people and cannot change them.",
    "permission": true
  },
  {
    "key": "approvals.plugin-people-missing",
    "title": "An administrator enables an imported version whose plugin step has nobody assigned",
    "expected": "The version stays inactive and names the plugin step that needs people. It can be enabled once people are assigned to that step."
  },
  {
    "key": "approvals.plugin-reason",
    "title": "A participant reads why a plugin step ended a request",
    "expected": "The plugin step in Activity and the applicant's notification give the reason in the reader's own language. A reader who may not know the reason sees that the request ended and no reason from the plugin.",
    "permission": true
  },
  {
    "key": "approvals.plugin-return-reason",
    "title": "An applicant opens a request a plugin step sent back with a comment only some people may read",
    "expected": "The banner above the form gives the comment to an applicant who may read it. For an applicant who may not, the banner says that the request was returned and shows no comment.",
    "permission": true
  },
  {
    "key": "approvals.plugin-terminate-notice",
    "title": "An applicant is notified that a plugin terminated their request, with a notification text that includes the reason",
    "expected": "The notification gives the reason in the applicant's language. When the plugin withholds the reason from the applicant, the text leaves it empty and never shows the recorded one.",
    "permission": true
  },
  {
    "key": "approvals.plugin-earlier-rounds",
    "title": "An applicant looks back at a plugin step after resubmitting a returned request",
    "expected": "Activity keeps an entry for the plugin step in every round, each with the details of its own run."
  },
  {
    "key": "approvals.plugin-queue",
    "title": "An administrator works through a queue a plugin adds to Approval administration",
    "expected": "Items offers the plugin's queue with a badge for the number of requests waiting in it. Choosing it lists those requests and opens the selected one. People who may not manage approvals see neither the queue nor its number.",
    "permission": true
  }
]
```
