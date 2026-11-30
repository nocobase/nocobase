---
function: "Roles and permission inspection"
---

```json
[
  {
    "key": "roles.list",
    "title": "An administrator reviews configured roles",
    "expected": "The Roles page lists built-in and application roles with their scopes.",
    "permission": true
  },
  {
    "key": "roles.create",
    "title": "An administrator creates a role",
    "expected": "The new role appears in the role selector with the configured name and actions.",
    "permission": true
  },
  {
    "key": "roles.edit",
    "title": "An administrator changes a role's actions",
    "expected": "The Role page displays the saved actions and a user with that role can perform the newly granted action.",
    "permission": true
  },
  {
    "key": "roles.assign",
    "title": "An administrator assigns a role to an identified user",
    "expected": "The role's assignment list shows the intended user.",
    "permission": true
  },
  {
    "key": "roles.unassign",
    "title": "An administrator removes a role assignment",
    "expected": "The user loses the action that was granted solely by the removed assignment.",
    "permission": true
  },
  {
    "key": "roles.delete",
    "title": "An administrator deletes a disposable custom role",
    "expected": "The removed role is no longer selectable for assignment.",
    "permission": true
  },
  {
    "key": "roles.inspect",
    "title": "An administrator checks why a user can perform an action",
    "expected": "Permission Check displays the decision and identifies the matching grant or restriction for the selected user and record.",
    "permission": true
  },
  {
    "key": "roles.page-vs-operation",
    "title": "A member opens an allowed page with read-only data access",
    "expected": "The member can view the page and its permitted records with write controls unavailable.",
    "permission": true
  }
]
```
