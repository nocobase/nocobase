---
function: Community approval management
---

```json
[
  {
    "key": "approvals.delivery-check",
    "title": "A designer checks a flow that queues a function without a delivery adapter",
    "expected": "The check reports FEATURE_UNAVAILABLE and the version cannot be used."
  },
  {
    "key": "approvals.required-function",
    "title": "An applicant submits a request whose required service call fails",
    "expected": "The approval and its business changes roll back even when the hook catches the error."
  },
  {
    "key": "approvals.community-rebuild-version",
    "title": "An administrator tries to use a historical approval version without a matching build",
    "expected": "The version does not become current and the administrator sees instructions to restore the approval to the repository and rebuild the application."
  },
  {
    "key": "approvals.community-running-upgrade",
    "title": "An approver completes a pending request after a Community upgrade",
    "expected": "The request follows its original approval rules and shows the final decision after the server restarts."
  },
  {
    "key": "approvals.community-version-flow",
    "title": "An administrator reviews the read-only flow of a repository-managed approval",
    "expected": "The version page looks like the Pro designer: the header shows the approval's mark and name with the version switcher, without any read-only label, and the tabs are Basic information, Form fields, Flow design, Notifications and Items. The Flow design tab draws the flow as a diagram from the applicant to the end, each step under its package name in the reader's language with who takes part, each condition with its branches side by side, their conditions and the Default branch, and a Node list view lists the same steps with those inside branches under their branch. Nothing inserts, adds, edits or deletes a step."
  },
  {
    "key": "approvals.community-step-settings",
    "title": "An administrator opens a step of the read-only flow to see its settings",
    "expected": "The applicant is chosen first. The empty assignee policy reads Fail when omitted or explicitly set to fail. Choosing an approve, handle or CC step on the diagram, or its row in the node list (including a step inside a branch, listed under its branch), shows the Pro designer's node panel beside it with every control disabled: who may start, drafts and the rules of the whole approval for the applicant; the people, the approval method, what else is allowed and comment requirements for a step, with its field permissions on the Fields tab; and the recipients of a CC step. A condition is viewed on the diagram only: choosing it there shows each branch's condition and number of steps; the node list has no row for a condition, and switching to the list with a condition chosen shows the applicant instead."
  },
  {
    "key": "approvals.community-fields-overview",
    "title": "An administrator reviews the form fields of a version",
    "expected": "The Form fields tab lists every field of the version as the Pro designer does, under its package title with its type, how the form shows it and whether it is required, nested fields under their field; a choice field lists its options under its name in the reader's language, such as Annual leave, Personal leave and Sick leave for the leave request's Leave type. The tab headings and texts are in the reader's language in each of the ten languages. Nothing on the tab adds, edits, imports or deletes a field."
  },
  {
    "key": "approvals.community-start-form",
    "title": "An administrator previews the default start form of a version",
    "expected": "The Start form view of the Form fields tab shows the approval's name over the default form the applicant gets: the fields the start step may see, in the start form's order, with their default values and required marks, and a note that the form is generated from the form fields and their permissions at the start step. A field the start step cannot see is not shown. Typing in the form saves nothing, and nothing on the tab adds, edits, imports or deletes a field."
  },
  {
    "key": "approvals.community-notifications-overview",
    "title": "An administrator reviews who is notified for a version",
    "expected": "The Notifications tab shows the same table as the Pro designer: the new task, copy, approved, rejected, returned and terminated events, each with its recipients, a checked box under each channel that sends it and where its text comes from; the reminder and missing assignee events Approvals Pro adds are not listed. Opening an event shows its title and body template for each channel with a preview, so opening Terminated shows the text the applicant gets when an administrator terminates the approval; where the application has customized a template, such as the new task's title, that text is shown, marked Application default, and the preview uses it, while the parts it leaves alone stay Built-in default. A version that sets its own channels says they take effect with Approvals Pro. The boxes are disabled, the templates cannot be edited, and there is no customize, insert variable, restore or copy action."
  },
  {
    "key": "approvals.community-basic-info",
    "title": "An administrator reviews the basic information of a version",
    "expected": "The Basic information tab shows the same sections as the Pro designer: the applicant instructions beside a preview of how the approval appears under Start an approval, who can start it with how many people can start it now, and the approval display with its title template, summary fields and todo preview. Every control is disabled and there is no Save, whatever the person's approval permissions."
  },
  {
    "key": "approvals.community-basic-frozen",
    "title": "An administrator opens a version that already has approvals",
    "expected": "The version is marked Used in the version switcher and history. Its page otherwise reads the same as one without approvals: no lock notice, no Copy as new version and no read-only label."
  },
  {
    "key": "approvals.community-pro-grants",
    "title": "An application that had Approvals Pro restarts with only the community approvals plugin",
    "expected": "The application starts and restarts with roles still granted the Approvals Pro handover action; the role editor lists it with a note that they take effect only with Approvals Pro, and the roles keep them.",
    "permission": true
  },
  {
    "key": "approvals.community-activate",
    "title": "An administrator uses another version",
    "expected": "After Use this version, a message says the version is now the current version and it is marked Current in the header's version switcher. A person without Manage approval flows sees no Use this version button.",
    "permission": true
  },
  {
    "key": "approvals.community-version-missing",
    "title": "An administrator opens a link to a version that does not exist",
    "expected": "The page says the version does not exist and offers a way back to the approval flows instead of an empty or loading page."
  },
  {
    "key": "approvals.community-version-delete",
    "title": "An administrator deletes an old version that nothing uses",
    "expected": "In Version history, Delete version on an older version that is neither current nor used by any approval asks for confirmation, and after confirming, that version is gone from the list while the others remain. A person without the delete permission sees no Delete version in the version's actions.",
    "permission": true
  },
  {
    "key": "approvals.community-version-delete-blocked",
    "title": "An administrator tries to delete a version that is still needed",
    "expected": "In Version history, Delete version is disabled for the current version, with the note to use another version first, and for a version used by an approval, with the note that it is referenced; both versions stay in the list."
  },
  {
    "key": "approvals.community-documents",
    "title": "An administrator reviews the approvals of one flow",
    "expected": "The Items tab lists the approvals submitted on the version being viewed, with the same table as approval management, and choosing All in the version filter lists those of every version. A person who may not view approvals sees no Items tab.",
    "permission": true
  },
  {
    "key": "approvals.community-manage-grant",
    "title": "An administrator grants a role the right to manage approvals",
    "expected": "In the role editor, Approvals lists Manage approvals next to View all approvals, labeled Sensitive, and no permission of the commercial edition appears. After saving, a person with that role sees Terminate on a running approval.",
    "permission": true
  },
  {
    "key": "approvals.community-terminate",
    "title": "An approval manager terminates a running approval",
    "expected": "On the approval page, Terminate is never shown as a button in the header or in the phone's bottom bar, even when few other actions are available: it appears, in a warning color, only after opening More actions in the header on a desktop or More in the bottom bar on a phone. Terminate asks for a reason and cannot be confirmed without one, and canceling leaves the approval unchanged. After confirming, the approval shows Terminated, its history records the termination with the reason, and the applicant is notified. A person who may only view all approvals, or an ordinary approver, sees no Terminate in any menu and is refused if they try anyway.",
    "permission": true
  },
  {
    "key": "approvals.community-admin-action",
    "title": "An approval manager runs an administrator action on a running approval",
    "expected": "On an approval whose step enables a custom action for administrators, a person who may manage approvals sees the action on the approval, and after running it the activity shows the entry with what was entered. A person who may only view all approvals sees no such action, and running it anyway is refused.",
    "permission": true
  },
  {
    "key": "approvals.community-transfer-own",
    "title": "An assignee reviews an open task in Community",
    "expected": "The task shows the available decisions without Transfer. The transfer endpoint returns 404 for both assignees and administrators.",
    "permission": true
  },
  {
    "key": "approvals.community-transfer-history",
    "title": "A participant reviews a previous transfer after Pro is removed",
    "expected": "The timeline names the original assignee and recipient for the transfer."
  },
  {
    "key": "approvals.community-delete-source",
    "title": "An administrator deletes a flow managed in Git",
    "expected": "The confirmation warns that the next startup imports the flow again if its directory remains in Git."
  },
  {
    "key": "approvals.community-options",
    "title": "A developer checks available roles and hook data with the Community CLI",
    "expected": "The options command lists roles and members, and data:options lists available connections, operations, collections, and fields."
  },
  {
    "key": "approvals.community-api-key",
    "title": "An integration works with Community approval flows through an API key",
    "permission": true,
    "expected": "A key with permission to view flows returns the flow list. A key given Delete flows or Manage approvals can also delete a flow or terminate a running approval. A key without the permission receives an access denial."
  },
  {
    "key": "approvals.community-agent",
    "title": "An administrator gives a custom agent approval permissions in Community",
    "permission": true,
    "expected": "Approval permissions can be selected for an agent, and none that is sensitive or high risk is selected automatically. An agent given View flows and Delete flows deletes an unused flow when the person it works for holds both, and is refused when either of them lacks one. An agent that follows its person can read flows but is refused deleting or enabling one. No agent can start or approve a request. The Skill library has no automatically installed approval skills."
  },
  {
    "key": "approvals.community-terminate-source",
    "title": "An auditor tells whether an agent or a person terminated an approval",
    "expected": "After a person terminates one running approval and an agent working for that person terminates another, both given Manage approvals, the event list of each approval (GET /api/approvalFlows/documents/{id}/events) names that person as the actor of the terminate event. Its viaAgent is true for the approval the agent terminated and false for the one the person terminated. The activity on both approval pages shows the person's name and the reason, without marking the agent.",
    "permission": true
  },
  {
    "key": "approvals.pages",
    "title": "A person opens approval management according to their permissions",
    "expected": "Users with flow access can open Flows. Users with document access can open Items. Users without either permission cannot open approval management.",
    "permission": true
  },
  {
    "key": "approvals.designer-version-path",
    "title": "An administrator switches between published versions",
    "expected": "The selected version opens on the same tab with its version number in the address."
  },
  {
    "key": "approvals.designer-version-link",
    "title": "An administrator opens a shared link to one version of a flow",
    "expected": "A link to /settings/approvals/flows/<key>/<version> opens that version, not the current one, on its default tab, and the address then ends with that tab."
  },
  {
    "key": "approvals.community-flow-card",
    "title": "A community edition administrator opens a flow from its card on a phone",
    "expected": "Open on the flow card displays the current version on the phone."
  },
  {
    "key": "approvals.disable",
    "title": "An administrator disables submissions",
    "expected": "The form disappears from Start an approval and reviewers can finish existing requests.",
    "permission": true
  },
  {
    "key": "approvals.version-people",
    "title": "An administrator assigns people to an eligible version",
    "expected": "The version shows the saved assignments after reopening and resolves the missing reviewers.",
    "permission": true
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
    "key": "approvals.plugin-stop",
    "title": "An applicant withdraws a request while a plugin is waiting",
    "expected": "The request stays withdrawn after the plugin reports completion."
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
    "key": "approvals.reenable-used",
    "title": "An administrator re-enables a previously used approval with only built-in steps and no scripts",
    "expected": "The approval accepts submissions again even if a department referenced by a reviewer condition was removed."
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
