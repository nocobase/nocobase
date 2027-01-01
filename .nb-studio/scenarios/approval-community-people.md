---
function: Community approval people by environment
---

```json
[
  {
    "key": "approvals.environment-people",
    "title": "A configurer replaces the default people of an approval in this environment",
    "expected": "With approvals versions env set, a candidate accepts its own initiators, approvers, handlers and CC recipients at any step, whatever flow.json names. The new people replace every default of that position, including an approval everyone could start. Clearing a list brings the default people back. Placeholders, fields of another kind of step and unknown users are refused.",
    "permission": true
  },
  {
    "key": "approvals.copy-frozen-version",
    "title": "A configurer changes the approver of a version that documents already use",
    "expected": "The used version refuses the change. approvals versions copy creates a candidate with the same definition and people, whose people can be changed. After a publisher uses it, new requests go to the new approver and earlier requests stay with theirs. Copying needs View with Configure or Design; someone who can only view is refused.",
    "permission": true
  },
  {
    "key": "approvals.inherit-environment-people",
    "title": "A new version is delivered to an environment that replaced some people",
    "expected": "The candidate keeps the people set in this environment for every step that still exists and drops those of removed steps. When the package changed a default that this environment still replaces, the version reports that step until its people are changed, kept or restored. Saving other steps does not end the report. Importing the package that is already running creates no candidate, even where a step it leaves to the environment goes to a role here."
  },
  {
    "key": "approvals.legacy-environment-scope",
    "title": "An administrator upgrades an application whose versions store user scopes",
    "expected": "Every version keeps the same initiators and approvers as before, including steps that combine a role with an environment scope. An approval open to everyone stays open even if an old scope is left behind. Restarting creates no extra candidate."
  },
  {
    "key": "approvals.step-applicant",
    "title": "An author has the applicant and a role review a step",
    "expected": "The package check reports no problem and the version can be used. Once a request reaches the step, both the applicant and the people with the role can handle it."
  },
  {
    "key": "approvals.import-missing-reference",
    "title": "A package names a department that does not exist in this environment",
    "expected": "The package is imported as a candidate that reports the missing department and cannot be used. After the people of that step are replaced, the version can be used. A role that only the package names and that does not exist here is a warning: Use this version stays available."
  },
  {
    "key": "approvals.people-in-place",
    "title": "A configurer changes the people of a step on the version page and restores the default",
    "expected": "The step shows the people in effect as cards, the applicant included, without a button to start editing. The applicant, roles, departments or other kinds of selection can be added or removed at approve, handle and CC steps. A complete change saves automatically: the page says Saved automatically, the step reads Modified in this environment, and the new people are there when the page is reopened. Restore default shows the original people first and brings them back. A step whose people the flow leaves to the environment offers no Restore default.",
    "permission": true
  },
  {
    "key": "approvals.people-start-everyone",
    "title": "A configurer limits who can start an approval that is open to everyone",
    "expected": "After choosing Only selected users and a department, only that department can start the approval. Choosing All users again opens it to everyone. An approval the flow limits offers no All users choice and says only the flow definition can allow it."
  },
  {
    "key": "approvals.people-adjust-used",
    "title": "A configurer copies a version that requests already use to change its people",
    "expected": "With no other draft, the used version is read-only: its steps show the people as text, without a button or a hint. Copy as new version in the warning at the top of the page, which says that only people can change in the new version, creates the copy at once and shows the same step, whose people can be changed directly. The version history says only people changed and names the version with the same flow. Requests in progress keep their people."
  },
  {
    "key": "approvals.people-publish-separately",
    "title": "A configurer without permission to publish opens the version in use",
    "expected": "With no other draft, the page offers Copy as new version at the top, shows the people of the steps as text, and has no Use this version. Someone who may also publish changes the version in use directly until a request has used it. A publisher puts the new version into use after a confirmation that requests in progress keep their version.",
    "permission": true
  },
  {
    "key": "approvals.people-continue-draft",
    "title": "A configurer continues an existing draft from a locked version",
    "expected": "At the top of a used version, or of the version in use for someone without permission to publish, the notice names the existing draft, or the imported version waiting to be used, and opens it. With several drafts it says how many there are, opens the latest and offers Version history. No version is created unless Copy as new version is chosen in the More actions menu. Someone who can only view sees neither the notice nor the copy.",
    "permission": true
  },
  {
    "key": "approvals.people-replace",
    "title": "A configurer replaces a person who left at every step that names them",
    "expected": "Replace people in the node list lists who is named and at which steps. After replacing, every such step, including who can start, names the new person, and roles, departments and other selections stay."
  },
  {
    "key": "approvals.people-phone",
    "title": "A configurer changes the people of a step on a phone",
    "expected": "The step's people are chosen and saved without the page scrolling sideways. Leaving with an unfinished selection asks before it is lost."
  },
  {
    "key": "approvals.people-finish-first",
    "title": "A publisher enables an approval while its people are still being changed",
    "expected": "Enable approval flow in the More menu and Use this version in the version history ask to finish the people changes first, and the approval stays as it was. After the selection is completed or removed, both work. Only looking at people never asks."
  },
  {
    "key": "approvals.people-leave-while-saving",
    "title": "A configurer leaves a step while a change of its people is still being saved",
    "expected": "While the page says Saving…, choosing another step or version, opening another page or closing the tab asks first. Staying keeps the change on the step: it is saved, or says it was not saved and offers Retry and Discard. Several quick changes are all there when the version is reopened, also after leaving for another version."
  }
]
```
