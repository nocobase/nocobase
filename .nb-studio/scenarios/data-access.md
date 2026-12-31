---
function: Default access, sharing, and restrictions
---

```json
[
  {
    "key": "data-rules.picker-access",
    "title": "A rule editor selects a readable record",
    "expected": "Default access, sharing, and restriction rule pickers show only readable records and fields from eligible tables. The total excludes inaccessible records.",
    "permission": true
  },
  {
    "key": "data-access.default-create",
    "title": "An administrator adds a default access rule",
    "expected": "The rule's eligible users can read records that match the saved rule.",
    "permission": true
  },
  {
    "key": "data-access.table-scopes",
    "title": "An administrator selects a default scope for a data table",
    "expected": "Read, Update, and Delete offer creator and owner scopes only when the table has the corresponding fields."
  },
  {
    "key": "data-access.unsupported-scope",
    "title": "An administrator saves a data rule that requires a missing field",
    "expected": "The error identifies the invalid scope and the previous access remains in effect.",
    "permission": true
  },
  {
    "key": "data-access.sharing-recipients",
    "title": "An administrator saves a sharing rule without recipients",
    "expected": "A recipient error prevents creation or replacement of the rule, and the list stays unchanged."
  },
  {
    "key": "data-access.subjects-load-more",
    "title": "An administrator applies a data rule to someone beyond the first 20 people",
    "expected": "With more than 20 users, clicking anywhere in a sharing or restriction rule's Shared with or Applies to box opens a list in place, without a second dialog, that shows 20 people with Load more (20 of N) at the bottom; loading more appends further people, a search starts again from the first page, and every picked person appears at once as a chip with their name."
  },
  {
    "key": "data-rules.required-marks-create",
    "title": "An administrator sees which fields a new data rule requires",
    "expected": "In the new Default access, sharing rule, and restriction rule drawers, Business object, Shared with, and Applies to show a red asterisk, and assistive technology announces each of them as required. Reason (optional) has no asterisk."
  },
  {
    "key": "data-rules.required-marks-edit",
    "title": "An administrator sees which fields an existing data rule requires",
    "expected": "Reopening a saved sharing rule or restriction rule shows the same red asterisks on Business object and on Shared with or Applies to, and assistive technology announces the people field as required."
  },
  {
    "key": "data-access.default-edit",
    "title": "An administrator changes a default access rule",
    "expected": "Eligible users can read records under the new rule criteria.",
    "permission": true
  },
  {
    "key": "data-access.default-delete",
    "title": "An administrator removes a default access rule",
    "expected": "Users who relied solely on that default rule lose the affected access.",
    "permission": true
  },
  {
    "key": "data-access.sharing-create",
    "title": "An administrator shares matching records with another role",
    "expected": "A user with the intended role can read a record covered by the sharing rule.",
    "permission": true
  },
  {
    "key": "data-access.sharing-edit",
    "title": "An administrator changes who can use a sharing rule",
    "expected": "The saved sharing rule lists the new recipients and applies to them.",
    "permission": true
  },
  {
    "key": "data-access.sharing-delete",
    "title": "An administrator removes a sharing rule",
    "expected": "A former recipient who relied on that rule cannot read the shared record.",
    "permission": true
  },
  {
    "key": "data-access.restriction-create",
    "title": "An administrator limits which records a role can access",
    "expected": "The role's user can read the record within the configured restriction.",
    "permission": true
  },
  {
    "key": "data-access.restriction-edit",
    "title": "An administrator changes the scope of a restriction",
    "expected": "The user sees only records inside the newly saved scope.",
    "permission": true
  },
  {
    "key": "data-access.restriction-delete",
    "title": "An administrator removes a restriction rule",
    "expected": "An otherwise permitted record becomes visible to the affected user again.",
    "permission": true
  },
  {
    "key": "data-rules.kind-visibility",
    "title": "A role sees only the kinds of data rule it may read",
    "expected": "A role with access to the Restriction rules page and its View action sees only that tab and cannot create rules. A member without page access sees no Data rules tab.",
    "permission": true
  },
  {
    "key": "data-rules.key-denial",
    "title": "An administrator decides which API keys manage data rules",
    "expected": "An API key reads or changes default access, sharing or restrictions only when it was given that action. A Same as me key does what its owner can, including the high-risk creating, editing and deleting of rules.",
    "permission": true
  },
  {
    "key": "data-rules.ejected-access",
    "title": "An administrator maintains rules through previously ejected routes after an upgrade",
    "expected": "An administrator with View and Edit can still read and update rules, but cannot create or delete them. A Same as me key is allowed and refused exactly what its owner is through these routes.",
    "permission": true
  },
  {
    "key": "data-rules.specific-records",
    "title": "An administrator shares specific records",
    "expected": "Reopening the rule shows the same selected records. The recipient can read those records within the applicable restrictions.",
    "permission": true
  },
  {
    "key": "data-rules.wide-default",
    "title": "An administrator checks whether a narrower role scope will limit access",
    "expected": "Both Default access and the matching role action warn that a narrower role scope cannot override an all-records default."
  },
  {
    "key": "data-rules.user-directory",
    "title": "A manager views their permitted user directory",
    "expected": "A manager with View users sees their own account, department, and shared accounts except those excluded by restrictions. A role without View users cannot list accounts.",
    "permission": true
  },
  {
    "key": "data-rules.protected-reset",
    "title": "A manager resets a password under a restriction",
    "expected": "The manager can reset an eligible colleague’s password while protected and executive accounts remain unchanged.",
    "permission": true
  },
  {
    "key": "data-rules.find-rule",
    "title": "An administrator locates a rule by name on a phone",
    "expected": "The filtered list shows matching rules in the selected order with a readable sort field."
  },
  {
    "key": "data-rules.edit-recovery",
    "title": "An administrator corrects an invalid rule draft",
    "expected": "The editor keeps unsaved values visible for correction without offering to reload the rule."
  },
  {
    "key": "data-rules.retry-subjects",
    "title": "An administrator retries a failed recipient lookup",
    "expected": "Retry restores the list of available recipients without losing the rest of the sharing rule."
  },
  {
    "key": "data-rules.directory-options",
    "title": "An administrator chooses a user scope supported by the directory",
    "expected": "Role and data rule editors always offer My account. My department appears only when a person has a department, and Non-protected accounts appears only when a person is protected or marked as an executive."
  },
  {
    "key": "data-access.rule-retry",
    "title": "An administrator retries a rule change after losing the response",
    "expected": "Retrying a sharing or restriction rule submission with the same operation key returns the original result without applying the change again.",
    "permission": true
  },
  {
    "key": "data-access.subjects-coverage",
    "title": "An administrator applies a rule to everyone and to one person",
    "expected": "All signed-in users is listed above the people and can be picked together with them. With both picked, the line under the box says that All signed-in users already covers the others, including people added later, and that the others stay in the rule and take effect on their own once it is removed; removing it leaves the rule applying to the remaining person only."
  },
  {
    "key": "data-access.scope-after-object",
    "title": "An administrator starts a rule before choosing a business object",
    "expected": "Until a business object is chosen, the drawer shows one plain line saying that choosing one lets the data scope of each operation be set; the operations and their scopes appear after choosing."
  }
]
```
