---
function: Example configuration and preview
---

```json
[
  {
    "key": "configuration-example.preview",
    "title": "An administrator limits the number of preview results",
    "expected": "After a smaller page size is saved in Example settings, the next preview of a query with enough matches shows only that many items without a restart.",
    "permission": true
  },
  {
    "key": "configuration-example.create",
    "title": "An administrator adds a local example provider",
    "expected": "The saved provider appears by name in the provider list after reopening Example settings.",
    "permission": true
  },
  {
    "key": "configuration-example.switch",
    "title": "An administrator switches the default example provider",
    "expected": "The next preview identifies the newly selected active provider.",
    "permission": true
  },
  {
    "key": "configuration-example.referenced",
    "title": "An administrator tries to remove the default example provider",
    "expected": "The page explains why the referenced provider cannot be deleted and keeps it in the list.",
    "permission": true
  },
  {
    "key": "configuration-example.delete",
    "title": "An administrator removes an unused example provider",
    "expected": "The deleted name disappears from the list and is no longer available as a default.",
    "permission": true
  }
]
```
