---
function: Community approval people by environment
---

```json
[
  {
    "key": "approvals.environment-people",
    "title": "A configurer replaces the default people of an approval in this environment",
    "expected": "With approvals versions env set, a candidate accepts its own initiators, approvers, handlers and CC recipients at any step, whatever flow.json names. The new people replace every default of that position, including an approval everyone could start. Clearing a list brings the default people back. Placeholders, fields of another kind of step and unknown users are refused.",
    "permission": true
  },
  {
    "key": "approvals.copy-frozen-version",
    "title": "A configurer changes the approver of a version that documents already use",
    "expected": "The used version refuses the change. approvals versions copy creates a candidate with the same definition and people, whose people can be changed. After a publisher uses it, new requests go to the new approver and earlier requests stay with theirs. Copying needs View with Configure or Design; someone who can only view is refused.",
    "permission": true
  },
  {
    "key": "approvals.inherit-environment-people",
    "title": "A new version is delivered to an environment that replaced some people",
    "expected": "The candidate keeps the people set in this environment for every step that still exists and drops those of removed steps. When the package changed a default that this environment still replaces, the version reports that step until its people are edited or cleared."
  },
  {
    "key": "approvals.legacy-environment-scope",
    "title": "An administrator upgrades an application whose versions store user scopes",
    "expected": "Every version keeps the same initiators and approvers as before, including steps that combine a role with an environment scope. An approval open to everyone stays open even if an old scope is left behind. Restarting creates no extra candidate."
  },
  {
    "key": "approvals.import-missing-reference",
    "title": "A package names a department that does not exist in this environment",
    "expected": "The package is imported as a candidate that reports the missing department and cannot be used. After the people of that step are replaced, the version can be used."
  }
]
```
