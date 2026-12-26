---
function: Data rules and role permissions with nothing to show
---

```json
[
  {
    "key": "roles.list-empty",
    "title": "An administrator opens Roles while there is no role",
    "expected": "One message on the page says there is no data yet, without a search box, a role select or an empty editor beside it. New role appears once, in the page header before Refresh, and opens the dialog for the first role."
  },
  {
    "key": "roles.list-load-failed",
    "title": "An administrator opens Roles while the roles cannot be loaded",
    "expected": "One message on the page says the roles could not be loaded and offers Retry, without a search box, a role select, an empty editor or New role. After Retry succeeds, the roles and the first role's permissions appear."
  },
  {
    "key": "roles.rules-empty",
    "title": "An administrator opens a kind of data rule before any rule exists",
    "expected": "Default access, Sharing rules and Restriction rules each say that there are none yet and what one does, without a search box, column headers or a zero count. The button for a new rule appears once, in the page header before Refresh, and stays there once rules exist."
  },
  {
    "key": "roles.rules-load-failed",
    "title": "An administrator opens a kind of data rule while the rules cannot be loaded",
    "expected": "The page says the rules could not be loaded and why, offers Retry and shows neither the empty-list text nor the button for a new rule. After Retry succeeds, the rules and the button appear."
  },
  {
    "key": "roles.permissions-no-match",
    "title": "An administrator searches the permissions of a role for something that is not there",
    "expected": "Page access, Business operations and System settings each say nothing matches and keep the search box and filters; Clear filters resets both and lists every row again."
  }
]
```
