---
function: "Personal API keys"
---

```json
[
  {
    "key": "api-keys.list",
    "title": "A user reviews their personal keys",
    "expected": "The personal key list shows keys belonging to the signed-in user.",
    "permission": true
  },
  {
    "key": "api-keys.create",
    "title": "A user creates a personal key with selected access",
    "expected": "The issued key can read the resource covered by its scope.",
    "permission": true
  },
  {
    "key": "api-keys.scoped-access",
    "title": "A user calls the API with a limited key",
    "expected": "Requests within scope return the permitted data while requests outside scope are denied.",
    "permission": true
  },
  {
    "key": "api-keys.rotate",
    "title": "A user rotates a personal key",
    "expected": "The new key works and the previous key stops authenticating.",
    "permission": true
  },
  {
    "key": "api-keys.revoke",
    "title": "A user revokes a personal key",
    "expected": "The removed key no longer authenticates API requests.",
    "permission": true
  }
]
```
