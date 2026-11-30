---
function: "Default access, sharing, and restrictions"
---

```json
[
  {
    "key": "data-access.default-create",
    "title": "An administrator adds a default access rule",
    "expected": "The rule's eligible users can read records that match the saved rule.",
    "permission": true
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
  }
]
```
