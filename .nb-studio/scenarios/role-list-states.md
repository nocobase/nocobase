---
function: Data rules and role permissions with nothing to show
---

```json
[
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
