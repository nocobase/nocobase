---
function: "Personal settings"
---

```json
[
  {
    "key": "personal-settings.profile",
    "title": "A user updates their profile",
    "expected": "The account menu and reopened profile show the saved display name.",
    "permission": true
  },
  {
    "key": "personal-settings.change-password",
    "title": "A signed-in user changes their password",
    "expected": "The new password works on the next sign-in and the previous password is rejected.",
    "permission": true
  },
  {
    "key": "personal-settings.language",
    "title": "A user changes their display language",
    "expected": "The selected language persists when the user reloads and signs in again."
  },
  {
    "key": "personal-settings.appearance",
    "title": "A user changes the appearance setting",
    "expected": "The chosen theme is applied and remains selected after reload."
  }
]
```
