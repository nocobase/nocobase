---
function: Approval requests and tasks
---

```json
[
  {
    "key": "approvals.reserved-relation-options",
    "title": "An applicant looks up a related record in an older form that references an internal collection",
    "expected": "The related record is unavailable and the picker reveals no internal data, even for an administrator with unrestricted access.",
    "permission": true
  },
  {
    "key": "approvals.reserved-relation-submit",
    "title": "An applicant submits a request whose related record would snapshot internal data",
    "expected": "The form reports the related record as unavailable and the request remains unsubmitted, even for an administrator with unrestricted access.",
    "permission": true
  },
  {
    "key": "approvals.todo-boxes",
    "title": "A person browses their approvals in the approval center",
    "expected": "Opening the Approval center from the main menu or a link to /approvals shows Waiting for me at /approvals/pending with only the tasks the person can decide, and Back leaves the center instead of showing an empty page. Handled by me lists completed tasks, Started by me shows requests and drafts, and Copied to me shows the reader’s copies; the page's breadcrumb names the list.",
    "permission": true
  },
  {
    "key": "approvals.center-sidebar",
    "title": "A person moves between lists and the approvals in them from the center's sidebar",
    "expected": "Inside /approvals the left sidebar shows Back, a Start an approval button, and Waiting for me, Started by me, Handled by me and Copied to me with all their approvals folded. Clicking a list opens it and unfolds its approvals; clicking it again on its full list folds and unfolds them; clicking it from one of its approvals returns to the full list, still unfolded. The numbers are plain text: all waiting tasks, returned in red before the requests in progress, unread copies, and none on Handled by me. Approval administration appears in the sidebar footer only for people who may view it.",
    "permission": true
  },
  {
    "key": "approvals.filter-by-approval",
    "title": "A person narrows a list to one approval and searches it",
    "expected": "Choosing an approval under a list in the sidebar shows only its items and keeps them after a reload; the search by title or by number, with or without #, narrows the list without changing the address. The number also finds a document whose title is hidden from some of its readers. A task title search treats percent signs and underscores as literal characters. The page has no second approval filter over the list, and Waiting for me offers no checkboxes or batch mode.",
    "permission": true
  },
  {
    "key": "approvals.clear-filters",
    "title": "A person clears a search that finds nothing",
    "expected": "A search with no results says so in the list and offers Clear search, and an empty tab or approval offers Show all; either shows the items again. It works in all four lists, on a desktop and on a phone."
  },
  {
    "key": "approvals.summary-format",
    "title": "A person reads an amount in a list row",
    "expected": "A row's summary shows numbers and money as the approval's page does: an amount of 12345.6 reads ¥12,345.6, in English and in Chinese."
  },
  {
    "key": "approvals.drafts-tab",
    "title": "An applicant finds their drafts under Started by me",
    "expected": "Started by me has All, In progress, Returned, Drafts and Finished tabs. Drafts lists only requests the applicant has never submitted: the drafts they saved, and those a plugin created for them, marked To submit. In progress leaves them out, and paging through matching drafts preserves their order and total without showing another applicant’s drafts. A reload of the Drafts tab shows the drafts again.",
    "permission": true
  },
  {
    "key": "approvals.row-text",
    "title": "A person recognizes an approval from its row without opening it",
    "expected": "A row's bottom line holds the approval's name, the number right after it and the time at the right edge, all on one line, on a wide window and on a phone. A name too long for the row is cut short while the number and time stay whole. Pointing at a row shows no tooltip; a title or summary that is cut short is read in full in the approval itself."
  },
  {
    "key": "approvals.document-keeps-list",
    "title": "A person reads approvals beside the list",
    "expected": "On a wide window, choosing a row opens the approval beside the list, marks the row with a bar on its left edge and a background that reaches the list's right border, and leaves the list's scroll position, search and tab unchanged. The address of the selected approval opens the same list and approval after a reload. A long list's scrollbar appears over its right edge while the pointer is on the list or the list scrolls, can be dragged, and takes no width from the rows. A draft opened from Started by me shows its form in the same place. An approval opened from Approval management stays in System settings."
  },
  {
    "key": "approvals.list-return",
    "title": "A person returns from an approval to the list where they left it",
    "expected": "On a phone, after scrolling down a list and opening an approval, both Back to list and the phone's Back gesture show the list at the same position with the same search and the items loaded so far. One more Back leaves the list, also after the approval closed by itself because it was decided. An approval opened from a link shows its list when Back to list is tapped. When someone else then signs in in the same browser tab and opens that list, it starts at the top with an empty search and shows their own unfiltered items.",
    "permission": true
  },
  {
    "key": "approvals.center-without-sidebar",
    "title": "A person switches lists where the application turns off the center's sidebar",
    "expected": "With the center's sidebar turned off in sidebarMenus, each list page shows links to the four lists with their counts, a menu that filters by approval and a Start an approval button."
  },
  {
    "key": "approvals.follow-changes",
    "title": "An applicant watches a request while others act on it",
    "expected": "With the request open in Started by me, a return shows its reason and Resubmit, and an approval shows Approved in both the list and the request without Withdraw, each without reloading the page and even when no number in the sidebar changes. Without a notification, choosing the open row again shows the latest state."
  },
  {
    "key": "approvals.changed-while-typing",
    "title": "A person keeps what they typed when the approval changes meanwhile",
    "expected": "A typed comment or an unsaved form stays as it is, and a notice says the approval has been updated. Refresh in the notice shows the latest version."
  },
  {
    "key": "approvals.unsent-comment",
    "title": "An approver is asked before leaving a comment they have not submitted",
    "expected": "Choosing another approval, or going back to the list on a phone, asks whether to leave the page. Stay keeps the comment. After the decision is submitted with the comment, the next approval or the list opens without a question."
  },
  {
    "key": "approvals.next-task",
    "title": "An approver works through their tasks without returning to the list",
    "expected": "After a decision the next waiting task opens by itself and the numbers in the sidebar go down. J and K select the next and the previous row, and do nothing while the person types in a field or a dialog is open."
  },
  {
    "key": "approvals.narrow-window",
    "title": "A person uses the approval center on a phone or in a narrow window",
    "expected": "Below 1024 pixels the list fills the page and choosing a row replaces it with the approval, with Back to list above it and no horizontal scrolling. On a wide window the approval's process card stands beside its content, and it moves below the content when the detail pane is narrower than 860 pixels."
  },
  {
    "key": "approvals.phone-action-back",
    "title": "An approver backs out of an action on a phone",
    "expected": "Back closes the action's sheet and leaves the approval open. While the action is being submitted, Back leaves the sheet open until the result arrives."
  },
  {
    "key": "approvals.phone-more-menu",
    "title": "A person opens More on an approval on a phone",
    "expected": "Each action in the menu stays on one line. A name too long for the screen is cut short, and the menu never reaches past the edge of the screen."
  },
  {
    "key": "approvals.phone-navigation",
    "title": "A person opens another list or approval from the drawer on a phone",
    "expected": "The drawer opens with the current list unfolded. Tapping a list that holds approvals only folds or unfolds it: the page and the drawer stay as they are. All, the first entry under it, and each approval open their items and close the drawer. All carries no number, because the list's own row shows it. Only one row is highlighted: All or the chosen approval while the list is unfolded, the list itself once it is folded. A list without approvals opens and closes the drawer, also when it is already the current one."
  },
  {
    "key": "approvals.document-header",
    "title": "A person sees where an approval stands from its header",
    "expected": "The approval's name and number stand above the title with the buttons, and the status beside the title is a plain status such as In approval. Under the title stand the applicant, the time it was submitted and, while it is in progress, the current step and how long it has been waiting. A step nobody can handle says Needs an assignee beside its name, not in the status. The link button copies the approval's address."
  },
  {
    "key": "approvals.print",
    "title": "A participant prints an approval",
    "expected": "Print opens the browser's print dialog with a layout of its own for the approval's number, applicant, content and approval records, without the application's menus or buttons."
  },
  {
    "key": "approvals.start-form",
    "title": "An initiator starts an approval from its form",
    "expected": "/approvals/new shows the approvals the person may start as cards, found by name and narrowed by category. Choosing one opens its form at /approvals/new/<key>, beside the expected approval flow on a wide window. Both pages keep the same centered width, also while they load. Submitting it opens Started by me with the new request selected, and saving a draft keeps it under Drafts.",
    "permission": true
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
    "expected": "The same approval shows its current status and progress beside the list. The draft badge and submission form disappear without a refresh."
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
    "title": "A copied colleague marks a copy as read",
    "expected": "Opening a copy under Copied to me shows no vote buttons and leaves it unread. Mark as read moves it to Read and lowers the unread number; Mark as unread restores both. Only the recipient can change their copy, and neither action affects the approval decision.",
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
    "expected": "Whether the draft was opened from All or from Drafts, saving keeps the edited text and line quantities on the form, also when it is saved twice in a row, and creates no reviewer task. Submitting it right away gives the approver the edited values. Edits made after a save still ask before the applicant leaves."
  },
  {
    "key": "approvals.draft-delete",
    "title": "An applicant discards a draft",
    "expected": "The draft disappears from Started by me and its old link no longer opens it. On a wide window the next item in the list opens in its place."
  },
  {
    "key": "approvals.withdraw",
    "title": "An applicant withdraws a pending request",
    "expected": "The reviewer no longer has a pending task. The applicant sees the request as Withdrawn, with the form open for editing and Resubmit and Cancel request available. The applicant gets no notification of their own withdrawal."
  },
  {
    "key": "approvals.withdraw-and-resubmit",
    "title": "An applicant changes a withdrawn request and resubmits it",
    "expected": "The same request, with its number unchanged, starts a new round at the first step with the new values, and its Activity tab keeps the withdrawn round."
  },
  {
    "key": "approvals.withdraw-race",
    "title": "A reviewer decides on a request the applicant has just withdrawn",
    "expected": "Only the first action takes effect. The reviewer is told that the approval changed and sees its current state."
  },
  {
    "key": "approvals.to-revise",
    "title": "An applicant finds requests waiting for their changes",
    "expected": "Withdrawn and returned requests appear under Returned in Started by me, never in Waiting for me, and count in the Approval center's badge in the main menu. Opening one shows its editable form. It leaves the tab once the request is resubmitted, canceled or terminated."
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
    "key": "approvals.attachment-upload",
    "title": "A participant uploads supporting files for the current step",
    "expected": "Only applicants or pending reviewers with an editable attachment field can add files, including when revising a returned request.",
    "permission": true
  },
  {
    "key": "approvals.attachment-reuse",
    "title": "A reviewer reuses an existing file in another field",
    "expected": "A visible file can be saved in an editable field. Reusing a hidden file is refused without revealing its details.",
    "permission": true
  },
  {
    "key": "approvals.scoped-read",
    "title": "An integration reads approval documents with a scoped API key",
    "expected": "Only a key with document view access can read documents and timelines. It cannot use the owner’s personal lists, upload files or act on tasks.",
    "permission": true
  },
  {
    "key": "approvals.attachment",
    "title": "A participant opens a file attached to a request",
    "expected": "Participants can download files from visible fields, including replaced files in the history. Hidden files appear unavailable, even to copy recipients and past reviewers. A scoped API key needs document view permission to download a file, even when the owner participates.",
    "permission": true
  },
  {
    "key": "approvals.document-number",
    "title": "An applicant submits requests to an approval that numbers its documents",
    "expected": "A saved draft shows only its ID. The first submission takes the approval's next number, which the lists, the request's header, details and print, its title and its notifications show. Two people submitting at once get different numbers, and another approval counts on its own. A request that is returned and resubmitted, or rejected, keeps its number, and no later request gets it."
  },
  {
    "key": "approvals.document-number-search",
    "title": "A person finds a numbered request",
    "expected": "The number, or part of it in any case, and the original ID, with or without #, both find the request in the Approval center and in approval administration. Requests submitted before the approval had a number format still show and are found by their ID."
  }
]
```
