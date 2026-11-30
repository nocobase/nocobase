---
function: "Skill projects example"
---

```json
[
  {
    "key": "skill-projects.list",
    "title": "A user finds a skill project",
    "expected": "The selected project opens with its recorded fields and details.",
    "permission": true
  },
  {
    "key": "skill-projects.create",
    "title": "A user creates a skill project",
    "expected": "The project list contains a row with the submitted project name.",
    "permission": true
  },
  {
    "key": "skill-projects.edit",
    "title": "A user edits a skill project",
    "expected": "The detail page shows the saved project fields after a refresh.",
    "permission": true
  },
  {
    "key": "skill-projects.remove",
    "title": "A user removes a disposable skill project",
    "expected": "The project no longer appears in the list or opens from its previous detail URL.",
    "permission": true
  }
]
```
