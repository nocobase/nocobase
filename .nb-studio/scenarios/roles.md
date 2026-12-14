---
function: Roles and permission inspection
---

```json
[
  {
    "key": "roles.list",
    "title": "An administrator reviews configured roles",
    "expected": "The Roles page lists built-in and application roles with their scopes. Non-root administrators see controls to create, edit, delete, and assign custom roles only for the actions they have been granted.",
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
    "key": "roles.directory-read",
    "title": "An administrator grants a role read-only access to the user directory",
    "expected": "View users is labeled Sensitive and can be selected without a high-risk confirmation. The saved role shows View users enabled with account management actions still off.",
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
  },
  {
    "key": "roles.read-only-viewer",
    "title": "A role that may only view permission sets opens them read-only",
    "expected": "An identity holding only Permission sets · View sees Permission management and can open each role's grants, but no create, save, delete or assign controls are offered; /settings/roles/create shows \"Access denied\", and a change sent directly to the API is refused with 403 and leaves the role unchanged. A member without the grant does not see Permission management at all.",
    "permission": true
  },
  {
    "key": "roles.grant-takes-effect",
    "title": "A member gains and loses a page when an administrator changes their role",
    "expected": "After the administrator gives the member a role that grants a settings item (for example Plugins · View), the member sees that page in System settings after reloading and can open it. After the role is removed again, the entry disappears and the page's URL shows \"Access denied\"; the member's other pages are unaffected.",
    "permission": true
  },
  {
    "key": "roles.root-protection",
    "title": "The root role cannot be lost or handed out by mistake",
    "expected": "Removing the last active assignment of the root role is refused with an explanation that it is the last assignment, and the administrator keeps full access. The root role cannot be assigned or removed from User management (it is refused as a protected role), and the built-in member role cannot be made unrestricted.",
    "permission": true
  },
  {
    "key": "roles.permission-check-root-only",
    "title": "Only an unrestricted administrator opens the permission check",
    "expected": "The root administrator sees the Permission check tab and can inspect what an identity may do. An identity holding every Permission sets action but not unrestricted access does not see the tab, its URL shows \"Access denied\", and the inspector API answers 403.",
    "permission": true
  }
]
```
