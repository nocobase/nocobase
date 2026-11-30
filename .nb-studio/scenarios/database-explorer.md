---
function: Database Explorer
---

# Database Explorer

```json
[
  {
    "key": "database-explorer.access",
    "title": "Only a role with Database Explorer access browses data tables",
    "expected": "An identity holding Database Explorer access opens System settings › System › Database Explorer and browses tables and their records read-only. A member without it does not see the entry, its URL shows \"Access denied\", and every Database Explorer API answers 403 without revealing table names.",
    "permission": true
  }
]
```
