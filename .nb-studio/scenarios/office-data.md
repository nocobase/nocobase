---
function: "Office data request examples"
---

```json
[
  {
    "key": "office-data.create",
    "title": "A coordinator creates a data request",
    "expected": "The list shows the new data request in its initial state.",
    "permission": true
  },
  {
    "key": "office-data.edit",
    "title": "A coordinator updates a data request",
    "expected": "The detail shows the saved request information.",
    "permission": true
  },
  {
    "key": "office-data.advance",
    "title": "A coordinator advances a data request",
    "expected": "The request history records the requested transition and state.",
    "permission": true
  },
  {
    "key": "office-data.create-extraction",
    "title": "A coordinator creates a data extraction for a request",
    "expected": "The extraction is associated with the selected data request.",
    "permission": true
  },
  {
    "key": "office-data.edit-extraction",
    "title": "A coordinator updates a data extraction",
    "expected": "The extraction displays the saved information.",
    "permission": true
  },
  {
    "key": "office-data.advance-extraction",
    "title": "An authorized user advances a data extraction",
    "expected": "The selected extraction displays its updated lifecycle state.",
    "permission": true
  },
  {
    "key": "office-data.schedule",
    "title": "An operator runs the office flows sample schedule",
    "expected": "The resulting scheduled work appears in its intended queue.",
    "permission": true
  }
]
```
