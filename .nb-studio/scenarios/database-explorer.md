---
function: Database Explorer
---

```json
[
  {
    "key": "database-explorer.browse",
    "title": "An administrator opens a table in Database Explorer",
    "expected": "The selected connection and table show the table's comment, its fields with their descriptions, types, defaults and other attributes, and its indexes and unique and check constraints.",
    "permission": true
  },
  {
    "key": "database-explorer.view-sql",
    "title": "An administrator reads the SQL behind a view",
    "expected": "Opening a view shows its definition as read-only SQL with its original indentation, a Copy SQL button that copies it, and a way to unfold a long statement."
  },
  {
    "key": "database-explorer.physical",
    "title": "An administrator inspects how the database stores a table",
    "expected": "Switching a table to Physical structure shows its columns with native types, nullability and defaults, its foreign keys with their delete and update actions, and its indexes; the logical definition stays the default view."
  },
  {
    "key": "database-explorer.refresh",
    "title": "An administrator sees a schema change made outside the application",
    "expected": "After a column or table is added directly in the database, pressing Refresh shows it in the table list and in the open table without restarting the application. Refresh is the last icon button in the page header, named and tooltipped \"Refresh\" on hover and keyboard focus; its icon spins and further presses do nothing until the table list, the open table and its physical structure have all been read again, and it can be pressed again after they load or fail."
  },
  {
    "key": "database-explorer.narrow-panel",
    "title": "An administrator browses fields with the sidebar or Agent panel open",
    "expected": "When the detail panel is narrow, fields switch to a compact list and no column heading overlaps another; on a phone the tables and a table's fields show one at a time with a way back."
  },
  {
    "key": "database-explorer.access",
    "title": "A member browses database structures within their role",
    "expected": "Page access opens Database Explorer but reveals no table names without Read. Read alone lets an authorized key list connections without granting a menu entry. A member with both sees the read-only tables and fields.",
    "permission": true
  },
  {
    "key": "database-explorer.table-no-match",
    "title": "A developer searches a connection for a table that does not exist",
    "expected": "The table list says nothing matches and keeps the search box; Clear filters empties it and lists every table again."
  },
  {
    "key": "database-explorer.load-failed",
    "title": "A developer opens the database page while the connections cannot be loaded",
    "expected": "The page says the connections could not be loaded, with Retry under the message. After Retry succeeds the connections and tables appear."
  }
]
```
