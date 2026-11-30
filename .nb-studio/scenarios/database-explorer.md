---
function: "Database Explorer"
---

```json
[
  {
    "key": "database-explorer.browse",
    "title": "An administrator opens a collection in Database Explorer",
    "expected": "The selected database and collection show the permitted fields and records.",
    "permission": true
  },
  {
    "key": "database-explorer.inspect-record",
    "title": "An administrator opens one collection record",
    "expected": "The record preview shows the selected record's field values and relationships.",
    "permission": true
  },
  {
    "key": "database-explorer.access",
    "title": "Only a role with Database Explorer access browses data tables",
    "expected": "An identity holding Database Explorer access opens System settings › System › Database Explorer and browses tables and their records read-only. A member without it does not see the entry, its URL shows \"Access denied\", and every Database Explorer API answers 403 without revealing table names.",
    "permission": true
  }
]
```
