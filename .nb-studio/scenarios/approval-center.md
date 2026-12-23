---
function: Approval requests and tasks
---

```json
[
  {
    "key": "approvals.todo-boxes",
    "title": "A person browses their approvals in the approval center",
    "expected": "Opening the Approval center from the main menu or a link to /approvals shows Waiting for me at /approvals/pending, and Back leaves the center instead of showing an empty page. Handled by me lists completed tasks, Started by me shows requests and drafts, and Copied to me shows the reader’s copies; each page's heading and breadcrumb name the list."
  },
  {
    "key": "approvals.center-sidebar",
    "title": "A person moves between the approval center's lists from its own sidebar",
    "expected": "Inside /approvals the left sidebar shows only a back arrow with the title Approvals and the small application logo in its header, a full-width Start an approval button, and Waiting for me, Started by me, Handled by me and Copied to me with their pending and unread counts, without a second sidebar or search in the page. The back arrow returns to the page the person came from. Approval administration appears in the sidebar footer only for people who may view it.",
    "permission": true
  },
  {
    "key": "approvals.filter-by-approval",
    "title": "A person narrows a list to one approval and searches it",
    "expected": "The All approvals menu lists the list's approvals, finds them by name and shows counts only on Waiting for me and Copied to me. Choosing one shows only its approvals and keeps it after a reload; the title or number search narrows the list without changing the address. A task title search treats percent signs and underscores as literal characters. A link naming an approval the list does not hold shows that approval's name, or Selected approval, on the filter button, never its key."
  },
  {
    "key": "approvals.clear-filters",
    "title": "A person clears an approval filter and a search in one step",
    "expected": "With both an approval and a search applied, Clear filters in the toolbar clears both at once and shows the whole list; a filtered list with no results offers Clear filters in its message too. It works in all four lists, on a desktop and on a phone."
  },
  {
    "key": "approvals.summary-format",
    "title": "A person reads an amount on a list card",
    "expected": "A card's summary shows numbers and money as the approval's page does: an amount of 12345.6 reads ¥12,345.6, in English and in Chinese."
  },
  {
    "key": "approvals.drafts-tab",
    "title": "An applicant finds their drafts under Started by me",
    "expected": "Started by me has All, In progress, Drafts and Finished tabs. Drafts lists only unsubmitted drafts, In progress leaves them out, and paging through matching drafts preserves their order and total without showing another applicant’s drafts. A reload of the Drafts tab shows the drafts again."
  },
  {
    "key": "approvals.document-keeps-list",
    "title": "A person opens an approval from a list and keeps their place",
    "expected": "The approval's page keeps the list it came from selected in the center's sidebar and names it in the breadcrumb, and Next item keeps both. A draft opened from Started by me keeps Started by me selected, with the breadcrumb Approvals / the approval's name. An approval opened from Approval management stays in System settings."
  },
  {
    "key": "approvals.list-return",
    "title": "A person returns from an approval to the list where they left it",
    "expected": "On a phone, after scrolling down a list and opening an approval, going back shows the list at the same position with the same search, the items loaded so far and, under Started by me, the same page. When someone else then signs in in the same browser tab and opens that list, it starts at the top with an empty search and shows their own unfiltered items.",
    "permission": true
  },
  {
    "key": "approvals.center-without-sidebar",
    "title": "A person switches lists where the application turns off the center's sidebar",
    "expected": "With the center's sidebar turned off in sidebarMenus, each list page shows links to the four lists with their counts and a Start an approval button under its heading."
  },
  {
    "key": "approvals.start-form",
    "title": "An initiator starts an approval from its form",
    "expected": "/approvals/new lists the approvals the person may start. Choosing one opens its form at /approvals/new/<key>, and submitting it opens the new approval's details at /approvals/<id>."
  },
  {
    "key": "approvals.hook-history",
    "title": "A person follows a pending hook in approval history",
    "expected": "History updates automatically as each hook finishes, even after several actions on the same page. If the hook stays pending, automatic refreshes slow down and stop, and reloading the page shows its latest status."
  },
  {
    "key": "approvals.start-uncertain-reload",
    "title": "An initiator reloads the form after a submission whose result is unknown",
    "expected": "After a reload, the form says the request may have succeeded before the reload and that the values entered are not stored on this device, and offers Check status, Retry original submission once the same values are entered again, and Started by me."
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
    "key": "approval-actions.upload-tabs",
    "title": "An applicant uploads files from two tabs at once",
    "expected": "Each upload either finishes or says another of the applicant's files is still uploading; no message claims the approval is being changed."
  },
  {
    "key": "approval-actions.expired-uploads",
    "title": "Unsaved uploads older than 24 hours stop using the upload limit",
    "expected": "An applicant who hit the 50-file limit can upload again once earlier unsaved uploads are more than 24 hours old, even if their files could not be removed from storage yet."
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
    "expected": "The request ends Rejected, other open tasks close, and the applicant sees the rejection in the history. In Simplified Chinese, the approval status, built-in notification and inbox all show “已拒绝”, distinct from a return for revision."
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
    "expected": "The reviewer no longer has a pending task. The applicant sees the request as Withdrawn, with the form open for editing and Resubmit and Cancel request available. The applicant gets no notification of their own withdrawal."
  },
  {
    "key": "approvals.withdraw-and-resubmit",
    "title": "An applicant changes a withdrawn request and resubmits it",
    "expected": "The same request, with its number unchanged, starts a new round at the first step with the new values, and Activity keeps the withdrawn round."
  },
  {
    "key": "approvals.withdraw-race",
    "title": "A reviewer decides on a request the applicant has just withdrawn",
    "expected": "Only the first action takes effect. The reviewer is told that the approval changed and sees its current state."
  },
  {
    "key": "approvals.to-revise",
    "title": "An applicant finds requests waiting for their changes",
    "expected": "Waiting for me lists withdrawn and returned requests under To revise, above approval tasks, and its badge counts them. Opening one shows its editable form. It leaves the list once the request is resubmitted, canceled or terminated."
  },
  {
    "key": "approvals.cancel-returned",
    "title": "An applicant cancels a withdrawn or returned request",
    "expected": "The confirmation says the request cannot be restored. Afterwards the request is Canceled and offers neither editing nor resubmission."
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
