---
function: Authorization checks
---

```json
[
  {
    "key": "authorization-check.valid",
    "title": "A developer verifies an application's page and action grants",
    "expected": "The command reports a successful authorization check without starting the application."
  },
  {
    "key": "authorization-check.workspace",
    "title": "A maintainer checks every workspace plugin, including those absent from the default application",
    "expected": "The report identifies invalid permission declarations in plugins that the template does not import."
  },
  {
    "key": "authorization-check.routers",
    "title": "A developer checks administrative and business routers mounted at different prefixes",
    "expected": "Separate routers can share a relative path, while conflicting permissions on the same router endpoint produce a diagnostic."
  },
  {
    "key": "authorization-check.routes",
    "title": "A developer finds routes that mix page permissions, actions or surfaces",
    "expected": "The report identifies the offending route declaration and explains the permission mismatch."
  },
  {
    "key": "authorization-check.catalog",
    "title": "A developer checks resource bindings and seed grants against the catalog",
    "expected": "The report names the invalid page, action, table or record access key and its source location."
  },
  {
    "key": "authorization-check.upgrade",
    "title": "A developer checks a plugin for obsolete registration calls and missing translations",
    "expected": "The report lists the calls to replace and the missing English or Chinese labels."
  },
  {
    "key": "authorization-check.credentials",
    "title": "A developer checks whether a human-only operation accepts scoped keys",
    "expected": "The command fails and identifies the action that requires a person."
  },
  {
    "key": "authorization-check.custom-key",
    "title": "An administrator checks access to records identified by a custom primary key",
    "expected": "The inspector shows exactly the selected records the subject can reach, including records identified by a field other than id.",
    "permission": true
  }
]
```
