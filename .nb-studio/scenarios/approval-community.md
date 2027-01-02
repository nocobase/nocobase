---
function: Community approval management
---

```json
[
  {
    "key": "approvals.terminate-skip-hooks",
    "title": "An approval manager terminates a request after a hook fails",
    "expected": "After termination fails, only a manager can choose to skip hooks and sees a warning that their business logic will not run. The request ends, pending tasks close, the applicant receives a notification, and the timeline and audit log show the manager, reason, and skipped hooks.",
    "permission": true
  },
  {
    "key": "approvals.retry-decision",
    "title": "An approver submits the same decision twice at once",
    "expected": "Both submissions with the same request ID show the same successful result, with one decision in the timeline and one notification. A competing decision with a different request ID asks the approver to refresh."
  },
  {
    "key": "approvals.delete-drafts",
    "title": "An administrator deletes a flow with unsubmitted drafts",
    "expected": "The confirmation explains that drafts and attachments will be deleted. After confirmation, the flow and its drafts disappear and the attached files are no longer available."
  },
  {
    "key": "approvals.delete-submitted",
    "title": "An administrator tries to delete a flow with submitted requests",
    "expected": "Deletion is blocked and the submitted requests remain available."
  },
  {
    "key": "approvals.unknown-feature",
    "title": "A developer checks a flow with a misspelled option or value",
    "expected": "The validation message names the option or value and explains that it is unknown or unavailable from the installed plugins."
  },
  {
    "key": "approvals.preflight",
    "title": "A developer checks a package before deployment",
    "expected": "The check reports validation results without adding a candidate, even with automatic imports enabled. A business relation or nested snapshot that points to an internal or extension-reserved collection is flagged as MODEL_INVALID. Only check is available under approvals in the deployment CLI."
  },
  {
    "key": "approvals.remote-enable",
    "title": "A publisher selects the version for new requests in Approval management",
    "expected": "After confirmation, approvals get shows the reviewed version as current. Sessions, Agents and scoped keys can publish with View and Publish approval flows. Design permission alone cannot change the version.",
    "permission": true
  },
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
    "expected": "The version page looks like the Pro designer: the header shows the approval's name without its icon, with the version switcher and the category in the row below and the actions on the right, without any read-only label, and the tabs are Basic info, Fields, Flow, Display, Notifications and Items, in one row that does not scroll sideways on a 1024 px wide window in any of the twelve languages; Items is missing for someone who may not view approvals. There is no Print tab. The Flow tab draws the flow as a diagram from the applicant to the end, each step under its package name in the reader's language with who takes part, each condition with its branches side by side, their conditions and the Default branch, and a Node list view lists the same steps with those inside branches under their branch. Nothing inserts, adds, edits or deletes a step."
  },
  {
    "key": "approvals.community-step-settings",
    "title": "An administrator opens a step of a repository-managed flow to see its settings",
    "expected": "On a wide desktop the applicant is chosen first. The empty assignee policy reads Fail when omitted or explicitly set to fail. Choosing an approve, handle or CC step on the diagram, or its row in the node list (including a step inside a branch, listed under its branch), shows the Pro designer's node panel beside it with its rules as plain text and no disabled control: who may start, drafts and the rules of the whole approval for the applicant; the people, the approval method, what else is allowed and comment requirements for a step, with its field permissions on the Fields tab; and the recipients of a CC step. A condition is viewed on the diagram only: choosing it there shows each branch's condition and number of steps; the node list has no row for a condition, and switching to the list with a condition chosen shows the applicant instead. Where the panel does not fit beside the flow, nothing is open or stacked under it at first; choosing any step, the applicant, a condition or the end opens its settings in a sheet: from the bottom over a dimmed page on a phone, closed by the close button, Done, a tap outside or Back, and from the right without dimming in a narrow desktop window. While a change of people is unfinished, closing the sheet asks first, and Stay keeps the sheet and the change."
  },
  {
    "key": "approvals.community-fields-overview",
    "title": "An administrator reviews the form fields of a version",
    "expected": "The Fields tab lists every field of the version as the Pro designer does, under its package title with its type, how the form shows it and whether it is required, nested fields under their field; a choice field lists its options under its name in the reader's language, such as Annual leave, Personal leave and Sick leave for the leave request's Leave type. The tab headings and texts are in the reader's language in each of the twelve languages. Nothing on the tab adds, edits, imports or deletes a field."
  },
  {
    "key": "approvals.community-start-form",
    "title": "An administrator previews the default start form of a version",
    "expected": "The Start form view of the Fields tab shows the approval's name over the default form the applicant gets: the fields the start step may see, in the start form's order, with their default values and required marks, and a note that the form is generated from the form fields and their permissions at the start step. A field the start step cannot see is not shown. Typing in the form saves nothing, and nothing on the tab adds, edits, imports or deletes a field."
  },
  {
    "key": "approvals.community-notifications-overview",
    "title": "An administrator reviews who is notified for a version",
    "expected": "The Notifications tab, which an old link to the notifications section of the version's settings also opens, shows the delivery channels card with every enabled notification channel that can reach individual people as read-only tags, and No available channels when there is none; a disabled channel and a group robot are not listed. It also shows a sentence saying that the approval follows the application defaults, a Manage global templates link, and the new task, copy, approved, rejected, returned and terminated events; the reminder and missing assignee events Approvals Pro adds are not listed. Choosing an event opens a drawer with its recipients and a preview of its text, which can be switched between channels and languages, so choosing Terminated shows the text the applicant gets when an administrator terminates the approval. Where the application has customized a template, such as the new task's title, the preview uses that text. A version that sets its own channels says they take effect with Approvals Pro. The tab has no radio button, checkbox, custom rules section, Add custom rule or Save rule, and Edit global default opens the notification's template in System settings. After a template or a channel is changed there, going back shows the new text and channels without reloading the page."
  },
  {
    "key": "approvals.community-basic-info",
    "title": "An administrator reviews the basic information of a version",
    "expected": "The Basic info tab is marked Read-only and shows the approval's icon, name, category and applicant instructions beside a read-only preview of how the approval appears under Start an approval, with a one-line initiator summary at the bottom of the preview linking to the Applicant node in the Flow tab. The link reads Edit in Flow, Set in Flow when nobody can start the approval yet, or View in Flow when the person cannot change who can start it. Nothing on the tab can be changed."
  },
  {
    "key": "approvals.community-display",
    "title": "An administrator reviews how a version's approvals are displayed",
    "expected": "The Display tab shows the title template, the document number format and the summary fields as text, without a control that changes them, beside a preview of the approval in the to-do list; from a 1024 px wide window up the preview sits on the right and stays in view while scrolling, and on a phone it comes below. Old links to the version's settings, or to the display or print section of its basic information, open this tab."
  },
  {
    "key": "approvals.community-basic-frozen",
    "title": "An administrator opens a version that already has approvals",
    "expected": "The version is marked Used in the version switcher and history. For someone who may configure approvals, the top of the page says it can no longer change and offers Copy as new version, or opens the latest draft when the approval already has one, and each step shows its people as text, without a button or another hint. Someone who can only view sees the same people without the notice or the copy.",
    "permission": true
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
    "expected": "After Use this version, a message says the version is now the current version and it is marked Current in the header's version switcher. A person without Publish approval flows sees no Use this version button.",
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
    "expected": "The Items tab carries no count of its own and lists the approvals of every version, including those still running on an older version after a newer one is in use, with the same table as approval management. Each approval names its version, in the table on a desktop and on its card on a phone. Choosing a version in the version filter lists only that version's approvals, and choosing All versions lists all of them again. A person who may not view approvals sees no Items tab.",
    "permission": true
  },
  {
    "key": "approvals.times-follow-language",
    "title": "An approval manager reads approval times in English and in Chinese",
    "expected": "Flows, Items and an approval's own page show times and dates the way the interface language writes them, such as Dec 23, 08:49 AM in English and 12月23日 08:49 in Chinese. A title cut short in Items reads in full on hover."
  },
  {
    "key": "approvals.community-manage-grant",
    "title": "An administrator grants a role the right to manage approvals",
    "expected": "In the role editor, System settings → Approvals lists Manage approvals next to View all approvals, labeled Sensitive, and no permission of the commercial edition is offered except the retained handover action, marked as taking effect only with Approvals Pro. After saving, a person with that role sees Terminate on a running approval.",
    "permission": true
  },
  {
    "key": "approvals.community-role-review",
    "title": "An administrator reviews the approval permissions about to be added to a role",
    "expected": "Approval permissions appear only under System settings → Approvals, not under Business operations. Granting Manage approval flows also selects View. Manage is sensitive. Code, Publish, and page access stay off.",
    "permission": true
  },
  {
    "key": "approvals.community-items-only-role",
    "title": "An administrator gives a role approval management for viewing approvals only",
    "expected": "After turning on only View all approvals for an empty role and choosing Open the page, the role holds Allow access and View all approvals and nothing else: View approval flows stays off, the role editor shows no warning that the page opens empty, and Permission check reports no empty page for a person with that role.",
    "permission": true
  },
  {
    "key": "approvals.community-terminate",
    "title": "An approval manager terminates a running approval",
    "expected": "On the approval page, Terminate is never shown as a button in the header or in the phone's bottom bar, even when few other actions are available: it appears, in a warning color, only after opening More actions in the header on both desktop and phone. Terminate asks for a reason and cannot be confirmed without one, and canceling leaves the approval unchanged. After confirming, the approval shows Terminated, its history records the termination with the reason, and the applicant is notified. A person who may only view all approvals, or an ordinary approver, sees no Terminate in any menu and is refused if they try anyway.",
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
    "key": "approvals.remote-commands",
    "title": "A person or agent lists remote approval commands",
    "permission": true,
    "expected": "The Community command list offers up to 13 commands according to permissions and omits version activation and submission changes."
  },
  {
    "key": "approvals.remote-settings",
    "title": "A publisher closes submissions in Approval management",
    "permission": true,
    "expected": "The overview shows submissions closed and a new settings revision. Agents, scoped API keys, service account keys and stale revisions cannot override the change."
  },
  {
    "key": "approvals.preserve-closed",
    "title": "A publisher selects a new version while keeping submissions closed",
    "expected": "When the publisher leaves submissions disabled, the selected version becomes current and the closed flow stays closed."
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
    "expected": "Approval permissions can be selected for an agent, and none that is sensitive or high risk is selected automatically. An agent given View flows and Delete flows deletes an unused flow when the person it works for holds both, and is refused when either of them lacks one. An agent that follows its person's business permissions takes no approval permission and is refused reading flows. An agent given View all approvals and Manage approvals can look people up. No agent can start or approve a request. The Skill library has no automatically installed approval skills."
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
    "expected": "With Allow access on for System settings → Approvals, a person who may view flows lands on Flows and one who may only view all approvals lands on Items. With Allow access alone, the page says there is nothing to view yet and names the permissions to ask for. Without Allow access, the menu entry is absent and a direct link shows Access denied.",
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
    "expected": "Tapping the flow card or its title displays the current version on the phone."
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
    "expected": "The page lists the steps that have no one to handle them, and Use this version is unavailable. Following a step's link and saving people there removes it from the list. After the last one, a publisher can use the version.",
    "permission": true
  },
  {
    "key": "approvals.reenable-used",
    "title": "An administrator re-enables a previously used approval with only built-in steps and no scripts",
    "expected": "The approval accepts submissions again even if a department referenced by a reviewer condition was removed."
  },
  {
    "key": "approvals.community-people-described",
    "title": "An administrator reads whom a step names on the read-only flow",
    "expected": "For a step assigned to the leaders of the department two levels above the applicant's, the diagram, the node list and the step's settings all read \"Leaders of the applicant's level-2 parent department\". A step assigned to chosen departments names those departments."
  },
  {
    "key": "approvals.community-people-found",
    "title": "An applicant sees how the people of a step were found",
    "expected": "When a step chosen by the applicant's department is reached, the activity has a line \"handlers found\" for it with the applicant, their department, the department reached and its level, and the people found. A department passed because it has no leader is marked \"no leader\". People who may manage approvals see the same line. Other participants do not.",
    "permission": true
  },
  {
    "key": "approvals.documents-no-match",
    "title": "An approval manager opens Items when no approval is in progress",
    "expected": "The page says there are none under the current tab and filters, which stay in place. With filters set, Clear filters under the message resets them; it never says that no approval was ever submitted while other tabs hold some."
  },
  {
    "key": "approvals.flows-load-failed",
    "title": "An approval manager opens Flows while they cannot be loaded",
    "expected": "The page says the flows could not be loaded and offers Retry, without the guide for the first approval flow or a button to create one. After Retry succeeds the flows appear."
  }
]
```
