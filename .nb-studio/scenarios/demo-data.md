---
function: Demo data administration
---

```json
[
  {
    "key": "demo-data.collections",
    "title": "An administrator selects collections for demo data",
    "expected": "The saved selection shows the chosen collections on the next configuration read.",
    "permission": true
  },
  {
    "key": "demo-data.chat",
    "title": "An administrator changes demo chat settings",
    "expected": "Reading the demo configuration returns the updated chat settings.",
    "permission": true
  },
  {
    "key": "demo-data.mocks",
    "title": "An administrator changes the simulated services used by the demo",
    "expected": "Reading the demo configuration shows the saved mock selections.",
    "permission": true
  },
  {
    "key": "demo-data.import",
    "title": "An administrator generates sample records",
    "expected": "The selected demo collections contain the generated sample records.",
    "permission": true
  },
  {
    "key": "demo-data.clear",
    "title": "An administrator clears the demo data",
    "expected": "The affected collections no longer list the generated demo records.",
    "permission": true
  },
  {
    "key": "demo-data.reset",
    "title": "An administrator restores sample data through the management API",
    "expected": "The restored dataset contains the original sample records without changes made during the demonstration.",
    "permission": true
  }
]
```
