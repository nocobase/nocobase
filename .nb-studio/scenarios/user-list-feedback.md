---
function: User list with nothing to show
---

```json
[
  {
    "key": "users.no-match",
    "title": "An administrator searches for a user who does not exist",
    "expected": "The page says that no users match, without column headers, a zero count or pagination, and the search box and filters stay in place. Clear filters under the message resets them and brings the list back."
  },
  {
    "key": "users.load-failed",
    "title": "An administrator opens Users while the list cannot be loaded",
    "expected": "The page says that the users could not be loaded, shows no count or empty-list text, and does not offer Invite. Retry keeps the message on screen until the list loads, and then the users and Invite appear."
  }
]
```
