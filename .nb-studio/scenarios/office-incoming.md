---
function: "Office incoming document examples"
---

```json
[
  {
    "key": "office-incoming.create",
    "title": "A staff member registers incoming material",
    "expected": "The incoming list shows the new entry with its submitted title.",
    "permission": true
  },
  {
    "key": "office-incoming.edit",
    "title": "A staff member edits incoming material",
    "expected": "The selected entry shows the revised details after reload.",
    "permission": true
  },
  {
    "key": "office-incoming.advance",
    "title": "An authorized user advances an incoming item",
    "expected": "The selected item shows the new workflow state and activity.",
    "permission": true
  },
  {
    "key": "office-incoming.add-row",
    "title": "A staff member adds a row to incoming material",
    "expected": "The intended document displays the new row.",
    "permission": true
  },
  {
    "key": "office-incoming.add-management-row",
    "title": "A manager adds a management row",
    "expected": "The management table shows the saved row for the chosen document.",
    "permission": true
  },
  {
    "key": "office-incoming.remove-row",
    "title": "A staff member removes a disposable row",
    "expected": "Only the intended row disappears from the document.",
    "permission": true
  },
  {
    "key": "office-incoming.remove-management-row",
    "title": "A manager removes a management row",
    "expected": "The selected management row disappears from the document.",
    "permission": true
  }
]
```
